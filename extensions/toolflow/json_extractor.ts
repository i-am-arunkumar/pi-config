import fs from "fs";

/**
 * Robust extraction of large model outputs JSON object:
 * 1. Prioritize extraction Markdown code block (```json ... ```);
 * 2. The second choice is based on the balanced brace algorithm (Balanced Brace Counting) Extract the first most complete outer object,
 *    Precisely avoid greedy matching across multiple code blocks. SyntaxError collapse.
 */
export function extractValidJsonObject(raw: string): any {
  if (!raw || typeof raw !== "string") {
    throw new Error("Invalid raw text for JSON extraction");
  }

  // 1. Try to match the first fence Markdown json code block
  const codeBlockMatch = raw.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/i);
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1].trim());
    } catch (_) {}
  }

  // 2. Scan the first outer complete based on balanced brackets JSON object
  const firstBrace = raw.indexOf("{");
  if (firstBrace === -1) throw new Error("No JSON object found in response");

  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = firstBrace; i < raw.length; i++) {
    const char = raw[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (char === "\\") {
      escape = true;
      continue;
    }
    if (char === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (char === "{") depth++;
      else if (char === "}") {
        depth--;
        if (depth === 0) {
          const candidate = raw.slice(firstBrace, i + 1);
          return JSON.parse(candidate);
        }
      }
    }
  }

  throw new Error("Unbalanced braces in LLM response");
}
