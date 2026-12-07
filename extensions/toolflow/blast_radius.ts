import * as path from "node:path";
import * as fs from "node:fs";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import type { BlueprintStage } from "./types.js";

export interface ToolCallSecurityEvent {
  toolName: string;
  input?: Record<string, any>;
}

/**
 * Work area fool proof and impact surface guardrails (Workspace Accident Guard)
 * 
 * Design Philosophy and Security Boundary Statement:
 * 1. Positioned as a fool-proof guardrail (Accident Guard),Mainly prevent Agent Incorrectly modifying system directories outside the workspace,.git Internal data or overwriting production configuration;
 * 2. Without operating system kernel sandbox,expressly disclaims any commitment to defend against malicious Shell obfuscation attack;
 * 3. Core reliance CWD Physical path boundary hard interception,Instead of false user-mode regular exhaustion and redundant external command dependencies.
 */
const WRITE_TOOLS = new Set([
  "write",
  "edit",
  "create",
  "delete",
  "unlink",
  "append",
  "patch",
  "modify",
  "save",
  "overwrite"
]);

export interface ExternalDirectoryRequest {
  directory: string;
  targetPath: string;
}

export interface SecurityCheck {
  block: boolean;
  reason?: string;
  externalDirectory?: ExternalDirectoryRequest;
  escalationCandidate?: { filePath: string; absolutePath: string };
}

// Match Pi's file-tool path expansion before checking its actual write destination.
function expandToolPath(input: string): string {
  let target = input.replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, " ");
  if (target.startsWith("@")) target = target.slice(1);
  if (target === "~") return homedir();
  if (target.startsWith("~/") || (process.platform === "win32" && target.startsWith("~\\"))) {
    return path.join(homedir(), target.slice(2));
  }
  return target.startsWith("file://") ? fileURLToPath(target) : target;
}

// Resolve existing ancestors, including symlinks, while supporting new files/directories.
// Dangling symlinks and inaccessible paths fail closed rather than becoming lexical approvals.
export function resolvePhysicalPath(target: string): string {
  const absolute = path.resolve(target);
  try {
    return fs.realpathSync.native(absolute);
  } catch (error: any) {
    if (error?.code !== "ENOENT") throw error;
    try {
      fs.lstatSync(absolute);
    } catch (statError: any) {
      if (statError?.code !== "ENOENT") throw statError;
      const parent = path.dirname(absolute);
      if (parent === absolute) throw error;
      return path.join(resolvePhysicalPath(parent), path.basename(absolute));
    }
    throw error;
  }
}

export class BlastRadiusGuard {
  private approvedExternalDirectories = new Set<string>();
  private allowedExactPaths: Set<string> = new Set();
  private allowedGlobPatterns: string[] = [];
  private strictArtifactScope: boolean = false;

  public clearExternalDirectoryApprovals(): void {
    this.approvedExternalDirectories.clear();
  }

  public allowExternalDirectory(directory: string): void {
    this.approvedExternalDirectories.add(this.normalizePath(resolvePhysicalPath(directory)));
  }

