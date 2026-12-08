/**
 * ToolFlow Deep Ecosystem Engine (v1.8.0)
 * Deep ecological assembly system:
 * 1. Deep Skills Distiller: Physical reading and structured extraction SKILL.md rule,SOP with access control checkpoints
 * 2. Deep MCP Registry: Method-level detection and precise parameter calling template synthesis (No illusions direct)
 * 3. Deep Contract Binder: Combine method-level call templates with high-pressure Skill Contract injection blueprint stages
 */

import * as fs from "fs";
import * as path from "path";
import { exec } from "child_process";
import { promisify } from "util";
import { DistilledSkillContract, McpToolBinding, BlueprintStage, EcosystemBundlePlan, RecommendedPackageItem } from "./types.js";

const execAsync = promisify(exec);

// ============================================================================
// 1. Deep Skills Distiller (Skill In-depth analysis and SOP regular distiller)
// ============================================================================

export class SkillDistiller {
  /**
   * from the given SKILL.md A compact rule contract distilled from the physical content of the file
   */
  public static distillFromContent(skillName: string, content: string, filePath?: string): DistilledSkillContract {
    const lines = content.split(/\r?\n/);
    const directives: string[] = [];
    const sopSteps: string[] = [];
    const rules: string[] = [];
    const checkpoints: string[] = [];

    let currentSection: "unknown" | "sop" | "rules" | "checklist" | "directives" = "unknown";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      // title detection
      const lower = line.toLowerCase();
      if (line.startsWith("#")) {
        if (lower.includes("step") || lower.includes("workflow") || lower.includes("sop") || lower.includes("process") || lower.includes("step")) {
          currentSection = "sop";
        } else if (lower.includes("rule") || lower.includes("guideline") || lower.includes("constraint") || lower.includes("specification") || lower.includes("in principle")) {
          currentSection = "rules";
        } else if (lower.includes("check") || lower.includes("audit") || lower.includes("verify") || lower.includes("Checklist") || lower.includes("acceptance")) {
          currentSection = "checklist";
        } else if (lower.includes("command") || lower.includes("usage") || lower.includes("directive") || lower.includes("instruction")) {
          currentSection = "directives";
        } else {
          currentSection = "unknown";
        }
        continue;
      }

      // Extract core instructions (like /plan, /review, Or a command with backticks)
      if (currentSection === "directives" || line.startsWith("`/") || line.includes("`plannotator") || line.includes("`workflow")) {
        if ((line.startsWith("-") || line.startsWith("*") || line.startsWith("•") || line.match(/^\d+\./)) && line.length < 180) {
          directives.push(line.replace(/^[-*•\d.]\s*/, ""));
        }
      }

      // extract SOP step
      if (currentSection === "sop" || line.match(/^\d+\.\s/)) {
        if (line.length < 200 && (line.match(/^\d+\./) || line.startsWith("-") || line.startsWith("*"))) {
          sopSteps.push(line.replace(/^[-*•\d.]\s*/, ""));
        }
      }

      // Extract hard constraint rules (Contains Never, Always, strictly prohibited, must, no way)
      if (currentSection === "rules" || lower.includes("never") || lower.includes("always") || line.includes("strictly prohibited") || line.includes("must") || line.includes("prohibit")) {
        if ((line.startsWith("-") || line.startsWith("*") || line.startsWith("•")) && line.length < 200) {
          rules.push(line.replace(/^[-*•]\s*/, ""));
        }
      }

      // Extract acceptance checklist (Checkpoints)
      if (currentSection === "checklist" || line.includes("[ ]") || line.includes("[x]")) {
        if (line.length < 180) {
          checkpoints.push(line.replace(/^[-*•]\s*(\[[ x]\]\s*)?/, ""));
        }
      }
    }

