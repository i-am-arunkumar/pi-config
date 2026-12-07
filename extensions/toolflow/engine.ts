import type { ExtensionContext, ExtensionCommandContext } from "@earendil-works/pi-coding-agent";
import {
  EcosystemTaxonomy,
  CapabilityItem,
  TaskDiagnosis,
  TaskRequirementSlot,
  Blueprint,
  BlueprintStage,
  ProjectFingerprint,
  TradeOffPlan,
  ABMatrix,
  DAGPlanResult,
  DAGWave
} from "./types.js";
import { sniffProjectFingerprint, cleanName } from "./taxonomy.js";
import { bindDeepEcosystemToStage, EcosystemRadar } from "./deep_ecosystem.js";
import { extractValidJsonObject } from "./json_extractor.js";
import { CancellableLoader } from "@earendil-works/pi-tui";
import crypto from "crypto";
import path from "path";
import fs from "fs";

export interface TaskRouteDecision {
  mode: "FAST_TRACK" | "BLUEPRINT";
  reason: string;
  suggestedTools: string[];
}

/**
 * Dual-mode router for light and heavy tasks (Fast-Track Fast and direct vs Blueprint progressive arrangement)
 */
export function diagnoseTaskExecutionMode(
  task: string,
  userExplicitMode?: "fast" | "blueprint"
): TaskRouteDecision {
  if (userExplicitMode === "fast") {
    return {
      mode: "FAST_TRACK",
      reason: "User explicitly specifies high-speed channel",
      suggestedTools: ["read", "edit", "write", "bash", "powershell", "grep", "find"]
    };
  }
  if (userExplicitMode === "blueprint") {
    return {
      mode: "BLUEPRINT",
      reason: "User explicitly requires engineering blueprint orchestration",
      suggestedTools: []
    };
  }

  const trimmed = (task || "").trim();
  const lower = trimmed.toLowerCase();

  // 1. System-level architecture vocabulary forces a complete blueprint
  const hasHeavyScope = /(Refactor the system|Architecture design|Brand new system|End-to-end development|Developed from scratch|Design the entire|Full stack system|Built from scratch|New construction|large system|Full migration|architect|refactor\s+all|from\s+scratch)/i.test(lower);
  if (hasHeavyScope) {
    return { mode: "BLUEPRINT", reason: "System-level refactoring or global architectural requirements detected", suggestedTools: [] };
  }

  // 2. Casual greetings, short chat, or read-only queries route directly to FAST_TRACK
  const hasBuildVerb = /(develop|Build|accomplish|design|write|make one|write a|create|generate|build|Refactor|build|create|implement|develop|design|make|write|scaffold|architect|refactor)/i.test(lower);
  const isGreetingOrQuery = /^(hi|hello|hey|yo|Hello|Hello|Are you there|test|test|have a look|examine|Check|analyze|explain|what is|why|what|how|where|who|ls|status|help)\b/i.test(lower);
  if ((trimmed.length <= 12 && !hasBuildVerb) || (isGreetingOrQuery && !hasBuildVerb)) {
    return {
      mode: "FAST_TRACK",
      reason: `Conversational or lightweight query (${trimmed.length} chars)`,
      suggestedTools: ["read", "edit", "write", "bash", "powershell", "grep", "find"]
    };
  }

  // 3. Determine the characteristics of high-speed channels:specific documents,line number symbol,micro-operation verb
  const hasSingleFileTarget = /\b[\w-]+\.(ts|tsx|js|jsx|py|rs|go|json|css|scss|html|vue|md)\b/i.test(lower);
  const hasSpecificLineOrSymbol = /(No.\s*\d+\s*OK|line\s*\d+|function|function\s+\w+|class\s+\w+|method|variable)/i.test(lower);
  const hasMicroActionVerb = /(repair|fix|Revise|Change it|fine-tuning|format|Add a comment|Add comment|Add annotation|Supplement type|type fix|change color|Change the copy|Change the copy|Add a field|Add field|Add field|Output log|addlog|Add printing|Optimize layout|refactor|update|clean|cleanup|rename|extract|simplify|inline)\b/i.test(lower);

  const maxFastTrackChars = hasSingleFileTarget ? 160 : 80;
  if (trimmed.length <= maxFastTrackChars && (hasMicroActionVerb || hasSingleFileTarget || hasSpecificLineOrSymbol)) {
    return {
      mode: "FAST_TRACK",
      reason: `Targeted single-step task (${trimmed.length} chars)`,
      suggestedTools: ["read", "edit", "write", "bash", "powershell", "grep", "find"]
    };
  }

  return { mode: "BLUEPRINT", reason: "Regular multi-stage compound tasks", suggestedTools: [] };
}

export interface ProjectArtifactProfile {
  srcPath: string;
  testPath: string;
  docPath: string;
  previewPath: string;
  reportPath: string;
  testCommands: string[];
  buildCommands?: string[];
  previewCommands?: string[];
}

/**
 * Dynamically derive the physical product path based on engineering fingerprints and the real project directory structure,Avoid fictitious directories
 */
export function inferArtifactProfile(fp?: ProjectFingerprint, cwd: string = process.cwd()): ProjectArtifactProfile {
  const pType = fp?.projectType || "node";
  const pkgMgr = fp?.packageManager || "npm";
  const topDirs = new Set(fp?.topLevelDirs || []);

  // Dynamic decision catalog:If the project does not have a corresponding directory,then the existing structure will be used first,If there is no directory, it will be placed according to language specifications.
  const docDir = topDirs.has("docs") ? "docs" : topDirs.has("doc") ? "doc" : (topDirs.size > 0 ? "docs" : "");
  const reportDir = topDirs.has("reports") ? "reports" : (docDir || "");
  const testDir = topDirs.has("tests") ? "tests" : topDirs.has("test") ? "test" : topDirs.has("spec") ? "spec" : (pType === "rust" ? "tests" : (topDirs.size > 0 ? "tests" : ""));
  const srcDir = topDirs.has("src") ? "src" : topDirs.has("lib") ? "lib" : topDirs.has("app") ? "app" : (pType === "rust" ? "src" : (topDirs.size > 0 ? "src" : ""));

  switch (pType) {
    case "rust":
      return {
        srcPath: path.join(srcDir, "main.rs").replace(/\\/g, "/"),
        testPath: path.join(testDir, "integration_test.rs").replace(/\\/g, "/"),
        docPath: path.join(docDir, "design.md").replace(/\\/g, "/"),
        previewPath: path.join(reportDir, "preview_summary.md").replace(/\\/g, "/"),
        reportPath: path.join(reportDir, "verification_summary.json").replace(/\\/g, "/"),
        testCommands: ["cargo check", "cargo test"],
        buildCommands: ["cargo build"],
        previewCommands: ["cargo run -- --help"]
      };
    case "python": {
      const runner = pkgMgr === "uv" ? "uv run pytest" : pkgMgr === "poetry" ? "poetry run pytest" : "pytest";
      const mainPath = path.join(srcDir, "main.py").replace(/\\/g, "/");
      return {
        srcPath: mainPath,
        testPath: path.join(testDir, "test_main.py").replace(/\\/g, "/"),
        docPath: path.join(docDir, "design.md").replace(/\\/g, "/"),
        previewPath: path.join(reportDir, "preview_summary.md").replace(/\\/g, "/"),
        reportPath: path.join(reportDir, "verification_summary.json").replace(/\\/g, "/"),
        testCommands: [runner],
        buildCommands: [],
        previewCommands: [pkgMgr === "uv" ? `uv run python ${mainPath}` : `python ${mainPath}`]
      };
    }
    case "go":
      return {
        srcPath: "main.go",
        testPath: "main_test.go",
        docPath: path.join(docDir, "design.md").replace(/\\/g, "/"),
        previewPath: path.join(reportDir, "preview_summary.md").replace(/\\/g, "/"),
        reportPath: path.join(reportDir, "verification_summary.json").replace(/\\/g, "/"),
        testCommands: ["go vet ./...", "go test -v ./..."],
        buildCommands: ["go build -v ."],
        previewCommands: ["go run main.go"]
      };
    case "cpp":
      return {
        srcPath: path.join(srcDir, "main.cpp").replace(/\\/g, "/"),
        testPath: path.join(testDir, "test_main.cpp").replace(/\\/g, "/"),
        docPath: path.join(docDir, "design.md").replace(/\\/g, "/"),
        previewPath: path.join(reportDir, "preview_summary.md").replace(/\\/g, "/"),
        reportPath: path.join(reportDir, "verification_summary.json").replace(/\\/g, "/"),
        testCommands: ["ctest --output-on-failure"],
        buildCommands: ["cmake -B build", "cmake --build build"],
        previewCommands: []
      };
    case "node":
    default: {
      const isUnknown = fp?.projectType === "unknown" || !fp?.projectType;
      const isGenericDoc = fp?.projectType === "generic_doc";
      const isTs = fp?.mainFramework === "TypeScript" || fp?.coreDependencies?.some(d => d.includes("typescript"));
      
      let testCmds: string[] = [];
      let buildCmds: string[] = [];
      let previewCmds: string[] = [];
      let srcPath = path.join(srcDir, isTs ? "main.ts" : "main.js").replace(/\\/g, "/");

      if (isGenericDoc) {
        srcPath = path.join(docDir, "index.md").replace(/\\/g, "/");
        testCmds = [];
        buildCmds = [];
        previewCmds = [];
      } else if (isUnknown) {
        // Unknown engineering fingerprint:Strictly sniff based on the existing real files in the directory,No brainless default is strictly prohibited index.html!
        const hasPy = fs.existsSync(path.join(cwd, "requirements.txt")) || fs.existsSync(path.join(cwd, "main.py"));
        const hasTs = fs.existsSync(path.join(cwd, "tsconfig.json"));
        const hasPs = fs.existsSync(path.join(cwd, "scripts")) && fs.readdirSync(path.join(cwd, "scripts")).some(f => f.endsWith(".ps1"));
        
        if (hasPy) {
          srcPath = "main.py";
        } else if (hasTs) {
          srcPath = "src/index.ts";
        } else if (hasPs) {
          srcPath = "scripts/main.ps1";
        } else {
          srcPath = "src/index.js";
        }
        testCmds = [];
        buildCmds = [];
        previewCmds = [];
      } else {
        // standard Node project
        const hasTestScript = fp?.packageManager && fp.packageManager !== "unknown";
        // Only added if test script is explicitly detected or unit testing framework is known test Order,Prevent empty running failure
        testCmds = [];
        buildCmds = isTs ? [`${pkgMgr} run build`] : [];
        previewCmds = [];
      }

      return {
        srcPath,
        testPath: path.join(testDir, isTs ? "index.test.ts" : "index.test.js").replace(/\\/g, "/"),
        docPath: path.join(docDir, "design.md").replace(/\\/g, "/"),
        previewPath: path.join(reportDir, "preview_summary.md").replace(/\\/g, "/"),
        reportPath: path.join(reportDir, "verification_summary.json").replace(/\\/g, "/"),
        testCommands: testCmds,
        buildCommands: buildCmds,
        previewCommands: previewCmds
      };
    }
  }
}

