import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { extractValidJsonObject } from "./json_extractor.js";

export interface PromptItemInfo {
  command: string;
  name: string;
  description: string;
  scope: "global" | "project" | "package";
  category: "user" | "system"; // Group:User defined(global/project) vs System built-in(package)
  filePath: string;
  updatedAt: number; // File modification timestamp,Used to add the latest/Modified ones are ranked at the top
  lastUsedAt?: number; // Last used timestamp(MRU)
}

export class PromptsManager {
  public static scanAllPrompts(cwd: string = process.cwd()): PromptItemInfo[] {
    const results: PromptItemInfo[] = [];
    const seen = new Set<string>();

    const checkDir = (dir: string, scope: "global" | "project" | "package") => {
      if (!fs.existsSync(dir)) return;
      try {
        const files = fs.readdirSync(dir);
        for (const file of files) {
          if (file.endsWith(".md")) {
            const name = file.replace(/.md$/, "");
            const command = "/" + name;
            if (seen.has(command)) continue;
            seen.add(command);

            const filePath = path.join(dir, file);
            let description = "";
            try {
              const content = fs.readFileSync(filePath, "utf8");
              const parts = content.split("description:");
              if (parts.length > 1) {
                description = parts[1].split("\n")[0].trim();
              }
            } catch (_) {}

            let updatedAt = 0;
            try {
              updatedAt = fs.statSync(filePath).mtimeMs;
            } catch (_) {}

            const category: "user" | "system" = scope === "package" ? "system" : "user";

            results.push({
              command,
              name,
              description: description || "Custom prompt word template [" + command + "]",
              scope,
              category,
              filePath,
              updatedAt
            });
          }
        }
      } catch (_) {}
    };

    const projectDir = path.join(cwd, ".pi", "prompts");
    checkDir(projectDir, "project");

    const piAgentBase = process.env.PI_AGENT_DIR || path.join(os.homedir(), ".pi", "agent");
    const globalDir = path.join(piAgentBase, "prompts");
    checkDir(globalDir, "global");

    const pkgDir = path.join(piAgentBase, "npm", "node_modules");
    if (fs.existsSync(pkgDir)) {
      try {
        const scanPkgs = (base: string, depth = 0) => {
          if (depth > 2) return;
          const items = fs.readdirSync(base);
          for (const item of items) {
            const full = path.join(base, item);
            if (item === "prompts") {
              checkDir(full, "package");
            } else if (fs.statSync(full).isDirectory() && !item.startsWith(".")) {
              scanPkgs(full, depth + 1);
            }
          }
        };
        scanPkgs(pkgDir);
      } catch (_) {}
    }

    // Read the most recently used timestamp(MRU)
    const mruMap = this.loadMruMap();
    for (const item of results) {
      if (mruMap[item.command]) {
        item.lastUsedAt = mruMap[item.command];
      }
    }

    // Sort by last modification time by default
    results.sort((a, b) => b.updatedAt - a.updatedAt);
    return results;
  }

  private static getMruFilePath(): string {
    const piAgentBase = process.env.PI_AGENT_DIR || path.join(os.homedir(), ".pi", "agent");
    return path.join(piAgentBase, "toolflow_prompts_mru.json");
  }

  private static loadMruMap(): Record<string, number> {
    const file = this.getMruFilePath();
    if (!fs.existsSync(file)) return {};
    try {
      return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (_) {
      return {};
    }
  }

  /**
   * Record prompt word is called/selected,renew MRU Timestamp
   */
  public static recordPromptUsage(command: string): void {
    const mruMap = this.loadMruMap();
    mruMap[command] = Date.now();
    try {
      const file = this.getMruFilePath();
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(mruMap, null, 2), "utf8");
    } catch (_) {}
  }