    // Full protection:If not according to rules Markdown typesetting,Sniff high-value instructions globally
    if (directives.length === 0) {
      const slashMatches = content.match(/\/[a-zA-Z0-9_-]+/g);
      if (slashMatches) {
        directives.push(...Array.from(new Set(slashMatches)).slice(0, 3));
      }
    }
    if (rules.length === 0) {
      rules.push(`strictly adhere to"${skillName}"Skill operating standards,Ensure professional and traceable workflows.`);
    }
    if (checkpoints.length === 0) {
      checkpoints.push(`verify"${skillName}"Specified product output integrity.`);
    }

    return {
      skillName,
      filePath,
      directives: directives.slice(0, 4),
      sopSteps: sopSteps.slice(0, 5),
      rules: rules.slice(0, 5),
      checkpoints: checkpoints.slice(0, 5)
    };
  }

  /**
   * Physical read local SKILL.md and distilled
   */
  public static distillFromFile(filePath: string, skillName: string): DistilledSkillContract {
    try {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, "utf-8");
        return this.distillFromContent(skillName, content, filePath);
      }
    } catch (_) {}

    return {
      skillName,
      filePath,
      directives: [`/skill:${skillName}`],
      sopSteps: [`Activate and follow ${skillName} process`],
      rules: [`Force application when executing this phase ${skillName} specifications`],
      checkpoints: [`examine ${skillName} Whether the regulations are met`]
    };
  }

  /**
   * Format the distillation contract to be directly physically injectable System Prompt high voltage contract block
   */
  public static formatAsSystemContract(contract: DistilledSkillContract): string {
    const lines: string[] = [];
    lines.push(`\n<skill_contract skill="${contract.skillName}">`);
    lines.push(`  [SOP Core Specifications and Operational Constraints]`);
    for (const rule of contract.rules) {
      lines.push(`  • ${rule}`);
    }
    if (contract.sopSteps.length > 0) {
      lines.push(`  [implement SOP step]`);
      contract.sopSteps.forEach((s, idx) => lines.push(`  ${idx + 1}. ${s}`));
    }
    if (contract.checkpoints.length > 0) {
      lines.push(`  [Completion check access control (Checkpoints)]`);
      for (const cp of contract.checkpoints) {
        lines.push(`  [ ] ${cp}`);
      }
    }
    lines.push(`</skill_contract>\n`);
    return lines.join("\n");
  }
}

// ============================================================================
// 2. Deep MCP Registry (MCP Method-level dictionaries and calling template synthesizers)
// ============================================================================

export interface KnownMcpMethodProfile {
  server: string;
  tool: string;
  category: "browser" | "database" | "git" | "filesystem" | "api" | "general";
  description: string;
  sampleTemplate: string;
}

// Built-in common high frequency MCP Server Deep methods knowledge base (No illusions right out of the box)
export const KNOWN_MCP_METHODS: KnownMcpMethodProfile[] = [
  // Playwright / Puppeteer browser automation
  {
    server: "playwright",
    tool: "playwright_navigate",
    category: "browser",
    description: "Navigate to the specified page for testing or rendering",
    sampleTemplate: `mcp({ server: "playwright", tool: "playwright_navigate", args: { url: "http://localhost:3000" } })`
  },
  {
    server: "playwright",
    tool: "playwright_screenshot",
    category: "browser",
    description: "Intercept web page rendering screen for visual inspection",
    sampleTemplate: `mcp({ server: "playwright", tool: "playwright_screenshot", args: { path: "preview.png" } })`
  },
  {
    server: "puppeteer",
    tool: "puppeteer_navigate",
    category: "browser",
    description: "control Headless Open the local browser/remote page",
    sampleTemplate: `mcp({ server: "puppeteer", tool: "puppeteer_navigate", args: { url: "http://localhost:8080" } })`
  },
  {
    server: "puppeteer",
    tool: "puppeteer_screenshot",
    category: "browser",
    description: "Take a snapshot of the current front-end page",
    sampleTemplate: `mcp({ server: "puppeteer", tool: "puppeteer_screenshot", args: { name: "page_check" } })`
  },
  // Database related (Postgres / MySQL / SQLite)
  {
    server: "postgres",
    tool: "query",
    category: "database",
    description: "implement SQL Query to verify the data table structure and real data",
    sampleTemplate: `mcp({ server: "postgres", tool: "query", args: { sql: "SELECT * FROM users LIMIT 5;" } })`
  },
  {
    server: "sqlite",
    tool: "read_query",
    category: "database",
    description: "Query SQLite database table or Schema",
    sampleTemplate: `mcp({ server: "sqlite", tool: "read_query", args: { query: "SELECT name FROM sqlite_master WHERE type='table';" } })`
  },
  // GitHub / cooperation
  {
    server: "github",
    tool: "create_pull_request",
    category: "git",
    description: "Automatically created based on current deliverables PR",
    sampleTemplate: `mcp({ server: "github", tool: "create_pull_request", args: { title: "feat: deliver task", branch: "feat/task" } })`
  },
  {
    server: "github",
    tool: "get_file_contents",
    category: "git",
    description: "Retrieve the key reference code of the remote warehouse",
    sampleTemplate: `mcp({ server: "github", tool: "get_file_contents", args: { path: "README.md" } })`
  },
  // Universal Fetch / API
  {
    server: "fetch",
    tool: "fetch",
    category: "api",
    description: "Fetch external API specification or documentation",
    sampleTemplate: `mcp({ server: "fetch", tool: "fetch", args: { url: "https://api.example.com/v1/health" } })`
  }
];