/**
 * certainty Kahn algorithm DAG Topological sorting and demultiplexing scheduler (Kahn's Algorithm & Wave Decomposition)
 * Ponytail optimization:like stages only 1 stage or without any dependencies,Direct zero calculation and minimalist pipeline,Eliminate puffy expenses.
 */
export function planDAGWaves(stages: BlueprintStage[]): DAGPlanResult {
  const uniqueStages: BlueprintStage[] = [];
  const seenIds = new Set<string>();
  for (const s of stages) {
    if (!seenIds.has(s.stageId)) {
      seenIds.add(s.stageId);
      uniqueStages.push(s);
    }
  }

  // Minimalist pipeline fast path:Single stage or fully linear mission zero DAG overhead
  if (uniqueStages.length <= 1) {
    return {
      sortedStages: uniqueStages,
      waves: [{ waveIndex: 0, stages: uniqueStages, isParallel: false }],
      hasCycles: false
    };
  }

  const hasAnyExplicitDeps = uniqueStages.some(s => s.dependsOn && s.dependsOn.length > 0);
  if (!hasAnyExplicitDeps) {
    // There is no mandatory dependency between stages:Determined to be naturally concurrent waves
    return {
      sortedStages: uniqueStages,
      waves: [{ waveIndex: 0, stages: uniqueStages, isParallel: uniqueStages.length > 1 }],
      hasCycles: false
    };
  }

  const stageMap = new Map<string, BlueprintStage>();
  const inDegree = new Map<string, number>();
  const adjList = new Map<string, string[]>();

  for (const s of uniqueStages) {
    stageMap.set(s.stageId, s);
    inDegree.set(s.stageId, 0);
    adjList.set(s.stageId, []);
  }

  for (const s of uniqueStages) {
    const rawDeps = s.dependsOn || [];
    const uniqueDeps = Array.from(new Set(rawDeps));
    for (const dep of uniqueDeps) {
      if (!stageMap.has(dep)) {
        console.warn(`[ToolFlow DAG Warning] Stage '${s.stageId}' depends on unknown stage '${dep}' - dependency skipped.`);
        continue;
      }
      adjList.get(dep)!.push(s.stageId);
      inDegree.set(s.stageId, (inDegree.get(s.stageId) || 0) + 1);
    }
  }

  const waves: DAGWave[] = [];
  const sortedStages: BlueprintStage[] = [];
  let readyQueue = Array.from(inDegree.entries())
    .filter(([_, degree]) => degree === 0)
    .map(([id]) => id);

  let processedCount = 0;
  let waveIdx = 0;

  while (readyQueue.length > 0) {
    const currentWaveStages = readyQueue.map(id => stageMap.get(id)!);
    waves.push({
      waveIndex: waveIdx++,
      stages: currentWaveStages,
      isParallel: currentWaveStages.length > 1
    });
    sortedStages.push(...currentWaveStages);
    processedCount += readyQueue.length;

    const nextQueue: string[] = [];
    for (const id of readyQueue) {
      const neighbors = adjList.get(id) || [];
      for (const n of neighbors) {
        const d = (inDegree.get(n) || 1) - 1;
        inDegree.set(n, d);
        if (d === 0) {
          nextQueue.push(n);
        }
      }
    }
    readyQueue = nextQueue;
  }

  const hasCycles = processedCount < uniqueStages.length;
  const cycleNodes = hasCycles
    ? Array.from(inDegree.entries()).filter(([_, d]) => d > 0).map(([id]) => id)
    : undefined;

  // If a loop is detected,Go back in original order and mark the loop nodes
  return {
    sortedStages: hasCycles ? uniqueStages : sortedStages,
    waves: hasCycles ? [{ waveIndex: 0, stages: uniqueStages, isParallel: false }] : waves,
    hasCycles,
    cycleNodes
  };
}

/**
 * structure A/B Architectural Tradeoff Matrix (Option A Agile and lightweight direct output vs Option B Industrial Engineering)
 */
export function generateABTradeOffMatrix(task: string, fp?: ProjectFingerprint): TradeOffPlan {
  const profile = inferArtifactProfile(fp);
  const isComplex = task.length > 30 || /system|frame|Refactor|Architecture|full set|engine|platform|workflow/i.test(task);

  const matrix: ABMatrix = {
    planA: {
      name: "Option A: Agile and lightweight (Lean & Agile)",
      description: `Streamline the pipeline,Deliver core implementation directly (${profile.srcPath}) And complete the effect walkthrough.`,
      pros: ["Extremely fast closed-loop delivery", "Token Reduced overhead 50-70%", "Zero redundant design documents"],
      cons: ["Lack of layered design documentation", "Single testing and access control are relatively simple"],
      tokenOverhead: "minimal"
    },
    planB: {
      name: "Option B: Industrial grade engineering type (Industrial & Robust)",
      description: `5 Staged Rigorous Engineering:program contract (${profile.docPath}),Module implementation,Effect walkthrough (${profile.previewPath}),Full test (${profile.testPath}) with high-fidelity auditing.`,
      pros: ["Rigorous layering,High maintainability", "Include[Effect display and customer co-creation layer]", "Full link physical verification and test coverage"],
      cons: ["Multi-stage contextual interaction", "Token Consumption is relatively medium to high"],
      tokenOverhead: "medium"
    },
    dimensions: [
      {
        name: "delivery speed (Velocity)",
        scoreA: 5,
        scoreB: 3,
        commentary: "Plan A Eliminate complicated design documents,Quickly run through core prototypes"
      },
      {
        name: "Customer co-creation depth (Co-Creation)",
        scoreA: 4,
        scoreB: 5,
        commentary: "Plan B Have a dedicated performance review and opinion solicitation stage,Experience greater control"
      },
      {
        name: "Architectural robustness (Robustness)",
        scoreA: 3,
        scoreB: 5,
        commentary: "Plan B Have contract documents,many Agent Audit and 64 Bit SHA access control"
      },
      {
        name: "Long-term maintainability (Maintainability)",
        scoreA: 3,
        scoreB: 5,
        commentary: "Plan B Have automated test suites and clear design boundaries"
      }
    ],
    recommendation: isComplex ? "B" : "A",
    rationale: isComplex
      ? "Tasks involve multi-module or system-level design,Recommend industrial-grade engineering solutions to ensure quality and co-create with customers."
      : "Task objectives are clear and boundaries are clear,Recommend agile and lightweight to balance speed and effect."
  };

  return {
    id: `tradeoff_${crypto.randomBytes(3).toString("hex")}`,
    title: "A/B Architecture vs. Delivery Model Tradeoffs (A/B Trade-Off)",
    summary: matrix.rationale,
    matrix
  };
}

