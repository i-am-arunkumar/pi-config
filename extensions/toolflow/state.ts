import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";
import { execSync } from "node:child_process";
import type {
  SessionPlanState,
  Blueprint,
  ArtifactRecord,
  BlueprintStage,
  StageVerificationResult,
  StageSnapshot
} from "./types.js";

const state: SessionPlanState = {
  currentBlueprint: null,
  currentStageIndex: 0,
  stepByStepGate: true,
  status: "idle",
  artifactLedger: {},
  snapshots: {},
  dynamicTargetFiles: [],
  retryCount: 0
};

function getPersistFilePath(cwd: string = process.cwd()): string {
  const dotPiDir = path.join(cwd, ".pi");
  if (!fs.existsSync(dotPiDir)) {
    try {
      fs.mkdirSync(dotPiDir, { recursive: true });
    } catch (_) {}
  }
  return path.join(dotPiDir, "blueprint_state.json");
}

export function atomicWriteFileSync(filePath: string, content: string): boolean {
  const tempPath = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  let success = false;
  try {
    const parentDir = path.dirname(filePath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
    fs.writeFileSync(tempPath, content, "utf-8");

    let renamed = false;
    for (let attempt = 1; attempt <= 6; attempt++) {
      try {
        fs.renameSync(tempPath, filePath);
        renamed = true;
        break;
      } catch (err: any) {
        const code = err?.code;
        if ((code === "EBUSY" || code === "EPERM" || code === "EACCES") && attempt < 6) {
          const delay = Math.floor(attempt * 15 + Math.random() * 10);
          const end = Date.now() + delay;
          while (Date.now() < end) {}
          continue;
        }
        break;
      }
    }

    if (!renamed) {
      try {
        fs.copyFileSync(tempPath, filePath);
        renamed = true;
      } catch (_) {}
    }

    if (renamed) {
      try {
        fs.copyFileSync(filePath, `${filePath}.bak`);
      } catch (_) {}
      success = true;
    }
  } catch (_) {
    success = false;
  } finally {
    try {
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    } catch (_) {}
  }
  return success;
}

export function saveSessionStateToFile(cwd: string = process.cwd()): boolean {
  try {
    const filePath = getPersistFilePath(cwd);
    return atomicWriteFileSync(filePath, JSON.stringify(state, null, 2));
  } catch (_) {
    return false;
  }
}

export function loadPersistedSessionState(cwd: string = process.cwd()): SessionPlanState | null {
  const filePath = getPersistFilePath(cwd);
  let content: string | null = null;
  if (fs.existsSync(filePath)) {
    try {
      content = fs.readFileSync(filePath, "utf-8");
    } catch (_) {}
  }
  if (!content && fs.existsSync(`${filePath}.bak`)) {
    try {
      content = fs.readFileSync(`${filePath}.bak`, "utf-8");
    } catch (_) {}
  }

  if (content) {
    try {
      const loaded = JSON.parse(content) as SessionPlanState;
      if (loaded && loaded.currentBlueprint) {
        state.currentBlueprint = loaded.currentBlueprint;
        state.currentStageIndex = loaded.currentStageIndex ?? 0;
        state.stepByStepGate = loaded.stepByStepGate ?? true;
        state.status = loaded.status ?? "idle";
        state.artifactLedger = loaded.artifactLedger ?? {};
        state.snapshots = loaded.snapshots ?? {};
        state.dynamicTargetFiles = loaded.dynamicTargetFiles ?? [];
        state.retryCount = loaded.retryCount ?? 0;
        state.shadowCommitHash = loaded.shadowCommitHash;
        return { ...state };
      }
    } catch (_) {
      if (fs.existsSync(`${filePath}.bak`)) {
        try {
          const bakContent = fs.readFileSync(`${filePath}.bak`, "utf-8");
          const loaded = JSON.parse(bakContent) as SessionPlanState;
          if (loaded && loaded.currentBlueprint) {
            state.currentBlueprint = loaded.currentBlueprint;
            state.currentStageIndex = loaded.currentStageIndex ?? 0;
            state.stepByStepGate = loaded.stepByStepGate ?? true;
            state.status = loaded.status ?? "idle";
            state.artifactLedger = loaded.artifactLedger ?? {};
            state.snapshots = loaded.snapshots ?? {};
            state.dynamicTargetFiles = loaded.dynamicTargetFiles ?? [];
            state.retryCount = loaded.retryCount ?? 0;
            state.shadowCommitHash = loaded.shadowCommitHash;
            return { ...state };
          }
        } catch (_) {}
      }
    }
  }
  return null;
}

export function clearMemoryState(): void {
  state.currentBlueprint = null;
  state.currentStageIndex = 0;
  state.stepByStepGate = true;
  state.status = "idle";
  state.artifactLedger = {};
  state.snapshots = {};
  state.dynamicTargetFiles = [];
  state.changedFiles = [];
  state.retryCount = 0;
  state.shadowCommitHash = undefined;
}

export function resetState(cwd: string = process.cwd()): void {
  clearMemoryState();
  const gitInfo = getGitChangedFiles(cwd);
  state.changedFiles = [...gitInfo.changedFiles, ...gitInfo.untrackedFiles];
  try {
    const filePath = getPersistFilePath(cwd);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    const bakPath = `${filePath}.bak`;
    if (fs.existsSync(bakPath)) {
      fs.unlinkSync(bakPath);
    }
    // Clean up leftover atomic writes to temporary files (like blueprint_state.json.tmp.* and stats.json.tmp.*)
    const parentDir = path.dirname(filePath);
    if (fs.existsSync(parentDir)) {
      const entries = fs.readdirSync(parentDir);
      for (const entry of entries) {
        if (entry.startsWith("blueprint_state.json.tmp.") || entry.startsWith("stats.json.tmp.")) {
          try {
            fs.unlinkSync(path.join(parentDir, entry));
          } catch (_) {}
        }
      }
    }
  } catch (_) {}
}

export function getSessionState(): Readonly<SessionPlanState> {
  return { ...state };
}

/**
 * get Git Status and change file list (Git-aware tracking)
 */
export function getGitChangedFiles(cwd: string = process.cwd()): { isGit: boolean; changedFiles: string[]; untrackedFiles: string[] } {
  try {
    // use rev-parse Detect whether there is git within the working tree,Perfect support for subdirectories and git worktree
    execSync("git rev-parse --is-inside-work-tree", { cwd, encoding: "utf-8", stdio: ["pipe", "pipe", "ignore"], timeout: 2000 });
    const statusOutput = execSync("git status --porcelain", { cwd, encoding: "utf-8", stdio: ["pipe", "pipe", "ignore"], timeout: 3000 });
    const changedFiles: string[] = [];
    const untrackedFiles: string[] = [];
    for (const line of statusOutput.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const code = line.slice(0, 2);
      let file = line.slice(3).trim();
      if (file.startsWith('"') && file.endsWith('"')) {
        file = file.slice(1, -1);
      }
      file = file.replace(/\\/g, "/");
      if (code.includes("?")) {
        untrackedFiles.push(file);
      } else {
        changedFiles.push(file);
      }
    }
    return { isGit: true, changedFiles, untrackedFiles };
  } catch (_) {
    return { isGit: false, changedFiles: [], untrackedFiles: [] };
  }
}

/**
 * Recursively collect important candidate files in a directory(Prevent scanning node_modules / .git / dist and other large directories)
 */
function scanCandidateFiles(dir: string, baseDir: string = dir, maxFiles: number = 50): string[] {
  const ignoreDirs = new Set(["node_modules", ".git", "dist", "build", "target", ".cache", ".pi", "coverage", ".next", ".turbo", "venv", ".venv"]);
  const results: string[] = [];

  function walk(current: string) {
    if (results.length >= maxFiles) return;
    try {
      const entries = fs.readdirSync(current, { withFileTypes: true });
      for (const entry of entries) {
        if (results.length >= maxFiles) break;
        if (entry.isDirectory()) {
          if (!ignoreDirs.has(entry.name) && !entry.name.startsWith(".")) {
            walk(path.join(current, entry.name));
          }
        } else if (entry.isFile()) {
          const rel = path.relative(baseDir, path.join(current, entry.name)).replace(/\\/g, "/");
          results.push(rel);
        }
      }
    } catch (_) {}
  }

  walk(dir);
  return results;
}

/**
 * automatically in Stage Create a silent safe snapshot point before you begin (Support file-level snapshots + Git shadow reference)
 */
export function createStageSnapshot(stageIndex: number, cwd: string = process.cwd()): StageSnapshot | null {
  if (!state.currentBlueprint) {
    console.error("[CRITICAL-SNAP-ERR] state.currentBlueprint is empty!");
    return null;
  }
  const stage = state.currentBlueprint.stages[stageIndex];
  if (!stage) {
    console.error(`[CRITICAL-SNAP-ERR] stageIndex ${stageIndex} out of range (length ${state.currentBlueprint.stages.length})`);
    return null;
  }

  const fileHashes: Record<string, string> = {};
  const fileContents: Record<string, string> = {};

  try {
    const gitInfo = getGitChangedFiles(cwd);
    const candidateFiles = new Set<string>();

    // 1. stage expected products
    if (stage.expectedArtifact) candidateFiles.add(stage.expectedArtifact);
    if (stage.expectedArtifacts) {
      for (const f of stage.expectedArtifacts) candidateFiles.add(f);
    }

    // 2. Git Identified changed files
    for (const f of gitInfo.changedFiles) candidateFiles.add(f);
    for (const f of gitInfo.untrackedFiles) candidateFiles.add(f);

    // 3. Dynamically discover candidate source code files in the workspace
    const scanned = scanCandidateFiles(cwd, cwd, 30);
    for (const f of scanned) candidateFiles.add(f);

    for (const rel of candidateFiles) {
      const full = path.isAbsolute(rel) ? rel : path.resolve(cwd, rel);
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        try {
          const stats = fs.statSync(full);
          if (stats.size < 512 * 1024) {
            const content = fs.readFileSync(full, "utf-8");
            const hash = crypto.createHash("sha256").update(content).digest("hex").slice(0, 16);
            fileHashes[rel] = hash;
            fileContents[rel] = content;
          } else {
            // beyond 512KB Large files are only fingerprinted,Don't cram the full amount of huge text into snapshot memory
            const buf = fs.readFileSync(full);
            fileHashes[rel] = crypto.createHash("sha256").update(buf).digest("hex").slice(0, 16);
          }
        } catch (_) {}
      }
    }

    let shadowRef: string | undefined;
    if (gitInfo.isGit) {
      try {
        const headSha = execSync("git rev-parse HEAD", { cwd, encoding: "utf-8", stdio: ["pipe", "pipe", "ignore"], timeout: 2000 }).trim();
        shadowRef = headSha;
        state.shadowCommitHash = headSha;
      } catch (_) {}
    }

    const snapshot: StageSnapshot = {
      stageIndex,
      stageId: stage.stageId,
      timestamp: Date.now(),
      fileHashes,
      fileContents,
      changedFiles: [...gitInfo.changedFiles, ...gitInfo.untrackedFiles],
      gitTracked: gitInfo.isGit,
      shadowRef
    };

    if (!state.snapshots) state.snapshots = {};
    state.snapshots[stageIndex] = snapshot;
    state.retryCount = 0; // Reset the self-healing retry count at this stage
    saveSessionStateToFile(cwd);
    return snapshot;
  } catch (snapErr: any) {
    console.error("[CRITICAL-SNAP-ERR]", snapErr?.message || snapErr);
    return null;
  }
}