export class McpMethodRegistry {
  /**
   * According to the detected MCP Server list,Method-level precise binding applicable to the intelligent generation phase
   */
  public static resolveBindingsForStage(
    serverNames: string[],
    stageObjective: string,
    isReviewStage: boolean = false
  ): McpToolBinding[] {
    const bindings: McpToolBinding[] = [];
    const lowerObj = stageObjective.toLowerCase();

    for (const sName of serverNames) {
      const lowerServer = sName.toLowerCase();
      // Match known methods
      const matched = KNOWN_MCP_METHODS.filter(m => m.server.toLowerCase() === lowerServer);

      if (matched.length > 0) {
        for (const item of matched) {
          // If it is a test/Walk-through phase,Prioritize binding screenshots and testing
          if (isReviewStage && (item.category === "browser" || item.tool.includes("screenshot") || item.tool.includes("query"))) {
            bindings.push({
              server: item.server,
              tool: item.tool,
              reason: item.description,
              template: item.sampleTemplate
            });
          } else if (!isReviewStage && item.category !== "browser") {
            // Normal stage binding non-browser inspection tools
            bindings.push({
              server: item.server,
              tool: item.tool,
              reason: item.description,
              template: item.sampleTemplate
            });
          } else if (lowerObj.includes("page") || lowerObj.includes("web") || lowerObj.includes("ui") || lowerObj.includes("page")) {
            // clearly indicate UI stage,Directly mount browser operations
            bindings.push({
              server: item.server,
              tool: item.tool,
              reason: item.description,
              template: item.sampleTemplate
            });
          }
        }
      } else {
        // Unknown but configured general MCP Server:Generate standardized standard dynamic call templates
        bindings.push({
          server: sName,
          tool: `${sName}_action`,
          reason: `Call customer configured"${sName}"Dedicated service`,
          template: `mcp({ server: "${sName}", tool: "<tool_name>", args: { ... } })`
        });
      }
    }

    return bindings.slice(0, 3); // Accurately bind the most relevant ones at each stage 1-3 method,Avoid overloading
  }
}

// ============================================================================
// 3. Deep Contract Binder (Ecological deep infusion and stage equipment)
// ============================================================================

