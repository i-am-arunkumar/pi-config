import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

type StoredBookmark = {
  kind: "session" | "entry";
  sessionFile: string;
  sessionId: string;
  entryId?: string;
  label: string;
  createdAt: string;
  preview?: string;
  cwd?: string;
};

type FinderEntry = {
  id: string;
  type: string;
  timestamp?: string;
  role?: string;
  text: string;
  label?: string;
  message?: any;
};

type FinderSession = {
  file: string;
  id: string;
  cwd: string;
  timestamp: string;
  name?: string;
  parentSession?: string;
  entries: FinderEntry[];
  userCount: number;
  assistantCount: number;
};

const AGENT_DIR = join(homedir(), ".pi", "agent");
const STORE_DIR = join(AGENT_DIR, "pi-finder");
const STORE_FILE = join(STORE_DIR, "bookmarks.json");
const PISESH_FAVORITES_FILE = join(AGENT_DIR, "favorites.json");
const PISESH_META_FILE = join(AGENT_DIR, "pisesh-meta.json");
const MAX_SESSIONS = 2500;
const MAX_PREVIEW = 900;

function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .filter((part: any) => part?.type === "text")
    .map((part: any) => String(part.text ?? ""))
    .join("\n");
}

function shorten(value: string, max = 180): string {
  const oneLine = displaySafeText(value).replace(/\s+/g, " ").trim();
  return oneLine.length > max ? `${oneLine.slice(0, max - 1)}…` : oneLine;
}

function displayPath(file: string): string {
  return file.replace(homedir(), "~");
}

function safeReadJsonl(file: string): any[] {
  try {
    return readFileSync(file, "utf8")
      .split("\n")
      .filter(Boolean)
      .flatMap((line) => {
        try {
          return [JSON.parse(line.replace(/^\uFEFF/, ""))];
        } catch {
          return [];
        }
      });
  } catch {
    return [];
  }
}

function walk(dir: string, output: string[]): void {
  if (!existsSync(dir)) return;
  try {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, item.name);
      if (item.isDirectory()) walk(file, output);
      else if (item.name.endsWith(".jsonl") && !item.name.includes("pins")) output.push(file);
    }
  } catch {
    // Ignore inaccessible or concurrently removed session directories.
  }
}

function sessionFiles(): string[] {
  const files: string[] = [];
  walk(join(homedir(), ".pi", "agent", "sessions"), files);
  walk(join(homedir(), ".pi", "agent", "sessions-archive"), files);
  return files.slice(0, MAX_SESSIONS);
}

function parseSession(file: string): FinderSession | undefined {
  const raw = safeReadJsonl(file);
  const header = raw.find((entry) => entry.type === "session");
  if (!header?.id) return undefined;

  const labels = new Map<string, string>();
  for (const entry of raw) {
    if (entry.type === "label" && entry.targetId && entry.label) {
      labels.set(entry.targetId, entry.label);
    }
  }

  const entries: FinderEntry[] = [];
  let userCount = 0;
  let assistantCount = 0;
  for (const entry of raw) {
    if (entry.type !== "message") continue;
    const message = entry.message;
    const role = message?.role;
    if (role !== "user" && role !== "assistant" && role !== "toolResult") continue;
    if (role === "user") userCount++;
    if (role === "assistant") assistantCount++;
    const text = textOf(message?.content);
    if (!text && role !== "assistant") continue;
    entries.push({
      id: entry.id,
      type: entry.type,
      timestamp: entry.timestamp,
      role,
      text,
      label: labels.get(entry.id),
      message,
    });
  }

  // `/name` appends session_info records; the newest value is authoritative.
  const info = [...raw].reverse().find((entry) => entry.type === "session_info");
  return {
    file,
    id: String(header.id),
    cwd: String(header.cwd ?? ""),
    timestamp: String(header.timestamp ?? ""),
    name: info?.name,
    parentSession: typeof header.parentSession === "string" ? header.parentSession : undefined,
    entries,
    userCount,
    assistantCount,
  };
}

