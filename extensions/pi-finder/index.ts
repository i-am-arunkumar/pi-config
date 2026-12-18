import { getAgentDir, type ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { matchesKey, truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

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
  sessionId?: string;
  sessionFile?: string;
  sessionCwd?: string;
  sessionName?: string;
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

const AGENT_DIR = getAgentDir();
const STORE_DIR = join(AGENT_DIR, "pi-finder");
const STORE_FILE = join(STORE_DIR, "bookmarks.json");
const INDEX_FILE = join(STORE_DIR, "index.json");
const INDEX_TEMP_FILE = join(STORE_DIR, `index.json.tmp-${process.pid}`);
const INDEX_VERSION = 1;
const MAX_SESSIONS = 2500;
const MAX_PREVIEW = 900;

const finderRuntime = globalThis as typeof globalThis & {
  __piFinderPendingSessionName?: { sessionId: string; name: string };
};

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

function sessionFiles(sessionDir = join(AGENT_DIR, "sessions")): string[] {
  const files: string[] = [];
  const defaultSessions = join(AGENT_DIR, "sessions");
  const defaultArchive = join(AGENT_DIR, "sessions-archive");
  // Pi's default getSessionDir() is project-specific (sessions/<project-slug>),
  // not the sessions root. Scan the whole root so Finder includes other projects.
  for (const root of new Set([defaultSessions, sessionDir, defaultArchive].map((root) => resolve(root)))) {
    walk(root, files);
  }
  return [...new Set(files)].slice(0, MAX_SESSIONS);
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

type IndexedSession = { size: number; mtimeMs: number; session: FinderSession };
type SessionIndex = { version: number; sessions: Record<string, IndexedSession> };

function loadSessionIndex(): SessionIndex {
  try {
    const index = JSON.parse(readFileSync(INDEX_FILE, "utf8")) as SessionIndex;
    if (index.version === INDEX_VERSION && index.sessions && typeof index.sessions === "object") return index;
  } catch {}
  return { version: INDEX_VERSION, sessions: {} };
}

function saveSessionIndex(index: SessionIndex): void {
  mkdirSync(STORE_DIR, { recursive: true });
  try {
    writeFileSync(INDEX_TEMP_FILE, `${JSON.stringify(index)}\n`, "utf8");
    renameSync(INDEX_TEMP_FILE, INDEX_FILE);
  } catch {
    try { writeFileSync(INDEX_FILE, `${JSON.stringify(index)}\n`, "utf8"); } catch {}
    try { unlinkSync(INDEX_TEMP_FILE); } catch {}
  }
}

function allSessions(sessionDir = join(AGENT_DIR, "sessions")): FinderSession[] {
  const files = sessionFiles(sessionDir);
  const previous = loadSessionIndex();
  const indexed: Record<string, IndexedSession> = {};
  const sessions: FinderSession[] = [];
  let indexChanged = Object.keys(previous.sessions).length !== files.length;

  for (const file of files) {
    try {
      const stat = statSync(file);
      const cached = previous.sessions[file];
      let session = cached && cached.size === stat.size && cached.mtimeMs === stat.mtimeMs
        ? cached.session
        : parseSession(file);
      if (!cached || cached.size !== stat.size || cached.mtimeMs !== stat.mtimeMs) indexChanged = true;
      if (!session) continue;
      indexed[file] = { size: stat.size, mtimeMs: stat.mtimeMs, session };
      sessions.push(session);
    } catch {
      // Ignore files that disappear or become unreadable during the scan.
      indexChanged = true;
    }
  }
  if (indexChanged) saveSessionIndex({ version: INDEX_VERSION, sessions: indexed });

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
  const title = `${session.parentSession ? "[CHILD] " : ""}${session.name || shorten(session.entries.find((e) => e.role === "user")?.text || "Untitled session", 100)}`;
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
  pi: ExtensionAPI,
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

  const sessions = options.sessions ?? allSessions(ctx.sessionManager.getSessionDir());
  const initialEntries = options.entries;
  const currentDirectory = ctx.cwd || ctx.sessionManager.getCwd();
  await ctx.ui.custom<void>((tui: any, theme: any, keybindings: any, done: (value: void) => void) => {
    let mode: "sessions" | "messages" | "detail" = initialEntries ? "messages" : "sessions";
    let activeView: "sessions" | "current-dir" | "messages" = initialEntries ? "messages" : "sessions";
    let query = options.initialQuery ?? "";
    let filtering = query.length > 0;
    let starredOnly = false;
    let roleFilter: "all" | "user" | "assistant" | "tool" = "all";
    let selected = 0;
    let scroll = 0;
    let currentSession = options.session;
    let viewingAllMessages = false;
    let currentEntry: FinderEntry | undefined;
    let cachedWidth: number | undefined;
    let cachedLines: string[] | undefined;

    const invalidate = () => {
      cachedWidth = undefined;
      cachedLines = undefined;
    };

    const matches = (value: string, needle: string) =>
      !needle || value.toLocaleLowerCase().includes(needle.toLocaleLowerCase());

    const visibleSessions = () => {
      const bookmarks = loadBookmarks();
      return sessions.filter((session) =>
        (activeView !== "current-dir" || (session.cwd && resolve(session.cwd) === resolve(currentDirectory))) &&
        (!starredOnly || isBookmarked(bookmarks, { kind: "session", sessionId: session.id })) &&
        matches(
          `${session.name ?? ""} ${session.parentSession ?? ""} ${session.cwd} ${session.entries.map((entry) => entry.text).join(" ")}`,
          query,
        ),
      );
    };

    const visibleEntries = () => {
      const source = initialEntries ?? (currentSession && !viewingAllMessages ? currentSession.entries : (mode === "messages"
        ? sessions.flatMap((session) => session.entries.map((entry) => ({
            ...entry,
            sessionId: session.id,
            sessionFile: session.file,
            sessionCwd: session.cwd,
            sessionName: session.name,
          })))
        : []));
      const roleQuery = query.match(/^(tool|user|agent):\s*/i);
      const requestedRole = roleQuery?.[1]?.toLowerCase();
      const requestedRoleName = requestedRole === "agent" ? "assistant" : requestedRole === "tool" ? "toolResult" : requestedRole;
      const effectiveRole = roleFilter !== "all" ? (roleFilter === "tool" ? "toolResult" : roleFilter) : requestedRoleName;
      const textQuery = roleQuery ? query.slice(roleQuery[0].length) : query;
      const bookmarks = loadBookmarks();
      return source.filter((entry) =>
        (!effectiveRole || entry.role === effectiveRole) &&
        (!starredOnly || isBookmarked(bookmarks, {
          kind: "entry",
          sessionId: viewingAllMessages && entry.sessionId ? entry.sessionId : currentSession?.id || entry.sessionId || "",
          entryId: entry.id,
        })) && matches(`${entry.text} ${entry.sessionName ?? ""} ${entry.sessionCwd ?? ""}`, textQuery),
      ).sort((a, b) => {
        const timestampA = a.timestamp ? Date.parse(a.timestamp) : 0;
        const timestampB = b.timestamp ? Date.parse(b.timestamp) : 0;
        return timestampB - timestampA;
      });
    };

    const isTopLevel = () => !initialEntries && (!currentSession || viewingAllMessages);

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
        viewingAllMessages = false;
        mode = "messages";
        query = "";
        selected = 0;
        scroll = 0;
      } else if (mode === "messages") {
        currentEntry = visibleEntries()[selected];
        if (!currentEntry) return;
        if (viewingAllMessages && currentEntry.sessionId) {
          currentSession = sessions.find((session) => session.id === currentEntry!.sessionId);
        }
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
        const entrySession = (viewingAllMessages && entry?.sessionId
          ? sessions.find((session) => session.id === entry.sessionId)
          : undefined) ?? currentSession;
        if (!entry || !entrySession) return;
        const existing = bookmarks.find(
          (item) => item.kind === "entry" && item.sessionId === entrySession.id && item.entryId === entry.id,
        );
        toggleBookmark({
          kind: "entry",
          sessionFile: entrySession.file,
          sessionId: entrySession.id,
          entryId: entry.id,
          label: existing?.label || `${entry.role}-${new Date().toISOString().slice(0, 10)}`,
          createdAt: existing?.createdAt || new Date().toISOString(),
          preview: shorten(entry.text, 500),
          cwd: entrySession.cwd,
        });
        if (entrySession.file === ctx.sessionManager.getSessionFile()) {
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
      const topLevel = isTopLevel() && mode !== "detail";
      const help = mode === "detail"
        ? "↑↓ scroll   s star/unstar   ←/esc back"
        : mode === "sessions"
          ? `${topLevel ? "Tab / click tab: cycle views   " : ""}/ filter   chips: all/user/agent/tool/starred   ↑↓ move   enter open   alt+s or click ☆ to star   r/alt+r resume   x delete`
          : `${topLevel ? "Tab / click tab: cycle views   " : ""}/ filter   chips: all/user/agent/tool/starred   ↑↓ move   enter preview   alt+s or click ☆ to star`;
      const activeSessionName = ctx.sessionManager.getSessionName?.();
      lines.push(theme.fg("accent", `${title}${activeSessionName ? ` — ${activeSessionName}` : ""}${filtering ? `  /${query}` : query ? `  [${query}]` : ""}`));
      lines.push(theme.fg("dim", help));
      if (topLevel) {
        const allTab = activeView === "sessions" ? "[All sessions]" : " All sessions ";
        const hereTab = activeView === "current-dir" ? "[This directory]" : " This directory ";
        const messagesTab = activeView === "messages" ? "[Messages]" : " Messages ";
        lines.push(theme.fg("accent", `${allTab}  ${hereTab}  ${messagesTab}`));
        const chips = mode === "messages"
          ? ["All", "User", "Agent", "Tool", "Starred"]
          : ["All", "Starred"];
        const activeChip = mode === "messages"
          ? (starredOnly ? "Starred" : roleFilter === "all" ? "All" : roleFilter === "assistant" ? "Agent" : roleFilter[0].toUpperCase() + roleFilter.slice(1))
          : (starredOnly ? "Starred" : "All");
        lines.push(theme.fg("muted", chips.map((chip) => chip === activeChip ? `[${chip}]` : ` ${chip} `).join("  ")));
      }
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
            const entrySessionId = currentSession?.id || item.sessionId || "";
            const entryText = entryLabel(item, bookmarks, entrySessionId);
            label = viewingAllMessages && item.sessionName
              ? `${tableCell(item.sessionName, Math.max(8, Math.floor(width * 0.22)))} │ ${entryText}`
              : entryText;
          }
          lines.push(theme.fg(active ? "accent" : "text", `${active ? "❯" : " "} ${label}`));
        }
        if (!items.length) lines.push(theme.fg("muted", "No matches"));
        lines.push("");
        const previewEntry = mode === "sessions"
          ? undefined
          : visibleEntries()[selected];
        const selectedSession = mode === "sessions" ? visibleSessions()[selected] : undefined;
        const preview = mode === "sessions"
          ? selectedSession?.entries.find((entry) => entry.role === "assistant")?.text || selectedSession?.entries[0]?.text || ""
          : previewEntry?.text || "";
        if (selectedSession) lines.push(theme.fg("muted", `Session ID: ${selectedSession.id}`));
        if (mode === "messages" && viewingAllMessages && previewEntry) {
          lines.push(theme.fg("muted", `From: ${previewEntry.sessionName || previewEntry.sessionId || "session"}`));
        }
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
      handleMouse(event: any) {
        if (event.type === "wheel") {
          if (mode === "detail") scroll = Math.max(0, scroll + (event.wheelDelta ?? 0));
          else move((event.wheelDelta ?? 0) < 0 ? -1 : 1);
          invalidate();
          tui.requestRender();
          return { handled: true };
        }
        if (event.type !== "click") return;
        if (mode === "detail") return;
        if (isTopLevel() && mode !== "detail" && event.y === 2) {
          activeView = event.x < 16 ? "sessions" : event.x < 34 ? "current-dir" : "messages";
          mode = activeView === "messages" ? "messages" : "sessions";
          currentSession = undefined;
          viewingAllMessages = activeView === "messages";
          selected = 0;
          scroll = 0;
          query = "";
          filtering = false;
          roleFilter = "all";
          starredOnly = false;
          invalidate();
          tui.requestRender();
          return { handled: true };
        }
        if (isTopLevel() && mode !== "detail" && event.y === 3) {
          const chips = mode === "messages" ? ["All", "User", "Agent", "Tool", "Starred"] : ["All", "Starred"];
          let cursor = 0;
          const chip = chips.find((item) => {
            const start = cursor;
            cursor += item.length + 4;
            return event.x >= start && event.x < cursor;
          });
          if (chip) {
            starredOnly = chip === "Starred";
            roleFilter = chip === "Agent" ? "assistant" : chip === "User" ? "user" : chip === "Tool" ? "tool" : "all";
            selected = 0;
            scroll = 0;
            invalidate();
            tui.requestRender();
            return { handled: true, focus: true };
          }
        }
        const firstRow = isTopLevel() ? (mode === "sessions" ? 6 : 5) : 3;
        const row = event.y - firstRow + scroll;
        if (row < 0 || row >= listLength()) return;
        selected = row;
        const starColumn = mode === "sessions" || !viewingAllMessages
          ? 3
          : Math.max(8, Math.floor(event.width * 0.22)) + 5;
        if (event.x >= starColumn - 2 && event.x <= starColumn + 1) {
          toggleCurrent();
          return { handled: true, focus: true };
        }
        if ((event.clickCount ?? 1) >= 2) selectCurrent();
        else {
          invalidate();
          tui.requestRender();
        }
        return { handled: true, focus: true };
      },
      handleInput(data: string) {
        // Alt+S is kept separate from printable `s`, which remains searchable.
        // TUI terminals commonly encode Alt+key as ESC followed by the key.
        if (matchesKey(data, "alt+s") || data === "\x1bs" || data === "\x1bS") {
          toggleCurrent();
          return;
        }
        // Slash explicitly enters filter mode; printable keys outside filter mode
        // never leak into Pi's cancel bindings.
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
            if (activeView === "messages") activeView = "sessions";
            currentSession = undefined;
            viewingAllMessages = false;
            query = "";
            selected = 0;
            invalidate();
            tui.requestRender();
          } else {
            done(undefined);
          }
          return;
        }
        if (isTopLevel() && data === "\t") {
          activeView = activeView === "sessions" ? "current-dir" : activeView === "current-dir" ? "messages" : "sessions";
          mode = activeView === "messages" ? "messages" : "sessions";
          currentSession = undefined;
          viewingAllMessages = activeView === "messages";
          selected = 0;
          scroll = 0;
          query = "";
          filtering = false;
          invalidate();
          tui.requestRender();
        } else if (keybindings.matches(data, "tui.select.up")) {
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
        } else if (!filtering && (data === "s" || data === "S") && mode !== "detail") {
          toggleCurrent();
        } else if (!filtering && (data === "f" || data === "F") && mode !== "detail") {
          starredOnly = !starredOnly;
          selected = 0;
          scroll = 0;
          invalidate();
          tui.requestRender();
        } else if (!filtering && mode === "sessions" && (data === "x" || data === "X")) {
          const session = visibleSessions()[selected];
          if (session) {
            void deleteSessionFromFinder(ctx, session).then((deleted) => {
              if (!deleted) return;
              const index = sessions.findIndex((item) => item.id === session.id);
              if (index >= 0) sessions.splice(index, 1);
              selected = Math.min(selected, Math.max(0, visibleSessions().length - 1));
              scroll = Math.min(scroll, selected);
              invalidate();
              tui.requestRender();
            });
          }
        } else if (mode === "sessions" && ((data === "r" && !filtering) || data === "\x1br" || data === "\x1bR")) {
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

async function renameSessionInFinder(pi: ExtensionAPI, ctx: any, session: FinderSession): Promise<void> {
  const currentFile = ctx.sessionManager.getSessionFile();
  if (session.file !== currentFile) {
    const confirmed = await ctx.ui.confirm(
      "Naming another session uses Pi's native /name behavior and will switch to that session. Continue?",
      session.name || displayPath(session.file),
    );
    if (!confirmed) return;
  }
  const name = await ctx.ui.input("Session name (Pi /name)", session.name || "");
  if (!name?.trim()) return;
  const normalizedName = name.trim();
  if (session.file === currentFile) {
    pi.setSessionName(normalizedName);
    ctx.ui.notify(`Session name set: ${pi.getSessionName() ?? normalizedName}`, "info");
    return;
  }

  const pending = { sessionId: session.id, name: normalizedName };
  finderRuntime.__piFinderPendingSessionName = pending;
  try {
    const result = await ctx.switchSession(session.file, { cwdOverride: session.cwd });
    if (result?.cancelled && finderRuntime.__piFinderPendingSessionName === pending) {
      finderRuntime.__piFinderPendingSessionName = undefined;
      ctx.ui.notify("Session switch cancelled; name was not changed.", "info");
    }
  } catch (error) {
    if (finderRuntime.__piFinderPendingSessionName === pending) finderRuntime.__piFinderPendingSessionName = undefined;
    ctx.ui.notify(`Could not switch sessions: ${error instanceof Error ? error.message : String(error)}`, "error");
  }
}

async function deleteSessionFromFinder(ctx: any, session: FinderSession): Promise<boolean> {
  const sessionFile = resolve(session.file);
  if (sessionFile === resolve(ctx.sessionManager.getSessionFile() || "")) {
    ctx.ui.notify("The active session cannot be deleted. Switch to another session first.", "warning");
    return false;
  }
  if (!sessionFile.endsWith(".jsonl")) {
    ctx.ui.notify("Refusing to delete a file that is not a Pi session JSONL.", "error");
    return false;
  }
  const roots = [
    join(AGENT_DIR, "sessions"),
    join(AGENT_DIR, "sessions-archive"),
    ctx.sessionManager.getSessionDir(),
  ].map((root: string) => resolve(root));
  const managed = roots.some((root) => {
    const relativeFile = relative(root, sessionFile);
    return relativeFile !== "" && relativeFile !== ".." && !relativeFile.startsWith(`..${sep}`) && !isAbsolute(relativeFile);
  });
  if (!managed) {
    ctx.ui.notify("Refusing to delete a session outside Pi's configured session directories.", "error");
    return false;
  }
  try {
    const stat = lstatSync(sessionFile);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error("not a regular session file");
  } catch {
    ctx.ui.notify("The session file is missing or is not a regular file.", "warning");
    return false;
  }
  const confirmed = await ctx.ui.confirm(
    "Permanently delete this session? This cannot be undone.",
    `${session.name || session.id}
${displayPath(sessionFile)}`,
  );
  if (!confirmed) return false;

  try {
    unlinkSync(sessionFile);
    const bookmarks = loadBookmarks();
    const remainingBookmarks = bookmarks.filter((bookmark) => bookmark.sessionId !== session.id);
    if (remainingBookmarks.length !== bookmarks.length) saveBookmarks(remainingBookmarks);
    const index = loadSessionIndex();
    if (index.sessions[sessionFile]) {
      delete index.sessions[sessionFile];
      saveSessionIndex(index);
    }
    ctx.ui.notify(`Deleted session ${session.id}`, "info");
    return true;
  } catch (error) {
    ctx.ui.notify(`Could not delete session: ${error instanceof Error ? error.message : String(error)}`, "error");
    return false;
  }
}

async function browseSession(pi: ExtensionAPI, ctx: any, session: FinderSession): Promise<void> {
  while (true) {
    const bookmarks = loadBookmarks();
    const action = await ctx.ui.select(
      `${session.parentSession ? "[DERIVED SESSION] " : ""}${session.name || "Session"}\n${session.parentSession ? `Parent session: ${displayPath(session.parentSession)}\n` : ""}${displayPath(session.file)}\n${session.cwd}`,
      [
        "Browse all messages",
        "Browse agent responses",
        "Search within this session",
        ...(session.parentSession ? ["Open parent session"] : []),
        "Set session name with Pi /name",
        "Delete session",
        isBookmarked(bookmarks, { kind: "session", sessionId: session.id }) ? "Unstar session" : "Star session",
        "Resume session",
        "Back",
      ],
    );
    if (!action || action === "Back") return;
    if (action === "Browse all messages") await browseEntries(ctx, session);
    else if (action === "Browse agent responses") await browseEntries(ctx, session, true);
    else if (action === "Open parent session") {
      const parent = session.parentSession ? parseSession(session.parentSession) : undefined;
      if (parent) await browseSession(pi, ctx, parent);
      else ctx.ui.notify("The parent session file could not be found.", "warning");
    } else if (action === "Set session name with Pi /name") {
      await renameSessionInFinder(pi, ctx, session);
    } else if (action === "Delete session") {
      if (await deleteSessionFromFinder(ctx, session)) return;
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
      await runFinderTui(pi, ctx, { initialQuery: query, title: "Pi Finder — sessions" });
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
      await runFinderTui(pi, ctx, {
        entries: current.entries,
        session: current,
        initialQuery: args.trim(),
        title: "Pi Finder — current session",
      });
    },
  });

  pi.registerCommand("star-last", {
    description: "Star the most recent assistant response in this session",
    handler: async (_args, ctx) => {
      const sessionId = ctx.sessionManager.getSessionId();
      const sessionFile = ctx.sessionManager.getSessionFile();
      const branch = ctx.sessionManager.getBranch();
      const lastAssistant = [...branch].reverse().find((entry: any) =>
        entry.type === "message" &&
        entry.message?.role === "assistant" &&
        textOf(entry.message?.content).trim().length > 0,
      ) as any;
      if (!lastAssistant?.id || !sessionId || !sessionFile) {
        ctx.ui.notify("No assistant response to star in this session.", "warning");
        return;
      }
      const bookmarks = loadBookmarks();
      if (isBookmarked(bookmarks, { kind: "entry", sessionId, entryId: lastAssistant.id })) {
        ctx.ui.notify("The latest assistant response is already starred.", "info");
        return;
      }
      const text = textOf(lastAssistant.message.content);
      const label = `agent-${new Date().toISOString().slice(0, 10)}`;
      toggleBookmark({
        kind: "entry",
        sessionFile,
        sessionId,
        entryId: lastAssistant.id,
        label,
        createdAt: new Date().toISOString(),
        preview: shorten(text, 500),
        cwd: ctx.cwd,
      });
      pi.setLabel(lastAssistant.id, label);
      ctx.ui.notify("Starred the latest assistant response.", "info");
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
      const sessions = new Map(allSessions(ctx.sessionManager.getSessionDir()).map((session) => [session.id, session]));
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
      if (bookmark.kind === "session") await browseSession(pi, ctx, session);
      else {
        const entry = session.entries.find((item) => item.id === bookmark.entryId);
        if (entry) await browseEntries(ctx, { ...session, entries: [entry] });
        else ctx.ui.notify("The bookmarked message is no longer available", "warning");
      }
    },
  });

  // Keep Pi's native /tree labels in sync for messages bookmarked in the active session.
  pi.on("session_start", async (_event, ctx) => {
    const pendingName = finderRuntime.__piFinderPendingSessionName;
    if (pendingName && ctx.sessionManager.getSessionId() === pendingName.sessionId) {
      finderRuntime.__piFinderPendingSessionName = undefined;
      pi.setSessionName(pendingName.name);
      ctx.ui.notify(`Session name set: ${pi.getSessionName() ?? pendingName.name}`, "info");
    }
    const currentFile = ctx.sessionManager.getSessionFile();
    const currentId = ctx.sessionManager.getSessionId();
    for (const bookmark of loadBookmarks().filter((item) => item.kind === "entry" && item.sessionId === currentId)) {
      if (bookmark.sessionFile !== currentFile || !bookmark.entryId) continue;
      pi.setLabel(bookmark.entryId, bookmark.label);
    }
  });
}