export function bindDeepEcosystemToStage(
  stage: BlueprintStage,
  availableMcpServers: string[],
  discoveredSkills: Array<{ name: string; filePath?: string }>
): void {
  // 1. binding MCP Method level template
  if (availableMcpServers && availableMcpServers.length > 0) {
    const mcpBindings = McpMethodRegistry.resolveBindingsForStage(
      availableMcpServers,
      stage.coreObjective,
      stage.isReviewStage
    );
    if (mcpBindings.length > 0) {
      stage.mcpToolBindings = mcpBindings;
    }
  }

  // 2. Distill and bind the matched Skill
  if (stage.boundCapabilities?.skills && stage.boundCapabilities.skills.length > 0) {
    const targetSkillName = stage.boundCapabilities.skills[0];
    const skillItem = discoveredSkills.find(s => s.name.toLowerCase() === targetSkillName.toLowerCase());

    if (skillItem && skillItem.filePath) {
      stage.skillContract = SkillDistiller.distillFromFile(skillItem.filePath, skillItem.name);
    } else {
      stage.skillContract = {
        skillName: targetSkillName,
        directives: [`/skill:${targetSkillName}`],
        sopSteps: [`follow ${targetSkillName} Standard specification execution business design and code construction`],
        rules: [`Deviation is prohibited ${targetSkillName} guidance requirements`],
        checkpoints: [`Check ${targetSkillName} Outcome indicators`]
      };
    }
  }
}

// ============================================================================
// 4. Ecosystem Catalog Radar & Installer (Whole-network ecological index radar and one-click assembly pipeline)
// ============================================================================

/**
 * Official common infrastructure tools manual (Only official and authoritative underlying arrangements and basic review frameworks are included.)
 */
export const CURATED_ECOSYSTEM_CATALOG: Array<{
  name: string;
  source: string;
  keywords: string[];
  description: string;
  leverageReason: string;
  official?: boolean;
}> = [
  {
    name: "@earendil-works/pi-subagents",
    source: "npm:pi-subagents",
    keywords: ["subagent", "agent", "worker", "parallel", "council", "multi-agent", "subagent", "parallel", "review meeting"],
    description: "Official Pi multi-agent isolated concurrent orchestration engine",
    leverageReason: "Isolated subagent sandboxes and parallel execution without main context bloat",
    official: true
  },
  {
    name: "@quintinshaw/pi-dynamic-workflows",
    source: "npm:@quintinshaw/pi-dynamic-workflows",
    keywords: ["workflow", "pipeline", "dag", "flow", "Workflow", "assembly line"],
    description: "Dynamic DAG workflow orchestration engine",
    leverageReason: "Provides stateful pipeline orchestration",
    official: true
  },
  {
    name: "@plannotator/pi-extension",
    source: "npm:@plannotator/pi-extension",
    keywords: ["review", "annotation", "diff", "audit", "Walkthrough", "annotation", "review", "code review"],
    description: "Interactive visual code & plan review extension",
    leverageReason: "Interactive diff annotations and cold-start plan inspection",
    official: true
  },
  {
    name: "@modelcontextprotocol/server-playwright",
    source: "npm:@modelcontextprotocol/server-playwright",
    keywords: ["browser", "web", "crawl", "scrape", "ui test", "e2e", "Page walkthrough", "Browser", "Web automation", "screenshot"],
    description: "Headless browser control & automated E2E testing MCP server",
    leverageReason: "Direct browser automation and screenshots without custom Puppeteer boilerplate",
    official: true
  },
  {
    name: "@modelcontextprotocol/server-postgres",
    source: "npm:@modelcontextprotocol/server-postgres",
    keywords: ["postgres", "pgsql", "database", "sql", "database", "table structure"],
    description: "PostgreSQL schema inspection & query MCP server",
    leverageReason: "Direct schema introspection and SQL queries"
  },
  {
    name: "@modelcontextprotocol/server-github",
    source: "npm:@modelcontextprotocol/server-github",
    keywords: ["github", "pr", "issue", "repo", "commit", "code base"],
    description: "Official GitHub repository, PR & issue MCP gateway",
    leverageReason: "Automated PR review and issue workflow integration"
  }
];

