import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";
import type { ArtifactRecord } from "./types.js";
import { StatsManager } from "./stats.js";

export * from "./stats.js";
export * from "./read_cache.js";

export interface DehydratedStageHandoff {
  stageId: string;
  stageTitle: string;
  verifiedArtifacts: ArtifactRecord[];
  contractSummary: string;
  rawLogFilePath: string;
  tokenSavingsRatio: string;
  timestamp: number;
  topologyHints?: {
    importedModules?: string[];
    exportedSymbols?: string[];
  };
}

const MAX_LOG_SIZE_BYTES = 10 * 1024 * 1024; // 10MB Single-stage log truncation upper limit
const MAX_TOTAL_DISK_BYTES = 200 * 1024 * 1024; // 200MB Total running archive quota

const BINARY_EXTS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".bmp", ".svg",
  ".exe", ".dll", ".so", ".dylib", ".wasm", ".zip", ".tar", ".gz",
  ".7z", ".pdf", ".db", ".sqlite", ".bin"
]);

const IMPORT_REGEX = /(?:import\s+(?:\{[^}]+\}|\w+|\*\s+as\s+\w+)\s+from\s+["']([^"']+)["']|require\(["']([^"']+)["']\))/g;
const EXPORT_REGEX = /export\s+(?:async\s+)?(?:const|let|var|class|interface|type|enum|function)\s+(\w+)/g;
const NAMED_EXPORT_BLOCK_REGEX = /export\s*\{\s*([^}]+)\s*\}/g;

const INTERACTIVE_PATTERNS = [
  /\[y\/n\]/i,
  /\(y\/n\)/i,
  /\[yes\/no\]/i,
  /are you sure/i,
  /press any key/i,
  /password:/i,
  /enter pass phrase/i,
  /\? /
];