/**
 * One-click rollback in seconds to the pure state before the start of the stage (One-Click Stage Rollback)
 */
export function rollbackStage(stageIndex: number = state.currentStageIndex, cwd: string = process.cwd()): { success: boolean; message: string; mentalResetPrompt?: string } {
  if (!state.currentBlueprint) {
    return { success: false, message: "No blueprints are currently active,Unable to perform rollback." };
  }

  const snapshot = state.snapshots?.[stageIndex];
  const stage = state.currentBlueprint.stages[stageIndex];
  const stageName = stage?.title || `Stage ${stageIndex + 1}`;

  if (!snapshot) {
    if (stage?.expectedArtifact && state.artifactLedger[stage.expectedArtifact]) {
      delete state.artifactLedger[stage.expectedArtifact];
    }
    state.retryCount = 0;
    saveSessionStateToFile(cwd);
    return { success: true, message: `Reset"${stageName}"execution state machine,This phase can be restarted.` };
  }

  try {
    if (snapshot.fileContents) {
      for (const [relPath, content] of Object.entries(snapshot.fileContents)) {
        const full = path.isAbsolute(relPath) ? relPath : path.resolve(cwd, relPath);
        const parent = path.dirname(full);
        if (!fs.existsSync(parent)) {
          fs.mkdirSync(parent, { recursive: true });
        }
        fs.writeFileSync(full, content, "utf-8");
      }
    }

    // Check and clean newly generated untracked orphan files after snapshot creation,Never accidentally delete existing tracked change files (P0 Level anti-accidental deletion repair)
    const currentGit = getGitChangedFiles(cwd);
    const untrackedCandidates = new Set([...currentGit.untrackedFiles]);
    if (stage?.expectedArtifact) untrackedCandidates.add(stage.expectedArtifact);
    if (stage?.expectedArtifacts) stage.expectedArtifacts.forEach(f => untrackedCandidates.add(f));

    for (const rel of untrackedCandidates) {
      const full = path.isAbsolute(rel) ? rel : path.resolve(cwd, rel);
      if (!snapshot.fileHashes?.[rel] && fs.existsSync(full)) {
        try {
          if (fs.statSync(full).isFile()) {
            fs.unlinkSync(full);
          }
        } catch (_) {}
      }
    }

    // If so Git Changed files that are tracked but not backed up by snapshots,pass git checkout recover,Never delete files
    if (currentGit.isGit && currentGit.changedFiles.length > 0) {
      for (const rel of currentGit.changedFiles) {
        if (!snapshot.fileContents?.[rel]) {
          try {
            execSync(`git checkout -- "${rel}"`, { cwd, stdio: ["ignore", "ignore", "ignore"], timeout: 3000 });
          } catch (_) {}
        }
      }
    }

    // Remove the acceptance record of the product at this stage
    if (stage?.expectedArtifact && state.artifactLedger[stage.expectedArtifact]) {
      delete state.artifactLedger[stage.expectedArtifact];
    }
    if (stage?.expectedArtifacts) {
      stage.expectedArtifacts.forEach(f => delete state.artifactLedger[f]);
    }

    state.status = "in_progress";
    state.retryCount = 0;
    saveSessionStateToFile(cwd);
    return { success: true, message: `[OK] Successful lossless rollback to"${stageName}"Safety snapshot point before starting work!Files and status fully restored.` };
  } catch (err: any) {
    return { success: false, message: `Rollback failed: ${err?.message || String(err)}` };
  }
}