export class EcosystemRadar {
  /**
   * Derivation of an ecological tool package recognized by the entire network as excellent for the task (Batch Recommendation)
   * follow the advice 1:Never ask one by one,Rather, it is packaged into a package!
   */
  public static async searchEcosystemCatalog(
    task: string,
    installedNames: string[] = []
  ): Promise<EcosystemBundlePlan[]> {
    const lowerTask = task.toLowerCase();
    const recommendedPackages: RecommendedPackageItem[] = [];

    const installedSet = new Set(installedNames.map(n => n.toLowerCase().replace(/^@[\w-]+\//, "")));

    // 1. Prioritize scanning of selected albums
    for (const item of CURATED_ECOSYSTEM_CATALOG) {
      // If it is already installed locally, skip it.
      const cleanName = item.name.toLowerCase().replace(/^@[\w-]+\//, "");
      if (installedSet.has(cleanName) || installedSet.has(item.name.toLowerCase())) {
        continue;
      }

      // keyword matching
      const hit = item.keywords.some(kw => lowerTask.includes(kw.toLowerCase()));
      if (hit) {
        recommendedPackages.push({
          name: item.name,
          source: item.source,
          description: item.description,
          leverageReason: item.leverageReason,
          official: item.official
        });
      }
    }

    // 2. Assembly package plan (If you have any recommendations,Return to package A with pure solution B)
    if (recommendedPackages.length > 0) {
      const bundleA: EcosystemBundlePlan = {
        id: "bundle_recommended",
        title: `[Auto-Assemble] Enable ${recommendedPackages.length} curated ecosystem package(s)`,
        description: recommendedPackages.map(p => `• @${p.name}: ${p.leverageReason}`).join("\n"),
        packages: recommendedPackages,
        isRecommended: true
      };

      const bundleB: EcosystemBundlePlan = {
        id: "bundle_vanilla",
        title: "[Standalone] Use local workspace & standard library only",
        description: "Zero external plugin installation; implement directly with existing tools",
        packages: [],
        isRecommended: false
      };

      return [bundleA, bundleB];
    }

    return [];
  }

  /**
   * Parse executable files on the current host system `pi` command prefix(right Windows Batch processing/environment PATH Perform cross-platform reinforcement)
   */
  public static resolvePiCliCommand(): string {
    if (process.platform !== "win32") {
      return "pi";
    }

    // Windows Platform reinforcement analysis strategy:
    // 1. Prioritize trying to directly `pi` (If the overall situation PATH Association is normal)
    // 2. Alternative attempts `pi.cmd` (avoid certain cmd.exe/child process missing PATHEXT parse)
    // 3. Alternative attempts `npx pi` (npm Environmental protection)
    // 4. Alternative attempts `npx.cmd pi`
    const candidates = ["pi", "pi.cmd", "npx pi", "npx.cmd pi"];
    for (const candidate of candidates) {
      try {
        const testCmd = `${candidate} --version`;
        const { execSync } = require("child_process");
        execSync(testCmd, { stdio: "ignore", timeout: 4000 });
        return candidate;
      } catch {
        // Continue to explore the next candidate
      }
    }

    // default fallback
    return "npx pi";
  }

  /**
   * Safely install ecological packages locally in the project (`pi install -l <source>`)
   */
  public static async installPackagesLocally(
    packages: RecommendedPackageItem[],
    cwd: string = process.cwd()
  ): Promise<{ success: boolean; installed: string[]; failed: string[]; log: string }> {
    const installed: string[] = [];
    const failed: string[] = [];
    const logs: string[] = [];
    const cliPrefix = EcosystemRadar.resolvePiCliCommand();

    for (const pkg of packages) {
      try {
        logs.push(`[ToolFlow] Installing for local project: ${pkg.source} ...`);
        // Security parameter verification:Avoid exception character injection,and add --approve sign circumvention none TTY Interaction deadlock hangs
        const safeSource = pkg.source.replace(/["'`$\\]/g, "");
        const cmd = `${cliPrefix} install -l ${safeSource} --approve`;
        const { stdout, stderr } = await execAsync(cmd, { cwd, timeout: 60000 });
        installed.push(pkg.name);
        logs.push(`[ToolFlow] ${pkg.name} Installation successful:\n${stdout}`);
      } catch (err: any) {
        failed.push(pkg.name);
        logs.push(`[ToolFlow] ${pkg.name} Installation failed: ${err.message}`);
      }
    }

    return {
      success: failed.length === 0,
      installed,
      failed,
      log: logs.join("\n")
    };
  }
}