const ERROR_LINE_PATTERN = /(error[:\s]|fatal[:\s]|failed[:\s]|exception[:\s]|panic[:\s]|traceback)/i;
const ANSI_ESCAPE_REGEX = /\x1b\[[0-9;]*[a-zA-Z]|\x1b\([a-zA-Z]/g;

export class ContextDehydrator {
  /**
   * Per-workspace "most recent dehydrated log" pointer. A single static string
   * leaked across projects: opening a second workspace pointed inspect/logs at
   * the first workspace's file.
   */
  private static latestLogPaths = new Map<string, string>();
  private runsDir: string;
  private baseDir: string;
  private cwd: string;
  private stats: StatsManager;
  private lastCommandRecord: {
    command: string;
    timestamp: number;
    outputDigest: string;
    mutationCount: number;
  } | null = null;
  private workspaceMutationCount = 0;

  constructor(cwd: string = process.cwd(), blueprintId: string = "default") {
    this.cwd = path.resolve(cwd);
    this.baseDir = path.join(cwd, ".pi", "toolflow", "runs");
    this.runsDir = path.join(this.baseDir, blueprintId);
    this.stats = new StatsManager(cwd);
    try {
      fs.mkdirSync(this.runsDir, { recursive: true });
    } catch (_) {}
  }

  public recordWorkspaceMutation(): void {
    this.workspaceMutationCount++;
  }

  private dehydrateCount: number = 0;

  private static workspaceKey(cwd: string): string {
    // Windows drive letters and separators are case-insensitive.
    return path.resolve(cwd).replace(/\\/g, "/").toLowerCase();
  }

  public static getLatestLogPath(cwd?: string): string | null {
    if (cwd) {
      return ContextDehydrator.latestLogPaths.get(ContextDehydrator.workspaceKey(cwd)) ?? null;
    }
    const byProcessCwd = ContextDehydrator.latestLogPaths.get(ContextDehydrator.workspaceKey(process.cwd()));
    if (byProcessCwd) return byProcessCwd;
    let last: string | null = null;
    for (const v of ContextDehydrator.latestLogPaths.values()) last = v;
    return last;
  }

  public static setLatestLogPath(filePath: string, cwd: string = process.cwd()): void {
    ContextDehydrator.latestLogPaths.set(ContextDehydrator.workspaceKey(cwd), filePath);
  }

  private getDirectorySizeBytes(dirPath: string): number {
    let total = 0;
    try {
      if (!fs.existsSync(dirPath)) return 0;
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
          total += this.getDirectorySizeBytes(full);
        } else if (entry.isFile()) {
          total += fs.statSync(full).size;
        }
      }
    } catch (_) {}
    return total;
  }

  /**
   * Clean up excessive or expired log slice files in a single running directory (Keep recent by default 50 files,The total size does not exceed 30MB)
   */
  public pruneRunLogs(
    dirPath: string = this.runsDir,
    maxFiles: number = 50,
    maxAgeMs: number = 7 * 24 * 60 * 60 * 1000,
    maxBytes: number = 30 * 1024 * 1024
  ): string[] {
    const deleted: string[] = [];
    try {
      if (!fs.existsSync(dirPath)) return deleted;
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      const logFiles = entries
        .filter(e => e.isFile() && e.name.endsWith(".log"))
        .map(e => {
          const fullPath = path.join(dirPath, e.name);
          const stat = fs.statSync(fullPath);
          return { name: e.name, fullPath, mtimeMs: stat.mtimeMs, sizeBytes: stat.size };
        })
        .filter(f => f.fullPath !== ContextDehydrator.getLatestLogPath(this.cwd)) // Protect the latest log pointer of the current workspace
        .sort((a, b) => a.mtimeMs - b.mtimeMs); // Oldest first

      const now = Date.now();
      let totalSize = logFiles.reduce((acc, f) => acc + f.sizeBytes, 0);
      const retained = [...logFiles];

      for (const file of logFiles) {
        const isTooOld = now - file.mtimeMs > maxAgeMs;
        const isExceedingCount = retained.length > maxFiles;
        const isExceedingQuota = totalSize > maxBytes;

        if (isTooOld || isExceedingCount || isExceedingQuota) {
          try {
            fs.unlinkSync(file.fullPath);
            totalSize -= file.sizeBytes;
            const idx = retained.findIndex(r => r.name === file.name);
            if (idx >= 0) retained.splice(idx, 1);
            deleted.push(file.name);
          } catch (_) {}
        }
      }
    } catch (_) {}
    return deleted;
  }

  /**
   * Clean up the dehydration archive running directory that has expired or exceeded the capacity quota (LRU + 200MB hard quota)
   */
  public pruneOldRuns(
    maxRuns: number = 10,
    maxAgeMs: number = 7 * 24 * 60 * 60 * 1000,
    maxDiskBytes: number = MAX_TOTAL_DISK_BYTES
  ): string[] {
    const deletedDirs: string[] = [];
    try {
      if (!fs.existsSync(this.baseDir)) return deletedDirs;
      const entries = fs.readdirSync(this.baseDir, { withFileTypes: true });
      const runFolders = entries
        .filter(e => e.isDirectory())
        .map(e => {
          const fullPath = path.join(this.baseDir, e.name);
          const stat = fs.statSync(fullPath);
          const sizeBytes = this.getDirectorySizeBytes(fullPath);
          return { name: e.name, fullPath, mtimeMs: stat.mtimeMs, sizeBytes };
        })
        .filter(f => f.fullPath !== this.runsDir) // Protect currently executing Run,Only implement quota management for the remaining historical running directories
        .sort((a, b) => a.mtimeMs - b.mtimeMs); // Ascending order,oldest first (Index 0 is Oldest)

      const now = Date.now();
      let totalSize = runFolders.reduce((acc, f) => acc + f.sizeBytes, 0);
      const retained = [...runFolders];

      for (const folder of runFolders) {
        const isTooOld = now - folder.mtimeMs > maxAgeMs;
        const isExceedingCount = retained.length > maxRuns;
        const isExceedingQuota = totalSize > maxDiskBytes;

        if (isTooOld || isExceedingCount || isExceedingQuota) {
          try {
            fs.rmSync(folder.fullPath, { recursive: true, force: true });
            totalSize -= folder.sizeBytes;
            const idx = retained.findIndex(r => r.name === folder.name);
            if (idx >= 0) retained.splice(idx, 1);
            deletedDirs.push(folder.name);
          } catch (_) {}
        }
      }
      // In-depth inventory of the current running directory,clear current Run Internal backlog of old log slices
      this.pruneRunLogs(this.runsDir);
    } catch (_) {}
    return deletedDirs;
  }

  /**
   * Archive the huge original debugging and execution logs in the stage,Return dehydrated triplet,Automatically extract topology dependency hints
   */
  public dehydrateStageLog(
    stageId: string,
    stageTitle: string,
    rawLogs: string,
    artifacts: ArtifactRecord[],
    contractSummary: string
  ): DehydratedStageHandoff {
    const logFileName = `stage_${stageId}_raw.log`;
    const rawLogFilePath = path.join(this.runsDir, logFileName);

    // V8 Heap memory and oversized log disk truncation protection (based on UTF-8 Precise measurement of byte length)
    const rawStr = typeof rawLogs === "string" ? rawLogs : String(rawLogs ?? "");
    const byteLen = Buffer.byteLength(rawStr, "utf-8");
    let sanitizedLogs = rawStr;
    if (byteLen > MAX_LOG_SIZE_BYTES) {
      const head = rawStr.slice(0, 1024 * 1024);
      const tail = rawStr.slice(-1024 * 1024);
      sanitizedLogs = `${head}\n\n... [TOOLFLOW LOG TRUNCATED: Exceeded 10MB safety cap, original size: ${byteLen} bytes] ...\n\n${tail}`;
    }

    try {
      fs.writeFileSync(rawLogFilePath, sanitizedLogs, "utf-8");
    } catch (_) {}

    // Analyze the import and export symbol topology involved in the product (Skip binaries)
    const importedModules: string[] = [];
    const exportedSymbols: string[] = [];
    for (const art of artifacts) {
      const ext = path.extname(art.path).toLowerCase();
      if (!BINARY_EXTS.has(ext) && fs.existsSync(art.path)) {
        try {
          const content = fs.readFileSync(art.path, "utf-8").slice(0, 32768);
          // match ES Module and CommonJS import
          const importMatches = content.matchAll(IMPORT_REGEX);
          for (const m of importMatches) {
            const mod = m[1] || m[2];
            if (mod && !importedModules.includes(mod)) importedModules.push(mod);
          }

          // Match all types export statement (function / async function / class / interface / type / enum / const / let)
          const exportMatches = content.matchAll(EXPORT_REGEX);
          for (const m of exportMatches) {
            if (m[1] && !exportedSymbols.includes(m[1])) exportedSymbols.push(m[1]);
          }

          // match export { a, b, c }
          const namedExportBlock = content.matchAll(NAMED_EXPORT_BLOCK_REGEX);
          for (const block of namedExportBlock) {
            if (block[1]) {
              const names = block[1].split(",").map(n => n.trim().split(/\s+as\s+/)[0].trim()).filter(Boolean);
              for (const n of names) {
                if (!exportedSymbols.includes(n)) exportedSymbols.push(n);
              }
            }
          }
        } catch (_) {}
      }
    }

    return {
      stageId,
      stageTitle,
      verifiedArtifacts: artifacts,
      contractSummary,
      rawLogFilePath,
      tokenSavingsRatio: ">95%",
      timestamp: Date.now(),
      topologyHints: (importedModules.length > 0 || exportedSymbols.length > 0)
        ? { importedModules, exportedSymbols }
        : undefined
    };
  }

  /**
   * Formatted to inject next Stage Compact context-sensitive words (<150 Token)
   */
  public formatHandoffPrompt(handoff: DehydratedStageHandoff): string {
    const artifactList = handoff.verifiedArtifacts.length > 0
      ? handoff.verifiedArtifacts
          .map(a => `  - product: \`${a.path}\` (${a.sizeBytes} bytes, SHA: \`${(a.sha256 || "unknown").slice(0, 12)}\`)`)
          .join("\n")
      : "  - No physical files";

    const topologyInfo = handoff.topologyHints
      ? `\n[Code topology reference] Dependent modules: [${handoff.topologyHints.importedModules?.join(", ") || "none"}], Expose symbols: [${handoff.topologyHints.exportedSymbols?.join(", ") || "none"}]`
      : "";

    return [
      `[Delivery voucher for the previous stage] stage: ${handoff.stageTitle} (Physically released)`,
      `[Core interface and status] ${handoff.contractSummary}${topologyInfo}`,
      `[Verified physical product]\n${artifactList}`,
      `[Dehydration log archive] Detailed debugging logs have been downloaded to: \`${handoff.rawLogFilePath}\` (Pass if necessary read index on demand)`
    ].join("\n");
  }

  /**
   * ⚡ terminal ANSI Auxiliary functions to control character cleaning and progress bar folding
   */
  private sanitizeTerminalOutput(rawText: string): string {
    if (!rawText) return "";
    // 1. Remove ANSI Escape control characters,and will Windows CRLF (\r\n) Unified and normalized to \n
    let text = rawText.replace(ANSI_ESCAPE_REGEX, "").replace(/\r\n/g, "\n");

    // 2. Compression independent \r The generated screen refresh progress bar(For example npm install / wget / docker Download progress)
    // Only reserved by \r last line covered
    if (text.includes("\r")) {
      const parts = text.split("\n").map(line => {
        if (!line.includes("\r")) return line;
        const sub = line.split("\r").filter(s => s.trim().length > 0);
        return sub.length > 0 ? sub[sub.length - 1] : "";
      });
      text = parts.join("\n");
    }

    return text;
  }

  /**
   * Check if text is in interactive wait(Wait for user input,At this time, it is absolutely not allowed to be dehydrated and cut off.)
   */
  private isInteractiveWait(text: string): boolean {
    if (!text) return false;
    const trimmedTail = text.slice(-300).trim();
    return INTERACTIVE_PATTERNS.some(p => p.test(trimmedTail));
  }

  /**
   * Extract semantically peak error lines in the output (Semantic Peak Error Extraction)
   * Prioritize bottom-up fetch assertion failure,Panic,Compilation errors such as core high signal-to-noise ratio blocks,Prevent being swallowed by early warnings
   */
  private extractSemanticPeakErrors(lines: string[]): string[] {
    const PEAK_ERROR_PATTERN = /(?:AssertionError|FAIL:|FAILED|panic:|SyntaxError|TypeError|ReferenceError|error\s+TS\d+|Traceback\s+\(most\s+recent\s+call\s+last\)|Exception\s+in\s+thread|fatal\s+error|Uncaught\s+\w+Error)/i;
    const errorLines: string[] = [];

    for (let i = lines.length - 1; i >= 0; i--) {
      if (PEAK_ERROR_PATTERN.test(lines[i])) {
        const start = Math.max(0, i - 1);
        const end = Math.min(lines.length, i + 3);
        for (let j = start; j < end; j++) {
          if (!errorLines.includes(lines[j])) {
            errorLines.push(lines[j]);
          }
        }
        if (errorLines.length >= 8) break;
      }
    }

    if (errorLines.length === 0) {
      return this.extractKeyErrorLines(lines);
    }

    return errorLines.reverse();
  }

  /**
   * Extract key error lines from the output(Guaranteed to ensure even the middle part of dehydration,compile/Running core errors will not be swallowed)
   */
  private extractKeyErrorLines(lines: string[]): string[] {
    const errorLines: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      if (ERROR_LINE_PATTERN.test(lines[i])) {
        // Capture the error line and its context before and after 1 OK
        const start = Math.max(0, i - 1);
        const end = Math.min(lines.length, i + 2);
        for (let j = start; j < end; j++) {
          if (!errorLines.includes(lines[j])) {
            errorLines.push(lines[j]);
          }
        }
        if (errorLines.length >= 6) break; // Fetch most first 6 Line key error
      }
    }
    return errorLines;
  }

  /**
   * ⚡ Real-time single-shot tool output dehydration (Tool Result Dehydration)
   * when bash, powershell, fetch_content or heavy duty MCP When the output is too long,Automatically archive complete raw output to disk,
   * Only the digest and fingerprint are returned downstream,Completely blocking tens of thousands Token Spam logs pollute session context.
   */
  public dehydrateToolOutput(toolName: string, rawText: string, inputCommand?: string): { dehydrated: boolean; text: string; archivePath?: string } {
    if (!rawText || typeof rawText !== "string") return { dehydrated: false, text: rawText };

    // 1. terminal ANSI Control character purification and progress bar cleaning
    const sanitized = this.sanitizeTerminalOutput(rawText);

    // 2. Interactive waiting for absolute immunity(like [y/N], Password: wait),Never cut off,Prevent terminal interaction from being broken
    if (toolName === "bash" || toolName === "powershell") {
      if (this.isInteractiveWait(sanitized)) {
        return { dehydrated: false, text: sanitized };
      }

      // ⚡ infinite loop crusher (Loop Buster): Detection 45 Exactly repeat command execution without any file changes within seconds
      if (inputCommand && inputCommand.trim()) {
        const cmd = inputCommand.trim();
        const now = Date.now();
        const outputDigest = crypto.createHash("sha256").update(sanitized).digest("hex").slice(0, 16);
        if (
          this.lastCommandRecord &&
          this.lastCommandRecord.command === cmd &&
          (now - this.lastCommandRecord.timestamp) < 45000 &&
          this.lastCommandRecord.mutationCount === this.workspaceMutationCount &&
          this.lastCommandRecord.outputDigest === outputDigest
        ) {
          const elapsedSec = Math.round((now - this.lastCommandRecord.timestamp) / 1000);
          return {
            dehydrated: true,
            text: `[⚡ ToolFlow Loop Buster: Command "${cmd}" was re-executed within ${elapsedSec}s with zero workspace code changes. Output is identical to previous run. Avoid running repetitive commands without modifying files!]`
          };
        }
        this.lastCommandRecord = {
          command: cmd,
          timestamp: now,
          outputDigest,
          mutationCount: this.workspaceMutationCount
        };
      }
    }

    const lines = sanitized.split("\n");
    
    // ⚡ Set targeted intelligent thresholds and truncation windows for different types of tools
    let thresholdLines = 40;
    let thresholdBytes = 2500;
    let headCount = 15;
    let tailCount = 10;

    if (toolName === "grep" || toolName === "find") {
      // Search tool:The result is super 60 OK or 4000 Characters before doing dehydration,before reservation 25 Tiaohehou 15 bar matching,Ensure complete rendering of cross-file call points
      thresholdLines = 60;
      thresholdBytes = 4000;
      headCount = 25;
      tailCount = 15;
    } else if (toolName === "read") {
      // Reading tool:Normal source code reading will never be interrupted.;Only if a single exceed 600 Go and exceed 25KB Ultra-long archive protection
      thresholdLines = 600;
      thresholdBytes = 25000;
      headCount = 150;
      tailCount = 50;
    } else if (toolName === "bash" || toolName === "powershell") {
      // Terminal tools:overtake 35 OK or 2200 Character dehydration,before reservation 12 row and after 12 line error/tail
      thresholdLines = 35;
      thresholdBytes = 2200;
      headCount = 12;
      tailCount = 12;
    } else if (toolName === "fetch_content" || toolName === "web_search" || toolName === "get_search_content") {
      // ⚡ Network and crawler tools:Web pages and search content often contain a lot of useless HTML/Script/Long article,It’s easy to overwhelm the context
      thresholdLines = 25;
      thresholdBytes = 1500;
      headCount = 10;
      tailCount = 8;
    } else if (toolName.startsWith("computer_use_") || toolName.startsWith("cua_")) {
      // ⚡ Vision/Desktop automation tools:UIA Tree,Accessibility Tree and status diagnosis return massive tree nodes
      thresholdLines = 30;
      thresholdBytes = 2000;
      headCount = 12;
      tailCount = 8;
    } else if (toolName === "mcp" || toolName === "mcpScript") {
      // ⚡ Heavy duty exterior MCP Tool output:Truncate large JSON or object dump
      thresholdLines = 30;
      thresholdBytes = 2000;
      headCount = 10;
      tailCount = 10;
    }

    if (lines.length <= thresholdLines && sanitized.length < thresholdBytes) {
      return { dehydrated: false, text: sanitized };
    }

    const safeTool = toolName.replace(/[^a-zA-Z0-9_-]/g, "_");
    const filename = `tool_${safeTool}_${Date.now()}.log`;
    const fullPath = path.join(this.runsDir, filename);

    try {
      // Persist the SANITIZED text, not rawText: ANSI escapes and control bytes
      // are noise in an archive that exists to be grepped later. Cap the file so
      // a single pathological output cannot exceed the per-stage log budget.
      const archived =
        sanitized.length > MAX_LOG_SIZE_BYTES
          ? sanitized.slice(0, MAX_LOG_SIZE_BYTES) + "\n... [ToolFlow: archive truncated at 10MB]"
          : sanitized;
      fs.writeFileSync(fullPath, archived, "utf-8");
      ContextDehydrator.setLatestLogPath(fullPath, this.cwd);
      if (++this.dehydrateCount % 10 === 0) {
        this.pruneRunLogs(this.runsDir);
      }
    } catch (_) {}

    const relPath = path.relative(this.cwd, fullPath).replace(/\\/g, "/");
    if (lines.length <= headCount + tailCount) {
      const charHead = sanitized.slice(0, Math.floor(thresholdBytes * 0.5));
      const charTail = sanitized.slice(-Math.floor(thresholdBytes * 0.3));
      const omittedChars = Math.max(0, sanitized.length - (charHead.length + charTail.length));
      const approxTokens = Math.max(10, Math.round(omittedChars / 4));
      const summaryText = `${charHead}\n\n... [⚡ ToolFlow Token Optimizer: Dehydrated ${omittedChars} chars (~${approxTokens} tokens) to ${relPath}] ...\n\n${charTail}`;
      const netTokensSaved = Math.max(10, Math.round(Math.max(0, sanitized.length - summaryText.length) / 4));
      this.stats.recordSavings(netTokensSaved, "log");
      return {
        dehydrated: true,
        text: summaryText,
        archivePath: fullPath
      };
    }

    const clampLine = (l: string) => (l.length > 500 ? l.slice(0, 500) + "... [line clamped]" : l);
    const head = lines.slice(0, headCount).map(clampLine).join("\n");
    const tail = lines.slice(-tailCount).map(clampLine).join("\n");
    const omittedCount = lines.length - (headCount + tailCount);

    // 3. Intelligent capture of semantic peaks Error OK,Avoid critical compilation/Running error reported and violently strangled to death
    const keyErrors = this.extractSemanticPeakErrors(lines.slice(headCount, Math.max(headCount, lines.length - tailCount))).map(clampLine);
    const errorSection = keyErrors.length > 0 
      ? ["", "  [⚡ Core error summary extraction]:", ...keyErrors.map(e => "  > " + e), ""]
      : [];

    const omittedChars = Math.max(0, sanitized.length - (head.length + tail.length));
    const approxTokens = Math.max(10, Math.round(omittedChars / 4));

    const summaryText = [
      head,
      ...errorSection,
      "",
      `... [⚡ ToolFlow Token Optimizer: Dehydrated ${omittedCount} lines (~${approxTokens} tokens) to ${relPath}] [Hint: Call toolflow_inspect(id="${relPath}", offset=1, limit=50) to inspect details without context bloat] ...`,
      "",
      tail
    ].join("\n");

    const netTokensSaved = Math.max(10, Math.round(Math.max(0, sanitized.length - summaryText.length) / 4));
    this.stats.recordSavings(netTokensSaved, "log");

    return {
      dehydrated: true,
      text: summaryText,
      archivePath: fullPath
    };
  }
}

const dehydratorPool = new Map<string, ContextDehydrator>();

function normalizeWorkspaceKey(cwd: string = process.cwd()): string {
  const resolved = path.resolve(cwd).replace(/\\/g, "/");
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

/**
 * Returns a memoized ContextDehydrator for the specified workspace cwd.
 */
export function getDehydrator(cwd: string = process.cwd()): ContextDehydrator {
  const key = normalizeWorkspaceKey(cwd);
  let instance = dehydratorPool.get(key);
  if (!instance) {
    instance = new ContextDehydrator(cwd);
    dehydratorPool.set(key, instance);
  }
  return instance;
}