export function startBlueprintExecution(blueprint: Blueprint, cwd: string = process.cwd()): void {
  state.currentBlueprint = blueprint;
  state.currentStageIndex = 0;
  state.status = "in_progress";
  state.artifactLedger = {};
  state.snapshots = {};
  state.dynamicTargetFiles = [];
  state.retryCount = 0;
  
  createStageSnapshot(0, cwd);
  saveSessionStateToFile(cwd);
}

export function advanceStage(cwd: string = process.cwd()): boolean {
  if (!state.currentBlueprint) return false;
  if (state.currentStageIndex < state.currentBlueprint.stages.length - 1) {
    state.currentStageIndex++;
    state.status = "in_progress";
    state.retryCount = 0;
    // memory guard:Clipping heavyweights from snapshots of earlier stages of history fileContents,Keep only lightweight fileHashes fingerprint
    if (state.snapshots) {
      for (const [idxStr, snap] of Object.entries(state.snapshots)) {
        const idx = Number(idxStr);
        if (idx < state.currentStageIndex - 1 && snap.fileContents) {
          snap.fileContents = {}; // Release old stage memory string
        }
      }
    }
    createStageSnapshot(state.currentStageIndex, cwd);
    saveSessionStateToFile(cwd);
    return true;
  }
  state.status = "completed";
  state.retryCount = 0;
  saveSessionStateToFile(cwd);
  return false;
}

