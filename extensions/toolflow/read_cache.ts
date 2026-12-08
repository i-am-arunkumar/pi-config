import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";
import { StatsManager } from "./stats.js";

export interface ReadToolInput {
  path: string;
  offset?: number;
  limit?: number;
}

export interface CacheCheckResult {
  isDuplicate: boolean;
  notice?: string;
  savedLines?: number;
  savedTokens?: number;
  bypassReason?: "targeted_window" | "recent_edit_failure" | "small_file" | "command_dirty" | "not_cached";
}

const TS_JS_DECL_REGEX = /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|class|interface|type|enum|const)\s+([A-Za-z_$][\w$]*)/;
const PYTHON_DECL_REGEX = /^\s*(?:async\s+)?(?:def|class)\s+([A-Za-z_]\w*)/;
const RUST_GO_DECL_REGEX = /^\s*(?:pub\s+)?(?:async\s+)?(?:fn|struct|enum|trait|func|type)\s+([A-Za-z_]\w*)/;

/**
 * Extract symbol outline from file (Symbol Outline),Accurately label line numbers (1-indexed)
 */
export function extractSymbolOutline(fileContent: string, maxItems = 12): string[] {
  if (!fileContent || typeof fileContent !== "string") return [];
  const lines = fileContent.split(/\r?\n/);
  const outline: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (
      TS_JS_DECL_REGEX.test(line) ||
      PYTHON_DECL_REGEX.test(line) ||
      RUST_GO_DECL_REGEX.test(line)
    ) {
      const lineNum = i + 1;
      const formatted = `L${lineNum}: ${trimmed.slice(0, 72).replace(/\s*\{$/, "")}`;
      outline.push(formatted);
      if (outline.length >= maxItems) {
        break;
      }
    }
  }

  return outline;
}

/**
 * ⚡ File reading deduplication and short-term cache manager (ReadCacheManager)
 * have 6 Level penetration access control and extremely fast code skeleton extraction (Symbol Outline),completely avoid Agent Blinding and Deadlock
 */
export class ReadCacheManager {
  private cache: Map<string, { mtimeMs: number; hash: string; lastTurnIndex: number; linesCount: number }> = new Map();
  private lastCommandTimestamp: number = 0;
  private editFailures: Map<string, { failedTurn: number; timestamp: number }> = new Map();
  private stats: StatsManager;
  private cwd: string;

  constructor(cwd: string = process.cwd()) {
    this.cwd = path.resolve(cwd);
    this.stats = new StatsManager(cwd);
  }

  /**
   * Logging external commands(like bash)implement,Nullify any potential command side effects
   */
  public recordCommandExecution(): void {
    this.lastCommandTimestamp = Date.now();
  }

  private normalizeKey(filePath: string): string {
    const resolved = path.resolve(filePath).replace(/\\/g, "/");
    return process.platform === "win32" ? resolved.toLowerCase() : resolved;
  }

  /**
   * Record edit/write fail,Provide complete source code for the next forced penetration
   */
  public recordEditFailure(filePath: string, currentTurn: number): void {
    if (!filePath) return;
    const normPath = this.normalizeKey(filePath);
    if (this.editFailures.size >= 50) {
      const now = Date.now();
      for (const [k, v] of this.editFailures.entries()) {
        if (currentTurn - v.failedTurn > 3 || now - v.timestamp >= 60000) {
          this.editFailures.delete(k);
        }
      }
    }
    this.editFailures.set(normPath, { failedTurn: currentTurn, timestamp: Date.now() });
    this.invalidate(filePath);
  }

  /**
   * Check if any recent editing failures have occurred
   */
  public hasRecentEditFailure(filePath: string, currentTurn: number): boolean {
    if (!filePath) return false;
    const normPath = this.normalizeKey(filePath);
    const record = this.editFailures.get(normPath);
    if (!record) return false;
    // 3 in wheel or 60 Whenever an editing failure occurs within seconds,Forced to allow penetration reading for large model error correction
    if (currentTurn - record.failedTurn <= 3 || Date.now() - record.timestamp < 60000) {
      return true;
    }
    this.editFailures.delete(normPath);
    return false;
  }