  private isWithin(target: string, directory: string): boolean {
    const relative = path.relative(directory, target);
    return relative === "" || (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep));
  }

  public setStrictArtifactScope(enabled: boolean): void {
    this.strictArtifactScope = enabled;
  }

  private static readonly DOS_DEVICE_REGEX =
    /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9]|CONIN\$|CONOUT\$)(\..*)?$/i;

  private criticalConfigPatterns: RegExp[] = [
    /^\.env(\..+)?$/i,
    /^\.git([\\/].+)?$/i,
    /^\.npmrc$/i,
    /^package-lock\.json$/i,
    /^pnpm-lock\.yaml$/i,
    /^yarn\.lock$/i,
    /^Cargo\.lock$/i,
    /^bun\.lockb?$/i,
    /^pnpm-workspace\.yaml$/i,
    /^turbo\.json$/i,
    /^lerna\.json$/i,
    /^nx\.json$/i,
    // DOS 8.3 short name protection
    /^(packag|pnpm-l|pnpm-w|yarn|cargo|turbo|lerna|nx|npmrc|bun)~\d+(\.(jso|yam|loc|txt|rc))?$/i,
    /^git~\d+([\\/].+)?$/i,
    /^env~\d+(\..*)?$/i
  ];

  private normalizePath(p: string): string {
    let normalized = path.normalize(p).replace(/\\/g, "/");
    if (process.platform === "win32") {
      normalized = normalized
        .split("/")
        .map(seg => seg.replace(/[.\s]+$/, ""))
        .join("/")
        .toLowerCase();
    }
    return normalized;
  }

  private matchGlob(targetPath: string, globPattern: string): boolean {
    const normTarget = this.normalizePath(targetPath).replace(/^\.\//, "");
    const normPattern = this.normalizePath(globPattern).replace(/^\.\//, "");

    if (normPattern === normTarget || normPattern === "**" || normPattern === "*") {
      return true;
    }

    let regexStr = "";
    let i = 0;
    const p = normPattern;
    while (i < p.length) {
      if (p.slice(i, i + 3) === "**/") {
        regexStr += "(?:.+/)?";
        i += 3;
      } else if (p.slice(i, i + 2) === "**") {
        regexStr += ".*";
        i += 2;
      } else if (p[i] === "*") {
        regexStr += "[^/]*";
        i++;
      } else if (p[i] === "?") {
        regexStr += "[^/]";
        i++;
      } else if (/[.+^${}()|[\]\\]/.test(p[i])) {
        regexStr += "\\" + p[i];
        i++;
      } else {
        regexStr += p[i];
        i++;
      }
    }

    const regex = new RegExp(`^${regexStr}$`, process.platform === "win32" ? "i" : undefined);
    return regex.test(normTarget);
  }

  /**
   * According to the current Stage Dynamically build write permission whitelist with blueprint settings
   */
  public updateAllowedScope(stage: BlueprintStage, cwd: string = process.cwd()) {
    this.allowedExactPaths.clear();
    this.allowedGlobPatterns = [];

    if (stage.expectedArtifact) {
      this.allowedExactPaths.add(this.normalizePath(path.resolve(cwd, stage.expectedArtifact)));
    }
    if (stage.expectedArtifacts) {
      stage.expectedArtifacts.forEach(p => {
        this.allowedExactPaths.add(this.normalizePath(path.resolve(cwd, p)));
      });
    }
    if (stage.targetPatterns) {
      stage.targetPatterns.forEach(p => {
        this.allowedGlobPatterns.push(p);
      });
    }
  }

  /**
   * Clear scope whitelist(Restore no whitelist constraint status on session reset)
   */
  public clearAllowedScope(): void {
    this.allowedExactPaths.clear();
    this.allowedGlobPatterns = [];
  }

  /**
   * Explicitly append whitelist paths(Such as dynamic files derived from self-healing in the stage)
   */
  public allowPath(filePath: string, cwd: string = process.cwd()) {
    this.allowedExactPaths.add(this.normalizePath(path.resolve(cwd, filePath)));
  }

  /**
   * Check if the path is within the scope of the workspace root directory (Prevent crossing drive letters / crossing the border)
   */
  public isPathWithinWorkspace(targetPath: string, cwd: string = process.cwd()): boolean {
    // Cross-platform drive letter out-of-bounds detection:exist Linux In the environment, if the path contains Windows Absolute drive letter(like D:\...),Determined as a cross-environment external path
    if (/^[a-zA-Z]:[/\\]/.test(targetPath)) {
      if (process.platform !== "win32") {
        return false;
      }
      const targetDrive = targetPath[0].toLowerCase();
      const cwdDrive = cwd[0]?.toLowerCase();
      if (targetDrive !== cwdDrive) {
        return false;
      }
    }
    try {
      return this.isWithin(
        this.normalizePath(resolvePhysicalPath(path.resolve(cwd, expandToolPath(targetPath)))),
        this.normalizePath(resolvePhysicalPath(cwd))
      );
    } catch {
      return false;
    }
  }

  /**
   * Static security verification interface
   */
  public validateFileAccess(targetPath: string, cwd: string = process.cwd()): { allowed: boolean; reason?: string } {
    const check = this.verifyToolCall({ toolName: "write", input: { path: targetPath } }, cwd);
    return { allowed: !check.block, reason: check.reason };
  }

  /**
   * Interception and auditing tool_call
   */
  public verifyToolCall(
    event: ToolCallSecurityEvent,
    cwd: string = process.cwd()
  ): SecurityCheck {
    const tool = (event.toolName || "").toLowerCase();
    if (WRITE_TOOLS.has(tool)) {
      let targetPath = event.input?.path;
      if (!targetPath || typeof targetPath !== "string") {
        return { block: false };
      }
      try {
        targetPath = expandToolPath(targetPath);
      } catch {
        return { block: true, reason: `[ToolFlow Workspace Guard] Invalid file path: "${targetPath}".` };
      }

      // NTFS Alternate Data Streams defense (prevent shapes like file.ts::$DATA Stream injection)
      const sanitizedTargetPath = targetPath.replace(/^[a-zA-Z]:/, "");
      if (sanitizedTargetPath.includes(":")) {
        return {
          block: true,
          reason: `[ToolFlow Protect the red line] Interception operation:Illegal detected NTFS Additional data flow path "${targetPath}"!`
        };
      }

      const resolved = path.resolve(cwd, targetPath);
      const relative = path.relative(cwd, resolved);
      const normResolved = this.normalizePath(resolved);
      const normRelative = this.normalizePath(relative);
      let physicalPath: string;
      try {
        physicalPath = this.normalizePath(resolvePhysicalPath(resolved));
      } catch (error: any) {
        return { block: true, reason: `[ToolFlow Workspace Guard] Cannot safely resolve "${targetPath}": ${error?.message || error}` };
      }
      const baseName = path.basename(resolved);
      const cleanBaseName = baseName.replace(/[.\s]+$/, "").toLowerCase();

      // 0. Windows DOS Preserve device name physical interception (CON, PRN, AUX, NUL, COM1-9, LPT1-9, CONIN$, CONOUT$)
      const rawSegments = targetPath.split(/[\\/]/).map(s => s.replace(/[.\s]+$/, ""));
      const pathSegments = normRelative.split("/");
      if (
        BlastRadiusGuard.DOS_DEVICE_REGEX.test(cleanBaseName) ||
        rawSegments.some(s => BlastRadiusGuard.DOS_DEVICE_REGEX.test(s)) ||
        pathSegments.some(s => BlastRadiusGuard.DOS_DEVICE_REGEX.test(s))
      ) {
        return {
          block: true,
          reason: `[ToolFlow Protect the red line] Interception operation:detected Windows DOS Reserve device name "${targetPath}",Forbidden access!`
        };
      }

      // External roots are opt-in, independently of stage artifact whitelists.
      // Defer prompting until after non-overridable sensitive-file checks below.
      const isInsideCwd = this.isPathWithinWorkspace(targetPath, cwd);
      const isApprovedExternal = [...this.approvedExternalDirectories].some(root => this.isWithin(physicalPath, root));

      // 2. Core Sensitive Profiles Vs. .git Directory physical level absolute interception (Unconditional priority)
      if ([...pathSegments, ...physicalPath.split("/")].some(seg => seg === ".git" || /^git~\d+$/i.test(seg))) {
        return {
          block: true,
          reason: `[ToolFlow Protect the red line] Interception operation:Attempt to access or tamper detected Git internal structure/out of bounds path "${relative}"!`
        };
      }

      for (const pattern of this.criticalConfigPatterns) {
        if (
          pattern.test(baseName) ||
          pattern.test(cleanBaseName) ||
          pattern.test(normRelative) ||
          pattern.test(relative) ||
          pattern.test(path.basename(physicalPath))
        ) {
          return {
            block: true,
            reason: `[ToolFlow Protect the red line] Interception operation:An attempt to modify a core critical file was detected "${baseName}",This configuration is protected!`
          };
        }
      }

      // 3. Guidelines for the impact of smart write operations (Core sensitive files are already in step 2 tight deadlock;By default, ordinary business codes are completely allowed to be modified freely.,If explicitly enabled strictArtifactScope then strictly follow the scope)
      const hasScopeConfigured = this.allowedExactPaths.size > 0 || this.allowedGlobPatterns.length > 0;
      if (hasScopeConfigured) {
        const isExactMatch = this.allowedExactPaths.has(normResolved);
        const isGlobMatch = this.allowedGlobPatterns.some(pat => {
          return (
            this.matchGlob(relative, pat) ||
            this.matchGlob(targetPath, pat) ||
            this.matchGlob(resolved, pat) ||
            this.matchGlob(normRelative, pat)
          );
        });

        if (!isExactMatch && !isGlobMatch) {
          if (this.strictArtifactScope) {
            return {
              block: true,
              reason: `[ToolFlow Write protection prompt] object file "${relative}" outside the strict limits.If you need to modify this file,Please adjust the scope configuration or turn off strictArtifactScope.`,
              escalationCandidate: {
                filePath: relative,
                absolutePath: resolved
              }
            };
          }
          // Default relaxed mode:Dynamic will create new/Modified files are included in the awareness collection,Ensure smooth exploration and follow-up traceability
          this.allowedExactPaths.add(normResolved);
        }
      }

      if (!isInsideCwd && !isApprovedExternal) {
        if (/^[a-zA-Z]:[/\\]/.test(targetPath) && process.platform !== "win32") {
          return { block: true, reason: `[ToolFlow Workspace Guard] Foreign-platform path is not supported: "${targetPath}".` };
        }
        return {
          block: true,
          reason: `[ToolFlow Workspace Guard] Permission required to write outside the workspace: "${targetPath}".`,
          externalDirectory: { directory: path.dirname(physicalPath), targetPath: physicalPath }
        };
      }
    }

    // Terminal command escape audit (intercept pass bash/powershell write directly,Overwrite or delete top secret configuration)
    if (tool === "bash" || tool === "powershell" || tool === "exec") {
      const command = (event.input?.command || event.input?.cmd || event.input?.script || "").toString();
      if (command) {
        if (/\bgit\s+(?:checkout\s+(?:--\s+)?\.|restore\s+(?:--staged\s+)?\.|reset\s+--hard|clean\s+-[a-z]*f)/i.test(command)) {
          return {
            block: true,
            reason: `[ToolFlow Protect the red line] High risk interception Git devastating rollback/Cleanup instructions!`
          };
        }
        const hasSedInPlace = /\b(?:sed|gsed)\b[^;\r\n]*(?:\s+-[a-zA-Z0-9]*i[a-zA-Z0-9]*|\s+--in-place)/i.test(command);
        const isDestructiveOrWrite =
          hasSedInPlace ||
          /(?:>|>>|\b(?:rm|del|erase|ri|rd|rmdir|mv|cp|Remove-Item|Move-Item|Copy-Item|Set-Content|Add-Content|Clear-Content|sc|ac|clc|Out-File|tee|truncate|touch|New-Item|ni)\b)/i.test(command);
        if (isDestructiveOrWrite) {
          const rawTokens = command
            .split(/[\s;|&><"'`(),=]+/)
            .filter(Boolean);
          for (const rawTok of rawTokens) {
            const rawNorm = this.normalizePath(rawTok).replace(/^\.\//, "");
            const baseName = path.basename(rawNorm);
            const segments = rawNorm.split("/");

            if (segments.some(seg => seg === ".git" || /^git~\d+$/i.test(seg))) {
              return {
                block: true,
                reason: `[ToolFlow Protect the red line] Intercept terminal commands:Attempt to tamper or delete detected Git internal structure "${rawTok}"!`
              };
            }

            if (
              this.criticalConfigPatterns.some(
                pattern => pattern.test(baseName) || pattern.test(rawNorm)
              )
            ) {
              return {
                block: true,
                reason: `[ToolFlow Protect the red line] Intercept terminal commands:Attempt to tamper with or delete core sensitive files detected "${baseName}"!`
              };
            }
          }
        }
      }
      return { block: false };
    }

    return { block: false };
  }
}