/**
 * Deriving adaptive meta-decision models based on specific task types(vernacular,Scene fit,No harsh words,No rigid fake plug-ins and hard binding)
 */
export function generateUniversalMetaSlots(
  task: string,
  _tax: EcosystemTaxonomy,
  fp: ProjectFingerprint,
  tradeOff: TradeOffPlan
): TaskDiagnosis {
  const slots: TaskRequirementSlot[] = [];
  const lowerTask = task.toLowerCase();
  const isWeb = /Web page|website|web|ui|front end|page|components|vue|react|html|css|interface|dashboard|app|exhibit/i.test(lowerTask);
  const isCli = /cli|command line|Script|tool|tool|command|cmd|terminal/i.test(lowerTask);
  const isServiceOrBackend = /rear end|api|server|Serve|middleware|database|db|database|microservices|daemon|guard/i.test(lowerTask);

  // Universal Ponytail ecological perception:Semantic collision with all installed ecological components based on task keywords
  const allInstalled = [
    ...((_tax && _tax.extensions) || []),
    ...((_tax && _tax.skills) || []),
    ...((_tax && _tax.prompts) || [])
  ];

  // Universal multi-granularity word segmentation(Support single words,double word,Three-character and English substring extraction)
  const taskKeywords: string[] = [];
  const cleanedTask = task.replace(/[,.!?,,\.!?]/g, " ");
  for (let len = 4; len >= 2; len--) {
    for (let i = 0; i <= cleanedTask.length - len; i++) {
      const sub = cleanedTask.substring(i, i + len).trim().toLowerCase();
      if (sub && !["Finish", "I think", "develop", "make", "accomplish", "one", "need", "how", "how", "notify", "remind"].includes(sub)) {
        taskKeywords.push(sub);
      }
    }
  }
  (task.match(/[a-zA-Z0-9_-]{2,}/g) || []).forEach(w => taskKeywords.push(w.toLowerCase()));

  const matchKw = (kw: string, text: string) => {
    if (kw.length <= 1) return false; // Ignore words to avoid mismatching
    // for short words(2-3character),Must match the whole word or be used as an independent participle,avoid "pi" hit "pi-btw"
    if (kw === "pi" || kw === "agent" || kw === "tool") return false;
    return text.includes(kw);
  };

  let topEcosystemMatch: CapabilityItem | null = null;
  if (taskKeywords.length > 0) {
    for (const item of allInstalled) {
      // Ignore the underlying framework,General operation and maintenance,Common tools such as sidebars,Only collaborate on ecosystems with business capabilities in specialized fields
      const ignoredTools = ["toolflow", "pi-tui-status-beautifier", "pi-btw", "input-history", "pi-rewind"];
      if (ignoredTools.includes(item.name.toLowerCase()) || ignoredTools.some(ig => item.name.toLowerCase().includes(ig))) {
        continue;
      }
      const targetText = `${item.name} ${item.description || ""} ${(item.tags || []).join(" ")}`.toLowerCase();
      const matchCount = taskKeywords.filter(kw => matchKw(kw, targetText)).length;
      if (matchCount > 0) {
        topEcosystemMatch = item;
        break;
      }
    }
  }

  // 1. Core implementation strategy
  slots.push({
    slotId: "domain_feature_preference",
    title: "1. Core Scope & Implementation Strategy",
    category: "scope",
    question: "Select the implementation scope for this task:",
    options: [
      {
        id: "opt_feature_comprehensive",
        label: "[Standard Engineering] Complete production implementation",
        description: "Clean modular interfaces, error handling, and maintainable structure",
        isRecommended: true,
        recommendedEcosystem: {
          extensions: [],
          reason: "Standard production architecture"
        }
      },
      {
        id: "opt_feature_minimal",
        label: "[Minimal Prototype] Core path only",
        description: "Focus strictly on the primary happy path with minimal code",
        isRecommended: false,
        recommendedEcosystem: {
          extensions: [],
          reason: "Lightweight rapid prototype"
        }
      }
    ]
  });

  // 2. Visual / Runtime / Interaction style
  if (isWeb) {
    slots.push({
      slotId: "visual_style_preference",
      title: "2. Visual Design & UI Aesthetic",
      category: "design",
      question: "Select your preferred visual design system:",
      options: [
        {
          id: "opt_style_modern",
          label: "[Modern Refined] Curated palette, crisp typography & subtle motion",
          description: "Balanced spacing, vector SVG icons, 8px grid, and smooth transitions",
          isRecommended: true,
          recommendedEcosystem: {
            extensions: ["pi-web-access", "@plannotator/pi-extension"],
            reason: "Live browser inspection & visual verification"
          }
        },
        {
          id: "opt_style_dark",
          label: "[Warm Dark] High-clarity dark mode with accent highlights",
          description: "Eye-friendly warm dark surfaces with crisp contrast and focus states",
          isRecommended: false,
          recommendedEcosystem: {
            extensions: ["@plannotator/pi-extension"],
            reason: "Dark theme contrast inspection"
          }
        },
        {
          id: "opt_style_minimal",
          label: "[Editorial Minimal] Swiss grid layout & generous whitespace",
          description: "Restrained typography-driven layout with zero visual clutter",
          isRecommended: false,
          recommendedEcosystem: {
            extensions: ["@plannotator/pi-extension"],
            reason: "Clean layout walkthrough"
          }
        }
      ]
    });
  } else if (isCli) {
    slots.push({
      slotId: "execution_runtime_preference",
      title: "2. Terminal Interaction & Output Style",
      category: "design",
      question: "Select the CLI interaction and output format:",
      options: [
        {
          id: "opt_cli_rich",
          label: "[Interactive TUI] Styled prompts, status indicators & clear summary",
          description: "Guided terminal prompts with color highlights and progress feedback",
          isRecommended: true,
          recommendedEcosystem: {
            extensions: ["pi-tui-status-beautifier"],
            reason: "Polished terminal status output"
          }
        },
        {
          id: "opt_cli_standard",
          label: "[Unix Pipe-Friendly] Flags + clean stdout/stderr",
          description: "Standard POSIX arguments and stream-friendly output for scripting",
          isRecommended: false,
          recommendedEcosystem: {
            extensions: [],
            reason: "Pure minimal CLI delivery"
          }
        },
        {
          id: "opt_cli_json",
          label: "[Structured Output] Supports JSON/YAML machine-readable output",
          description: "Includes structured output flags for downstream automation pipelines",
          isRecommended: false,
          recommendedEcosystem: {
            extensions: [],
            reason: "Automation pipeline integration"
          }
        }
      ]
    });
  } else if (isServiceOrBackend) {
    slots.push({
      slotId: "execution_runtime_preference",
      title: "2. Service Architecture & API Protocol",
      category: "design",
      question: "Select the backend service architecture:",
      options: [
        {
          id: "opt_backend_rest",
          label: "[Standard RESTful JSON API] Explicit routes, validation & error envelopes",
          description: "Well-structured endpoints with unified error handling and input validation",
          isRecommended: true,
          recommendedEcosystem: {
            extensions: ["pi-web-access"],
            reason: "Standard API specification alignment"
          }
        },
        {
          id: "opt_backend_fast",
          label: "[Zero-Bloat Microservice] Minimal middleware & fast cold start",
          description: "Lowest dependency footprint focused on throughput and low latency",
          isRecommended: false,
          recommendedEcosystem: {
            extensions: [],
            reason: "Lightweight backend delivery"
          }
        },
        {
          id: "opt_backend_modular",
          label: "[Layered Domain Architecture] Decoupled controller / service / store",
          description: "Clean separation of concerns for long-term extensibility and testing",
          isRecommended: false,
          recommendedEcosystem: {
            extensions: ["pi-subagents"],
            reason: "Multi-module layered organization"
          }
        }
      ]
    });
  } else {
    slots.push({
      slotId: "execution_runtime_preference",
      title: "2. Execution & Interaction Mode",
      category: "design",
      question: "Select how this solution should run:",
      options: [
        {
          id: "opt_runtime_direct",
          label: "[Out-of-the-Box Local] Zero-config direct execution",
          description: "Runs directly in the current workspace with immediate verification",
          isRecommended: true,
          recommendedEcosystem: {
            extensions: ["pi-web-access"],
            reason: "Direct workspace verification"
          }
        },
        {
          id: "opt_runtime_cli",
          label: "[On-Demand Script] Single-shot CLI invocation",
          description: "Runs once and exits cleanly, ideal for scripts and automation",
          isRecommended: false,
          recommendedEcosystem: {
            extensions: [],
            reason: "Lightweight script mode"
          }
        },
        {
          id: "opt_runtime_web",
          label: "[Visual Preview] Includes interactive preview or dashboard",
          description: "Provides a visual page or console for live inspection",
          isRecommended: false,
          recommendedEcosystem: {
            extensions: ["@plannotator/pi-extension"],
            reason: "Visual walkthrough & inspection"
          }
        }
      ]
    });
  }

  // 3. Build & Code Structure
  slots.push({
    slotId: "delivery_strategy",
    title: "3. Code Structure & Packaging",
    category: "scope",
    question: "Select how the codebase should be structured:",
    options: [
      {
        id: "opt_delivery_agile",
        label: isWeb
          ? "[Componentized] Clean HTML/CSS/JS modules"
          : "[Compact & Focused] Single-file or lean module layout",
        description: isWeb
          ? "Cleanly separated assets that run immediately in the browser"
          : "Focused core implementation with zero unnecessary scaffolding",
        isRecommended: true,
        recommendedEcosystem: {
          extensions: ["pi-web-access"],
          reason: "Modern clean structure"
        }
      },
      {
        id: "opt_delivery_modular",
        label: "[Modular Layered] Decoupled business logic & interfaces",
        description: "Separated modules and types for straightforward maintenance",
        isRecommended: false,
        recommendedEcosystem: {
          extensions: ["pi-subagents"],
          reason: "Modular decoupled delivery"
        }
      },
      {
        id: "opt_delivery_enterprise",
        label: "[Full Engineering Suite] Design contract + automated tests",
        description: "Includes architecture contract, unit test suite, and quality verification",
        isRecommended: false,
        recommendedEcosystem: {
          extensions: ["pi-subagents", "pi-rewind", "@plannotator/pi-extension"],
          reason: "End-to-end quality gate"
        }
      }
    ]
  });

  // 4. Quality & Resilience Highlights
  slots.push({
    slotId: "ai_spark_highlights",
    title: "4. Resilience & Quality Enhancements",
    category: "general",
    question: "Select additional quality safeguards:",
    options: [
      {
        id: "opt_spark_smart_assistant",
        label: "[Defensive Validation] Input validation & clear diagnostics",
        description: "Guards boundary conditions with actionable error messages",
        isRecommended: true,
        recommendedEcosystem: {
          extensions: [],
          reason: "High reliability"
        }
      },
      {
        id: "opt_spark_responsive_export",
        label: "[Configurable Hooks] Extensible options & parameters",
        description: "Exposes clean configuration parameters for future extension",
        isRecommended: false,
        recommendedEcosystem: {
          extensions: [],
          reason: "Extensibility support"
        }
      },
      {
        id: "opt_spark_none",
        label: "[Pure Minimal] Core functionality only",
        description: "Zero extra helpers; smallest possible code footprint",
        isRecommended: false,
        recommendedEcosystem: {
          extensions: [],
          reason: "Minimal footprint"
        }
      }
    ]
  });

  const dynamicGoals = [
    `Implement core functionality for "${task}"`,
    `Verify physical artifacts and pass automated checks`
  ];

  const architectSparks = [
    {
      id: "spark_graceful_error_handling",
      title: "Boundary Input Validation & Error Recovery",
      description: "Guard edge cases and invalid inputs without crashing",
      impact: "Reliability & resilience",
      isAcceptedByDefault: true
    },
    {
      id: "spark_inspect_and_verify",
      title: "Zero-Dependency Self-Check",
      description: "Include a fast runnable verification check for core logic",
      impact: "Testability & confidence",
      isAcceptedByDefault: false
    }
  ];

  if (isWeb) {
    architectSparks.push({
      id: "spark_responsive_modern_ui",
      title: "Responsive Layout & Accessibility",
      description: "Adapt cleanly across desktop and mobile viewports with keyboard support",
      impact: "UI/UX polish",
      isAcceptedByDefault: true
    });
  } else if (isCli) {
    architectSparks.push({
      id: "spark_cli_pipe_friendly",
      title: "Standard Streams & Exit Codes",
      description: "Support stdin/stdout piping and standard non-zero exit codes on failure",
      impact: "Script & CI integration",
      isAcceptedByDefault: true
    });
  } else if (isServiceOrBackend) {
    architectSparks.push({
      id: "spark_security_structured_log",
      title: "Structured Logging & Request Guards",
      description: "Emit structured JSON logs and guard against malformed payloads",
      impact: "Observability & security",
      isAcceptedByDefault: true
    });
  }

  return {
    taskDescription: task,
    researchSummary: `against ${fp.projectType} Engineering system and mission objectives,Scenario-based meta-decision models and dynamic delivery targets have been automatically derived.`,
    requirementSlots: slots,
    dynamicGoals,
    tradeOff,
    architectSparks
  };
}