  /**
   * Check whether the file read can hit the deduplication cache
   * @param filePath The target file path to read
   * @param fileContent Original content of file
   * @param currentTurn Current session turn
   * @param input Tool input parameters(Include offset / limit)
   */
  public checkOrUpdate(
    filePath: string,
    fileContent: string,
    currentTurn: number,
    input?: ReadToolInput
  ): CacheCheckResult {
    // access control G1: Explicitly specified offset/limit local slice reading,Absolutely no interception(Provide precise code context for edit match)
    if (input?.offset !== undefined || input?.limit !== undefined) {
      return { isDuplicate: false, bypassReason: "targeted_window" };
    }

    if (!filePath || !fileContent) {
      return { isDuplicate: false };
    }

    const normPath = this.normalizeKey(filePath);

    // access control G2: happened recently edit/write fail,Forced penetration to provide complete text for error correction in large models
    if (this.hasRecentEditFailure(filePath, currentTurn)) {
      return { isDuplicate: false, bypassReason: "recent_edit_failure" };
    }

    const lines = fileContent.split("\n");

    // access control G3: Very small file penetration(less than or equal to 5 fewer lines or characters than 200 The files are absolutely penetrating,Low cost and no drag)
    if (lines.length <= 5 || fileContent.length < 200) {
      return { isDuplicate: false, bypassReason: "small_file" };
    }

    // access control G4: Protection against side effects after external command execution(15 Penetrate within seconds)
    if (this.lastCommandTimestamp > 0 && Date.now() - this.lastCommandTimestamp < 15000) {
      this.invalidate(normPath);
      return { isDuplicate: false, bypassReason: "command_dirty" };
    }

    let currentMtime = 0;
    try {
      if (fs.existsSync(filePath)) {
        currentMtime = fs.statSync(filePath).mtimeMs;
      }
    } catch (_) {}

    // 1. Total content SHA256 Hash calculation(Node Native extremely fast hashing,time consuming <0.1ms)
    const hash = crypto.createHash("sha256").update(fileContent).digest("hex");
    const cached = this.cache.get(normPath);

    if (cached) {
      // 2. real physics mtimeMs Change detection:If the disk modification time changes(Even 1ms),One vote veto
      const mtimeMatches = currentMtime > 0 ? (cached.mtimeMs === 0 || currentMtime === cached.mtimeMs) : true;
      const isUnchanged = mtimeMatches && cached.hash === hash;
      const turnDistance = currentTurn - cached.lastTurnIndex;

      // Only confirm that the file has no changes on disk and hash,and in close proximity 15 Effective within the round
      if (isUnchanged && turnDistance >= 1 && turnDistance <= 15) {
        // Update last visit round
        const lastTurn = cached.lastTurnIndex;
        cached.lastTurnIndex = currentTurn;
        const relativePath = path.relative(this.cwd, filePath).replace(/\\/g, "/");

        const outline = extractSymbolOutline(fileContent, 12);
        const noticeLines = [
          `=== [⚡ ToolFlow Read Cache: "${relativePath}" (${lines.length} OK, and No. ${lastTurn} Round content is consistent) ] ===`,
          `=== [⚡ hint: The content is exactly the same and unchanged.If you need to view or accurately modify the implementation,please call read incoming offset=<Line number> limit=<number of lines> Read on demand] ===`
        ];
        if (outline.length > 0) {
          noticeLines.push(`[Symbol Outline]: ${outline.join(" | ")}`);
        }
        let notice = noticeLines.join("\n");
        const approxSavedTokens = Math.max(20, Math.round(Math.max(0, fileContent.length - notice.length) / 4));
        noticeLines[0] = `=== [⚡ ToolFlow Read Cache: "${relativePath}" (${lines.length} OK, and No. ${lastTurn} Round content is consistent, save ~${approxSavedTokens} Tokens) ] ===`;
        notice = noticeLines.join("\n");

        this.stats.recordSavings(approxSavedTokens, "read_cache");

        return {
          isDuplicate: true,
          savedLines: lines.length,
          savedTokens: approxSavedTokens,
          notice
        };
      }
    }

    // Record the latest real physical fingerprint and content hash
    // memory guard:Capacity upper limit control and long session anti-corrosion elimination (LRU & 15-turn TTL)
    if (this.cache.size >= 100) {
      for (const [key, entry] of this.cache.entries()) {
        if (currentTurn - entry.lastTurnIndex > 15) {
          this.cache.delete(key);
        }
      }
      if (this.cache.size >= 100) {
        const excess = this.cache.size - 90;
        let pruned = 0;
        for (const key of this.cache.keys()) {
          this.cache.delete(key);
          if (++pruned >= excess) break;
        }
      }
    }

    this.cache.set(normPath, {
      mtimeMs: currentMtime,
      hash,
      lastTurnIndex: currentTurn,
      linesCount: lines.length
    });

    return { isDuplicate: false, bypassReason: "not_cached" };
  }

  /**
   * Clear cache for a specific path(When the file is found to be write / edit Called when,Ensure that the cache does not become moldy)
   */
  public invalidate(filePath: string): void {
    if (!filePath) return;
    const normPath = this.normalizeKey(filePath);
    this.cache.delete(normPath);
  }

  /**
   * Reset all read caches
   */
  public clear(): void {
    this.cache.clear();
    this.editFailures.clear();
    this.lastCommandTimestamp = 0;
  }
}

const readCachePool = new Map<string, ReadCacheManager>();

function normalizeWorkspaceKey(cwd: string = process.cwd()): string {
  const resolved = path.resolve(cwd).replace(/\\/g, "/");
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

/**
 * Returns a memoized ReadCacheManager for the specified workspace cwd.
 */
export function getReadCache(cwd: string = process.cwd()): ReadCacheManager {
  const key = normalizeWorkspaceKey(cwd);
  let instance = readCachePool.get(key);
  if (!instance) {
    instance = new ReadCacheManager(cwd);
    readCachePool.set(key, instance);
  }
  return instance;
}

/**
 * Clears and resets all cached read files across all workspace instances.
 */
export function clearAllReadCaches(): void {
  for (const cache of readCachePool.values()) {
    cache.clear();
  }
  readCachePool.clear();
}