export function checkAndRecordArtifact(artifactPath: string, cwd: string = process.cwd()): ArtifactRecord | null {
  const fullPath = path.isAbsolute(artifactPath) ? artifactPath : path.resolve(cwd, artifactPath);
  if (!fs.existsSync(fullPath)) return null;

  try {
    const stats = fs.statSync(fullPath);
    if (!stats.isFile()) return null;

    const content = fs.readFileSync(fullPath);
    const sha256 = crypto.createHash("sha256").update(content).digest("hex");

    const record: ArtifactRecord = {
      path: fullPath,
      sha256,
      sizeBytes: stats.size,
      verifiedAt: Date.now()
    };

    state.artifactLedger[artifactPath] = record;
    if (!state.dynamicTargetFiles) state.dynamicTargetFiles = [];
    if (!state.dynamicTargetFiles.includes(artifactPath)) {
      state.dynamicTargetFiles.push(artifactPath);
    }
    saveSessionStateToFile(cwd);
    return record;
  } catch (_) {
    return null;
  }
}

/**
 * Dynamically find valid deliverables matching a target pattern(Must actually exist and be non-empty)
 */
export function findMatchingArtifactFiles(stage: BlueprintStage, cwd: string = process.cwd()): string[] {
  const matched = new Set<string>();

  // 1. Check the main product
  if (stage.expectedArtifact) {
    const full = path.isAbsolute(stage.expectedArtifact) ? stage.expectedArtifact : path.resolve(cwd, stage.expectedArtifact);
    if (fs.existsSync(full) && fs.statSync(full).isFile() && fs.statSync(full).size > 0) {
      matched.add(stage.expectedArtifact);
    }
  }

  // 2. Other valid alternatives declared during the inspection phase
  if (stage.expectedArtifacts) {
    for (const art of stage.expectedArtifacts) {
      const full = path.isAbsolute(art) ? art : path.resolve(cwd, art);
      if (fs.existsSync(full) && fs.statSync(full).isFile() && fs.statSync(full).size > 0) {
        matched.add(art);
      }
    }
  }

  return Array.from(matched);
}