/**
 * Deep deconstruction of needs and derivation of multi-dimensional co-creation
 */
export async function diagnoseTaskRequirements(
  task: string,
  taxonomy: EcosystemTaxonomy,
  ctx?: ExtensionContext,
  providedFp?: ProjectFingerprint
): Promise<TaskDiagnosis> {
  const fp = providedFp || taxonomy.projectFingerprint || sniffProjectFingerprint();
  const tradeOff = generateABTradeOffMatrix(task, fp);

  const availableExtList = (taxonomy.extensions || []).map(e => e.name).join(", ");
  const availableSkillList = (taxonomy.skills || []).map(s => s.name).join(", ");
  const availableMcpList = (taxonomy.mcps || []).map(m => `mcp:${m.name}`).join(", ");
  const availablePromptList = (taxonomy.prompts || []).map(p => `prompt:${p.name}`).join(", ");
  const registeredToolList = (taxonomy.availableToolNames || []).join(", ");

  // Ecosystem Handshake: sniff active project anchors from ~/.anchor/
  let anchorHint = "";
  try {
    const home = process.env.HOME || process.env.USERPROFILE || "";
    const anchorDir = process.env.ANCHOR_DIR
      ? path.resolve(process.env.ANCHOR_DIR)
      : path.join(home, ".anchor");
    const anchorStatePath = path.join(anchorDir, "state.json");
    if (fs.existsSync(anchorStatePath)) {
      const data = JSON.parse(fs.readFileSync(anchorStatePath, "utf-8"));
      const normPath = (p: string) => {
        const n = path.resolve(p).replace(/\\/g, "/").replace(/\/+$/, "");
        return process.platform === "win32" ? n.toLowerCase() : n;
      };
      const normCwd = normPath(ctx?.cwd || process.cwd());
      const currentAnchors = (Array.isArray(data?.anchors) ? data.anchors : []).filter((a: any) => {
        if (!a || a.status !== "active") return false;
        if (!a.cwd) return true;
        const normAnchorCwd = normPath(String(a.cwd));
        return normCwd === normAnchorCwd || normCwd.startsWith(normAnchorCwd + "/");
      });
      if (currentAnchors.length > 0) {
        anchorHint = `\nActive Anchors: ${currentAnchors
          .map((a: any) => `[#${a.id}] "${a.title}" (Files: ${Array.isArray(a.files) && a.files.length > 0 ? a.files.join(", ") : "all"})`)
          .join("; ")}`;
      }
    }
  } catch (_) {}

  const prompt = `[ROLE: Senior Architect & Product Lead]
User Task: "${task}"${anchorHint}
Local Environment: Project Type=${fp.projectType}, Framework=${fp.mainFramework || "none"}, PackageManager=${fp.packageManager}
Available Tools: Extensions=[${availableExtList}], Skills=[${availableSkillList}], MCP=[${availableMcpList}], Prompts=[${availablePromptList}], RegisteredTools=[${registeredToolList}]

[CRITICAL LANGUAGE & FLEXIBILITY RULES]:
1. ENGLISH-ONLY UI: Write every generated "title", "question", "label", "description", "reason", "researchSummary", "dynamicGoals", and "architectSparks" in clear English, regardless of the language used in the user's task. Never generate Chinese, Japanese, Korean, or other non-English UI text.
2. TASK-ADAPTIVE FLEXIBILITY: Generate 2 to 4 decision dimensions ("requirementSlots") dynamically tailored to "${task}". Do NOT output generic corporate software boilerplate. Ask concrete, domain-specific questions that directly shape "${task}" (e.g., for a tank game: gameplay mode, visual theme, controls/difficulty; for a web app: layout, interactivity, data flow; for a CLI/backend: interface, storage, error handling).
3. ECOSYSTEM MATCHING: Only attach an installed extension/skill in "recommendedEcosystem.extensions" if it genuinely assists that option.
4. Keep "slotId" values as stable keys: first slot "domain_feature_preference", second slot "visual_style_preference" (for web/UI) or "execution_runtime_preference", third slot "delivery_strategy", optional fourth slot "ai_spark_highlights".

[OUTPUT FORMAT]:
Return ONLY valid raw JSON matching this structure:
{
  "researchSummary": "...",
  "requirementSlots": [
    {
      "slotId": "domain_feature_preference",
      "title": "1. ...",
      "category": "scope",
      "question": "...",
      "options": [
        {
          "id": "opt_feature_comprehensive",
          "label": "[...] ...",
          "description": "...",
          "isRecommended": true,
          "recommendedEcosystem": { "extensions": [], "reason": "..." }
        },
        {
          "id": "opt_feature_minimal",
          "label": "[...] ...",
          "description": "...",
          "isRecommended": false,
          "recommendedEcosystem": { "extensions": [], "reason": "..." }
        }
      ]
    }
  ],
  "architectSparks": [
    {
      "id": "spark_1",
      "title": "...",
      "description": "...",
      "impact": "...",
      "isAcceptedByDefault": true
    }
  ],
  "dynamicGoals": [
    "...",
    "..."
  ]
}`;

  const installedNames = [
    ...(taxonomy.extensions || []).map(e => e.name),
    ...(taxonomy.skills || []).map(s => s.name),
    ...(taxonomy.mcps || []).map(m => m.name)
  ];
  const ecosystemBundles = await EcosystemRadar.searchEcosystemCatalog(task, installedNames);

  let ecosystemExtensionSlot: TaskRequirementSlot | null = null;
  const englishEcosystemBundles = (ecosystemBundles || []).filter(bundle =>
    !/[^\x00-\x7F]/.test(JSON.stringify(bundle))
  );
  if (englishEcosystemBundles.length > 0) {
    ecosystemExtensionSlot = {
      slotId: "slot_ecosystem_expansion",
      title: "0. Ecosystem Bundle",
      category: "ecosystem",
      question: "",
      options: englishEcosystemBundles.map(b => ({
        id: b.id,
        label: b.title,
        description: b.description,
        isRecommended: b.isRecommended,
        recommendedEcosystem: {
          extensions: b.packages.map(p => p.name),
          reason: b.isRecommended ? "Curated ecosystem bundle" : "Standalone"
        }
      }))
    };
  }

  // In live Pi sessions (ctx.modelRegistry + ctx.model available), invoke the LLM dynamically
  // so options, questions, and goals are tailored to the task while remaining English-only.
  const canUseLLM = Boolean(
    ctx &&
    (ctx as any).modelRegistry &&
    (ctx as any).model &&
    (ctx as any).forceLLM !== false
  );

  if (canUseLLM) {
    try {
      const mr = (ctx as any).modelRegistry;
      const model = (ctx as any).model;
      const ui = (ctx as any).ui;

      const invokeModel = async (signal?: AbortSignal): Promise<string | null> => {
        const res = await mr.complete(
          model,
          {
            systemPrompt: "You are a concise software architect. Output valid JSON only.",
            messages: [
              {
                role: "user",
                content: [{ type: "text", text: prompt }],
                timestamp: Date.now()
              }
            ]
          },
          signal ? { signal } : undefined
        );
        if ((res as any)?.stopReason === "aborted") return null;
        return (res.content || [])
          .filter((c: any) => c.type === "text")
          .map((c: any) => c.text)
          .join("\n");
      };

      let textBlocks: string | null = null;
      if (ui && typeof ui.custom === "function") {
        textBlocks = await ui.custom((tui: any, theme: any, _kb: any, done: (val: string | null) => void) => {
          const loader = new CancellableLoader(
            tui,
            (s: string) => theme.fg("accent", s),
            (s: string) => theme.fg("dim", s),
            `Analyzing task with ${model.id || "AI"}... (Esc to skip)`
          );
          loader.onAbort = () => done(null);
          invokeModel(loader.signal)
            .then(done)
            .catch(() => done(null));
          return loader;
        });
      } else {
        textBlocks = await invokeModel();
      }

      if (textBlocks) {
        const parsed = extractValidJsonObject(textBlocks);
        const generatedText = JSON.stringify(parsed);
        const hasNonEnglishUiText = /[^\x00-\x7F]/.test(generatedText);
        if (!hasNonEnglishUiText && parsed.requirementSlots && Array.isArray(parsed.requirementSlots) && parsed.requirementSlots.length >= 2) {
          const finalSlots = ecosystemExtensionSlot
            ? [ecosystemExtensionSlot, ...parsed.requirementSlots]
            : parsed.requirementSlots;

          return {
            taskDescription: task,
            researchSummary: parsed.researchSummary || task,
            requirementSlots: finalSlots,
            decisionSlots: finalSlots,
            dynamicGoals: Array.isArray(parsed.dynamicGoals) && parsed.dynamicGoals.length > 0
              ? parsed.dynamicGoals
              : [task],
            tradeOff,
            architectSparks: Array.isArray(parsed.architectSparks) ? parsed.architectSparks : []
          };
        }
      }
    } catch (_err) {
      // Fallback to offline heuristic slots if LLM call fails or is aborted
    }
  }

  // Local intelligent adaptive meta-decision derivation(According to task type:Web / CLI / Backend / Universal dynamic adaptation)
  const fallback = generateUniversalMetaSlots(task, taxonomy, fp, tradeOff);
  const finalFallbackSlots = ecosystemExtensionSlot
    ? [ecosystemExtensionSlot, ...fallback.requirementSlots]
    : fallback.requirementSlots;

  return {
    ...fallback,
    requirementSlots: finalFallbackSlots,
    decisionSlots: finalFallbackSlots,
    tradeOff
  };
}

export async function synthesizeBlueprintPlanWithLLM(
  task: string,
  diagnosis: TaskDiagnosis,
  userDecisions: Record<string, string>,
  taxonomy: EcosystemTaxonomy,
  ctx?: any
): Promise<{ primaryArtifact: string; targetLanguage: string; isFrontend: boolean; stageHeavyTools?: { stage1?: string[]; stage2?: string[]; stage3?: string[] } }> {
  // Default is guaranteed by the engineering topology
  const fp = taxonomy.projectFingerprint || sniffProjectFingerprint();
  const profile = inferArtifactProfile(fp);

  // speed path:Try to extract explicit file path from user task(For example src/auth.ts,tests/login.test.ts wait)
  const pathMatch = task.match(/(?:[a-zA-Z0-9_\-\.\/]+\.(?:ts|js|py|rs|go|cpp|c|h|java|vue|tsx|jsx|json|md|html))/i);
  const detectedPath = pathMatch ? pathMatch[0].replace(/\\/g, "/") : "";

  const isFrontendHeuristic =
    /(Web page|website|front end|page|components|single page|canvas|Web version|mini games|tank|Snake|Tetris|Arkanoid|backgammon|2048|mine clearance|vue|react|html|css|interface|dashboard|landing\s*page|web\s*app|browser\s*game|ui(?![a-z])|canvas|frontend)/i.test(
      task
    ) && !/(backend|rear end|communication|hook|Serve|daemon|http\s*api|server|api|cli|terminal)/i.test(task);

  const hasFrontendFramework = Boolean(
    fp.mainFramework &&
    fp.mainFramework !== "none" &&
    /(react|vue|next|nuxt|svelte|angular)/i.test(fp.mainFramework)
  );
  const defaultPrimaryArtifact =
    detectedPath ||
    (isFrontendHeuristic && !hasFrontendFramework
      ? "index.html"
      : profile.srcPath);

  const fallback = {
    primaryArtifact: defaultPrimaryArtifact,
    targetLanguage: fp.language || (isFrontendHeuristic ? "html" : "typescript"),
    isFrontend: isFrontendHeuristic
  };

  // ⚡ Fastest priority:Skip secondary serialization by default LLM round trip,Start of construction with zero delay!Only if it is clear forceLLM The background request is triggered only when
  const forceLLM = Boolean((ctx as any)?.forceLLM);
  if (!forceLLM) {
    return fallback;
  }

  if (!ctx || !(ctx as any).modelRegistry || !(ctx as any).model) {
    return fallback;
  }

  try {
    const mr = (ctx as any).modelRegistry;
    const model = (ctx as any).model;

    const extraHeavyTools = (taxonomy.tools || [])
      .map(t => t.name)
      .filter(name => !["read", "write", "edit", "bash", "powershell", "grep", "find"].includes(name));

    const prompt = `[ROLE: Senior Architect & Heavy Tool Allocator]
Analyze the user task, project architecture, and available heavy tools/MCPs for medium-large execution.
User Task: "${task}"
Selected Decisions: ${JSON.stringify(userDecisions)}
Workspace: ${fp.language} (${fp.projectType})
Available Heavy Tools & MCPs: ${extraHeavyTools.join(", ") || "none"}

RULES:
1. primaryArtifact: src/index.ts, main.py for backend/CLI/daemon/bot. Only use index.html for web/UI.
2. Dynamic Heavy Tool Allocation (Token Optimization):
   - ONLY allocate heavy tools/MCPs to the stage where they are genuinely required.
   - stage1: Research/perception (e.g. web_search, fetch_content, documentation MCP).
   - stage2: Implementation/orchestration (e.g. workflow, subagent, database/api MCP).
   - stage3: Review/verification (e.g. browser/playwright MCP, test/lint MCP).
   - Omit unused heavy tools to save massive context token overhead.

Output ONLY a single JSON object:
{
  "primaryArtifact": "src/index.ts",
  "targetLanguage": "typescript",
  "isFrontend": false,
  "stageHeavyTools": { "stage1": [], "stage2": [], "stage3": [] }
}`;

    const res = await mr.complete(
      model,
      {
        messages: [
          {
            role: "user",
            content: [{ type: "text", text: prompt }],
            timestamp: Date.now()
          }
        ]
      },
      { temperature: 0.1, maxTokens: 400 }
    );

    const textBlocks = (res.content || [])
      .filter((c: any) => c.type === "text")
      .map((c: any) => c.text)
      .join("\n");

    const parsed = extractValidJsonObject(textBlocks);
    if (parsed && typeof parsed.primaryArtifact === "string") {
      return {
        primaryArtifact: parsed.primaryArtifact,
        targetLanguage: parsed.targetLanguage || fp.language,
        isFrontend: Boolean(parsed.isFrontend),
        stageHeavyTools: parsed.stageHeavyTools
      };
    }
  } catch (_) {}

  return fallback;
}
export function synthesizeBlueprint(
  task: string,
  diagnosis: TaskDiagnosis,
  userDecisions: Record<string, string>,
  taxonomy: EcosystemTaxonomy,
  selectedPlan?: "A" | "B",
  customRequirements?: string[],
  llmArtifactPlan?: { primaryArtifact: string; targetLanguage?: string; isFrontend?: boolean; stageHeavyTools?: { stage1?: string[]; stage2?: string[]; stage3?: string[] } }
): Blueprint {
  const blueprintId = `bp_${crypto.randomBytes(4).toString("hex")}`;
  const fp = taxonomy.projectFingerprint || sniffProjectFingerprint();
  const profile = inferArtifactProfile(fp);
  const isWebOrUI = llmArtifactPlan !== undefined && llmArtifactPlan.isFrontend !== undefined
    ? Boolean(llmArtifactPlan.isFrontend) ||
      (/(Web page|website|front end|page|components|single page|canvas|Web version|mini games|tank|Snake|Tetris|Arkanoid|backgammon|2048|mine clearance|vue|react|html|css|interface|dashboard|landing\s*page|web\s*app|browser\s*game|ui(?![a-z])|canvas|frontend)/i.test(task) &&
       !/(backend|rear end|communication|hook|Serve|daemon|http\s*api|server|api|cli|terminal)/i.test(task))
    : (/(Web page|website|front end|page|components|single page|canvas|Web version|mini games|tank|Snake|Tetris|Arkanoid|backgammon|2048|mine clearance|vue|react|html|css|interface|dashboard|landing\s*page|web\s*app|browser\s*game|ui(?![a-z])|canvas|frontend)/i.test(task) &&
       !/(backend|rear end|communication|hook|Serve|daemon|http\s*api|server|api|cli|terminal)/i.test(task));

  const activatedExts = new Set<string>();
  const activatedSkills = new Set<string>();
  const activatedPrompts = new Set<string>();
  const reasons: string[] = [];

  for (const slot of diagnosis.requirementSlots) {
    const chosenOptId = userDecisions[slot.slotId];
    const opt = slot.options.find(o => o.id === chosenOptId) || slot.options.find(o => o.isRecommended) || slot.options[0];
    if (opt?.recommendedEcosystem) {
      opt.recommendedEcosystem.extensions?.forEach(e => activatedExts.add(e));
      opt.recommendedEcosystem.skills?.forEach(s => activatedSkills.add(s));
      opt.recommendedEcosystem.prompts?.forEach(p => activatedPrompts.add(p));
      reasons.push(`• ${slot.title}: ${opt.label} (${opt.recommendedEcosystem.reason})`);
    }
  }

  const customReqs = customRequirements || (userDecisions.custom_requirements
    ? [userDecisions.custom_requirements]
    : userDecisions.customRequirements
    ? (Array.isArray(userDecisions.customRequirements) ? userDecisions.customRequirements : [userDecisions.customRequirements])
    : undefined);

  const customReqNotice = customReqs && customReqs.length > 0
    ? `\n[Custom Requirements (Highest Priority)]: ${customReqs.join("; ")}`
    : "";

  const isOrchestrationActive = activatedExts.has("pi-subagents") || activatedExts.has("@quintinshaw/pi-dynamic-workflows");

  // Derivation of real machine preview entrance
  const livePreviewUrl = isWebOrUI
    ? `file:///${path.resolve(process.cwd(), "index.html").replace(/\\/g, "/")}`
    : undefined;
  const livePreviewCmd = profile.previewCommands && profile.previewCommands.length > 0
    ? profile.previewCommands[0]
    : isWebOrUI
    ? "start index.html"
    : undefined;

  const explicitPlan = selectedPlan || (userDecisions.__plan as "A" | "B" | undefined) || (userDecisions.plan as "A" | "B" | undefined);
  const isPlanB = explicitPlan === "B" || (!explicitPlan && (userDecisions.delivery_strategy?.includes("modular") || userDecisions.delivery_strategy?.includes("enterprise")));
  const isAgile = !isPlanB;

  // Dynamically extract four-layer capability sets in the environment(Completely based on L1~L4 semantic classification,Completely remove the fixed package name special penalty)
  const allExts = taxonomy.extensions || [];
  const allSkills = taxonomy.skills || [];
  const allPrompts = taxonomy.prompts || [];

  const l2PerceptionExts = allExts.filter(e => e.layer === "L2_PERCEPTION").map(e => e.name);
  const l3OrchestrationExts = allExts.filter(e => e.layer === "L3_ORCHESTRATION").map(e => e.name);
  const l4ReviewExts = allExts.filter(e => e.layer === "L4_REVIEW_GUARD").map(e => e.name);

  // List of tool names actually registered and discovered in the dynamic extraction environment(Never assume any uninstalled third-party plugins)
  const realTools = new Set(taxonomy.availableToolNames || []);
  const hasTool = (name: string) => realTools.has(name) || (taxonomy.tools || []).some(t => t.name === name);

  // Dynamic awareness and automatic collection of installed extra tools(Such as user-defined MCP,Custom extension tools)
  const extraTools = (taxonomy.tools || [])
    .map(t => t.name)
    .filter(name => !["read", "write", "edit", "bash", "powershell", "grep", "find"].includes(name));

  // 🧠 core architecture:If large model derivation gives an elaborate stage heavy tooling arrangement (stageHeavyTools),preferred LLM Deep reasoning allocation!
  const llmAlloc = llmArtifactPlan?.stageHeavyTools;
  const stage1Tools = ["read", "bash", "powershell", "grep", "find"];
  const stage2Tools = ["read", "edit", "write", "bash", "powershell", "grep", "find"];
  const stage3Tools = ["read", "bash", "powershell", "grep", "find"];

  if (isAgile) {
    stage1Tools.push("edit", "write");
  }
  ["goal_complete", "goal_blocked", "goal_wait"].forEach(t => { if (hasTool(t)) stage3Tools.push(t); });

  if (llmAlloc && typeof llmAlloc === "object") {
    // 🎯 plan A:Accurate reasoning allocation for large models,Distribute heavy tools strictly on demand,Total elimination of irrelevance MCP of Token windfall profits tax
    if (Array.isArray(llmAlloc.stage1)) {
      llmAlloc.stage1.forEach(t => { if (hasTool(t) && !stage1Tools.includes(t)) stage1Tools.push(t); });
    }
    if (Array.isArray(llmAlloc.stage2)) {
      llmAlloc.stage2.forEach(t => { if (hasTool(t) && !stage2Tools.includes(t)) stage2Tools.push(t); });
    }
    if (Array.isArray(llmAlloc.stage3)) {
      llmAlloc.stage3.forEach(t => { if (hasTool(t) && !stage3Tools.includes(t)) stage3Tools.push(t); });
    }
  } else {
    // 🛡️ plan B:Heuristic universal degradation without large model allocation
    if (l2PerceptionExts.length > 0 || hasTool("web_search") || hasTool("fetch_content") || hasTool("source_check")) {
      ["web_search", "fetch_content", "source_check"].forEach(t => { if (hasTool(t)) stage1Tools.push(t); });
    }
    if (hasTool("mcp")) stage1Tools.push("mcp");
    if (hasTool("mcpScript")) stage1Tools.push("mcpScript");
    if (hasTool("workflow")) stage1Tools.push("workflow");
    extraTools.forEach(toolName => {
      const item = (taxonomy.tools || []).find(t => t.name === toolName);
      if (item && item.layer === "L2_PERCEPTION" && !stage1Tools.includes(toolName)) stage1Tools.push(toolName);
      if (!stage2Tools.includes(toolName)) stage2Tools.push(toolName);
      if (item && item.layer === "L4_REVIEW_GUARD" && !stage3Tools.includes(toolName)) stage3Tools.push(toolName);
    });
    if (hasTool("workflow")) stage2Tools.push("workflow");
    if (hasTool("subagent")) stage2Tools.push("subagent");
    if (hasTool("mcp")) stage2Tools.push("mcp");
    if (hasTool("mcpScript")) stage2Tools.push("mcpScript");
    if (hasTool("workflow")) stage3Tools.push("workflow");
    if (hasTool("mcp")) stage3Tools.push("mcp");
    if (hasTool("mcpScript")) stage3Tools.push("mcpScript");
  }
  // deliverable product:like LLM The derivation gives a clear product rule 100% adoption,Otherwise, it is guaranteed by the engineering topology
  const defaultSrcPath = (llmArtifactPlan && llmArtifactPlan.primaryArtifact)
    ? llmArtifactPlan.primaryArtifact
    : (isWebOrUI ? "index.html" : profile.srcPath);
  const stage2VerificationCommands = (!isWebOrUI && (profile.buildCommands?.length || profile.testCommands?.length))
    ? [...(profile.buildCommands || []), ...(profile.testCommands || [])]
    : undefined;

  // Adaptive detection of task severity (Adaptive Task Complexity Router)
  // Identify whether it is a daily single point change/partial repair/microtasks,Break the rigid character limit
  const taskLower = (task || "").toLowerCase();
  const explicitMicro = userDecisions.__microTask === "true" || userDecisions.__microTask === ("true" as any);
  
  // Intelligent micro-task identification:
  // 1. Contains clear single points of modification,repair,fine-tuning,log,Type complement and other intention verbs
  const hasMicroActionVerb = /(repair|fix|Revise|Change it|fine-tuning|format|Add a comment|Add comment|Add annotation|Supplement type|type fix|change color|Change the copy|Change the copy|Add a field|Add field|Add field|Output log|addlog|Add printing)/i.test(taskLower);
  // 2. No strong global multi-module architecture,System-level new construction or full-process life cycle requirements
  const hasHeavyArchitecturalScope = /(Refactor the system|Architecture design|Brand new system|End-to-end development|Developed from scratch|Design the entire|Full stack system|Built from scratch|New construction|large system|Full migration)/i.test(taskLower);
  // 3. Length is within the moderate range(80Single sentence instructions within words),Or specify a specific file name/function name
  const isTargetedOrConcise = taskLower.length <= 80 || /\.(ts|js|py|rs|go|json|css|html|md)\b/i.test(taskLower);

  const isLightweightIntent = hasMicroActionVerb && !hasHeavyArchitecturalScope && isTargetedOrConcise;

  const isMicroTask = !isPlanB && (explicitMicro || isLightweightIntent);

  let rawStages: BlueprintStage[];
  if (isMicroTask) {
    rawStages = [
      {
        stageId: "stage_1_direct_execution",
        title: "Direct Execution & Verification",
        roleProfile: "quick_specialist",
        coreObjective: `Apply the requested changes directly, verify, and deliver.${customReqNotice}`,
        boundCapabilities: {
          extensions: [],
          skills: []
        },
        expectedArtifact: defaultSrcPath,
        expectedArtifacts: [defaultSrcPath],
        targetPatterns: ["src/**", "lib/**", "tests/**", "*"],
        artifactContract: `Produce verified code changes.`,
        verificationCommands: stage2VerificationCommands,
        allowedTools: ["read", "edit", "write", "bash", "powershell", "grep", "find"],
        tokenCostNotice: "Direct execution, 0 stage overhead"
      }
    ];
  } else {
    rawStages = isAgile
      ? [
        {
          stageId: "stage_1_design",
          title: "Design Contract",
          roleProfile: "system_architect",
          coreObjective: `Define the ${fp.projectType} architecture and interface contract in ${profile.docPath}.${customReqNotice}`,
          boundCapabilities: {
            extensions: l2PerceptionExts.slice(0, 2),
            prompts: Array.from(activatedPrompts).filter(p => p.includes("research") || p.includes("clarify"))
          },
          expectedArtifact: profile.docPath,
          expectedArtifacts: [profile.docPath],
          targetPatterns: ["docs/**", "*.md"],
          artifactContract: `Module architecture and interface contract written to ${profile.docPath}.${customReqNotice ? " Constraints: " + customReqNotice : ""}`,
          allowedTools: stage1Tools,
          tokenCostNotice: "Establish clear design contract"
        },
        {
          stageId: "stage_2_implementation_preview",
          title: "Implementation & Live Walkthrough",
          roleProfile: isOrchestrationActive ? "subagent_orchestrator" : "principal_engineer",
          dependsOn: ["stage_1_design"],
          coreObjective: `Implement core functionality in ${defaultSrcPath} following the design contract and run a live walkthrough.`,
          isInteractiveCoCreation: true,
          previewUrl: livePreviewUrl,
          previewCommand: livePreviewCmd,
          boundCapabilities: {
            extensions: Array.from(activatedExts),
            skills: Array.from(activatedSkills)
          },
          expectedArtifact: defaultSrcPath,
          expectedArtifacts: [defaultSrcPath],
          targetPatterns: ["src/**", "lib/**", "*.ts", "*.js", "*.rs", "*.py", "*.go", "*.html"],
          artifactContract: `Complete and verify ${defaultSrcPath}.`,
          verificationCommands: stage2VerificationCommands,
          allowedTools: stage2Tools,
          tokenCostNotice: "Combined implementation & walkthrough"
        },
        {
          stageId: "stage_3_verification_delivery",
          title: "Verification & Delivery Receipt",
          roleProfile: "quality_auditor",
          dependsOn: ["stage_2_implementation_preview"],
          coreObjective: `Run automated verification and SHA-256 artifact checks, then write the delivery report.`,
          boundCapabilities: {
            extensions: Array.from(activatedExts).filter(e => e.includes("goal") || e.includes("tui")),
            skills: Array.from(activatedSkills)
          },
          expectedArtifact: profile.reportPath,
          expectedArtifacts: [profile.reportPath, ...(isWebOrUI || !profile.testPath ? [] : [profile.testPath])],
          targetPatterns: ["reports/**", "tests/**", "docs/**", "*.test.*", "*.spec.*"],
          artifactContract: `Verification report with SHA-256 checksums at ${profile.reportPath}.`,
          verificationCommands: !isWebOrUI && profile.testCommands && profile.testCommands.length > 0 ? profile.testCommands : undefined,
          allowedTools: stage3Tools,
          isReviewStage: true,
          reviewIsolation: {
            enabled: true,
            requireColdStart: true,
            diffOnlyContext: true
          },
          tokenCostNotice: "Automated verification & delivery receipt"
        }
      ]
    : [
        {
          stageId: "stage_1_design",
          title: "Design Contract",
          roleProfile: "system_architect",
          coreObjective: `Author the ${fp.projectType} architecture specification and design contract in ${profile.docPath}.${customReqNotice}`,
          boundCapabilities: {
            extensions: l2PerceptionExts.slice(0, 2),
            prompts: Array.from(activatedPrompts).filter(p => p.includes("research") || p.includes("clarify"))
          },
          expectedArtifact: profile.docPath,
          expectedArtifacts: [profile.docPath],
          targetPatterns: ["docs/**", "*.md"],
          artifactContract: `Complete design specification written to ${profile.docPath}.${customReqNotice ? " Constraints: " + customReqNotice : ""}`,
          allowedTools: stage1Tools,
          tokenCostNotice: "Upfront design contract"
        },
        {
          stageId: "stage_2_implementation",
          title: "Core Implementation",
          roleProfile: isOrchestrationActive ? "subagent_orchestrator" : "principal_engineer",
          dependsOn: ["stage_1_design"],
          coreObjective: `Implement core modules in ${defaultSrcPath} strictly following Stage 1's design contract.`,
          boundCapabilities: {
            extensions: Array.from(activatedExts).filter(e => e.includes("subagents") || e.includes("workflows") || e.includes("rewind")),
            skills: Array.from(activatedSkills)
          },
          expectedArtifact: defaultSrcPath,
          expectedArtifacts: [defaultSrcPath],
          targetPatterns: ["src/**", "lib/**", "*.ts", "*.js", "*.rs", "*.py", "*.go", "*.html"],
          artifactContract: `Complete ${defaultSrcPath} matching the design contract.`,
          verificationCommands: stage2VerificationCommands,
          allowedTools: stage2Tools,
          tokenCostNotice: "Focused core implementation"
        },
        {
          stageId: "stage_3_preview_cocreation",
          title: "Live Walkthrough & Preview",
          roleProfile: "experience_consultant",
          dependsOn: ["stage_2_implementation"],
          coreObjective: "Launch live preview or walkthrough, verify interactive UX, and record walkthrough observations.",
          isInteractiveCoCreation: true,
          proactiveInquiryPrompt: "Core implementation is complete. Would you like any adjustments to interaction, layout, or styling?",
          previewUrl: livePreviewUrl,
          previewCommand: livePreviewCmd,
          boundCapabilities: {
            extensions: Array.from(activatedExts).filter(e => e.includes("plannotator") || e.includes("web")),
            skills: Array.from(activatedSkills).filter(s => s.includes("plannotator"))
          },
          expectedArtifact: profile.previewPath,
          expectedArtifacts: [profile.previewPath],
          targetPatterns: ["reports/**", "docs/**", "*.md"],
          artifactContract: `Walkthrough summary written to ${profile.previewPath}.`,
          verificationCommands: profile.previewCommands && profile.previewCommands.length > 0 ? profile.previewCommands : undefined,
          allowedTools: hasTool("mcp") ? ["read", "write", "bash", "powershell", "grep", "find", "mcp"] : ["read", "write", "bash", "powershell", "grep", "find"],
          tokenCostNotice: "Interactive walkthrough & UX check"
        },
        {
          stageId: "stage_4_testing",
          title: "Automated Testing",
          roleProfile: "test_engineer",
          dependsOn: ["stage_3_preview_cocreation"],
          coreObjective: `Write automated tests (${profile.testPath}) and verify all checks pass.`,
          boundCapabilities: {
            extensions: Array.from(activatedExts).filter(e => e.includes("goal")),
            skills: Array.from(activatedSkills)
          },
          expectedArtifact: profile.testPath,
          expectedArtifacts: [profile.testPath],
          targetPatterns: ["tests/**", "*.test.*", "*.spec.*"],
          artifactContract: `Test suite passing at ${profile.testPath}.`,
          verificationCommands: profile.testCommands,
          allowedTools: stage2Tools.concat(stage3Tools.filter(t => !stage2Tools.includes(t))),
          tokenCostNotice: "Automated test gate"
        },
        {
          stageId: "stage_5_audit_delivery",
          title: "Final Delivery Receipt",
          roleProfile: "quality_auditor",
          dependsOn: ["stage_4_testing"],
          coreObjective: `Generate the final verification summary and SHA-256 artifact ledger.`,
          boundCapabilities: {
            extensions: Array.from(activatedExts).filter(e => e.includes("goal") || e.includes("tui")),
            skills: []
          },
          expectedArtifact: profile.reportPath,
          expectedArtifacts: [profile.reportPath],
          targetPatterns: ["reports/**", "docs/**"],
          artifactContract: `Final verification summary at ${profile.reportPath}.`,
          allowedTools: ["read", "write", "bash", "powershell", "grep", "find", "mcp"],
          isReviewStage: true,
          reviewIsolation: {
            enabled: true,
            requireColdStart: true,
            diffOnlyContext: true
          },
          tokenCostNotice: "Final settlement & delivery receipt"
        }
      ];
  }

  // implement Kahn DAG Topological sorting and split-wave calculation
  const dagResult = planDAGWaves(rawStages);

  // Deep ecological method level and SOP Regular physical infusion (Deep MCP & Deep Skills)
  const availableMcpServers = (taxonomy?.mcps || []).map(m => m.name.replace("mcp__", ""));
  const discoveredSkills = (taxonomy?.skills || []).map(s => ({ name: s.name, filePath: s.filePath }));
  const enrichedStages = dagResult.sortedStages.map(s => {
    bindDeepEcosystemToStage(s, availableMcpServers, discoveredSkills);
    return s;
  });

  return {
    blueprintId,
    task,
    createdAt: Date.now(),
    projectFingerprint: fp,
    userChoices: userDecisions,
    customRequirements: customReqs,
    activatedCapabilities: {
      extensions: Array.from(activatedExts),
      skills: Array.from(activatedSkills),
      prompts: Array.from(activatedPrompts)
    },
    tokenEfficiencySummary: reasons.join("\n"),
    stages: enrichedStages,
    dagWaves: dagResult.waves,
    dynamicGoals: diagnosis.dynamicGoals || [
      `accomplish"${task}"Core functions and key business links`,
      `Ensure the code structure is clean and provide actual machine inspection and acceptance verification`
    ]
  };
}

/**
 * Action command induced synthesizer:Accurately inject high-end tools based on stage attributes(workflow/goal/subagent)Use appeal,Prevent degradation to inefficient naked writing
 */
export function generateStageActionPrompt(
  stage: BlueprintStage,
  stageIndex: number,
  totalStages: number,
  isReview: boolean = false
): string {
  const allowed = stage.allowedTools || [];
  const hasWorkflow = allowed.includes("workflow");
  const hasGoal = allowed.includes("goal") || allowed.includes("goal_complete");
  const hasSubagent = allowed.includes("subagent");
  const hasMcp = allowed.includes("mcp");

  // If the stage is bound to a specific Skills,generate compact SOP Directive suggestions
  const boundSkills = stage.boundCapabilities?.skills || [];
  const skillAdvice = stage.skillContract
    ? ` (Enforced Skill: '${stage.skillContract.skillName}' [${stage.skillContract.rules[0] || "followSOP"}])`
    : boundSkills.length > 0 ? ` (Tip: Leverage skill '${boundSkills[0]}')` : "";

  // If the stage is bound to a specific MCP method,Directly create precise calling templates without illusions
  const mcpTemplateAdvice = (stage.mcpToolBindings && stage.mcpToolBindings.length > 0)
    ? `\nRecommended MCP Call: ${stage.mcpToolBindings[0].template}`
    : "";

  if (isReview) {
    if (hasGoal) {
      return `Execute test suites and walkthrough verification,Delivery confirmed after all passes.${skillAdvice}${mcpTemplateAdvice}`;
    }
    if (hasWorkflow) {
      return `Passable 'workflow({ name: "code-review" })' Walkthrough or run test access control directly.${skillAdvice}${mcpTemplateAdvice}`;
    }
    return `Perform test validation and objective walkthrough of key changes.${skillAdvice}${mcpTemplateAdvice}`;
  }

  // Architecture/design/Research stage
  if (stage.stageId.includes("design") || stage.title.includes("design") || stage.title.includes("Research")) {
    if (hasWorkflow) {
      return `CRITICAL ACTION: You MUST invoke the 'write' tool to output the architectural specification into '${stage.expectedArtifact}' now. (For deep exploration, you may leverage 'workflow({ name: "deep-research" })'). Do NOT merely discuss or think.${skillAdvice}${mcpTemplateAdvice}`;
    }
    return `CRITICAL ACTION: You MUST invoke the 'write' tool to create the design specification file '${stage.expectedArtifact}' immediately. Do NOT merely discuss or think without writing.${skillAdvice}${mcpTemplateAdvice}`;
  }

  // coding/implementation stage
  if (stage.stageId.includes("implementation") || stage.title.includes("coding") || stage.title.includes("make")) {
    const qualityWarning = "[Delivery quality hard indicators]Strictly guard against shoddy manufacturing:Design and visual disaster areas must be rigorously created!UI/Patterns should never use monotonous color blocks/Perfunctory block,A professional color palette is a must,fine vector SVG pattern/icon,Consistent grid spacing and transition animation;Logically rigorous and modular,Never export toy-grade semi-finished products.";
    if (hasWorkflow || hasSubagent) {
      return `Implement core functional logic,Can be called on demand workflow/subagent Perform parallel distribution or directly write and implement.${qualityWarning}${skillAdvice}${mcpTemplateAdvice}`;
    }
    return `Write implementation code and deliver it to the market (${stage.expectedArtifact}).${qualityWarning}${skillAdvice}${mcpTemplateAdvice}`;
  }

  // Walkthrough/Tuning phase
  if (stage.stageId.includes("preview") || stage.title.includes("Walkthrough")) {
    return `Start local preview/Walkthrough,Effectively verify the actual interaction effect,Visual design and pattern texture(Focus on checking whether the design is rough,Is the pattern simple?,Is the spacing animation natural?),Check for omissions and fill in the gaps,reject formalism.${skillAdvice}${mcpTemplateAdvice}`;
  }

  // Single test/acceptance/Access control stage
  if (hasGoal || stage.stageId.includes("gate") || stage.title.includes("acceptance") || stage.title.includes("access control")) {
    if (hasGoal) {
      return `Run the test to verify and pass goal_complete Access control confirmed delivery.${skillAdvice}${mcpTemplateAdvice}`;
    }
    return `Run the test suite to verify functional completeness.${skillAdvice}${mcpTemplateAdvice}`;
  }

  return `Write and implement deliverables (${stage.expectedArtifact || "target product"}).${skillAdvice}${mcpTemplateAdvice}`;
}