  /**
   * Get a list of recently used prompt words(Top N),If there is no usage record, it will fall back to sorting by latest addition time.
   */
  public static getRecentPrompts(prompts: PromptItemInfo[], limit: number = 5): PromptItemInfo[] {
    const mruMap = this.loadMruMap();
    const withUsage = prompts.filter(p => mruMap[p.command] !== undefined);
    if (withUsage.length > 0) {
      withUsage.sort((a, b) => (mruMap[b.command] || 0) - (mruMap[a.command] || 0));
      return withUsage.slice(0, limit);
    }
    // Go back to display the previous items sorted by update time N indivual
    return [...prompts].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, limit);
  }

  /**
   * Before extracting the text of the specified prompt word file N row for instant preview(Automatic peeling frontmatter head)
   */
  public static getPromptPreviewLines(item: PromptItemInfo, maxLines: number = 3): string[] {
    const body = this.getPromptContent(item);
    if (!body) return [];
    return body
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l.length > 0)
      .slice(0, maxLines);
  }

  public static createPrompt(name: string, description: string, content: string, scope: "global" | "project" = "global", cwd: string = process.cwd()): PromptItemInfo {
    const cleanName = name.replace(/^\/+/, "").trim();
    const piAgentBase = process.env.PI_AGENT_DIR || path.join(os.homedir(), ".pi", "agent");
    const targetDir = scope === "project"
      ? path.join(cwd, ".pi", "prompts")
      : path.join(piAgentBase, "prompts");

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const filePath = path.join(targetDir, cleanName + ".md");
    const fileBody = [
      "---",
      "description: " + description.trim(),
      "---",
      "",
      content.trim(),
      ""
    ].join("\n");

    fs.writeFileSync(filePath, fileBody, "utf8");

    return {
      command: "/" + cleanName,
      name: cleanName,
      description: description.trim(),
      scope,
      category: "user",
      filePath,
      updatedAt: Date.now()
    };
  }

  public static getPromptContent(item: PromptItemInfo): string {
    if (!item.filePath || !fs.existsSync(item.filePath)) {
      return "";
    }
    try {
      const raw = fs.readFileSync(item.filePath, "utf8");
      if (raw.startsWith("---")) {
        const parts = raw.split("---");
        if (parts.length >= 3) {
          return parts.slice(2).join("---").trim();
        }
      }
      return raw.trim();
    } catch (_) {
      return "";
    }
  }

  public static deletePrompt(item: PromptItemInfo): boolean {
    if (!item.filePath || !fs.existsSync(item.filePath)) {
      return false;
    }
    try {
      fs.unlinkSync(item.filePath);
      return true;
    } catch (_) {
      return false;
    }
  }

  public static async autoSummarizeTagWithLLM(content: string, ctx?: any): Promise<{ name: string; description: string }> {
    const fallbackName = "my-prompt";
    const fallbackDesc = content.slice(0, 30).replace(/\r?\n/g, " ");

    if (!ctx || !(ctx as any).modelRegistry || !(ctx as any).model) {
      return { name: fallbackName, description: fallbackDesc };
    }

    try {
      const mr = (ctx as any).modelRegistry;
      const model = (ctx as any).model;
      const prompt = `Please use the following paragraph for AI Programming Prompt The template generates a very short command name and a concise Chinese description.

[PROMPT content]:
${content.slice(0, 1500)}

Strictly press JSON output:
{
  "name": "Minimalist English command name(like wechat-test, code-review, rust-api wait,Plain lowercase letters and hyphens)",
  "description": "A concise explanation in one sentence(20Within words,Explain its function clearly)"
}`;

      const resp = await mr.complete(model, {
        messages: [{ role: "user", content: [{ type: "text", text: prompt }] }],
        options: { temperature: 0.2 }
      });

      const raw = resp.content?.[0]?.type === "text" ? resp.content[0].text : "";
      // Robust extraction JSON piece,peel off Markdown Fence and support balanced brackets to prevent crashes
      const parsed = extractValidJsonObject(raw);

      return {
        name: (parsed.name || fallbackName).replace(/[^a-zA-Z0-9_-]/g, "").toLowerCase(),
        description: parsed.description || fallbackDesc
      };
    } catch (_) {
      return { name: fallbackName, description: fallbackDesc };
    }
  }

}
