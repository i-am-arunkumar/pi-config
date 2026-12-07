import assert from "node:assert/strict";
import { test, after } from "node:test";
import { createRequire } from "node:module";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const host = process.env.PI_HERDR_PI_MODULES || "/nix/store/gww6k5i0nm1szlsb82azgg8v1d3jglvm-pi-1.5.0/lib/pi/node_modules";
const { createJiti } = require(require.resolve("jiti", { paths: [host] }));
const jiti = createJiti(import.meta.url, { alias: {
  "@mariozechner/pi-coding-agent": join(host, "@earendil-works/pi-coding-agent/dist/index.js"),
  "@mariozechner/pi-tui": join(host, "@earendil-works/pi-tui/dist/index.js"),
  "@sinclair/typebox": require.resolve("typebox", { paths: [host] }),
  "@earendil-works/pi-coding-agent": join(host, "@earendil-works/pi-coding-agent/dist/index.js"),
  "@earendil-works/pi-tui": join(host, "@earendil-works/pi-tui/dist/index.js"),
}});
const agentDir = await mkdtemp(join(tmpdir(), "pi-herdr-local-"));
const previousDir = process.env.PI_CODING_AGENT_DIR;
process.env.PI_CODING_AGENT_DIR = agentDir;
after(async () => {
  if (previousDir === undefined) delete process.env.PI_CODING_AGENT_DIR;
  else process.env.PI_CODING_AGENT_DIR = previousDir;
  await rm(agentDir, { recursive: true, force: true });
});
const { createMockPi, createMockContext } = await jiti.import("./support.ts");
const { createHerdrAgentStateExtension } = await jiti.import("../src/herdr-agent-state.ts");
const questionFactory = await jiti.import("../../ask-user-question.ts", { default: true });
const flush = () => new Promise(resolve => setImmediate(resolve));

async function fixture(mode = "tui") {
  const requests = [];
  const mock = createMockPi();
  createHerdrAgentStateExtension({
    environment: { enabled: true, paneId: "test:p1", socketEndpoint: "/unused" },
    sendRequest: async request => { requests.push(request); },
    widgetObserver: { start() {}, async shutdown() {} },
    settingsPath: join(agentDir, "pi-herdr.json"),
  })(mock.pi);
  const { ctx } = createMockContext({ mode, hasUI: true, isIdle: () => false,
    sessionManager: { getSessionFile: () => "/test/session.jsonl", getSessionId: () => "session-1" } });
  const emit = async (name, event = {}) => {
    for (const handler of mock.events.get(name) || []) await handler(event, ctx);
    await flush();
  };
  await emit("session_start", { reason: "startup" });
  const state = () => requests.filter(r => r.method === "pane.report_agent").at(-1)?.params;
  return { mock, ctx, requests, emit, state };
}

test("native dialogs remain blocked until all close", async () => {
  const f = await fixture();
  try {
    assert.equal(f.state().state, "working");
    await f.emit("ui_prompt_start", { kind: "confirm", title: "Approval" });
    await f.emit("ui_prompt_start", { kind: "editor", title: "Question" });
    await f.emit("ui_prompt_end");
    assert.equal(f.state().state, "blocked");
    await f.emit("ui_prompt_end");
    assert.equal(f.state().state, "working");
  } finally { await f.emit("session_shutdown", { reason: "quit" }); }
});

test("custom questions overlap native dialogs, deduplicate IDs, and isolate sessions", async () => {
  const f = await fixture();
  try {
    const report = data => f.mock.pi.events.emit("herdr:blocked", data);
    const q = { id: "q1", sessionId: "session-1", label: "Choose a branch" };
    report({ ...q, active: true });
    report({ ...q, active: true });
    await flush();
    assert.equal(f.state().state, "blocked");
    assert.equal(f.state().message, q.label);
    await f.emit("ui_prompt_start", { kind: "custom", title: "Selection" });
    await f.emit("ui_prompt_end");
    assert.equal(f.state().state, "blocked");
    report({ ...q, active: false, sessionId: "other-session" });
    await flush();
    assert.equal(f.state().state, "blocked");
    report({ ...q, active: false });
    await flush();
    assert.equal(f.state().state, "working");
    await f.emit("ui_prompt_start", { kind: "confirm", title: "Still open" });
    report({ ...q, active: true });
    report({ ...q, active: false });
    await flush();
    assert.equal(f.state().state, "blocked");
    await f.emit("ui_prompt_end");
    assert.equal(f.state().state, "working");
  } finally { await f.emit("session_shutdown", { reason: "quit" }); }
});

for (const outcome of ["answer", "cancel", "error"]) {
  test(`question emits paired events on ${outcome}`, async () => {
    const f = await fixture();
    questionFactory(f.mock.pi);
    const question = f.mock.tools.find(t => t.name === "ask_user_question");
    const events = [];
    f.mock.pi.events.on("herdr:blocked", event => events.push(event));
    let release;
    f.ctx.ui.editor = () => new Promise((resolve, reject) => {
      release = () => outcome === "error" ? reject(new Error("UI failed")) : resolve(outcome === "cancel" ? undefined : "yes");
    });
    try {
      const pending = question.execute("q-test", { question: "Continue?" }, undefined, undefined, f.ctx);
      await flush();
      assert.equal(f.state().state, "blocked");
      assert.equal(events[0].active, true);
      release();
      if (outcome === "error") await assert.rejects(pending, /UI failed/);
      else await pending;
      await flush();
      assert.deepEqual(events.map(e => e.active), [true, false]);
      assert.equal(events[0].sessionId, "session-1");
      assert.equal(f.state().state, "working");
    } finally { await f.emit("session_shutdown", { reason: "quit" }); }
  });
}

for (const mode of ["rpc", "json", "print"]) {
  test(`${mode} does not report pane state`, async () => {
    const f = await fixture(mode);
    try {
      await f.emit("ui_prompt_start", { kind: "input", title: "Question" });
      f.mock.pi.events.emit("herdr:blocked", { id: "q", sessionId: "session-1", active: true });
      await flush();
      assert.equal(f.state(), undefined);
    } finally { await f.emit("session_shutdown", { reason: "quit" }); }
  });
}

test("generated extension and question tool load in Pi 1.5", async () => {
  const { loadExtensions } = await import(join(host, "@earendil-works/pi-coding-agent/dist/core/extensions/loader.js"));
  const result = await loadExtensions([
    fileURLToPath(new URL("../dist/index.ts", import.meta.url)),
    fileURLToPath(new URL("../../ask-user-question.ts", import.meta.url)),
  ], agentDir);
  assert.deepEqual(result.errors, []);
  assert.equal(result.extensions.length, 2);
});
