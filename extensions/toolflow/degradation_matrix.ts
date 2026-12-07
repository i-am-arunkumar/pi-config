import type { EcosystemTaxonomy } from "./types.js";

export type DegradationTier = "TIER_1_NATIVE" | "TIER_2_GENERIC" | "TIER_3_FALLBACK";

export interface ToolCapabilityResolution {
  capability: string;
  selectedTool: string;
  fallbackTool: string;
  tier: DegradationTier;
  instruction: string;
}

export class GracefulDegradationMatrix {
  private availableTools: Set<string>;

  constructor(taxonomyOrTools?: EcosystemTaxonomy | string[]) {
    this.availableTools = new Set();
    if (Array.isArray(taxonomyOrTools)) {
      taxonomyOrTools.forEach(t => this.availableTools.add(t));
    } else if (taxonomyOrTools && taxonomyOrTools.extensions) {
      taxonomyOrTools.extensions.forEach(e => this.availableTools.add(e.id));
      taxonomyOrTools.extensions.forEach(e => this.availableTools.add(e.name));
    }
  }

  public resolveCapability(
    capability: "git_checkpoint" | "code_edit" | "test_runner" | "file_search" | "browser_preview",
    projectType?: "node" | "rust" | "python" | "go" | "unknown"
  ): ToolCapabilityResolution {
    const defaultShell = process.platform === "win32" ? "powershell" : "bash";

    switch (capability) {
      case "git_checkpoint":
        if (this.availableTools.has("pi-rewind") || this.availableTools.has("git_checkpoint")) {
          return {
            capability,
            selectedTool: "pi-rewind",
            fallbackTool: defaultShell,
            tier: "TIER_1_NATIVE",
            instruction: "Call the dedicated snapshot plug-in to create snapshots in seconds"
          };
        }
        return {
          capability,
          selectedTool: defaultShell,
          fallbackTool: defaultShell,
          tier: "TIER_2_GENERIC",
          instruction: "Use native Git plumbing Order refs/pi-checkpoints/* Create shadow reference"
        };

      case "code_edit":
        if (this.availableTools.has("edit")) {
          return {
            capability,
            selectedTool: "edit",
            fallbackTool: "write",
            tier: "TIER_1_NATIVE",
            instruction: "Use the precision delta replacement tool edit Perform non-destructive patch modifications"
          };
        }
        return {
          capability,
          selectedTool: "write",
          fallbackTool: "write",
          tier: "TIER_2_GENERIC",
          instruction: "use write The tool directly rewrites files to disk"
        };

      case "file_search":
        if (this.availableTools.has("rg") || this.availableTools.has("grep")) {
          return {
            capability,
            selectedTool: "grep",
            fallbackTool: "find",
            tier: "TIER_1_NATIVE",
            instruction: "Locate key symbols using regular text search"
          };
        }
        return {
          capability,
          selectedTool: "find",
          fallbackTool: "read",
          tier: "TIER_2_GENERIC",
          instruction: "Filter target files using file tree traversal"
        };

      case "browser_preview":
        if (this.availableTools.has("pi-browser") || this.availableTools.has("browser_action")) {
          return {
            capability,
            selectedTool: "pi-browser",
            fallbackTool: defaultShell,
            tier: "TIER_1_NATIVE",
            instruction: "Launch the real machine browser to perform interactive acceptance and screenshots"
          };
        }
        return {
          capability,
          selectedTool: defaultShell,
          fallbackTool: "read",
          tier: "TIER_3_FALLBACK",
          instruction: "Output local static links or start a temporary development server for manual preview"
        };

      case "test_runner":
      default:
        let runnerInstruction = "Call native commands of the language to perform unit testing and access control exit code verification";
        if (projectType === "rust") {
          runnerInstruction = "implement cargo test run Rust Native test suites and type checking";
        } else if (projectType === "python") {
          runnerInstruction = "implement pytest / python -m unittest run Python test suite";
        } else if (projectType === "go") {
          runnerInstruction = "implement go test ./... run Go Unit testing and coverage checking";
        } else if (projectType === "node") {
          runnerInstruction = "implement npm test / pnpm test / vitest run Node.js test";
        }

        return {
          capability,
          selectedTool: defaultShell,
          fallbackTool: defaultShell,
          tier: "TIER_2_GENERIC",
          instruction: runnerInstruction
        };
    }
  }

  /**
   * P0: Dynamic tool pruning (Stage Granular Tool Collection Analysis)
   * Prevent deadlocks during the design phase:allow write Write design documents docs/design.md
   */
  public resolvePrunedToolsForStage(
    stageKindOrId?: string,
    stageAllowedTools: string[] = []
  ): { allowedTools: string[]; blockedTools: string[] } {
    let baseAllowed: string[] = [];
    let baseBlocked: string[] = [];

    const raw = (stageKindOrId || "").toLowerCase();
    let normalizedKind = "code";
    if (raw.includes("design") || raw.includes("architect") || raw.includes("spec") || raw.includes("rfc")) {
      normalizedKind = "design";
    } else if (raw.includes("preview") || raw.includes("audit") || raw.includes("receipt") || raw.includes("review")) {
      normalizedKind = "preview";
    } else if (raw.includes("test") || raw.includes("verif") || raw.includes("qa") || raw.includes("gate")) {
      normalizedKind = "test";
    }

    switch (normalizedKind) {
      case "design":
        baseAllowed = ["read", "grep", "find", "ls", "write", "web_search", "fetch_content"];
        baseBlocked = ["edit", "bash", "powershell"];
        break;
      case "preview":
        baseAllowed = ["read", "grep", "find", "ls", "plannotator", "fetch_content", "mcp"];
        baseBlocked = ["edit", "write"];
        break;
      case "test":
        baseAllowed = ["read", "grep", "find", "ls", "bash", "powershell", "write", "goal_complete", "goal_blocked", "goal_wait", "mcp"];
        baseBlocked = ["edit"];
        break;
      case "code":
      default:
        baseAllowed = ["read", "grep", "find", "ls", "write", "edit", "bash", "powershell", "workflow", "subagent", "mcp"];
        baseBlocked = [];
        break;
    }

    // like stage Explicit declaration of allowed higher-order tools or restricted tools,Intersect with the baseline by explicitly declaring/The union shall prevail
    let mergedAllowed = Array.from(new Set([...baseAllowed, ...stageAllowedTools]));
    if (stageAllowedTools && stageAllowedTools.length > 0) {
      // Advanced tools to ensure explicit declarations(like workflow / goal_complete wait)Must be activated
      mergedAllowed = Array.from(new Set([...stageAllowedTools, ...baseAllowed.filter(b => ["read", "grep", "find", "ls"].includes(b))]));
    }
    return {
      allowedTools: mergedAllowed,
      blockedTools: baseBlocked.filter(b => !mergedAllowed.includes(b))
    };
  }
}
