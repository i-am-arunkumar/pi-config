import assert from "node:assert/strict";
import { test, after } from "node:test";
import { createRequire } from "node:module";
import { mkdtemp, mkdir, writeFile, symlink, unlink, rm } from "node:fs/promises";
import { tmpdir, homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const host = process.env.PI_TOOLFLOW_PI_MODULES || "/nix/store/gww6k5i0nm1szlsb82azgg8v1d3jglvm-pi-1.5.0/lib/pi/node_modules";
const require = createRequire(import.meta.url);
const { createJiti } = require(require.resolve("jiti", { paths: [host] }));
const jiti = createJiti(import.meta.url, { alias: {
  "@earendil-works/pi-coding-agent": join(host, "@earendil-works/pi-coding-agent/dist/index.js"),
  "@earendil-works/pi-tui": join(host, "@earendil-works/pi-tui/dist/index.js"),
  "@mariozechner/pi-coding-agent": join(host, "@earendil-works/pi-coding-agent/dist/index.js"),
  "@mariozechner/pi-tui": join(host, "@earendil-works/pi-tui/dist/index.js"),
  "@sinclair/typebox": require.resolve("typebox", { paths: [host] }),
}});
const { BlastRadiusGuard } = await jiti.import("../blast_radius.ts");
const { ExternalDirectoryPermissions } = await jiti.import("../external_permissions.ts");
const { promptUserQuestion } = await jiti.import("../../ask-user-question.ts");
const root = await mkdtemp(join(tmpdir(), "toolflow-permissions-"));
const cwd = join(root, "workspace");
const external = join(root, "external");
const sibling = join(root, "external-other");
await Promise.all([cwd, external, sibling].map(p => mkdir(p)));
after(() => rm(root, { recursive: true, force: true }));
const event = (file, toolName = "write") => ({ toolName, input: { path: file } });
const flush = () => new Promise(resolve => setImmediate(resolve));
const setup = () => { const guard = new BlastRadiusGuard(); return { guard, permissions: new ExternalDirectoryPermissions(guard) }; };

test("workspace writes do not prompt; root workspace works", async () => {
  const { guard, permissions } = setup();
  assert.equal((await permissions.verify(event("new/deep/file.txt"), cwd, () => { throw Error("unexpected prompt"); })).block, false);
  assert.equal(guard.isPathWithinWorkspace(external, "/"), true);
});

test("external writes request parent directory and resume the original operation", async () => {
  const { permissions } = setup();
  let count = 0;
  const prompt = async request => {
    count++;
    assert.equal(request.directory, external);
    assert.equal(request.targetPath, join(external, "file.txt"));
    return true;
  };
  assert.equal((await permissions.verify(event(join(external, "file.txt")), cwd, prompt)).block, false);
  assert.equal((await permissions.verify(event(join(external, "nested", "another.txt")), cwd, prompt)).block, false);
  assert.equal(count, 1);
  assert.equal((await permissions.verify(event(join(sibling, "file.txt")), cwd)).block, true);
});

test("relative traversal also asks, and nonexistent directories can be approved", async () => {
  const { permissions } = setup();
  let directory;
  assert.equal((await permissions.verify(event("../external/new/deep/file.txt"), cwd, async r => { directory = r.directory; return true; })).block, false);
  assert.equal(directory, join(external, "new/deep"));
});

for (const [name, prompt] of [
  ["denied", async () => false],
  ["cancelled", async () => undefined],
  ["error", async () => { throw Error("UI failed"); }],
  ["headless", undefined],
]) {
  test(`${name} writes stay blocked and do not create a grant`, async () => {
    const { guard, permissions } = setup();
    const e = event(join(external, "denied.txt"));
    assert.equal((await permissions.verify(e, cwd, prompt)).block, true);
    assert.equal(guard.verifyToolCall(e, cwd).block, true);
  });
}

test("parallel writes to one directory share one prompt", async () => {
  const { permissions } = setup();
  let count = 0;
  let release;
  const prompt = () => { count++; return new Promise(resolve => { release = resolve; }); };
  const first = permissions.verify(event(join(external, "one.txt")), cwd, prompt);
  const second = permissions.verify(event(join(external, "two.txt")), cwd, prompt);
  await flush();
  assert.equal(count, 1);
  release(true);
  assert.equal((await first).block, false);
  assert.equal((await second).block, false);
});

test("session reset revokes grants and ignores a stale dialog answer", async () => {
  const { permissions } = setup();
  const e = event(join(external, "file.txt"));
  assert.equal((await permissions.verify(e, cwd, async () => true)).block, false);
  permissions.reset();
  assert.equal((await permissions.verify(e, cwd)).block, true);
  let release;
  const pending = permissions.verify(e, cwd, () => new Promise(resolve => { release = resolve; }));
  await flush();
  permissions.reset();
  release(true);
  assert.equal((await pending).block, true);
  assert.equal((await permissions.verify(e, cwd)).block, true);
});

test("aborted operations cannot grant access, including while a prompt is open", async () => {
  const { permissions } = setup();
  const abort = new AbortController();
  const e = event(join(external, "file.txt"));
  let release;
  const pending = permissions.verify(e, cwd, () => new Promise(resolve => { release = resolve; }), abort.signal);
  await flush();
  abort.abort();
  release(true);
  assert.equal((await pending).block, true);
  assert.equal((await permissions.verify(e, cwd)).block, true);
  assert.equal((await permissions.verify(e, cwd, async () => { throw Error("unexpected prompt"); }, abort.signal)).block, true);
});

for (const file of [".env", "package-lock.json", "Cargo.lock", ".git/config"]) {
  test(`sensitive path ${file} is never approvable`, async () => {
    const { guard, permissions } = setup();
    const prompt = async () => { throw Error("sensitive files must not prompt"); };
    assert.equal((await permissions.verify(event(join(external, file)), cwd, prompt)).externalDirectory, undefined);
    guard.allowExternalDirectory(external);
    assert.equal((await permissions.verify(event(join(external, file)), cwd, prompt)).block, true);
  });
}

test("strict artifact scope remains independent of directory approval", async () => {
  const { guard, permissions } = setup();
  guard.setStrictArtifactScope(true);
  guard.updateAllowedScope({ expectedArtifact: "allowed.txt" }, cwd);
  assert.equal((await permissions.verify(event(join(external, "other.txt")), cwd, async () => { throw Error("unexpected prompt"); })).block, true);
  guard.allowExternalDirectory(external);
  assert.equal(guard.verifyToolCall(event(join(external, "other.txt")), cwd).block, true);
});

test("workspace symlinks to external directories need approval", async () => {
  const link = join(cwd, "outside-link");
  await symlink(external, link);
  const { permissions } = setup();
  let asked;
  assert.equal((await permissions.verify(event(join(link, "file.txt")), cwd, async r => { asked = r.directory; return true; })).block, false);
  assert.equal(asked, external);
});

test("symlink escapes from approved directories need a separate grant", async () => {
  const link = join(external, "escape");
  await symlink(sibling, link);
  const { guard, permissions } = setup();
  guard.allowExternalDirectory(external);
  const result = await permissions.verify(event(join(link, "file.txt")), cwd);
  assert.equal(result.block, true);
  assert.equal(result.externalDirectory.directory, sibling);
});

test("symlinks to sensitive files and dangling symlinks fail closed", async () => {
  const secret = join(external, ".env");
  await writeFile(secret, "secret");
  const alias = join(external, "innocent.txt");
  const dangling = join(external, "dangling");
  await symlink(secret, alias);
  await symlink(join(sibling, "missing"), dangling);
  const { guard, permissions } = setup();
  guard.allowExternalDirectory(external);
  for (const target of [alias, join(dangling, "file.txt")]) {
    const check = await permissions.verify(event(target), cwd, async () => { throw Error("unexpected prompt"); });
    assert.equal(check.block, true);
    assert.equal(check.externalDirectory, undefined);
  }
});

test("retargeting a symlink while approval is pending does not approve the new target", async () => {
  const link = join(cwd, "moving-link");
  await symlink(external, link);
  const { permissions } = setup();
  const result = await permissions.verify(event(join(link, "file.txt")), cwd, async () => {
    await unlink(link);
    await symlink(sibling, link);
    return true;
  });
  assert.equal(result.block, true);
  assert.equal(result.externalDirectory.directory, sibling);
  assert.equal((await permissions.verify(event(join(sibling, "file.txt")), cwd)).block, true);
});

test("Pi file-tool path aliases cannot bypass directory or sensitive-file checks", async () => {
  const { guard } = setup();
  const absolute = join(external, "alias.txt");
  for (const target of ["@" + absolute, pathToFileURL(absolute).href]) {
    const check = guard.verifyToolCall(event(target), cwd);
    assert.equal(check.block, true);
    assert.equal(check.externalDirectory.targetPath, absolute);
  }
  const homeCheck = guard.verifyToolCall(event("~/toolflow-permission-test.txt"), cwd);
  assert.equal(homeCheck.block, true);
  assert.equal(homeCheck.externalDirectory.directory, homedir());
  const secret = guard.verifyToolCall(event("@" + join(external, ".env")), cwd);
  assert.equal(secret.block, true);
  assert.equal(secret.externalDirectory, undefined);
});

test("read tools are unaffected", async () => {
  const { permissions } = setup();
  assert.equal((await permissions.verify(event(join(external, "read.txt"), "read"), cwd)).block, false);
});

test("shared question UI helper and ToolFlow load through Pi's loader", async () => {
  const { loadExtensions } = await import(join(host, "@earendil-works/pi-coding-agent/dist/core/extensions/loader.js"));
  const result = await loadExtensions([
    new URL("../index.ts", import.meta.url).pathname,
    new URL("../../ask-user-question.ts", import.meta.url).pathname,
  ], cwd);
  assert.deepEqual(result.errors, []);
  assert.equal(result.extensions.length, 2);
  assert.equal(typeof promptUserQuestion, "function");
});

test("actual ToolFlow tool_call hook uses the question UI and resets grants", async () => {
  const { loadExtensions } = await import(join(host, "@earendil-works/pi-coding-agent/dist/core/extensions/loader.js"));
  const result = await loadExtensions([new URL("../index.ts", import.meta.url).pathname], cwd);
  assert.deepEqual(result.errors, []);
  const extension = result.extensions[0];
  let promptCount = 0;
  let answer = { type: "option", value: "allow-session", label: "Allow", index: 2 };
  const ctx = {
    cwd, hasUI: true, mode: "tui",
    sessionManager: { getSessionId: () => "test-permission-session" },
    ui: { setStatus() {}, custom: async () => { promptCount++; return answer; } },
  };
  const emit = async (name, data) => {
    let value;
    for (const handler of extension.handlers.get(name) || []) {
      const returned = await handler(data, ctx);
      if (returned !== undefined) value = returned;
    }
    return value;
  };
  await emit("session_start", { reason: "startup" });
  const first = await emit("tool_call", event(join(sibling, "integration.txt")));
  assert.equal(first, undefined); // The original tool is now permitted to execute.
  assert.equal(promptCount, 1);
  assert.equal(await emit("tool_call", event(join(sibling, "another.txt"))), undefined);
  assert.equal(promptCount, 1);
  await emit("session_shutdown", { reason: "new" });
  await emit("session_start", { reason: "resume" });
  answer = { type: "other", value: "allow-session", label: "allow-session" };
  assert.equal((await emit("tool_call", event(join(sibling, "not-approved.txt")))).block, true);
  assert.equal(promptCount, 2); // Custom free-form text must not grant permission.
  ctx.hasUI = false;
  assert.equal((await emit("tool_call", event(join(sibling, "headless.txt")))).block, true);
  assert.equal(promptCount, 2);
  await emit("session_shutdown", { reason: "quit" });
});
