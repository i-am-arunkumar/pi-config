import { execSync } from "child_process";
import * as path from "path";
import { BlueprintStage } from "./types.js";

export interface ReviewSnapshot {
  baseSha?: string;
  headSha?: string;
  diffSummary: string;
  detailedDiff: string;
  changedFiles: string[];
  hasChanges?: boolean;
}

export interface ReviewIsolationResult {
  isIsolated: boolean;
  isolationMode: "fresh_subagent" | "context_stripped_turn";
  snapshot: ReviewSnapshot;
  isolatedSystemPrompt: string;
  isolatedUserPrompt: string;
}

/**
 * capture current Git Physical changes to the warehouse Diff Snapshot
 */
export function captureReviewDiffSnapshot(cwd: string = process.cwd()): ReviewSnapshot {
  try {
    // Check if there is git In warehouse
    const isGit = execSync("git rev-parse --is-inside-work-tree", {
      cwd,
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "ignore"],
      timeout: 2000
    }).trim() === "true";

    if (!isGit) {
      return {
        diffSummary: "Non-git directory: unable to extract git diff.",
        detailedDiff: "",
        changedFiles: []
      };
    }

    let headSha = "";
    try {
      headSha = execSync("git rev-parse HEAD", {
        cwd,
        encoding: "utf-8",
        stdio: ["pipe", "pipe", "ignore"],
        timeout: 2000
      }).trim();
    } catch {
      // The new warehouse may not be available yet HEAD
      headSha = "INITIAL_UNCOMMITTED";
    }

    // Get a list of changed files (staged + unstaged + untracked)
    const statusOut = execSync("git status --porcelain", {
      cwd,
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "ignore"],
      timeout: 3000
    }).trim();

    const changedFiles: string[] = [];
    if (statusOut) {
      const lines = statusOut.split("\n");
      for (const line of lines) {
        const filePart = line.substring(3).trim();
        if (filePart) changedFiles.push(filePart);
      }
    }

    // Get details diff
    let detailedDiff = "";
    try {
      detailedDiff = execSync("git diff HEAD", {
        cwd,
        encoding: "utf-8",
        stdio: ["pipe", "pipe", "ignore"],
        timeout: 5000
      });
      if (!detailedDiff.trim()) {
        // If not with HEAD of diff,Trying to fetch unstaged diff
        detailedDiff = execSync("git diff", {
          cwd,
          encoding: "utf-8",
          stdio: ["pipe", "pipe", "ignore"],
          timeout: 5000
        });
      }
    } catch {
      detailedDiff = statusOut;
    }

    // limit diff Dimensions to prevent expansion
    if (detailedDiff.length > 8000) {
      detailedDiff = detailedDiff.substring(0, 8000) + "\n... [Diff truncated to 8000 chars for context hygiene]";
    }

    const summary = `${changedFiles.length} file(s) changed: ${changedFiles.slice(0, 5).join(", ")}${changedFiles.length > 5 ? "..." : ""}`;

    return {
      headSha,
      diffSummary: summary,
      detailedDiff,
      changedFiles,
      hasChanges: changedFiles.length > 0
    };
  } catch (err: any) {
    return {
      diffSummary: `Failed to inspect git diff: ${err?.message || String(err)}`,
      detailedDiff: "",
      changedFiles: [],
      hasChanges: false
    };
  }
}

/**
 * Build for Reviewer Cold start isolation context and dehydration prompt word contract of the agent.
 * Put an end to inheritance Implementer historical reasoning mind,Looking at it from an objective physical perspective Diff and acceptance criteria.
 */
export function buildColdStartReviewContract(
  stage: BlueprintStage,
  stageIndex: number,
  totalStages: number,
  snapshot: ReviewSnapshot
): ReviewIsolationResult {
  const isolatedSystemPrompt = [
    "=== ZERO-MEMORY INDEPENDENT CODE AUDITOR ===",
    "ROLE: You are an independent, objective software auditor and QA reviewer.",
    "ISOLATION STATUS: Cold start enabled. You have NO prior implementation context or bias.",
    "OBJECTIVE: Objectively verify the git changes against the expected artifacts and quality gates.",
    "GUIDELINES:",
    "1. Base your verdict strictly on actual physical file diffs and command verifications, NOT developer promises.",
    "2. Check for syntax correctness, edge case security, blast radius violations, and test assertions.",
    "3. Be adversarial yet fair. Report concrete bugs or approve if all quality gates pass.",
    "ALLOWED OPERATIONS: Read, inspect files, execute verification commands (bash/powershell)."
  ].join("\n");

  const gateCommands = stage.verificationCommands && stage.verificationCommands.length > 0
    ? `\nVerification Gate: ${stage.verificationCommands.join(" && ")}`
    : "";

  const isolatedUserPrompt = [
    `[Stage ${stageIndex + 1}/${totalStages}: ${stage.title} (Independent Review)]`,
    `Review Target: ${stage.expectedArtifact}`,
    `Core Objective: ${stage.coreObjective}${gateCommands}`,
    `Changes Under Review:\n${snapshot.diffSummary}`,
    snapshot.detailedDiff ? `\n--- DIFF AUDIT PAYLOAD ---\n${snapshot.detailedDiff}\n--- END DIFF ---` : "",
    `\nInstruction: Perform cold-start audit on these changes. Validate correctness and artifact integrity.`
  ].join("\n");

  return {
    isIsolated: true,
    isolationMode: "fresh_subagent",
    snapshot,
    isolatedSystemPrompt,
    isolatedUserPrompt
  };
}

/**
 * Runtime Tool Line of Defense During the Review Phase (Review Isolation Guard)
 * Physically block any action to modify the code (write, edit wait),It is mandatory for auditors to maintain“read only/Verify only”objective state.
 */
export class ReviewIsolationGuard {
  private active: boolean = false;
  private allowedAuditTools = new Set(["read", "bash", "powershell", "grep", "find", "goal_complete", "goal_blocked", "goal_wait", "mcp"]);

  public activate(): void {
    this.active = true;
  }

  public deactivate(): void {
    this.active = false;
  }

  public isActive(): boolean {
    return this.active;
  }

  public isToolAllowedInReview(toolName: string): boolean {
    if (!this.active) return true;
    return this.allowedAuditTools.has(toolName);
  }
}