function allSessions(): FinderSession[] {
  const sessions = sessionFiles()
    .map(parseSession)
    .filter((session): session is FinderSession => Boolean(session));

  // Preserve pisesh favorites and manual titles when consolidating its picker
  // into Finder. Native Pi session names always take precedence.
  let legacyFavorites: string[] = [];
  let legacyOverrides: Record<string, { title?: string }> = {};
  try {
    const raw = JSON.parse(readFileSync(PISESH_FAVORITES_FILE, "utf8"));
    if (Array.isArray(raw.ids)) legacyFavorites = raw.ids.filter((id: unknown) => typeof id === "string");
  } catch {}
  try {
    const raw = JSON.parse(readFileSync(PISESH_META_FILE, "utf8"));
    if (raw.overrides && typeof raw.overrides === "object") legacyOverrides = raw.overrides;
  } catch {}

  const bookmarks = loadBookmarks();
  let changed = false;
  for (const session of sessions) {
    if (!session.name && legacyOverrides[session.id]?.title) {
      session.name = legacyOverrides[session.id]!.title;
    }
    if (legacyFavorites.includes(session.id) && !isBookmarked(bookmarks, { kind: "session", sessionId: session.id })) {
      bookmarks.push({
        kind: "session", sessionFile: session.file, sessionId: session.id,
        label: session.name || shorten(session.entries.find((entry) => entry.role === "user")?.text || "session", 80),
        createdAt: new Date().toISOString(),
        preview: shorten(session.entries.find((entry) => entry.role === "user")?.text || "", 500),
        cwd: session.cwd,
      });
      changed = true;
    }
  }
  if (changed) saveBookmarks(bookmarks);
  return sessions.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

function loadBookmarks(): StoredBookmark[] {
  try {
    const value = JSON.parse(readFileSync(STORE_FILE, "utf8"));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function saveBookmarks(bookmarks: StoredBookmark[]): void {
  mkdirSync(STORE_DIR, { recursive: true });
  writeFileSync(STORE_FILE, `${JSON.stringify(bookmarks, null, 2)}\n`, "utf8");
}

function bookmarkKey(bookmark: Pick<StoredBookmark, "kind" | "sessionId" | "entryId">): string {
  return `${bookmark.kind}:${bookmark.sessionId}:${bookmark.entryId ?? ""}`;
}

function isBookmarked(bookmarks: StoredBookmark[], candidate: Pick<StoredBookmark, "kind" | "sessionId" | "entryId">): boolean {
  const key = bookmarkKey(candidate);
  return bookmarks.some((bookmark) => bookmarkKey(bookmark) === key);
}

function toggleBookmark(bookmark: StoredBookmark): boolean {
  const bookmarks = loadBookmarks();
  const key = bookmarkKey(bookmark);
  const index = bookmarks.findIndex((item) => bookmarkKey(item) === key);
  if (index >= 0) {
    bookmarks.splice(index, 1);
    saveBookmarks(bookmarks);
    return false;
  }
  bookmarks.push(bookmark);
  saveBookmarks(bookmarks);
  return true;
}

function entryLabel(entry: FinderEntry, bookmarks: StoredBookmark[], sessionId: string): string {
  const star = isBookmarked(bookmarks, { kind: "entry", sessionId, entryId: entry.id }) ? "★" : "☆";
  const role = entry.role === "assistant" ? "Agent" : entry.role === "user" ? "You" : "Tool";
  return `${star} ${role}: ${shorten(entry.text, 150)}`;
}

function tableCell(value: string, width: number): string {
  const cell = truncateToWidth(value, Math.max(1, width), "…");
  return cell + " ".repeat(Math.max(0, width - visibleWidth(cell)));
}

function sessionTableRow(session: FinderSession, bookmarks: StoredBookmark[], width: number): string {
  const titleWidth = Math.max(10, Math.floor(width * 0.52));
  const dateWidth = Math.max(10, Math.floor(width * 0.22));
  const countsWidth = Math.max(8, width - titleWidth - dateWidth - 6);
  const star = isBookmarked(bookmarks, { kind: "session", sessionId: session.id }) ? "★" : "☆";
  const title = `${session.parentSession ? "[FORK] " : ""}${session.name || shorten(session.entries.find((e) => e.role === "user")?.text || "Untitled session", 100)}`;
  const date = session.timestamp ? new Date(session.timestamp).toLocaleDateString() : "—";
  const counts = `${session.userCount} user · ${session.assistantCount} agent`;
  return `${tableCell(`${star} ${title}`, titleWidth)} │ ${tableCell(date, dateWidth)} │ ${tableCell(counts, countsWidth)}`;
}


function findInSession(session: FinderSession, query: string): FinderEntry[] {
  const needle = query.toLocaleLowerCase();
  return session.entries.filter((entry) => entry.text.toLocaleLowerCase().includes(needle));
}

function displaySafeText(value: string): string {
  // Tool output and pasted logs may contain terminal control sequences. Never
  // send those directly to the Finder renderer.
  return value
    .replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\r/g, "");
}

function renderTextLines(value: string, width: number, limit = 12): string[] {
  const lines: string[] = [];
  const safeValue = displaySafeText(value);
  for (const raw of safeValue.split("\n")) {
    const line = raw.trimEnd();
    if (!line) {
      lines.push("");
      continue;
    }
    for (let offset = 0; offset < line.length; offset += Math.max(1, width - 2)) {
      lines.push(line.slice(offset, offset + Math.max(1, width - 2)));
      if (lines.length >= limit) return lines;
    }
  }
  return lines.slice(0, limit);
}

/**
 * Full-screen finder. The old select dialogs are intentionally kept for the
 * small secondary flows (/stars, message actions), while /finder and /find use
 * this keyboard-driven browser.
 */
async function runFinderTui(
  ctx: any,
  options: {
    sessions?: FinderSession[];
    entries?: FinderEntry[];
    initialQuery?: string;
    title?: string;
    session?: FinderSession;
  } = {},
): Promise<void> {
  if (ctx.mode !== "tui") {
    ctx.ui.notify("/finder requires Pi's interactive TUI", "warning");
    return;
  }

  const sessions = options.sessions ?? allSessions();
  const initialEntries = options.entries;
  await ctx.ui.custom<void>((tui: any, theme: any, keybindings: any, done: (value: void) => void) => {
    let mode: "sessions" | "messages" | "detail" = initialEntries ? "messages" : "sessions";
    let query = options.initialQuery ?? "";
    let filtering = query.length > 0;
    let selected = 0;
    let scroll = 0;
    let currentSession = options.session;
    let currentEntry: FinderEntry | undefined;
    let cachedWidth: number | undefined;
    let cachedLines: string[] | undefined;

    const invalidate = () => {
      cachedWidth = undefined;
      cachedLines = undefined;
    };

    const matches = (value: string, needle: string) =>
      !needle || value.toLocaleLowerCase().includes(needle.toLocaleLowerCase());

    const visibleSessions = () => sessions.filter((session) =>
      matches(
        `${session.name ?? ""} ${session.parentSession ?? ""} ${session.cwd} ${session.entries.map((entry) => entry.text).join(" ")}`,
        query,
      ),
    );

    const visibleEntries = () => {
      const source = initialEntries ?? currentSession?.entries ?? [];
      return source.filter((entry) => matches(`${entry.role} ${entry.text}`, query));
    };

    const listLength = () => mode === "sessions" ? visibleSessions().length : visibleEntries().length;

    const listViewport = 8;

    const move = (delta: number) => {
      const length = listLength();
      if (!length) return;
      selected = Math.max(0, Math.min(length - 1, selected + delta));
      // Keep the selected row inside the rendered viewport. Previously the
      // cursor disappeared when selected reached index 8 because the viewport
      // rendered rows 0..7 while scroll was still zero.
      if (selected < scroll) scroll = selected;
      if (selected >= scroll + listViewport) scroll = selected - listViewport + 1;
      invalidate();
      tui.requestRender();
    };

    const selectCurrent = () => {
      if (mode === "sessions") {
        const session = visibleSessions()[selected];
        if (!session) return;
        currentSession = session;
        mode = "messages";
        query = "";
        selected = 0;
        scroll = 0;
      } else if (mode === "messages") {
        currentEntry = visibleEntries()[selected];
        if (!currentEntry) return;
        mode = "detail";
        scroll = 0;
      }
      invalidate();
      tui.requestRender();
    };

    const toggleCurrent = () => {
      const bookmarks = loadBookmarks();
      if (mode === "sessions") {
        const session = visibleSessions()[selected];
        if (!session) return;
        const existing = bookmarks.find((item) => item.kind === "session" && item.sessionId === session.id);
        toggleBookmark({
          kind: "session",
          sessionFile: session.file,
          sessionId: session.id,
          label: existing?.label || session.name || shorten(session.entries[0]?.text || "session", 80),
          createdAt: existing?.createdAt || new Date().toISOString(),
          preview: shorten(session.entries.find((entry) => entry.role === "user")?.text || "", 500),
          cwd: session.cwd,
        });
      } else {
        const entry = mode === "detail" ? currentEntry : visibleEntries()[selected];
        if (!entry || !currentSession) return;
        const existing = bookmarks.find(
          (item) => item.kind === "entry" && item.sessionId === currentSession!.id && item.entryId === entry.id,
        );
        toggleBookmark({
          kind: "entry",
          sessionFile: currentSession.file,
          sessionId: currentSession.id,
          entryId: entry.id,
          label: existing?.label || `${entry.role}-${new Date().toISOString().slice(0, 10)}`,
          createdAt: existing?.createdAt || new Date().toISOString(),
          preview: shorten(entry.text, 500),
          cwd: currentSession.cwd,
        });
        if (currentSession.file === ctx.sessionManager.getSessionFile()) {
          pi.setLabel(entry.id, existing ? undefined : (existing?.label || `${entry.role}-${new Date().toISOString().slice(0, 10)}`));
        }
      }
      invalidate();
      tui.requestRender();
    };

    const render = (width: number): string[] => {
      if (cachedLines && cachedWidth === width) return cachedLines;
      cachedWidth = width;
      const lines: string[] = [];
      const bookmarks = loadBookmarks();
      const title = options.title || "Pi Finder";
      const help = mode === "detail"
        ? "↑↓ scroll   s star/unstar   ←/esc back"
        : mode === "sessions"
          ? "/ filter   ↑↓ move   enter open   s star   r resume   esc close"
          : "/ filter   ↑↓ move   enter preview   s star   ←/esc back";
      lines.push(theme.fg("accent", `${title}${filtering ? `  /${query}` : query ? `  [${query}]` : ""}`));
      lines.push(theme.fg("dim", help));
      lines.push(theme.fg("dim", "─".repeat(Math.max(1, Math.min(width, 120)))));
      if (mode === "sessions") {
        const tableWidth = width - 2;
        const titleWidth = Math.max(10, Math.floor(tableWidth * 0.52));
        const dateWidth = Math.max(10, Math.floor(tableWidth * 0.22));
        const countsWidth = Math.max(8, tableWidth - titleWidth - dateWidth - 6);
        lines.push(theme.fg("muted", `  ${tableCell("SESSION", titleWidth)} │ ${tableCell("UPDATED", dateWidth)} │ ${tableCell("MESSAGES", countsWidth)}`));
      }

      if (mode === "detail" && currentEntry) {
        const star = isBookmarked(bookmarks, { kind: "entry", sessionId: currentSession?.id || "", entryId: currentEntry.id }) ? "★" : "☆";
        lines.push(theme.fg(currentEntry.role === "assistant" ? "success" : "warning", `${star} ${currentEntry.role || "message"}`));
        lines.push(theme.fg("dim", currentEntry.timestamp ? new Date(currentEntry.timestamp).toLocaleString() : ""));
        lines.push("");
        const content = renderTextLines(currentEntry.text, width, 1000);
        const visible = content.slice(scroll, scroll + 12);
        lines.push(...visible);
        lines.push("");
        lines.push(theme.fg("dim", `${Math.min(scroll + 1, content.length)}/${content.length} lines`));
      } else {
        const items = mode === "sessions" ? visibleSessions() : visibleEntries();
        // Keep the inline component compact so it never consumes Pi's footer.
        const end = Math.min(items.length, scroll + listViewport);
        for (let index = scroll; index < end; index++) {
          const item: any = items[index];
          const active = index === selected;
          let label: string;
          if (mode === "sessions") {
            label = sessionTableRow(item, bookmarks, width - 2);
          } else {
            label = entryLabel(item, bookmarks, currentSession?.id || "");
          }
          lines.push(theme.fg(active ? "accent" : "text", `${active ? "❯" : " "} ${label}`));
        }
        if (!items.length) lines.push(theme.fg("muted", "No matches"));
        lines.push("");
        const preview = mode === "sessions"
          ? visibleSessions()[selected]?.entries.find((entry) => entry.role === "assistant")?.text || visibleSessions()[selected]?.entries[0]?.text || ""
          : visibleEntries()[selected]?.text || "";
        lines.push(theme.fg("dim", "Preview"));
        lines.push(...renderTextLines(preview, width, 3));
        lines.push(theme.fg("dim", `${items.length} result${items.length === 1 ? "" : "s"}`));
      }
      // Inline custom components share the terminal with Pi's footer/editor.
      // A hard cap prevents long previews or narrow terminals from overwriting it.
      const maxRows = Math.max(8, Math.min(18, Number((tui as any).height ?? 18) - 2));
      cachedLines = lines.slice(0, maxRows).map((line) => truncateToWidth(line, width));
      return cachedLines;
    };

    return {
      render,
      invalidate,
      handleInput(data: string) {
        // Slash explicitly enters filter mode, leaving s/r available for actions.
        // Printable keys outside filter mode never leak into Pi's cancel bindings.
        if (data === "\x1b" || (data.length > 1 && keybindings.matches(data, "tui.select.cancel"))) {
          if (filtering) {
            filtering = false;
            query = "";
            selected = 0;
            scroll = 0;
            invalidate();
            tui.requestRender();
          } else if (mode === "detail") {
            mode = "messages";
            scroll = 0;
            invalidate();
            tui.requestRender();
          } else if (mode === "messages" && !initialEntries) {
            mode = "sessions";
            query = "";
            selected = 0;
            invalidate();
            tui.requestRender();
          } else {
            done(undefined);
          }
          return;
        }
        if (keybindings.matches(data, "tui.select.up")) {
          if (mode === "detail") scroll = Math.max(0, scroll - 1);
          else move(-1);
        } else if (keybindings.matches(data, "tui.select.down")) {
          if (mode === "detail") scroll++;
          else move(1);
        } else if (keybindings.matches(data, "tui.select.confirm")) {
          selectCurrent();
        } else if (mode !== "detail" && data === "/") {
          filtering = true;
          query = "";
          selected = 0;
          scroll = 0;
          invalidate();
          tui.requestRender();
        } else if (!filtering && (data === "s" || data === "S")) {
          toggleCurrent();
        } else if (!filtering && data === "r" && mode === "sessions") {
          const session = visibleSessions()[selected];
          if (session) void (ctx.switchSession as any)(session.file, { cwdOverride: session.cwd }).then(() => done(undefined));
        } else if (mode !== "detail" && filtering && data === "\x7f") {
          if (query.length > 0) query = query.slice(0, -1);
          else filtering = false;
          selected = 0;
          scroll = 0;
          invalidate();
          tui.requestRender();
        } else if (mode !== "detail" && filtering && data.length === 1 && data >= " ") {
          query += data;
          selected = 0;
          scroll = 0;
          invalidate();
          tui.requestRender();
        }
      },
    };
  }, { blocked: { kind: "question", message: "Pi Finder" } });
}

async function toggleEntry(
  ctx: any,
  session: FinderSession,
  entry: FinderEntry,
): Promise<void> {
  const bookmarks = loadBookmarks();
  const existing = bookmarks.find(
    (item) => item.kind === "entry" && item.sessionId === session.id && item.entryId === entry.id,
  );
  const starred = toggleBookmark({
    kind: "entry",
    sessionFile: session.file,
    sessionId: session.id,
    entryId: entry.id,
    label: existing?.label || `${entry.role === "assistant" ? "agent" : entry.role}-${new Date().toISOString().slice(0, 10)}`,
    createdAt: existing?.createdAt || new Date().toISOString(),
    preview: shorten(entry.text, 500),
    cwd: session.cwd,
  });
  ctx.ui.notify(`${starred ? "Starred" : "Unstarred"} ${entry.role} message`, "info");
}

async function browseEntries(ctx: any, session: FinderSession, onlyAssistant = false): Promise<void> {
  const entries = onlyAssistant
    ? session.entries.filter((entry) => entry.role === "assistant")
    : session.entries;
  if (!entries.length) {
    ctx.ui.notify("No matching messages in this session", "info");
    return;
  }

  while (true) {
    const bookmarks = loadBookmarks();
    const choice = await ctx.ui.select(
      `${onlyAssistant ? "Agent responses" : "Session messages"} — ${session.name || session.id.slice(0, 8)}`,
      entries.map((entry) => entryLabel(entry, bookmarks, session.id)),
    );
    if (!choice) return;
    const index = entries.findIndex((entry) => entryLabel(entry, bookmarks, session.id) === choice);
    const entry = entries[index];
    if (!entry) return;

    const action = await ctx.ui.select(
      `${entry.role === "assistant" ? "Agent response" : "Message"}\n\n${entry.text.slice(0, MAX_PREVIEW)}${entry.text.length > MAX_PREVIEW ? "…" : ""}`,
      ["Star / unstar", "Show full text", "Back"],
    );
    if (action === "Star / unstar") await toggleEntry(ctx, session, entry);
    else if (action === "Show full text") ctx.ui.notify(entry.text.slice(0, 4000), "info");
    else if (action !== "Back") return;
  }
}

async function browseSession(ctx: any, session: FinderSession): Promise<void> {
  while (true) {
    const bookmarks = loadBookmarks();
    const action = await ctx.ui.select(
      `${session.parentSession ? "[FORKED SESSION] " : ""}${session.name || "Session"}\n${session.parentSession ? `Forked from: ${displayPath(session.parentSession)}\n` : ""}${displayPath(session.file)}\n${session.cwd}`,
      [
        "Browse all messages",
        "Browse agent responses",
        "Search within this session",
        "Rename with Pi /name",
        isBookmarked(bookmarks, { kind: "session", sessionId: session.id }) ? "Unstar session" : "Star session",
        "Resume session",
        "Back",
      ],
    );
    if (!action || action === "Back") return;
    if (action === "Browse all messages") await browseEntries(ctx, session);
    else if (action === "Browse agent responses") await browseEntries(ctx, session, true);
    else if (action === "Rename with Pi /name") {
      if (session.file !== ctx.sessionManager.getSessionFile()) {
        ctx.ui.notify("Resume this session first, then use Pi's native /name command to rename it.", "info");
      } else {
        const currentName = ctx.sessionManager.getSessionName?.() ?? "";
        const name = await ctx.ui.input("Session name (same behavior as /name)", currentName);
        if (name?.trim()) {
          pi.setSessionName(name.trim());
          ctx.ui.notify(`Session name set: ${pi.getSessionName() ?? name.trim()}`, "info");
        }
      }
    } else if (action === "Search within this session") {
      const query = await ctx.ui.input("Search this session", "keyword");
      if (query?.trim()) await browseEntries(ctx, { ...session, entries: findInSession(session, query.trim()) });
    } else if (action === "Star session" || action === "Unstar session") {
      const existing = loadBookmarks().find((item) => item.kind === "session" && item.sessionId === session.id);
      const starred = toggleBookmark({
        kind: "session",
        sessionFile: session.file,
        sessionId: session.id,
        label: existing?.label || session.name || shorten(session.entries[0]?.text || "session", 80),
        createdAt: existing?.createdAt || new Date().toISOString(),
        preview: shorten(session.entries.find((entry) => entry.role === "user")?.text || "", 500),
        cwd: session.cwd,
      });
      ctx.ui.notify(`${starred ? "Starred" : "Unstarred"} session`, "info");
    } else if (action === "Resume session") {
      if (session.file === ctx.sessionManager.getSessionFile()) {
        ctx.ui.notify("That session is already active", "info");
      } else {
        await (ctx.switchSession as any)(session.file, { cwdOverride: session.cwd });
        return;
      }
    }
  }
}

export default function (pi: ExtensionAPI) {
  pi.registerCommand("finder", {
    description: "Open the interactive Pi Finder TUI",
    handler: async (args, ctx) => {
      const query = args.trim();
      await runFinderTui(ctx, { initialQuery: query, title: "Pi Finder — sessions" });
    },
  });

  pi.registerCommand("find", {
    description: "Keyword search messages in the current session: /find <keyword>",
    handler: async (args, ctx) => {
      const current = parseSession(ctx.sessionManager.getSessionFile());
      if (!current) {
        ctx.ui.notify("Could not read the current session", "warning");
        return;
      }
      await runFinderTui(ctx, {
        entries: current.entries,
        session: current,
        initialQuery: args.trim(),
        title: "Pi Finder — current session",
      });
    },
  });

  pi.registerCommand("stars", {
    description: "Browse starred Pi sessions and messages",
    handler: async (_args, ctx) => {
      const bookmarks = loadBookmarks();
      if (!bookmarks.length) {
        ctx.ui.notify("No starred sessions or messages yet", "info");
        return;
      }
      const sessions = new Map(allSessions().map((session) => [session.id, session]));
      const choices = bookmarks.map((bookmark) => {
        const kind = bookmark.kind === "session" ? "session" : "message";
        return `★ ${kind}: ${bookmark.label} — ${shorten(bookmark.preview || "", 100)}`;
      });
      const choice = await ctx.ui.select("Pi Finder — Stars", [...choices, "Cancel"]);
      if (!choice || choice === "Cancel") return;
      const index = choices.indexOf(choice);
      const bookmark = bookmarks[index];
      if (!bookmark) return;
      const session = sessions.get(bookmark.sessionId) || parseSession(bookmark.sessionFile);
      if (!session) {
        ctx.ui.notify("The bookmarked session is no longer available", "warning");
        return;
      }
      if (bookmark.kind === "session") await browseSession(ctx, session);
      else {
        const entry = session.entries.find((item) => item.id === bookmark.entryId);
        if (entry) await browseEntries(ctx, { ...session, entries: [entry] });
        else ctx.ui.notify("The bookmarked message is no longer available", "warning");
      }
    },
  });

  // Keep Pi's native /tree labels in sync for messages bookmarked in the active session.
  pi.on("session_start", async (_event, ctx) => {
    const currentFile = ctx.sessionManager.getSessionFile();
    const currentId = ctx.sessionManager.getSessionId();
    for (const bookmark of loadBookmarks().filter((item) => item.kind === "entry" && item.sessionId === currentId)) {
      if (bookmark.sessionFile !== currentFile || !bookmark.entryId) continue;
      pi.setLabel(bookmark.entryId, bookmark.label);
    }
  });
}