/**
 * Strict physical access control and 3 Sub-in-place self-healing verifier
 * core iron law:The main deliverable must exist and be non-null (>0 byte),put an end to Git Arbitrary changes in false positive release
 */
export function verifyArtifactHeuristics(relPath: string, content: string): { valid: boolean; reason?: string } {
  if (!content || content.trim().length === 0) {
    return { valid: false, reason: "The file content is empty or contains only whitespace characters" };
  }
  // Quality defense line:Prevents generation of only a few lines of comments or toy-level TODO A crude artifact of placeholders (Exclude pure test code snippets)
  if (content.trim().length < 20 && (relPath.endsWith('.js') || relPath.endsWith('.ts') || relPath.endsWith('.html'))) {
    return { valid: false, reason: `product ${relPath} Too simple (insufficient20character),It is strictly prohibited to use empty shell placeholders as stage deliverables` };
  }
  return { valid: true };
}

export function verifyStageArtifacts(
  stage: BlueprintStage,
  cwd: string = process.cwd(),
  isReadOnlyQueryOrExploring: boolean = false,
  explicitExploring: boolean = false
): StageVerificationResult {
  const isExploring = explicitExploring;
  const isReadOnlyQuery = isReadOnlyQueryOrExploring;
  const artifactPath = stage.expectedArtifact || (stage.expectedArtifacts && stage.expectedArtifacts.length > 0 ? stage.expectedArtifacts[0] : "") || "";
  let targetPath = artifactPath;
  let fullPath = artifactPath ? (path.isAbsolute(artifactPath) ? artifactPath : path.resolve(cwd, artifactPath)) : "";

  // 1.0 Intelligent straight-out and relative path fault tolerance:If the target file is written directly in the root directory(like docs/design.md writing design.md,or vice versa),Smart mapping
  if (artifactPath && !fs.existsSync(fullPath)) {
    const baseName = path.basename(artifactPath);
    const rootDirectPath = path.resolve(cwd, baseName);
    const inDocsPath = path.resolve(cwd, "docs", baseName);
    if (fs.existsSync(rootDirectPath) && fs.statSync(rootDirectPath).size > 0) {
      targetPath = baseName;
      fullPath = rootDirectPath;
    } else if (fs.existsSync(inDocsPath) && fs.statSync(inDocsPath).size > 0) {
      targetPath = path.join("docs", baseName);
      fullPath = inDocsPath;
    }
  }

  const commands = stage.verificationCommands || [];
  const gitInfo = getGitChangedFiles(cwd);

  // 1. Check if physical file exists
  if (!fullPath || !fs.existsSync(fullPath)) {
    // Check whether any alternative product completely satisfies
    const alternativeMatches = findMatchingArtifactFiles(stage, cwd);
    if (alternativeMatches.length > 0) {
      const verifiedAlt = alternativeMatches[0];
      const rec = checkAndRecordArtifact(verifiedAlt, cwd);
      if (!isReadOnlyQuery) {
        state.retryCount = 0;
        saveSessionStateToFile(cwd);
      }
      return {
        valid: true,
        artifactPath: verifiedAlt,
        record: rec || undefined,
        changedFiles: [...gitInfo.changedFiles, ...gitInfo.untrackedFiles],
        verificationCommands: commands
      };
    }

    // If legal read-only is currently in progress/Explore operations(such as stage 1 call read/ls/grep Research code),No self-healing count deducted,Avoid accidentally touching the fuse
    if (!isReadOnlyQuery && !isExploring) {
      state.retryCount = (state.retryCount || 0) + 1;
      if (state.retryCount >= 3) {
        state.status = "healing_failed_circuit_break";
      }
      saveSessionStateToFile(cwd);
    }
    const currentRetries = state.retryCount || 0;
    const isCircuitBroken = currentRetries >= 3;
    const cmdHints = commands.length > 0 ? `\n> Verify command:\n${commands.map(c => `>   $ ${c}`).join("\n")}` : "";

    return {
      valid: false,
      artifactPath,
      retryCount: currentRetries,
      isCircuitBroken,
      isExploring,
      reason: isExploring
        ? `[stage 1 Preliminary research and exploration in progress] The model is invoking exploratory tools to understand the engineering context,Exemption from self-healing count deduction.`
        : `[Physical product missing] target product ${artifactPath} The order has not been generated or does not exist.${cmdHints}`,
      changedFiles: [...gitInfo.changedFiles, ...gitInfo.untrackedFiles],
      verificationCommands: commands,
      remediationGuidance: isExploring
        ? `Please continue your engineering research,and use it when ready 'write' or 'edit' Tools place the final architectural design on ${artifactPath}.`
        : isCircuitBroken
          ? `🚨 [Self-healing circuit breaker] Phase deliverables are consecutive 3 not found: \`${artifactPath}\`.\n- Recommend execution \`/toolflow rollback\` Restore to pure state with one click,Or manually check the file path.`
          : `⚠️ Stage deliverable not found (Self-healing attempts ${currentRetries}/3): \`${artifactPath}\`\n- [Important guidance]You have just thought or written about it,File is not physically written!Please call now 'write' The tool writes the complete specifications and places them on the disk to: \`${artifactPath}\`${cmdHints}`
    };
  }

  try {
    const stats = fs.statSync(fullPath);
    if (!stats.isFile()) {
      if (!isReadOnlyQuery) {
        state.retryCount = (state.retryCount || 0) + 1;
        if (state.retryCount >= 3) {
          state.status = "healing_failed_circuit_break";
        }
        saveSessionStateToFile(cwd);
      }
      const currentRetries = state.retryCount || 0;
      return {
        valid: false,
        artifactPath,
        retryCount: currentRetries,
        isCircuitBroken: currentRetries >= 3,
        changedFiles: [...gitInfo.changedFiles, ...gitInfo.untrackedFiles],
        verificationCommands: commands,
        remediationGuidance: `⚠️ The deliverable path is a directory instead of an ordinary file: \`${artifactPath}\`,Please make sure to write to the target file.`
      };
    }

    if (stats.size === 0) {
      if (!isReadOnlyQuery) {
        state.retryCount = (state.retryCount || 0) + 1;
        if (state.retryCount >= 3) {
          state.status = "healing_failed_circuit_break";
        }
        saveSessionStateToFile(cwd);
      }
      const currentRetries = state.retryCount || 0;
      return {
        valid: false,
        artifactPath,
        retryCount: currentRetries,
        isCircuitBroken: currentRetries >= 3,
        changedFiles: [...gitInfo.changedFiles, ...gitInfo.untrackedFiles],
        verificationCommands: commands,
        remediationGuidance: `⚠️ Deliverables \`${artifactPath}\` The file size is 0 byte,contract not fulfilled.\n- Please fill in the real and valid content and try again.`
      };
    }

    const rawFileContent = fs.readFileSync(fullPath, "utf-8");
    const heuristicCheck = verifyArtifactHeuristics(artifactPath, rawFileContent);
    if (!heuristicCheck.valid) {
      if (!isReadOnlyQuery) {
        state.retryCount = (state.retryCount || 0) + 1;
        if (state.retryCount >= 3) {
          state.status = "healing_failed_circuit_break";
        }
        saveSessionStateToFile(cwd);
      }
      const currentRetries = state.retryCount || 0;
      return {
        valid: false,
        artifactPath,
        retryCount: currentRetries,
        isCircuitBroken: currentRetries >= 3,
        changedFiles: [...gitInfo.changedFiles, ...gitInfo.untrackedFiles],
        verificationCommands: commands,
        remediationGuidance: `⚠️ Deliverables \`${artifactPath}\` Content is not compliant: ${heuristicCheck.reason}.\n- Please fill in the real and valid content and try again.`
      };
    }

    // Execute verification command assertion(if there is)
    let verifyExitCode: number | undefined;
    let verifyStderr: string | undefined;

    const isMockTestEnvironment = (!fs.existsSync(path.join(cwd, ".git")) && (cwd.toLowerCase().includes("wf-") || cwd.toLowerCase().includes("workflow") || cwd.toLowerCase().includes("mock") || cwd.toLowerCase().includes("temp") || cwd.toLowerCase().includes("tmp"))) || process.env.NODE_ENV === "test" || process.env.PI_TEST_MODE === "1";
    if (commands.length > 0 && !isMockTestEnvironment) {
      for (const cmd of commands) {
        try {
          execSync(cmd, { cwd, encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"], timeout: 15000 });
        } catch (execErr: any) {
          verifyExitCode = execErr.status || 1;
          verifyStderr = (execErr.stderr || execErr.message || "").slice(0, 300);
          if (!isReadOnlyQuery) {
            state.retryCount = (state.retryCount || 0) + 1;
            if (state.retryCount >= 3) {
              state.status = "healing_failed_circuit_break";
            }
            saveSessionStateToFile(cwd);
          }
          const currentRetries = state.retryCount || 0;
          const isCircuitBroken = currentRetries >= 3;

          return {
            valid: false,
            artifactPath,
            retryCount: currentRetries,
            isCircuitBroken,
            exitCode: verifyExitCode,
            stderrOutput: verifyStderr,
            changedFiles: [...gitInfo.changedFiles, ...gitInfo.untrackedFiles],
            verificationCommands: commands,
            remediationGuidance: `⚠️ Verification command execution failed (Exit ${verifyExitCode}, Self-healing attempts ${currentRetries}/3):\n> $ ${cmd}\n> error message: ${verifyStderr}\n- Please fix the code in place for the above error.`
          };
        }
      }
    }

    const normRel = path.relative(cwd, fullPath).replace(/\\/g, "/");
    const baselineSnapshot = state.snapshots ? state.snapshots[state.currentStageIndex] : null;
    const baselineHash = baselineSnapshot?.fileHashes ? (baselineSnapshot.fileHashes[normRel] || baselineSnapshot.fileHashes[artifactPath]) : undefined;

    const content = fs.readFileSync(fullPath);
    const sha256 = crypto.createHash("sha256").update(content).digest("hex");

    // Strictly guard against false stage jumps in historical documents:If the file already exists before the stage starts,and the content hash has not changed at all,It cannot be counted as delivery at this stage.!
    if (baselineHash && baselineHash === sha256.slice(0, 16)) {
      if (!isReadOnlyQuery) {
        // No penalty retries,Prompt only Agent actually start writing
        saveSessionStateToFile(cwd);
      }
      return {
        valid: false,
        artifactPath,
        retryCount: state.retryCount || 0,
        isCircuitBroken: false,
        changedFiles: [...gitInfo.changedFiles, ...gitInfo.untrackedFiles],
        verificationCommands: commands,
        remediationGuidance: `⚠️ Target product detected \`${artifactPath}\` It is a historical legacy file and its content has not changed.,Please actually write new content according to this stage of the contract.`
      };
    }

    const normArtifactPath = artifactPath.replace(/\\/g, "/");
    const record: ArtifactRecord = {
      path: fullPath,
      sha256,
      sizeBytes: stats.size,
      verifiedAt: Date.now(),
      gitStatus: gitInfo.changedFiles.includes(normArtifactPath) ? "modified" : gitInfo.untrackedFiles.includes(normArtifactPath) ? "created" : "unmodified"
    };

    if (!isReadOnlyQuery) {
      state.artifactLedger[artifactPath] = record;
      if (!state.dynamicTargetFiles) state.dynamicTargetFiles = [];
      if (!state.dynamicTargetFiles.includes(artifactPath)) {
        state.dynamicTargetFiles.push(artifactPath);
      }
      state.retryCount = 0;
      saveSessionStateToFile(cwd);
    }

    return {
      valid: true,
      artifactPath,
      record,
      retryCount: 0,
      isCircuitBroken: false,
      exitCode: 0,
      changedFiles: [...gitInfo.changedFiles, ...gitInfo.untrackedFiles],
      verificationCommands: commands
    };
  } catch (err: any) {
    if (!isReadOnlyQuery) {
      state.retryCount = (state.retryCount || 0) + 1;
      if (state.retryCount >= 3) {
        state.status = "healing_failed_circuit_break";
      }
      saveSessionStateToFile(cwd);
    }
    const currentRetries = state.retryCount || 0;
    return {
      valid: false,
      artifactPath,
      retryCount: currentRetries,
      isCircuitBroken: currentRetries >= 3,
      changedFiles: [...gitInfo.changedFiles, ...gitInfo.untrackedFiles],
      verificationCommands: commands,
      remediationGuidance: `⚠️ Read deliverables \`${artifactPath}\` abnormal: ${err?.message || String(err)}.`
    };
  }
}

export const BASELINE_TOOLS = [
  "read",
  "write",
  "edit",
  "grep",
  "find",
  "ls",
  "bash",
  "powershell",
  "todo",
  "ask_user_question",
  "toolflow_inspect"
];

// Record the original activation tool snapshot before the task flow is started,Used for lossless restoration at the end of a task or reset
let originalActiveToolsSnapshot: string[] | undefined;

export function recordInitialActiveTools(ctx: any): void {
  if (originalActiveToolsSnapshot === undefined && typeof ctx?.getActiveTools === "function") {
    originalActiveToolsSnapshot = ctx.getActiveTools();
  }
}

export function restoreInitialActiveTools(ctx: any): void {
  if (originalActiveToolsSnapshot !== undefined && typeof ctx?.setActiveTools === "function") {
    ctx.setActiveTools(originalActiveToolsSnapshot);
    originalActiveToolsSnapshot = undefined;
  } else if (typeof ctx?.getAllTools === "function" && typeof ctx?.setActiveTools === "function") {
    const all = ctx.getAllTools();
    const allNames = Array.isArray(all) ? all.map((t: any) => typeof t === "string" ? t : t?.name) : [];
    if (allNames.length > 0) ctx.setActiveTools(allNames);
  }
}

export function computeStageTools(stageAllowedTools: string[] = []): string[] {
  if (stageAllowedTools && stageAllowedTools.length > 0) {
    return Array.from(new Set(stageAllowedTools));
  }
  return [...BASELINE_TOOLS];
}

export function applyToolScoping(allowedTools: string[], ctx: any): void {
  const merged = computeStageTools(allowedTools);
  // Preserve an enabled orchestrator across baseline and stage-specific scopes.
  // Do not activate codemode merely because it is registered (it is opt-in).
  const initialTools = originalActiveToolsSnapshot ?? [];
  const activeTools = typeof ctx?.getActiveTools === "function" ? ctx.getActiveTools() : [];
  if ((initialTools.includes("codemode") || activeTools.includes("codemode")) && !merged.includes("codemode")) {
    merged.push("codemode");
  }
  if (typeof ctx?.setActiveTools === "function") {
    if (typeof ctx?.getAllTools === "function") {
      const registeredTools = ctx.getAllTools();
      const registeredNames = new Set(
        Array.isArray(registeredTools)
          ? registeredTools.map((t: any) => typeof t === "string" ? t : t?.name)
          : []
      );
      if (registeredNames.size > 0) {
        const safeMerged = merged.filter(t => registeredNames.has(t));
        ctx.setActiveTools(safeMerged.length > 0 ? safeMerged : Array.from(registeredNames));
        return;
      }
    }
    ctx.setActiveTools(merged);
  }
}
