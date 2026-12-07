// Generated from local source by scripts/build.mjs. Do not edit.
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/terminal-text.ts
function sanitizeTerminalText(value) {
  let output = "";
  for (let index = 0; index < value.length; ) {
    const codePoint = value.codePointAt(index) ?? 0;
    const length = codePoint > 65535 ? 2 : 1;
    if (codePoint === ESC) {
      index = skipEscSequence(value, index);
      continue;
    }
    if (codePoint === CSI) {
      index = skipCsi(value, index + length);
      continue;
    }
    if (codePoint === OSC || codePoint === DCS || codePoint === SOS || codePoint === PM || codePoint === APC) {
      index = skipStringSequence(value, index + length, codePoint === OSC);
      continue;
    }
    if (isLineSeparator(codePoint)) {
      output += " ";
      index += length;
      continue;
    }
    if (isControl(codePoint) || isBidiControl(codePoint)) {
      index += length;
      continue;
    }
    output += String.fromCodePoint(codePoint);
    index += length;
  }
  return output;
}
function skipEscSequence(value, start) {
  return skipSequence(value, "escape", start, false);
}
function skipGenericEscSequence(value, start) {
  let index = start + 1;
  while (index < value.length) {
    const code = value.charCodeAt(index);
    if (code < 32 || code > 47) break;
    index += 1;
  }
  const final = value.charCodeAt(index);
  return final >= 48 && final <= 126 ? index + 1 : start + 1;
}
function skipCsi(value, start) {
  return skipSequence(value, "csi", start, false);
}
function skipStringSequence(value, start, bellTerminates) {
  return skipSequence(value, "string", start, bellTerminates);
}
function skipSequence(value, initialKind, start, initialBellTerminates) {
  let kind = initialKind;
  let index = start;
  let bellTerminates = initialBellTerminates;
  while (index < value.length) {
    if (kind === "escape") {
      const introducer = value.charCodeAt(index + 1);
      if (introducer === 91) {
        kind = "csi";
        index += 2;
        continue;
      }
      if (introducer === 93) {
        kind = "string";
        bellTerminates = true;
        index += 2;
        continue;
      }
      if (introducer === 80 || introducer === 88 || introducer === 94 || introducer === 95) {
        kind = "string";
        bellTerminates = false;
        index += 2;
        continue;
      }
      return skipGenericEscSequence(value, index);
    }
    const code = value.charCodeAt(index);
    if (kind === "string") {
      if (bellTerminates && code === BEL) return index + 1;
      if (code === ST) return index + 1;
      if (code === ESC && value.charCodeAt(index + 1) === 92) return index + 2;
    }
    const interrupted = introducedSequenceState(value, index);
    if (interrupted) {
      kind = interrupted.kind;
      index = interrupted.index;
      bellTerminates = interrupted.bellTerminates;
      continue;
    }
    if (kind === "csi" && code >= 64 && code <= 126) return index + 1;
    index += 1;
  }
  return value.length;
}
function introducedSequenceState(value, start) {
  const introducer = value.charCodeAt(start);
  if (introducer === ESC) {
    return { kind: "escape", index: start, bellTerminates: false };
  }
  if (introducer === CSI) {
    return { kind: "csi", index: start + 1, bellTerminates: false };
  }
  if (introducer === OSC || introducer === DCS || introducer === SOS || introducer === PM || introducer === APC) {
    return { kind: "string", index: start + 1, bellTerminates: introducer === OSC };
  }
  return void 0;
}
function isLineSeparator(codePoint) {
  return codePoint === 9 || codePoint === 10 || codePoint === 13 || codePoint === 133 || codePoint === 8232 || codePoint === 8233;
}
function isControl(codePoint) {
  return codePoint <= 31 || codePoint >= 127 && codePoint <= 159;
}
function isBidiControl(codePoint) {
  return codePoint === 1564 || codePoint === 8206 || codePoint === 8207 || codePoint >= 8234 && codePoint <= 8238 || codePoint >= 8294 && codePoint <= 8297;
}
var ESC, BEL, CSI, ST, OSC, DCS, SOS, PM, APC;
var init_terminal_text = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/terminal-text.ts"() {
    ESC = 27;
    BEL = 7;
    CSI = 155;
    ST = 156;
    OSC = 157;
    DCS = 144;
    SOS = 152;
    PM = 158;
    APC = 159;
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/horizontal-rule.ts
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";
function distributeRule(width, alignment) {
  if (alignment === "left") return [Math.min(1, width), Math.max(0, width - 1)];
  if (alignment === "right") return [Math.max(0, width - 1), Math.min(1, width)];
  const left = Math.floor(width / 2);
  return [left, width - left];
}
function fitToWidth(value, width) {
  const fitted = truncateToWidth(value, width, "");
  return fitted + " ".repeat(Math.max(0, width - visibleWidth(fitted)));
}
function normalizeSize(value) {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}
function identity(text) {
  return text;
}
var HorizontalRule;
var init_horizontal_rule = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/horizontal-rule.ts"() {
    init_terminal_text();
    HorizontalRule = class {
      options;
      constructor(options = {}) {
        this.options = options;
      }
      invalidate() {
      }
      render(width) {
        const renderWidth = normalizeSize(width);
        if (renderWidth === 0) return [""];
        const requestedPadding = normalizeSize(this.options.paddingX ?? 0);
        const padding = Math.min(requestedPadding, Math.floor((renderWidth - 1) / 2));
        const innerWidth = renderWidth - padding * 2;
        const label = sanitizeTerminalText(this.options.label ?? "").trim();
        const inner = label ? this.renderLabeledRule(label, innerWidth) : this.rule(innerWidth);
        return [fitToWidth(`${" ".repeat(padding)}${inner}${" ".repeat(padding)}`, renderWidth)];
      }
      renderLabeledRule(label, width) {
        if (width <= 2) return this.label(truncateToWidth(label, width, ""));
        const fittedLabel = truncateToWidth(label, width - 2, width > 3 ? "\u2026" : "");
        const labelWidth = visibleWidth(fittedLabel);
        const ruleWidth = Math.max(0, width - labelWidth - 2);
        const [leftWidth, rightWidth] = distributeRule(ruleWidth, this.options.labelAlignment ?? "center");
        return `${this.rule(leftWidth)} ${this.label(fittedLabel)} ${this.rule(rightWidth)}`;
      }
      rule(width) {
        return (this.options.ruleStyle ?? identity)("\u2500".repeat(width));
      }
      label(text) {
        return (this.options.labelStyle ?? identity)(text);
      }
    };
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/text.ts
function safeMenuText(value) {
  return replaceTerminalControls(value).replace(/\s+/gu, " ").trim();
}
function replaceTerminalControls(value) {
  return Array.from(String(value), (character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    return codePoint <= 31 || codePoint >= 127 && codePoint <= 159 ? " " : character;
  }).join("");
}
var init_text = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/text.ts"() {
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/interaction-hints.ts
function formatInteractionHints(keybindings, hints, options = {}) {
  const separator = safeMenuText(options.separator ?? "\u2022") || "\u2022";
  return hints.map((hint) => formatHint(keybindings, hint)).filter(Boolean).join(` ${separator} `);
}
function formatHint(keybindings, hint) {
  const excluded = new Set((hint.excludeKeys ?? []).map(normalizeKey).filter(Boolean));
  const keys = [...(hint.bindings ?? []).flatMap((binding) => keybindings.getKeys(binding)), ...hint.keys ?? []].map(normalizeKey).filter((key) => key && !excluded.has(key));
  const uniqueKeys = [...new Set(keys)];
  const label = safeMenuText(hint.label);
  return uniqueKeys.length > 0 && label ? `${uniqueKeys.join("/")} ${label}` : "";
}
function normalizeKey(value) {
  const key = safeMenuText(value).toLowerCase();
  if (key === "up") return "\u2191";
  if (key === "down") return "\u2193";
  if (key === "return") return "enter";
  if (key === "escape") return "esc";
  return key;
}
var init_interaction_hints = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/interaction-hints.ts"() {
    init_text();
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/key-matching.ts
function canonicalizeConfiguredKey(value) {
  if (typeof value !== "string") return void 0;
  let key = value.toLowerCase();
  const seen = /* @__PURE__ */ new Set();
  while (true) {
    const modifier = MODIFIERS.find((name) => key.startsWith(`${name}+`));
    if (!modifier) break;
    if (seen.has(modifier)) return void 0;
    seen.add(modifier);
    key = key.slice(modifier.length + 1);
  }
  if (!key || key.includes("+") && key !== "+") return void 0;
  const base = key === "esc" ? "escape" : key === "return" ? "enter" : key;
  const modifiers = MODIFIERS.filter((modifier) => seen.has(modifier));
  if (!isExecutableKey(base, modifiers)) return void 0;
  const nativeBase = base === "pageup" ? "pageUp" : base === "pagedown" ? "pageDown" : base;
  return [...modifiers, nativeBase].join("+");
}
function isExecutableKey(base, modifiers) {
  if (!KEY_BASES.has(base)) return false;
  if (base === "escape" || /^f(?:[1-9]|1[0-2])$/u.test(base)) return modifiers.length === 0;
  if (base === "clear") {
    return modifiers.length === 0 || modifiers.length === 1 && (modifiers[0] === "shift" || modifiers[0] === "ctrl");
  }
  return true;
}
var MODIFIERS, KEY_BASES;
var init_key_matching = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/key-matching.ts"() {
    MODIFIERS = ["shift", "ctrl", "alt", "super"];
    KEY_BASES = /* @__PURE__ */ new Set([
      ..."abcdefghijklmnopqrstuvwxyz0123456789`-=[]\\;',./!@#$%^&*()_+|~{}:<>?",
      "escape",
      "enter",
      "tab",
      "space",
      "backspace",
      "delete",
      "insert",
      "clear",
      "home",
      "end",
      "pageup",
      "pagedown",
      "up",
      "down",
      "left",
      "right",
      ...Array.from({ length: 12 }, (_, index) => `f${index + 1}`)
    ]);
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/key-matching.ts
import { isKittyProtocolActive, matchesKey } from "@earendil-works/pi-tui";
function canonicalKeyId(value) {
  return canonicalizeConfiguredKey(value)?.toLowerCase();
}
function usesDisambiguatedKeyProtocol(tui) {
  const terminal = tui.terminal;
  return isKittyProtocolActive() || terminal.kittyProtocolActive === true || terminal.modifyOtherKeysActive === true;
}
function keysOverlap(first, second, disambiguatedKeyProtocol) {
  if (first === second) return true;
  const candidates = [...protocolInputs(first, second), ...protocolInputs(second, first)];
  if (candidates.some((input) => matchesKey(input, first) && matchesKey(input, second))) return true;
  return !disambiguatedKeyProtocol && inputsForKey(first).some((input) => matchesKey(input, second));
}
function keyIdentity(key) {
  const parts = key === "+" ? [] : key.endsWith("++") ? key.slice(0, -2).split("+") : key.split("+");
  const base = key.endsWith("+") ? "+" : parts.pop() ?? "";
  const modifier = parts.reduce(
    (mask, part) => mask | (KEY_MODIFIER_MASKS[part] ?? 0),
    0
  );
  return { codepoint: KEY_CODEPOINTS[base] ?? (base.length === 1 ? base.charCodeAt(0) : void 0), modifier };
}
function protocolInputs(key, other) {
  const { codepoint, modifier } = keyIdentity(key);
  const alternate = keyIdentity(other).codepoint;
  if (codepoint === void 0 || alternate === void 0) return [];
  return [
    // Alternate key fields describe printable keys, not functional keys.
    // Inventing them for Ctrl+Up would incorrectly reserve every Ctrl binding.
    ...codepoint >= 33 && codepoint <= 126 && alternate >= 33 && alternate <= 126 ? [`\x1B[${codepoint}:${alternate};${modifier + 1}u`, `\x1B[${codepoint}::${alternate};${modifier + 1}u`] : [],
    `\x1B[27;${modifier + 1};${codepoint}~`
  ];
}
function inputsForKey(key) {
  const cacheKey = `${isKittyProtocolActive()}:${isLocalWindowsTerminalSession() ? "windows" : "other"}:${key}`;
  const cached = LEGACY_KEY_INPUT_CACHE.get(cacheKey);
  if (cached) return cached;
  const { codepoint, modifier } = keyIdentity(key);
  const candidates = codepoint === void 0 ? LEGACY_KEY_INPUTS : [...LEGACY_KEY_INPUTS, `\x1B[${codepoint};${modifier + 1}u`];
  const inputs = candidates.filter((input) => matchesKey(input, key));
  LEGACY_KEY_INPUT_CACHE.set(cacheKey, inputs);
  return inputs;
}
function isLocalWindowsTerminalSession() {
  return Boolean(process.env.WT_SESSION) && !process.env.SSH_CONNECTION && !process.env.SSH_CLIENT && !process.env.SSH_TTY;
}
var KEY_MODIFIER_MASKS, KEY_CODEPOINTS, LEGACY_FUNCTION_INPUT_SUFFIXES, LEGACY_KEY_INPUT_CACHE, LEGACY_KEY_INPUTS;
var init_key_matching2 = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/key-matching.ts"() {
    init_key_matching();
    KEY_MODIFIER_MASKS = { shift: 1, alt: 2, ctrl: 4, super: 8 };
    KEY_CODEPOINTS = {
      escape: 27,
      tab: 9,
      enter: 13,
      space: 32,
      backspace: 127,
      insert: 57425,
      delete: 57426,
      home: 57423,
      end: 57424,
      pageup: 57421,
      pagedown: 57422,
      left: 57417,
      right: 57418,
      up: 57419,
      down: 57420
    };
    LEGACY_FUNCTION_INPUT_SUFFIXES = [
      "OP",
      "OQ",
      "OR",
      "OS",
      "[15~",
      "[17~",
      "[18~",
      "[19~",
      "[20~",
      "[21~",
      "[23~",
      "[24~"
    ];
    LEGACY_KEY_INPUT_CACHE = /* @__PURE__ */ new Map();
    LEGACY_KEY_INPUTS = [
      ...Array.from({ length: 128 }, (_, code) => String.fromCharCode(code)),
      ...Array.from({ length: 128 }, (_, code) => `\x1B${String.fromCharCode(code)}`),
      "\x1B[Z",
      "\x1BOM",
      "\x1B[E",
      "\x1B[e",
      "\x1BOe",
      ...LEGACY_FUNCTION_INPUT_SUFFIXES.map((suffix) => `\x1B${suffix}`)
    ];
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/host-input.ts
import { getKeybindings } from "@earendil-works/pi-tui";
function componentKeyAvailable(tui, key) {
  const native = tui;
  const canonical = canonicalKeyId(key);
  if (!canonical) return false;
  const host = getKeybindings();
  const reserved = native.mode === "fullscreen" ? HOST_ACTIONS.flatMap((action) => host.getKeys(action)) : [];
  if (native.onDebug) reserved.push("shift+ctrl+d");
  return !reserved.some((candidate) => {
    const other = canonicalKeyId(candidate);
    return other !== void 0 && keysOverlap(canonical, other, usesDisambiguatedKeyProtocol(tui));
  });
}
function componentKeybindings(tui, keybindings) {
  return new Proxy(keybindings, {
    get(target, property) {
      const value = Reflect.get(target, property, target);
      if (property === "getKeys" && typeof value === "function") {
        return (binding) => value.call(target, binding).filter((key) => componentKeyAvailable(tui, key));
      }
      return typeof value === "function" ? value.bind(target) : value;
    }
  });
}
var HOST_ACTIONS;
var init_host_input = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/host-input.ts"() {
    init_key_matching2();
    HOST_ACTIONS = [
      "tui.altScreen.search",
      "tui.altScreen.pageUp",
      "tui.altScreen.pageDown",
      "tui.altScreen.halfPageUp",
      "tui.altScreen.halfPageDown",
      "tui.altScreen.lineUp",
      "tui.altScreen.lineDown",
      "tui.altScreen.previousPrompt",
      "tui.altScreen.nextPrompt",
      "tui.altScreen.top",
      "tui.altScreen.bottom"
    ];
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/bounded-frame.ts
import { stripVTControlCharacters } from "node:util";
import { truncateToWidth as truncateToWidth3 } from "@earendil-works/pi-tui";
function renderBoundedFrameLayout(options) {
  const width = dimension(options.width);
  const maxRows = dimension(options.maxRows);
  if (maxRows === 0) return { lines: [], contentRows: [] };
  const { rule, title, content, hints = [], context = [], compactHint = "" } = options;
  const full = [
    { line: rule },
    ...title.map((line) => ({ line })),
    ...context.map((line) => ({ line })),
    ...content.length ? [{ line: "" }, ...content.map((line, contentIndex) => ({ line, contentIndex }))] : [],
    ...hints.map((line) => ({ line })),
    { line: rule }
  ];
  if (full.length <= maxRows) return finalizeLayout(full, width);
  const framed = maxRows >= 5;
  const available = maxRows - (framed ? 2 : 0);
  const rows = content.map((line, index) => ({ line, index })).filter(({ line }) => stripVTControlCharacters(line).trim().length > 0);
  const priorities = [...new Set(options.priorityRows ?? [])].map((index) => rows.findIndex((row) => row.index === index)).filter((index) => index >= 0);
  const focused = rows.findIndex((row) => row.index === options.focusedRow);
  const body = rows.length ? compactContent(title, context, rows, options.compactHints ?? hints, compactHint, available, priorities, focused) : compactStatic(title, context, compactHint, available);
  return finalizeLayout(framed ? [{ line: rule }, ...body, { line: rule }] : body, width);
}
function finalizeLayout(rows, width) {
  return {
    lines: rows.map(({ line }) => truncateToWidth3(line, width, "")),
    contentRows: rows.flatMap(
      ({ contentIndex }, frameIndex) => contentIndex === void 0 ? [] : [{ contentIndex, frameIndex }]
    )
  };
}
function dimension(value) {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}
function compactContent(title, context, content, hints, compactHint, available, priorities, focused) {
  const hintBudget = compactHint && available > 1 ? 1 : 0;
  const minimumContent = Math.min(available - hintBudget, Math.max(1, priorities.length));
  let remaining = Math.max(0, available - hintBudget - minimumContent);
  const titleBudget = title.length > 0 && remaining > 0 ? 1 : 0;
  remaining -= titleBudget;
  const extraHints = Math.max(0, hints.length - hintBudget);
  const fullHints = hintBudget > 0 && hints.length > 0 && extraHints <= remaining;
  if (fullHints) remaining -= extraHints;
  const contentBudget = Math.min(content.length, minimumContent + remaining);
  remaining -= contentBudget - minimumContent;
  const contextBudget = Math.min(context.length, remaining);
  const indexes = new Set(priorities.slice(0, contentBudget));
  const fillOrder = content.map((_, index) => index).sort(
    (left, right) => focused < 0 ? left - right : Math.abs(left - focused) - Math.abs(right - focused) || left - right
  );
  for (const index of fillOrder) {
    if (indexes.size >= contentBudget) break;
    indexes.add(index);
  }
  return [
    ...title.slice(0, titleBudget).map((line) => ({ line })),
    ...context.slice(0, contextBudget).map((line) => ({ line })),
    ...[...indexes].sort((left, right) => left - right).map((index) => ({
      line: content[index]?.line ?? "",
      contentIndex: content[index]?.index
    })),
    ...hintBudget ? (fullHints ? hints : [compactHint]).map((line) => ({ line })) : []
  ];
}
function compactStatic(title, context, compactHint, available) {
  if (available === 1) return [{ line: context[0] || compactHint || title[0] || "" }];
  const hintBudget = compactHint ? 1 : 0;
  const minimumContext = context.length > 0 ? 1 : 0;
  let remaining = Math.max(0, available - hintBudget - minimumContext);
  const titleBudget = title.length > 0 && remaining > 0 ? 1 : 0;
  remaining -= titleBudget;
  return [
    ...title.slice(0, titleBudget).map((line) => ({ line })),
    ...context.slice(0, Math.min(context.length, minimumContext + remaining)).map((line) => ({ line })),
    ...hintBudget ? [{ line: compactHint }] : []
  ];
}
var init_bounded_frame = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/bounded-frame.ts"() {
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/rendering.ts
import { stripVTControlCharacters as stripVTControlCharacters2 } from "node:util";
import {
  SelectList,
  stripTerminalSequences,
  truncateToWidth as truncateToWidth4,
  visibleWidth as visibleWidth2,
  wrapTextWithAnsi
} from "@earendil-works/pi-tui";
function createMenuSelectList(items, viewportSize, theme, currentItemId) {
  const displayItems = items.map((item) => ({ ...item, label: item.label || "(unnamed)" }));
  const widestPrimary = Math.max(1, ...displayItems.map((item) => visibleWidth2(item.label))) + 2;
  return new SelectList(
    displayItems,
    Math.min(items.length, viewportSize),
    {
      selectedPrefix: (text) => theme.fg("accent", text),
      selectedText: (text) => theme.fg("accent", text),
      description: (text) => theme.fg("muted", text),
      scrollInfo: (text) => theme.fg("dim", text),
      noMatch: (text) => theme.fg("warning", text)
    },
    {
      minPrimaryColumnWidth: Math.min(32, widestPrimary),
      maxPrimaryColumnWidth: widestPrimary,
      truncatePrimary: ({ text, maxWidth, item }) => {
        const cells = Math.max(0, maxWidth);
        const marker = item.value === currentItemId ? " \u2713 current" : "";
        if (marker && cells > visibleWidth2(marker) + 1) {
          return `${truncateToWidth4(text.slice(0, -marker.length), cells - visibleWidth2(marker), "\u2026")}${marker}`;
        }
        return truncateToWidth4(text, cells, cells > 1 ? "\u2026" : "");
      }
    }
  );
}
function selectedLabelFallback(label, row) {
  return label && !stripTerminalSequences(row ?? "").includes(label) ? [label] : [];
}
function actionMenuItemPresentation(item) {
  const label = safeMenuText(item.label);
  const description = item.description ? safeMenuText(item.description) : void 0;
  return { label: item.disabled ? `[-] ${label}` : label, description };
}
function actionMenuUnavailableDescription(item) {
  if (!item.disabled) return void 0;
  const reason = safeMenuText(item.disabledReason ?? "");
  return reason ? `Unavailable: ${reason}` : void 0;
}
function actionMenuDialogLabel(item) {
  const label = safeMenuText(item.label);
  const reason = safeMenuText(item.disabledReason ?? "");
  if (!item.disabled || !reason) return label;
  return `[-] ${label} (unavailable: ${reason})`;
}
function renderFrame(title, lines, content, destination, width, options, layout = {}) {
  return renderFrameLayout(title, lines, content, destination, width, options, layout).lines;
}
function renderFrameLayout(title, lines, content, destination, width, options, layout = {}) {
  const safeWidth = Math.max(1, width);
  const rule = renderHorizontalRule(safeWidth, options.theme);
  const confirmAction = layout.confirmAction ?? "select";
  const navigation = layout.navigation ?? true;
  const titleRows = wrapTextWithAnsi(options.theme.fg("accent", options.theme.bold(safeMenuText(title))), safeWidth);
  const contextRows = lines.flatMap(
    (line) => wrapTextWithAnsi(options.theme.fg("muted", safeMenuText(line)), safeWidth)
  );
  const hintText = layout.hint ?? options.interactionHint ?? menuHint(options.keybindings, destination, confirmAction, navigation);
  const hintRows = wrapTextWithAnsi(options.theme.fg("dim", hintText), safeWidth);
  const compactFullHintRows = wrapTextWithAnsi(
    options.theme.fg(
      "dim",
      layout.compactOverflowText ? `${hintText} \u2022 ${safeMenuText(layout.compactOverflowText).trim()}` : hintText
    ),
    safeWidth
  );
  const compactHintRow = options.theme.fg(
    "dim",
    compactMenuHint(
      hintText,
      options.keybindings,
      destination,
      confirmAction,
      navigation,
      layout.compactOverflowText,
      safeWidth
    )
  );
  const compactContent2 = content.map((line, index) => ({ line, index })).filter(({ line }) => stripVTControlCharacters2(line).trim().length > 0);
  const compactRows = compactContent2.map(({ line }) => line);
  const priorities = priorityRowIndexes(compactRows, layout.pinnedContentRows ?? 0, layout.priorityTailRows ?? 0);
  return renderBoundedFrameLayout({
    width: safeWidth,
    maxRows: componentRows(options.tui.terminal.rows),
    rule,
    title: titleRows,
    context: contextRows,
    content,
    hints: hintRows,
    compactHints: compactFullHintRows,
    compactHint: compactHintRow,
    priorityRows: [...priorities].map((index) => compactContent2[index]?.index ?? -1),
    focusedRow: compactContent2[selectedRowIndex(compactRows)]?.index
  });
}
function priorityRowIndexes(rows, pinnedRows, priorityTailRows, budget = Number.POSITIVE_INFINITY) {
  const indexes = /* @__PURE__ */ new Set();
  const pinned = Math.max(0, Math.min(rows.length, Math.floor(pinnedRows)));
  const selectedIndex = selectedRowIndex(rows);
  if (selectedIndex >= 0 && indexes.size < budget) indexes.add(selectedIndex);
  if (selectedIndex >= 0) {
    for (let index = 0; index < pinned && indexes.size < budget; index += 1) indexes.add(index);
  }
  const tailStart = Math.max(pinned, rows.length - Math.max(0, Math.floor(priorityTailRows)));
  for (let index = tailStart; index < rows.length && indexes.size < budget; index += 1) {
    indexes.add(index);
  }
  for (let index = 0; index < pinned && indexes.size < budget; index += 1) indexes.add(index);
  return indexes;
}
function selectedRowIndex(rows) {
  return rows.findIndex((line) => /^[→›](?:\s|$)/u.test(stripVTControlCharacters2(line)));
}
function componentRows(rows) {
  const terminalRows = Number.isFinite(rows) ? Math.floor(rows) : 24;
  return Math.max(1, terminalRows - 3);
}
function renderHorizontalRule(width, theme) {
  return new HorizontalRule({
    ruleStyle: (text) => theme.fg("border", text)
  }).render(Math.max(1, width))[0] ?? "";
}
function menuHint(keybindings, destination, confirmAction, navigation = true) {
  return formatInteractionHints(keybindings, [
    ...navigation ? [{ bindings: ["tui.select.up", "tui.select.down"], label: "navigate" }] : [],
    ...confirmAction ? [{ bindings: ["tui.select.confirm"], label: confirmAction }] : [],
    {
      bindings: ["tui.select.cancel"],
      excludeKeys: ["ctrl+c"],
      label: destination
    },
    ...destination === "back" ? [{ keys: ["ctrl+c"], label: "close" }] : []
  ]);
}
function compactMenuHint(hintText, keybindings, destination, confirmAction, navigation, compactOverflowText, width) {
  const cancel = formatInteractionHints(keybindings, [
    {
      bindings: ["tui.select.cancel"],
      excludeKeys: ["ctrl+c"],
      label: destination
    }
  ]);
  const hardCancel = destination === "back" || !cancel ? formatInteractionHints(keybindings, [{ keys: ["ctrl+c"], label: "close" }]) : "";
  const confirm = confirmAction ? formatInteractionHints(keybindings, [{ bindings: ["tui.select.confirm"], label: confirmAction }]) : "";
  const navigate = navigation ? formatInteractionHints(keybindings, [{ bindings: ["tui.select.up", "tui.select.down"], label: "navigate" }]) : "";
  const supplied = hintSegments(hintText);
  const groups = {
    cancel: hintSegmentKeys(cancel),
    confirm: hintSegmentKeys(confirm),
    hardCancel: hintSegmentKeys(hardCancel),
    navigate: hintSegmentKeys(navigate)
  };
  const classified = supplied.map((segment2) => ({ segment: segment2, keys: hintSegmentKeys(segment2) }));
  const matching = (keys) => classified.filter((candidate) => intersects(candidate.keys, keys)).map(({ segment: segment2 }) => segment2);
  const cancelSegments = matching(groups.cancel);
  const confirmSegments = matching(groups.confirm);
  const hardCancelSegments = matching(groups.hardCancel);
  const navigationSegments = matching(groups.navigate);
  const claimed = /* @__PURE__ */ new Set([...cancelSegments, ...confirmSegments, ...hardCancelSegments, ...navigationSegments]);
  const remaining = classified.filter(({ segment: segment2 }) => !claimed.has(segment2));
  const keyedCustom = remaining.filter(({ keys }) => keys.size > 0).map(({ segment: segment2 }) => segment2);
  const reminders = remaining.filter(({ keys }) => keys.size === 0).map(({ segment: segment2 }) => segment2);
  return fitCompactHintSegments(
    [
      ...cancelSegments.length > 0 ? cancelSegments : [cancel],
      ...compactOverflowText ? [safeMenuText(compactOverflowText).trim()] : [],
      ...confirmSegments,
      ...hardCancelSegments,
      ...navigationSegments,
      ...keyedCustom,
      ...reminders
    ],
    width
  );
}
function hintSegments(hintText) {
  return safeMenuText(hintText).split(/\s+[•·]\s+/u).map((segment2) => segment2.trim()).filter(Boolean);
}
function hintSegmentKeys(segment2) {
  const token = safeMenuText(segment2).trim().split(/\s+/u, 1)[0]?.toLowerCase() ?? "";
  const parts = token.split("/");
  return parts.length > 0 && parts.every(isHintKey) ? new Set(parts) : /* @__PURE__ */ new Set();
}
function isHintKey(value) {
  return value.length === 1 || value.includes("+") || ["esc", "escape", "enter", "return", "space", "\u2191", "\u2193", "up", "down", "pageup", "pagedown", "home", "end"].includes(
    value
  );
}
function intersects(left, right) {
  for (const value of left) {
    if (right.has(value)) return true;
  }
  return false;
}
function fitCompactHintSegments(segments, width) {
  const safeWidth = Math.max(1, width);
  let result = "";
  for (const segment2 of segments.map(safeMenuText).filter(Boolean)) {
    const candidate = result ? `${result} \u2022 ${segment2}` : segment2;
    if (visibleWidth2(candidate) > safeWidth) continue;
    result = candidate;
  }
  return result;
}
function restoreSearchInput(input, query) {
  handleSearchInput(input, `\x1B[200~${replaceTerminalControls(query)}\x1B[201~`);
}
function handleSearchInput(input, data) {
  input.handleInput(data);
  const value = replaceTerminalControls(input.getValue());
  if (value !== input.getValue()) input.setValue(value);
}
var init_rendering = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/rendering.ts"() {
    init_bounded_frame();
    init_horizontal_rule();
    init_interaction_hints();
    init_text();
    init_text();
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/document-copy.ts
import { isKeyRelease, matchesKey as matchesKey2 } from "@earendil-works/pi-tui";
function createDocumentCopy(options) {
  let disposed = false;
  let running = false;
  let pending;
  let controller;
  let snapshot;
  let feedback = "";
  let pasting = false;
  const current = () => !disposed && !options.signal?.aborted && (options.isCurrent?.() ?? true);
  const sameDocument = () => {
    const document = options.document();
    return snapshot !== void 0 && document?.owner === snapshot.owner && document.action === snapshot.action && document.action.label === snapshot.label && document.action.onCopy === snapshot.onCopy && document.content === snapshot.content && document.itemId === snapshot.itemId;
  };
  const cancel = () => {
    controller?.abort();
    snapshot = void 0;
    feedback = "";
  };
  const sync = () => {
    if (!current() || snapshot && !sameDocument()) cancel();
  };
  const keys = () => {
    const claimed = [
      "ctrl+c",
      "home",
      "end",
      ...options.searchEnabled ? ["space"] : [],
      ...[...STANDARD_BINDINGS, ...options.includeConfirm ? ["tui.select.confirm"] : []].flatMap(
        (binding) => options.keybindings.getKeys(binding).flatMap((key) => canonicalKeyId(key) ?? [])
      )
    ];
    const enhanced = usesDisambiguatedKeyProtocol(options.tui);
    return options.keybindings.getKeys("app.message.copy").flatMap((key) => {
      const canonical = canonicalKeyId(key);
      return canonical && componentKeyAvailable(options.tui, key) && !claimed.some((other) => keysOverlap(canonical, other, enhanced)) ? [canonical] : [];
    });
  };
  const abort = () => cancel();
  options.signal?.addEventListener("abort", abort, { once: true });
  return {
    hint(searchActive) {
      sync();
      const document = current() ? options.document() : void 0;
      if (!document) return "";
      const label = safeMenuText(document.action.label);
      const available = searchActive ? [] : keys();
      const actionHint = label && available.length > 0 ? `${available.join("/")} ${label}` : "";
      return [feedback, actionHint].filter(Boolean).join(" \xB7 ");
    },
    handleInput(data) {
      sync();
      const wasPasting = pasting;
      if (data.includes("\x1B[200~")) pasting = true;
      const paste = wasPasting || pasting;
      if (data.includes("\x1B[201~")) pasting = false;
      if (paste || isKeyRelease(data) || !current()) return;
      const document = options.document();
      if (!document || !safeMenuText(document.action.label)) return;
      if (!keys().some((key) => matchesKey2(data, key)) || running) return;
      snapshot = { ...document, label: document.action.label, onCopy: document.action.onCopy };
      const accepted2 = snapshot;
      controller = new AbortController();
      const signal = controller.signal;
      running = true;
      feedback = "Copying\u2026";
      options.tui.requestRender();
      pending = (async () => {
        let failed = false;
        try {
          await accepted2.onCopy.call(accepted2.action, {
            content: accepted2.content,
            ...accepted2.itemId === void 0 ? {} : { itemId: accepted2.itemId },
            signal
          });
        } catch {
          failed = true;
        }
        sync();
        running = false;
        if (signal.aborted || !current() || !sameDocument()) return;
        feedback = failed ? "Copy failed; try again" : "Copied";
        options.tui.requestRender();
      })();
    },
    cancel,
    async waitForPending() {
      await pending;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancel();
      options.signal?.removeEventListener("abort", abort);
    }
  };
}
var STANDARD_BINDINGS;
var init_document_copy = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/document-copy.ts"() {
    init_host_input();
    init_key_matching2();
    init_rendering();
    STANDARD_BINDINGS = [
      "tui.select.cancel",
      "tui.select.up",
      "tui.select.down",
      "tui.select.pageUp",
      "tui.select.pageDown"
    ];
  }
});

// projects/pi-extensions/node_modules/diff/libesm/diff/base.js
var Diff;
var init_base = __esm({
  "projects/pi-extensions/node_modules/diff/libesm/diff/base.js"() {
    Diff = class {
      diff(oldStr, newStr, options = {}) {
        let callback;
        if (typeof options === "function") {
          callback = options;
          options = {};
        } else if ("callback" in options) {
          callback = options.callback;
        }
        const oldString = this.castInput(oldStr, options);
        const newString = this.castInput(newStr, options);
        const oldTokens = this.removeEmpty(this.tokenize(oldString, options));
        const newTokens = this.removeEmpty(this.tokenize(newString, options));
        return this.diffWithOptionsObj(oldTokens, newTokens, options, callback);
      }
      diffWithOptionsObj(oldTokens, newTokens, options, callback) {
        var _a;
        const done = (value) => {
          value = this.postProcess(value, options);
          if (callback) {
            setTimeout(function() {
              callback(value);
            }, 0);
            return void 0;
          } else {
            return value;
          }
        };
        const newLen = newTokens.length, oldLen = oldTokens.length;
        let editLength = 1;
        let maxEditLength = newLen + oldLen;
        if (options.maxEditLength != null) {
          maxEditLength = Math.min(maxEditLength, options.maxEditLength);
        }
        const maxExecutionTime = (_a = options.timeout) !== null && _a !== void 0 ? _a : Infinity;
        const abortAfterTimestamp = Date.now() + maxExecutionTime;
        const bestPath = [{ oldPos: -1, lastComponent: void 0 }];
        let newPos = this.extractCommon(bestPath[0], newTokens, oldTokens, 0, options);
        if (bestPath[0].oldPos + 1 >= oldLen && newPos + 1 >= newLen) {
          return done(this.buildValues(bestPath[0].lastComponent, newTokens, oldTokens));
        }
        let minDiagonalToConsider = -Infinity, maxDiagonalToConsider = Infinity;
        const execEditLength = () => {
          for (let diagonalPath = Math.max(minDiagonalToConsider, -editLength); diagonalPath <= Math.min(maxDiagonalToConsider, editLength); diagonalPath += 2) {
            let basePath;
            const removePath = bestPath[diagonalPath - 1], addPath = bestPath[diagonalPath + 1];
            if (removePath) {
              bestPath[diagonalPath - 1] = void 0;
            }
            let canAdd = false;
            if (addPath) {
              const addPathNewPos = addPath.oldPos - diagonalPath;
              canAdd = addPath && 0 <= addPathNewPos && addPathNewPos < newLen;
            }
            const canRemove = removePath && removePath.oldPos + 1 < oldLen;
            if (!canAdd && !canRemove) {
              bestPath[diagonalPath] = void 0;
              continue;
            }
            if (!canRemove || canAdd && removePath.oldPos < addPath.oldPos) {
              basePath = this.addToPath(addPath, true, false, 0, options);
            } else {
              basePath = this.addToPath(removePath, false, true, 1, options);
            }
            newPos = this.extractCommon(basePath, newTokens, oldTokens, diagonalPath, options);
            if (basePath.oldPos + 1 >= oldLen && newPos + 1 >= newLen) {
              return done(this.buildValues(basePath.lastComponent, newTokens, oldTokens)) || true;
            } else {
              bestPath[diagonalPath] = basePath;
              if (basePath.oldPos + 1 >= oldLen) {
                maxDiagonalToConsider = Math.min(maxDiagonalToConsider, diagonalPath - 1);
              }
              if (newPos + 1 >= newLen) {
                minDiagonalToConsider = Math.max(minDiagonalToConsider, diagonalPath + 1);
              }
            }
          }
          editLength++;
        };
        if (callback) {
          (function exec() {
            setTimeout(function() {
              if (editLength > maxEditLength || Date.now() > abortAfterTimestamp) {
                return callback(void 0);
              }
              if (!execEditLength()) {
                exec();
              }
            }, 0);
          })();
        } else {
          while (editLength <= maxEditLength && Date.now() <= abortAfterTimestamp) {
            const ret = execEditLength();
            if (ret) {
              return ret;
            }
          }
        }
      }
      addToPath(path2, added, removed, oldPosInc, options) {
        const last = path2.lastComponent;
        if (last && !options.oneChangePerToken && last.added === added && last.removed === removed) {
          return {
            oldPos: path2.oldPos + oldPosInc,
            lastComponent: { count: last.count + 1, added, removed, previousComponent: last.previousComponent }
          };
        } else {
          return {
            oldPos: path2.oldPos + oldPosInc,
            lastComponent: { count: 1, added, removed, previousComponent: last }
          };
        }
      }
      extractCommon(basePath, newTokens, oldTokens, diagonalPath, options) {
        const newLen = newTokens.length, oldLen = oldTokens.length;
        let oldPos = basePath.oldPos, newPos = oldPos - diagonalPath, commonCount = 0;
        while (newPos + 1 < newLen && oldPos + 1 < oldLen && this.equals(oldTokens[oldPos + 1], newTokens[newPos + 1], options)) {
          newPos++;
          oldPos++;
          commonCount++;
          if (options.oneChangePerToken) {
            basePath.lastComponent = { count: 1, previousComponent: basePath.lastComponent, added: false, removed: false };
          }
        }
        if (commonCount && !options.oneChangePerToken) {
          basePath.lastComponent = { count: commonCount, previousComponent: basePath.lastComponent, added: false, removed: false };
        }
        basePath.oldPos = oldPos;
        return newPos;
      }
      equals(left, right, options) {
        if (options.comparator) {
          return options.comparator(left, right);
        } else {
          return left === right || !!options.ignoreCase && left.toLowerCase() === right.toLowerCase();
        }
      }
      removeEmpty(array) {
        const ret = [];
        for (let i = 0; i < array.length; i++) {
          if (array[i]) {
            ret.push(array[i]);
          }
        }
        return ret;
      }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      castInput(value, options) {
        return value;
      }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      tokenize(value, options) {
        return Array.from(value);
      }
      join(chars) {
        return chars.join("");
      }
      postProcess(changeObjects, options) {
        return changeObjects;
      }
      get useLongestToken() {
        return false;
      }
      buildValues(lastComponent, newTokens, oldTokens) {
        const components = [];
        let nextComponent;
        while (lastComponent) {
          components.push(lastComponent);
          nextComponent = lastComponent.previousComponent;
          delete lastComponent.previousComponent;
          lastComponent = nextComponent;
        }
        components.reverse();
        const componentLen = components.length;
        let componentPos = 0, newPos = 0, oldPos = 0;
        for (; componentPos < componentLen; componentPos++) {
          const component = components[componentPos];
          if (!component.removed) {
            if (!component.added && this.useLongestToken) {
              let value = newTokens.slice(newPos, newPos + component.count);
              value = value.map(function(value2, i) {
                const oldValue = oldTokens[oldPos + i];
                return oldValue.length > value2.length ? oldValue : value2;
              });
              component.value = this.join(value);
            } else {
              component.value = this.join(newTokens.slice(newPos, newPos + component.count));
            }
            newPos += component.count;
            if (!component.added) {
              oldPos += component.count;
            }
          } else {
            component.value = this.join(oldTokens.slice(oldPos, oldPos + component.count));
            oldPos += component.count;
          }
        }
        return components;
      }
    };
  }
});

// projects/pi-extensions/node_modules/diff/libesm/util/string.js
function longestCommonPrefix(str1, str2) {
  let i;
  for (i = 0; i < str1.length && i < str2.length; i++) {
    if (str1[i] != str2[i]) {
      return str1.slice(0, i);
    }
  }
  return str1.slice(0, i);
}
function longestCommonSuffix(str1, str2) {
  let i;
  if (!str1 || !str2 || str1[str1.length - 1] != str2[str2.length - 1]) {
    return "";
  }
  for (i = 0; i < str1.length && i < str2.length; i++) {
    if (str1[str1.length - (i + 1)] != str2[str2.length - (i + 1)]) {
      return str1.slice(-i);
    }
  }
  return str1.slice(-i);
}
function replacePrefix(string, oldPrefix, newPrefix) {
  if (string.slice(0, oldPrefix.length) != oldPrefix) {
    throw Error(`string ${JSON.stringify(string)} doesn't start with prefix ${JSON.stringify(oldPrefix)}; this is a bug`);
  }
  return newPrefix + string.slice(oldPrefix.length);
}
function replaceSuffix(string, oldSuffix, newSuffix) {
  if (!oldSuffix) {
    return string + newSuffix;
  }
  if (string.slice(-oldSuffix.length) != oldSuffix) {
    throw Error(`string ${JSON.stringify(string)} doesn't end with suffix ${JSON.stringify(oldSuffix)}; this is a bug`);
  }
  return string.slice(0, -oldSuffix.length) + newSuffix;
}
function removePrefix(string, oldPrefix) {
  return replacePrefix(string, oldPrefix, "");
}
function removeSuffix(string, oldSuffix) {
  return replaceSuffix(string, oldSuffix, "");
}
function maximumOverlap(string1, string2) {
  return string2.slice(0, overlapCount(string1, string2));
}
function overlapCount(a, b) {
  let startA = 0;
  if (a.length > b.length) {
    startA = a.length - b.length;
  }
  let endB = b.length;
  if (a.length < b.length) {
    endB = a.length;
  }
  const map = Array(endB);
  let k = 0;
  map[0] = 0;
  for (let j = 1; j < endB; j++) {
    if (b[j] == b[k]) {
      map[j] = map[k];
    } else {
      map[j] = k;
    }
    while (k > 0 && b[j] != b[k]) {
      k = map[k];
    }
    if (b[j] == b[k]) {
      k++;
    }
  }
  k = 0;
  for (let i = startA; i < a.length; i++) {
    while (k > 0 && a[i] != b[k]) {
      k = map[k];
    }
    if (a[i] == b[k]) {
      k++;
    }
  }
  return k;
}
function segment(string, segmenter2) {
  const parts = [];
  for (const segmentObj of Array.from(segmenter2.segment(string))) {
    const segment2 = segmentObj.segment;
    if (parts.length && /\s/.test(parts[parts.length - 1]) && /\s/.test(segment2)) {
      parts[parts.length - 1] += segment2;
    } else {
      parts.push(segment2);
    }
  }
  return parts;
}
function trailingWs(string, segmenter2) {
  if (segmenter2) {
    return leadingAndTrailingWs(string, segmenter2)[1];
  }
  let i;
  for (i = string.length - 1; i >= 0; i--) {
    if (!string[i].match(/\s/)) {
      break;
    }
  }
  return string.substring(i + 1);
}
function leadingWs(string, segmenter2) {
  if (segmenter2) {
    return leadingAndTrailingWs(string, segmenter2)[0];
  }
  const match = string.match(/^\s*/);
  return match ? match[0] : "";
}
function leadingAndTrailingWs(string, segmenter2) {
  if (!segmenter2) {
    return [leadingWs(string), trailingWs(string)];
  }
  if (segmenter2.resolvedOptions().granularity != "word") {
    throw new Error('The segmenter passed must have a granularity of "word"');
  }
  const segments = segment(string, segmenter2);
  const firstSeg = segments[0];
  const lastSeg = segments[segments.length - 1];
  const head = /\s/.test(firstSeg) ? firstSeg : "";
  const tail = /\s/.test(lastSeg) ? lastSeg : "";
  return [head, tail];
}
var init_string = __esm({
  "projects/pi-extensions/node_modules/diff/libesm/util/string.js"() {
  }
});

// projects/pi-extensions/node_modules/diff/libesm/diff/word.js
function dedupeWhitespaceInChangeObjects(startKeep, deletion, insertion, endKeep, segmenter2) {
  if (deletion && insertion) {
    const [oldWsPrefix, oldWsSuffix] = leadingAndTrailingWs(deletion.value, segmenter2);
    const [newWsPrefix, newWsSuffix] = leadingAndTrailingWs(insertion.value, segmenter2);
    if (startKeep) {
      const commonWsPrefix = longestCommonPrefix(oldWsPrefix, newWsPrefix);
      startKeep.value = replaceSuffix(startKeep.value, newWsPrefix, commonWsPrefix);
      deletion.value = removePrefix(deletion.value, commonWsPrefix);
      insertion.value = removePrefix(insertion.value, commonWsPrefix);
    }
    if (endKeep) {
      const commonWsSuffix = longestCommonSuffix(oldWsSuffix, newWsSuffix);
      endKeep.value = replacePrefix(endKeep.value, newWsSuffix, commonWsSuffix);
      deletion.value = removeSuffix(deletion.value, commonWsSuffix);
      insertion.value = removeSuffix(insertion.value, commonWsSuffix);
    }
  } else if (insertion) {
    if (startKeep) {
      const ws = leadingWs(insertion.value, segmenter2);
      insertion.value = insertion.value.substring(ws.length);
    }
    if (endKeep) {
      const ws = leadingWs(endKeep.value, segmenter2);
      endKeep.value = endKeep.value.substring(ws.length);
    }
  } else if (startKeep && endKeep) {
    const newWsFull = leadingWs(endKeep.value, segmenter2), [delWsStart, delWsEnd] = leadingAndTrailingWs(deletion.value, segmenter2);
    const newWsStart = longestCommonPrefix(newWsFull, delWsStart);
    deletion.value = removePrefix(deletion.value, newWsStart);
    const newWsEnd = longestCommonSuffix(removePrefix(newWsFull, newWsStart), delWsEnd);
    deletion.value = removeSuffix(deletion.value, newWsEnd);
    endKeep.value = replacePrefix(endKeep.value, newWsFull, newWsEnd);
    startKeep.value = replaceSuffix(startKeep.value, newWsFull, newWsFull.slice(0, newWsFull.length - newWsEnd.length));
  } else if (endKeep) {
    const endKeepWsPrefix = leadingWs(endKeep.value, segmenter2);
    const deletionWsSuffix = trailingWs(deletion.value, segmenter2);
    const overlap = maximumOverlap(deletionWsSuffix, endKeepWsPrefix);
    deletion.value = removeSuffix(deletion.value, overlap);
  } else if (startKeep) {
    const startKeepWsSuffix = trailingWs(startKeep.value, segmenter2);
    const deletionWsPrefix = leadingWs(deletion.value, segmenter2);
    const overlap = maximumOverlap(startKeepWsSuffix, deletionWsPrefix);
    deletion.value = removePrefix(deletion.value, overlap);
  }
}
function diffWordsWithSpace(oldStr, newStr, options) {
  return wordsWithSpaceDiff.diff(oldStr, newStr, options);
}
var extendedWordChars, tokenizeIncludingWhitespace, WordDiff, wordDiff, WordsWithSpaceDiff, wordsWithSpaceDiff;
var init_word = __esm({
  "projects/pi-extensions/node_modules/diff/libesm/diff/word.js"() {
    init_base();
    init_string();
    extendedWordChars = "a-zA-Z0-9_\\u{AD}\\u{C0}-\\u{D6}\\u{D8}-\\u{F6}\\u{F8}-\\u{2C6}\\u{2C8}-\\u{2D7}\\u{2DE}-\\u{2FF}\\u{1E00}-\\u{1EFF}";
    tokenizeIncludingWhitespace = new RegExp(`[${extendedWordChars}]+|\\s+|[^${extendedWordChars}]`, "ug");
    WordDiff = class extends Diff {
      equals(left, right, options) {
        if (options.ignoreCase) {
          left = left.toLowerCase();
          right = right.toLowerCase();
        }
        return left.trim() === right.trim();
      }
      tokenize(value, options = {}) {
        let parts;
        if (options.intlSegmenter) {
          const segmenter2 = options.intlSegmenter;
          if (segmenter2.resolvedOptions().granularity != "word") {
            throw new Error('The segmenter passed must have a granularity of "word"');
          }
          parts = segment(value, segmenter2);
        } else {
          parts = value.match(tokenizeIncludingWhitespace) || [];
        }
        const tokens = [];
        let prevPart = null;
        parts.forEach((part) => {
          if (/\s/.test(part)) {
            if (prevPart == null) {
              tokens.push(part);
            } else {
              tokens.push(tokens.pop() + part);
            }
          } else if (prevPart != null && /\s/.test(prevPart)) {
            if (tokens[tokens.length - 1] == prevPart) {
              tokens.push(tokens.pop() + part);
            } else {
              tokens.push(prevPart + part);
            }
          } else {
            tokens.push(part);
          }
          prevPart = part;
        });
        return tokens;
      }
      join(tokens) {
        return tokens.map((token, i) => {
          if (i == 0) {
            return token;
          } else {
            return token.replace(/^\s+/, "");
          }
        }).join("");
      }
      postProcess(changes, options) {
        if (!changes || options.oneChangePerToken) {
          return changes;
        }
        let lastKeep = null;
        let insertion = null;
        let deletion = null;
        changes.forEach((change) => {
          if (change.added) {
            insertion = change;
          } else if (change.removed) {
            deletion = change;
          } else {
            if (insertion || deletion) {
              dedupeWhitespaceInChangeObjects(lastKeep, deletion, insertion, change, options.intlSegmenter);
            }
            lastKeep = change;
            insertion = null;
            deletion = null;
          }
        });
        if (insertion || deletion) {
          dedupeWhitespaceInChangeObjects(lastKeep, deletion, insertion, null, options.intlSegmenter);
        }
        return changes;
      }
    };
    wordDiff = new WordDiff();
    WordsWithSpaceDiff = class extends Diff {
      tokenize(value) {
        const regex = new RegExp(`(\\r?\\n)|[${extendedWordChars}]+|[^\\S\\n\\r]+|[^${extendedWordChars}]`, "ug");
        return value.match(regex) || [];
      }
    };
    wordsWithSpaceDiff = new WordsWithSpaceDiff();
  }
});

// projects/pi-extensions/node_modules/diff/libesm/index.js
var init_libesm = __esm({
  "projects/pi-extensions/node_modules/diff/libesm/index.js"() {
    init_word();
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/terminal-document.ts
import { visibleWidth as visibleWidth3 } from "@earendil-works/pi-tui";
function sanitizeTerminalDocument(value) {
  const normalized = value.replace(/\r\n?/gu, "\n");
  let output = "";
  for (let index = 0; index < normalized.length; ) {
    const codePoint = normalized.codePointAt(index) ?? 0;
    const length = codePoint > 65535 ? 2 : 1;
    if (codePoint === ESC2) {
      index = skipEscSequence2(normalized, index);
      continue;
    }
    if (codePoint === CSI2) {
      index = skipCsi2(normalized, index + length);
      continue;
    }
    if (codePoint === OSC2 || codePoint === DCS2 || codePoint === SOS2 || codePoint === PM2 || codePoint === APC2) {
      index = skipStringSequence2(normalized, index + length, codePoint === OSC2);
      continue;
    }
    if (isBidiControl2(codePoint)) {
      index += length;
      continue;
    }
    if (codePoint === 10 || codePoint === 9) {
      output += String.fromCodePoint(codePoint);
    } else if (isControl2(codePoint)) {
      output += " ";
    } else {
      output += String.fromCodePoint(codePoint);
    }
    index += length;
  }
  return output;
}
function hardWrapTerminalDocument(value, width) {
  if (!Number.isFinite(width) || width <= 0) return [""];
  const safeWidth = Math.max(1, Math.floor(width));
  return sanitizeTerminalDocument(value).split("\n").flatMap((line) => hardWrapLine(expandTabs(line), safeWidth));
}
function expandTabs(line) {
  let column = 0;
  let result = "";
  for (const { segment: segment2 } of graphemeSegmenter.segment(line)) {
    if (segment2 === "	") {
      const count = TAB_SIZE - column % TAB_SIZE;
      result += " ".repeat(count);
      column += count;
      continue;
    }
    result += segment2;
    column += visibleWidth3(segment2);
  }
  return result;
}
function hardWrapLine(line, width) {
  if (line.length === 0) return [""];
  const lines = [];
  let current = "";
  let currentWidth = 0;
  const flush = () => {
    lines.push(current);
    current = "";
    currentWidth = 0;
  };
  for (const { segment: segment2 } of graphemeSegmenter.segment(line)) {
    const segmentWidth = visibleWidth3(segment2);
    if (segmentWidth > width) {
      if (current.length > 0) flush();
      lines.push("?".repeat(width));
      continue;
    }
    if (currentWidth + segmentWidth > width && current.length > 0) flush();
    current += segment2;
    currentWidth += segmentWidth;
  }
  if (current.length > 0 || lines.length === 0) lines.push(current);
  return lines;
}
function skipEscSequence2(value, start) {
  return skipSequence2(value, "escape", start, false);
}
function skipGenericEscSequence2(value, start) {
  let index = start + 1;
  while (index < value.length) {
    const code = value.charCodeAt(index);
    if (code < 32 || code > 47) break;
    index += 1;
  }
  const final = value.charCodeAt(index);
  return final >= 48 && final <= 126 ? index + 1 : start + 1;
}
function skipCsi2(value, start) {
  return skipSequence2(value, "csi", start, false);
}
function skipStringSequence2(value, start, bellTerminates) {
  return skipSequence2(value, "string", start, bellTerminates);
}
function skipSequence2(value, initialKind, start, initialBellTerminates) {
  let kind = initialKind;
  let index = start;
  let bellTerminates = initialBellTerminates;
  while (index < value.length) {
    if (kind === "escape") {
      const introducer = value.charCodeAt(index + 1);
      if (introducer === 91) {
        kind = "csi";
        index += 2;
        continue;
      }
      if (introducer === 93) {
        kind = "string";
        bellTerminates = true;
        index += 2;
        continue;
      }
      if (introducer === 80 || introducer === 88 || introducer === 94 || introducer === 95) {
        kind = "string";
        bellTerminates = false;
        index += 2;
        continue;
      }
      return skipGenericEscSequence2(value, index);
    }
    const code = value.charCodeAt(index);
    if (kind === "string") {
      if (bellTerminates && code === BEL2) return index + 1;
      if (code === ST2) return index + 1;
      if (code === ESC2 && value.charCodeAt(index + 1) === 92) return index + 2;
    }
    const interrupted = introducedSequenceState2(value, index);
    if (interrupted) {
      kind = interrupted.kind;
      index = interrupted.index;
      bellTerminates = interrupted.bellTerminates;
      continue;
    }
    if (kind === "csi" && code >= 64 && code <= 126) return index + 1;
    index += 1;
  }
  return value.length;
}
function introducedSequenceState2(value, start) {
  const introducer = value.charCodeAt(start);
  if (introducer === ESC2) {
    return { kind: "escape", index: start, bellTerminates: false };
  }
  if (introducer === CSI2) {
    return { kind: "csi", index: start + 1, bellTerminates: false };
  }
  if (introducer === OSC2 || introducer === DCS2 || introducer === SOS2 || introducer === PM2 || introducer === APC2) {
    return { kind: "string", index: start + 1, bellTerminates: introducer === OSC2 };
  }
  return void 0;
}
function isControl2(codePoint) {
  return codePoint <= 31 || codePoint >= 127 && codePoint <= 159;
}
function isBidiControl2(codePoint) {
  return codePoint === 1564 || codePoint === 8206 || codePoint === 8207 || codePoint >= 8234 && codePoint <= 8238 || codePoint >= 8294 && codePoint <= 8297;
}
var ESC2, BEL2, CSI2, ST2, OSC2, DCS2, SOS2, PM2, APC2, TAB_SIZE, graphemeSegmenter;
var init_terminal_document = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/terminal-document.ts"() {
    ESC2 = 27;
    BEL2 = 7;
    CSI2 = 155;
    ST2 = 156;
    OSC2 = 157;
    DCS2 = 144;
    SOS2 = 152;
    PM2 = 158;
    APC2 = 159;
    TAB_SIZE = 4;
    graphemeSegmenter = new Intl.Segmenter(void 0, { granularity: "grapheme" });
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/document-sanitization.ts
function sanitizeDocumentText(value) {
  return sanitizeTerminalDocument(String(value));
}
var init_document_sanitization = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/document-sanitization.ts"() {
    init_terminal_document();
  }
});

// projects/pi-extensions/node_modules/grok-mermaid/dist/width-data.js
var WIDTHS;
var init_width_data = __esm({
  "projects/pi-extensions/node_modules/grok-mermaid/dist/width-data.js"() {
    WIDTHS = [
      [0, 172, 1],
      [173, 173, 0],
      [174, 767, 1],
      [768, 879, 0],
      [880, 1154, 1],
      [1155, 1161, 0],
      [1162, 1424, 1],
      [1425, 1469, 0],
      [1470, 1470, 1],
      [1471, 1471, 0],
      [1472, 1472, 1],
      [1473, 1474, 0],
      [1475, 1475, 1],
      [1476, 1477, 0],
      [1478, 1478, 1],
      [1479, 1479, 0],
      [1480, 1540, 1],
      [1541, 1541, 0],
      [1542, 1551, 1],
      [1552, 1562, 0],
      [1563, 1563, 1],
      [1564, 1564, 0],
      [1565, 1610, 1],
      [1611, 1631, 0],
      [1632, 1647, 1],
      [1648, 1648, 0],
      [1649, 1749, 1],
      [1750, 1756, 0],
      [1757, 1758, 1],
      [1759, 1764, 0],
      [1765, 1766, 1],
      [1767, 1768, 0],
      [1769, 1769, 1],
      [1770, 1773, 0],
      [1774, 1806, 1],
      [1807, 1807, 0],
      [1808, 1808, 1],
      [1809, 1809, 0],
      [1810, 1839, 1],
      [1840, 1866, 0],
      [1867, 1957, 1],
      [1958, 1968, 0],
      [1969, 2026, 1],
      [2027, 2035, 0],
      [2036, 2044, 1],
      [2045, 2045, 0],
      [2046, 2069, 1],
      [2070, 2073, 0],
      [2074, 2074, 1],
      [2075, 2083, 0],
      [2084, 2084, 1],
      [2085, 2087, 0],
      [2088, 2088, 1],
      [2089, 2093, 0],
      [2094, 2136, 1],
      [2137, 2139, 0],
      [2140, 2191, 1],
      [2192, 2193, 0],
      [2194, 2199, 1],
      [2200, 2207, 0],
      [2208, 2249, 1],
      [2250, 2306, 0],
      [2307, 2361, 1],
      [2362, 2362, 0],
      [2363, 2363, 1],
      [2364, 2364, 0],
      [2365, 2368, 1],
      [2369, 2376, 0],
      [2377, 2380, 1],
      [2381, 2381, 0],
      [2382, 2384, 1],
      [2385, 2391, 0],
      [2392, 2401, 1],
      [2402, 2403, 0],
      [2404, 2432, 1],
      [2433, 2433, 0],
      [2434, 2491, 1],
      [2492, 2492, 0],
      [2493, 2493, 1],
      [2494, 2494, 0],
      [2495, 2496, 1],
      [2497, 2500, 0],
      [2501, 2508, 1],
      [2509, 2509, 0],
      [2510, 2518, 1],
      [2519, 2519, 0],
      [2520, 2529, 1],
      [2530, 2531, 0],
      [2532, 2557, 1],
      [2558, 2558, 0],
      [2559, 2560, 1],
      [2561, 2562, 0],
      [2563, 2619, 1],
      [2620, 2620, 0],
      [2621, 2624, 1],
      [2625, 2626, 0],
      [2627, 2630, 1],
      [2631, 2632, 0],
      [2633, 2634, 1],
      [2635, 2637, 0],
      [2638, 2640, 1],
      [2641, 2641, 0],
      [2642, 2671, 1],
      [2672, 2673, 0],
      [2674, 2676, 1],
      [2677, 2677, 0],
      [2678, 2688, 1],
      [2689, 2690, 0],
      [2691, 2747, 1],
      [2748, 2748, 0],
      [2749, 2752, 1],
      [2753, 2757, 0],
      [2758, 2758, 1],
      [2759, 2760, 0],
      [2761, 2764, 1],
      [2765, 2765, 0],
      [2766, 2785, 1],
      [2786, 2787, 0],
      [2788, 2809, 1],
      [2810, 2815, 0],
      [2816, 2816, 1],
      [2817, 2817, 0],
      [2818, 2875, 1],
      [2876, 2876, 0],
      [2877, 2877, 1],
      [2878, 2879, 0],
      [2880, 2880, 1],
      [2881, 2884, 0],
      [2885, 2892, 1],
      [2893, 2893, 0],
      [2894, 2900, 1],
      [2901, 2903, 0],
      [2904, 2913, 1],
      [2914, 2915, 0],
      [2916, 2945, 1],
      [2946, 2946, 0],
      [2947, 3005, 1],
      [3006, 3006, 0],
      [3007, 3007, 1],
      [3008, 3008, 0],
      [3009, 3020, 1],
      [3021, 3021, 0],
      [3022, 3030, 1],
      [3031, 3031, 0],
      [3032, 3071, 1],
      [3072, 3072, 0],
      [3073, 3075, 1],
      [3076, 3076, 0],
      [3077, 3131, 1],
      [3132, 3132, 0],
      [3133, 3133, 1],
      [3134, 3136, 0],
      [3137, 3141, 1],
      [3142, 3144, 0],
      [3145, 3145, 1],
      [3146, 3149, 0],
      [3150, 3156, 1],
      [3157, 3158, 0],
      [3159, 3169, 1],
      [3170, 3171, 0],
      [3172, 3200, 1],
      [3201, 3201, 0],
      [3202, 3259, 1],
      [3260, 3260, 0],
      [3261, 3262, 1],
      [3263, 3264, 0],
      [3265, 3265, 1],
      [3266, 3266, 0],
      [3267, 3269, 1],
      [3270, 3272, 0],
      [3273, 3273, 1],
      [3274, 3277, 0],
      [3278, 3284, 1],
      [3285, 3286, 0],
      [3287, 3297, 1],
      [3298, 3299, 0],
      [3300, 3327, 1],
      [3328, 3329, 0],
      [3330, 3386, 1],
      [3387, 3388, 0],
      [3389, 3389, 1],
      [3390, 3390, 0],
      [3391, 3392, 1],
      [3393, 3396, 0],
      [3397, 3404, 1],
      [3405, 3406, 0],
      [3407, 3414, 1],
      [3415, 3415, 0],
      [3416, 3425, 1],
      [3426, 3427, 0],
      [3428, 3456, 1],
      [3457, 3457, 0],
      [3458, 3529, 1],
      [3530, 3530, 0],
      [3531, 3534, 1],
      [3535, 3535, 0],
      [3536, 3537, 1],
      [3538, 3540, 0],
      [3541, 3541, 1],
      [3542, 3542, 0],
      [3543, 3550, 1],
      [3551, 3551, 0],
      [3552, 3632, 1],
      [3633, 3633, 0],
      [3634, 3635, 1],
      [3636, 3642, 0],
      [3643, 3654, 1],
      [3655, 3662, 0],
      [3663, 3760, 1],
      [3761, 3761, 0],
      [3762, 3763, 1],
      [3764, 3772, 0],
      [3773, 3783, 1],
      [3784, 3790, 0],
      [3791, 3863, 1],
      [3864, 3865, 0],
      [3866, 3892, 1],
      [3893, 3893, 0],
      [3894, 3894, 1],
      [3895, 3895, 0],
      [3896, 3896, 1],
      [3897, 3897, 0],
      [3898, 3952, 1],
      [3953, 3966, 0],
      [3967, 3967, 1],
      [3968, 3972, 0],
      [3973, 3973, 1],
      [3974, 3975, 0],
      [3976, 3980, 1],
      [3981, 3991, 0],
      [3992, 3992, 1],
      [3993, 4028, 0],
      [4029, 4037, 1],
      [4038, 4038, 0],
      [4039, 4140, 1],
      [4141, 4144, 0],
      [4145, 4145, 1],
      [4146, 4151, 0],
      [4152, 4152, 1],
      [4153, 4154, 0],
      [4155, 4156, 1],
      [4157, 4158, 0],
      [4159, 4183, 1],
      [4184, 4185, 0],
      [4186, 4189, 1],
      [4190, 4192, 0],
      [4193, 4208, 1],
      [4209, 4212, 0],
      [4213, 4225, 1],
      [4226, 4226, 0],
      [4227, 4228, 1],
      [4229, 4230, 0],
      [4231, 4236, 1],
      [4237, 4237, 0],
      [4238, 4252, 1],
      [4253, 4253, 0],
      [4254, 4351, 1],
      [4352, 4447, 2],
      [4448, 4607, 0],
      [4608, 4956, 1],
      [4957, 4959, 0],
      [4960, 5905, 1],
      [5906, 5908, 0],
      [5909, 5937, 1],
      [5938, 5939, 0],
      [5940, 5969, 1],
      [5970, 5971, 0],
      [5972, 6001, 1],
      [6002, 6003, 0],
      [6004, 6051, 1],
      [6052, 6052, 2],
      [6053, 6067, 1],
      [6068, 6069, 0],
      [6070, 6070, 1],
      [6071, 6077, 0],
      [6078, 6085, 1],
      [6086, 6086, 0],
      [6087, 6088, 1],
      [6089, 6099, 0],
      [6100, 6103, 1],
      [6104, 6104, 3],
      [6105, 6108, 1],
      [6109, 6109, 0],
      [6110, 6154, 1],
      [6155, 6159, 0],
      [6160, 6276, 1],
      [6277, 6278, 0],
      [6279, 6312, 1],
      [6313, 6313, 0],
      [6314, 6431, 1],
      [6432, 6434, 0],
      [6435, 6438, 1],
      [6439, 6440, 0],
      [6441, 6449, 1],
      [6450, 6450, 0],
      [6451, 6456, 1],
      [6457, 6459, 0],
      [6460, 6678, 1],
      [6679, 6680, 0],
      [6681, 6682, 1],
      [6683, 6683, 0],
      [6684, 6741, 1],
      [6742, 6742, 0],
      [6743, 6743, 1],
      [6744, 6750, 0],
      [6751, 6751, 1],
      [6752, 6752, 0],
      [6753, 6753, 1],
      [6754, 6754, 0],
      [6755, 6756, 1],
      [6757, 6764, 0],
      [6765, 6770, 1],
      [6771, 6780, 0],
      [6781, 6782, 1],
      [6783, 6783, 0],
      [6784, 6831, 1],
      [6832, 6862, 0],
      [6863, 6911, 1],
      [6912, 6915, 0],
      [6916, 6963, 1],
      [6964, 6973, 0],
      [6974, 6977, 1],
      [6978, 6979, 0],
      [6980, 7018, 1],
      [7019, 7027, 0],
      [7028, 7039, 1],
      [7040, 7041, 0],
      [7042, 7073, 1],
      [7074, 7077, 0],
      [7078, 7079, 1],
      [7080, 7081, 0],
      [7082, 7082, 1],
      [7083, 7085, 0],
      [7086, 7141, 1],
      [7142, 7142, 0],
      [7143, 7143, 1],
      [7144, 7145, 0],
      [7146, 7148, 1],
      [7149, 7149, 0],
      [7150, 7150, 1],
      [7151, 7153, 0],
      [7154, 7211, 1],
      [7212, 7219, 0],
      [7220, 7221, 1],
      [7222, 7223, 0],
      [7224, 7375, 1],
      [7376, 7378, 0],
      [7379, 7379, 1],
      [7380, 7392, 0],
      [7393, 7393, 1],
      [7394, 7400, 0],
      [7401, 7404, 1],
      [7405, 7405, 0],
      [7406, 7411, 1],
      [7412, 7412, 0],
      [7413, 7415, 1],
      [7416, 7417, 0],
      [7418, 7615, 1],
      [7616, 7679, 0],
      [7680, 8202, 1],
      [8203, 8207, 0],
      [8208, 8233, 1],
      [8234, 8238, 0],
      [8239, 8287, 1],
      [8288, 8303, 0],
      [8304, 8399, 1],
      [8400, 8432, 0],
      [8433, 8985, 1],
      [8986, 8987, 2],
      [8988, 9e3, 1],
      [9001, 9002, 2],
      [9003, 9192, 1],
      [9193, 9196, 2],
      [9197, 9199, 1],
      [9200, 9200, 2],
      [9201, 9202, 1],
      [9203, 9203, 2],
      [9204, 9724, 1],
      [9725, 9726, 2],
      [9727, 9747, 1],
      [9748, 9749, 2],
      [9750, 9799, 1],
      [9800, 9811, 2],
      [9812, 9854, 1],
      [9855, 9855, 2],
      [9856, 9874, 1],
      [9875, 9875, 2],
      [9876, 9888, 1],
      [9889, 9889, 2],
      [9890, 9897, 1],
      [9898, 9899, 2],
      [9900, 9916, 1],
      [9917, 9918, 2],
      [9919, 9923, 1],
      [9924, 9925, 2],
      [9926, 9933, 1],
      [9934, 9934, 2],
      [9935, 9939, 1],
      [9940, 9940, 2],
      [9941, 9961, 1],
      [9962, 9962, 2],
      [9963, 9969, 1],
      [9970, 9971, 2],
      [9972, 9972, 1],
      [9973, 9973, 2],
      [9974, 9977, 1],
      [9978, 9978, 2],
      [9979, 9980, 1],
      [9981, 9981, 2],
      [9982, 9988, 1],
      [9989, 9989, 2],
      [9990, 9993, 1],
      [9994, 9995, 2],
      [9996, 10023, 1],
      [10024, 10024, 2],
      [10025, 10059, 1],
      [10060, 10060, 2],
      [10061, 10061, 1],
      [10062, 10062, 2],
      [10063, 10066, 1],
      [10067, 10069, 2],
      [10070, 10070, 1],
      [10071, 10071, 2],
      [10072, 10132, 1],
      [10133, 10135, 2],
      [10136, 10159, 1],
      [10160, 10160, 2],
      [10161, 10174, 1],
      [10175, 10175, 2],
      [10176, 11034, 1],
      [11035, 11036, 2],
      [11037, 11087, 1],
      [11088, 11088, 2],
      [11089, 11092, 1],
      [11093, 11093, 2],
      [11094, 11502, 1],
      [11503, 11505, 0],
      [11506, 11743, 1],
      [11744, 11775, 0],
      [11776, 11903, 1],
      [11904, 11929, 2],
      [11930, 11930, 1],
      [11931, 12019, 2],
      [12020, 12031, 1],
      [12032, 12245, 2],
      [12246, 12271, 1],
      [12272, 12329, 2],
      [12330, 12335, 0],
      [12336, 12350, 2],
      [12351, 12352, 1],
      [12353, 12438, 2],
      [12439, 12440, 1],
      [12441, 12442, 0],
      [12443, 12543, 2],
      [12544, 12548, 1],
      [12549, 12591, 2],
      [12592, 12592, 1],
      [12593, 12643, 2],
      [12644, 12644, 0],
      [12645, 12686, 2],
      [12687, 12687, 1],
      [12688, 12771, 2],
      [12772, 12782, 1],
      [12783, 12830, 2],
      [12831, 12831, 1],
      [12832, 12871, 2],
      [12872, 12879, 1],
      [12880, 19903, 2],
      [19904, 19967, 1],
      [19968, 42124, 2],
      [42125, 42127, 1],
      [42128, 42182, 2],
      [42183, 42606, 1],
      [42607, 42610, 0],
      [42611, 42611, 1],
      [42612, 42621, 0],
      [42622, 42653, 1],
      [42654, 42655, 0],
      [42656, 42735, 1],
      [42736, 42737, 0],
      [42738, 43009, 1],
      [43010, 43010, 0],
      [43011, 43013, 1],
      [43014, 43014, 0],
      [43015, 43018, 1],
      [43019, 43019, 0],
      [43020, 43044, 1],
      [43045, 43046, 0],
      [43047, 43051, 1],
      [43052, 43052, 0],
      [43053, 43203, 1],
      [43204, 43205, 0],
      [43206, 43231, 1],
      [43232, 43249, 0],
      [43250, 43257, 1],
      [43258, 43258, 0],
      [43259, 43262, 1],
      [43263, 43263, 0],
      [43264, 43301, 1],
      [43302, 43309, 0],
      [43310, 43334, 1],
      [43335, 43345, 0],
      [43346, 43359, 1],
      [43360, 43388, 2],
      [43389, 43391, 1],
      [43392, 43394, 0],
      [43395, 43442, 1],
      [43443, 43443, 0],
      [43444, 43445, 1],
      [43446, 43449, 0],
      [43450, 43451, 1],
      [43452, 43453, 0],
      [43454, 43492, 1],
      [43493, 43493, 0],
      [43494, 43560, 1],
      [43561, 43566, 0],
      [43567, 43568, 1],
      [43569, 43570, 0],
      [43571, 43572, 1],
      [43573, 43574, 0],
      [43575, 43586, 1],
      [43587, 43587, 0],
      [43588, 43595, 1],
      [43596, 43596, 0],
      [43597, 43643, 1],
      [43644, 43644, 0],
      [43645, 43695, 1],
      [43696, 43696, 0],
      [43697, 43697, 1],
      [43698, 43700, 0],
      [43701, 43702, 1],
      [43703, 43704, 0],
      [43705, 43709, 1],
      [43710, 43711, 0],
      [43712, 43712, 1],
      [43713, 43713, 0],
      [43714, 43755, 1],
      [43756, 43757, 0],
      [43758, 43765, 1],
      [43766, 43766, 0],
      [43767, 44004, 1],
      [44005, 44005, 0],
      [44006, 44007, 1],
      [44008, 44008, 0],
      [44009, 44012, 1],
      [44013, 44013, 0],
      [44014, 44031, 1],
      [44032, 55203, 2],
      [55204, 55215, 1],
      [55216, 55238, 0],
      [55239, 55242, 1],
      [55243, 55291, 0],
      [55292, 63743, 1],
      [63744, 64255, 2],
      [64256, 64285, 1],
      [64286, 64286, 0],
      [64287, 65023, 1],
      [65024, 65039, 0],
      [65040, 65049, 2],
      [65050, 65055, 1],
      [65056, 65071, 0],
      [65072, 65106, 2],
      [65107, 65107, 1],
      [65108, 65126, 2],
      [65127, 65127, 1],
      [65128, 65131, 2],
      [65132, 65278, 1],
      [65279, 65279, 0],
      [65280, 65280, 1],
      [65281, 65376, 2],
      [65377, 65437, 1],
      [65438, 65440, 0],
      [65441, 65503, 1],
      [65504, 65510, 2],
      [65511, 65519, 1],
      [65520, 65528, 0],
      [65529, 66044, 1],
      [66045, 66045, 0],
      [66046, 66271, 1],
      [66272, 66272, 0],
      [66273, 66421, 1],
      [66422, 66426, 0],
      [66427, 68096, 1],
      [68097, 68099, 0],
      [68100, 68100, 1],
      [68101, 68102, 0],
      [68103, 68107, 1],
      [68108, 68111, 0],
      [68112, 68151, 1],
      [68152, 68154, 0],
      [68155, 68158, 1],
      [68159, 68159, 0],
      [68160, 68324, 1],
      [68325, 68326, 0],
      [68327, 68899, 1],
      [68900, 68903, 0],
      [68904, 69290, 1],
      [69291, 69292, 0],
      [69293, 69372, 1],
      [69373, 69375, 0],
      [69376, 69445, 1],
      [69446, 69456, 0],
      [69457, 69505, 1],
      [69506, 69509, 0],
      [69510, 69632, 1],
      [69633, 69633, 0],
      [69634, 69687, 1],
      [69688, 69702, 0],
      [69703, 69743, 1],
      [69744, 69744, 0],
      [69745, 69746, 1],
      [69747, 69748, 0],
      [69749, 69758, 1],
      [69759, 69761, 0],
      [69762, 69810, 1],
      [69811, 69814, 0],
      [69815, 69816, 1],
      [69817, 69818, 0],
      [69819, 69825, 1],
      [69826, 69826, 0],
      [69827, 69887, 1],
      [69888, 69890, 0],
      [69891, 69926, 1],
      [69927, 69931, 0],
      [69932, 69932, 1],
      [69933, 69940, 0],
      [69941, 70002, 1],
      [70003, 70003, 0],
      [70004, 70015, 1],
      [70016, 70017, 0],
      [70018, 70069, 1],
      [70070, 70078, 0],
      [70079, 70081, 1],
      [70082, 70083, 0],
      [70084, 70088, 1],
      [70089, 70092, 0],
      [70093, 70094, 1],
      [70095, 70095, 0],
      [70096, 70190, 1],
      [70191, 70193, 0],
      [70194, 70195, 1],
      [70196, 70196, 0],
      [70197, 70197, 1],
      [70198, 70199, 0],
      [70200, 70205, 1],
      [70206, 70206, 0],
      [70207, 70208, 1],
      [70209, 70209, 0],
      [70210, 70366, 1],
      [70367, 70367, 0],
      [70368, 70370, 1],
      [70371, 70378, 0],
      [70379, 70399, 1],
      [70400, 70401, 0],
      [70402, 70458, 1],
      [70459, 70460, 0],
      [70461, 70461, 1],
      [70462, 70462, 0],
      [70463, 70463, 1],
      [70464, 70464, 0],
      [70465, 70486, 1],
      [70487, 70487, 0],
      [70488, 70501, 1],
      [70502, 70508, 0],
      [70509, 70511, 1],
      [70512, 70516, 0],
      [70517, 70711, 1],
      [70712, 70719, 0],
      [70720, 70721, 1],
      [70722, 70724, 0],
      [70725, 70725, 1],
      [70726, 70726, 0],
      [70727, 70749, 1],
      [70750, 70750, 0],
      [70751, 70831, 1],
      [70832, 70832, 0],
      [70833, 70834, 1],
      [70835, 70840, 0],
      [70841, 70841, 1],
      [70842, 70842, 0],
      [70843, 70844, 1],
      [70845, 70845, 0],
      [70846, 70846, 1],
      [70847, 70848, 0],
      [70849, 70849, 1],
      [70850, 70851, 0],
      [70852, 71086, 1],
      [71087, 71087, 0],
      [71088, 71089, 1],
      [71090, 71093, 0],
      [71094, 71099, 1],
      [71100, 71101, 0],
      [71102, 71102, 1],
      [71103, 71104, 0],
      [71105, 71131, 1],
      [71132, 71133, 0],
      [71134, 71218, 1],
      [71219, 71226, 0],
      [71227, 71228, 1],
      [71229, 71229, 0],
      [71230, 71230, 1],
      [71231, 71232, 0],
      [71233, 71338, 1],
      [71339, 71339, 0],
      [71340, 71340, 1],
      [71341, 71341, 0],
      [71342, 71343, 1],
      [71344, 71349, 0],
      [71350, 71350, 1],
      [71351, 71351, 0],
      [71352, 71452, 1],
      [71453, 71455, 0],
      [71456, 71457, 1],
      [71458, 71461, 0],
      [71462, 71462, 1],
      [71463, 71467, 0],
      [71468, 71726, 1],
      [71727, 71735, 0],
      [71736, 71736, 1],
      [71737, 71738, 0],
      [71739, 71983, 1],
      [71984, 71984, 0],
      [71985, 71994, 1],
      [71995, 71996, 0],
      [71997, 71997, 1],
      [71998, 71999, 0],
      [72e3, 72e3, 1],
      [72001, 72001, 0],
      [72002, 72002, 1],
      [72003, 72003, 0],
      [72004, 72147, 1],
      [72148, 72151, 0],
      [72152, 72153, 1],
      [72154, 72155, 0],
      [72156, 72159, 1],
      [72160, 72160, 0],
      [72161, 72192, 1],
      [72193, 72202, 0],
      [72203, 72242, 1],
      [72243, 72248, 0],
      [72249, 72249, 1],
      [72250, 72254, 0],
      [72255, 72262, 1],
      [72263, 72263, 0],
      [72264, 72272, 1],
      [72273, 72278, 0],
      [72279, 72280, 1],
      [72281, 72283, 0],
      [72284, 72323, 1],
      [72324, 72342, 0],
      [72343, 72343, 1],
      [72344, 72345, 0],
      [72346, 72751, 1],
      [72752, 72758, 0],
      [72759, 72759, 1],
      [72760, 72765, 0],
      [72766, 72766, 1],
      [72767, 72767, 0],
      [72768, 72849, 1],
      [72850, 72871, 0],
      [72872, 72873, 1],
      [72874, 72880, 0],
      [72881, 72881, 1],
      [72882, 72883, 0],
      [72884, 72884, 1],
      [72885, 72886, 0],
      [72887, 73008, 1],
      [73009, 73014, 0],
      [73015, 73017, 1],
      [73018, 73018, 0],
      [73019, 73019, 1],
      [73020, 73021, 0],
      [73022, 73022, 1],
      [73023, 73031, 0],
      [73032, 73103, 1],
      [73104, 73105, 0],
      [73106, 73108, 1],
      [73109, 73109, 0],
      [73110, 73110, 1],
      [73111, 73111, 0],
      [73112, 73458, 1],
      [73459, 73460, 0],
      [73461, 73471, 1],
      [73472, 73474, 0],
      [73475, 73525, 1],
      [73526, 73530, 0],
      [73531, 73535, 1],
      [73536, 73536, 0],
      [73537, 73537, 1],
      [73538, 73538, 0],
      [73539, 78911, 1],
      [78912, 78912, 0],
      [78913, 78918, 1],
      [78919, 78933, 0],
      [78934, 92911, 1],
      [92912, 92916, 0],
      [92917, 92975, 1],
      [92976, 92982, 0],
      [92983, 94030, 1],
      [94031, 94031, 0],
      [94032, 94094, 1],
      [94095, 94098, 0],
      [94099, 94175, 1],
      [94176, 94179, 2],
      [94180, 94180, 0],
      [94181, 94191, 1],
      [94192, 94193, 2],
      [94194, 94207, 1],
      [94208, 100343, 2],
      [100344, 100351, 1],
      [100352, 101589, 2],
      [101590, 101631, 1],
      [101632, 101640, 2],
      [101641, 110575, 1],
      [110576, 110579, 2],
      [110580, 110580, 1],
      [110581, 110587, 2],
      [110588, 110588, 1],
      [110589, 110590, 2],
      [110591, 110591, 1],
      [110592, 110882, 2],
      [110883, 110897, 1],
      [110898, 110898, 2],
      [110899, 110927, 1],
      [110928, 110930, 2],
      [110931, 110932, 1],
      [110933, 110933, 2],
      [110934, 110947, 1],
      [110948, 110951, 2],
      [110952, 110959, 1],
      [110960, 111355, 2],
      [111356, 113820, 1],
      [113821, 113822, 0],
      [113823, 113823, 1],
      [113824, 113827, 0],
      [113828, 118527, 1],
      [118528, 118573, 0],
      [118574, 118575, 1],
      [118576, 118598, 0],
      [118599, 119140, 1],
      [119141, 119141, 0],
      [119142, 119142, 1],
      [119143, 119145, 0],
      [119146, 119149, 1],
      [119150, 119170, 0],
      [119171, 119172, 1],
      [119173, 119179, 0],
      [119180, 119209, 1],
      [119210, 119213, 0],
      [119214, 119361, 1],
      [119362, 119364, 0],
      [119365, 121343, 1],
      [121344, 121398, 0],
      [121399, 121402, 1],
      [121403, 121452, 0],
      [121453, 121460, 1],
      [121461, 121461, 0],
      [121462, 121475, 1],
      [121476, 121476, 0],
      [121477, 121498, 1],
      [121499, 121503, 0],
      [121504, 121504, 1],
      [121505, 121519, 0],
      [121520, 122879, 1],
      [122880, 122886, 0],
      [122887, 122887, 1],
      [122888, 122904, 0],
      [122905, 122906, 1],
      [122907, 122913, 0],
      [122914, 122914, 1],
      [122915, 122916, 0],
      [122917, 122917, 1],
      [122918, 122922, 0],
      [122923, 123022, 1],
      [123023, 123023, 0],
      [123024, 123183, 1],
      [123184, 123190, 0],
      [123191, 123565, 1],
      [123566, 123566, 0],
      [123567, 123627, 1],
      [123628, 123631, 0],
      [123632, 124139, 1],
      [124140, 124143, 0],
      [124144, 125135, 1],
      [125136, 125142, 0],
      [125143, 125251, 1],
      [125252, 125258, 0],
      [125259, 126979, 1],
      [126980, 126980, 2],
      [126981, 127182, 1],
      [127183, 127183, 2],
      [127184, 127373, 1],
      [127374, 127374, 2],
      [127375, 127376, 1],
      [127377, 127386, 2],
      [127387, 127487, 1],
      [127488, 127490, 2],
      [127491, 127503, 1],
      [127504, 127547, 2],
      [127548, 127551, 1],
      [127552, 127560, 2],
      [127561, 127567, 1],
      [127568, 127569, 2],
      [127570, 127583, 1],
      [127584, 127589, 2],
      [127590, 127743, 1],
      [127744, 127776, 2],
      [127777, 127788, 1],
      [127789, 127797, 2],
      [127798, 127798, 1],
      [127799, 127868, 2],
      [127869, 127869, 1],
      [127870, 127891, 2],
      [127892, 127903, 1],
      [127904, 127946, 2],
      [127947, 127950, 1],
      [127951, 127955, 2],
      [127956, 127967, 1],
      [127968, 127984, 2],
      [127985, 127987, 1],
      [127988, 127988, 2],
      [127989, 127991, 1],
      [127992, 128062, 2],
      [128063, 128063, 1],
      [128064, 128064, 2],
      [128065, 128065, 1],
      [128066, 128252, 2],
      [128253, 128254, 1],
      [128255, 128317, 2],
      [128318, 128330, 1],
      [128331, 128334, 2],
      [128335, 128335, 1],
      [128336, 128359, 2],
      [128360, 128377, 1],
      [128378, 128378, 2],
      [128379, 128404, 1],
      [128405, 128406, 2],
      [128407, 128419, 1],
      [128420, 128420, 2],
      [128421, 128506, 1],
      [128507, 128591, 2],
      [128592, 128639, 1],
      [128640, 128709, 2],
      [128710, 128715, 1],
      [128716, 128716, 2],
      [128717, 128719, 1],
      [128720, 128722, 2],
      [128723, 128724, 1],
      [128725, 128727, 2],
      [128728, 128731, 1],
      [128732, 128735, 2],
      [128736, 128746, 1],
      [128747, 128748, 2],
      [128749, 128755, 1],
      [128756, 128764, 2],
      [128765, 128991, 1],
      [128992, 129003, 2],
      [129004, 129007, 1],
      [129008, 129008, 2],
      [129009, 129291, 1],
      [129292, 129338, 2],
      [129339, 129339, 1],
      [129340, 129349, 2],
      [129350, 129350, 1],
      [129351, 129535, 2],
      [129536, 129647, 1],
      [129648, 129660, 2],
      [129661, 129663, 1],
      [129664, 129672, 2],
      [129673, 129679, 1],
      [129680, 129725, 2],
      [129726, 129726, 1],
      [129727, 129733, 2],
      [129734, 129741, 1],
      [129742, 129755, 2],
      [129756, 129759, 1],
      [129760, 129768, 2],
      [129769, 129775, 1],
      [129776, 129784, 2],
      [129785, 131071, 1],
      [131072, 196605, 2],
      [196606, 196607, 1],
      [196608, 262141, 2],
      [262142, 917503, 1],
      [917504, 921599, 0],
      [921600, 1114111, 1]
    ];
  }
});

// projects/pi-extensions/node_modules/grok-mermaid/dist/width.js
function codePointWidth(cp) {
  let lo = 0;
  let hi = WIDTHS.length - 1;
  while (lo <= hi) {
    const mid = lo + hi >> 1;
    const run = WIDTHS[mid];
    if (cp < run[0])
      hi = mid - 1;
    else if (cp > run[1])
      lo = mid + 1;
    else
      return run[2];
  }
  return 1;
}
function clusterWidth(cluster) {
  let w = 0;
  let vs16 = false;
  let regional = 0;
  for (const ch of cluster) {
    const cp = ch.codePointAt(0);
    if (cp === VS16)
      vs16 = true;
    if (isRegionalIndicator(cp))
      regional++;
    const cw = codePointWidth(cp);
    if (cw > w)
      w = cw;
  }
  return vs16 || regional >= 2 ? 2 : w;
}
function* measured(s) {
  for (const { segment: segment2 } of segmenter.segment(s))
    yield [segment2, clusterWidth(segment2)];
}
function stringWidth(s) {
  let w = 0;
  for (const { segment: segment2 } of segmenter.segment(s))
    w += clusterWidth(segment2);
  return w;
}
var segmenter, VS16, isRegionalIndicator;
var init_width = __esm({
  "projects/pi-extensions/node_modules/grok-mermaid/dist/width.js"() {
    init_width_data();
    segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
    VS16 = 65039;
    isRegionalIndicator = (cp) => cp >= 127462 && cp <= 127487;
  }
});

// projects/pi-extensions/node_modules/grok-mermaid/dist/labels.js
function srcLines(src) {
  const out = src.split("\n").map((l) => l.endsWith("\r") ? l.slice(0, -1) : l);
  if (out.length > 0 && out[out.length - 1] === "")
    out.pop();
  return out;
}
function decodeEntityBody(body) {
  const named = NAMED_ENTITIES[body];
  if (named !== void 0)
    return named;
  if (!body.startsWith("#"))
    return null;
  const num = body.slice(1);
  const hex = /^[xX]/.test(num);
  const digits = hex ? num.slice(1) : num;
  if (!(hex ? /^[0-9a-fA-F]+$/ : /^[0-9]+$/).test(digits))
    return null;
  const code = Number.parseInt(digits, hex ? 16 : 10);
  if (code > 1114111 || code >= 55296 && code <= 57343)
    return null;
  if (code < 32 || code >= 127 && code <= 159)
    return null;
  return String.fromCodePoint(code);
}
function decodeHtmlEntities(s) {
  if (!s.includes("&"))
    return s;
  const chars = [...s];
  let out = "";
  let i = 0;
  while (i < chars.length) {
    if (chars[i] !== "&") {
      out += chars[i];
      i++;
      continue;
    }
    const hi = Math.min(i + 1 + ENTITY_LOOKAHEAD, chars.length);
    let semi = -1;
    for (let j = i + 1; j < hi; j++) {
      if (chars[j] === ";") {
        semi = j;
        break;
      }
    }
    const decoded = semi === -1 ? null : decodeEntityBody(chars.slice(i + 1, semi).join(""));
    if (decoded === null) {
      out += "&";
      i++;
    } else {
      out += decoded;
      i = semi + 1;
    }
  }
  return out;
}
function stripMarkdown(s) {
  const noCode = [...s].filter((c) => c !== "`").join("");
  const noStrong = noCode.replaceAll("**", "").replaceAll("__", "");
  const chars = [...noStrong];
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const inWord = i > 0 && isAlphanumeric(chars[i - 1]) && chars[i + 1] !== void 0 && isAlphanumeric(chars[i + 1]);
    if ((c === "*" || c === "_") && !inWord)
      continue;
    out += c;
  }
  return out.trim();
}
function htmlTagAt(chars, start) {
  let i = start + 1;
  if (chars[i] === "/")
    i++;
  const nameStart = i;
  while (i < chars.length && /^[0-9A-Za-z]$/.test(chars[i]))
    i++;
  if (i === nameStart)
    return null;
  const name = chars.slice(nameStart, i).join("");
  while (i < chars.length && chars[i] !== ">") {
    if (chars[i] === "<")
      return null;
    i++;
  }
  return chars[i] === ">" ? { name, end: i + 1 } : null;
}
function stripHtmlTags(s) {
  const chars = [...s];
  let out = "";
  let i = 0;
  while (i < chars.length) {
    if (chars[i] === "<") {
      const tag = htmlTagAt(chars, i);
      if (tag) {
        const lower = tag.name.toLowerCase();
        if (lower === "br") {
          out += " ";
          i = tag.end;
          continue;
        }
        if (HTML_FORMAT_TAGS.has(lower)) {
          i = tag.end;
          continue;
        }
      }
    }
    out += chars[i];
    i++;
  }
  return out;
}
function unwrap(s, open2, close) {
  return s.length >= open2.length + close.length && s.startsWith(open2) && s.endsWith(close) ? s.slice(open2.length, s.length - close.length) : null;
}
function cleanLabel(raw) {
  const trimmed = stripHtmlTags(raw.trim()).trim();
  const unquoted = (unwrap(trimmed, '"', '"') ?? unwrap(trimmed, "'", "'") ?? trimmed).trim();
  const md = unwrap(unquoted, "`", "`");
  return decodeHtmlEntities(md === null ? unquoted : stripMarkdown(md.trim()));
}
function lastBreak(s) {
  let best = -1;
  for (const c of LABEL_BREAK_CHARS)
    best = Math.max(best, s.lastIndexOf(c));
  return best;
}
function wrapLabel(label, width, maxLines) {
  width = Math.max(1, width);
  const lines = [];
  let cur = "";
  let curW = 0;
  for (const word of label.split(/\s+/).filter((w) => w !== "")) {
    const ww = stringWidth(word);
    if (ww > width) {
      if (cur !== "") {
        lines.push(cur);
        cur = "";
      }
      let chunk = "";
      let chunkW = 0;
      for (const [ch, cw] of measured(word)) {
        if (chunkW + cw > width && chunk !== "") {
          const p = lastBreak(chunk);
          const carry = p === -1 ? "" : chunk.slice(p + 1);
          lines.push(p === -1 ? chunk : chunk.slice(0, p + 1));
          chunk = carry;
          chunkW = stringWidth(carry);
        }
        chunk += ch;
        chunkW += cw;
      }
      cur = chunk;
      curW = chunkW;
    } else if (cur === "") {
      cur = word;
      curW = ww;
    } else if (curW + 1 + ww <= width) {
      cur += ` ${word}`;
      curW += 1 + ww;
    } else {
      lines.push(cur);
      cur = word;
      curW = ww;
    }
  }
  if (cur !== "")
    lines.push(cur);
  if (lines.length === 0)
    lines.push("");
  if (lines.length > maxLines) {
    lines.length = maxLines;
    const target = Math.max(1, width - 1);
    let s = "";
    let sw = 0;
    for (const [ch, cw] of measured(lines[lines.length - 1])) {
      if (sw + cw > target)
        break;
      s += ch;
      sw += cw;
    }
    lines[lines.length - 1] = `${s}\u2026`;
  }
  return lines;
}
function fitLabel(label, inner) {
  if (stringWidth(label) <= inner)
    return label;
  let out = "";
  let used = 0;
  for (const [c, cw] of measured(label)) {
    if (used + cw + 1 > inner)
      break;
    out += c;
    used += cw;
  }
  return `${out}\u2026`;
}
var WRAP_WIDTH, MAX_LINES, MAX_LABEL, LABEL_BREAK_CHARS, asciiLower, asciiUpper, CONTROLS, stripControls, ALNUM, isAlphanumeric, isIdChar, ENTITY_LOOKAHEAD, NAMED_ENTITIES, HTML_FORMAT_TAGS;
var init_labels = __esm({
  "projects/pi-extensions/node_modules/grok-mermaid/dist/labels.js"() {
    init_width();
    WRAP_WIDTH = 24;
    MAX_LINES = 4;
    MAX_LABEL = 28;
    LABEL_BREAK_CHARS = ["_", "-", ".", "/"];
    asciiLower = (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
    asciiUpper = (s) => s.replace(/[a-z]/g, (c) => c.toUpperCase());
    CONTROLS = /[\0-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g;
    stripControls = (src) => src.replace(CONTROLS, "");
    ALNUM = /[\p{Alphabetic}\p{N}]/u;
    isAlphanumeric = (c) => ALNUM.test(c);
    isIdChar = (c) => isAlphanumeric(c) || c === "_";
    ENTITY_LOOKAHEAD = 10;
    NAMED_ENTITIES = {
      lt: "<",
      gt: ">",
      amp: "&",
      quot: '"',
      apos: "'"
    };
    HTML_FORMAT_TAGS = /* @__PURE__ */ new Set([
      "b",
      "strong",
      "i",
      "em",
      "u",
      "s",
      "strike",
      "del",
      "ins",
      "mark",
      "small",
      "big",
      "sub",
      "sup",
      "code",
      "kbd",
      "samp",
      "var",
      "tt",
      "span",
      "font",
      "q",
      "abbr",
      "cite",
      "pre"
    ]);
  }
});

// projects/pi-extensions/node_modules/grok-mermaid/dist/canvas.js
function reverseSlice(arr, start, end) {
  for (let i = start, j = end - 1; i < j; i++, j--) {
    ;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}
function drawText(canvas, text, x, y, cls) {
  let cur = x;
  for (const [cluster, cw] of measured(text)) {
    if (cw === 0)
      continue;
    canvas.set(cur, y, cluster, cls);
    for (let k = 1; k < cw; k++)
      canvas.set(cur + k, y, CONT, cls);
    cur += cw;
  }
}
function drawTextOverEdges(canvas, text, x, y, cls) {
  let cur = x;
  for (const [cluster, cw] of measured(text)) {
    if (cw === 0)
      continue;
    for (let k = 0; k < cw; k++) {
      if (cur + k < canvas.w && y < canvas.h)
        canvas.mask[canvas.idx(cur + k, y)] = 0;
      canvas.set(cur + k, y, k === 0 ? cluster : CONT, cls);
    }
    cur += cw;
  }
}
function maskChar(mask) {
  switch (mask) {
    case 0:
      return " ";
    case U:
    case D:
    case U | D:
      return "\u2502";
    case L:
    case R:
    case L | R:
      return "\u2500";
    case D | R:
      return "\u250C";
    case D | L:
      return "\u2510";
    case U | R:
      return "\u2514";
    case U | L:
      return "\u2518";
    case U | D | R:
      return "\u251C";
    case U | D | L:
      return "\u2524";
    case D | L | R:
      return "\u252C";
    case U | L | R:
      return "\u2534";
    default:
      return "\u253C";
  }
}
var CONT, U, D, L, R, STY_DOT, STY_THICK, STY_SOLID, Canvas, DOTTED, THICK, FLIP_V, FLIP_H, dottedChar, thickChar, flipGlyphV, flipGlyphH;
var init_canvas = __esm({
  "projects/pi-extensions/node_modules/grok-mermaid/dist/canvas.js"() {
    init_width();
    CONT = String.fromCharCode(0);
    U = 1;
    D = 2;
    L = 4;
    R = 8;
    STY_DOT = 1;
    STY_THICK = 2;
    STY_SOLID = 4;
    Canvas = class {
      w;
      h;
      ch;
      cls;
      mask;
      style;
      occupied;
      curStyle = STY_SOLID;
      constructor(w, h) {
        const n = w * h;
        this.w = w;
        this.h = h;
        this.ch = new Array(n).fill(" ");
        this.cls = new Array(n).fill("none");
        this.mask = new Uint8Array(n);
        this.style = new Uint8Array(n);
        this.occupied = new Uint8Array(n);
      }
      idx(x, y) {
        return y * this.w + x;
      }
      set(x, y, c, cls) {
        if (x >= this.w || y >= this.h)
          return;
        const i = this.idx(x, y);
        this.ch[i] = c;
        this.cls[i] = cls;
      }
      /**
       * Accumulate direction bits on a free cell.
       *
       * `cls` is the class to claim the cell for; `border` cells are never
       * reclassified, so a connector meeting a box keeps the box's styling.
       */
      addBits(x, y, bits, cls = "edge") {
        if (x >= this.w || y >= this.h)
          return;
        const i = this.idx(x, y);
        if (this.occupied[i])
          return;
        this.mask[i] |= bits;
        this.style[i] |= this.curStyle;
        if (this.cls[i] !== "border")
          this.cls[i] = cls;
      }
      /** Stamp a finished sub-canvas (a subgraph frame's contents) at an offset. */
      blit(sub, ox, oy) {
        for (let sy = 0; sy < sub.h; sy++) {
          for (let sx = 0; sx < sub.w; sx++) {
            const x = ox + sx;
            const y = oy + sy;
            if (x >= this.w || y >= this.h)
              continue;
            const si = sub.idx(sx, sy);
            const di = this.idx(x, y);
            this.ch[di] = sub.ch[si];
            this.cls[di] = sub.cls[si];
            this.style[di] = sub.style[si];
            this.occupied[di] = 1;
          }
        }
      }
      /** Add direction bits even to an occupied cell, so an edge can meet a border. */
      junction(x, y, bits) {
        if (x >= this.w || y >= this.h)
          return;
        const i = this.idx(x, y);
        this.mask[i] |= bits;
        if (this.cls[i] !== "border")
          this.cls[i] = "edge";
      }
      segV(x, y0, y1) {
        const a = Math.min(y0, y1);
        const b = Math.max(y0, y1);
        for (let y = a; y <= b; y++) {
          let bits = 0;
          if (y > a)
            bits |= U;
          if (y < b)
            bits |= D;
          this.addBits(x, y, bits);
        }
      }
      segH(y, x0, x1) {
        const a = Math.min(x0, x1);
        const b = Math.max(x0, x1);
        for (let x = a; x <= b; x++) {
          let bits = 0;
          if (x > a)
            bits |= L;
          if (x < b)
            bits |= R;
          this.addBits(x, y, bits);
        }
      }
      /** Resolve accumulated direction bits into glyphs, honouring line style. */
      finalizeMask() {
        for (let i = 0; i < this.ch.length; i++) {
          if (this.mask[i] !== 0 && this.ch[i] === " ") {
            const c = maskChar(this.mask[i]);
            this.ch[i] = this.style[i] === STY_DOT ? dottedChar(c) : this.style[i] === STY_THICK ? thickChar(c) : c;
          }
        }
      }
      /**
       * Mirror top-to-bottom for `BT`. Rows reorder but within-row text does not,
       * so labels stay readable; box-drawing glyphs flip to match.
       */
      flipVertical() {
        for (let y = 0; y < Math.floor(this.h / 2); y++) {
          const y2 = this.h - 1 - y;
          for (let x = 0; x < this.w; x++) {
            const i = this.idx(x, y);
            const j = this.idx(x, y2);
            [this.ch[i], this.ch[j]] = [this.ch[j], this.ch[i]];
            [this.cls[i], this.cls[j]] = [this.cls[j], this.cls[i]];
          }
        }
        for (let i = 0; i < this.ch.length; i++)
          this.ch[i] = flipGlyphV(this.ch[i]);
      }
      /**
       * Mirror left-to-right for `RL`. Mirroring reverses each row, so after
       * flipping glyphs each text/label run is reversed back to reading order.
       */
      flipHorizontal() {
        for (let y = 0; y < this.h; y++) {
          for (let x = 0; x < Math.floor(this.w / 2); x++) {
            const x2 = this.w - 1 - x;
            const i = this.idx(x, y);
            const j = this.idx(x2, y);
            [this.ch[i], this.ch[j]] = [this.ch[j], this.ch[i]];
            [this.cls[i], this.cls[j]] = [this.cls[j], this.cls[i]];
          }
        }
        for (let i = 0; i < this.ch.length; i++)
          this.ch[i] = flipGlyphH(this.ch[i]);
        for (let y = 0; y < this.h; y++) {
          let x = 0;
          while (x < this.w) {
            const cls = this.cls[this.idx(x, y)];
            if (cls === "text" || cls === "edgeLabel") {
              const start = this.idx(x, y);
              while (x < this.w && this.cls[this.idx(x, y)] === cls)
                x++;
              const end = this.idx(x, y);
              reverseSlice(this.ch, start, end);
            } else {
              x++;
            }
          }
        }
      }
      /** Group each row into runs of one class, dropping wide-glyph continuations. */
      toLines() {
        const plain = [];
        const styled = [];
        let width = 0;
        for (let y = 0; y < this.h; y++) {
          let last = 0;
          for (let x = this.w - 1; x >= 0; x--) {
            if (this.ch[this.idx(x, y)] !== " ") {
              last = x + 1;
              break;
            }
          }
          width = Math.max(width, last);
          const spans = [];
          let plainRow = "";
          let run = "";
          let runCls = "none";
          for (let x = 0; x < last; x++) {
            const i = this.idx(x, y);
            const c = this.ch[i];
            if (c === CONT)
              continue;
            const cls = this.cls[i];
            plainRow += c;
            if (cls !== runCls && run !== "") {
              spans.push({ text: run, cls: runCls });
              run = "";
            }
            runCls = cls;
            run += c;
          }
          if (run !== "")
            spans.push({ text: run, cls: runCls });
          styled.push(spans);
          plain.push(plainRow.replace(/ +$/, ""));
        }
        let first = 0;
        while (first < plain.length && plain[first] === "")
          first++;
        let end = plain.length;
        while (end > first && plain[end - 1] === "")
          end--;
        return { plain: plain.slice(first, end), styled: styled.slice(first, end), width };
      }
    };
    DOTTED = { "\u2500": "\u254C", "\u2502": "\u254E" };
    THICK = {
      "\u2500": "\u2501",
      "\u2502": "\u2503",
      "\u250C": "\u250F",
      "\u2510": "\u2513",
      "\u2514": "\u2517",
      "\u2518": "\u251B",
      "\u251C": "\u2523",
      "\u2524": "\u252B",
      "\u252C": "\u2533",
      "\u2534": "\u253B",
      "\u253C": "\u254B"
    };
    FLIP_V = {
      "\u250C": "\u2514",
      "\u2514": "\u250C",
      "\u2510": "\u2518",
      "\u2518": "\u2510",
      "\u250F": "\u2517",
      "\u2517": "\u250F",
      "\u2513": "\u251B",
      "\u251B": "\u2513",
      "\u256D": "\u2570",
      "\u2570": "\u256D",
      "\u256E": "\u256F",
      "\u256F": "\u256E",
      "\u252C": "\u2534",
      "\u2534": "\u252C",
      "\u2533": "\u253B",
      "\u253B": "\u2533",
      "\u25BC": "\u25B2",
      "\u25B2": "\u25BC",
      "\u25BD": "\u25B3",
      "\u25B3": "\u25BD"
    };
    FLIP_H = {
      "\u250C": "\u2510",
      "\u2510": "\u250C",
      "\u2514": "\u2518",
      "\u2518": "\u2514",
      "\u250F": "\u2513",
      "\u2513": "\u250F",
      "\u2517": "\u251B",
      "\u251B": "\u2517",
      "\u256D": "\u256E",
      "\u256E": "\u256D",
      "\u2570": "\u256F",
      "\u256F": "\u2570",
      "\u251C": "\u2524",
      "\u2524": "\u251C",
      "\u2523": "\u252B",
      "\u252B": "\u2523",
      "\u25B6": "\u25C4",
      "\u25C4": "\u25B6",
      "\u25B7": "\u25C1",
      "\u25C1": "\u25B7"
    };
    dottedChar = (c) => DOTTED[c] ?? c;
    thickChar = (c) => THICK[c] ?? c;
    flipGlyphV = (c) => FLIP_V[c] ?? c;
    flipGlyphH = (c) => FLIP_H[c] ?? c;
  }
});

// projects/pi-extensions/node_modules/grok-mermaid/dist/graph.js
function parseDir(token) {
  switch (asciiUpper(token)) {
    case "LR":
      return "right";
    case "RL":
      return "left";
    case "BT":
      return "up";
    default:
      return "down";
  }
}
var MAX_NODES, MAX_EDGES, MAX_GROUPS, MAX_GROUP_DEPTH, MAX_MEMBERS, emptyClassInfo, Graph;
var init_graph = __esm({
  "projects/pi-extensions/node_modules/grok-mermaid/dist/graph.js"() {
    init_labels();
    MAX_NODES = 128;
    MAX_EDGES = 512;
    MAX_GROUPS = 24;
    MAX_GROUP_DEPTH = 6;
    MAX_MEMBERS = 8;
    emptyClassInfo = () => ({ annotation: null, attrs: [], methods: [] });
    Graph = class {
      nodes = [];
      edges = [];
      index = /* @__PURE__ */ new Map();
      groups = [];
      /** Innermost subgraph each node was declared in, parallel to `nodes`. */
      nodeGroup = [];
      curGroup = null;
      /** Set when a cap was hit; the caller abandons the parse. */
      overCap = false;
      /**
       * Text the flowchart grammar could not read and silently discarded.
       *
       * Flowchart parsing is deliberately lenient — a malformed statement
       * contributes whatever prefix parsed and the rest is dropped — so without
       * these the reader gets a clean diagram that is not what they wrote.
       */
      warnings = [];
      dir = "down";
      constructor(dir = "down") {
        this.dir = dir;
      }
      /**
       * Index of `id`, creating the node if new. A later declaration carrying a
       * label overwrites the placeholder one an edge created. Returns `null` once
       * `MAX_NODES` is reached, which aborts the parse.
       */
      nodeIndex(id, label, shape) {
        const existing = this.index.get(id);
        if (existing !== void 0) {
          if (label !== null) {
            this.nodes[existing].label = label;
            this.nodes[existing].shape = shape;
          }
          return existing;
        }
        if (this.nodes.length >= MAX_NODES) {
          this.overCap = true;
          return null;
        }
        this.index.set(id, this.nodes.length);
        this.nodes.push({ label: label ?? id, shape });
        this.nodeGroup.push(this.curGroup);
        return this.nodes.length - 1;
      }
      /** Set a node's label without disturbing its shape, creating it if new. */
      nodeLabel(id, label) {
        const existing = this.index.get(id);
        if (existing !== void 0) {
          this.nodes[existing].label = label;
          return existing;
        }
        return this.nodeIndex(id, label, "round");
      }
      /** Append an edge, or flag `overCap` when `MAX_EDGES` is reached. */
      pushEdge(edge) {
        if (this.edges.length >= MAX_EDGES) {
          this.overCap = true;
          return false;
        }
        this.edges.push(edge);
        return true;
      }
    };
  }
});

// projects/pi-extensions/node_modules/grok-mermaid/dist/layout.js
function computeRanks(graph) {
  const n = graph.nodes.length;
  const children = Array.from({ length: n }, () => []);
  const indeg = new Array(n).fill(0);
  for (const e of graph.edges) {
    if (e.from !== e.to) {
      children[e.from].push(e.to);
      indeg[e.to]++;
    }
  }
  const color = new Uint8Array(n);
  const dag = Array.from({ length: n }, () => []);
  const order = [];
  const roots = [...Array(n).keys()].filter((i) => indeg[i] === 0);
  for (const start of [...roots, ...Array(n).keys()]) {
    if (color[start] === 0)
      dfsDag(start, children, color, dag, order);
  }
  const rank = new Array(n).fill(0);
  for (let i = order.length - 1; i >= 0; i--) {
    const u = order[i];
    for (const v of dag[u])
      rank[v] = Math.max(rank[v], rank[u] + 1);
  }
  return rank;
}
function dfsDag(start, children, color, dag, order) {
  const stack = [{ u: start, i: 0 }];
  color[start] = 1;
  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    const u = frame.u;
    if (frame.i < children[u].length) {
      const v = children[u][frame.i];
      frame.i++;
      if (color[v] === 1)
        continue;
      dag[u].push(v);
      if (color[v] === 0) {
        color[v] = 1;
        stack.push({ u: v, i: 0 });
      }
    } else {
      color[u] = 2;
      order.push(u);
      stack.pop();
    }
  }
}
function orderRanks(byRank, edges, ranks) {
  const n = ranks.length;
  if (byRank.length < 2 || n < 3)
    return;
  const parents = Array.from({ length: n }, () => []);
  const children = Array.from({ length: n }, () => []);
  for (const e of edges) {
    if (e.from !== e.to && ranks[e.to] > ranks[e.from]) {
      parents[e.to].push(e.from);
      children[e.from].push(e.to);
    }
  }
  const pos = new Array(n).fill(0);
  const reindex = (row) => {
    for (let i = 0; i < row.length; i++)
      pos[row[i]] = i;
  };
  for (const row of byRank)
    reindex(row);
  let best = byRank.map((row) => [...row]);
  let bestCrossings = countCrossings(edges, ranks, pos);
  if (bestCrossings === 0)
    return;
  for (let it = 0; it < 8; it++) {
    const rows = it % 2 === 0 ? byRank.slice(1) : byRank.slice(0, -1).reverse();
    const neigh = it % 2 === 0 ? parents : children;
    for (const row of rows) {
      sortByBarycenter(row, neigh, pos);
      reindex(row);
    }
    const crossings = countCrossings(edges, ranks, pos);
    if (crossings < bestCrossings) {
      bestCrossings = crossings;
      best = byRank.map((row) => [...row]);
    }
    if (bestCrossings === 0)
      break;
  }
  for (let i = 0; i < byRank.length; i++)
    byRank[i].splice(0, byRank[i].length, ...best[i]);
}
function sortByBarycenter(row, neigh, pos) {
  const keyed = row.map((v) => ({
    key: neigh[v].length === 0 ? pos[v] : neigh[v].reduce((s, u) => s + pos[u], 0) / neigh[v].length,
    v
  }));
  keyed.sort((a, b) => a.key - b.key);
  for (let i = 0; i < keyed.length; i++)
    row[i] = keyed[i].v;
}
function countCrossings(edges, ranks, pos) {
  const adjacent = edges.filter((e) => e.from !== e.to && ranks[e.to] === ranks[e.from] + 1).map((e) => [ranks[e.from], pos[e.from], pos[e.to]]);
  let crossings = 0;
  for (let i = 0; i < adjacent.length; i++) {
    const a = adjacent[i];
    for (let j = i + 1; j < adjacent.length; j++) {
      const b = adjacent[j];
      if (a[0] === b[0] && (a[1] < b[1] && a[2] > b[2] || a[1] > b[1] && a[2] < b[2])) {
        crossings++;
      }
    }
  }
  return crossings;
}
function assignPositions(byRank, size, sep, edges, ranks) {
  const n = size.length;
  const parents = Array.from({ length: n }, () => []);
  const children = Array.from({ length: n }, () => []);
  for (const e of edges) {
    if (e.from !== e.to && ranks[e.to] > ranks[e.from]) {
      parents[e.to].push(e.from);
      children[e.from].push(e.to);
    }
  }
  const pos = new Array(n).fill(0);
  for (const row of byRank) {
    let x = 0;
    for (const v of row) {
      const h = size[v] / 2;
      x += h;
      pos[v] = x;
      x += h + sep;
    }
  }
  for (let it = 0; it < 10; it++) {
    const rows = it % 2 === 0 ? byRank : [...byRank].reverse();
    const neigh = it % 2 === 0 ? parents : children;
    for (const row of rows)
      relaxRank(row, neigh, pos, size, sep);
  }
  let minLeft = Number.POSITIVE_INFINITY;
  for (let v = 0; v < n; v++)
    minLeft = Math.min(minLeft, pos[v] - size[v] / 2);
  if (!Number.isFinite(minLeft))
    minLeft = 0;
  return Array.from({ length: n }, (_, v) => Math.max(0, Math.round(pos[v] - minLeft)));
}
function relaxRank(nodes, neigh, pos, size, sep) {
  const n = nodes.length;
  if (n === 0)
    return;
  const desired = nodes.map((v) => neigh[v].length === 0 ? pos[v] : neigh[v].reduce((s, u) => s + pos[u], 0) / neigh[v].length);
  const halfOf = (i) => size[nodes[i]] / 2;
  const left = new Array(n);
  for (let i = 0; i < n; i++) {
    left[i] = i === 0 ? desired[i] : Math.max(desired[i], left[i - 1] + halfOf(i - 1) + sep + halfOf(i));
  }
  const right = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    right[i] = i === n - 1 ? desired[i] : Math.min(desired[i], right[i + 1] - halfOf(i + 1) - sep - halfOf(i));
  }
  for (let i = 0; i < n; i++)
    pos[nodes[i]] = (left[i] + right[i]) / 2;
  for (let i = 1; i < n; i++) {
    const minP = pos[nodes[i - 1]] + halfOf(i - 1) + sep + halfOf(i);
    if (pos[nodes[i]] < minP)
      pos[nodes[i]] = minP;
  }
}
function assignTracks(spans) {
  const sorted = [...spans].sort((a, b) => {
    for (let i = 0; i < 5; i++)
      if (a[i] !== b[i])
        return a[i] - b[i];
    return 0;
  });
  const tracks = [];
  const assigned = [];
  for (const [s, e, f, t, idx] of sorted) {
    let slot = tracks.findIndex((members) => members.every(([s2, e2, f2, t2]) => e2 + 2 <= s || e + 2 <= s2 || f2 === f || t2 === t));
    if (slot === -1) {
      tracks.push([]);
      slot = tracks.length - 1;
    }
    tracks[slot].push([s, e, f, t]);
    assigned.push([idx, slot]);
  }
  return { assigned, count: tracks.length };
}
function busSpans(graph, ranks, centers, r, exact) {
  const out = [];
  graph.edges.forEach((e, i) => {
    const jogs = exact ? centers[e.from] !== centers[e.to] : Math.abs(centers[e.from] - centers[e.to]) > 1;
    if (e.from !== e.to && ranks[e.from] === r && ranks[e.to] === r + 1 && jogs) {
      out.push([
        Math.min(centers[e.from], centers[e.to]),
        Math.max(centers[e.from], centers[e.to]),
        e.from,
        e.to,
        i
      ]);
    }
  });
  return out;
}
function laneSpans(graph, ranks, placed, vertical) {
  const out = [];
  graph.edges.forEach((e, i) => {
    if (e.from === e.to || ranks[e.to] === ranks[e.from] + 1)
      return;
    const pf = placed[e.from];
    const pt = placed[e.to];
    const a = vertical ? Math.min(pf.cy, pt.cy) : Math.min(pf.cx, pt.cx);
    const b = vertical ? Math.max(pf.cy, pt.cy) : Math.max(pf.cx, pt.cx);
    out.push([a, b, e.from, e.to, i]);
  });
  return out;
}
function placeTd(ranks, maxRank, byRank, sizes, graph, placed) {
  const centers = assignPositions(byRank, sizes.layW, GAP_X, graph.edges, ranks);
  const edgeBus = new Array(graph.edges.length).fill(0);
  const busTracks = new Array(maxRank + 1).fill(0);
  for (let r = 0; r < maxRank; r++) {
    const spans = busSpans(graph, ranks, centers, r, false);
    if (spans.length === 0)
      continue;
    const { assigned, count } = assignTracks(spans);
    for (const [idx, slot] of assigned)
      edgeBus[idx] = slot;
    busTracks[r] = count;
  }
  const rankH = byRank.map((row) => row.length === 0 ? 3 : Math.max(...row.map((i) => sizes.boxH[i] + sizes.extraH[i])));
  const rankY = new Array(maxRank + 1).fill(0);
  for (let r = 1; r <= maxRank; r++) {
    rankY[r] = rankY[r - 1] + rankH[r - 1] + Math.max(GAP_Y, busTracks[r - 1] + 1);
  }
  const canvasH = rankY[maxRank] + rankH[maxRank];
  const bandEnd = Array.from({ length: maxRank + 1 }, (_, r) => rankY[r] + rankH[r]);
  let diagramW = 1;
  byRank.forEach((row, r) => {
    for (const idx of row) {
      const w = sizes.boxW[idx];
      const h = sizes.boxH[idx];
      const cx = centers[idx];
      const x = sat(cx, half(w));
      const y = rankY[r] + half(rankH[r] - h - sizes.extraH[idx]);
      placed[idx] = { x, y, w, h, cx, cy: y + half(h), rank: r };
      diagramW = Math.max(diagramW, x + w);
      if (sizes.extraH[idx] > 0 && sizes.selfLabelW[idx] > 0) {
        diagramW = Math.max(diagramW, x + w + 2 + sizes.selfLabelW[idx]);
      }
    }
  });
  let contentW = diagramW;
  for (const e of graph.edges) {
    if (e.from === e.to || e.label === null)
      continue;
    const lw = Math.min(stringWidth(e.label), MAX_LABEL);
    contentW = ranks[e.to] === ranks[e.from] + 1 ? Math.max(contentW, placed[e.to].cx + 2 + lw) : Math.max(contentW, diagramW + lw + 1);
  }
  const edgeLane = new Array(graph.edges.length).fill(0);
  const lanes = laneSpans(graph, ranks, placed, true);
  let canvasW = contentW;
  let laneBase = 0;
  if (lanes.length > 0) {
    const { assigned, count } = assignTracks(lanes);
    for (const [idx, slot] of assigned)
      edgeLane[idx] = slot;
    canvasW = contentW + 1 + count;
    laneBase = contentW + 1;
  }
  return { canvasW, canvasH, bandEnd, edgeBus, laneBase, edgeLane };
}
function placeLr(ranks, maxRank, byRank, sizes, graph, placed) {
  const colW = byRank.map((row) => row.length === 0 ? 0 : Math.max(...row.map((i) => sizes.boxW[i])));
  const labelWidths = graph.edges.filter((e) => e.from === e.to || ranks[e.to] === ranks[e.from] + 1).filter((e) => e.label !== null).map((e) => Math.min(stringWidth(e.label), MAX_LABEL));
  const maxLabel = labelWidths.length === 0 ? 0 : Math.max(...labelWidths);
  const baseGap = Math.max(GAP_X + 1, maxLabel + 3);
  const centers = assignPositions(byRank, sizes.layH, 1, graph.edges, ranks);
  const edgeBus = new Array(graph.edges.length).fill(0);
  const busTracks = new Array(maxRank + 1).fill(0);
  for (let r = 0; r < maxRank; r++) {
    const spans = busSpans(graph, ranks, centers, r, true);
    if (spans.length === 0)
      continue;
    const { assigned, count } = assignTracks(spans);
    for (const [idx, slot] of assigned)
      edgeBus[idx] = slot;
    busTracks[r] = count;
  }
  const rankX = new Array(maxRank + 1).fill(0);
  for (let r = 1; r <= maxRank; r++) {
    rankX[r] = rankX[r - 1] + colW[r - 1] + Math.max(baseGap, busTracks[r - 1] + 1);
  }
  const selfTails = byRank[maxRank].filter((i) => sizes.extraH[i] > 0 && sizes.selfLabelW[i] > 0).map((i) => 2 + sizes.selfLabelW[i]);
  const canvasW = rankX[maxRank] + colW[maxRank] + (selfTails.length === 0 ? 0 : Math.max(...selfTails));
  const bandEnd = Array.from({ length: maxRank + 1 }, (_, r) => rankX[r] + colW[r]);
  let diagramH = 1;
  byRank.forEach((row, r) => {
    const x = rankX[r];
    for (const idx of row) {
      const w = sizes.boxW[idx];
      const h = sizes.boxH[idx];
      const cy = centers[idx];
      const y = sat(cy, half(h + sizes.extraH[idx]));
      placed[idx] = { x, y, w, h, cx: x + half(w), cy: y + half(h), rank: r };
      diagramH = Math.max(diagramH, y + h + sizes.extraH[idx]);
    }
  });
  const edgeLane = new Array(graph.edges.length).fill(0);
  const lanes = laneSpans(graph, ranks, placed, false);
  let canvasH = diagramH;
  let laneBase = 0;
  if (lanes.length > 0) {
    const { assigned, count } = assignTracks(lanes);
    for (const [idx, slot] of assigned)
      edgeLane[idx] = slot;
    canvasH = diagramH + 1 + count;
    laneBase = diagramH + 1;
  }
  return { canvasW, canvasH, bandEnd, edgeBus, laneBase, edgeLane };
}
function layoutCanvas(graph, extras) {
  const n = graph.nodes.length;
  if (n === 0)
    return null;
  const ranks = computeRanks(graph);
  const maxRank = Math.max(...ranks, 0);
  const byRank = Array.from({ length: maxRank + 1 }, () => []);
  for (let idx = 0; idx < ranks.length; idx++)
    byRank[ranks[idx]].push(idx);
  orderRanks(byRank, graph.edges, ranks);
  const wrapped = graph.nodes.map((node) => wrapLabel(node.label, WRAP_WIDTH, MAX_LINES));
  const widest = (lines) => Math.max(1, lines.length === 0 ? 1 : Math.max(...lines.map(stringWidth)));
  const boxW = extras.map((extra, i) => {
    if (extra.kind === "frame") {
      return Math.max(extra.sub.w + 2, stringWidth(fitLabel(graph.nodes[i].label, WRAP_WIDTH)) + 4);
    }
    if (extra.kind === "compartments")
      return widest(extra.sections.flat()) + 2 * PAD + 2;
    return widest(wrapped[i]) + 2 * PAD + 2;
  });
  const boxH = extras.map((extra, i) => {
    if (extra.kind === "frame")
      return extra.sub.h + 2;
    if (extra.kind === "compartments") {
      const filled = extra.sections.filter((s) => s.length > 0).length;
      return extra.sections.reduce((s, sec) => s + sec.length, 0) + sat(filled, 1) + 2;
    }
    return wrapped[i].length + 2;
  });
  const extraH = new Array(n).fill(0);
  const selfLabelW = new Array(n).fill(0);
  for (const e of graph.edges) {
    if (e.from !== e.to)
      continue;
    extraH[e.from] = 2;
    if (e.label !== null) {
      selfLabelW[e.from] = Math.max(selfLabelW[e.from], Math.min(stringWidth(e.label), MAX_LABEL));
    }
  }
  for (let i = 0; i < n; i++)
    if (extraH[i] > 0)
      boxW[i] = Math.max(boxW[i], 7);
  const sizes = {
    boxW,
    boxH,
    layW: boxW.map((w, i) => w + (selfLabelW[i] > 0 ? 2 * (selfLabelW[i] + 3) : 0)),
    layH: boxH.map((h, i) => h + extraH[i]),
    extraH,
    selfLabelW
  };
  const placed = Array.from({ length: n }, () => ({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    cx: 0,
    cy: 0,
    rank: 0
  }));
  const vertical = graph.dir === "down" || graph.dir === "up";
  const plan = vertical ? placeTd(ranks, maxRank, byRank, sizes, graph, placed) : placeLr(ranks, maxRank, byRank, sizes, graph, placed);
  if (plan.canvasW * plan.canvasH > MAX_CANVAS_CELLS)
    return null;
  const canvas = new Canvas(plan.canvasW, plan.canvasH);
  for (let idx = 0; idx < n; idx++) {
    const extra = extras[idx];
    if (extra.kind === "frame")
      drawFrame(canvas, placed[idx], graph.nodes[idx].label, extra.sub);
    else if (extra.kind === "compartments")
      drawClassBox(canvas, placed[idx], extra.sections);
    else
      drawBox(canvas, placed[idx], wrapped[idx], graph.nodes[idx].shape);
  }
  graph.edges.forEach((edge, i) => {
    canvas.curStyle = edge.line === "dotted" ? STY_DOT : edge.line === "thick" ? STY_THICK : STY_SOLID;
    if (edge.from === edge.to) {
      routeSelf(canvas, placed[edge.from], edge);
      return;
    }
    const from = placed[edge.from];
    const to = placed[edge.to];
    const adjacent = to.rank === from.rank + 1;
    const bus = plan.bandEnd[from.rank] + plan.edgeBus[i];
    const lane = plan.laneBase + plan.edgeLane[i];
    if (vertical) {
      if (adjacent)
        routeForward(canvas, from, to, edge, bus);
      else
        routeBack(canvas, from, to, edge, lane);
    } else if (adjacent) {
      routeForwardLr(canvas, from, to, edge, bus);
    } else {
      routeBackLr(canvas, from, to, edge, lane);
    }
  });
  canvas.finalizeMask();
  return canvas;
}
function orient(canvas, graph) {
  if (graph.dir === "up")
    canvas.flipVertical();
  else if (graph.dir === "left")
    canvas.flipHorizontal();
  return canvas;
}
function layoutFlowchart(graph) {
  const extras = graph.nodes.map(() => ({ kind: "plain" }));
  const canvas = layoutCanvas(graph, extras);
  return canvas && orient(canvas, graph);
}
function layoutClass(graph, infos) {
  const extras = graph.nodes.map((node, i) => {
    const title = [];
    if (infos[i].annotation !== null)
      title.push(`\xAB${infos[i].annotation}\xBB`);
    title.push(displayGenerics(node.label));
    return { kind: "compartments", sections: [title, infos[i].attrs, infos[i].methods] };
  });
  const canvas = layoutCanvas(graph, extras);
  return canvas && orient(canvas, graph);
}
function displayGenerics(s) {
  let out = "";
  let open2 = false;
  for (const c of s) {
    if (c === "~") {
      out += open2 ? ">" : "<";
      open2 = !open2;
    } else {
      out += c;
    }
  }
  return out;
}
function layoutGrouped(graph) {
  const proxy = /* @__PURE__ */ new Map();
  graph.groups.forEach((g, gi) => {
    const ni = graph.index.get(g.id);
    if (ni !== void 0)
      proxy.set(ni, gi);
  });
  const groupChain = (g) => {
    const chain = [];
    let cur = g;
    while (cur !== null) {
      chain.push(cur);
      cur = graph.groups[cur].parent;
    }
    return chain.reverse();
  };
  const endpoint = (n) => {
    const gi = proxy.get(n);
    return gi === void 0 ? { key: nodeKey(n), chain: groupChain(graph.nodeGroup[n]) } : { key: groupKey(gi), chain: groupChain(graph.groups[gi].parent) };
  };
  const scopeEdges = /* @__PURE__ */ new Map();
  const referenced = new Array(graph.groups.length).fill(false);
  graph.edges.forEach((e, ei) => {
    const f = endpoint(e.from);
    const t = endpoint(e.to);
    let k = 0;
    while (k < f.chain.length && k < t.chain.length && f.chain[k] === t.chain[k])
      k++;
    const scope = k === 0 ? null : f.chain[k - 1];
    const fKey = f.chain.length > k ? groupKey(f.chain[k]) : f.key;
    const tKey = t.chain.length > k ? groupKey(t.chain[k]) : t.key;
    for (const key of [fKey, tKey]) {
      if (key.startsWith("g"))
        referenced[Number(key.slice(1))] = true;
    }
    const list = scopeEdges.get(scope);
    if (list)
      list.push([fKey, tKey, ei]);
    else
      scopeEdges.set(scope, [[fKey, tKey, ei]]);
  });
  const directNodes = /* @__PURE__ */ new Map();
  graph.nodeGroup.forEach((g, ni) => {
    if (proxy.has(ni))
      return;
    const list = directNodes.get(g);
    if (list)
      list.push(ni);
    else
      directNodes.set(g, [ni]);
  });
  const keep = new Array(graph.groups.length).fill(false);
  for (let gi = graph.groups.length - 1; gi >= 0; gi--) {
    const hasNodes = (directNodes.get(gi) ?? []).length > 0;
    const hasChildren = graph.groups.some((g, c) => g.parent === gi && keep[c]);
    keep[gi] = hasNodes || hasChildren || referenced[gi];
  }
  const canvas = buildScope(graph, null, scopeEdges, directNodes, keep);
  return canvas && orient(canvas, graph);
}
function buildScope(graph, scope, scopeEdges, directNodes, keep) {
  const items = (directNodes.get(scope) ?? []).map(nodeKey);
  const childGroups = graph.groups.map((_, gi) => gi).filter((gi) => graph.groups[gi].parent === scope && keep[gi]);
  items.push(...childGroups.map(groupKey));
  if (items.length === 0)
    return new Canvas(1, 1);
  const indexOf = /* @__PURE__ */ new Map();
  const nodes = [];
  const extras = [];
  for (const item of items) {
    indexOf.set(item, nodes.length);
    const i = Number(item.slice(1));
    if (item.startsWith("n")) {
      nodes.push({ label: graph.nodes[i].label, shape: graph.nodes[i].shape });
      extras.push({ kind: "plain" });
    } else {
      const sub = buildScope(graph, i, scopeEdges, directNodes, keep);
      if (sub === null)
        return null;
      nodes.push({ label: graph.groups[i].label, shape: "rect" });
      extras.push({ kind: "frame", sub });
    }
  }
  const edges = [];
  for (const [f, t, ei] of scopeEdges.get(scope) ?? []) {
    const fi = indexOf.get(f);
    const ti = indexOf.get(t);
    if (fi === void 0 || ti === void 0)
      continue;
    const e = graph.edges[ei];
    edges.push({
      from: fi,
      to: ti,
      label: e.label,
      headTo: e.headTo,
      headFrom: e.headFrom,
      line: e.line
    });
  }
  const synth = new Graph(graph.dir);
  synth.nodes = nodes;
  synth.edges = edges;
  return layoutCanvas(synth, extras);
}
function drawBox(canvas, p, lines, shape) {
  const { x, y, w, h } = p;
  const right = x + w - 1;
  const bottom = y + h - 1;
  const rounded = shape === "round" || shape === "diamond";
  canvas.set(x, y, rounded ? "\u256D" : "\u250C", "border");
  canvas.set(right, y, rounded ? "\u256E" : "\u2510", "border");
  canvas.set(x, bottom, rounded ? "\u2570" : "\u2514", "border");
  canvas.set(right, bottom, rounded ? "\u256F" : "\u2518", "border");
  for (let cx = x + 1; cx < right; cx++) {
    canvas.addBits(cx, y, L | R, "border");
    canvas.addBits(cx, bottom, L | R, "border");
  }
  for (let cy = y + 1; cy < bottom; cy++) {
    canvas.addBits(x, cy, U | D, "border");
    canvas.addBits(right, cy, U | D, "border");
  }
  for (let cy = y; cy <= bottom; cy++) {
    for (let cx = x; cx <= right; cx++)
      canvas.occupied[canvas.idx(cx, cy)] = 1;
  }
  const inner = Math.max(1, sat(w, 2 * PAD + 2));
  lines.forEach((line, li) => {
    const text = fitLabel(line, inner);
    const textX = x + 1 + PAD + half(sat(inner, stringWidth(text)));
    drawText(canvas, text, textX, y + 1 + li, "text");
  });
}
function drawClassBox(canvas, p, sections) {
  drawBox(canvas, p, [], "rect");
  const inner = Math.max(1, sat(p.w, 2 * PAD + 2));
  let row = p.y + 1;
  let first = true;
  sections.forEach((section, si) => {
    if (section.length === 0)
      return;
    if (!first) {
      canvas.set(p.x, row, "\u251C", "border");
      for (let x = p.x + 1; x < p.x + p.w - 1; x++)
        canvas.set(x, row, "\u2500", "border");
      canvas.set(p.x + p.w - 1, row, "\u2524", "border");
      row++;
    }
    first = false;
    for (const line of section) {
      const text = fitLabel(line, inner);
      const tx = si === 0 ? p.x + 1 + PAD + half(sat(inner, stringWidth(text))) : p.x + 1 + PAD;
      drawTextOverEdges(canvas, text, tx, row, "text");
      row++;
    }
  });
}
function drawFrame(canvas, p, title, sub) {
  drawBox(canvas, p, [], "rect");
  const t = fitLabel(title, sat(p.w, 4));
  drawTextOverEdges(canvas, ` ${t} `, p.x + 1, p.y, "text");
  canvas.blit(sub, p.x + 1 + half(p.w - 2 - sub.w), p.y + 1 + half(p.h - 2 - sub.h));
}
function headGlyph(head, arrow) {
  switch (head) {
    case "circle":
      return "o";
    case "cross":
      return "\xD7";
    case "diamondFill":
      return "\u25C6";
    case "diamondOpen":
      return "\u25C7";
    case "triangle":
      return { "\u25BC": "\u25BD", "\u25B2": "\u25B3", "\u25C4": "\u25C1", "\u25B6": "\u25B7" }[arrow] ?? arrow;
    default:
      return arrow;
  }
}
function routeForward(canvas, from, to, edge, bus) {
  const tx = to.cx;
  const bx = Math.abs(from.cx - tx) <= 1 ? tx : from.cx;
  const by = from.y + from.h - 1;
  const headRow = to.y - 1;
  canvas.junction(bx, by, D);
  canvas.segV(bx, by, bus);
  if (bx === tx) {
    canvas.segV(bx, bus, headRow);
  } else {
    canvas.segH(bus, bx, tx);
    canvas.segV(tx, bus, headRow);
  }
  if (edge.headTo === "none")
    canvas.addBits(tx, headRow, U);
  else
    canvas.set(tx, headRow, headGlyph(edge.headTo, "\u25BC"), "edge");
  if (edge.headFrom !== "none")
    canvas.set(bx, by, headGlyph(edge.headFrom, "\u25B2"), "edge");
  if (edge.label !== null)
    placeLabel(canvas, edge.label, headRow, tx + 1);
}
function routeSelf(canvas, p, edge) {
  const bottom = p.y + p.h - 1;
  const exitX = p.cx + 1;
  const retX = p.x + p.w - 2;
  if (retX <= exitX || bottom + 2 >= canvas.h)
    return;
  const [v, h, bl, br] = edge.line === "dotted" ? ["\u254E", "\u254C", "\u2570", "\u256F"] : edge.line === "thick" ? ["\u2503", "\u2501", "\u2517", "\u251B"] : ["\u2502", "\u2500", "\u2570", "\u256F"];
  canvas.junction(exitX, bottom, D);
  canvas.set(exitX, bottom + 1, v, "edge");
  canvas.set(exitX, bottom + 2, bl, "edge");
  for (let x = exitX + 1; x < retX; x++)
    canvas.set(x, bottom + 2, h, "edge");
  canvas.set(retX, bottom + 2, br, "edge");
  canvas.set(retX, bottom + 1, headGlyph(edge.headTo, "\u25B2"), "edge");
  if (edge.label !== null)
    placeLabel(canvas, edge.label, bottom + 1, p.x + p.w + 1);
}
function routeBack(canvas, from, to, edge, laneX) {
  const sx = from.x + from.w - 1;
  const sy = from.cy;
  const tx = to.x + to.w - 1;
  const tyc = to.cy;
  canvas.junction(sx, sy, R);
  canvas.segH(sy, sx, laneX);
  canvas.segV(laneX, sy, tyc);
  canvas.segH(tyc, tx + 1, laneX);
  if (edge.headTo === "none")
    canvas.addBits(tx + 1, tyc, R);
  else
    canvas.set(tx + 1, tyc, headGlyph(edge.headTo, "\u25C4"), "edge");
  if (edge.headFrom !== "none")
    canvas.set(sx, sy, headGlyph(edge.headFrom, "\u25C4"), "edge");
  if (edge.label !== null) {
    placeLabel(canvas, edge.label, sat(tyc, 1), sat(laneX, stringWidth(edge.label) + 1));
  }
}
function routeForwardLr(canvas, from, to, edge, bus) {
  const rx = from.x + from.w - 1;
  const ry = from.cy;
  const ly = to.cy;
  const headCol = to.x - 1;
  canvas.junction(rx, ry, R);
  canvas.segH(ry, rx, bus);
  if (ry === ly) {
    canvas.segH(ry, bus, headCol);
  } else {
    canvas.segV(bus, ry, ly);
    canvas.segH(ly, bus, headCol);
  }
  if (edge.headTo === "none")
    canvas.addBits(headCol, ly, R);
  else
    canvas.set(headCol, ly, headGlyph(edge.headTo, "\u25B6"), "edge");
  if (edge.headFrom !== "none")
    canvas.set(rx, ry, headGlyph(edge.headFrom, "\u25C4"), "edge");
  if (edge.label !== null)
    placeLabel(canvas, edge.label, sat(ly, 1), bus + 1);
}
function routeBackLr(canvas, from, to, edge, laneY) {
  const sx = from.cx;
  const sy = from.y + from.h - 1;
  const tx = to.cx;
  const ty = to.y + to.h - 1;
  canvas.junction(sx, sy, D);
  canvas.segV(sx, sy, laneY);
  canvas.segH(laneY, sx, tx);
  canvas.segV(tx, laneY, ty + 1);
  if (edge.headTo === "none")
    canvas.addBits(tx, ty + 1, D);
  else
    canvas.set(tx, ty + 1, headGlyph(edge.headTo, "\u25B2"), "edge");
  if (edge.headFrom !== "none")
    canvas.set(sx, sy, headGlyph(edge.headFrom, "\u25B2"), "edge");
  if (edge.label !== null)
    placeLabel(canvas, edge.label, sat(laneY, 1), half(sx + tx));
}
function placeLabel(canvas, label, row, startX) {
  if (row >= canvas.h)
    return;
  const text = fitLabel(label, MAX_LABEL);
  let x = startX;
  for (const [c, cw] of measured(text)) {
    if (cw === 0)
      continue;
    if (x + cw > canvas.w)
      break;
    let blocked = false;
    for (let k = 0; k < cw; k++) {
      const i = canvas.idx(x + k, row);
      if (canvas.ch[i] !== " " || canvas.mask[i] !== 0 || canvas.occupied[i])
        blocked = true;
    }
    if (blocked)
      break;
    canvas.set(x, row, c, "edgeLabel");
    for (let k = 1; k < cw; k++)
      canvas.set(x + k, row, CONT, "edgeLabel");
    x += cw;
  }
}
var PAD, GAP_X, GAP_Y, MAX_CANVAS_CELLS, sat, half, nodeKey, groupKey;
var init_layout = __esm({
  "projects/pi-extensions/node_modules/grok-mermaid/dist/layout.js"() {
    init_canvas();
    init_graph();
    init_labels();
    init_width();
    PAD = 1;
    GAP_X = 3;
    GAP_Y = 2;
    MAX_CANVAS_CELLS = 1 << 21;
    sat = (a, b) => Math.max(0, a - b);
    half = (n) => Math.floor(n / 2);
    nodeKey = (i) => `n${i}`;
    groupKey = (i) => `g${i}`;
  }
});

// projects/pi-extensions/node_modules/grok-mermaid/dist/layout-seq.js
function noteGeometry(xs, anchor, textW) {
  if (anchor.kind === "over") {
    const center = half2(xs[anchor.from] + xs[anchor.to]);
    const w2 = Math.max(xs[anchor.to] - xs[anchor.from] + 5, textW + 2 * PAD2 + 2);
    return { x: sat2(center, half2(w2)), w: w2 };
  }
  const w = textW + 2 * PAD2 + 2;
  if (anchor.kind === "left")
    return { x: sat2(xs[anchor.at], 2 + w - 1), w };
  return { x: xs[anchor.at] + 2, w };
}
function layoutSequence(seq) {
  const n = seq.labels.length;
  const labels = seq.labels.map((l) => fitLabel(l, WRAP_WIDTH));
  const boxW = labels.map((l) => Math.max(1, stringWidth(l)) + 2 * PAD2 + 2);
  const boxH = 3;
  const gaps = Array.from({ length: sat2(n, 1) }, (_, i) => Math.max(SEQ_GAP, Math.ceil(boxW[i] / 2) + Math.ceil(boxW[i + 1] / 2) + 1));
  const reqs = [];
  for (const item of seq.items) {
    if (item.kind === "message") {
      const tw = itemTextW(item.text);
      if (item.from !== item.to) {
        reqs.push([Math.min(item.from, item.to), Math.max(item.from, item.to), Math.max(tw + 2, 4)]);
      } else if (item.from + 1 < n) {
        reqs.push([item.from, item.from + 1, 5 + tw + 2]);
      }
    } else if (item.kind === "note") {
      const tw = stringWidth(item.text);
      const a = item.anchor;
      if (a.kind === "over" && a.from < a.to) {
        reqs.push([a.from, a.to, sat2(tw, 1)]);
      } else if (a.kind === "over") {
        const need = Math.ceil((tw + 4) / 2) + 2;
        if (a.from > 0)
          reqs.push([a.from - 1, a.from, need]);
        if (a.from + 1 < n)
          reqs.push([a.from, a.from + 1, need]);
      } else if (a.kind === "left" && a.at > 0) {
        reqs.push([a.at - 1, a.at, tw + 7]);
      } else if (a.kind === "right" && a.at + 1 < n) {
        reqs.push([a.at, a.at + 1, tw + 7]);
      }
    }
  }
  reqs.sort((a, b) => a[1] - a[0] - (b[1] - b[0]));
  for (const [l, r, need] of reqs) {
    let cur = 0;
    for (let i = l; i < r; i++)
      cur += gaps[i];
    if (cur < need)
      gaps[r - 1] += need - cur;
  }
  const xs = new Array(n);
  xs[0] = half2(boxW[0]);
  for (let i = 1; i < n; i++)
    xs[i] = xs[i - 1] + gaps[i - 1];
  let canvasW = xs[n - 1] + Math.ceil(boxW[n - 1] / 2) + 1;
  for (const item of seq.items) {
    if (item.kind === "message" && item.from === item.to) {
      canvasW = Math.max(canvasW, xs[item.from] + 5 + itemTextW(item.text) + 1);
    } else if (item.kind === "note") {
      const g = noteGeometry(xs, item.anchor, stringWidth(item.text));
      canvasW = Math.max(canvasW, g.x + g.w + 1);
    } else if (item.kind === "divider") {
      canvasW = Math.max(canvasW, stringWidth(item.text) + 4);
    }
  }
  const rows = [];
  let y = boxH + 1;
  for (const item of seq.items) {
    rows.push(y);
    y += rowHeight(item);
  }
  const bottomTop = y;
  const canvasH = bottomTop + boxH;
  if (canvasW * canvasH > MAX_CANVAS_CELLS2)
    return null;
  const canvas = new Canvas(canvasW, canvasH);
  for (let i = 0; i < n; i++) {
    for (const by of [0, bottomTop]) {
      drawBox(canvas, box(sat2(xs[i], half2(boxW[i])), by, boxW[i], boxH), [labels[i]], "rect");
    }
  }
  seq.items.forEach((item, k) => {
    if (item.kind !== "note")
      return;
    const g = noteGeometry(xs, item.anchor, stringWidth(item.text));
    drawBox(canvas, box(g.x, rows[k], g.w, 3), [item.text], "rect");
  });
  for (const x of xs) {
    canvas.junction(x, boxH - 1, D);
    canvas.segV(x, boxH, bottomTop - 1);
    canvas.junction(x, bottomTop, U);
  }
  seq.items.forEach((item, k) => {
    const r = rows[k];
    if (item.kind === "message")
      drawMessage(canvas, item, xs, r);
    else if (item.kind === "divider")
      drawDivider(canvas, item.text, r, canvasW);
  });
  canvas.finalizeMask();
  return canvas;
}
function rowHeight(item) {
  if (item.kind === "note")
    return 4;
  if (item.kind === "divider")
    return 2;
  if (item.from === item.to)
    return 4;
  return item.text !== null ? 3 : 2;
}
function drawMessage(canvas, item, xs, r) {
  const lineCh = item.dashed ? "\u254C" : "\u2500";
  if (item.from === item.to) {
    const x = xs[item.from];
    canvas.junction(x, r, R);
    canvas.set(x + 1, r, lineCh, "edge");
    canvas.set(x + 2, r, lineCh, "edge");
    canvas.set(x + 3, r, "\u256E", "edge");
    canvas.set(x + 3, r + 1, "\u2502", "edge");
    canvas.set(x + 1, r + 2, item.head === "cross" ? "\xD7" : "\u25C4", "edge");
    canvas.set(x + 2, r + 2, lineCh, "edge");
    canvas.set(x + 3, r + 2, "\u256F", "edge");
    if (item.text !== null)
      drawTextOverEdges(canvas, item.text, x + 5, r + 1, "text");
    return;
  }
  const x0 = xs[item.from];
  const x1 = xs[item.to];
  const rightward = x1 > x0;
  const arrowRow = item.text !== null ? r + 1 : r;
  const lo = Math.min(x0, x1);
  const hi = Math.max(x0, x1);
  canvas.junction(x0, arrowRow, rightward ? R : L);
  for (let x = lo + 1; x < hi; x++)
    canvas.set(x, arrowRow, lineCh, "edge");
  const headCh = item.head === "cross" ? "\xD7" : rightward ? "\u25B6" : "\u25C4";
  canvas.set(rightward ? x1 - 1 : x1 + 1, arrowRow, headCh, "edge");
  if (item.text !== null) {
    const span = hi - lo - 1;
    const t = fitLabel(item.text, Math.max(1, span));
    drawTextOverEdges(canvas, t, lo + 1 + half2(sat2(span, stringWidth(t))), r, "text");
  }
}
function drawDivider(canvas, text, r, canvasW) {
  for (let x = 0; x < canvasW; x++)
    canvas.set(x, r, "\u2500", "edge");
  drawTextOverEdges(canvas, ` ${fitLabel(text, sat2(canvasW, 4))} `, 2, r, "edgeLabel");
}
var PAD2, SEQ_GAP, MAX_CANVAS_CELLS2, sat2, half2, itemTextW, box;
var init_layout_seq = __esm({
  "projects/pi-extensions/node_modules/grok-mermaid/dist/layout-seq.js"() {
    init_canvas();
    init_labels();
    init_layout();
    init_width();
    PAD2 = 1;
    SEQ_GAP = 5;
    MAX_CANVAS_CELLS2 = 1 << 21;
    sat2 = (a, b) => Math.max(0, a - b);
    half2 = (n) => Math.floor(n / 2);
    itemTextW = (text) => text === null ? 0 : stringWidth(text);
    box = (x, y, w, h) => ({
      x,
      y,
      w,
      h,
      cx: x + half2(w),
      cy: y + 1,
      rank: 0
    });
  }
});

// projects/pi-extensions/node_modules/grok-mermaid/dist/parse.js
function flushStatement(cur, out) {
  const trimmed = cur.trim();
  if (trimmed !== "")
    out.push(trimmed);
  return "";
}
function splitStatements(line, out) {
  const chars = [...line];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (inQuotes) {
      if (c === '"')
        inQuotes = false;
      cur += c;
    } else if (c === '"') {
      inQuotes = true;
      cur += c;
    } else if (c === "%" && chars[i + 1] === "%") {
      break;
    } else if (c === ";") {
      cur = flushStatement(cur, out);
    } else {
      cur += c;
    }
  }
  flushStatement(cur, out);
}
function statementsOf(src) {
  const out = [];
  for (const line of srcLines(src))
    splitStatements(line, out);
  return out;
}
function splitOnce(s, sep) {
  const i = s.indexOf(sep);
  return i === -1 ? null : [s.slice(0, i), s.slice(i + sep.length)];
}
function headerKind(statements) {
  const header = statements[0];
  if (header === void 0)
    return null;
  const kind = firstWord(header);
  return kind === "" ? null : asciiLower(kind);
}
function diagramKind(src) {
  const kind = headerKind(statementsOf(src));
  if (kind === null)
    return null;
  if (kind === "graph" || kind === "flowchart")
    return "flowchart";
  if (kind.startsWith("statediagram"))
    return "state";
  if (kind.startsWith("classdiagram"))
    return "class";
  if (kind === "erdiagram")
    return "er";
  if (kind === "sequencediagram")
    return "sequence";
  return null;
}
function parseGraph(src) {
  const statements = statementsOf(src);
  const kind = headerKind(statements);
  if (kind !== "graph" && kind !== "flowchart")
    return null;
  const graph = new Graph(parseDir(words(statements[0])[1] ?? "TB"));
  const stack = [];
  for (const st of statements.slice(1)) {
    switch (asciiLower(firstWord(st))) {
      case "subgraph": {
        if (graph.groups.length >= MAX_GROUPS || stack.length >= MAX_GROUP_DEPTH)
          return null;
        const [id, label] = parseSubgraphDecl(st.slice("subgraph".length).trim());
        graph.groups.push({ id, label, parent: stack.at(-1) ?? null });
        stack.push(graph.groups.length - 1);
        graph.curGroup = stack.at(-1) ?? null;
        continue;
      }
      case "end":
        stack.pop();
        graph.curGroup = stack.at(-1) ?? null;
        continue;
      case "classdef":
      case "class":
      case "style":
      case "linkstyle":
      case "click":
      case "direction":
        continue;
      default:
        break;
    }
    parseStatement(st, graph);
    if (graph.overCap)
      return null;
  }
  return graph.nodes.length === 0 ? null : graph;
}
function parseSubgraphDecl(rest) {
  if (rest.startsWith('"')) {
    const close = rest.indexOf('"', 1);
    if (close !== -1) {
      const label = rest.slice(1, close);
      return [label, decodeHtmlEntities(label)];
    }
  }
  const open2 = rest.indexOf("[");
  if (open2 !== -1) {
    const id = rest.slice(0, open2).trim();
    const label = cleanLabel(rest.slice(open2 + 1).replace(/\]+$/, "").trim());
    if (id !== "" && label !== "")
      return [id, label];
  }
  return [rest, rest];
}
function parseStatement(st, graph) {
  const chars = [...st];
  let i = 0;
  const head = parseNodeGroup(chars, i, graph);
  if (!head) {
    graph.warnings.push(`dropped, does not start with a node: "${st}"`);
    return;
  }
  let prev = head.group;
  i = head.next;
  for (; ; ) {
    i = skipSpaces(chars, i);
    if (i >= chars.length)
      break;
    const link = parseLink(chars, i);
    if (!link) {
      graph.warnings.push(`dropped, expected a link: "${chars.slice(i).join("")}"`);
      break;
    }
    i = skipSpaces(chars, link.next);
    const target = parseNodeGroup(chars, i, graph);
    if (!target) {
      graph.warnings.push(`dropped, link has no target: "${st}"`);
      break;
    }
    i = target.next;
    for (const f of prev) {
      for (const t of target.group) {
        const reversed = link.left === "arrow" && link.right !== "arrow";
        const pushed = graph.pushEdge({
          from: reversed ? t : f,
          to: reversed ? f : t,
          label: link.label,
          headTo: reversed ? "arrow" : link.right,
          headFrom: reversed ? link.right : link.left,
          line: link.line
        });
        if (!pushed)
          return;
      }
    }
    prev = target.group;
  }
}
function parseNodeGroup(chars, start, graph) {
  const first = parseNode(chars, start, graph);
  if (!first)
    return null;
  const group = [first.index];
  let i = first.next;
  for (; ; ) {
    const j = skipSpaces(chars, i);
    if (chars[j] !== "&")
      break;
    const next = parseNode(chars, j + 1, graph);
    if (!next)
      return null;
    group.push(next.index);
    i = next.next;
  }
  return { group, next: i };
}
function skipSpaces(chars, i) {
  while (i < chars.length && (chars[i] === " " || chars[i] === "	"))
    i++;
  return i;
}
function parseNode(chars, start, graph) {
  let i = skipSpaces(chars, start);
  const idStart = i;
  while (i < chars.length && isIdChar(chars[i]))
    i++;
  if (i === idStart)
    return null;
  const id = chars.slice(idStart, i).join("");
  const shaped = readShapeAt(chars, i);
  if (shaped.unclosed !== void 0) {
    graph.warnings.push(`node "${id}": label is missing its closing \`${shaped.unclosed}\``);
  }
  const index = graph.nodeIndex(id, shaped.label, shaped.shape);
  if (index === null)
    return null;
  let next = shaped.after;
  if (chars[next] === ":" && chars[next + 1] === ":" && chars[next + 2] === ":") {
    let k = next + 3;
    while (k < chars.length && (isIdChar(chars[k]) || chars[k] === "-"))
      k++;
    while (k > next + 3 && chars[k - 1] === "-")
      k--;
    if (k > next + 3)
      next = k;
  }
  return { index, next };
}
function readShapeAt(chars, i) {
  const c = chars[i];
  const n = chars[i + 1];
  if (c === "[") {
    if (n === "[")
      return readShape(chars, i + 2, "]]", "rect");
    if (n === "(")
      return readShape(chars, i + 2, ")]", "round");
    return readShape(chars, i + 1, "]", "rect");
  }
  if (c === "(") {
    if (n === "(")
      return readShape(chars, i + 2, "))", "round");
    if (n === "[")
      return readShape(chars, i + 2, "])", "round");
    return readShape(chars, i + 1, ")", "round");
  }
  if (c === "{") {
    if (n === "{")
      return readShape(chars, i + 2, "}}", "diamond");
    return readShape(chars, i + 1, "}", "diamond");
  }
  if (c === ">")
    return readShape(chars, i + 1, "]", "rect");
  return { shape: "rect", label: null, after: i };
}
function readShape(chars, start, closer, shape) {
  let j = start;
  while (chars[j] === " " || chars[j] === "	")
    j++;
  const quoted = chars[j] === '"';
  let i = start;
  let text = "";
  let inQuotes = false;
  while (i < chars.length) {
    const c = chars[i];
    if (quoted && c === '"') {
      inQuotes = !inQuotes;
      text += c;
      i++;
      continue;
    }
    if (!inQuotes && chars.slice(i, i + closer.length).join("") === closer) {
      return { shape, label: cleanLabel(text), after: i + closer.length };
    }
    text += c;
    i++;
  }
  return { shape, label: cleanLabel(text), after: chars.length, unclosed: closer };
}
function parseLink(chars, start) {
  let i = skipSpaces(chars, start);
  let left = "none";
  if ((chars[i] === "o" || chars[i] === "x") && (chars[i + 1] === "-" || chars[i + 1] === "." || chars[i + 1] === "=")) {
    left = chars[i] === "o" ? "circle" : "cross";
    i++;
  }
  const opStart = i;
  while (i < chars.length && isLinkChar(chars[i]))
    i++;
  if (i === opStart)
    return null;
  const op1 = chars.slice(opStart, i).join("");
  if (left === "none" && op1.startsWith("<"))
    left = "arrow";
  let line = lineKind(op1);
  let right = op1.includes(">") ? "arrow" : "none";
  if (right === "none") {
    const trailing = trailingHead(chars, i);
    if (trailing) {
      right = trailing.head;
      i = trailing.next;
    }
  }
  if (chars[i] === "|") {
    i++;
    const lStart = i;
    while (i < chars.length && chars[i] !== "|")
      i++;
    const label = cleanLabel(chars.slice(lStart, i).join(""));
    if (chars[i] === "|")
      i++;
    return { left, right, line, label: nonEmpty(label), next: i };
  }
  if (right === "none") {
    const textStart = skipSpaces(chars, i);
    let j = textStart;
    while (j < chars.length && !isLinkChar(chars[j]))
      j++;
    if (j < chars.length && j > textStart && chars[j] !== "<") {
      const text = chars.slice(textStart, j).join("");
      const op2Start = j;
      while (j < chars.length && isLinkChar(chars[j]))
        j++;
      const op2 = chars.slice(op2Start, j).join("");
      if (op2.includes(">")) {
        right = "arrow";
      } else {
        const trailing = trailingHead(chars, j);
        if (trailing) {
          right = trailing.head;
          j = trailing.next;
        }
      }
      if (line === "solid")
        line = lineKind(op2);
      return { left, right, line, label: nonEmpty(cleanLabel(text)), next: j };
    }
  }
  return { left, right, line, label: null, next: i };
}
function lineKind(op) {
  if (op.includes("="))
    return "thick";
  if (op.includes("."))
    return "dotted";
  return "solid";
}
function trailingHead(chars, i) {
  const head = chars[i] === "o" ? "circle" : chars[i] === "x" ? "cross" : null;
  if (head === null)
    return null;
  const after = chars[i + 1];
  const boundary = after === void 0 || after === " " || after === "	" || after === "|" || after === "&" || after === ";";
  return boundary ? { head, next: i + 1 } : null;
}
function parseState(src) {
  const statements = statementsOf(src);
  const kind = headerKind(statements);
  if (kind === null || !kind.startsWith("statediagram"))
    return null;
  const graph = new Graph();
  let inNote = false;
  for (let st of statements.slice(1)) {
    if (inNote) {
      if (asciiLower(st) === "end note")
        inNote = false;
      continue;
    }
    st = dropStyleTags(st);
    const first = asciiLower(firstWord(st));
    if (first === "direction") {
      graph.dir = parseDir(words(st)[1] ?? "");
    } else if (first === "note") {
      if (!st.includes(":"))
        inNote = true;
    } else if (first === "state") {
      if (parseStateDecl(st, graph) === null)
        return null;
    } else if (["classdef", "class", "hide", "scale", "}", "--"].includes(first)) {
    } else if (st.includes("-->")) {
      if (parseTransition(st, graph) === null)
        return null;
    } else if (parseStateDesc(st, graph) === null) {
      return null;
    }
    if (graph.overCap)
      return null;
  }
  return graph.nodes.length === 0 ? null : graph;
}
function parseStateDecl(st, graph) {
  const rest = st.slice("state".length).trim().replace(/\{$/, "").trim();
  if (rest === "")
    return true;
  if (rest.startsWith('"')) {
    const close = rest.indexOf('"', 1);
    if (close === -1)
      return null;
    const label = rest.slice(1, close);
    const after = rest.slice(close + 1).trim();
    const id2 = after.startsWith("as") ? after.slice(2).trim() : label;
    return graph.nodeLabel(id2, decodeHtmlEntities(label)) === null ? null : true;
  }
  let shape = "round";
  let id = rest;
  let stereotyped = false;
  const pos = rest.indexOf("<<");
  if (pos !== -1) {
    const stereo = rest.slice(pos + 2).replace(/>>$/, "").trim();
    if (stereo === "choice")
      shape = "diamond";
    id = rest.slice(0, pos).trim();
    stereotyped = true;
  }
  if (id === "" || /\s/.test(id))
    return null;
  return graph.nodeIndex(id, stereotyped ? id : null, shape) === null ? null : true;
}
function parseTransition(st, graph) {
  let rest = st;
  let prev = null;
  for (; ; ) {
    const split = splitOnce(rest, "-->");
    if (!split)
      break;
    const [lhs, rhs] = split;
    const fromId = lhs.trimEnd().replace(/-+$/, "").trim();
    let from;
    if (prev !== null) {
      if (fromId !== "")
        return null;
      from = prev;
    } else {
      if (fromId === "")
        return null;
      const f = stateEndpoint(graph, fromId, true);
      if (f === null)
        return null;
      from = f;
    }
    const nextArrow = rhs.indexOf("-->");
    const toPartRaw = nextArrow === -1 ? rhs : rhs.slice(0, nextArrow);
    const tail = nextArrow === -1 ? "" : rhs.slice(nextArrow);
    const colon = splitOnce(toPartRaw, ":");
    const toPart = colon ? colon[0] : toPartRaw;
    const label = colon ? nonEmpty(decodeHtmlEntities(colon[1].trim())) : null;
    const toId = toPart.trimStart().replace(/^>+/, "").trimEnd().replace(/-+$/, "").trim();
    if (toId === "")
      return null;
    const to = stateEndpoint(graph, toId, false);
    if (to === null)
      return null;
    if (!graph.pushEdge({ from, to, label, headTo: "arrow", headFrom: "none", line: "solid" })) {
      return true;
    }
    prev = to;
    rest = tail;
  }
  return true;
}
function dropStyleTags(st) {
  const chars = [...st];
  const out = [];
  for (let i = 0; i < chars.length; ) {
    if (chars[i] === ":" && chars[i + 1] === ":" && chars[i + 2] === ":") {
      let k = i + 3;
      while (k < chars.length && (isIdChar(chars[k]) || chars[k] === "-"))
        k++;
      while (k > i + 3 && chars[k - 1] === "-")
        k--;
      if (k > i + 3) {
        i = k;
        continue;
      }
    }
    out.push(chars[i]);
    i++;
  }
  return out.join("");
}
function stateEndpoint(graph, id, isSource) {
  if (id === "[*]")
    return graph.nodeIndex(isSource ? "[*]start" : "[*]end", "\u25CF", "round");
  return graph.nodeIndex(id, null, "round");
}
function parseStateDesc(st, graph) {
  const split = splitOnce(st, ":");
  if (split) {
    const id = split[0].trim();
    const desc = split[1].trim();
    if (id === "" || /\s/.test(id) || desc === "")
      return null;
    return graph.nodeLabel(id, decodeHtmlEntities(desc)) === null ? null : true;
  }
  if (/\s/.test(st))
    return null;
  return graph.nodeIndex(st, null, "round") === null ? null : true;
}
function parseClass(src) {
  const statements = statementsOf(src);
  const kind = headerKind(statements);
  if (kind === null || !kind.startsWith("classdiagram"))
    return null;
  const graph = new Graph();
  const infos = [];
  const sync = () => {
    while (infos.length < graph.nodes.length)
      infos.push(emptyClassInfo());
  };
  const declare = (name) => {
    const idx = graph.nodeIndex(name, null, "rect");
    sync();
    return idx;
  };
  let curClass = null;
  for (let st of statements.slice(1)) {
    if (curClass !== null) {
      if (st === "}")
        curClass = null;
      else
        pushMember(infos[curClass], st);
      continue;
    }
    st = dropStyleTags(st);
    const first = asciiLower(firstWord(st));
    if (first === "direction") {
      graph.dir = parseDir(words(st)[1] ?? "");
      continue;
    }
    if ([
      "note",
      "callback",
      "click",
      "link",
      "style",
      "cssclass",
      "classdef",
      "namespace",
      "}"
    ].includes(first)) {
      continue;
    }
    if (first === "class") {
      const rest = st.slice("class".length).trim();
      const open2 = rest.endsWith("{");
      const name = open2 ? rest.slice(0, -1).trim() : rest;
      if (name === "" || /\s/.test(name))
        return null;
      const idx = declare(name);
      if (idx === null)
        return null;
      if (open2)
        curClass = idx;
      continue;
    }
    if (st.startsWith("<<")) {
      const split = splitOnce(st.slice(2), ">>");
      if (!split)
        return null;
      const name = split[1].trim();
      if (name === "" || /\s/.test(name))
        return null;
      const idx = declare(name);
      if (idx === null)
        return null;
      infos[idx].annotation = split[0].trim();
      continue;
    }
    const rel = parseClassRelation(st);
    if (rel) {
      const f = declare(rel.from);
      if (f === null)
        return null;
      const t = declare(rel.to);
      if (t === null)
        return null;
      if (graph.edges.length >= MAX_EDGES)
        return null;
      graph.edges.push({
        from: f,
        to: t,
        label: rel.label,
        headTo: rel.headTo,
        headFrom: rel.headFrom,
        line: rel.line
      });
      continue;
    }
    const member = splitOnce(st, ":");
    if (member) {
      const id = member[0].trim();
      const text = member[1].trim();
      if (id === "" || /\s/.test(id) || text === "")
        return null;
      const idx = declare(id);
      if (idx === null)
        return null;
      pushMember(infos[idx], text);
      continue;
    }
    return null;
  }
  if (graph.nodes.length === 0)
    return null;
  sync();
  return { graph, infos };
}
function pushMember(info, raw) {
  if (raw.startsWith("<<")) {
    const split = splitOnce(raw.slice(2), ">>");
    if (split)
      info.annotation = split[0].trim();
    return;
  }
  const member = decodeHtmlEntities(displayGenerics2(raw.trim()));
  const list = member.includes("(") ? info.methods : info.attrs;
  if (list.length < MAX_MEMBERS)
    list.push(member);
  else if (list.length === MAX_MEMBERS)
    list.push("\u2026");
}
function parseClassRelation(st) {
  const chars = [...st];
  let found = null;
  outer: for (let pos = 0; pos < chars.length; pos++) {
    const tail = chars.slice(pos, pos + MAX_CLASS_OP).join("");
    for (const [op, headFrom, headTo, line] of CLASS_OPS) {
      if (!tail.startsWith(op))
        continue;
      if (op.startsWith("o") && pos > 0 && isIdChar(chars[pos - 1]))
        continue;
      const after = chars[pos + [...op].length];
      if (op.endsWith("o") && after !== void 0 && isIdChar(after))
        continue;
      found = { pos, op, headFrom, headTo, line };
      break outer;
    }
  }
  if (!found)
    return null;
  const lhsRaw = chars.slice(0, found.pos).join("").trim();
  const rhsRaw = chars.slice(found.pos + [...found.op].length).join("").trim();
  const [lhs, cardFrom] = stripCardinalitySuffix(lhsRaw);
  const [rhs, cardTo] = stripCardinalityPrefix(rhsRaw);
  const split = splitOnce(rhs, ":");
  const toId = (split ? split[0] : rhs).trim();
  const relLabel = split ? nonEmpty(decodeHtmlEntities(split[1].trim())) : null;
  if (lhs === "" || toId === "" || /\s/.test(lhs) || /\s/.test(toId))
    return null;
  const label = nonEmpty([cardFrom, relLabel ?? "", cardTo].filter((s) => s !== "").join(" "));
  return {
    from: lhs,
    to: toId,
    headFrom: found.headFrom,
    headTo: found.headTo,
    line: found.line,
    label
  };
}
function stripCardinalitySuffix(s) {
  const t = s.trimEnd();
  if (t.endsWith('"')) {
    const rest = t.slice(0, -1);
    const q = rest.lastIndexOf('"');
    if (q !== -1)
      return [rest.slice(0, q).trimEnd(), rest.slice(q + 1)];
  }
  return [t, ""];
}
function stripCardinalityPrefix(s) {
  const t = s.trimStart();
  if (t.startsWith('"')) {
    const rest = t.slice(1);
    const q = rest.indexOf('"');
    if (q !== -1)
      return [rest.slice(q + 1).trimStart(), rest.slice(0, q)];
  }
  return [t, ""];
}
function displayGenerics2(s) {
  let out = "";
  let open2 = false;
  for (const c of s) {
    if (c === "~") {
      out += open2 ? ">" : "<";
      open2 = !open2;
    } else {
      out += c;
    }
  }
  return out;
}
function parseEr(src) {
  const statements = statementsOf(src);
  if (headerKind(statements) !== "erdiagram")
    return null;
  const graph = new Graph();
  const infos = [];
  let curEntity = null;
  for (const st of statements.slice(1)) {
    if (curEntity !== null) {
      if (st === "}")
        curEntity = null;
      else
        pushErAttribute(infos[curEntity], st);
      continue;
    }
    const rel = splitErRelationship(st);
    if (rel) {
      const tokens = words(rel.rel);
      if (tokens.length !== 3)
        return null;
      const op = parseErOp(tokens[1]);
      if (!op)
        return null;
      const f = erEntity(graph, infos, tokens[0]);
      if (f === null)
        return null;
      const t = erEntity(graph, infos, tokens[2]);
      if (t === null)
        return null;
      if (graph.edges.length >= MAX_EDGES)
        return null;
      const relLabel = rel.label === null ? "" : cleanLabel(rel.label);
      graph.edges.push({
        from: f,
        to: t,
        label: nonEmpty([op.cardL, relLabel, op.cardR].filter((s) => s !== "").join(" ")),
        headTo: "none",
        headFrom: "none",
        line: op.line
      });
      continue;
    }
    const open2 = st.endsWith("{");
    const decl = open2 ? st.slice(0, -1).trim() : st;
    if (decl === "" || words(decl).length !== 1)
      return null;
    const idx = erEntity(graph, infos, decl);
    if (idx === null)
      return null;
    if (open2)
      curEntity = idx;
  }
  if (graph.nodes.length === 0)
    return null;
  while (infos.length < graph.nodes.length)
    infos.push(emptyClassInfo());
  return { graph, infos };
}
function erEntity(graph, infos, token) {
  const open2 = token.indexOf("[");
  let idx;
  if (open2 !== -1) {
    const id = token.slice(0, open2);
    const label = cleanLabel(token.slice(open2 + 1).replace(/\]+$/, ""));
    if (id === "" || label === "")
      return null;
    idx = graph.nodeLabel(id, label);
  } else {
    idx = graph.nodeIndex(token, null, "rect");
  }
  if (idx === null)
    return null;
  while (infos.length < graph.nodes.length)
    infos.push(emptyClassInfo());
  return idx;
}
function splitErRelationship(st) {
  const split = splitOnce(st, ":");
  const rel = split ? split[0] : st;
  const label = split ? split[1].trim() : null;
  return words(rel).some((t) => parseErOp(t) !== null) ? { rel, label } : null;
}
function parseErOp(tok) {
  if (tok.length !== 6 || !isAscii(tok))
    return null;
  const mid = tok.slice(2, 4);
  const line = mid === "--" ? "solid" : mid === ".." ? "dotted" : null;
  if (line === null)
    return null;
  const cardL = erCard(tok.slice(0, 2));
  const cardR = erCard(tok.slice(4, 6));
  return cardL === null || cardR === null ? null : { cardL, cardR, line };
}
function erCard(tok) {
  switch (tok) {
    case "|o":
    case "o|":
      return "0..1";
    case "||":
      return "1";
    case "}o":
    case "o{":
      return "0..*";
    case "}|":
    case "|{":
      return "1..*";
    default:
      return null;
  }
}
function pushErAttribute(info, raw) {
  const parts = [];
  for (const tok of words(raw)) {
    if (tok.startsWith('"'))
      break;
    parts.push(tok);
  }
  if (parts.length === 0)
    return;
  const line = decodeHtmlEntities(parts.join(" "));
  if (info.attrs.length < MAX_MEMBERS)
    info.attrs.push(line);
  else if (info.attrs.length === MAX_MEMBERS)
    info.attrs.push("\u2026");
}
function parseSequence(src) {
  const statements = statementsOf(src);
  if (headerKind(statements) !== "sequencediagram")
    return null;
  const seq = new Sequence();
  let autonumber = false;
  let msgCount = 0;
  const blocks = [];
  for (const st of statements.slice(1)) {
    const first = firstWord(st);
    const lower = asciiLower(first);
    if (lower === "participant" || lower === "actor") {
      const rest = st.slice(first.length).trim();
      if (rest === "")
        return null;
      const as = splitOnce(rest, " as ");
      if (seq.participant(as ? as[0].trim() : rest, as ? cleanLabel(as[1]) : null) === null) {
        return null;
      }
      continue;
    }
    if (lower === "autonumber") {
      autonumber = true;
      continue;
    }
    if ([
      "activate",
      "deactivate",
      "create",
      "destroy",
      "title",
      "acctitle",
      "accdescr",
      "links",
      "link",
      "properties"
    ].includes(lower)) {
      continue;
    }
    if (lower === "note") {
      const note = parseNoteAnchor(st.slice(first.length).trim(), seq);
      if (!note)
        return null;
      if (seq.items.length >= MAX_EDGES)
        return null;
      seq.items.push({ kind: "note", anchor: note.anchor, text: note.text });
      continue;
    }
    if (["loop", "alt", "opt", "par", "critical", "break", "else", "and", "option"].includes(lower)) {
      if (["else", "and", "option"].includes(lower)) {
        if (blocks.at(-1) !== true)
          continue;
      } else {
        blocks.push(true);
      }
      if (seq.items.length >= MAX_EDGES)
        return null;
      seq.items.push({ kind: "divider", text: decodeHtmlEntities(st) });
      continue;
    }
    if (lower === "rect" || lower === "box") {
      blocks.push(false);
      continue;
    }
    if (lower === "end") {
      if (blocks.pop() === true) {
        if (seq.items.length >= MAX_EDGES)
          return null;
        seq.items.push({ kind: "divider", text: "end" });
      }
      continue;
    }
    const msg = parseSeqMessage(st, seq);
    if (!msg)
      return null;
    let text = msg.text;
    if (autonumber) {
      msgCount++;
      text = text === null ? `${msgCount}.` : `${msgCount}. ${text}`;
    }
    if (seq.items.length >= MAX_EDGES)
      return null;
    seq.items.push({
      kind: "message",
      from: msg.from,
      to: msg.to,
      text,
      dashed: msg.dashed,
      head: msg.head
    });
  }
  return seq.labels.length === 0 ? null : seq;
}
function parseNoteAnchor(rest, seq) {
  const lower = asciiLower(rest);
  let kind;
  let idsAndText;
  if (lower.startsWith("over ")) {
    kind = "over";
    idsAndText = rest.slice("over ".length);
  } else if (lower.startsWith("left of ")) {
    kind = "left";
    idsAndText = rest.slice("left of ".length);
  } else if (lower.startsWith("right of ")) {
    kind = "right";
    idsAndText = rest.slice("right of ".length);
  } else {
    return null;
  }
  const split = splitOnce(idsAndText, ":");
  if (!split)
    return null;
  const text = decodeHtmlEntities(split[1].trim());
  const parts = split[0].split(",").map((s) => s.trim()).filter((s) => s !== "");
  if (parts.length === 0)
    return null;
  const a = seq.participant(parts[0], null);
  if (a === null)
    return null;
  if (kind !== "over")
    return { text, anchor: { kind, at: a } };
  let b = a;
  if (parts[1] !== void 0) {
    const second = seq.participant(parts[1], null);
    if (second === null)
      return null;
    b = second;
  }
  return { text, anchor: { kind: "over", from: Math.min(a, b), to: Math.max(a, b) } };
}
function parseSeqMessage(st, seq) {
  const chars = [...st];
  let found = null;
  outer: for (let pos = 0; pos < chars.length; pos++) {
    const tail = chars.slice(pos, pos + MAX_SEQ_OP).join("");
    for (const [op, dashed, head] of SEQ_OPS) {
      if (tail.startsWith(op)) {
        found = { pos, op, dashed, head };
        break outer;
      }
    }
  }
  if (!found)
    return null;
  const fromId = chars.slice(0, found.pos).join("").trim();
  if (fromId === "")
    return null;
  const rest = chars.slice(found.pos + [...found.op].length).join("").trimStart().replace(/^[+-]+/, "");
  const split = splitOnce(rest, ":");
  const toId = (split ? split[0] : rest).trim();
  const text = split ? nonEmpty(decodeHtmlEntities(split[1].trim())) : null;
  if (toId === "")
    return null;
  const from = seq.participant(fromId, null);
  if (from === null)
    return null;
  const to = seq.participant(toId, null);
  if (to === null)
    return null;
  return { from, to, text, dashed: found.dashed, head: found.head };
}
var firstWord, words, nonEmpty, isLinkChar, CLASS_OPS, MAX_CLASS_OP, isAscii, SEQ_OPS, MAX_SEQ_OP, Sequence;
var init_parse = __esm({
  "projects/pi-extensions/node_modules/grok-mermaid/dist/parse.js"() {
    init_graph();
    init_labels();
    firstWord = (s) => s.split(/\s+/).filter((w) => w !== "")[0] ?? "";
    words = (s) => s.split(/\s+/).filter((w) => w !== "");
    nonEmpty = (s) => s === "" ? null : s;
    isLinkChar = (c) => c === "-" || c === "." || c === "=" || c === "<" || c === ">";
    CLASS_OPS = [
      ["<|--", "triangle", "none", "solid"],
      ["--|>", "none", "triangle", "solid"],
      ["<|..", "triangle", "none", "dotted"],
      ["..|>", "none", "triangle", "dotted"],
      ["*--", "diamondFill", "none", "solid"],
      ["--*", "none", "diamondFill", "solid"],
      ["o--", "diamondOpen", "none", "solid"],
      ["--o", "none", "diamondOpen", "solid"],
      ["<--", "arrow", "none", "solid"],
      ["-->", "none", "arrow", "solid"],
      ["<..", "arrow", "none", "dotted"],
      ["..>", "none", "arrow", "dotted"],
      ["--", "none", "none", "solid"],
      ["..", "none", "none", "dotted"]
    ];
    MAX_CLASS_OP = 4;
    isAscii = (s) => {
      for (let i = 0; i < s.length; i++)
        if (s.charCodeAt(i) > 127)
          return false;
      return true;
    };
    SEQ_OPS = [
      ["-->>", true, "arrow"],
      ["->>", false, "arrow"],
      ["--x", true, "cross"],
      ["-x", false, "cross"],
      ["--)", true, "arrow"],
      ["-)", false, "arrow"],
      ["-->", true, "arrow"],
      ["->", false, "arrow"]
    ];
    MAX_SEQ_OP = 4;
    Sequence = class {
      labels = [];
      index = /* @__PURE__ */ new Map();
      items = [];
      participant(id, label) {
        const existing = this.index.get(id);
        if (existing !== void 0) {
          if (label !== null)
            this.labels[existing] = label;
          return existing;
        }
        if (this.labels.length >= MAX_NODES)
          return null;
        this.index.set(id, this.labels.length);
        this.labels.push(label ?? id);
        return this.labels.length - 1;
      }
    };
  }
});

// projects/pi-extensions/node_modules/grok-mermaid/dist/ansi.js
function toAnsi(art, theme = DEFAULT_THEME) {
  return art.styled.map((row) => row.map((span) => {
    const sgr = theme[span.cls];
    return sgr === void 0 ? span.text : `${ESC3}[${sgr}m${span.text}${ESC3}[0m`;
  }).join(""));
}
var ESC3, DEFAULT_THEME;
var init_ansi = __esm({
  "projects/pi-extensions/node_modules/grok-mermaid/dist/ansi.js"() {
    ESC3 = String.fromCharCode(27);
    DEFAULT_THEME = {
      border: "2",
      edge: "36",
      edgeLabel: "2;36",
      title: "1"
    };
  }
});

// projects/pi-extensions/node_modules/grok-mermaid/dist/source-box.js
function sourceBox(src, maxWidth) {
  src = stripControls(src);
  const header = src.split(/\s+/).filter((w) => w !== "")[0] ?? "diagram";
  const title = ` mermaid: ${header} `;
  const limit = maxWidth === void 0 ? void 0 : Math.max(8, sat3(maxWidth, 4));
  const body = srcLines(src).map((l) => l.replace(/\s+$/, "")).reduce((acc, l) => {
    if (!acc.started && l === "")
      return acc;
    acc.started = true;
    acc.lines.push(...chunkLine(l, limit));
    return acc;
  }, { started: false, lines: [] }).lines;
  const contentW = Math.max(stringWidth(title), ...body.map(stringWidth), 0);
  const inner = contentW + 2;
  const plain = [];
  const styled = [];
  const rule = "\u2500".repeat(sat3(inner, stringWidth(title)));
  plain.push(`\u256D${title}${rule}\u256E`);
  styled.push([
    { text: "\u256D", cls: "border" },
    { text: title, cls: "title" },
    { text: `${rule}\u256E`, cls: "border" }
  ]);
  for (const line of body) {
    const pad = " ".repeat(sat3(contentW, stringWidth(line)));
    plain.push(`\u2502 ${line}${pad} \u2502`);
    styled.push([
      { text: "\u2502 ", cls: "border" },
      { text: line, cls: "text" },
      { text: `${pad} \u2502`, cls: "border" }
    ]);
  }
  const bottom = `\u2570${"\u2500".repeat(inner)}\u256F`;
  plain.push(bottom);
  styled.push([{ text: bottom, cls: "border" }]);
  return { plain, styled, width: inner + 2, warnings: [] };
}
function chunkLine(line, limit) {
  if (limit === void 0 || stringWidth(line) <= limit)
    return [line];
  const out = [];
  let cur = "";
  let curW = 0;
  for (const [c, cw] of measured(line)) {
    if (curW + cw > limit && cur !== "") {
      out.push(cur);
      cur = "";
      curW = 0;
    }
    cur += c;
    curW += cw;
  }
  if (cur !== "")
    out.push(cur);
  return out;
}
var sat3;
var init_source_box = __esm({
  "projects/pi-extensions/node_modules/grok-mermaid/dist/source-box.js"() {
    init_labels();
    init_width();
    sat3 = (a, b) => Math.max(0, a - b);
  }
});

// projects/pi-extensions/node_modules/grok-mermaid/dist/index.js
var dist_exports = {};
__export(dist_exports, {
  DEFAULT_THEME: () => DEFAULT_THEME,
  diagramKind: () => diagramKind,
  render: () => render,
  sourceBox: () => sourceBox,
  toAnsi: () => toAnsi
});
function render(src) {
  src = stripControls(src);
  if (src.trim() === "")
    return null;
  const drawn = attempt(src);
  if (drawn === null)
    return null;
  return { ...drawn.canvas.toLines(), warnings: drawn.warnings };
}
function attempt(src) {
  const drawn = draw(src);
  if (drawn !== null)
    return drawn;
  const body = src.replace(/\s+$/, "");
  const cut = body.lastIndexOf("\n");
  if (cut === -1)
    return null;
  const salvaged = draw(body.slice(0, cut));
  if (salvaged === null)
    return null;
  const dropped = body.slice(cut + 1).trim();
  return {
    canvas: salvaged.canvas,
    warnings: [...salvaged.warnings, `dropped, unreadable final line: "${dropped}"`]
  };
}
function draw(src) {
  const plain = (canvas) => canvas === null ? null : { canvas, warnings: [] };
  switch (diagramKind(src)) {
    case "flowchart": {
      const graph = parseGraph(src);
      if (graph === null)
        return null;
      const canvas = graph.groups.length === 0 ? layoutFlowchart(graph) : layoutGrouped(graph);
      return canvas === null ? null : { canvas, warnings: graph.warnings };
    }
    case "state": {
      const state = parseState(src);
      return state === null ? null : plain(layoutFlowchart(state));
    }
    case "class": {
      const cls = parseClass(src);
      return cls === null ? null : plain(layoutClass(cls.graph, cls.infos));
    }
    case "er": {
      const er = parseEr(src);
      return er === null ? null : plain(layoutClass(er.graph, er.infos));
    }
    case "sequence": {
      const seq = parseSequence(src);
      return seq === null ? null : plain(layoutSequence(seq));
    }
    default:
      return null;
  }
}
var init_dist = __esm({
  "projects/pi-extensions/node_modules/grok-mermaid/dist/index.js"() {
    init_labels();
    init_layout();
    init_layout_seq();
    init_parse();
    init_ansi();
    init_parse();
    init_source_box();
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/mermaid.ts
import * as PiTui from "@earendil-works/pi-tui";
function supportsRichMarkdown() {
  return typeof PiTui.renderLatex === "function" && typeof PiTui.Marked === "function";
}
function prepareMermaidRenderer() {
  if (!supportsRichMarkdown() || renderMermaid || loadFailed) return void 0;
  loadPromise ??= Promise.resolve().then(() => (init_dist(), dist_exports)).then((module) => {
    renderMermaid = module.render;
  }).catch(() => {
    loadFailed = true;
  });
  return loadPromise;
}
function prepareMenuScreenRendering(screen) {
  if (screen.kind === "review") {
    return documentNeedsMermaid(screen.content, screen.format) ? prepareMermaidRenderer() : void 0;
  }
  if (screen.kind === "browse") {
    return screen.items.some((item) => documentNeedsMermaid(item.detailDocument?.content, item.detailDocument?.format)) ? prepareMermaidRenderer() : void 0;
  }
  return void 0;
}
function mermaidMarkdownTransform(theme) {
  if (!renderMermaid || !supportsRichMarkdown()) return void 0;
  const markdownParser = new PiTui.Marked();
  return (markdown, availableWidth) => markdownParser.lexer(markdown).map((token) => renderToken(token, availableWidth, theme)).join("");
}
function documentNeedsMermaid(content, format) {
  if (format?.kind !== "markdown" || format.renderMermaid === false || content === void 0 || !supportsRichMarkdown()) {
    return false;
  }
  return markdownNeedsMermaid(sanitizeDocumentText(content));
}
function markdownNeedsMermaid(markdown) {
  if (!/(?:^|\n)[\t ]{0,3}(?:`{3,}|~{3,})[\t ]*mermaid(?:[\t \n]|$)/iu.test(markdown)) {
    return false;
  }
  return new PiTui.Marked().lexer(markdown).some(isMermaid);
}
function renderToken(token, availableWidth, theme) {
  if (!isMermaid(token) || !renderMermaid) return token.raw;
  let art;
  try {
    art = renderMermaid(token.text);
  } catch {
    return token.raw;
  }
  if (!art || art.width > Math.max(1, availableWidth)) return token.raw;
  if (art.warnings.length > 0) return warningFallback(token.raw, art.warnings, theme);
  return `${themedLines(art, theme).map(codeSpan).join("  \n")}
`;
}
function isMermaid(token) {
  return token.type === "code" && token.lang?.trim().split(/\s+/u, 1)[0]?.toLowerCase() === "mermaid";
}
function warningFallback(raw, warnings, theme) {
  const suffix = warnings.length > 1 ? ` (+${warnings.length - 1} more)` : "";
  const warning = sanitizeTerminalText(`Mermaid diagram not rendered: ${warnings[0] ?? "incomplete source"}${suffix}`);
  return `${raw}
${codeSpan(theme.fg("warning", warning))}  
`;
}
function themedLines(art, theme) {
  return art.styled.map((row) => row.map((span) => styleSpan(span, theme)).join(""));
}
function styleSpan(span, theme) {
  switch (span.cls) {
    case "border":
      return theme.fg("borderMuted", span.text);
    case "text":
      return theme.fg("text", span.text);
    case "edge":
      return theme.fg("accent", span.text);
    case "edgeLabel":
      return theme.fg("muted", span.text);
    case "title":
      return theme.fg("accent", theme.bold(span.text));
    case "none":
      return span.text;
  }
}
function codeSpan(line) {
  const content = line || "\xA0";
  const longestBacktickRun = Math.max(0, ...Array.from(content.matchAll(/`+/gu), (match) => match[0].length));
  const fence = "`".repeat(longestBacktickRun + 1);
  const padding = content.startsWith("`") || content.endsWith("`") ? " " : "";
  return `${fence}${padding}${content}${padding}${fence}`;
}
var renderMermaid, loadPromise, loadFailed;
var init_mermaid = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/mermaid.ts"() {
    init_terminal_text();
    init_document_sanitization();
    loadFailed = false;
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/syntax-highlighting.ts
import { createRequire } from "node:module";
function getLanguageFromPath(filePath) {
  const extension = filePath.split(".").pop()?.toLowerCase();
  return extension ? LANGUAGE_BY_EXTENSION[extension] : void 0;
}
function highlightCode(code, language, theme) {
  if (!language) return plainCode(code, theme);
  const hljs = loadHighlighter();
  if (!hljs.getLanguage(language)) return plainCode(code, theme);
  try {
    const html = hljs.highlight(code, { language, ignoreIllegals: true }).value;
    return theme.fg("mdCodeBlock", renderHighlightedHtml(html, syntaxFormatters(theme)));
  } catch {
    return theme.fg("mdCodeBlock", code);
  }
}
function loadHighlighter() {
  if (highlighter) return highlighter;
  const loaded = require2("highlight.js");
  const candidate = highlightApi(loaded) ?? highlightApi(moduleDefault(loaded));
  if (!candidate) throw new TypeError("highlight.js did not expose its expected API");
  highlighter = candidate;
  return candidate;
}
function highlightApi(value) {
  if (!value || typeof value !== "object") return void 0;
  const candidate = value;
  return typeof candidate.getLanguage === "function" && typeof candidate.highlight === "function" ? candidate : void 0;
}
function moduleDefault(value) {
  return value && typeof value === "object" && "default" in value ? value.default : void 0;
}
function plainCode(code, theme) {
  return theme.fg("mdCodeBlock", theme.fg("mdCodeBlock", code));
}
function syntaxFormatters(theme) {
  const formatters = {};
  for (const [scope, color] of Object.entries(SCOPE_COLORS)) {
    formatters[scope] = (text) => theme.fg(color, text);
  }
  formatters.emphasis = (text) => theme.italic?.(text) ?? text;
  formatters.strong = (text) => theme.bold(text);
  formatters.link = (text) => theme.underline?.(text) ?? text;
  return formatters;
}
function renderHighlightedHtml(html, formatters) {
  let output = "";
  let textBuffer = "";
  const scopes = [];
  const flush = () => {
    if (!textBuffer) return;
    output += activeFormatter(scopes, formatters)?.(textBuffer) ?? textBuffer;
    textBuffer = "";
  };
  for (let index = 0; index < html.length; ) {
    if (html.startsWith("<span", index)) {
      const tagEnd = html.indexOf(">", index + 5);
      if (tagEnd >= 0) {
        flush();
        scopes.push(scopeFromTag(html.slice(index, tagEnd + 1)));
        index = tagEnd + 1;
        continue;
      }
    }
    if (html.startsWith("</span>", index)) {
      flush();
      scopes.pop();
      index += "</span>".length;
      continue;
    }
    if (html[index] === "&") {
      const entityEnd = html.indexOf(";", index + 1);
      if (entityEnd >= 0) {
        const decoded = decodeEntity(html.slice(index + 1, entityEnd));
        if (decoded !== void 0) {
          textBuffer += decoded;
          index = entityEnd + 1;
          continue;
        }
      }
    }
    textBuffer += html[index];
    index += 1;
  }
  flush();
  return output;
}
function scopeFromTag(tag) {
  const classValue = /\sclass\s*=\s*(?:"([^"]*)"|'([^']*)')/u.exec(tag)?.slice(1).find(Boolean);
  return classValue?.split(/\s+/u).find((className) => className.startsWith("hljs-"))?.slice("hljs-".length);
}
function activeFormatter(scopes, formatters) {
  for (let index = scopes.length - 1; index >= 0; index -= 1) {
    const scope = scopes[index];
    if (!scope) continue;
    const exact = formatters[scope];
    if (exact) return exact;
    const prefix = scope.split(/[.-]/u)[0];
    if (prefix && formatters[prefix]) return formatters[prefix];
  }
  return void 0;
}
function decodeEntity(entity) {
  const named = {
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    quot: '"'
  };
  if (named[entity] !== void 0) return named[entity];
  const radix = entity.startsWith("#x") || entity.startsWith("#X") ? 16 : 10;
  const digits = entity.startsWith("#x") || entity.startsWith("#X") ? entity.slice(2) : entity.slice(1);
  if (!entity.startsWith("#") || !digits) return void 0;
  const codePoint = Number.parseInt(digits, radix);
  if (!Number.isSafeInteger(codePoint) || codePoint < 0 || codePoint > 1114111) return void 0;
  try {
    return String.fromCodePoint(codePoint);
  } catch {
    return void 0;
  }
}
var require2, highlighter, LANGUAGE_BY_EXTENSION, SCOPE_COLORS;
var init_syntax_highlighting = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/syntax-highlighting.ts"() {
    require2 = createRequire(import.meta.url);
    LANGUAGE_BY_EXTENSION = {
      ts: "typescript",
      tsx: "typescript",
      js: "javascript",
      jsx: "javascript",
      mjs: "javascript",
      cjs: "javascript",
      py: "python",
      rb: "ruby",
      rs: "rust",
      go: "go",
      java: "java",
      kt: "kotlin",
      swift: "swift",
      c: "c",
      h: "c",
      cpp: "cpp",
      cc: "cpp",
      cxx: "cpp",
      hpp: "cpp",
      cs: "csharp",
      php: "php",
      sh: "bash",
      bash: "bash",
      zsh: "bash",
      fish: "fish",
      ps1: "powershell",
      sql: "sql",
      html: "html",
      htm: "html",
      css: "css",
      scss: "scss",
      sass: "sass",
      less: "less",
      json: "json",
      yaml: "yaml",
      yml: "yaml",
      toml: "toml",
      xml: "xml",
      md: "markdown",
      markdown: "markdown",
      dockerfile: "dockerfile",
      makefile: "makefile",
      cmake: "cmake",
      lua: "lua",
      perl: "perl",
      r: "r",
      scala: "scala",
      clj: "clojure",
      ex: "elixir",
      exs: "elixir",
      erl: "erlang",
      hs: "haskell",
      ml: "ocaml",
      vim: "vim",
      graphql: "graphql",
      proto: "protobuf",
      tf: "hcl",
      hcl: "hcl"
    };
    SCOPE_COLORS = {
      keyword: "syntaxKeyword",
      built_in: "syntaxType",
      literal: "syntaxNumber",
      number: "syntaxNumber",
      regexp: "syntaxString",
      string: "syntaxString",
      comment: "syntaxComment",
      doctag: "syntaxComment",
      meta: "muted",
      function: "syntaxFunction",
      title: "syntaxFunction",
      class: "syntaxType",
      type: "syntaxType",
      tag: "syntaxPunctuation",
      name: "syntaxKeyword",
      attr: "syntaxVariable",
      variable: "syntaxVariable",
      params: "syntaxVariable",
      operator: "syntaxOperator",
      punctuation: "syntaxPunctuation",
      addition: "toolDiffAdded",
      deletion: "toolDiffRemoved"
    };
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/document-formatting.ts
import * as PiTui2 from "@earendil-works/pi-tui";
function createDocumentLineCache(theme, includeSearchMetadata = false) {
  let cached;
  const presentation = (content, format, width) => {
    const identity2 = documentFormatIdentity(format);
    if (cached?.content === content && cached.formatKind === identity2.kind && cached.language === identity2.language && cached.filePath === identity2.filePath && cached.renderLatex === identity2.renderLatex && cached.renderMermaid === identity2.renderMermaid && cached.richMarkdown === identity2.richMarkdown && cached.width === width) {
      return cached.presentation;
    }
    const next = formatDocumentPresentation(content, format, width, theme, includeSearchMetadata);
    cached = {
      content,
      formatKind: identity2.kind,
      language: identity2.language,
      filePath: identity2.filePath,
      renderLatex: identity2.renderLatex,
      renderMermaid: identity2.renderMermaid,
      richMarkdown: identity2.richMarkdown,
      width,
      presentation: next
    };
    return next;
  };
  return {
    presentation,
    lines(content, format, width) {
      return presentation(content, format, width).lines;
    },
    invalidate() {
      cached = void 0;
    }
  };
}
function formatDocumentPresentation(content, format, width, theme, includeSearchMetadata = true) {
  const resolvedFormat = format ?? { kind: "text" };
  if (resolvedFormat.kind === "markdown") {
    const prepared = prepareMarkdownDocument(content, resolvedFormat, width, theme);
    const lines2 = renderMarkdownDocument(prepared, resolvedFormat, width, theme);
    const searchLines = markdownSearchLines(lines2);
    if (!includeSearchMetadata) {
      return {
        lines: lines2,
        searchLines,
        softWrapAfter: lines2.map(() => false),
        ignoreLeadingWhitespace: lines2.map(() => false),
        searchSources: []
      };
    }
    const referenceWidth = markdownReferenceWidth(prepared, width);
    const referenceLines = renderMarkdownDocument(prepared, resolvedFormat, referenceWidth, theme);
    const referenceSearchLines = markdownSearchLines(referenceLines);
    const boundaryLines = renderMarkdownDocument(prepared, resolvedFormat, referenceWidth + 1, theme);
    const boundarySearchLines = markdownSearchLines(boundaryLines);
    const referenceSoftWrapAfter = markdownSoftWrapAfter(
      referenceSearchLines,
      markdownReferenceText(boundarySearchLines, []),
      1
    );
    const softWrapAfter = markdownSoftWrapAfter(
      searchLines,
      markdownReferenceText(referenceSearchLines, referenceSoftWrapAfter)
    );
    return {
      lines: lines2,
      searchLines,
      softWrapAfter,
      ignoreLeadingWhitespace: searchLines.map((_, index) => softWrapAfter[index - 1] ?? false),
      searchSources: markdownTableSearchSources(lines2, referenceLines, boundaryLines)
    };
  }
  if (resolvedFormat.kind === "diff") {
    const diff = formatDiffDocument(content, width, theme);
    return {
      lines: diff.lines,
      searchLines: diff.lines,
      softWrapAfter: diff.softWrapAfter,
      ignoreLeadingWhitespace: diff.lines.map(() => false),
      searchSources: []
    };
  }
  const segments = documentSegments(content, width);
  const lines = resolvedFormat.kind === "code" ? segments.map(({ text }) => {
    const language = resolvedFormat.language ?? (resolvedFormat.filePath ? getLanguageFromPath(resolvedFormat.filePath) : void 0);
    return highlightCode(text, language, theme);
  }) : segments.map(({ text }) => theme.fg("text", text));
  return {
    lines,
    searchLines: lines,
    softWrapAfter: segments.map(({ softWrapAfter }) => softWrapAfter),
    ignoreLeadingWhitespace: lines.map(() => false),
    searchSources: []
  };
}
function formatDiffDocument(content, width, theme) {
  const sourceLines = sanitizeDocumentText(content).split("\n");
  const fileHeaderLines = findDiffFileHeaderLines(sourceLines);
  const lines = [];
  const softWrapAfter = [];
  let remainingIntralineCodeUnits = MAX_INTRALINE_DOCUMENT_CODE_UNITS;
  const append = (rendered) => {
    lines.push(...rendered);
    softWrapAfter.push(...rendered.map((_, index) => index < rendered.length - 1));
  };
  for (let index = 0; index < sourceLines.length; ) {
    const source = sourceLines[index] ?? "";
    const parsed = fileHeaderLines.has(index) ? void 0 : parseChangedDiffLine(source);
    if (parsed?.marker === "-") {
      const removed = [];
      while (index < sourceLines.length) {
        const candidate = fileHeaderLines.has(index) ? void 0 : parseChangedDiffLine(sourceLines[index] ?? "");
        if (candidate?.marker !== "-") break;
        removed.push(candidate);
        index += 1;
      }
      const added = [];
      while (index < sourceLines.length) {
        const candidate = fileHeaderLines.has(index) ? void 0 : parseChangedDiffLine(sourceLines[index] ?? "");
        if (candidate?.marker !== "+") break;
        added.push(candidate);
        index += 1;
      }
      const pairCodeUnits = (removed[0]?.content.length ?? 0) + (added[0]?.content.length ?? 0);
      if (removed.length === 1 && added.length === 1 && pairCodeUnits <= MAX_INTRALINE_PAIR_CODE_UNITS && pairCodeUnits <= remainingIntralineCodeUnits) {
        const removedLine = removed[0];
        const addedLine = added[0];
        if (removedLine && addedLine) {
          remainingIntralineCodeUnits -= pairCodeUnits;
          const expandedRemoved = expandChangedDiffLine(removedLine);
          const expandedAdded = expandChangedDiffLine(addedLine);
          const paired = pairedDiffParts(expandedRemoved.content, expandedAdded.content);
          append(renderStyledDiffLine(expandedRemoved.prefix, paired.removed, width, "toolDiffRemoved", theme));
          append(renderStyledDiffLine(expandedAdded.prefix, paired.added, width, "toolDiffAdded", theme));
        }
      } else {
        for (const line of removed) append(renderPlainDiffLine(line, width, "toolDiffRemoved", theme));
        for (const line of added) append(renderPlainDiffLine(line, width, "toolDiffAdded", theme));
      }
      continue;
    }
    if (parsed?.marker === "+") {
      append(renderPlainDiffLine(parsed, width, "toolDiffAdded", theme));
      index += 1;
      continue;
    }
    const role = source.startsWith("@@") ? "accent" : "toolDiffContext";
    append(renderStyledDiffLine("", [{ text: expandDiffTabs(source), changed: false }], width, role, theme));
    index += 1;
  }
  return { lines, softWrapAfter };
}
function findDiffFileHeaderLines(lines) {
  const headers = /* @__PURE__ */ new Set();
  let hunk;
  let filePreamble = false;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    if (line.startsWith("diff --git ")) {
      hunk = void 0;
      filePreamble = true;
      continue;
    }
    const nextHunk = parseDiffHunkHeader(line);
    if (nextHunk) {
      hunk = nextHunk;
      filePreamble = false;
      continue;
    }
    if (hunk) {
      if (line.startsWith(" ")) {
        hunk.old -= 1;
        hunk.added -= 1;
      } else if (line.startsWith("-")) hunk.old -= 1;
      else if (line.startsWith("+")) hunk.added -= 1;
      else if (!line.startsWith("\\")) hunk = void 0;
      if (hunk && hunk.old <= 0 && hunk.added <= 0) hunk = void 0;
      continue;
    }
    if (line.startsWith("---") && lines[index + 1]?.startsWith("+++") && (filePreamble || lines[index + 2]?.startsWith("@@"))) {
      headers.add(index);
      headers.add(index + 1);
      index += 1;
      filePreamble = false;
    }
  }
  return headers;
}
function parseDiffHunkHeader(line) {
  const match = /^@@ -\d+(?:,(\d+))? \+\d+(?:,(\d+))? @@/u.exec(line);
  if (!match) return void 0;
  return {
    old: Number(match[1] ?? 1),
    added: Number(match[2] ?? 1)
  };
}
function parseChangedDiffLine(line) {
  const marker = line[0];
  if (marker !== "+" && marker !== "-") return void 0;
  const indented = /^([+-])(\s+)(.*)$/u.exec(line);
  if (indented) {
    return {
      marker,
      prefix: `${marker}${indented[2] ?? ""}`,
      content: indented[3] ?? ""
    };
  }
  return { marker, prefix: marker, content: line.slice(1) };
}
function renderPlainDiffLine(line, width, role, theme) {
  const expanded = expandChangedDiffLine(line);
  return renderStyledDiffLine(expanded.prefix, [{ text: expanded.content, changed: false }], width, role, theme);
}
function expandChangedDiffLine(line) {
  const prefix = expandDiffTabs(line.prefix);
  return {
    prefix,
    content: expandDiffTabs(line.content, PiTui2.visibleWidth(prefix))
  };
}
function pairedDiffParts(oldContent, newContent) {
  const removed = [];
  const added = [];
  for (const part of diffWordsWithSpace(oldContent, newContent)) {
    if (part.removed) {
      appendChangedDiffPart(removed, part.value, hasOnlyLeadingWhitespace(removed));
    } else if (part.added) {
      appendChangedDiffPart(added, part.value, hasOnlyLeadingWhitespace(added));
    } else {
      appendStyledDiffPart(removed, part.value, false);
      appendStyledDiffPart(added, part.value, false);
    }
  }
  return { removed, added };
}
function hasOnlyLeadingWhitespace(parts) {
  return parts.every((part) => !/\S/u.test(part.text));
}
function appendChangedDiffPart(target, value, stripLeadingWhitespace) {
  if (!stripLeadingWhitespace) {
    appendStyledDiffPart(target, value, true);
    return;
  }
  const leadingWhitespace = /^\s*/u.exec(value)?.[0] ?? "";
  appendStyledDiffPart(target, leadingWhitespace, false);
  appendStyledDiffPart(target, value.slice(leadingWhitespace.length), true);
}
function appendStyledDiffPart(target, text, changed) {
  if (!text) return;
  const previous = target.at(-1);
  if (previous?.changed === changed) previous.text += text;
  else target.push({ text, changed });
}
function renderStyledDiffLine(prefix, content, width, role, theme) {
  const safeWidth = Math.max(1, Math.floor(width));
  const rows = [];
  let row = [];
  let rowWidth = 0;
  const flush = () => {
    rows.push(row);
    row = [];
    rowWidth = 0;
  };
  for (const part of [{ text: prefix, changed: false }, ...content]) {
    for (const { segment: segment2 } of diffGraphemeSegmenter.segment(part.text)) {
      const segmentWidth = PiTui2.visibleWidth(segment2);
      if (segmentWidth > safeWidth) {
        if (row.length > 0) flush();
        rows.push([{ text: "?".repeat(safeWidth), changed: part.changed }]);
        continue;
      }
      if (rowWidth + segmentWidth > safeWidth && row.length > 0) flush();
      appendStyledDiffPart(row, segment2, part.changed);
      rowWidth += segmentWidth;
    }
  }
  if (row.length > 0 || rows.length === 0) flush();
  return rows.map(
    (parts) => theme.fg(
      role,
      parts.map((part) => part.changed && theme.inverse ? theme.inverse(part.text) : part.text).join("")
    )
  );
}
function expandDiffTabs(line, initialColumn = 0) {
  let column = Math.max(0, initialColumn);
  let output = "";
  for (const { segment: segment2 } of diffGraphemeSegmenter.segment(line)) {
    if (segment2 === "	") {
      const count = 4 - column % 4;
      output += " ".repeat(count);
      column += count;
    } else {
      output += segment2;
      column += PiTui2.visibleWidth(segment2);
    }
  }
  return output;
}
function markdownSearchLines(lines) {
  const plainLines = lines.map((line) => PiTui2.stripTerminalSequences(line).trimEnd());
  const tableRowStarts = markdownTableRowStarts(plainLines);
  return plainLines.map((line, index) => {
    const tableStart = tableRowStarts[index];
    if (tableStart !== void 0) {
      const prefix = PiTui2.sliceByColumn(line, 0, tableStart, true);
      const frame = markdownTableFrame(line, tableStart);
      return `${normalizeMarkdownContainerPrefix(prefix)}${frame.replace(/^│ /u, "  ").replace(/ │$/u, "")}`;
    }
    return normalizeMarkdownContainerPrefix(line);
  });
}
function normalizeMarkdownContainerPrefix(line) {
  return line.replace(
    /^((?:(?:\s+|(?:[-+*]|\d+[.)])\s+))*)((?:│ )+)/u,
    (_match, prefix, quoteBorders) => prefix + " ".repeat(PiTui2.visibleWidth(quoteBorders))
  );
}
function markdownTableRowStarts(lines) {
  const starts = lines.map(() => void 0);
  for (const [index, line] of lines.entries()) {
    const tableStart = markdownTableTopStart(line);
    if (tableStart === void 0) continue;
    const rows = [];
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      const frame = markdownTableFrame(lines[cursor] ?? "", tableStart);
      if (/^│ .* │$/u.test(frame)) {
        rows.push(cursor);
        continue;
      }
      if (/^├.*┤$/u.test(frame)) continue;
      if (/^└.*┘$/u.test(frame)) {
        for (const row of rows) starts[row] = tableStart;
      }
      break;
    }
  }
  return starts;
}
function markdownTableTopStart(line) {
  for (let index = line.indexOf("\u250C"); index >= 0; index = line.indexOf("\u250C", index + 1)) {
    const start = PiTui2.visibleWidth(line.slice(0, index));
    if (/^┌.*┐$/u.test(markdownTableFrame(line, start))) return start;
  }
  return void 0;
}
function markdownTableFrame(line, start) {
  return PiTui2.sliceByColumn(line, start, Math.max(0, PiTui2.visibleWidth(line) - start), true);
}
function markdownTableSearchSources(lines, referenceLines, boundaryLines) {
  const sources = markdownTableCellSources(lines);
  const referenceSources = markdownTableCellSources(referenceLines);
  const boundarySources = markdownTableCellSources(boundaryLines);
  return sources.flatMap((source, index) => {
    if (source.length < 2) return [];
    const markedReference = markTableCellSeparators(
      referenceSources[index] ?? [],
      boundarySources[index] ?? [],
      false,
      1
    );
    return [markTableCellSeparators(source, markedReference, true)];
  });
}
function markdownTableCellSources(lines) {
  const plainLines = lines.map((line) => PiTui2.stripTerminalSequences(line).trimEnd());
  const tableRowStarts = markdownTableRowStarts(plainLines);
  const sources = [];
  for (let index = 0; index < plainLines.length; ) {
    const tableStart = tableRowStarts[index];
    if (tableStart === void 0) {
      index += 1;
      continue;
    }
    const boundaries = markdownTableBoundaries(plainLines, index, tableStart);
    const rows = [];
    while (index < plainLines.length && tableRowStarts[index] === tableStart) {
      rows.push(markdownTableCells(plainLines[index] ?? "", index, boundaries));
      index += 1;
    }
    const columnCount = Math.max(0, ...rows.map((row) => row.length));
    for (let column = 0; column < columnCount; column += 1) {
      sources.push(
        rows.flatMap((row) => {
          const segment2 = row[column];
          return segment2 ? [segment2] : [];
        })
      );
    }
  }
  return sources;
}
function markTableCellSeparators(source, referenceSource, referenceHasMetadata, rightLimit = 16) {
  const reference = referenceSource.map((segment2, index) => {
    const separator = index === 0 || referenceHasMetadata && !segment2.separatorBefore ? "" : "\n";
    return `${separator}${segment2.text}`;
  }).join("");
  let referenceOffset = 0;
  return source.map((segment2, index) => {
    if (index === 0) return segment2;
    const previous = source[index - 1];
    const left = Array.from(previous?.text ?? "").slice(-16).join("");
    const right = Array.from(segment2.text).slice(0, rightLimit).join("");
    const leftIndex = reference.indexOf(left, referenceOffset);
    if (leftIndex >= 0) referenceOffset = leftIndex + left.length;
    return {
      ...segment2,
      separatorBefore: leftIndex < 0 || !reference.startsWith(right, referenceOffset)
    };
  });
}
function markdownTableBoundaries(lines, rowIndex, tableStart) {
  let borderIndex = rowIndex - 1;
  while (borderIndex >= 0 && /^│ .* │$/u.test(markdownTableFrame(lines[borderIndex] ?? "", tableStart))) {
    borderIndex -= 1;
  }
  const border = lines[borderIndex] ?? "";
  const boundaries = [];
  let column = 0;
  for (const character of border) {
    if (/^[┌├└┬┼┴┐┤┘]$/u.test(character)) boundaries.push(column);
    column += PiTui2.visibleWidth(character);
  }
  return boundaries;
}
function markdownTableCells(line, row, boundaries) {
  const cells = [];
  for (let index = 0; index < boundaries.length - 1; index += 1) {
    const start = (boundaries[index] ?? 0) + 1;
    const end = boundaries[index + 1] ?? start;
    const raw = PiTui2.sliceByColumn(line, start, Math.max(0, end - start), true);
    const leading = /^\s*/u.exec(raw)?.[0] ?? "";
    const text = raw.trim();
    if (text) {
      cells.push({
        row,
        column: start + PiTui2.visibleWidth(leading),
        text
      });
    } else cells.push(void 0);
  }
  return cells;
}
function markdownReferenceWidth(content, width) {
  const sourceLines = content.split("\n");
  const widestSourceLine = sourceLines.reduce((widest, line) => Math.max(widest, PiTui2.visibleWidth(line)), 0);
  const budgetedWidth = Math.max(1, Math.floor(MAX_MARKDOWN_REFERENCE_CELLS / Math.max(1, sourceLines.length)));
  return Math.max(1, width, Math.min(widestSourceLine + 32, budgetedWidth));
}
function markdownSoftWrapAfter(lines, reference, rightLimit = 16) {
  let referenceOffset = 0;
  return lines.map((line, index) => {
    const next = lines[index + 1];
    if (next === void 0) return false;
    const left = Array.from(line.trim()).slice(-16).join("");
    const right = Array.from(next.trim()).slice(0, rightLimit).join("");
    if (!left || !right) return false;
    const leftIndex = reference.indexOf(left, referenceOffset);
    if (leftIndex < 0) return false;
    referenceOffset = leftIndex + left.length;
    return reference.startsWith(right, referenceOffset);
  });
}
function markdownReferenceText(lines, softWrapAfter) {
  return lines.map((line, index) => `${line.trim()}${softWrapAfter[index] ? "" : "\n"}`).join("");
}
function plainDocumentLines(content, width) {
  return documentSegments(content, width).map(({ text }) => text);
}
function prepareMarkdownDocument(content, format, width, theme) {
  const safe = sanitizeDocumentText(content);
  const transform = format.renderMermaid === false ? void 0 : mermaidMarkdownTransform(theme);
  return transform?.(safe, Math.max(1, width)) ?? safe;
}
function renderMarkdownDocument(content, format, width, theme) {
  const component = new PiTui2.Markdown(
    content,
    0,
    0,
    markdownTheme(theme),
    { color: (text) => theme.fg("text", text) },
    { renderLatex: format.renderLatex ?? true }
  );
  return component.render(Math.max(1, width));
}
function markdownTheme(theme) {
  return {
    heading: (text) => theme.fg("mdHeading", text),
    link: (text) => theme.fg("mdLink", text),
    linkUrl: (text) => theme.fg("mdLinkUrl", text),
    code: (text) => theme.fg("mdCode", text),
    codeBlock: (text) => theme.fg("mdCodeBlock", text),
    codeBlockBorder: (text) => theme.fg("mdCodeBlockBorder", text),
    quote: (text) => theme.fg("mdQuote", text),
    quoteBorder: (text) => theme.fg("mdQuoteBorder", text),
    hr: (text) => theme.fg("mdHr", text),
    listBullet: (text) => theme.fg("mdListBullet", text),
    bold: (text) => theme.bold(text),
    italic: (text) => theme.italic?.(text) ?? text,
    underline: (text) => theme.underline?.(text) ?? text,
    strikethrough: (text) => theme.strikethrough?.(text) ?? text,
    highlightCode: (code, language) => code.split("\n").map((line) => highlightCode(line, language, theme))
  };
}
function documentDialogPages(content, width, pageSize) {
  const lines = plainDocumentLines(content, width);
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const pages = [];
  for (let index = 0; index < lines.length; index += safePageSize) {
    pages.push(lines.slice(index, index + safePageSize));
  }
  return pages.length > 0 ? pages : [[""]];
}
function documentFormatIdentity(format) {
  const shared = {
    renderLatex: void 0,
    renderMermaid: void 0,
    richMarkdown: supportsRichMarkdown()
  };
  if (format?.kind === "code") {
    return { ...shared, kind: format.kind, language: format.language, filePath: format.filePath };
  }
  if (format?.kind === "diff") {
    return { ...shared, kind: format.kind, language: void 0, filePath: format.filePath };
  }
  if (format?.kind === "markdown") {
    return {
      ...shared,
      kind: format.kind,
      language: void 0,
      filePath: void 0,
      renderLatex: format.renderLatex ?? true,
      renderMermaid: format.renderMermaid ?? true
    };
  }
  return { ...shared, kind: "text", language: void 0, filePath: void 0 };
}
function documentSegments(content, width) {
  return sanitizeDocumentText(content).split("\n").flatMap((source) => {
    const wrapped = hardWrapTerminalDocument(source, width);
    return wrapped.map((text, index) => ({
      source,
      text,
      softWrapAfter: index < wrapped.length - 1
    }));
  });
}
var RPC_DOCUMENT_LINE_WIDTH, RPC_DOCUMENT_PAGE_SIZE, MAX_MARKDOWN_REFERENCE_CELLS, MAX_INTRALINE_PAIR_CODE_UNITS, MAX_INTRALINE_DOCUMENT_CODE_UNITS, diffGraphemeSegmenter;
var init_document_formatting = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/document-formatting.ts"() {
    init_libesm();
    init_terminal_document();
    init_document_sanitization();
    init_mermaid();
    init_syntax_highlighting();
    RPC_DOCUMENT_LINE_WIDTH = 120;
    RPC_DOCUMENT_PAGE_SIZE = 8;
    MAX_MARKDOWN_REFERENCE_CELLS = 1e5;
    MAX_INTRALINE_PAIR_CODE_UNITS = 4096;
    MAX_INTRALINE_DOCUMENT_CODE_UNITS = 2e4;
    diffGraphemeSegmenter = new Intl.Segmenter(void 0, { granularity: "grapheme" });
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/document-search.ts
import {
  decodeKittyPrintable,
  Input,
  Key,
  sliceByColumn as sliceByColumn2,
  stripTerminalSequences as stripTerminalSequences3,
  truncateToWidth as truncateToWidth5,
  visibleWidth as visibleWidth5
} from "@earendil-works/pi-tui";
function documentSearchActivationAvailable(keybindings, includeConfirm) {
  return ![...DOCUMENT_SEARCH_CONFLICT_BINDINGS, ...includeConfirm ? ["tui.select.confirm"] : []].some(
    (binding) => keybindings.matches(" ", binding)
  );
}
function documentSearchActionMatches(keybindings, data) {
  return DOCUMENT_SEARCH_ACTIVE_ACTION_BINDINGS.some((binding) => keybindings.matches(data, binding));
}
function emptyCorpusCells() {
  return {
    rows: new Uint32Array(),
    starts: new Uint32Array(),
    ends: new Uint32Array()
  };
}
function buildCorpus(lines, softWrapAfter, ignoreLeadingWhitespace) {
  let text = "";
  const estimatedCells = lines.reduce((total, line) => total + line.length, 0) + Math.max(0, lines.length - 1);
  const cells = new CorpusCellBuilder(estimatedCells);
  let pendingRow = INVALID_CELL;
  let pendingStart = 0;
  let pendingEnd = 0;
  const setPendingWhitespace = (row, start, end) => {
    if (pendingRow !== INVALID_CELL) return;
    pendingRow = row;
    pendingStart = start;
    pendingEnd = end;
  };
  const appendWhitespace = () => {
    if (pendingRow === INVALID_CELL || text.endsWith(" ") || text.length === 0) return;
    text += " ";
    cells.push(pendingRow, pendingStart, pendingEnd);
  };
  const clearPendingWhitespace = () => {
    pendingRow = INVALID_CELL;
  };
  for (const [row, line] of lines.entries()) {
    let column = 0;
    let hasContent = false;
    const appendSegment = (segment2, width) => {
      const start = column;
      const end = column + width;
      if (/^\s+$/u.test(segment2)) {
        if (hasContent || !ignoreLeadingWhitespace[row]) setPendingWhitespace(row, start, end);
      } else {
        appendWhitespace();
        clearPendingWhitespace();
        hasContent = true;
        text += segment2;
        for (let index = 0; index < segment2.length; index += 1) cells.push(row, start, end);
      }
      column = end;
    };
    const plain = stripTerminalSequences3(line);
    if (/^[\x20-\x7e]*$/u.test(plain)) {
      let index = 0;
      while (index < plain.length) {
        if (plain[index] === " ") {
          if (hasContent || !ignoreLeadingWhitespace[row]) {
            setPendingWhitespace(row, column, column + 1);
          }
          while (plain[index] === " ") {
            index += 1;
            column += 1;
          }
          continue;
        }
        const start = index;
        while (index < plain.length && plain[index] !== " ") index += 1;
        appendWhitespace();
        clearPendingWhitespace();
        hasContent = true;
        const run = plain.slice(start, index);
        text += run;
        for (let offset = 0; offset < run.length; offset += 1) {
          cells.push(row, column + offset, column + offset + 1);
        }
        column += run.length;
      }
    } else {
      for (const { segment: segment2 } of graphemeSegmenter2.segment(plain)) {
        appendSegment(segment2, visibleWidth5(segment2));
      }
    }
    if (!softWrapAfter[row]) setPendingWhitespace(row, column, column);
  }
  return { text, cells: cells.finish() };
}
function buildSearchSourceCorpus(source) {
  let text = "";
  const estimatedCells = source.reduce((total, segment2) => total + segment2.text.length, 0) + Math.max(0, source.length - 1);
  const cells = new CorpusCellBuilder(estimatedCells);
  let pendingRow = INVALID_CELL;
  let pendingStart = 0;
  let pendingEnd = 0;
  const setPendingWhitespace = (row, start, end) => {
    if (pendingRow !== INVALID_CELL) return;
    pendingRow = row;
    pendingStart = start;
    pendingEnd = end;
  };
  const appendWhitespace = () => {
    if (pendingRow === INVALID_CELL || text.endsWith(" ") || text.length === 0) return;
    text += " ";
    cells.push(pendingRow, pendingStart, pendingEnd);
  };
  for (const segment2 of source) {
    let column = segment2.column;
    if (segment2.separatorBefore) setPendingWhitespace(segment2.row, column, column);
    for (const { segment: grapheme } of graphemeSegmenter2.segment(segment2.text)) {
      const width = visibleWidth5(grapheme);
      const start = column;
      const end = column + width;
      if (/^\s+$/u.test(grapheme)) setPendingWhitespace(segment2.row, start, end);
      else {
        appendWhitespace();
        pendingRow = INVALID_CELL;
        text += grapheme;
        for (let index = 0; index < grapheme.length; index += 1) {
          cells.push(segment2.row, start, end);
        }
      }
      column = end;
    }
  }
  return { text, cells: cells.finish() };
}
function sanitizePastedSearchData(data, initiallyPasting, initialBuffer) {
  let result = "";
  let offset = 0;
  let pasting = initiallyPasting;
  let buffer = initialBuffer;
  while (offset < data.length) {
    if (pasting) {
      const combined = buffer + data.slice(offset);
      const end = combined.indexOf(PASTE_END);
      if (end < 0) {
        return { data: result, pasting, buffer: appendPasteBuffer(buffer, data.slice(offset)) };
      }
      result += sanitizeSearchQuery(combined.slice(0, end)) + PASTE_END;
      const consumed = Math.max(0, end + PASTE_END.length - buffer.length);
      buffer = "";
      offset += consumed;
      pasting = false;
      continue;
    }
    const start = data.indexOf(PASTE_START, offset);
    if (start < 0) {
      return {
        data: result + sanitizeUnbracketedSearchData(data.slice(offset)),
        pasting,
        buffer
      };
    }
    result += sanitizeUnbracketedSearchData(data.slice(offset, start)) + PASTE_START;
    offset = start + PASTE_START.length;
    pasting = true;
  }
  return { data: result, pasting, buffer };
}
function appendPasteBuffer(buffer, value) {
  const combined = buffer + value;
  if (combined.length <= MAX_PASTE_BUFFER_LENGTH) return combined;
  const tailLength = PASTE_END.length - 1;
  return combined.slice(0, MAX_PASTE_BUFFER_LENGTH - tailLength) + combined.slice(-tailLength);
}
function trailingMarkerPrefixLength(value, marker) {
  for (let length = Math.min(value.length, marker.length - 1); length > 0; length -= 1) {
    if (marker.startsWith(value.slice(-length))) return length;
  }
  return 0;
}
function sanitizeUnbracketedSearchData(value) {
  const kittyPrintable = decodeKittyPrintable(value);
  if (kittyPrintable !== void 0) return sanitizeTerminalDocument(kittyPrintable);
  const hasTerminalControl = Array.from(value).some((character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    return codePoint <= 31 || codePoint >= 127 && codePoint <= 159;
  });
  return hasTerminalControl ? value : sanitizeTerminalDocument(value);
}
function truncateSearchQuery(value, preservedPrefix) {
  if (value.length <= MAX_SEARCH_QUERY_LENGTH) return value;
  let end = 0;
  for (const { index, segment: segment2 } of graphemeSegmenter2.segment(value)) {
    const next = index + segment2.length;
    if (next > MAX_SEARCH_QUERY_LENGTH) break;
    end = next;
  }
  const truncated = value.slice(0, end);
  if (preservedPrefix !== void 0 && preservedPrefix.length <= MAX_SEARCH_QUERY_LENGTH && value.startsWith(preservedPrefix) && truncated.length < preservedPrefix.length) {
    return preservedPrefix;
  }
  return truncated;
}
function sanitizeSearchQuery(value) {
  return truncateSearchQuery(sanitizeTerminalDocument(value).replace(/\s+/gu, " "));
}
function normalizeQuery(value) {
  return sanitizeSearchQuery(value).trim();
}
function findMatchOffsets(corpus, query) {
  if (query.length > corpus.length) return new Uint32Array();
  const offsets = new MatchOffsetBuilder();
  if (/^[\x20-\x7e]+$/u.test(query) && /^[\x20-\x7e]*$/u.test(corpus)) {
    const haystack = corpus.toLowerCase();
    const needle = query.toLowerCase();
    let offset = 0;
    while (offset <= haystack.length - needle.length) {
      const match = haystack.indexOf(needle, offset);
      if (match < 0) break;
      offsets.push(match, match + needle.length);
      offset = match + needle.length;
    }
    return offsets.finish();
  }
  const expression = new RegExp(escapeRegExp(query), "giu");
  for (const match of corpus.matchAll(expression)) {
    offsets.push(match.index, match.index + match[0].length);
  }
  return offsets.finish();
}
function buildSearchSourceRanges(sources) {
  const byRow = /* @__PURE__ */ new Map();
  const bySource = sources.map(() => /* @__PURE__ */ new Map());
  for (const [sourceIndex, source] of sources.entries()) {
    for (const segment2 of source) {
      const range = {
        start: segment2.column,
        end: segment2.column + visibleWidth5(segment2.text)
      };
      const rowRanges = byRow.get(segment2.row) ?? [];
      rowRanges.push({ ...range, sourceIndex });
      byRow.set(segment2.row, rowRanges);
      const sourceRowRanges = bySource[sourceIndex]?.get(segment2.row) ?? [];
      sourceRowRanges.push(range);
      bySource[sourceIndex]?.set(segment2.row, sourceRowRanges);
    }
  }
  return { byRow, bySource };
}
function filterMatchOffsets(offsets, corpus, cells, sourceRanges) {
  if (sourceRanges.bySource.length === 0) return offsets;
  const retained = new MatchOffsetBuilder();
  for (let index = 0; index < offsets.length; index += 2) {
    const start = offsets[index] ?? 0;
    const end = offsets[index + 1] ?? start;
    const row = cells.rows[start] ?? INVALID_CELL;
    const cellStart = cells.starts[start] ?? 0;
    const cellEnd = cells.ends[start] ?? 0;
    const contained = sourceRanges.byRow.get(row)?.some(
      (range) => cellStart >= range.start && cellEnd <= range.end && matchContainedInSource(corpus, cells, start, end, sourceRanges.bySource[range.sourceIndex])
    );
    if (!contained) retained.push(start, end);
  }
  return retained.finish();
}
function matchContainedInSource(corpus, cells, start, end, sourceRanges) {
  if (!sourceRanges) return false;
  let hasVisibleCell = false;
  for (let index = start; index < end; index += 1) {
    const row = cells.rows[index] ?? INVALID_CELL;
    const cellStart = cells.starts[index] ?? 0;
    const cellEnd = cells.ends[index] ?? 0;
    if (row === INVALID_CELL || cellEnd <= cellStart) continue;
    hasVisibleCell = true;
    const contained = sourceRanges.get(row)?.some((range) => cellStart >= range.start && cellEnd <= range.end);
    if (!contained && corpus[index] !== " ") return false;
  }
  return hasVisibleCell;
}
function mergeCompactMatchGroups(groups) {
  if (groups.length < 2) {
    return { groupIndexes: new Uint32Array(), matchIndexes: new Uint32Array() };
  }
  const total = groups.reduce((count, group) => count + group.offsets.length / 2, 0);
  const groupIndexes = new Uint32Array(total);
  const matchIndexes = new Uint32Array(total);
  const positions = new Uint32Array(groups.length);
  const heap = groups.map((_, groupIndex) => groupIndex);
  const precedes = (leftGroup, rightGroup) => {
    const comparison = compareCompactMatchStarts(
      groups[leftGroup],
      positions[leftGroup] ?? 0,
      groups[rightGroup],
      positions[rightGroup] ?? 0
    );
    return comparison < 0 || comparison === 0 && leftGroup < rightGroup;
  };
  const siftDown = (start) => {
    let parent = start;
    while (true) {
      const left = parent * 2 + 1;
      if (left >= heap.length) return;
      const right = left + 1;
      const child = right < heap.length && precedes(heap[right] ?? 0, heap[left] ?? 0) ? right : left;
      if (precedes(heap[parent] ?? 0, heap[child] ?? 0)) return;
      [heap[parent], heap[child]] = [heap[child] ?? 0, heap[parent] ?? 0];
      parent = child;
    }
  };
  for (let index = Math.floor(heap.length / 2) - 1; index >= 0; index -= 1) siftDown(index);
  for (let target = 0; target < total; target += 1) {
    const groupIndex = heap[0] ?? 0;
    const matchIndex = positions[groupIndex] ?? 0;
    groupIndexes[target] = groupIndex;
    matchIndexes[target] = matchIndex;
    positions[groupIndex] = matchIndex + 1;
    if (positions[groupIndex] >= (groups[groupIndex]?.offsets.length ?? 0) / 2) {
      heap[0] = heap.at(-1) ?? 0;
      heap.pop();
    }
    if (heap.length > 0) siftDown(0);
  }
  return { groupIndexes, matchIndexes };
}
function compareCompactMatchStarts(left, leftIndex, right, rightIndex) {
  const leftOffset = left?.offsets[leftIndex * 2] ?? 0;
  const rightOffset = right?.offsets[rightIndex * 2] ?? 0;
  return (left?.cells.rows[leftOffset] ?? 0) - (right?.cells.rows[rightOffset] ?? 0) || (left?.cells.starts[leftOffset] ?? 0) - (right?.cells.starts[rightOffset] ?? 0);
}
function materializeMatch(cells, start, end) {
  const byRow = /* @__PURE__ */ new Map();
  for (let index = start; index < end; index += 1) {
    const row = cells.rows[index] ?? INVALID_CELL;
    const cellStart = cells.starts[index] ?? 0;
    const cellEnd = cells.ends[index] ?? 0;
    if (row === INVALID_CELL || cellEnd <= cellStart) continue;
    const range = byRow.get(row);
    if (range) {
      range.start = Math.min(range.start, cellStart);
      range.end = Math.max(range.end, cellEnd);
    } else byRow.set(row, { row, start: cellStart, end: cellEnd });
  }
  return { ranges: [...byRow.values()] };
}
function styleLine(line, ranges, theme) {
  if (ranges.length === 0) return line;
  let result = "";
  let column = 0;
  for (const range of [...ranges].sort((left, right) => left.start - right.start)) {
    if (range.start < column) continue;
    result += sliceByColumn2(line, column, range.start - column, true);
    let target = sliceByColumn2(line, range.start, range.end - range.start, true);
    target = theme.fg("searchMatchText", target);
    target = theme.bg?.("searchMatchBg", target) ?? target;
    if (range.current) target = theme.bold(theme.inverse?.(target) ?? target);
    else target = theme.underline?.(target) ?? target;
    result += target;
    column = range.end;
  }
  result += sliceByColumn2(line, column, Math.max(0, visibleWidth5(line) - column), true);
  return result;
}
function sameLines(left, right) {
  return left.length === right.length && left.every((line, index) => line === right[index]);
}
function sameValues(left, right) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}
function sameSearchSources(left, right) {
  return left.length === right.length && left.every(
    (source, sourceIndex) => source.length === right[sourceIndex]?.length && source.every((segment2, segmentIndex) => {
      const other = right[sourceIndex]?.[segmentIndex];
      return other !== void 0 && segment2.row === other.row && segment2.column === other.column && segment2.text === other.text && segment2.separatorBefore === other.separatorBefore;
    })
  );
}
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}
var graphemeSegmenter2, PASTE_START, PASTE_END, MAX_HIGHLIGHTED_MATCHES, MAX_SEARCH_QUERY_LENGTH, MAX_PASTE_BUFFER_LENGTH, DOCUMENT_SEARCH_CONFLICT_BINDINGS, DOCUMENT_SEARCH_ACTIVE_ACTION_BINDINGS, DOCUMENT_SEARCH_ACTIVATE_KEY, INVALID_CELL, CorpusCellBuilder, MatchOffsetBuilder, DocumentSearchController;
var init_document_search = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/document-search.ts"() {
    init_terminal_document();
    init_rendering();
    graphemeSegmenter2 = new Intl.Segmenter(void 0, { granularity: "grapheme" });
    PASTE_START = "\x1B[200~";
    PASTE_END = "\x1B[201~";
    MAX_HIGHLIGHTED_MATCHES = 1e3;
    MAX_SEARCH_QUERY_LENGTH = 4096;
    MAX_PASTE_BUFFER_LENGTH = MAX_SEARCH_QUERY_LENGTH * 16;
    DOCUMENT_SEARCH_CONFLICT_BINDINGS = [
      "tui.select.up",
      "tui.select.down",
      "tui.select.pageUp",
      "tui.select.pageDown",
      "tui.select.cancel",
      "tui.altScreen.search"
    ];
    DOCUMENT_SEARCH_ACTIVE_ACTION_BINDINGS = [
      "tui.select.up",
      "tui.select.down",
      "tui.select.pageUp",
      "tui.select.pageDown",
      "tui.altScreen.searchNext",
      "tui.altScreen.searchPrevious",
      "tui.altScreen.searchClose"
    ];
    DOCUMENT_SEARCH_ACTIVATE_KEY = Key.space;
    INVALID_CELL = 4294967295;
    CorpusCellBuilder = class {
      rows;
      starts;
      ends;
      length = 0;
      constructor(initialCapacity = 1024) {
        const capacity = Math.max(1, initialCapacity);
        this.rows = new Uint32Array(capacity);
        this.starts = new Uint32Array(capacity);
        this.ends = new Uint32Array(capacity);
      }
      push(row, start, end) {
        this.ensureCapacity();
        this.rows[this.length] = row;
        this.starts[this.length] = start;
        this.ends[this.length] = end;
        this.length += 1;
      }
      finish() {
        if (this.length === this.rows.length) {
          return { rows: this.rows, starts: this.starts, ends: this.ends };
        }
        return {
          rows: this.rows.slice(0, this.length),
          starts: this.starts.slice(0, this.length),
          ends: this.ends.slice(0, this.length)
        };
      }
      ensureCapacity() {
        if (this.length < this.rows.length) return;
        const capacity = this.rows.length * 2;
        const rows = new Uint32Array(capacity);
        const starts = new Uint32Array(capacity);
        const ends = new Uint32Array(capacity);
        rows.set(this.rows);
        starts.set(this.starts);
        ends.set(this.ends);
        this.rows = rows;
        this.starts = starts;
        this.ends = ends;
      }
    };
    MatchOffsetBuilder = class {
      offsets;
      length = 0;
      constructor(initialCapacity = 1024) {
        this.offsets = new Uint32Array(Math.max(2, initialCapacity));
      }
      push(start, end) {
        if (this.length + 2 > this.offsets.length) {
          const offsets = new Uint32Array(this.offsets.length * 2);
          offsets.set(this.offsets);
          this.offsets = offsets;
        }
        this.offsets[this.length] = start;
        this.offsets[this.length + 1] = end;
        this.length += 2;
      }
      finish() {
        return this.length === this.offsets.length ? this.offsets : this.offsets.slice(0, this.length);
      }
    };
    DocumentSearchController = class {
      inputComponent = new Input();
      active = false;
      parentFocused = false;
      lines = [];
      softWrapAfter = [];
      ignoreLeadingWhitespace = [];
      searchSources = [];
      corpus = "";
      cells = emptyCorpusCells();
      corpusReady = false;
      compactMatchOffsets;
      compactMatchGroups = [];
      compactMatchGroupIndexes = new Uint32Array();
      compactMatchIndexes = new Uint32Array();
      currentIndex = 0;
      pasting = false;
      pasteBuffer = "";
      pasteStartBuffer = "";
      anchorRow = 0;
      get input() {
        return this.inputComponent;
      }
      get focused() {
        return this.parentFocused;
      }
      set focused(value) {
        this.parentFocused = value;
        this.syncFocus();
      }
      get count() {
        if (this.compactMatchGroups.length === 1) {
          return (this.compactMatchGroups[0]?.offsets.length ?? 0) / 2;
        }
        return this.compactMatchGroupIndexes.length;
      }
      get current() {
        return this.count === 0 ? 0 : this.currentIndex + 1;
      }
      get currentRow() {
        return this.currentMatch()?.ranges[0]?.row;
      }
      activate(lines, softWrapAfter = [], ignoreLeadingWhitespace = [], searchSources = [], anchorRow = 0) {
        this.active = true;
        this.anchorRow = Math.max(0, anchorRow);
        this.updateLines(lines, softWrapAfter, ignoreLeadingWhitespace, searchSources);
        this.ensureCorpus();
        this.syncFocus();
      }
      close() {
        this.active = false;
        this.input.focused = false;
        this.inputComponent = new Input();
        this.releaseCorpus();
        this.currentIndex = 0;
        this.anchorRow = 0;
        this.pasting = false;
        this.pasteBuffer = "";
        this.pasteStartBuffer = "";
        this.syncFocus();
      }
      updateLines(lines, softWrapAfter = [], ignoreLeadingWhitespace = [], searchSources = []) {
        if (sameLines(this.lines, lines) && sameValues(this.softWrapAfter, softWrapAfter) && sameValues(this.ignoreLeadingWhitespace, ignoreLeadingWhitespace) && sameSearchSources(this.searchSources, searchSources)) {
          return false;
        }
        this.lines = [...lines];
        this.softWrapAfter = [...softWrapAfter];
        this.ignoreLeadingWhitespace = [...ignoreLeadingWhitespace];
        this.searchSources = searchSources.map((source) => source.map((segment2) => ({ ...segment2 })));
        this.anchorRow = this.currentRow ?? this.anchorRow;
        this.releaseCorpus();
        if (this.active) this.ensureCorpus();
        return true;
      }
      routeInput(data, handleOutsidePaste, shouldDispatchPrefix = () => false) {
        let changed = false;
        const input = this.pasteStartBuffer + data;
        this.pasteStartBuffer = "";
        let offset = 0;
        while (offset < input.length) {
          if (this.pasting) {
            const markerPrefix = this.pasteBuffer.slice(-(PASTE_END.length - 1));
            const combined = markerPrefix + input.slice(offset);
            const end2 = combined.indexOf(PASTE_END);
            const consumed = end2 < 0 ? input.length - offset : Math.max(0, end2 + PASTE_END.length - markerPrefix.length);
            const nextOffset2 = offset + consumed;
            changed = this.handleInput(input.slice(offset, nextOffset2)) || changed;
            offset = nextOffset2;
            continue;
          }
          const start = input.indexOf(PASTE_START, offset);
          if (start < 0) {
            const remainder = input.slice(offset);
            const prefixLength = trailingMarkerPrefixLength(remainder, PASTE_START);
            const outsidePaste = remainder.slice(0, remainder.length - prefixLength);
            if (outsidePaste && !handleOutsidePaste(outsidePaste)) {
              return { changed, stopped: true };
            }
            const prefix = remainder.slice(remainder.length - prefixLength);
            if (prefix && shouldDispatchPrefix(prefix)) {
              return { changed, stopped: !handleOutsidePaste(prefix) };
            }
            this.pasteStartBuffer = prefix;
            return { changed, stopped: false };
          }
          if (start > offset && !handleOutsidePaste(input.slice(offset, start))) {
            return { changed, stopped: true };
          }
          if (!this.active) return { changed, stopped: true };
          const end = input.indexOf(PASTE_END, start + PASTE_START.length);
          const nextOffset = end < 0 ? input.length : end + PASTE_END.length;
          changed = this.handleInput(input.slice(start, nextOffset)) || changed;
          offset = nextOffset;
        }
        return { changed, stopped: false };
      }
      handleInput(data) {
        const previous = this.input.getValue();
        const pasted = sanitizePastedSearchData(data, this.pasting, this.pasteBuffer);
        this.pasting = pasted.pasting;
        this.pasteBuffer = pasted.buffer;
        handleSearchInput(this.input, pasted.data);
        const bounded = truncateSearchQuery(this.input.getValue(), previous);
        if (bounded !== this.input.getValue()) this.input.setValue(bounded);
        if (this.input.getValue() === previous) return false;
        this.rebuildMatches();
        return true;
      }
      next() {
        if (this.count > 0) this.currentIndex = (this.currentIndex + 1) % this.count;
        this.anchorRow = this.currentRow ?? this.anchorRow;
        return this.currentRow;
      }
      previous() {
        if (this.count > 0) {
          this.currentIndex = (this.currentIndex - 1 + this.count) % this.count;
        }
        this.anchorRow = this.currentRow ?? this.anchorRow;
        return this.currentRow;
      }
      render(width) {
        const prefix = "Find: ";
        const status = this.input.getValue() ? ` ${this.current}/${this.count}` : "";
        const inputWidth = Math.max(1, width - visibleWidth5(prefix) - visibleWidth5(status));
        const inputLine = this.input.render(inputWidth)[0] ?? "";
        return truncateToWidth5(`${prefix}${inputLine}${status}`, Math.max(1, width), "");
      }
      highlight(lines, theme) {
        if (!this.active || this.count === 0) return [...lines];
        const rangesByRow = /* @__PURE__ */ new Map();
        for (const [matchIndex, match] of this.highlightMatches()) {
          for (const range of match.ranges) {
            const ranges = rangesByRow.get(range.row) ?? [];
            ranges.push({ ...range, current: matchIndex === this.currentIndex });
            rangesByRow.set(range.row, ranges);
          }
        }
        return lines.map((line, row) => styleLine(line, rangesByRow.get(row) ?? [], theme));
      }
      invalidate() {
        this.input.invalidate();
        this.lines = [];
        this.softWrapAfter = [];
        this.ignoreLeadingWhitespace = [];
        this.searchSources = [];
        this.releaseCorpus();
        this.currentIndex = 0;
      }
      dispose() {
        this.close();
        this.parentFocused = false;
        this.syncFocus();
      }
      syncFocus() {
        this.input.focused = this.parentFocused && this.active;
      }
      ensureCorpus() {
        if (this.corpusReady) return;
        const corpus = buildCorpus(this.lines, this.softWrapAfter, this.ignoreLeadingWhitespace);
        this.corpus = corpus.text;
        this.cells = corpus.cells;
        this.corpusReady = true;
        this.rebuildMatches();
      }
      releaseCorpus() {
        this.corpus = "";
        this.cells = emptyCorpusCells();
        this.corpusReady = false;
        this.compactMatchOffsets = void 0;
        this.compactMatchGroups = [];
        this.compactMatchGroupIndexes = new Uint32Array();
        this.compactMatchIndexes = new Uint32Array();
      }
      rebuildMatches() {
        if (!this.corpusReady) {
          this.ensureCorpus();
          return;
        }
        this.anchorRow = this.currentRow ?? this.anchorRow;
        const query = normalizeQuery(this.input.getValue());
        this.compactMatchOffsets = void 0;
        this.compactMatchGroups = [];
        this.compactMatchGroupIndexes = new Uint32Array();
        this.compactMatchIndexes = new Uint32Array();
        if (query) {
          const sourceGroups = [];
          const matchingSources = [];
          for (const source of this.searchSources) {
            const sourceCorpus = buildSearchSourceCorpus(source);
            const offsets = findMatchOffsets(sourceCorpus.text, query);
            if (offsets.length > 0) {
              sourceGroups.push({ cells: sourceCorpus.cells, offsets });
              matchingSources.push(source);
            }
          }
          this.compactMatchOffsets = filterMatchOffsets(
            findMatchOffsets(this.corpus, query),
            this.corpus,
            this.cells,
            buildSearchSourceRanges(matchingSources)
          );
          if (this.compactMatchOffsets.length > 0) {
            this.compactMatchGroups.push({ cells: this.cells, offsets: this.compactMatchOffsets });
          }
          this.compactMatchGroups.push(...sourceGroups);
          const order = mergeCompactMatchGroups(this.compactMatchGroups);
          this.compactMatchGroupIndexes = order.groupIndexes;
          this.compactMatchIndexes = order.matchIndexes;
        }
        this.currentIndex = this.matchIndexAtOrAfter(this.anchorRow);
        this.anchorRow = this.currentRow ?? this.anchorRow;
      }
      matchIndexAtOrAfter(row) {
        let low = 0;
        let high = this.count;
        while (low < high) {
          const middle = Math.floor((low + high) / 2);
          const middleRow = this.matchAt(middle)?.ranges[0]?.row ?? Number.POSITIVE_INFINITY;
          if (middleRow < row) low = middle + 1;
          else high = middle;
        }
        return low < this.count ? low : 0;
      }
      currentMatch() {
        return this.matchAt(this.currentIndex);
      }
      matchAt(index) {
        if (index < 0 || index >= this.count) return void 0;
        const groupIndex = this.compactMatchGroups.length === 1 ? 0 : this.compactMatchGroupIndexes[index] ?? 0;
        const matchIndex = this.compactMatchGroups.length === 1 ? index : this.compactMatchIndexes[index] ?? 0;
        const group = this.compactMatchGroups[groupIndex];
        if (!group) return void 0;
        return materializeMatch(group.cells, group.offsets[matchIndex * 2] ?? 0, group.offsets[matchIndex * 2 + 1] ?? 0);
      }
      highlightMatches() {
        if (this.count > MAX_HIGHLIGHTED_MATCHES) {
          const current = this.currentMatch();
          return current ? [[this.currentIndex, current]] : [];
        }
        const matches = [];
        for (let index = 0; index < this.count; index += 1) {
          const match = this.matchAt(index);
          if (match) matches.push([index, match]);
        }
        return matches;
      }
    };
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/review.ts
import { stripVTControlCharacters as stripVTControlCharacters3 } from "node:util";
import {
  Key as Key2,
  matchesKey as matchesKey3,
  truncateToWidth as truncateToWidth6,
  wrapTextWithAnsi as wrapTextWithAnsi2
} from "@earendil-works/pi-tui";
function createReviewComponent(options) {
  options = { ...options, keybindings: componentKeybindings(options.tui, options.keybindings) };
  let scrollOffset = 0;
  let lastMaximumScroll = 0;
  let lastViewportSize = reviewViewportSize(options.screen);
  let lastTerminalRows = options.tui.terminal.rows;
  let lastSearchActive = false;
  let disposed = false;
  let focused = false;
  let lastLines = [];
  let lastSoftWrapAfter = [];
  let lastIgnoreLeadingWhitespace = [];
  let lastSearchSources = [];
  let mouseLayout;
  const documentLineCache = createDocumentLineCache(options.theme, Boolean(options.screen.enableSearch));
  const search = options.screen.enableSearch ? new DocumentSearchController() : void 0;
  const searchActivationAvailable = Boolean(
    search && componentKeyAvailable(options.tui, DOCUMENT_SEARCH_ACTIVATE_KEY) && documentSearchActivationAvailable(options.keybindings, Boolean(options.screen.confirm))
  );
  const copy = createDocumentCopy({
    ...options,
    includeConfirm: Boolean(options.screen.confirm),
    searchEnabled: searchActivationAvailable,
    document: () => options.screen.copy ? { owner: options.screen, action: options.screen.copy, content: options.screen.content } : void 0
  });
  const finish = (event) => {
    copy.cancel();
    options.onEvent(event);
  };
  const moveTo = (offset) => {
    scrollOffset = Math.max(0, Math.min(offset, lastMaximumScroll));
    options.tui.requestRender();
  };
  const moveToMatch = (row) => {
    if (row === void 0) return;
    if (row < scrollOffset) moveTo(row);
    else if (row >= scrollOffset + lastViewportSize) moveTo(row - lastViewportSize + 1);
  };
  const component = {
    render(width) {
      if (!Number.isFinite(width) || width <= 0) {
        mouseLayout = void 0;
        return [];
      }
      const safeWidth = Math.max(1, Math.floor(width));
      const presentation = documentLineCache.presentation(options.screen.content, options.screen.format, safeWidth);
      const allLines = presentation.lines.some((line) => stripVTControlCharacters3(line).trim().length > 0) ? presentation.lines : [];
      lastLines = allLines.length > 0 ? presentation.searchLines : [];
      lastSoftWrapAfter = allLines.length > 0 ? presentation.softWrapAfter : [];
      lastIgnoreLeadingWhitespace = allLines.length > 0 ? presentation.ignoreLeadingWhitespace : [];
      lastSearchSources = allLines.length > 0 ? presentation.searchSources : [];
      const searchRebuilt = search?.updateLines(
        lastLines,
        lastSoftWrapAfter,
        lastIgnoreLeadingWhitespace,
        lastSearchSources
      );
      const searchActive = search?.active ?? false;
      const terminalRows = options.tui.terminal.rows;
      const layoutChanged = Boolean(searchRebuilt) || terminalRows !== lastTerminalRows || searchActive !== lastSearchActive;
      const frameOptions = {
        screen: options.screen,
        allLines: search?.highlight(allLines, options.theme) ?? allLines,
        searchLine: searchActive ? search?.render(safeWidth) : void 0,
        searchEnabled: searchActivationAvailable,
        searchActive,
        copyHint: copy.hint(searchActive),
        width: safeWidth,
        terminalRows,
        maximumViewportSize: options.screen.viewportSize === "adaptive" ? void 0 : Math.min(reviewViewportSize(options.screen), allLines.length),
        scrollOffset,
        theme: options.theme,
        keybindings: options.keybindings
      };
      let frame = renderAdaptiveReviewFrame(frameOptions);
      if ((layoutChanged || frame.viewportSize !== lastViewportSize) && searchActive && search?.currentRow !== void 0) {
        const correctedOffset = keepRowVisible(frame.scrollOffset, search.currentRow, Math.max(1, frame.viewportSize));
        if (correctedOffset !== frame.scrollOffset) {
          frame = renderAdaptiveReviewFrame({ ...frameOptions, scrollOffset: correctedOffset });
        }
      }
      lastTerminalRows = terminalRows;
      lastSearchActive = searchActive;
      scrollOffset = frame.scrollOffset;
      lastMaximumScroll = frame.maximumScroll;
      lastViewportSize = frame.viewportSize;
      mouseLayout = {
        width: safeWidth,
        searchFrameRow: frame.searchFrameRow,
        documentStartRow: frame.documentStartRow,
        documentEndRow: frame.documentEndRow
      };
      return frame.lines;
    },
    invalidate() {
      mouseLayout = void 0;
      documentLineCache.invalidate();
      search?.invalidate();
    },
    handleInput(data) {
      if (disposed) return;
      if (search?.active) {
        const routed = search.routeInput(
          data,
          (outsidePaste) => {
            if (matchesKey3(outsidePaste, Key2.ctrl("c"))) {
              finish({ kind: "close" });
              return false;
            }
            if (options.keybindings.matches(outsidePaste, "tui.altScreen.searchClose")) {
              search.close();
              options.tui.requestRender();
              return false;
            }
            if (options.keybindings.matches(outsidePaste, "tui.altScreen.searchNext")) {
              moveToMatch(search.next());
              options.tui.requestRender();
            } else if (options.keybindings.matches(outsidePaste, "tui.altScreen.searchPrevious")) {
              moveToMatch(search.previous());
              options.tui.requestRender();
            } else if (options.keybindings.matches(outsidePaste, "tui.select.up")) {
              moveTo(scrollOffset - 1);
            } else if (options.keybindings.matches(outsidePaste, "tui.select.down")) {
              moveTo(scrollOffset + 1);
            } else if (options.keybindings.matches(outsidePaste, "tui.select.pageUp")) {
              moveTo(scrollOffset - lastViewportSize);
            } else if (options.keybindings.matches(outsidePaste, "tui.select.pageDown")) {
              moveTo(scrollOffset + lastViewportSize);
            } else {
              if (search.handleInput(outsidePaste)) moveToMatch(search.currentRow);
              options.tui.requestRender();
            }
            return true;
          },
          (outsidePaste) => matchesKey3(outsidePaste, Key2.ctrl("c")) || documentSearchActionMatches(options.keybindings, outsidePaste)
        );
        if (routed.changed && !routed.stopped) {
          moveToMatch(search.currentRow);
          options.tui.requestRender();
        }
        return;
      }
      if (matchesKey3(data, Key2.ctrl("c"))) finish({ kind: "close" });
      else if (options.keybindings.matches(data, "tui.select.cancel")) {
        finish({ kind: options.screen.hint ?? "back" });
      } else if (options.keybindings.matches(data, "tui.select.up")) {
        moveTo(scrollOffset - 1);
      } else if (options.keybindings.matches(data, "tui.select.down")) {
        moveTo(scrollOffset + 1);
      } else if (options.keybindings.matches(data, "tui.select.pageUp")) {
        moveTo(scrollOffset - lastViewportSize);
      } else if (options.keybindings.matches(data, "tui.select.pageDown")) {
        moveTo(scrollOffset + lastViewportSize);
      } else if (matchesKey3(data, Key2.home)) moveTo(0);
      else if (matchesKey3(data, Key2.end)) moveTo(lastMaximumScroll);
      else if (options.screen.confirm && options.keybindings.matches(data, "tui.select.confirm")) {
        finish({ kind: "activate", itemId: options.screen.confirm.id });
      } else if (search && searchActivationAvailable && matchesKey3(data, DOCUMENT_SEARCH_ACTIVATE_KEY)) {
        search.activate(lastLines, lastSoftWrapAfter, lastIgnoreLeadingWhitespace, lastSearchSources, scrollOffset);
        options.tui.requestRender();
      } else copy.handleInput(data);
    },
    handleMouse(event) {
      if (disposed || !mouseLayout || event.width !== mouseLayout.width) return void 0;
      if (search?.active && event.y === mouseLayout.searchFrameRow) {
        const inputWidth = Math.max(1, mouseLayout.width - 6);
        if (event.x < 6 || event.x >= 6 + inputWidth) return void 0;
        return search.input.handleMouse({ ...event, x: event.x - 6, y: 0, width: inputWidth, height: 1 });
      }
      return routeDocumentWheel(event);
    },
    waitForPending: () => copy.waitForPending(),
    dispose() {
      if (disposed) return;
      disposed = true;
      copy.dispose();
      mouseLayout = void 0;
      search?.dispose();
      options.onDispose?.();
    }
  };
  if (search) {
    Object.defineProperty(component, "focused", {
      get: () => focused,
      set: (value) => {
        focused = value;
        search.focused = value;
      },
      enumerable: true
    });
  }
  function routeDocumentWheel(event) {
    if (!mouseLayout || event.type !== "wheel" || !event.wheelDelta || event.y < mouseLayout.documentStartRow || event.y >= mouseLayout.documentEndRow) {
      return void 0;
    }
    const previous = scrollOffset;
    moveTo(scrollOffset + (event.wheelDelta < 0 ? -1 : 1));
    return { handled: true, render: previous !== scrollOffset };
  }
  return component;
}
function renderAdaptiveReviewFrame(options) {
  const totalRows = componentRows(options.terminalRows);
  const framed = totalRows >= MIN_FRAMED_ROWS;
  const availableRows = framed ? totalRows - 2 : totalRows;
  const searchRows = options.searchLine === void 0 ? 0 : 1;
  const documentRows = Math.max(0, availableRows - searchRows);
  const destination = options.screen.hint ?? "back";
  const confirmAction = options.screen.confirm ? safeMenuText(options.screen.confirm.label) : "";
  const fullHeader = [
    ...wrapTextWithAnsi2(
      options.theme.fg("accent", options.theme.bold(safeMenuText(options.screen.title))),
      options.width
    ),
    ...(options.screen.lines ?? []).flatMap(
      (line) => wrapTextWithAnsi2(options.theme.fg("muted", safeMenuText(line)), options.width)
    )
  ].map((line) => truncateToWidth6(line, options.width, ""));
  const hintText = reviewHint(
    options.keybindings,
    destination,
    confirmAction,
    options.searchEnabled,
    options.searchActive,
    options.copyHint
  );
  const fullHint = wrapTextWithAnsi2(options.theme.fg("dim", hintText), options.width).map(
    (line) => truncateToWidth6(line, options.width, "")
  );
  const criticalHint = options.theme.fg(
    "dim",
    compactReviewHint(
      options.keybindings,
      destination,
      confirmAction,
      options.width,
      options.searchEnabled,
      options.searchActive,
      options.copyHint
    )
  );
  let chrome = options.allLines.length === 0 ? allocateEmptyReviewChrome(documentRows, fullHeader, fullHint, criticalHint) : allocateAdaptiveReviewChrome(
    documentRows,
    fullHeader,
    fullHint,
    criticalHint,
    false,
    options.maximumViewportSize
  );
  if (documentRows >= 4 && options.allLines.length > chrome.viewportSize) {
    chrome = allocateAdaptiveReviewChrome(
      documentRows,
      fullHeader,
      fullHint,
      criticalHint,
      true,
      options.maximumViewportSize
    );
  }
  const maximumScroll = Math.max(0, options.allLines.length - chrome.viewportSize);
  const scrollOffset = Math.max(0, Math.min(options.scrollOffset, maximumScroll));
  const visible = options.allLines.slice(scrollOffset, scrollOffset + chrome.viewportSize);
  const first = options.allLines.length === 0 ? 0 : scrollOffset + 1;
  const last = Math.min(options.allLines.length, scrollOffset + chrome.viewportSize);
  const position = chrome.showPosition ? [options.theme.fg("dim", `${first}-${last}/${options.allLines.length}`)] : [];
  const contentLines = [
    ...chrome.header,
    ...options.searchLine === void 0 ? [] : [options.searchLine],
    ...chrome.separator ? [""] : [],
    ...visible,
    ...position,
    ...chrome.hint
  ].map((line) => truncateToWidth6(line, options.width, ""));
  const lines = framed ? [
    renderHorizontalRule(options.width, options.theme),
    ...contentLines,
    renderHorizontalRule(options.width, options.theme)
  ] : contentLines;
  const frameOffset = framed ? 1 : 0;
  const searchFrameRow = options.searchLine === void 0 ? void 0 : frameOffset + chrome.header.length;
  const documentStartRow = frameOffset + chrome.header.length + searchRows + Number(chrome.separator);
  return {
    lines,
    scrollOffset,
    maximumScroll,
    viewportSize: chrome.viewportSize,
    searchFrameRow,
    documentStartRow,
    documentEndRow: documentStartRow + visible.length
  };
}
function allocateEmptyReviewChrome(availableRows, fullHeader, fullHint, criticalHint) {
  if (availableRows <= 0) {
    return { header: [], separator: false, hint: [], showPosition: false, viewportSize: 0 };
  }
  const hint = fullHint.length > 0 && fullHint.length < availableRows ? [...fullHint] : [criticalHint];
  const header = fullHeader.slice(0, Math.max(0, availableRows - hint.length));
  return { header, separator: false, hint, showPosition: false, viewportSize: 0 };
}
function allocateAdaptiveReviewChrome(availableRows, fullHeader, fullHint, criticalHint, showPosition, maximumViewportSize) {
  if (availableRows <= 0) {
    return { header: [], separator: false, hint: [], showPosition: false, viewportSize: 0 };
  }
  if (availableRows === 1) {
    return { header: [], separator: false, hint: [], showPosition: false, viewportSize: 1 };
  }
  const compactHeader = [fullHeader[0] ?? ""];
  if (availableRows === 2) {
    return {
      header: [],
      separator: false,
      hint: [criticalHint],
      showPosition: false,
      viewportSize: 1
    };
  }
  if (availableRows === 3) {
    return {
      header: compactHeader,
      separator: false,
      hint: [criticalHint],
      showPosition: false,
      viewportSize: 1
    };
  }
  let remainingRows = availableRows - 3 - Number(showPosition);
  const reservedViewportRows = Math.min(remainingRows, Math.max(0, (maximumViewportSize ?? 1) - 1));
  remainingRows -= reservedViewportRows;
  const extraHeaderCount = Math.min(remainingRows, Math.max(0, fullHeader.length - 1));
  const header = [...compactHeader, ...fullHeader.slice(1, 1 + extraHeaderCount)];
  remainingRows -= extraHeaderCount;
  let hint = [criticalHint];
  const fullHintExtraRows = Math.max(0, fullHint.length - 1);
  if (remainingRows > 0 && fullHint.length > 0 && fullHintExtraRows <= remainingRows) {
    hint = [...fullHint];
    remainingRows -= fullHintExtraRows;
  }
  const separator = remainingRows > 0;
  if (separator) remainingRows -= 1;
  return {
    header,
    separator,
    hint,
    showPosition,
    viewportSize: Math.min(
      1 + reservedViewportRows + remainingRows,
      maximumViewportSize === void 0 ? Number.POSITIVE_INFINITY : maximumViewportSize
    )
  };
}
function reviewHint(keybindings, destination, confirmAction, searchEnabled, searchActive, copyHint) {
  if (searchActive) {
    const next = reviewBindingText(keybindings, "tui.altScreen.searchNext");
    const previous = reviewBindingText(keybindings, "tui.altScreen.searchPrevious");
    const close = reviewBindingText(keybindings, "tui.altScreen.searchClose");
    return [
      ...next ? [`${next} next`] : [],
      ...previous ? [`${previous} previous`] : [],
      ...close ? [`${close} close search`] : [],
      "ctrl+c close"
    ].join(" \xB7 ");
  }
  const base = menuHint(keybindings, destination, confirmAction);
  const search = searchEnabled ? DOCUMENT_SEARCH_ACTIVATE_KEY : "";
  return [base, ...search ? [`${search} search`] : [], copyHint].filter(Boolean).join(" \xB7 ");
}
function compactReviewHint(keybindings, destination, confirmAction, width, searchEnabled, searchActive, copyHint) {
  if (searchActive) {
    const close = reviewBindingText(keybindings, "tui.altScreen.searchClose");
    const next = reviewBindingText(keybindings, "tui.altScreen.searchNext");
    return fitCompactHintSegments(
      [...close ? [`${close} close search`] : [], ...next ? [`${next} next`] : [], "ctrl+c close"],
      width
    );
  }
  const confirm = reviewBindingText(keybindings, "tui.select.confirm");
  const cancel = reviewBindingText(keybindings, "tui.select.cancel", "ctrl+c");
  const up = reviewBindingText(keybindings, "tui.select.up");
  const down = reviewBindingText(keybindings, "tui.select.down");
  const search = searchEnabled ? DOCUMENT_SEARCH_ACTIVATE_KEY : "";
  return fitCompactHintSegments(
    [
      ...cancel ? [`${cancel} ${destination}`] : [],
      ...destination === "back" || !cancel ? ["ctrl+c close"] : [],
      ...confirm && confirmAction ? [`${confirm} ${confirmAction}`] : [],
      ...up || down ? [`${[up, down].filter(Boolean).join("/")} navigate`] : [],
      ...search ? [`${search} search`] : [],
      ...copyHint ? [copyHint] : []
    ],
    width
  );
}
function keepRowVisible(offset, row, viewportRows) {
  if (row < offset) return row;
  if (row >= offset + viewportRows) return row - viewportRows + 1;
  return offset;
}
function reviewBindingText(keybindings, binding, excluded) {
  return keybindings.getKeys(binding).filter((key) => key !== excluded).map((key) => {
    if (key === "up") return "\u2191";
    if (key === "down") return "\u2193";
    if (key === "escape") return "esc";
    return safeMenuText(key);
  }).filter(Boolean).join("/");
}
function reviewDialogPages(screen) {
  return documentDialogPages(screen.content, RPC_DOCUMENT_LINE_WIDTH, reviewDialogPageSize(screen));
}
function reviewViewportSize(screen) {
  return typeof screen.viewportSize === "number" ? screen.viewportSize : DEFAULT_REVIEW_VIEWPORT_SIZE;
}
function reviewDialogPageSize(screen) {
  return typeof screen.viewportSize === "number" ? Math.min(screen.viewportSize, RPC_DOCUMENT_PAGE_SIZE) : RPC_DOCUMENT_PAGE_SIZE;
}
var DEFAULT_REVIEW_VIEWPORT_SIZE, MIN_FRAMED_ROWS;
var init_review = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/review.ts"() {
    init_document_copy();
    init_document_formatting();
    init_document_search();
    init_host_input();
    init_rendering();
    DEFAULT_REVIEW_VIEWPORT_SIZE = 14;
    MIN_FRAMED_ROWS = 5;
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/browse.ts
import { stripVTControlCharacters as stripVTControlCharacters4 } from "node:util";
import {
  fuzzyFilter,
  Input as Input2,
  Key as Key3,
  matchesKey as matchesKey4,
  truncateToWidth as truncateToWidth7,
  visibleWidth as visibleWidth6,
  wrapTextWithAnsi as wrapTextWithAnsi3
} from "@earendil-works/pi-tui";
function createBrowseComponent(options) {
  const searchInput = new Input2();
  const detailSearch = options.screen.enableDetailSearch ? new DocumentSearchController() : void 0;
  const detailSearchActivationAvailable = Boolean(
    detailSearch && componentKeyAvailable(options.tui, DOCUMENT_SEARCH_ACTIVATE_KEY) && documentSearchActivationAvailable(options.keybindings, false)
  );
  const allItems = options.screen.items.map((item) => ({
    item,
    label: safeBrowseText(item.label),
    statusText: safeBrowseText(item.statusText ?? ""),
    description: safeBrowseText(item.description ?? ""),
    searchText: safeBrowseText(item.searchText ?? "")
  }));
  let filteredItems = [...allItems];
  let selectedIndex = Math.max(
    0,
    filteredItems.findIndex(({ item }) => item.id === options.selectedItemId)
  );
  let restoreItemId;
  let listViewportRows = 1;
  let searchInputVisible = true;
  let detailScrollOffset = 0;
  let detailViewportRows = 1;
  let detailMaximumScroll = 0;
  let lastDetailLines = [];
  let lastDetailSoftWrapAfter = [];
  let lastDetailIgnoreLeadingWhitespace = [];
  let lastDetailSearchSources = [];
  let view = "list";
  let focused = false;
  let disposed = false;
  let mousePressedIndex;
  let mouseLayout;
  const detailLineCache = createDocumentLineCache(options.theme, Boolean(options.screen.enableDetailSearch));
  const selected = () => filteredItems[selectedIndex];
  const copy = createDocumentCopy({
    ...options,
    includeConfirm: false,
    searchEnabled: detailSearchActivationAvailable,
    document: () => {
      const item = selected()?.item;
      const document = view === "detail" ? item?.detailDocument : void 0;
      return document?.copy ? { owner: document, action: document.copy, content: document.content, itemId: item?.id } : void 0;
    }
  });
  const finish = (event) => {
    copy.cancel();
    options.onEvent(event);
  };
  const syncFocus = () => {
    searchInput.focused = focused && view === "list" && searchInputVisible;
    if (detailSearch) detailSearch.focused = focused && view === "detail";
  };
  const moveToDetailMatch = (row) => {
    if (row === void 0) return;
    if (row < detailScrollOffset) detailScrollOffset = row;
    else if (row >= detailScrollOffset + detailViewportRows) {
      detailScrollOffset = row - detailViewportRows + 1;
    }
  };
  const setSelectedIndex = (index, wrap, rememberUserSelection) => {
    if (filteredItems.length === 0) {
      selectedIndex = 0;
      return;
    }
    selectedIndex = wrap ? (index + filteredItems.length) % filteredItems.length : Math.max(0, Math.min(index, filteredItems.length - 1));
    if (rememberUserSelection) restoreItemId = void 0;
    const itemId = selected()?.item.id;
    if (itemId) options.onSelectionChange?.(itemId);
  };
  const move = (delta) => setSelectedIndex(selectedIndex + delta, true, true);
  const page = (delta) => setSelectedIndex(selectedIndex + delta * Math.max(1, listViewportRows), false, true);
  const applyFilter = () => {
    mousePressedIndex = void 0;
    const previouslySelectedId = selected()?.item.id;
    filteredItems = fuzzyFilter(
      allItems,
      searchInput.getValue(),
      (candidate) => [candidate.label, candidate.statusText, candidate.description, candidate.searchText].filter(Boolean).join(" ")
    );
    if (filteredItems.length === 0) {
      if (previouslySelectedId) restoreItemId ??= previouslySelectedId;
      selectedIndex = 0;
      return;
    }
    const previousIndex = filteredItems.findIndex((candidate) => candidate.item.id === previouslySelectedId);
    if (previousIndex < 0 && previouslySelectedId) restoreItemId ??= previouslySelectedId;
    const restoreIndex = filteredItems.findIndex((candidate) => candidate.item.id === restoreItemId);
    const nextIndex = restoreIndex >= 0 ? restoreIndex : Math.max(previousIndex, 0);
    if (restoreIndex >= 0) restoreItemId = void 0;
    setSelectedIndex(nextIndex, false, false);
  };
  const openDetail = () => {
    if (!selected()) return;
    copy.cancel();
    view = "detail";
    detailScrollOffset = 0;
    lastDetailLines = [];
    lastDetailSoftWrapAfter = [];
    lastDetailIgnoreLeadingWhitespace = [];
    lastDetailSearchSources = [];
    detailSearch?.close();
    mousePressedIndex = void 0;
    syncFocus();
  };
  const component = {
    get focused() {
      return focused;
    },
    set focused(value) {
      focused = value;
      syncFocus();
    },
    render(width) {
      const safeWidth = Math.max(1, width);
      const availableRows = componentRows(options.tui.terminal.rows);
      const contentRows = framedContentRows(availableRows);
      if (view === "detail") {
        const selectedItem = selected()?.item;
        const presentation = selectedItem?.detailDocument ? detailLineCache.presentation(
          selectedItem.detailDocument.content,
          selectedItem.detailDocument.format,
          safeWidth
        ) : legacyDetailPresentation(selectedItem, safeWidth);
        const content = presentation.lines;
        lastDetailLines = presentation.searchLines;
        lastDetailSoftWrapAfter = presentation.softWrapAfter;
        lastDetailIgnoreLeadingWhitespace = presentation.ignoreLeadingWhitespace;
        lastDetailSearchSources = presentation.searchSources;
        const searchRebuilt = detailSearch?.updateLines(
          lastDetailLines,
          lastDetailSoftWrapAfter,
          lastDetailIgnoreLeadingWhitespace,
          lastDetailSearchSources
        );
        const displayedContent = detailSearch?.highlight(content, options.theme) ?? content;
        const layout2 = detailLayout(contentRows, content.length, detailSearch?.active ?? false);
        const viewportChanged = layout2.contentRows !== detailViewportRows;
        detailViewportRows = layout2.contentRows;
        detailMaximumScroll = Math.max(0, content.length - layout2.contentRows);
        if ((searchRebuilt || viewportChanged) && detailSearch?.active && detailSearch.currentRow !== void 0) {
          detailScrollOffset = keepRowVisible2(
            detailScrollOffset,
            detailSearch.currentRow,
            Math.max(1, detailViewportRows)
          );
        }
        detailScrollOffset = clamp(detailScrollOffset, 0, detailMaximumScroll);
        const lines2 = [
          ...layout2.titleRows ? [options.theme.fg("accent", options.theme.bold(selected()?.label || "Details"))] : [],
          ...layout2.searchRows && detailSearch ? [detailSearch.render(safeWidth)] : [],
          ...displayedContent.slice(detailScrollOffset, detailScrollOffset + layout2.contentRows),
          ...layout2.positionRows ? [options.theme.fg("dim", positionText(detailScrollOffset, layout2.contentRows, content.length))] : [],
          ...layout2.hintRows ? [
            options.theme.fg(
              "dim",
              [
                detailHint(options.keybindings, detailSearchActivationAvailable, detailSearch?.active ?? false),
                copy.hint(detailSearch?.active ?? false)
              ].filter(Boolean).join(" \xB7 ")
            )
          ] : []
        ];
        const frameOffset2 = availableRows >= MIN_FRAMED_ROWS2 ? 1 : 0;
        const documentStartRow = frameOffset2 + layout2.titleRows + layout2.searchRows;
        mouseLayout = {
          view,
          width: safeWidth,
          inputFrameRow: layout2.searchRows ? frameOffset2 + layout2.titleRows : void 0,
          documentStartRow,
          documentEndRow: documentStartRow + layout2.contentRows
        };
        return boundedFrame(lines2, safeWidth, availableRows, options.theme);
      }
      const context = (options.screen.lines ?? []).flatMap(
        (line) => wrapTextWithAnsi3(options.theme.fg("muted", safeBrowseText(line)), safeWidth)
      );
      const layout = listLayout(contentRows, context.length, filteredItems.length, options.screen.viewportSize);
      listViewportRows = layout.itemRows;
      searchInputVisible = layout.searchRows > 0;
      syncFocus();
      const viewportStart = listWindowStart(selectedIndex, filteredItems.length, layout.itemRows);
      const rows = listRows(filteredItems, selectedIndex, viewportStart, layout.itemRows, safeWidth, options);
      const description = selected()?.description;
      const lines = [
        ...layout.titleRows ? [options.theme.fg("accent", options.theme.bold(safeBrowseText(options.screen.title)))] : [],
        ...context.slice(0, layout.contextRows),
        ...layout.searchRows ? renderSearchInput(searchInput, safeWidth) : [],
        ...rows,
        ...layout.positionRows ? [options.theme.fg("dim", positionText(viewportStart, layout.itemRows, filteredItems.length))] : [],
        ...layout.descriptionRows && description ? [options.theme.fg("muted", description)] : [],
        ...layout.hintRows ? [options.theme.fg("dim", browseHint(options.keybindings, options.screen.hint ?? "back"))] : []
      ];
      const frameOffset = availableRows >= MIN_FRAMED_ROWS2 ? 1 : 0;
      const itemStartRow = frameOffset + layout.titleRows + layout.contextRows + layout.searchRows;
      mouseLayout = {
        view,
        width: safeWidth,
        inputFrameRow: layout.searchRows ? frameOffset + layout.titleRows + layout.contextRows : void 0,
        itemByFrameRow: new Map(
          Array.from({ length: Math.min(layout.itemRows, filteredItems.length) }, (_, offset) => [
            itemStartRow + offset,
            viewportStart + offset
          ])
        )
      };
      return boundedFrame(lines, safeWidth, availableRows, options.theme);
    },
    invalidate() {
      mouseLayout = void 0;
      detailLineCache.invalidate();
      searchInput.invalidate();
      detailSearch?.invalidate();
    },
    handleInput(data) {
      if (disposed) return;
      mousePressedIndex = void 0;
      if (view === "detail" && detailSearch?.active) {
        const routed = detailSearch.routeInput(
          data,
          (outsidePaste) => {
            if (matchesKey4(outsidePaste, Key3.ctrl("c"))) {
              finish({ kind: "close" });
              return false;
            }
            if (options.keybindings.matches(outsidePaste, "tui.altScreen.searchClose")) {
              detailSearch.close();
              return false;
            }
            if (options.keybindings.matches(outsidePaste, "tui.altScreen.searchNext")) {
              moveToDetailMatch(detailSearch.next());
            } else if (options.keybindings.matches(outsidePaste, "tui.altScreen.searchPrevious")) {
              moveToDetailMatch(detailSearch.previous());
            } else if (options.keybindings.matches(outsidePaste, "tui.select.up")) {
              detailScrollOffset = clamp(detailScrollOffset - 1, 0, detailMaximumScroll);
            } else if (options.keybindings.matches(outsidePaste, "tui.select.down")) {
              detailScrollOffset = clamp(detailScrollOffset + 1, 0, detailMaximumScroll);
            } else if (options.keybindings.matches(outsidePaste, "tui.select.pageUp")) {
              detailScrollOffset = clamp(detailScrollOffset - detailViewportRows, 0, detailMaximumScroll);
            } else if (options.keybindings.matches(outsidePaste, "tui.select.pageDown")) {
              detailScrollOffset = clamp(detailScrollOffset + detailViewportRows, 0, detailMaximumScroll);
            } else if (detailSearch.handleInput(outsidePaste)) {
              moveToDetailMatch(detailSearch.currentRow);
            }
            return true;
          },
          (outsidePaste) => matchesKey4(outsidePaste, Key3.ctrl("c")) || documentSearchActionMatches(options.keybindings, outsidePaste)
        );
        if (routed.changed && !routed.stopped) moveToDetailMatch(detailSearch.currentRow);
        options.tui.requestRender();
        return;
      }
      if (matchesKey4(data, Key3.ctrl("c"))) {
        finish({ kind: "close" });
      } else if (options.keybindings.matches(data, "tui.select.cancel")) {
        if (view === "detail") {
          copy.cancel();
          view = "list";
          detailScrollOffset = 0;
          lastDetailLines = [];
          lastDetailSoftWrapAfter = [];
          lastDetailIgnoreLeadingWhitespace = [];
          lastDetailSearchSources = [];
          detailSearch?.close();
          syncFocus();
        } else finish({ kind: options.screen.hint ?? "back" });
      } else if (view === "detail") {
        if (options.keybindings.matches(data, "tui.select.up")) {
          detailScrollOffset = clamp(detailScrollOffset - 1, 0, detailMaximumScroll);
        } else if (options.keybindings.matches(data, "tui.select.down")) {
          detailScrollOffset = clamp(detailScrollOffset + 1, 0, detailMaximumScroll);
        } else if (options.keybindings.matches(data, "tui.select.pageUp")) {
          detailScrollOffset = clamp(detailScrollOffset - detailViewportRows, 0, detailMaximumScroll);
        } else if (options.keybindings.matches(data, "tui.select.pageDown")) {
          detailScrollOffset = clamp(detailScrollOffset + detailViewportRows, 0, detailMaximumScroll);
        } else if (matchesKey4(data, Key3.home)) detailScrollOffset = 0;
        else if (matchesKey4(data, Key3.end)) detailScrollOffset = detailMaximumScroll;
        else if (detailSearch && detailSearchActivationAvailable && matchesKey4(data, DOCUMENT_SEARCH_ACTIVATE_KEY)) {
          detailSearch.activate(
            lastDetailLines,
            lastDetailSoftWrapAfter,
            lastDetailIgnoreLeadingWhitespace,
            lastDetailSearchSources,
            detailScrollOffset
          );
        } else copy.handleInput(data);
      } else if (options.keybindings.matches(data, "tui.select.up")) move(-1);
      else if (options.keybindings.matches(data, "tui.select.down")) move(1);
      else if (options.keybindings.matches(data, "tui.select.pageUp")) page(-1);
      else if (options.keybindings.matches(data, "tui.select.pageDown")) page(1);
      else if (matchesKey4(data, Key3.home)) setSelectedIndex(0, false, true);
      else if (matchesKey4(data, Key3.end)) {
        setSelectedIndex(filteredItems.length - 1, false, true);
      } else if (options.keybindings.matches(data, "tui.select.confirm")) {
        openDetail();
      } else {
        handleSearchInput(searchInput, data);
        applyFilter();
      }
      options.tui.requestRender();
    },
    handleMouse(event) {
      if (disposed || !mouseLayout || event.width !== mouseLayout.width) return void 0;
      if (mouseLayout.view === "detail") return handleDetailMouse(event);
      return handleListMouse(event);
    },
    waitForPending: () => copy.waitForPending(),
    dispose() {
      if (disposed) return;
      disposed = true;
      copy.dispose();
      mousePressedIndex = void 0;
      mouseLayout = void 0;
      searchInput.focused = false;
      detailSearch?.dispose();
      options.onDispose?.();
    }
  };
  function handleListMouse(event) {
    if (mouseLayout?.view !== "list") return void 0;
    if (event.y === mouseLayout.inputFrameRow) {
      const inputWidth = Math.max(1, mouseLayout.width - 8);
      if (event.x < 8 || event.x >= 8 + inputWidth) return void 0;
      return searchInput.handleMouse({ ...event, x: event.x - 8, y: 0, width: inputWidth, height: 1 });
    }
    const mappedIndex = mouseLayout.itemByFrameRow?.get(event.y);
    if (mappedIndex === void 0) return void 0;
    const itemIndex = event.type === "click" ? mousePressedIndex ?? mappedIndex : mappedIndex;
    if (itemIndex < 0 || itemIndex >= filteredItems.length) return void 0;
    if (event.type === "wheel" && event.wheelDelta) {
      const next = Math.max(0, Math.min(filteredItems.length - 1, selectedIndex + (event.wheelDelta < 0 ? -1 : 1)));
      const changed = next !== selectedIndex;
      if (changed) setSelectedIndex(next, false, true);
      return { handled: true, render: changed };
    }
    if (event.type === "move") return { handled: true };
    if (event.button !== "left") return void 0;
    if (event.type === "press") {
      mousePressedIndex = itemIndex;
      const changed = itemIndex !== selectedIndex;
      if (changed) setSelectedIndex(itemIndex, false, true);
      return { handled: true, focus: true, render: changed };
    }
    if (event.type === "click") {
      mousePressedIndex = void 0;
      if (itemIndex !== selectedIndex) setSelectedIndex(itemIndex, false, true);
      openDetail();
      options.tui.requestRender();
      return { handled: true, render: true };
    }
    return void 0;
  }
  function handleDetailMouse(event) {
    if (mouseLayout?.view !== "detail") return void 0;
    if (detailSearch?.active && event.y === mouseLayout.inputFrameRow) {
      const inputWidth = Math.max(1, mouseLayout.width - 6);
      if (event.x < 6 || event.x >= 6 + inputWidth) return void 0;
      return detailSearch.input.handleMouse({ ...event, x: event.x - 6, y: 0, width: inputWidth, height: 1 });
    }
    if (event.type !== "wheel" || !event.wheelDelta || mouseLayout.documentStartRow === void 0 || mouseLayout.documentEndRow === void 0 || event.y < mouseLayout.documentStartRow || event.y >= mouseLayout.documentEndRow) {
      return void 0;
    }
    const previous = detailScrollOffset;
    detailScrollOffset = clamp(detailScrollOffset + (event.wheelDelta < 0 ? -1 : 1), 0, detailMaximumScroll);
    const changed = previous !== detailScrollOffset;
    if (changed) options.tui.requestRender();
    return { handled: true, render: changed };
  }
  return component;
}
function listRows(items, selectedIndex, viewportStart, viewportRows, width, options) {
  if (options.screen.items.length === 0) {
    return [options.theme.fg("dim", "  No items available")];
  }
  if (items.length === 0) return [options.theme.fg("dim", "  No matching items; edit search")];
  return items.slice(viewportStart, viewportStart + viewportRows).map((candidate, offset) => {
    const index = viewportStart + offset;
    const prefix = index === selectedIndex ? "\u203A " : "  ";
    const contentWidth = Math.max(0, width - visibleWidth6(prefix));
    const reservedLabelWidth = Math.min(visibleWidth6(candidate.label), Math.ceil(contentWidth / 2));
    const statusWidth = Math.max(0, contentWidth - reservedLabelWidth - 4);
    const suffix = candidate.statusText && statusWidth > 0 ? `  [${truncateToWidth7(candidate.statusText, statusWidth, "\u2026")}]` : "";
    const labelWidth = Math.max(0, contentWidth - visibleWidth6(suffix));
    const label = truncateToWidth7(candidate.label, labelWidth, "\u2026");
    const line = truncateToWidth7(`${prefix}${label}${suffix}`, width, "");
    return index === selectedIndex ? options.theme.fg("accent", line) : line;
  });
}
function legacyDetailPresentation(item, width) {
  const sourceLines = item ? browseDetailSource(item) : ["No matching item."];
  const lines = [];
  const softWrapAfter = [];
  for (const source of sourceLines) {
    const wrapped = source ? wrapTextWithAnsi3(source, width) : [""];
    let sourceOffset = 0;
    for (const [index, line] of wrapped.entries()) {
      lines.push(line);
      const plain = stripVTControlCharacters4(line).trimEnd();
      const found = source.indexOf(plain, sourceOffset);
      if (found >= 0) sourceOffset = found + plain.length;
      softWrapAfter.push(
        index < wrapped.length - 1 && sourceOffset < source.length && !/\s/u.test(source[sourceOffset] ?? "")
      );
    }
  }
  return {
    lines,
    searchLines: lines,
    softWrapAfter,
    ignoreLeadingWhitespace: lines.map(() => false),
    searchSources: []
  };
}
function browseDialogLabel(item) {
  const label = safeBrowseText(item.label);
  const status = safeBrowseText(item.statusText ?? "");
  return status ? `${label} [${status}]` : label;
}
function browseDialogPages(item) {
  if (item.detailDocument) {
    return documentDialogPages(item.detailDocument.content, RPC_DOCUMENT_LINE_WIDTH, RPC_DOCUMENT_PAGE_SIZE);
  }
  return reviewDialogPages({
    kind: "review",
    title: safeBrowseText(item.label),
    content: browseDetailSource(item).join("\n"),
    viewportSize: "adaptive"
  });
}
function browseDetailSource(item) {
  const lines = [
    ...item.statusText ? [`Status: ${safeBrowseText(item.statusText)}`] : [],
    ...item.description ? [safeBrowseText(item.description)] : [],
    ...(item.details ?? []).map(safeBrowseText)
  ];
  return lines.length > 0 ? lines : ["No details available."];
}
function renderSearchInput(input, width) {
  const prefix = "Search: ";
  const inputWidth = Math.max(1, width - visibleWidth6(prefix));
  return input.render(inputWidth).map((line) => truncateToWidth7(`${prefix}${line}`, width, ""));
}
function listLayout(availableRows, contextLength, itemCount, requestedViewport) {
  if (availableRows === 1) {
    return {
      titleRows: 0,
      contextRows: 0,
      searchRows: 0,
      itemRows: 1,
      positionRows: 0,
      descriptionRows: 0,
      hintRows: 0
    };
  }
  const titleRows = availableRows >= 4 ? 1 : 0;
  const searchRows = availableRows >= 3 ? 1 : 0;
  const hintRows = availableRows >= 3 ? 1 : 0;
  const descriptionRows = availableRows >= 7 ? 1 : 0;
  const baseRows = titleRows + searchRows + hintRows + descriptionRows;
  const contextRows = availableRows >= 8 ? Math.min(contextLength, MAX_CONTEXT_ROWS, Math.max(0, availableRows - baseRows - 1)) : 0;
  const itemBudget = Math.max(1, availableRows - baseRows - contextRows);
  let itemRows = typeof requestedViewport === "number" ? Math.min(itemBudget, requestedViewport) : itemBudget;
  let positionRows = 0;
  if (itemCount > itemRows) {
    if (itemBudget > itemRows) positionRows = 1;
    else if (itemRows >= 2) {
      positionRows = 1;
      itemRows -= 1;
    }
  }
  return {
    titleRows,
    contextRows,
    searchRows,
    itemRows,
    positionRows,
    descriptionRows,
    hintRows
  };
}
function detailLayout(availableRows, contentLength, searchActive) {
  if (availableRows === 1) {
    return {
      titleRows: 0,
      searchRows: searchActive ? 1 : 0,
      contentRows: searchActive ? 0 : 1,
      positionRows: 0,
      hintRows: 0
    };
  }
  const searchRows = searchActive ? 1 : 0;
  const titleRows = availableRows >= 4 + searchRows ? 1 : 0;
  const hintRows = availableRows >= 3 + searchRows ? 1 : 0;
  let contentRows = Math.max(1, availableRows - titleRows - hintRows - searchRows);
  const positionRows = contentLength > contentRows && contentRows >= 2 ? 1 : 0;
  contentRows -= positionRows;
  return { titleRows, searchRows, contentRows, positionRows, hintRows };
}
function listWindowStart(selectedIndex, itemCount, viewportSize) {
  if (itemCount <= viewportSize) return 0;
  return Math.max(0, Math.min(selectedIndex - Math.floor(viewportSize / 2), itemCount - viewportSize));
}
function positionText(offset, viewportSize, itemCount) {
  if (itemCount === 0) return "0/0";
  return `${offset + 1}-${Math.min(itemCount, offset + viewportSize)}/${itemCount}`;
}
function framedContentRows(rows) {
  return rows >= MIN_FRAMED_ROWS2 ? rows - 2 : rows;
}
function boundedFrame(lines, width, rows, theme) {
  if (rows < MIN_FRAMED_ROWS2) return boundedLines(lines, width, rows);
  const rule = renderHorizontalRule(width, theme);
  return [rule, ...boundedLines(lines, width, rows - 2), rule];
}
function boundedLines(lines, width, rows) {
  return lines.slice(0, rows).map((line) => truncateToWidth7(line, width, ""));
}
function browseHint(keybindings, destination) {
  const controls = formatInteractionHints(
    keybindings,
    [
      { bindings: ["tui.select.up", "tui.select.down"], label: "navigate" },
      { bindings: ["tui.select.confirm"], label: "details" },
      {
        bindings: ["tui.select.cancel"],
        excludeKeys: ["ctrl+c"],
        label: destination
      },
      ...destination === "back" ? [{ keys: ["ctrl+c"], label: "close" }] : []
    ],
    { separator: "\xB7" }
  );
  return ["type to search", controls].filter(Boolean).join(" \xB7 ");
}
function detailHint(keybindings, searchEnabled, searchActive) {
  return formatInteractionHints(
    keybindings,
    searchActive ? [
      { bindings: ["tui.altScreen.searchNext"], label: "next" },
      { bindings: ["tui.altScreen.searchPrevious"], label: "previous" },
      { bindings: ["tui.altScreen.searchClose"], label: "close search" },
      { keys: ["ctrl+c"], label: "close" }
    ] : [
      { bindings: ["tui.select.up", "tui.select.down"], label: "scroll" },
      { bindings: ["tui.select.pageUp", "tui.select.pageDown"], label: "page" },
      ...searchEnabled ? [{ keys: [DOCUMENT_SEARCH_ACTIVATE_KEY], label: "search" }] : [],
      {
        bindings: ["tui.select.cancel"],
        excludeKeys: ["ctrl+c"],
        label: "back"
      },
      { keys: ["ctrl+c"], label: "close" }
    ],
    { separator: "\xB7" }
  );
}
function safeBrowseText(value) {
  return safeMenuText(stripVTControlCharacters4(String(value)));
}
function keepRowVisible2(offset, row, viewportRows) {
  if (row < offset) return row;
  if (row >= offset + viewportRows) return row - viewportRows + 1;
  return offset;
}
function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(value, maximum));
}
var MAX_CONTEXT_ROWS, MIN_FRAMED_ROWS2;
var init_browse = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/browse.ts"() {
    init_interaction_hints();
    init_document_copy();
    init_document_formatting();
    init_document_search();
    init_host_input();
    init_rendering();
    init_review();
    MAX_CONTEXT_ROWS = 2;
    MIN_FRAMED_ROWS2 = 5;
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/input.ts
import {
  Input as Input3,
  Key as Key4,
  matchesKey as matchesKey5,
  visibleWidth as visibleWidth7,
  wrapTextWithAnsi as wrapTextWithAnsi4
} from "@earendil-works/pi-tui";
function createInputComponent(options) {
  const input = new Input3();
  if (options.screen.initialValue !== void 0) initializeInputValue(input, options.screen.initialValue);
  let pending = Promise.resolve();
  let submitting = false;
  let closing = false;
  let disposed = false;
  let mouseLayout;
  const closeAfterPending = (kind) => {
    if (closing || disposed) return;
    closing = true;
    void pending.then(() => {
      if (!disposed) options.onEvent({ kind });
    });
  };
  const submit = () => {
    if (submitting || closing || disposed) return;
    submitting = true;
    const value = input.getValue();
    const operation = Promise.resolve().then(async () => {
      let response = false;
      try {
        response = await options.onInputSubmit?.({ value }) ?? false;
      } catch (error) {
        options.onError?.(error);
      }
      if (disposed) return;
      submitting = false;
      const accepted2 = typeof response === "boolean" ? response : response.accepted;
      if (accepted2 && typeof response !== "boolean") {
        closing = true;
        options.onTransition?.(response.transition);
      }
      options.tui.requestRender();
    }).catch(() => {
      if (!disposed) {
        submitting = false;
        options.tui.requestRender();
      }
    });
    pending = operation;
  };
  const component = {
    get focused() {
      return input.focused;
    },
    set focused(value) {
      input.focused = value;
    },
    render(width) {
      const safeWidth = Math.max(1, width);
      const content = [
        ...input.render(safeWidth),
        ...input.getValue().length === 0 && options.screen.placeholder ? wrapTextWithAnsi4(options.theme.fg("dim", safeMenuText(options.screen.placeholder)), safeWidth) : [],
        ...submitting ? [options.theme.fg("dim", "Saving\u2026")] : []
      ];
      const frame = renderFrameLayout(
        options.screen.title,
        options.screen.lines ?? [],
        content,
        options.screen.hint ?? "back",
        safeWidth,
        options,
        {
          confirmAction: "submit",
          pinnedContentRows: 1,
          priorityTailRows: submitting ? 1 : 0
        }
      );
      mouseLayout = {
        width: safeWidth,
        inputFrameRow: frame.contentRows.find(({ contentIndex }) => contentIndex === 0)?.frameIndex
      };
      return frame.lines;
    },
    invalidate() {
      mouseLayout = void 0;
      input.invalidate();
    },
    handleInput(data) {
      if (disposed || closing) return;
      if (matchesKey5(data, Key4.ctrl("c"))) closeAfterPending("close");
      else if (options.keybindings.matches(data, "tui.select.cancel")) {
        closeAfterPending(options.screen.hint ?? "back");
      } else if (options.keybindings.matches(data, "tui.input.submit")) submit();
      else if (!submitting) handleSearchInput(input, data);
      options.tui.requestRender();
    },
    handleMouse(event) {
      if (disposed || closing || submitting || !mouseLayout || event.width !== mouseLayout.width || event.y !== mouseLayout.inputFrameRow) {
        return void 0;
      }
      return input.handleMouse({ ...event, y: 0, width: mouseLayout.width, height: 1 });
    },
    waitForPending: () => pending,
    dispose() {
      if (disposed) return;
      disposed = true;
      mouseLayout = void 0;
      options.onDispose?.();
    }
  };
  return component;
}
function initializeInputValue(input, value) {
  const initializer = new Input3();
  handleSearchInput(initializer, `\x1B[200~${sanitizeInputInitialValue(value)}\x1B[201~`);
  const initialized = initializer.getValue();
  input.setValue(initialized);
  const x = visibleWidth7(initialized) + 2;
  input.handleMouse({
    type: "press",
    button: "left",
    x,
    y: 0,
    screenX: x,
    screenY: 0,
    width: x + 1,
    height: 1,
    shift: false,
    alt: false,
    ctrl: false
  });
}
function sanitizeInputInitialValue(value) {
  return Array.from(value, (character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    if (codePoint === 27) return " ";
    if (codePoint <= 31 || codePoint >= 127 && codePoint <= 159) return character;
    return sanitizeTerminalText(character);
  }).join("");
}
var init_input = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/input.ts"() {
    init_terminal_text();
    init_rendering();
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/multi-select.ts
import {
  fuzzyFilter as fuzzyFilter2,
  Input as Input4,
  Key as Key5,
  matchesKey as matchesKey6,
  truncateToWidth as truncateToWidth8,
  wrapTextWithAnsi as wrapTextWithAnsi5
} from "@earendil-works/pi-tui";
function createMultiSelectComponent(options) {
  const searchInput = new Input4();
  const toggleRows = options.screen.items.map((item) => ({ kind: "toggle", item }));
  const actionRows = (options.screen.actions ?? []).map((item) => ({
    kind: "action",
    item
  }));
  const searchableRows = toggleRows.map((row) => ({
    row,
    text: [safeMenuText(row.item.label), safeMenuText(row.item.searchText ?? "")].filter(Boolean).join(" ")
  }));
  let rows = [...toggleRows, ...actionRows];
  const selected = new Map(options.screen.items.map((item) => [item.id, item.selected]));
  const committedSelected = new Map(selected);
  const revisions = /* @__PURE__ */ new Map();
  let selectedIndex = Math.max(
    0,
    rows.findIndex(({ item }) => item.id === options.selectedItemId)
  );
  let restoreItemId;
  let pending = Promise.resolve();
  let closing = false;
  let disposed = false;
  let mousePressedIndex;
  let mouseLayout;
  const selectedRow = () => rows[selectedIndex];
  const closeAfterPending = (kind) => {
    if (closing || disposed) return;
    closing = true;
    void pending.then(() => {
      if (!disposed) options.onEvent({ kind });
    });
  };
  const setSelectedIndex = (index, rememberUserSelection) => {
    if (rows.length === 0) {
      selectedIndex = 0;
      return;
    }
    selectedIndex = Math.max(0, Math.min(index, rows.length - 1));
    const row = selectedRow();
    if (!row) return;
    if (rememberUserSelection) restoreItemId = void 0;
    options.onSelectionChange?.(row.item.id);
  };
  const selectIndex = (index) => setSelectedIndex(index, true);
  const move = (delta) => {
    if (rows.length === 0) return;
    selectIndex((selectedIndex + delta + rows.length) % rows.length);
  };
  const applyFilter = () => {
    if (!options.screen.enableSearch) return;
    mousePressedIndex = void 0;
    const previouslySelectedId = selectedRow()?.item.id;
    const filteredRows = fuzzyFilter2(searchableRows, searchInput.getValue(), (candidate) => candidate.text).map(
      (candidate) => candidate.row
    );
    rows = [...filteredRows, ...actionRows];
    if (rows.length === 0) {
      if (previouslySelectedId) restoreItemId ??= previouslySelectedId;
      selectedIndex = 0;
      return;
    }
    const previousIndex = rows.findIndex((row) => row.item.id === previouslySelectedId);
    if (previousIndex < 0 && previouslySelectedId) restoreItemId ??= previouslySelectedId;
    const restoreIndex = rows.findIndex((row) => row.item.id === restoreItemId);
    const nextIndex = restoreIndex >= 0 ? restoreIndex : Math.max(previousIndex, 0);
    if (restoreIndex >= 0) restoreItemId = void 0;
    setSelectedIndex(nextIndex, false);
  };
  const activate = () => {
    const row = selectedRow();
    if (!row || row.item.disabled) return;
    restoreItemId = void 0;
    if (row.kind === "action") {
      if (closing || disposed) return;
      closing = true;
      void pending.then(() => {
        if (!disposed) options.onEvent({ kind: "activate", itemId: row.item.id });
      });
      return;
    }
    const item = row.item;
    const previousSelected = selected.get(item.id) ?? false;
    const nextSelected = !previousSelected;
    selected.set(item.id, nextSelected);
    const revision = (revisions.get(item.id) ?? 0) + 1;
    revisions.set(item.id, revision);
    const operation = pending.then(async () => {
      if (disposed) return;
      let response = false;
      try {
        response = await options.onMultiSelectChange?.({
          itemId: item.id,
          selected: nextSelected,
          previousSelected
        }) ?? false;
      } catch (error) {
        options.onError?.(error);
      }
      if (disposed) return;
      const accepted2 = typeof response === "boolean" ? response : response.accepted;
      if (accepted2) committedSelected.set(item.id, nextSelected);
      else if (revisions.get(item.id) === revision) {
        selected.set(item.id, committedSelected.get(item.id) ?? false);
      }
      options.tui.requestRender();
      if (accepted2 && typeof response !== "boolean") {
        closing = true;
        void pending.then(() => {
          if (!disposed) options.onTransition?.(response.transition);
        });
      }
    });
    pending = operation.catch(() => void 0);
  };
  const component = {
    render(width) {
      const safeWidth = Math.max(1, width);
      const requestedViewport = options.screen.viewportSize ?? 13;
      const viewportSize = Math.min(requestedViewport, rows.length);
      const viewportStart = Math.max(
        0,
        Math.min(selectedIndex - Math.floor(viewportSize / 2), rows.length - viewportSize)
      );
      const visibleRows = rows.slice(viewportStart, viewportStart + viewportSize);
      const rowContent = visibleRows.map((row2, offset) => {
        const index = viewportStart + offset;
        const isSelected = index === selectedIndex;
        const prefix = isSelected ? "\u203A " : "  ";
        const label = row2.kind === "action" ? `${prefix}${actionMenuItemPresentation(row2.item).label}` : `${prefix}${row2.item.disabled ? "[-]" : selected.get(row2.item.id) ? "[x]" : "[ ]"} ${safeMenuText(row2.item.label)}${row2.item.disabled ? " (unavailable)" : ""}`;
        const boundedLabel = row2.kind === "action" ? truncateToWidth8(label, safeWidth, safeWidth > 1 ? "\u2026" : "") : label;
        if (isSelected) return options.theme.fg("accent", boundedLabel);
        return row2.item.disabled ? options.theme.fg("dim", boundedLabel) : boundedLabel;
      });
      if (viewportSize < rows.length) {
        rowContent.push(options.theme.fg("dim", `  (${selectedIndex + 1}/${rows.length})`));
      }
      const row = selectedRow();
      const descriptions = row ? row.kind === "action" ? [actionMenuUnavailableDescription(row.item), actionMenuItemPresentation(row.item).description].filter(
        (value) => Boolean(value)
      ) : [
        row.item.description,
        row.item.disabled ? row.item.disabledReason ? `Unavailable: ${row.item.disabledReason}` : "Unavailable" : void 0
      ].filter((value) => Boolean(value)) : [];
      const descriptionRows = descriptions.flatMap(
        (description) => wrapTextWithAnsi5(options.theme.fg("dim", `  ${safeMenuText(description)}`), safeWidth)
      );
      if (descriptionRows.length > 0) rowContent.push("", ...descriptionRows);
      const hasMatchingItems = rows.some((candidate) => candidate.kind === "toggle");
      const searchEmptyStateRows = options.screen.enableSearch && (options.screen.items.length === 0 || !hasMatchingItems) ? 1 : 0;
      const content = options.screen.enableSearch ? [
        ...searchInput.render(safeWidth),
        "",
        ...options.screen.items.length === 0 ? [options.theme.fg("dim", "  No items available")] : !hasMatchingItems ? [options.theme.fg("dim", "  No matching items")] : [],
        ...rowContent,
        ...hasMatchingItems ? [options.theme.fg("dim", "Type to search")] : []
      ] : rowContent;
      const frame = renderFrameLayout(
        options.screen.title,
        options.screen.lines ?? [],
        content,
        options.screen.hint ?? "back",
        width,
        options,
        {
          compactOverflowText: rows.length > 1 ? `  (${selectedIndex + 1}/${rows.length})` : void 0,
          confirmAction: row?.kind === "action" ? "select" : "toggle",
          pinnedContentRows: options.screen.enableSearch ? hasMatchingItems ? 1 : 2 : 0,
          priorityTailRows: descriptionRows.length + (options.screen.enableSearch && hasMatchingItems ? 1 : 0)
        }
      );
      const rowContentStart = options.screen.enableSearch ? 2 + searchEmptyStateRows : 0;
      mouseLayout = {
        width: safeWidth,
        inputFrameRow: options.screen.enableSearch ? frame.contentRows.find(({ contentIndex }) => contentIndex === 0)?.frameIndex : void 0,
        itemByFrameRow: new Map(
          visibleRows.flatMap((_, offset) => {
            const frameRow = frame.contentRows.find(
              ({ contentIndex }) => contentIndex === rowContentStart + offset
            )?.frameIndex;
            return frameRow === void 0 ? [] : [[frameRow, viewportStart + offset]];
          })
        )
      };
      return frame.lines;
    },
    invalidate() {
      mouseLayout = void 0;
      if (options.screen.enableSearch) searchInput.invalidate();
    },
    handleInput(data) {
      if (disposed || closing) return;
      mousePressedIndex = void 0;
      if (matchesKey6(data, Key5.ctrl("c"))) closeAfterPending("close");
      else if (options.keybindings.matches(data, "tui.select.cancel")) {
        closeAfterPending(options.screen.hint ?? "back");
      } else if (options.keybindings.matches(data, "tui.select.up")) move(-1);
      else if (options.keybindings.matches(data, "tui.select.down")) move(1);
      else if (options.keybindings.matches(data, "tui.select.pageUp")) {
        selectIndex(selectedIndex - (options.screen.viewportSize ?? 13));
      } else if (options.keybindings.matches(data, "tui.select.pageDown")) {
        selectIndex(selectedIndex + (options.screen.viewportSize ?? 13));
      } else if (options.keybindings.matches(data, "tui.select.confirm") || data === " ") {
        activate();
      } else if (options.screen.enableSearch) {
        handleSearchInput(searchInput, data);
        applyFilter();
      }
      options.tui.requestRender();
    },
    handleMouse(event) {
      if (disposed || closing || !mouseLayout || event.width !== mouseLayout.width) return void 0;
      if (options.screen.enableSearch && event.y === mouseLayout.inputFrameRow) {
        return searchInput.handleMouse({ ...event, y: 0, width: mouseLayout.width, height: 1 });
      }
      return routeRowsMouse(event);
    },
    waitForPending: () => pending,
    dispose() {
      if (disposed) return;
      disposed = true;
      mousePressedIndex = void 0;
      mouseLayout = void 0;
      options.onDispose?.();
    }
  };
  if (options.screen.enableSearch) {
    Object.defineProperty(component, "focused", {
      get: () => searchInput.focused,
      set: (value) => {
        searchInput.focused = value;
      }
    });
  }
  function routeRowsMouse(event) {
    if (!mouseLayout || rows.length === 0) return void 0;
    const mappedIndex = mouseLayout.itemByFrameRow.get(event.y);
    if (mappedIndex === void 0) return void 0;
    const itemIndex = event.type === "click" ? mousePressedIndex ?? mappedIndex : mappedIndex;
    if (itemIndex < 0 || itemIndex >= rows.length) return void 0;
    if (event.type === "wheel" && event.wheelDelta) {
      const next = Math.max(0, Math.min(rows.length - 1, selectedIndex + (event.wheelDelta < 0 ? -1 : 1)));
      const changed = next !== selectedIndex;
      if (changed) selectIndex(next);
      return { handled: true, render: changed };
    }
    if (event.type === "move") return { handled: true };
    if (event.button !== "left") return void 0;
    if (event.type === "press") {
      mousePressedIndex = itemIndex;
      const changed = itemIndex !== selectedIndex;
      if (changed) selectIndex(itemIndex);
      return { handled: true, focus: true, render: changed };
    }
    if (event.type === "click") {
      mousePressedIndex = void 0;
      if (itemIndex !== selectedIndex) selectIndex(itemIndex);
      activate();
      return { handled: true };
    }
    return void 0;
  }
  return component;
}
var init_multi_select = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/multi-select.ts"() {
    init_rendering();
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/settings-rows.ts
import { truncateToWidth as truncateToWidth9, visibleWidth as visibleWidth8, wrapTextWithAnsi as wrapTextWithAnsi6 } from "@earendil-works/pi-tui";
function renderSettingsRows(filteredItems, allItems, selectedIndex, displayed, width, options) {
  if (allItems.length === 0 || filteredItems.length === 0) {
    return {
      lines: [
        options.theme.fg(
          "dim",
          allItems.length === 0 ? "  No settings available" : "  No matching settings; edit search"
        )
      ],
      priorityTailRows: 1,
      viewportStart: 0,
      visibleCount: 0
    };
  }
  const maxVisible = Math.min(filteredItems.length, 10);
  const startIndex = Math.max(
    0,
    Math.min(selectedIndex - Math.floor(maxVisible / 2), filteredItems.length - maxVisible)
  );
  const endIndex = Math.min(startIndex + maxVisible, filteredItems.length);
  const valueFor = (item) => {
    const value = safeMenuText(displayed.get(item.id) ?? item.currentValue);
    return item.disabled ? `(unavailable) ${value}` : value;
  };
  const widestLabel = Math.max(...allItems.map(({ label }) => visibleWidth8(label)));
  const widestValue = Math.max(...allItems.map(({ item }) => visibleWidth8(valueFor(item))));
  const available = Math.max(0, width - 4);
  const reservedValue = Math.min(widestValue, Math.ceil(available / 2));
  const labelWidth = width < 6 ? Math.max(0, width - 2) : Math.min(widestLabel, available - reservedValue);
  const valueWidth = width < 6 ? 0 : available - labelWidth;
  const gap = width < 6 ? "" : "  ";
  const ellipsize = (text, cells) => truncateToWidth9(text, cells, cells > 1 ? "\u2026" : "");
  const lines = [];
  for (let index = startIndex; index < endIndex; index += 1) {
    const candidate = filteredItems[index];
    if (!candidate) continue;
    const { item, label } = candidate;
    const selected2 = index === selectedIndex;
    const prefix = selected2 ? options.theme.fg("accent", "\u2192 ") : "  ";
    const boundedLabel = ellipsize(label, labelWidth);
    const labelPadded = boundedLabel + " ".repeat(Math.max(0, labelWidth - visibleWidth8(boundedLabel)));
    let labelText = labelPadded;
    let valueText = ellipsize(valueFor(item), valueWidth);
    if (selected2) {
      labelText = options.theme.fg("accent", labelText);
      valueText = options.theme.fg("accent", valueText);
    } else if (item.disabled) {
      labelText = options.theme.fg("dim", labelText);
      valueText = options.theme.fg("dim", valueText);
    } else {
      valueText = options.theme.fg("muted", valueText);
    }
    lines.push(truncateToWidth9(`${prefix}${labelText}${gap}${valueText}`, width, ""));
  }
  if (startIndex > 0 || endIndex < filteredItems.length) {
    lines.push(options.theme.fg("dim", `  (${selectedIndex + 1}/${filteredItems.length})`));
  }
  let priorityTailRows = 0;
  const selected = filteredItems[selectedIndex];
  if (selected) {
    const value = valueFor(selected.item);
    const details = [
      ...visibleWidth8(selected.label) > labelWidth ? [selected.label] : [],
      ...visibleWidth8(value) > valueWidth ? [`Value: ${value}`] : [],
      ...selected.item.description ? [safeMenuText(selected.item.description)] : []
    ];
    if (details.length > 0) lines.push("");
    for (const detail of details) {
      for (const line of wrapTextWithAnsi6(detail, Math.max(1, width - 4))) {
        lines.push(options.theme.fg("muted", `  ${line}`));
        priorityTailRows += 1;
      }
    }
  }
  return { lines, priorityTailRows, viewportStart: startIndex, visibleCount: endIndex - startIndex };
}
var init_settings_rows = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/settings-rows.ts"() {
    init_rendering();
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/index.ts
import { stripVTControlCharacters as stripVTControlCharacters5 } from "node:util";
import {
  fuzzyFilter as fuzzyFilter3,
  Input as Input5,
  Key as Key6,
  matchesKey as matchesKey7,
  truncateToWidth as truncateToWidth10,
  visibleWidth as visibleWidth9,
  wrapTextWithAnsi as wrapTextWithAnsi7
} from "@earendil-works/pi-tui";
function createMenuScreenComponent(options) {
  options = { ...options, keybindings: componentKeybindings(options.tui, options.keybindings) };
  let component;
  switch (options.screen.kind) {
    case "actions":
      component = createActionsComponent(options);
      break;
    case "detail":
      component = createDetailComponent(options);
      break;
    case "browse":
      component = createBrowseComponent(options);
      break;
    case "choice":
      component = createChoiceComponent(options);
      break;
    case "settings":
      component = createSettingsComponent(options);
      break;
    case "input":
      component = createInputComponent(options);
      break;
    case "review":
      component = createReviewComponent(options);
      break;
    case "multiSelect":
      component = createMultiSelectComponent(options);
      break;
  }
  const render2 = component.render.bind(component);
  component.render = (width) => Number.isFinite(width) && width > 0 ? render2(Math.floor(width)) : [];
  Object.defineProperty(component, "__piTuiKitScreen", { value: true });
  return component;
}
function createActionsComponent(options) {
  const items = options.screen.items.map((item) => ({
    value: item.id,
    ...actionMenuItemPresentation(item)
  }));
  const list = createMenuSelectList(items, 10, options.theme);
  setInitialSelection(list, items, options.selectedItemId);
  return commonListComponent(
    options,
    list,
    items,
    options.screen.lines ?? [],
    options.screen.hint ?? "back",
    (itemId) => {
      const source = options.screen.items.find((candidate) => candidate.id === itemId);
      if (!source?.disabled) options.onEvent({ kind: "activate", itemId });
    },
    (itemId) => {
      const source = options.screen.items.find((candidate) => candidate.id === itemId);
      if (!source) return [];
      const unavailable = actionMenuUnavailableDescription(source);
      return unavailable ? [unavailable] : [];
    }
  );
}
function createDetailComponent(options) {
  let disposed = false;
  return {
    render(width) {
      return renderFrame(
        options.screen.title,
        options.screen.lines,
        [],
        options.screen.hint ?? "back",
        width,
        options,
        { confirmAction: "", navigation: false }
      );
    },
    invalidate() {
    },
    handleInput(data) {
      if (disposed) return;
      if (matchesKey7(data, Key6.ctrl("c"))) options.onEvent({ kind: "close" });
      else if (options.keybindings.matches(data, "tui.select.cancel")) {
        options.onEvent({ kind: options.screen.hint ?? "back" });
      }
    },
    async waitForPending() {
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      options.onDispose?.();
    }
  };
}
function createChoiceComponent(options) {
  const searchInput = new Input5();
  const restoredSearchQuery = options.searchQuery ?? "";
  if (restoredSearchQuery) restoreSearchInput(searchInput, restoredSearchQuery);
  const allItems = options.screen.items.map((item) => {
    const current = item.id === options.screen.currentItemId ? " \u2713 current" : "";
    const unavailable = item.disabled ? `unavailable${item.disabledReason ? `: ${safeMenuText(item.disabledReason)}` : ""}` : void 0;
    const label = safeMenuText(item.label);
    const description = item.description ? safeMenuText(item.description) : "";
    return {
      item,
      selectItem: {
        value: item.id,
        label: `${item.disabled ? "[-] " : ""}${label}${current}`,
        description: [unavailable, description].filter((value) => Boolean(value)).join(" \xB7 ") || void 0
      },
      searchText: [
        safeChoiceText(item.label),
        safeChoiceText(item.description ?? ""),
        safeChoiceText(item.searchText ?? "")
      ].filter(Boolean).join(" ")
    };
  });
  let filteredItems = options.screen.enableSearch ? fuzzyFilter3(allItems, searchInput.getValue(), (candidate) => candidate.searchText) : [...allItems];
  let selectedIndex = Math.max(
    0,
    filteredItems.findIndex(({ item }) => item.id === options.selectedItemId)
  );
  let restoreItemId;
  let disposed = false;
  let searchPasteActive = false;
  let searchPasteEndPrefix = "";
  let mousePressedIndex;
  let mouseLayout;
  let list = createList();
  function pageSize() {
    return Math.min(filteredItems.length, options.screen.viewportSize ?? 10);
  }
  function createList() {
    const items = filteredItems.map(({ selectItem }) => selectItem);
    const next = createMenuSelectList(
      items,
      options.screen.viewportSize ?? 10,
      options.theme,
      options.screen.currentItemId
    );
    setInitialSelection(next, items, filteredItems[selectedIndex]?.item.id);
    return next;
  }
  const selected = () => filteredItems[selectedIndex]?.item;
  const setSelectedIndex = (index, wrap, rememberUserSelection) => {
    if (filteredItems.length === 0) {
      selectedIndex = 0;
      return;
    }
    selectedIndex = wrap ? (index + filteredItems.length) % filteredItems.length : Math.max(0, Math.min(index, filteredItems.length - 1));
    if (rememberUserSelection) restoreItemId = void 0;
    list.setSelectedIndex(selectedIndex);
    const item = selected();
    if (item) options.onSelectionChange?.(item.id);
  };
  const move = (delta) => setSelectedIndex(selectedIndex + delta, true, true);
  const applyFilter = () => {
    if (!options.screen.enableSearch) return;
    mousePressedIndex = void 0;
    const previouslySelectedId = selected()?.id;
    filteredItems = fuzzyFilter3(allItems, searchInput.getValue(), (candidate) => candidate.searchText);
    if (filteredItems.length === 0) {
      if (previouslySelectedId) restoreItemId ??= previouslySelectedId;
      selectedIndex = 0;
      list = createList();
      return;
    }
    const previousIndex = filteredItems.findIndex(({ item: item2 }) => item2.id === previouslySelectedId);
    if (previousIndex < 0 && previouslySelectedId) restoreItemId ??= previouslySelectedId;
    const restoreIndex = filteredItems.findIndex(({ item: item2 }) => item2.id === restoreItemId);
    selectedIndex = restoreIndex >= 0 ? restoreIndex : Math.max(previousIndex, 0);
    if (restoreIndex >= 0) restoreItemId = void 0;
    list = createList();
    const item = selected();
    if (item) options.onSelectionChange?.(item.id);
  };
  const activate = () => {
    const item = selected();
    if (!item || item.disabled) return false;
    options.onEvent({ kind: "activate", itemId: item.id });
    return true;
  };
  const applySearchInput = (data) => {
    handleSearchInput(searchInput, data);
    options.onSearchQueryChange?.(searchInput.getValue());
    applyFilter();
  };
  const dispatchNonPasteInput = (data) => {
    if (matchesKey7(data, Key6.ctrl("c"))) {
      options.onEvent({ kind: "close" });
      return true;
    }
    if (options.keybindings.matches(data, "tui.select.cancel")) {
      options.onEvent({ kind: options.screen.hint ?? "back" });
      return true;
    }
    if (options.keybindings.matches(data, "tui.select.up")) move(-1);
    else if (options.keybindings.matches(data, "tui.select.down")) move(1);
    else if (options.keybindings.matches(data, "tui.select.pageUp")) {
      setSelectedIndex(selectedIndex - Math.max(1, pageSize()), false, true);
    } else if (options.keybindings.matches(data, "tui.select.pageDown")) {
      setSelectedIndex(selectedIndex + Math.max(1, pageSize()), false, true);
    } else if (matchesKey7(data, Key6.home)) setSelectedIndex(0, false, true);
    else if (matchesKey7(data, Key6.end)) {
      setSelectedIndex(filteredItems.length - 1, false, true);
    } else if (options.keybindings.matches(data, "tui.select.confirm") || !options.screen.enableSearch && data === " ") {
      return activate();
    } else if (options.screen.enableSearch) applySearchInput(data);
    return false;
  };
  const dispatchInput = (data) => {
    let remaining = data;
    while (remaining) {
      if (!options.screen.enableSearch) {
        dispatchNonPasteInput(remaining);
        return;
      }
      if (searchPasteActive) {
        const prefix = searchPasteEndPrefix;
        const combined = prefix + remaining;
        const end = combined.indexOf(BRACKETED_PASTE_END);
        const consumed = end < 0 ? remaining.length : Math.max(0, end + BRACKETED_PASTE_END.length - prefix.length);
        const pasteChunk = remaining.slice(0, consumed);
        if (pasteChunk) applySearchInput(pasteChunk);
        if (end < 0) {
          const prefixLength = trailingMarkerPrefixLength2(combined, BRACKETED_PASTE_END);
          searchPasteEndPrefix = prefixLength > 0 ? combined.slice(-prefixLength) : "";
          return;
        }
        searchPasteActive = false;
        searchPasteEndPrefix = "";
        remaining = remaining.slice(consumed);
        continue;
      }
      const start = remaining.indexOf(BRACKETED_PASTE_START);
      if (start < 0) {
        dispatchNonPasteInput(remaining);
        return;
      }
      if (start > 0 && dispatchNonPasteInput(remaining.slice(0, start))) return;
      searchPasteActive = true;
      searchPasteEndPrefix = "";
      remaining = remaining.slice(start);
    }
  };
  const component = {
    render(width) {
      const safeWidth = Math.max(1, width);
      const selectedItem = selected();
      const listRows2 = list.render(safeWidth);
      const description = selectedItem?.description ? safeMenuText(selectedItem.description) : "";
      const selectedListRow = listRows2[selectedIndex - listWindowStart2(selectedIndex, filteredItems.length, pageSize())];
      const details = [
        ...selectedLabelFallback(filteredItems[selectedIndex]?.selectItem.label, selectedListRow),
        ...selectedItem?.disabled && selectedItem.disabledReason ? [`Unavailable: ${safeMenuText(selectedItem.disabledReason)}`] : [],
        ...description && !listRows2.some((line) => stripVTControlCharacters5(line).includes(description)) ? [description] : [],
        ...(selectedItem?.details ?? []).map(safeMenuText)
      ];
      const detailRows = details.flatMap((line) => wrapTextWithAnsi7(options.theme.fg("muted", line), safeWidth));
      const choices = allItems.length === 0 ? [options.theme.fg("dim", "  No choices available")] : filteredItems.length === 0 ? [options.theme.fg("dim", "  No matching choices; edit search")] : [...listRows2, ...detailRows.length > 0 ? ["", ...detailRows] : []];
      const totalChoices = `${allItems.length} ${allItems.length === 1 ? "choice" : "choices"}`;
      const resultCount = filteredItems.length === allItems.length ? totalChoices : `${filteredItems.length} of ${totalChoices}`;
      const search = options.screen.enableSearch ? [...renderChoiceSearchInput(searchInput, safeWidth), options.theme.fg("dim", resultCount), ...choices] : choices;
      const frame = renderFrameLayout(
        options.screen.title,
        options.screen.lines ?? [],
        search,
        options.screen.hint ?? "back",
        safeWidth,
        options,
        {
          compactOverflowText: filteredItems.length > 1 ? `  (${selectedIndex + 1}/${filteredItems.length})` : void 0,
          confirmAction: "select",
          pinnedContentRows: options.screen.enableSearch ? 1 : 0,
          priorityTailRows: filteredItems.length === 0 ? 1 : detailRows.length
        }
      );
      const listContentStart = options.screen.enableSearch ? 2 : 0;
      const visibleCount = Math.min(filteredItems.length, options.screen.viewportSize ?? 10);
      const viewportStart = listWindowStart2(selectedIndex, filteredItems.length, visibleCount);
      mouseLayout = {
        width: safeWidth,
        inputFrameRow: options.screen.enableSearch ? frameRowForContent(frame, 0) : void 0,
        itemByFrameRow: itemRowsForFrame(frame, listContentStart, viewportStart, visibleCount)
      };
      return frame.lines;
    },
    invalidate() {
      mouseLayout = void 0;
      list.invalidate();
      if (options.screen.enableSearch) searchInput.invalidate();
    },
    handleInput(data) {
      if (disposed) return;
      mousePressedIndex = void 0;
      dispatchInput(data);
      options.tui.requestRender();
    },
    handleMouse(event) {
      if (disposed) return void 0;
      const inputResult = routeInputMouse(searchInput, event, mouseLayout, options.screen.enableSearch ? 8 : 0);
      if (inputResult) return inputResult;
      return routeListMouse(event, mouseLayout, {
        selectedIndex,
        itemCount: filteredItems.length,
        onSelect: (index) => setSelectedIndex(index, false, true),
        onActivate: activate,
        getPressedIndex: () => mousePressedIndex,
        setPressedIndex: (index) => {
          mousePressedIndex = index;
        }
      });
    },
    async waitForPending() {
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      searchPasteActive = false;
      searchPasteEndPrefix = "";
      mousePressedIndex = void 0;
      mouseLayout = void 0;
      options.onDispose?.();
    }
  };
  if (options.screen.enableSearch) {
    Object.defineProperty(component, "focused", {
      get: () => searchInput.focused,
      set: (value) => {
        searchInput.focused = value;
      }
    });
  }
  return component;
}
function trailingMarkerPrefixLength2(value, marker) {
  for (let length = Math.min(value.length, marker.length - 1); length > 0; length -= 1) {
    if (marker.startsWith(value.slice(-length))) return length;
  }
  return 0;
}
function safeChoiceText(value) {
  return safeMenuText(stripVTControlCharacters5(String(value)));
}
function renderChoiceSearchInput(input, width) {
  const prefix = "Search: ";
  const inputWidth = Math.max(1, width - visibleWidth9(prefix));
  return input.render(inputWidth).map((line) => truncateToWidth10(`${prefix}${line}`, width, ""));
}
function createSettingsComponent(options) {
  const searchInput = new Input5();
  const searchableItems = options.screen.items.map((item) => ({
    item,
    label: safeMenuText(item.label)
  }));
  if (options.searchQuery) restoreSearchInput(searchInput, options.searchQuery);
  let filteredItems = fuzzyFilter3(searchableItems, searchInput.getValue(), (candidate) => candidate.label);
  const committed = new Map(options.screen.items.map((item) => [item.id, item.currentValue]));
  const displayed = new Map(committed);
  const revisions = /* @__PURE__ */ new Map();
  let selectedIndex = Math.max(
    0,
    filteredItems.findIndex(({ item }) => item.id === options.selectedItemId)
  );
  let pending = Promise.resolve();
  let disposed = false;
  let closing = false;
  let mousePressedIndex;
  let mouseLayout;
  const selectedItem = () => filteredItems[selectedIndex]?.item;
  const closeAfterPending = (kind) => {
    if (closing || disposed) return;
    closing = true;
    void pending.then(() => {
      if (!disposed) options.onEvent({ kind });
    });
  };
  const select = (index) => {
    if (filteredItems.length === 0) return;
    selectedIndex = (index + filteredItems.length) % filteredItems.length;
    const item = selectedItem();
    if (item) options.onSelectionChange?.(item.id);
  };
  const applyFilter = () => {
    mousePressedIndex = void 0;
    filteredItems = fuzzyFilter3(searchableItems, searchInput.getValue(), (candidate) => candidate.label);
    options.onSearchQueryChange?.(searchInput.getValue());
    selectedIndex = 0;
    const item = selectedItem();
    if (item) options.onSelectionChange?.(item.id);
  };
  const activate = () => {
    const item = selectedItem();
    if (!item || item.disabled || closing || disposed) return;
    const values = item.values ?? [item.currentValue];
    if (values.length === 0) return;
    const currentValue = displayed.get(item.id) ?? item.currentValue;
    const currentIndex = values.indexOf(currentValue);
    const value = values[(currentIndex + 1) % values.length] ?? currentValue;
    displayed.set(item.id, value);
    const revision = (revisions.get(item.id) ?? 0) + 1;
    revisions.set(item.id, revision);
    const operation = pending.then(async () => {
      if (disposed) return;
      const previousValue = committed.get(item.id) ?? item.currentValue;
      let response = false;
      try {
        response = await options.onSettingChange?.({
          itemId: item.id,
          value,
          previousValue
        }) ?? false;
      } catch (error) {
        options.onError?.(error);
      }
      if (disposed) return;
      const accepted2 = typeof response === "boolean" ? response : response.accepted;
      if (accepted2) committed.set(item.id, value);
      else if (revisions.get(item.id) === revision) displayed.set(item.id, previousValue);
      options.tui.requestRender();
      if (accepted2 && typeof response !== "boolean") {
        closing = true;
        void pending.then(() => {
          if (!disposed) options.onTransition?.(response.transition);
        });
      }
    });
    pending = operation.catch(() => void 0);
  };
  const component = {
    get focused() {
      return searchInput.focused;
    },
    set focused(value) {
      searchInput.focused = value;
    },
    render(width) {
      const safeWidth = Math.max(1, width);
      const settingsRows = renderSettingsRows(
        filteredItems,
        searchableItems,
        selectedIndex,
        displayed,
        safeWidth,
        options
      );
      const content = [...searchInput.render(safeWidth), "", ...settingsRows.lines, ""];
      const frame = renderFrameLayout(
        options.screen.title,
        options.screen.lines ?? [],
        content,
        "back",
        safeWidth,
        options,
        {
          compactOverflowText: filteredItems.length > 1 ? `  (${selectedIndex + 1}/${filteredItems.length})` : void 0,
          confirmAction: "change",
          hint: settingsHint(options.keybindings, componentKeyAvailable(options.tui, "space")),
          pinnedContentRows: 1,
          priorityTailRows: settingsRows.priorityTailRows
        }
      );
      mouseLayout = {
        width: safeWidth,
        inputFrameRow: frameRowForContent(frame, 0),
        itemByFrameRow: itemRowsForFrame(frame, 2, settingsRows.viewportStart, settingsRows.visibleCount)
      };
      return frame.lines;
    },
    invalidate() {
      mouseLayout = void 0;
      searchInput.invalidate();
    },
    handleInput(data) {
      if (disposed || closing) return;
      mousePressedIndex = void 0;
      if (matchesKey7(data, Key6.ctrl("c"))) closeAfterPending("close");
      else if (options.keybindings.matches(data, "tui.select.cancel")) {
        closeAfterPending("back");
      } else if (options.keybindings.matches(data, "tui.select.up")) {
        select(selectedIndex - 1);
      } else if (options.keybindings.matches(data, "tui.select.down")) {
        select(selectedIndex + 1);
      } else if (options.keybindings.matches(data, "tui.select.pageUp")) select(0);
      else if (options.keybindings.matches(data, "tui.select.pageDown")) {
        select(filteredItems.length - 1);
      } else if (options.keybindings.matches(data, "tui.select.confirm") || data === " ") {
        activate();
      } else {
        handleSearchInput(searchInput, data);
        applyFilter();
      }
      options.tui.requestRender();
    },
    handleMouse(event) {
      if (disposed || closing) return void 0;
      const inputResult = routeInputMouse(searchInput, event, mouseLayout, 0);
      if (inputResult) return inputResult;
      return routeListMouse(event, mouseLayout, {
        selectedIndex,
        itemCount: filteredItems.length,
        onSelect: select,
        onActivate: activate,
        getPressedIndex: () => mousePressedIndex,
        setPressedIndex: (index) => {
          mousePressedIndex = index;
        }
      });
    },
    waitForPending: () => pending,
    dispose() {
      if (disposed) return;
      disposed = true;
      mousePressedIndex = void 0;
      mouseLayout = void 0;
      options.onDispose?.();
    }
  };
  return component;
}
function settingsHint(keybindings, spaceAvailable) {
  const confirmKeys = uniqueHintKeys([
    ...keybindings.getKeys("tui.select.confirm"),
    ...spaceAvailable ? ["space"] : []
  ]);
  const cancelKeys = uniqueHintKeys(keybindings.getKeys("tui.select.cancel").filter((key) => key !== "ctrl+c"));
  return [
    "Type to search",
    ...confirmKeys ? [`${confirmKeys} to change`] : [],
    ...cancelKeys ? [`${cancelKeys} to go back`] : [],
    "Ctrl+C to close"
  ].join(" \xB7 ");
}
function uniqueHintKeys(keys) {
  return [...new Set(keys.map(displayHintKey).filter(Boolean))].join("/");
}
function displayHintKey(key) {
  if (key === "enter") return "Enter";
  if (key === "space") return "Space";
  if (key === "escape") return "Esc";
  if (key === "ctrl+c") return "Ctrl+C";
  if (key === "up") return "\u2191";
  if (key === "down") return "\u2193";
  return safeMenuText(key);
}
function frameRowForContent(frame, contentIndex) {
  return frame.contentRows.find((row) => row.contentIndex === contentIndex)?.frameIndex;
}
function itemRowsForFrame(frame, contentStart, viewportStart, visibleCount) {
  return new Map(
    Array.from({ length: visibleCount }, (_, offset) => {
      const frameRow = frameRowForContent(frame, contentStart + offset);
      return frameRow === void 0 ? void 0 : [frameRow, viewportStart + offset];
    }).filter((entry) => entry !== void 0)
  );
}
function listWindowStart2(selectedIndex, itemCount, viewportSize) {
  if (itemCount <= viewportSize) return 0;
  return Math.max(0, Math.min(selectedIndex - Math.floor(viewportSize / 2), itemCount - viewportSize));
}
function routeInputMouse(input, event, layout, xOffset) {
  if (!layout || event.width !== layout.width || event.y !== layout.inputFrameRow) return void 0;
  const inputWidth = Math.max(1, layout.width - xOffset);
  if (event.x < xOffset || event.x >= xOffset + inputWidth) return void 0;
  return input.handleMouse({ ...event, x: event.x - xOffset, y: 0, width: inputWidth, height: 1 });
}
function routeListMouse(event, layout, actions) {
  if (!layout || event.width !== layout.width || actions.itemCount === 0) return void 0;
  const mappedIndex = layout.itemByFrameRow.get(event.y);
  if (mappedIndex === void 0) return void 0;
  const itemIndex = event.type === "click" ? actions.getPressedIndex() ?? mappedIndex : mappedIndex;
  if (itemIndex < 0 || itemIndex >= actions.itemCount) return void 0;
  if (event.type === "wheel" && event.wheelDelta) {
    const next = Math.max(0, Math.min(actions.itemCount - 1, actions.selectedIndex + (event.wheelDelta < 0 ? -1 : 1)));
    const changed = next !== actions.selectedIndex;
    if (changed) actions.onSelect(next);
    return { handled: true, render: changed };
  }
  if (event.type === "move") return { handled: true };
  if (event.button !== "left") return void 0;
  if (event.type === "press") {
    actions.setPressedIndex(itemIndex);
    const changed = itemIndex !== actions.selectedIndex;
    if (changed) actions.onSelect(itemIndex);
    return { handled: true, focus: true, render: changed };
  }
  if (event.type === "click") {
    actions.setPressedIndex(void 0);
    if (itemIndex !== actions.selectedIndex) actions.onSelect(itemIndex);
    actions.onActivate();
    return { handled: true };
  }
  return void 0;
}
function commonListComponent(options, list, items, lines, destination, onActivate, selectedDetails) {
  const initialIndex = Math.max(
    0,
    items.findIndex((item) => item.value === options.selectedItemId)
  );
  let selectedIndex = initialIndex;
  let disposed = false;
  let mousePressedIndex;
  let mouseLayout;
  const select = (index, wrap) => {
    if (items.length === 0) return;
    selectedIndex = wrap ? (index + items.length) % items.length : Math.max(0, Math.min(index, items.length - 1));
    list.setSelectedIndex(selectedIndex);
    const itemId = items[selectedIndex]?.value;
    if (itemId) options.onSelectionChange?.(itemId);
  };
  return {
    render(width) {
      const safeWidth = Math.max(1, width);
      const selectedId = items[selectedIndex]?.value;
      const listRows2 = list.render(safeWidth);
      const selectedItem = items[selectedIndex];
      const description = selectedItem?.description;
      const selectedListRow = listRows2[selectedIndex - listWindowStart2(selectedIndex, items.length, Math.min(items.length, 10))];
      const details = [
        ...selectedLabelFallback(selectedItem?.label, selectedListRow),
        ...selectedId ? selectedDetails?.(selectedId) ?? [] : [],
        ...description && !listRows2.some((line) => stripVTControlCharacters5(line).includes(description)) ? [description] : []
      ];
      const detailRows = details.flatMap(
        (detail) => wrapTextWithAnsi7(options.theme.fg("muted", safeMenuText(detail)), safeWidth)
      );
      const content = [...listRows2, ...detailRows.length > 0 ? ["", ...detailRows] : []];
      const frame = renderFrameLayout(options.screen.title, lines, content, destination, width, options, {
        compactOverflowText: items.length > 1 ? `  (${selectedIndex + 1}/${items.length})` : void 0,
        priorityTailRows: detailRows.length
      });
      const visibleCount = Math.min(items.length, 10);
      mouseLayout = {
        width: safeWidth,
        itemByFrameRow: itemRowsForFrame(
          frame,
          0,
          listWindowStart2(selectedIndex, items.length, visibleCount),
          visibleCount
        )
      };
      return frame.lines;
    },
    invalidate() {
      mouseLayout = void 0;
      list.invalidate();
    },
    handleInput(data) {
      if (disposed) return;
      mousePressedIndex = void 0;
      if (matchesKey7(data, Key6.ctrl("c"))) {
        options.onEvent({ kind: "close" });
        return;
      }
      if (options.keybindings.matches(data, "tui.select.cancel")) {
        options.onEvent({ kind: destination });
        return;
      }
      if (options.keybindings.matches(data, "tui.select.up")) select(selectedIndex - 1, true);
      else if (options.keybindings.matches(data, "tui.select.down")) {
        select(selectedIndex + 1, true);
      } else if (options.keybindings.matches(data, "tui.select.pageUp")) {
        select(selectedIndex - Math.max(1, Math.min(items.length, 10)), false);
      } else if (options.keybindings.matches(data, "tui.select.pageDown")) {
        select(selectedIndex + Math.max(1, Math.min(items.length, 10)), false);
      } else if (matchesKey7(data, Key6.home)) select(0, false);
      else if (matchesKey7(data, Key6.end)) select(items.length - 1, false);
      else if (options.keybindings.matches(data, "tui.select.confirm")) {
        const itemId = items[selectedIndex]?.value;
        if (itemId) onActivate(itemId);
      }
      options.tui.requestRender();
    },
    handleMouse(event) {
      if (disposed) return void 0;
      return routeListMouse(event, mouseLayout, {
        selectedIndex,
        itemCount: items.length,
        onSelect: (index) => select(index, false),
        onActivate: () => {
          const itemId = items[selectedIndex]?.value;
          if (itemId) onActivate(itemId);
        },
        getPressedIndex: () => mousePressedIndex,
        setPressedIndex: (index) => {
          mousePressedIndex = index;
        }
      });
    },
    async waitForPending() {
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      mousePressedIndex = void 0;
      mouseLayout = void 0;
      options.onDispose?.();
    }
  };
}
function setInitialSelection(list, items, selectedId) {
  if (!selectedId) return;
  const index = items.findIndex((item) => item.value === selectedId);
  if (index >= 0) list.setSelectedIndex(index);
}
var BRACKETED_PASTE_START, BRACKETED_PASTE_END;
var init_components = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/index.ts"() {
    init_browse();
    init_host_input();
    init_input();
    init_multi_select();
    init_rendering();
    init_review();
    init_settings_rows();
    init_browse();
    init_mermaid();
    init_rendering();
    init_review();
    BRACKETED_PASTE_START = "\x1B[200~";
    BRACKETED_PASTE_END = "\x1B[201~";
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/components/task-loader.ts
import { Container, Key as Key7, Loader, matchesKey as matchesKey8, Spacer, Text, truncateToWidth as truncateToWidth11 } from "@earendil-works/pi-tui";
function cancelKeyText(keybindings) {
  const getKeys = keybindings.getKeys;
  const configuredKeys = typeof getKeys === "function" ? getKeys.call(keybindings, "tui.select.cancel") : ["escape"];
  const keys = [.../* @__PURE__ */ new Set([...configuredKeys, "ctrl+c"])];
  return keys.map(displayKey).join("/");
}
function displayKey(key) {
  return key.split("+").map((part) => process.platform === "darwin" && part.toLowerCase() === "alt" ? "option" : part).join("+");
}
var TaskLoader, CallbackText;
var init_task_loader = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/components/task-loader.ts"() {
    init_horizontal_rule();
    init_host_input();
    TaskLoader = class extends Container {
      constructor(tui, theme, keybindings, message, options = {}) {
        super();
        this.keybindings = keybindings;
        this.cancellable = options.cancellable ?? true;
        const cancelHint = this.cancellable ? cancelKeyText(componentKeybindings(tui, keybindings)) : void 0;
        const borderColor = (text) => theme.fg("border", text);
        this.addChild(new HorizontalRule({ ruleStyle: borderColor }));
        this.loader = new Loader(
          tui,
          (text) => theme.fg("accent", text),
          (text) => theme.fg("muted", text),
          message
        );
        this.addChild(this.loader);
        if (cancelHint !== void 0) {
          this.addChild(new Spacer(1));
          this.addChild(new CallbackText(() => theme.fg("dim", cancelHint) + theme.fg("muted", " cancel")));
        }
        this.addChild(new Spacer(1));
        this.addChild(new HorizontalRule({ ruleStyle: borderColor }));
      }
      keybindings;
      loader;
      cancellable;
      disposed = false;
      onAbort;
      render(width) {
        if (!Number.isFinite(width)) return [];
        const safeWidth = Math.floor(width);
        if (safeWidth <= 0) return [];
        return super.render(safeWidth).map((line) => truncateToWidth11(line, safeWidth, ""));
      }
      handleInput(data) {
        if (this.disposed || !this.cancellable) return;
        const matches = this.keybindings.matches;
        const cancelled = matchesKey8(data, Key7.ctrl("c")) || (typeof matches === "function" ? matches.call(this.keybindings, data, "tui.select.cancel") : matchesKey8(data, Key7.escape));
        if (cancelled) this.onAbort?.();
      }
      dispose() {
        if (this.disposed) return;
        this.disposed = true;
        this.loader.stop();
      }
    };
    CallbackText = class extends Text {
      constructor(content) {
        super(content(), 1, 0);
        this.content = content;
      }
      content;
      invalidate() {
        this.setText(this.content());
      }
    };
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/interaction-error.ts
function callErrorReporter(ctx, options, error) {
  if (!options.onError) return false;
  try {
    return { completion: options.onError(ctx, error) };
  } catch {
    return false;
  }
}
function notifyInteractionError(ctx, error, prefix, sanitize) {
  const message = error instanceof Error ? error.message : String(error);
  try {
    ctx.ui.notify(`${prefix}${sanitize(message)}`, "error");
  } catch {
  }
}
var init_interaction_error = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/interaction-error.ts"() {
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/task.ts
async function runTask(ctx, options) {
  if (!isCurrent(options) || options.signal?.aborted) return { kind: "stale" };
  if (ctx.mode !== "tui" || !ctx.hasUI) {
    const controller = new AbortController();
    const signal = options.signal ? AbortSignal.any([controller.signal, options.signal]) : controller.signal;
    return executeTask(ctx, options, signal, {
      userCancelled: false,
      externallyDisposed: false
    });
  }
  return runTuiTask(ctx, options);
}
async function runTuiTask(ctx, options) {
  const controller = new AbortController();
  const signal = options.signal ? AbortSignal.any([controller.signal, options.signal]) : controller.signal;
  const ownership = { userCancelled: false, externallyDisposed: false };
  let taskPromise;
  let taskSettled = false;
  let componentDisposed = false;
  let customResult;
  let customError;
  try {
    customResult = await uiFor(ctx).custom((tui, theme, keybindings, done) => {
      const loader = new TaskLoader(tui, theme, keybindings, safeMenuText(options.label), {
        cancellable: options.cancellable ?? true
      });
      let loaderDisposed = false;
      const disposeLoader = () => {
        if (loaderDisposed) return;
        loaderDisposed = true;
        loader.dispose();
      };
      loader.onAbort = () => {
        if (taskSettled || ownership.userCancelled) return;
        ownership.userCancelled = true;
        controller.abort(new DOMException("Task cancelled", "AbortError"));
      };
      taskPromise = executeTask(ctx, options, signal, ownership);
      void taskPromise.then((result) => {
        taskSettled = true;
        disposeLoader();
        if (!componentDisposed) done(result);
      });
      return {
        render: (width) => loader.render(width),
        invalidate: () => loader.invalidate(),
        handleInput: (data) => loader.handleInput(data),
        dispose() {
          if (componentDisposed) return;
          componentDisposed = true;
          if (!taskSettled && !ownership.userCancelled && !options.signal?.aborted) {
            ownership.externallyDisposed = true;
          }
          controller.abort(new DOMException("Task UI disposed", "AbortError"));
          disposeLoader();
        }
      };
    });
  } catch (error) {
    customError = error;
    controller.abort(new DOMException("Task UI failed", "AbortError"));
  }
  if (customError === void 0 && customResult === void 0 && !ownership.userCancelled && !options.signal?.aborted) {
    ownership.externallyDisposed = true;
    controller.abort(new DOMException("Task UI closed", "AbortError"));
  }
  const taskResult = taskPromise ? await taskPromise : void 0;
  if (ownership.externallyDisposed || !isCurrent(options) || options.signal?.aborted) {
    return { kind: "stale" };
  }
  if (customError !== void 0) {
    await reportTaskError(ctx, options, customError);
    if (!isCurrent(options) || options.signal?.aborted) return { kind: "stale" };
    return { kind: "error", error: customError };
  }
  return customResult ?? taskResult ?? { kind: "stale" };
}
async function executeTask(ctx, options, signal, ownership) {
  if (!isCurrent(options) || options.signal?.aborted || ownership.externallyDisposed) {
    return { kind: "stale" };
  }
  if (ownership.userCancelled || signal.aborted) return abortResult(options, ownership);
  try {
    const value = await options.task({ ctx, signal });
    if (!isCurrent(options) || options.signal?.aborted || ownership.externallyDisposed) {
      return { kind: "stale" };
    }
    if (ownership.userCancelled || signal.aborted) return abortResult(options, ownership);
    return { kind: "completed", value };
  } catch (error) {
    if (!isCurrent(options) || options.signal?.aborted || ownership.externallyDisposed) {
      return { kind: "stale" };
    }
    if (ownership.userCancelled || signal.aborted) return abortResult(options, ownership);
    await reportTaskError(ctx, options, error, signal);
    if (!isCurrent(options) || options.signal?.aborted || ownership.externallyDisposed) {
      return { kind: "stale" };
    }
    if (ownership.userCancelled || signal.aborted) return abortResult(options, ownership);
    return { kind: "error", error };
  }
}
function abortResult(options, ownership) {
  return ownership.userCancelled && !options.signal?.aborted ? { kind: "cancelled" } : { kind: "stale" };
}
async function reportTaskError(ctx, options, error, signal = options.signal) {
  const reporting = callErrorReporter(ctx, options, error);
  if (reporting) {
    try {
      await reporting.completion;
      return;
    } catch {
    }
  }
  if (!ctx.hasUI || !isCurrent(options) || options.signal?.aborted || signal?.aborted) return;
  notifyInteractionError(ctx, error, "Task failed: ", safeMenuText);
}
function isCurrent(options) {
  return options.isCurrent?.() ?? true;
}
function uiFor(ctx) {
  return ctx.ui;
}
var init_task = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/task.ts"() {
    init_rendering();
    init_task_loader();
    init_interaction_error();
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/interaction.ts
async function invokeMenuInteraction(options) {
  const { ctx, definition, screen, state, menuSignal, runtime, interaction } = options;
  const signal = options.interactionSignal ? AbortSignal.any([menuSignal, options.interactionSignal]) : menuSignal;
  switch (interaction.kind) {
    case "activate": {
      if (screen.kind === "actions") {
        const item = screen.items.find((candidate) => candidate.id === interaction.itemId);
        if (!item || item.disabled) return rejected();
        return activateActionItem(ctx, definition, item, state, signal, runtime);
      }
      if (screen.kind === "choice") {
        const item = screen.items.find((candidate) => candidate.id === interaction.itemId);
        if (!item || item.disabled) return rejected();
        return withSelection(
          await invokeAction(ctx, definition.actions[screen.action], state, signal, item.id, runtime),
          item.id
        );
      }
      if (screen.kind === "review") {
        if (!screen.confirm || screen.confirm.id !== interaction.itemId) return rejected();
        return invokeAction(ctx, definition.actions[screen.confirm.action], state, signal, screen.confirm.id, runtime);
      }
      if (screen.kind === "multiSelect") {
        const item = screen.actions?.find((candidate) => candidate.id === interaction.itemId);
        if (!item || item.disabled) return rejected();
        return activateActionItem(ctx, definition, item, state, signal, runtime);
      }
      return rejected();
    }
    case "setting": {
      if (screen.kind !== "settings") return rejected();
      const item = screen.items.find((candidate) => candidate.id === interaction.itemId);
      if (!item || item.disabled) return rejected();
      return withSelection(
        await invokeAction(ctx, definition.actions[item.action], state, signal, item.id, runtime, {
          value: interaction.value
        }),
        item.id
      );
    }
    case "multiSelect": {
      if (screen.kind !== "multiSelect") return rejected();
      const item = screen.items.find((candidate) => candidate.id === interaction.itemId);
      if (!item || item.disabled) return rejected();
      return withSelection(
        await invokeAction(ctx, definition.actions[screen.action], state, signal, item.id, runtime, {
          selected: interaction.selected
        }),
        item.id
      );
    }
    case "input":
      if (screen.kind !== "input") return rejected();
      return invokeAction(ctx, definition.actions[screen.action], state, signal, "input", runtime, {
        value: interaction.value
      });
  }
}
async function activateActionItem(ctx, definition, item, state, signal, runtime) {
  if ("to" in item && item.to !== void 0) {
    return accepted({ kind: "to", screen: item.to }, item.id);
  }
  if ("close" in item) return accepted({ kind: "close" }, item.id);
  if (!("action" in item) || item.action === void 0) return rejected();
  const handler = definition.actions[item.action];
  const invocation = "busyLabel" in item && item.busyLabel && ctx.mode === "tui" && ctx.hasUI ? await invokeBusyAction(ctx, handler, state, item.id, item.busyLabel, signal, runtime) : await invokeAction(ctx, handler, state, signal, item.id, runtime);
  return withSelection(invocation, item.id);
}
async function invokeBusyAction(ctx, handler, state, itemId, label, signal, runtime) {
  const result = await runTask(ctx, {
    label,
    signal,
    isCurrent: runtime.isCurrent,
    onError: () => void 0,
    task: ({ signal: taskSignal }) => invokeAction(ctx, handler, state, taskSignal, itemId, runtime, {}, false)
  });
  switch (result.kind) {
    case "completed":
      return result.value;
    case "cancelled":
      return rejected();
    case "stale":
      return { ...rejected(), stale: true };
    case "error":
      throw result.error;
  }
}
async function invokeAction(ctx, handler, state, signal, itemId, runtime, input = {}, abortIsStale = true) {
  if (!isMenuCurrent(runtime)) return { ...rejected(), stale: true };
  if (signal.aborted) {
    return abortIsStale ? { ...rejected(), stale: true } : rejected();
  }
  let result;
  try {
    result = await handler({ ctx, state, signal, itemId, ...input });
  } catch (error) {
    if (!isMenuCurrent(runtime)) return { ...rejected(), stale: true };
    if (signal.aborted) {
      return abortIsStale ? { ...rejected(), stale: true } : rejected();
    }
    await reportMenuError(ctx, runtime, error);
    if (!isMenuCurrent(runtime)) return { ...rejected(), stale: true };
    if (signal.aborted) {
      return abortIsStale ? { ...rejected(), stale: true } : rejected();
    }
    return rejected();
  }
  if (!isMenuCurrent(runtime)) return { ...rejected(), stale: true };
  if (signal.aborted) {
    return abortIsStale ? { ...rejected(), stale: true } : rejected();
  }
  if (result?.kind === "rejected") {
    if (result.error !== void 0) await reportMenuError(ctx, runtime, result.error);
    if (!isMenuCurrent(runtime)) return { ...rejected(), stale: true };
    if (signal.aborted) {
      return abortIsStale ? { ...rejected(), stale: true } : rejected();
    }
    return rejected();
  }
  return accepted(result ?? { kind: "stay" });
}
async function reportMenuError(ctx, runtime, error) {
  if (runtime.onError) {
    try {
      await runtime.onError(ctx, error);
      return;
    } catch {
    }
  }
  if (ctx.hasUI) {
    const message = error instanceof Error ? error.message : String(error);
    try {
      uiFor2(ctx).notify(`Menu action failed: ${safeMenuText(message)}`, "error");
    } catch {
    }
  }
}
function isMenuCurrent(runtime) {
  return runtime.isCurrent?.() ?? true;
}
function accepted(transition, selectionItemId) {
  return { accepted: true, stale: false, transition, selectionItemId };
}
function rejected() {
  return { accepted: false, stale: false, transition: { kind: "stay" } };
}
function withSelection(invocation, selectionItemId) {
  return { ...invocation, selectionItemId };
}
function uiFor2(ctx) {
  return ctx.ui;
}
var init_interaction = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/interaction.ts"() {
    init_components();
    init_task();
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/types.ts
var MAX_REVIEW_VIEWPORT_SIZE;
var init_types = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/types.ts"() {
    MAX_REVIEW_VIEWPORT_SIZE = 50;
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/model.ts
function resolveMenuScreen(definition, screenId, state) {
  const factory = definition.screens[screenId];
  if (!factory) throw new Error(`Menu requested unknown screen: ${screenId}`);
  const screen = factory({ state });
  validateScreen(definition, screen);
  return screen;
}
function validateScreen(definition, screen) {
  if (!screen.title.trim()) throw new Error("Menu screen title must not be empty");
  const ids = /* @__PURE__ */ new Set();
  const actionItems = screen.kind === "multiSelect" ? screen.actions ?? [] : [];
  for (const item of [..."items" in screen ? screen.items : [], ...actionItems]) {
    if (!item.id.trim()) throw new Error("Menu item id must not be empty");
    if (ids.has(item.id)) throw new Error(`Menu item id must be unique: ${item.id}`);
    ids.add(item.id);
  }
  if (screen.kind === "actions") {
    for (const item of screen.items) validateActionItem(definition, item);
    return;
  }
  if (screen.kind === "browse") {
    if (screen.viewportSize !== void 0 && screen.viewportSize !== "adaptive" && (!Number.isInteger(screen.viewportSize) || screen.viewportSize <= 0)) {
      throw new Error('Menu browse viewport size must be "adaptive" or a positive integer');
    }
    return;
  }
  if (screen.kind === "choice") {
    assertAction(definition, `choice screen ${screen.title}`, screen.action);
    if (screen.viewportSize !== void 0 && (!Number.isInteger(screen.viewportSize) || screen.viewportSize <= 0)) {
      throw new Error("Menu choice viewport size must be a positive integer");
    }
    return;
  }
  if (screen.kind === "settings") {
    for (const item of screen.items) {
      assertAction(definition, item.id, item.action);
      if (item.values && item.values.length === 0) {
        throw new Error(`Menu setting ${item.id} must define at least one value`);
      }
      if (item.values && !item.values.includes(item.currentValue)) {
        throw new Error(`Menu setting ${item.id} values must include its current value`);
      }
    }
    return;
  }
  if (screen.kind === "input") {
    assertAction(definition, `input screen ${screen.title}`, screen.action);
    return;
  }
  if (screen.kind === "review") {
    if (screen.viewportSize !== void 0 && screen.viewportSize !== "adaptive" && (!Number.isInteger(screen.viewportSize) || screen.viewportSize <= 0 || screen.viewportSize > MAX_REVIEW_VIEWPORT_SIZE)) {
      throw new Error(
        `Menu review viewport size must be "adaptive" or a positive integer no greater than ${MAX_REVIEW_VIEWPORT_SIZE}`
      );
    }
    if (screen.confirm) {
      if (!screen.confirm.id.trim()) {
        throw new Error("Menu review confirmation id must not be empty");
      }
      if (!screen.confirm.label.trim()) {
        throw new Error("Menu review confirmation label must not be empty");
      }
      assertAction(definition, `review screen ${screen.title}`, screen.confirm.action);
    }
    return;
  }
  if (screen.kind === "multiSelect") {
    assertAction(definition, screen.title, screen.action);
    if (screen.viewportSize !== void 0 && (!Number.isInteger(screen.viewportSize) || screen.viewportSize <= 0)) {
      throw new Error("Menu multi-select viewport size must be a positive integer");
    }
    for (const item of screen.actions ?? []) validateActionItem(definition, item);
  }
}
function validateActionItem(definition, item) {
  const targetCount = Number("to" in item) + Number("action" in item) + Number("close" in item);
  if (targetCount !== 1) {
    throw new Error(`Menu action item must have exactly one target: ${item.id}`);
  }
  if ("to" in item && item.to !== void 0 && !hasOwn(definition.screens, item.to)) {
    throw new Error(`Menu item ${item.id} references unknown screen: ${item.to}`);
  }
  if ("action" in item && item.action !== void 0 && !hasOwn(definition.actions, item.action)) {
    throw new Error(`Menu item ${item.id} references unknown action: ${item.action}`);
  }
}
function assertAction(definition, owner, action) {
  if (!hasOwn(definition.actions, action)) {
    throw new Error(`Menu item ${owner} references unknown action: ${action}`);
  }
}
function hasOwn(value, key) {
  return Object.hasOwn(value, key);
}
var init_model = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/model.ts"() {
    init_types();
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/navigator.ts
function createMenuNavigator(start) {
  const stack = [start];
  const selections = /* @__PURE__ */ new Map();
  let closed = false;
  let closeReason;
  return {
    get current() {
      const current = stack.at(-1);
      if (current === void 0) throw new Error("Menu is closed");
      return current;
    },
    get closed() {
      return closed;
    },
    get closeReason() {
      return closeReason;
    },
    apply(transition) {
      if (closed) return "closed";
      switch (transition.kind) {
        case "stay":
          break;
        case "to":
          stack.push(transition.screen);
          break;
        case "back":
          if (stack.length > 1) stack.pop();
          else {
            closed = true;
            closeReason = "back";
          }
          break;
        case "close":
          closed = true;
          closeReason = "close";
          break;
      }
      return closed ? "closed" : "active";
    },
    rememberSelection(screen, itemId) {
      selections.set(screen, itemId);
    },
    selectionFor(screen, availableItemIds) {
      if (availableItemIds.length === 0) return void 0;
      const remembered = selections.get(screen);
      if (remembered && availableItemIds.includes(remembered)) return remembered;
      const fallback = availableItemIds[0];
      if (fallback !== void 0) selections.set(screen, fallback);
      return fallback;
    }
  };
}
var init_navigator = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/navigator.ts"() {
  }
});

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/runtime.ts
var runtime_exports = {};
__export(runtime_exports, {
  runMenu: () => runMenu
});
async function runMenu(ctx, definition, options) {
  if (ctx.mode === "tui" && ctx.hasUI) return runTuiMenu(ctx, definition, options);
  if (ctx.mode === "rpc" && ctx.hasUI) return runDialogMenu(ctx, definition, options);
  await options.onUnsupportedMode?.(ctx, ctx.mode);
  return { kind: "unsupported", mode: ctx.mode };
}
async function runTuiMenu(ctx, definition, options) {
  const menuController = new AbortController();
  const menuSignal = options.signal ? AbortSignal.any([menuController.signal, options.signal]) : menuController.signal;
  const navigator = createMenuNavigator(definition.start);
  const searchQueries = /* @__PURE__ */ new Map();
  try {
    while (!navigator.closed) {
      const loaded = await loadState(ctx, options, menuSignal);
      if (loaded.kind !== "loaded") return loaded.result;
      const state = loaded.state;
      const screenId = navigator.current;
      const screen = resolveMenuScreen(definition, screenId, state);
      const renderingPreparation = prepareMenuScreenRendering(screen);
      if (renderingPreparation) {
        await renderingPreparation;
        if (!isMenuCurrent(options) || menuSignal.aborted) return { kind: "stale" };
      }
      let staleAction = false;
      const interact = async (interaction, interactionSignal) => {
        const invocation = await invokeMenuInteraction({
          ctx,
          definition,
          screen,
          state,
          menuSignal,
          interactionSignal,
          runtime: options,
          interaction
        });
        if (invocation.selectionItemId) {
          navigator.rememberSelection(navigator.current, invocation.selectionItemId);
        }
        if (invocation.stale) staleAction = true;
        return invocation;
      };
      const event = await showTuiScreen(
        ctx,
        screen,
        navigator.selectionFor(screenId, selectableItemIds(screen)),
        searchQueries.get(screenId),
        menuSignal,
        () => isMenuCurrent(options),
        {
          onSelectionChange: (itemId) => navigator.rememberSelection(screenId, itemId),
          onSearchQueryChange: (query) => searchQueries.set(screenId, query),
          onSettingChange: (change, signal) => interact({ kind: "setting", itemId: change.itemId, value: change.value }, signal),
          onMultiSelectChange: (change, signal) => interact(
            {
              kind: "multiSelect",
              itemId: change.itemId,
              selected: change.selected
            },
            signal
          ),
          onInputSubmit: async (change, signal) => {
            const invocation = await interact({ kind: "input", value: change.value }, signal);
            return invocation.stale ? componentCloseInvocation() : invocation;
          }
        }
      );
      if (staleAction || !isMenuCurrent(options) || menuSignal.aborted) {
        return { kind: "stale" };
      }
      if (!event) {
        navigator.apply({ kind: "close" });
        continue;
      }
      if (event.kind === "back" || event.kind === "close") {
        searchQueries.delete(screenId);
        navigator.apply({ kind: event.kind });
        continue;
      }
      if (event.kind === "transition") {
        if (event.transition.kind !== "stay") searchQueries.delete(screenId);
        navigator.apply(event.transition);
        continue;
      }
      const outcome = await interact({ kind: "activate", itemId: event.itemId });
      if (outcome.stale) return { kind: "stale" };
      if (outcome.transition.kind !== "stay") searchQueries.delete(screenId);
      navigator.apply(outcome.transition);
    }
    return closedMenuResult(navigator.closeReason);
  } catch (error) {
    if (!isMenuCurrent(options) || menuSignal.aborted) return { kind: "stale" };
    await reportMenuError(ctx, options, error);
    if (!isMenuCurrent(options) || menuSignal.aborted) return { kind: "stale" };
    return { kind: "error", error };
  } finally {
    menuController.abort(new DOMException("Menu closed", "AbortError"));
  }
}
function selectableItemIds(screen) {
  if (!("items" in screen)) return [];
  if (screen.kind === "multiSelect") {
    return [...screen.items, ...screen.actions ?? []].map((item) => item.id);
  }
  const itemIds = screen.items.map((item) => item.id);
  if (screen.kind !== "choice") return itemIds;
  const preferred = [screen.initialItemId, screen.currentItemId].find(
    (itemId) => itemId !== void 0 && itemIds.includes(itemId)
  );
  return preferred ? [preferred, ...itemIds.filter((itemId) => itemId !== preferred)] : itemIds;
}
async function showTuiScreen(ctx, screen, selectedItemId, searchQuery, menuSignal, isCurrent2, callbacks) {
  let component;
  let removeAbortListener = () => {
  };
  try {
    return await uiFor3(ctx).custom((tui, theme, keybindings, done) => {
      const screenController = new AbortController();
      let finished = false;
      const finish = (event) => {
        if (finished) return;
        finished = true;
        screenController.abort(new DOMException("Menu screen completed", "AbortError"));
        done(event);
      };
      const abortScreen = () => {
        screenController.abort(new DOMException("Menu owner disposed", "AbortError"));
        finish({ kind: "close" });
      };
      menuSignal.addEventListener("abort", abortScreen, { once: true });
      removeAbortListener = () => menuSignal.removeEventListener("abort", abortScreen);
      if (menuSignal.aborted) abortScreen();
      component = createMenuScreenComponent({
        screen,
        selectedItemId,
        searchQuery,
        tui,
        theme,
        keybindings,
        signal: screenController.signal,
        isCurrent: isCurrent2,
        onEvent: finish,
        onSelectionChange: callbacks.onSelectionChange,
        onSearchQueryChange: callbacks.onSearchQueryChange,
        onSettingChange: (change) => callbacks.onSettingChange(change, screenController.signal),
        onMultiSelectChange: (change) => callbacks.onMultiSelectChange(change, screenController.signal),
        onInputSubmit: (change) => callbacks.onInputSubmit(change, screenController.signal),
        onTransition: (transition) => finish({ kind: "transition", transition }),
        onDispose: () => {
          removeAbortListener();
          screenController.abort(new DOMException("Menu screen disposed", "AbortError"));
        }
      });
      return component;
    });
  } finally {
    removeAbortListener();
    try {
      component?.dispose?.();
    } finally {
      await component?.waitForPending();
    }
  }
}
async function runDialogMenu(ctx, definition, options) {
  const controller = new AbortController();
  const menuSignal = options.signal ? AbortSignal.any([controller.signal, options.signal]) : controller.signal;
  const navigator = createMenuNavigator(definition.start);
  try {
    while (!navigator.closed) {
      const loaded = await loadState(ctx, options, menuSignal);
      if (loaded.kind !== "loaded") return loaded.result;
      const state = loaded.state;
      const screen = resolveMenuScreen(definition, navigator.current, state);
      const interact = (interaction) => invokeMenuInteraction({
        ctx,
        definition,
        screen,
        state,
        menuSignal,
        runtime: options,
        interaction
      });
      if (screen.kind === "input") {
        const value = await uiFor3(ctx).input(dialogTitle(screen), safeMenuText(screen.placeholder ?? ""), {
          signal: menuSignal
        });
        if (!isMenuCurrent(options) || menuSignal.aborted) return { kind: "stale" };
        if (value === void 0) {
          navigator.apply({ kind: screen.hint ?? "back" });
          continue;
        }
        const outcome2 = await interact({ kind: "input", value });
        if (outcome2.stale) return { kind: "stale" };
        navigator.apply(outcome2.transition);
        continue;
      }
      if (screen.kind === "review") {
        const pages = reviewDialogPages(screen);
        let pageIndex = 0;
        let finished = false;
        while (!finished) {
          const choices = uniqueReviewChoices([
            ...pageIndex > 0 ? [{ kind: "previous", label: "Previous" }] : [],
            ...pageIndex < pages.length - 1 ? [{ kind: "next", label: "Next" }] : [],
            ...screen.confirm ? [{ kind: "confirm", label: safeMenuText(screen.confirm.label) }] : [],
            { kind: "exit", label: dialogExitChoice(screen) }
          ]);
          const pageTitle = [
            dialogTitle(screen),
            pages[pageIndex]?.join("\n") ?? "",
            ...pages.length > 1 ? [`Page ${pageIndex + 1}/${pages.length}`] : []
          ].filter(Boolean).join("\n");
          const choice2 = await uiFor3(ctx).select(
            pageTitle,
            choices.map((row) => row.label),
            { signal: menuSignal }
          );
          if (!isMenuCurrent(options) || menuSignal.aborted) return { kind: "stale" };
          const selected = choices.find((row) => row.label === choice2);
          if (!selected || selected.kind === "exit") {
            navigator.apply({ kind: screen.hint ?? "back" });
            finished = true;
          } else if (selected.kind === "previous") pageIndex = Math.max(0, pageIndex - 1);
          else if (selected.kind === "next") {
            pageIndex = Math.min(pages.length - 1, pageIndex + 1);
          } else if (screen.confirm) {
            const outcome2 = await interact({ kind: "activate", itemId: screen.confirm.id });
            if (outcome2.stale) return { kind: "stale" };
            if (outcome2.accepted) {
              navigator.apply(outcome2.transition);
              finished = true;
            }
          }
        }
        continue;
      }
      if (screen.kind === "browse") {
        let browsing = true;
        while (browsing) {
          const choices = uniqueBrowseChoices([
            ...screen.items.map((item) => ({
              kind: "item",
              item,
              label: browseDialogLabel(item)
            })),
            { kind: "exit", label: dialogExitChoice(screen) }
          ]);
          const choice2 = await uiFor3(ctx).select(
            dialogTitle(screen),
            choices.map((row) => row.label),
            { signal: menuSignal }
          );
          if (!isMenuCurrent(options) || menuSignal.aborted) return { kind: "stale" };
          const selected = choices.find((row) => row.label === choice2);
          if (!selected || selected.kind === "exit") {
            navigator.apply({ kind: screen.hint ?? "back" });
            browsing = false;
            continue;
          }
          const pages = browseDialogPages(selected.item);
          let pageIndex = 0;
          let viewingDetail = true;
          while (viewingDetail) {
            const pageChoices = uniqueReviewChoices([
              ...pageIndex > 0 ? [{ kind: "previous", label: "Previous" }] : [],
              ...pageIndex < pages.length - 1 ? [{ kind: "next", label: "Next" }] : [],
              { kind: "exit", label: "Back" }
            ]);
            const pageTitle = [
              browseDialogLabel(selected.item),
              pages[pageIndex]?.join("\n") ?? "",
              ...pages.length > 1 ? [`Page ${pageIndex + 1}/${pages.length}`] : []
            ].filter(Boolean).join("\n");
            const pageChoice = await uiFor3(ctx).select(
              pageTitle,
              pageChoices.map((row) => row.label),
              { signal: menuSignal }
            );
            if (!isMenuCurrent(options) || menuSignal.aborted) return { kind: "stale" };
            const selectedPage = pageChoices.find((row) => row.label === pageChoice);
            if (!selectedPage || selectedPage.kind === "exit") viewingDetail = false;
            else if (selectedPage.kind === "previous") {
              pageIndex = Math.max(0, pageIndex - 1);
            } else if (selectedPage.kind === "next") {
              pageIndex = Math.min(pages.length - 1, pageIndex + 1);
            }
          }
        }
        continue;
      }
      const rows = dialogRows(screen);
      const choice = await uiFor3(ctx).select(
        dialogTitle(screen),
        rows.map((row) => row.label),
        { signal: menuSignal }
      );
      if (!isMenuCurrent(options) || menuSignal.aborted) return { kind: "stale" };
      if (!choice) {
        navigator.apply({ kind: "back" });
        continue;
      }
      const selectedRow = rows.find((row) => row.label === choice);
      if (!selectedRow) continue;
      if (selectedRow.kind === "exit") {
        const destination = "hint" in screen ? screen.hint ?? "back" : "back";
        navigator.apply({ kind: destination });
        continue;
      }
      const outcome = await interact(selectedRow.interaction);
      if (outcome.stale) return { kind: "stale" };
      navigator.apply(outcome.transition);
    }
    return closedMenuResult(navigator.closeReason);
  } catch (error) {
    if (!isMenuCurrent(options) || menuSignal.aborted) return { kind: "stale" };
    await reportMenuError(ctx, options, error);
    if (!isMenuCurrent(options) || menuSignal.aborted) return { kind: "stale" };
    return { kind: "error", error };
  } finally {
    controller.abort(new DOMException("Menu closed", "AbortError"));
  }
}
function dialogTitle(screen) {
  return [safeMenuText(screen.title), ...("lines" in screen && screen.lines || []).map(safeMenuText)].filter(Boolean).join("\n");
}
function dialogRows(screen) {
  let rows;
  if (screen.kind === "detail") {
    rows = [{ kind: "exit", label: dialogExitChoice(screen) }];
  } else if (screen.kind === "actions") {
    rows = screen.items.map((item) => ({
      kind: "interaction",
      interaction: { kind: "activate", itemId: item.id },
      label: actionMenuDialogLabel(item)
    }));
  } else if (screen.kind === "settings") {
    rows = [
      ...screen.items.map((item) => {
        const values = item.values ?? [item.currentValue];
        const currentIndex = Math.max(0, values.indexOf(item.currentValue));
        return {
          kind: "interaction",
          interaction: {
            kind: "setting",
            itemId: item.id,
            value: values[(currentIndex + 1) % values.length] ?? item.currentValue
          },
          label: `${safeMenuText(item.label)} (${safeMenuText(item.currentValue)})`
        };
      }),
      { kind: "exit", label: dialogExitChoice(screen) }
    ];
  } else if (screen.kind === "input" || screen.kind === "review") {
    rows = [];
  } else if (screen.kind === "browse") {
    rows = [{ kind: "exit", label: dialogExitChoice(screen) }];
  } else if (screen.kind === "choice") {
    rows = [
      ...screen.items.map((item) => {
        const label = safeMenuText(item.label);
        const current = item.id === screen.currentItemId ? " (current)" : "";
        const unavailable = item.disabled ? `[-] ${label} (unavailable${item.disabledReason ? `: ${safeMenuText(item.disabledReason)}` : ""})` : `${label}${current}`;
        return {
          kind: "interaction",
          interaction: { kind: "activate", itemId: item.id },
          label: unavailable
        };
      }),
      { kind: "exit", label: dialogExitChoice(screen) }
    ];
  } else {
    rows = [
      ...screen.items.map((item) => ({
        kind: "interaction",
        interaction: {
          kind: "multiSelect",
          itemId: item.id,
          selected: !item.selected
        },
        label: item.disabled ? `[-] ${safeMenuText(item.label)} (unavailable${item.disabledReason ? `: ${safeMenuText(item.disabledReason)}` : ""})` : `${item.selected ? "[x]" : "[ ]"} ${safeMenuText(item.label)}`
      })),
      ...(screen.actions ?? []).map((item) => ({
        kind: "interaction",
        interaction: { kind: "activate", itemId: item.id },
        label: actionMenuDialogLabel(item)
      })),
      { kind: "exit", label: dialogExitChoice(screen) }
    ];
  }
  return uniqueDialogRows(rows);
}
function uniqueReviewChoices(rows) {
  const used = /* @__PURE__ */ new Set();
  return rows.map((row) => ({ ...row, label: uniqueDialogLabel(row.label, used) }));
}
function uniqueBrowseChoices(rows) {
  const used = /* @__PURE__ */ new Set();
  return rows.map((row) => ({ ...row, label: uniqueDialogLabel(row.label, used) }));
}
function uniqueDialogRows(rows) {
  const used = /* @__PURE__ */ new Set();
  return rows.map((row) => ({ ...row, label: uniqueDialogLabel(row.label, used) }));
}
function uniqueDialogLabel(base, used) {
  let label = base;
  let suffix = 2;
  while (used.has(label)) {
    label = `${base} [${suffix}]`;
    suffix += 1;
  }
  used.add(label);
  return label;
}
function dialogExitChoice(screen) {
  if (screen.kind === "multiSelect" && screen.doneLabel) return safeMenuText(screen.doneLabel);
  return "hint" in screen && screen.hint === "close" ? "Done" : "Back";
}
async function loadState(ctx, options, signal) {
  if (signal.aborted || !isMenuCurrent(options)) {
    return { kind: "result", result: { kind: "stale" } };
  }
  try {
    const state = await options.getState({ ctx, signal });
    if (signal.aborted || !isMenuCurrent(options)) {
      return { kind: "result", result: { kind: "stale" } };
    }
    return { kind: "loaded", state };
  } catch (error) {
    if (signal.aborted || !isMenuCurrent(options)) {
      return { kind: "result", result: { kind: "stale" } };
    }
    await reportMenuError(ctx, options, error);
    if (signal.aborted || !isMenuCurrent(options)) {
      return { kind: "result", result: { kind: "stale" } };
    }
    return { kind: "result", result: { kind: "error", error } };
  }
}
function componentCloseInvocation() {
  return { accepted: true, stale: false, transition: { kind: "close" } };
}
function closedMenuResult(reason) {
  if (reason === void 0) throw new Error("Menu navigator closed without a termination reason");
  return { kind: "closed", reason };
}
function uiFor3(ctx) {
  return ctx.ui;
}
var init_runtime = __esm({
  ".pi/agent/extensions/pi-herdr/vendor/tui-kit/runtime.ts"() {
    init_components();
    init_interaction();
    init_model();
    init_navigator();
  }
});

// .pi/agent/extensions/pi-herdr/src/herdr-menu.ts
var herdr_menu_exports = {};
__export(herdr_menu_exports, {
  createHerdrMenu: () => createHerdrMenu
});
function createHerdrMenu(options) {
  return {
    start: "main",
    screens: {
      // One setting stays on the main menu, matching /tool rather than adding a submenu.
      main: () => ({
        kind: "actions",
        title: "Herdr",
        items: [
          {
            id: "widget",
            label: `Agent widget: ${options.isEnabled() ? "On" : "Off"}`,
            description: "Show or hide sibling agents above the editor",
            action: "toggle"
          },
          { id: "status", label: "Status", to: "status" },
          { id: "help", label: "Help", to: "help" },
          { id: "close", label: "Close", close: true }
        ],
        hint: "close"
      }),
      status: () => ({
        kind: "detail",
        title: "Herdr Status",
        lines: [
          `Agent widget setting: ${options.isEnabled() ? "on" : "off"}`,
          "The widget appears only in TUI mode with recognized sibling agents.",
          "Lifecycle and metadata reporting are independent of this setting.",
          `User settings file: ${options.settingsPath}`
        ],
        hint: "back"
      }),
      help: () => ({
        kind: "detail",
        title: "Herdr Help",
        lines: [
          "Toggle Agent widget from /herdr. Changes are saved immediately; closing does not undo them.",
          "Manual pi-herdr.json changes apply after /reload or the next session start.",
          "The widget defaults to on. Project overrides are not read."
        ],
        hint: "back"
      })
    },
    actions: {
      toggle: async ({ signal }) => await options.toggle(signal) ? { kind: "stay" } : { kind: "rejected" }
    }
  };
}
var init_herdr_menu = __esm({
  ".pi/agent/extensions/pi-herdr/src/herdr-menu.ts"() {
  }
});

// .pi/agent/extensions/pi-herdr/src/herdr-agent-state.ts
import path from "node:path";

// .pi/agent/extensions/pi-herdr/src/herdr-client.ts
import net from "node:net";
var MAX_HERDR_FRAME_BYTES = 1024 * 1024;
var MAX_PENDING_SUBSCRIPTION_EVENTS = 1024;
var NdjsonFrames = class {
  buffer = Buffer.alloc(0);
  push(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    if (this.buffer.length > MAX_HERDR_FRAME_BYTES && this.buffer.indexOf(10) < 0) {
      throw new Error("Herdr response frame exceeded the size limit");
    }
    const frames = [];
    while (true) {
      const newline = this.buffer.indexOf(10);
      if (newline < 0) break;
      if (newline > MAX_HERDR_FRAME_BYTES) {
        throw new Error("Herdr response frame exceeded the size limit");
      }
      const line = this.buffer.subarray(0, newline);
      this.buffer = this.buffer.subarray(newline + 1);
      if (line.length === 0) continue;
      try {
        frames.push(JSON.parse(line.toString("utf8")));
      } catch {
        throw new Error("Herdr returned invalid JSON");
      }
    }
    if (this.buffer.length > MAX_HERDR_FRAME_BYTES) {
      throw new Error("Herdr response frame exceeded the size limit");
    }
    return frames;
  }
};
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function abortReason(signal) {
  return signal.reason instanceof Error ? signal.reason : new DOMException("Herdr request aborted", "AbortError");
}
var HerdrApiError = class extends Error {
  code;
  constructor(error) {
    super(`Herdr ${typeof error.message === "string" ? error.message : "request failed"}`);
    this.code = typeof error.code === "string" ? error.code : void 0;
  }
};
function responseError(frame) {
  if (!("error" in frame)) return void 0;
  if (!isRecord(frame.error)) return new Error("Herdr returned an invalid error response");
  return new HerdrApiError(frame.error);
}
function createBestEffortSender(socketEndpoint) {
  return async (request, signal) => {
    for (const timeoutMs of [500, 1500]) {
      if (signal.aborted) return;
      try {
        const result = await requestHerdr(socketEndpoint, request, signal, timeoutMs);
        if (isRecord(result) && result.type === "ok") return;
      } catch (error) {
        if (signal.aborted || error instanceof HerdrApiError) return;
      }
    }
  };
}
function requestHerdr(socketEndpoint, request, signal, timeoutMs = 1500) {
  if (signal.aborted) return Promise.reject(abortReason(signal));
  return new Promise((resolve, reject) => {
    const payload = `${JSON.stringify(request)}
`;
    const socket = net.createConnection(socketEndpoint);
    const parser = new NdjsonFrames();
    let finished = false;
    const timeout = setTimeout(() => finish(new Error("Herdr request timed out")), timeoutMs);
    timeout.unref?.();
    const cleanup = () => {
      clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
      socket.destroy();
    };
    const finish = (error, result) => {
      if (finished) return;
      finished = true;
      cleanup();
      if (error) reject(error);
      else resolve(result);
    };
    const abort = () => finish(abortReason(signal));
    signal.addEventListener("abort", abort, { once: true });
    socket.on("connect", () => {
      if (!finished) socket.write(payload);
    });
    socket.on("error", (error) => finish(error));
    socket.on("end", () => finish(new Error("Herdr closed the request before responding")));
    socket.on("close", () => finish(new Error("Herdr request socket closed")));
    socket.on("data", (chunk) => {
      if (finished) return;
      try {
        for (const value of parser.push(chunk)) {
          if (!isRecord(value)) continue;
          const uncorrelatedError = responseError(value);
          if (uncorrelatedError && (value.id === "" || value.id === void 0)) {
            finish(uncorrelatedError);
            return;
          }
          if (value.id !== request.id) continue;
          const error = responseError(value);
          if (error) {
            finish(error);
            return;
          }
          if (!("result" in value)) {
            finish(new Error("Herdr response did not include a result"));
            return;
          }
          finish(void 0, value.result);
          return;
        }
      } catch (error) {
        finish(error instanceof Error ? error : new Error(String(error)));
      }
    });
  });
}
async function openHerdrSubscription(socketEndpoint, request, signal, onEvent, timeoutMs = 1500) {
  if (signal.aborted) throw abortReason(signal);
  const payload = `${JSON.stringify(request)}
`;
  const socket = net.createConnection(socketEndpoint);
  const parser = new NdjsonFrames();
  const pendingEvents = [];
  let ready = false;
  let finished = false;
  let intentionalClose = false;
  let resolveReady;
  let rejectReady;
  let resolveClosed;
  let rejectClosed;
  const readyPromise = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  const closed = new Promise((resolve, reject) => {
    resolveClosed = resolve;
    rejectClosed = reject;
  });
  void closed.catch(() => void 0);
  const timeout = setTimeout(() => finish(new Error("Herdr subscription timed out")), timeoutMs);
  timeout.unref?.();
  const cleanup = () => {
    clearTimeout(timeout);
    signal.removeEventListener("abort", abort);
    socket.destroy();
  };
  const finish = (error) => {
    if (finished) return;
    finished = true;
    cleanup();
    if (!ready) {
      if (error && !intentionalClose) rejectReady(error);
      else rejectReady(abortReason(signal));
      resolveClosed();
      return;
    }
    if (error && !intentionalClose) rejectClosed(error);
    else resolveClosed();
  };
  const deliver = (frame) => {
    if (finished) return;
    try {
      onEvent(frame);
    } catch (error) {
      finish(error instanceof Error ? error : new Error(String(error)));
    }
  };
  const abort = () => {
    intentionalClose = true;
    finish();
  };
  signal.addEventListener("abort", abort, { once: true });
  socket.on("connect", () => {
    if (!finished) socket.write(payload);
  });
  socket.on("error", (error) => finish(error));
  socket.on("end", () => finish(new Error("Herdr subscription closed")));
  socket.on("close", () => finish(new Error("Herdr subscription socket closed")));
  socket.on("data", (chunk) => {
    if (finished) return;
    try {
      for (const value of parser.push(chunk)) {
        if (finished) return;
        if (isRecord(value)) {
          const error = responseError(value);
          if (error && (value.id === request.id || value.id === "" || value.id === void 0)) {
            finish(error);
            return;
          }
          if ("id" in value && value.id !== request.id) continue;
        }
        if (!ready) {
          if (isRecord(value) && value.id === request.id) {
            if (!isRecord(value.result) || value.result.type !== "subscription_started") {
              finish(new Error("Herdr returned an invalid subscription acknowledgement"));
              return;
            }
            ready = true;
            clearTimeout(timeout);
            resolveReady();
            for (const event of pendingEvents.splice(0)) deliver(event);
            continue;
          }
          if (pendingEvents.length >= MAX_PENDING_SUBSCRIPTION_EVENTS) {
            finish(new Error("Too many Herdr events arrived before subscription acknowledgement"));
            return;
          }
          pendingEvents.push(value);
          continue;
        }
        deliver(value);
      }
    } catch (error) {
      finish(error instanceof Error ? error : new Error(String(error)));
    }
  });
  await readyPromise;
  if (signal.aborted) {
    intentionalClose = true;
    finish();
    throw abortReason(signal);
  }
  return {
    closed,
    close() {
      intentionalClose = true;
      finish();
    }
  };
}

// .pi/agent/extensions/pi-herdr/src/herdr-metadata.ts
init_terminal_text();
var HERDR_METADATA_TOKEN_KEYS = ["model", "provider", "thinking", "session", "context_usage"];
var HERDR_METADATA_MAX_CHARACTERS = 80;
var HERDR_METADATA_TTL_MS = 60 * 60 * 1e3;
var HERDR_METADATA_REFRESH_MS = 30 * 60 * 1e3;
function normalizeHerdrMetadataValue(value) {
  if (typeof value !== "string") return null;
  const normalized = sanitizeTerminalText(value).trim();
  if (normalized.length === 0) return null;
  return [...normalized].slice(0, HERDR_METADATA_MAX_CHARACTERS).join("");
}
function formatContextUsagePercent(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  return `${Math.round(value)}%`;
}
function createHerdrMetadataSnapshot(inputs) {
  return Object.freeze({
    model: normalizeHerdrMetadataValue(inputs.model),
    provider: normalizeHerdrMetadataValue(inputs.provider),
    thinking: normalizeHerdrMetadataValue(inputs.thinking),
    session: normalizeHerdrMetadataValue(inputs.session),
    context_usage: formatContextUsagePercent(inputs.contextUsagePercent)
  });
}
function createHerdrMetadataClearSnapshot() {
  return Object.freeze({
    model: null,
    provider: null,
    thinking: null,
    session: null,
    context_usage: null
  });
}
function herdrMetadataSnapshotsEqual(left, right) {
  return left !== void 0 && HERDR_METADATA_TOKEN_KEYS.every((key) => left[key] === right[key]);
}
function createHerdrMetadataRequest(options) {
  return {
    id: options.id,
    method: "pane.report_metadata",
    params: {
      pane_id: options.paneId,
      source: options.source,
      seq: options.seq,
      tokens: { ...options.snapshot },
      ttl_ms: options.ttlMs ?? HERDR_METADATA_TTL_MS
    }
  };
}

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/editor-status-publisher.ts
function createEditorStatusPublisher(options) {
  const { key, isCurrent: isCurrent2, render: render2 } = options;
  if (!isCurrent2()) return { publish() {
  }, dispose() {
  } };
  const { mode, hasUI } = options.context;
  if (!hasUI || mode !== "tui" && mode !== "rpc") return { publish() {
  }, dispose() {
  } };
  const ui = options.context.ui;
  let disposed = false;
  let latest;
  let mount;
  let rpcVisible = false;
  let needsClear = false;
  let writeVersion = 0;
  const current = () => !disposed && isCurrent2();
  const clear = () => {
    mount = void 0;
    rpcVisible = false;
    if (!needsClear) return;
    if (!isCurrent2()) {
      needsClear = false;
      return;
    }
    const version = writeVersion;
    ui.setWidget(key, void 0);
    if (writeVersion === version) needsClear = false;
  };
  const fail = (error) => {
    try {
      clear();
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], "Editor status publication and cleanup failed");
    }
    throw error;
  };
  return {
    publish(snapshot) {
      if (!current()) return;
      const unchanged = Object.is(latest, snapshot);
      latest = snapshot;
      if (snapshot === void 0) {
        clear();
        return;
      }
      if (mode === "rpc") {
        if (unchanged && rpcVisible) return;
        try {
          const lines = [...render2(snapshot, ui.theme, 80, 36)];
          if (!current()) return;
          rpcVisible = true;
          needsClear = true;
          writeVersion++;
          ui.setWidget(key, lines, { placement: "aboveEditor" });
        } catch (error) {
          fail(error);
        }
        return;
      }
      if (mount) {
        if (!unchanged) {
          mount.component?.invalidate();
          mount.tui?.requestRender();
        }
        return;
      }
      const token = {};
      mount = token;
      needsClear = true;
      const attempt2 = ++writeVersion;
      try {
        ui.setWidget(
          key,
          (tui) => {
            token.tui = tui;
            const component = {
              render(width) {
                if (!current() || mount !== token || latest === void 0) return [];
                return [...render2(latest, ui.theme, width, tui.terminal.rows)];
              },
              invalidate() {
              },
              dispose() {
                if (mount === token) {
                  mount = void 0;
                  needsClear = false;
                }
              }
            };
            token.component = component;
            return component;
          },
          { placement: "aboveEditor" }
        );
      } catch (error) {
        if (writeVersion === attempt2) fail(error);
        throw error;
      }
    },
    dispose() {
      if (disposed && !needsClear) return;
      disposed = true;
      latest = void 0;
      clear();
    }
  };
}

// .pi/agent/extensions/pi-herdr/src/herdr-protocol.ts
var HERDR_AGENT_STATUSES = ["idle", "working", "blocked", "done", "unknown"];
var HERDR_WIDGET_TOPOLOGY_SUBSCRIPTIONS = [
  { type: "pane.created" },
  { type: "pane.updated" },
  { type: "workspace.renamed" },
  { type: "pane.closed" },
  { type: "pane.moved" },
  { type: "pane.exited" },
  { type: "pane.agent_detected" }
];
function herdrWidgetSubscriptions(panes) {
  return [
    ...HERDR_WIDGET_TOPOLOGY_SUBSCRIPTIONS.map((entry) => ({ ...entry })),
    ...panes.filter((pane) => pane.agent !== void 0).map((pane) => ({ type: "pane.agent_status_changed", pane_id: pane.paneId }))
  ];
}
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function requiredString(value) {
  return typeof value === "string" && value.length > 0 ? value : void 0;
}
function optionalString(value) {
  return typeof value === "string" ? value : void 0;
}
function agentStatus(value) {
  return typeof value === "string" && HERDR_AGENT_STATUSES.includes(value) ? value : void 0;
}
function stringRecord(value) {
  if (!isRecord2(value)) return void 0;
  const entries = Object.entries(value);
  if (!entries.every(([, entry]) => typeof entry === "string")) return void 0;
  return Object.fromEntries(entries);
}
function parseHerdrPane(value) {
  if (!isRecord2(value)) return void 0;
  const paneId = requiredString(value.pane_id);
  const workspaceId = requiredString(value.workspace_id);
  const tabId = requiredString(value.tab_id);
  const terminalId = requiredString(value.terminal_id);
  const status = agentStatus(value.agent_status);
  const revision = value.revision;
  if (!paneId || !workspaceId || !tabId || !terminalId || !status || typeof value.focused !== "boolean" || typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0) {
    return void 0;
  }
  return {
    paneId,
    workspaceId,
    tabId,
    terminalId,
    focused: value.focused,
    revision,
    agent: optionalString(value.agent),
    agentName: optionalString(value.name),
    agentStatus: status,
    displayAgent: optionalString(value.display_agent),
    label: optionalString(value.label),
    stateLabels: stringRecord(value.state_labels) ?? {},
    terminalTitle: optionalString(value.terminal_title_stripped) ?? optionalString(value.terminal_title),
    title: optionalString(value.title)
  };
}
function parsePaneCurrentResult(value) {
  if (!isRecord2(value) || value.type !== "pane_current") {
    throw new Error("Herdr returned an invalid current-pane response");
  }
  const pane = parseHerdrPane(value.pane);
  if (!pane) throw new Error("Herdr returned an invalid current pane");
  return pane;
}
function parsePaneListResult(value) {
  if (!isRecord2(value) || value.type !== "pane_list" || !Array.isArray(value.panes)) {
    throw new Error("Herdr returned an invalid pane-list response");
  }
  const panes = value.panes.map(parseHerdrPane);
  if (panes.some((pane) => pane === void 0)) {
    throw new Error("Herdr returned an invalid pane in the pane list");
  }
  return panes;
}
function parseAgentListResult(value) {
  if (!isRecord2(value) || value.type !== "agent_list" || !Array.isArray(value.agents)) {
    throw new Error("Herdr returned an invalid agent-list response");
  }
  return value.agents.flatMap((entry) => {
    const pane = parseHerdrPane(entry);
    return pane ? [pane] : [];
  });
}
function parseWorkspaceGetResult(value) {
  if (!isRecord2(value) || value.type !== "workspace_info" || !isRecord2(value.workspace)) {
    throw new Error("Herdr returned an invalid workspace response");
  }
  const workspaceId = requiredString(value.workspace.workspace_id);
  if (!workspaceId) throw new Error("Herdr returned an invalid workspace identity");
  return { workspaceId, label: optionalString(value.workspace.label) };
}
function parseHerdrPaneEvent(value) {
  if (!isRecord2(value) || typeof value.event !== "string" || !isRecord2(value.data)) {
    return void 0;
  }
  const data = value.data;
  if (value.event === "workspace_renamed") {
    const workspaceId = requiredString(data.workspace_id);
    if (!workspaceId || typeof data.label !== "string") return void 0;
    return { type: "workspace_renamed", workspaceId };
  }
  if (value.event === "pane.agent_status_changed" || value.event === "pane_agent_status_changed") {
    const paneId = requiredString(data.pane_id);
    const workspaceId = requiredString(data.workspace_id);
    const status = agentStatus(data.agent_status);
    if (!paneId || !workspaceId || !status) return void 0;
    return {
      type: "agent_status_changed",
      paneId,
      workspaceId
    };
  }
  if (value.event === "pane_created" || value.event === "pane_updated") {
    const pane = parseHerdrPane(data.pane);
    return pane ? { type: value.event === "pane_created" ? "created" : "updated", pane } : void 0;
  }
  if (value.event === "pane_closed" || value.event === "pane_exited") {
    const paneId = requiredString(data.pane_id);
    const workspaceId = requiredString(data.workspace_id);
    if (!paneId || !workspaceId) return void 0;
    return {
      type: value.event === "pane_closed" ? "closed" : "exited",
      paneId,
      workspaceId
    };
  }
  if (value.event === "pane_moved") {
    const pane = parseHerdrPane(data.pane);
    const previousPaneId = requiredString(data.previous_pane_id);
    const previousWorkspaceId = requiredString(data.previous_workspace_id);
    if (!pane || !previousPaneId || !previousWorkspaceId) return void 0;
    return { type: "moved", pane, previousPaneId, previousWorkspaceId };
  }
  if (value.event === "pane_agent_detected") {
    const paneId = requiredString(data.pane_id);
    const workspaceId = requiredString(data.workspace_id);
    if (!paneId || !workspaceId || data.released !== void 0 && typeof data.released !== "boolean") {
      return void 0;
    }
    const finalStatus = data.final_status === null ? void 0 : agentStatus(data.final_status);
    if (data.final_status !== void 0 && data.final_status !== null && !finalStatus) return void 0;
    return {
      type: "agent_detected",
      paneId,
      workspaceId
    };
  }
  return void 0;
}

// .pi/agent/extensions/pi-herdr/vendor/tui-kit/editor-status-widget.ts
init_horizontal_rule();
import { truncateToWidth as truncateToWidth2 } from "@earendil-works/pi-tui";
var EditorStatusWidget = class {
  options;
  rule;
  constructor(options) {
    this.options = options;
    this.rule = new HorizontalRule({
      ruleStyle: (text) => this.options.theme.fg("borderMuted", text)
    });
  }
  invalidate() {
    this.rule.invalidate();
  }
  render(width) {
    const renderWidth = normalizeWidth(width);
    const body = this.options.renderBody(renderWidth);
    return [...this.rule.render(renderWidth), ...body.map((line) => truncateToWidth2(line, renderWidth, ""))];
  }
};
function normalizeWidth(value) {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

// .pi/agent/extensions/pi-herdr/src/herdr-widget.ts
init_terminal_text();
var HERDR_WIDGET_KEY = "herdr:agents";
var MAX_HERDR_WIDGET_AGENTS = 5;
var STATE_ORDER = {
  blocked: 0,
  done: 1,
  working: 2,
  idle: 3,
  unknown: 4
};
function observedPane(pane) {
  return {
    paneId: pane.paneId,
    workspaceId: pane.workspaceId,
    agent: pane.agent,
    agentName: pane.agentName,
    agentStatus: pane.agentStatus,
    displayAgent: pane.displayAgent,
    label: pane.label,
    stateLabels: { ...pane.stateLabels },
    title: pane.title
  };
}
function safeDisplay(value) {
  if (value === void 0) return void 0;
  const safe = sanitizeTerminalText(value).trim();
  return safe.length > 0 ? safe : void 0;
}
function shortIdentity(value, fallback) {
  const safe = safeDisplay(value);
  if (!safe) return fallback;
  return safe.split(":").at(-1) || fallback;
}
function agentDisplay(pane) {
  return safeDisplay(pane.agentName) ?? safeDisplay(pane.displayAgent) ?? safeDisplay(pane.agent) ?? "agent";
}
function paneDisplay(pane) {
  const id = shortIdentity(pane.paneId, "pane");
  const label = safeDisplay(pane.label) ?? safeDisplay(pane.title);
  return label ? `${label}/${id}` : id;
}
function spaceDisplay(workspace) {
  const id = shortIdentity(workspace.workspaceId, "space");
  const label = safeDisplay(workspace.label);
  return label ? `${label}/${id}` : id;
}
function rowForPane(pane, workspace) {
  return {
    agent: agentDisplay(pane),
    pane: paneDisplay(pane),
    paneId: safeDisplay(pane.paneId) ?? "pane",
    space: spaceDisplay(workspace),
    state: pane.agentStatus,
    stateLabel: safeDisplay(pane.stateLabels[pane.agentStatus]) ?? safeDisplay(pane.agentStatus) ?? "unknown"
  };
}
function immutableSnapshot(rows) {
  if (rows.length === 0) return void 0;
  const visible = rows.slice(0, MAX_HERDR_WIDGET_AGENTS).map((row) => Object.freeze({ ...row }));
  return Object.freeze({
    totalAgents: rows.length,
    hiddenAgents: Math.max(0, rows.length - visible.length),
    rows: Object.freeze(visible)
  });
}
var HerdrWidgetModel = class {
  currentPaneId;
  currentWorkspaceId;
  workspace;
  panes = /* @__PURE__ */ new Map();
  reset(currentPane, panes, workspace = { workspaceId: currentPane.workspaceId }) {
    this.currentPaneId = currentPane.paneId;
    this.currentWorkspaceId = currentPane.workspaceId;
    this.workspace = { ...workspace };
    this.panes = new Map(panes.map((pane) => [pane.paneId, observedPane(pane)]));
  }
  clear() {
    this.currentPaneId = void 0;
    this.currentWorkspaceId = void 0;
    this.workspace = void 0;
    this.panes.clear();
  }
  isCurrentPane(paneId) {
    return this.currentPaneId === paneId;
  }
  isCurrentWorkspace(workspaceId) {
    return this.currentWorkspaceId === workspaceId;
  }
  snapshot() {
    if (!this.currentPaneId || !this.currentWorkspaceId || !this.workspace) return void 0;
    const rows = [...this.panes.values()].filter(
      (pane) => pane.workspaceId === this.currentWorkspaceId && pane.paneId !== this.currentPaneId && pane.agent !== void 0
    ).map((pane) => rowForPane(pane, this.workspace));
    rows.sort(
      (left, right) => STATE_ORDER[left.state] - STATE_ORDER[right.state] || left.agent.localeCompare(right.agent) || left.pane.localeCompare(right.pane) || left.paneId.localeCompare(right.paneId)
    );
    return immutableSnapshot(rows);
  }
};
function stateStyle(theme, state, text) {
  switch (state) {
    case "blocked":
      return theme.fg("error", text);
    case "done":
      return theme.fg("accent", text);
    case "working":
      return theme.fg("warning", text);
    case "idle":
      return theme.fg("success", text);
    case "unknown":
      return theme.fg("dim", text);
  }
}
function stateSymbol(state) {
  switch (state) {
    case "blocked":
      return "\xD7";
    case "done":
      return "\u2713";
    case "working":
      return "\u25D0";
    case "idle":
      return "\u25CB";
    case "unknown":
      return "\xB7";
  }
}
function createHerdrWidget(snapshot, theme) {
  return new EditorStatusWidget({
    theme,
    renderBody() {
      const noun = snapshot.totalAgents === 1 ? "agent" : "agents";
      const lines = [theme.fg("muted", `Herdr \xB7 ${snapshot.totalAgents} sibling ${noun}`)];
      const separator = theme.fg("dim", " \xB7 ");
      for (const row of snapshot.rows) {
        const state = stateStyle(theme, row.state, `${stateSymbol(row.state)} ${row.stateLabel}`);
        const agent = theme.bold(theme.fg("text", row.agent));
        const pane = theme.fg("muted", row.pane);
        const space = theme.fg("dim", row.space);
        lines.push(`${state}  ${agent}${separator}${pane}${separator}${space}`);
      }
      if (snapshot.hiddenAgents > 0) {
        lines.push(theme.fg("dim", `+${snapshot.hiddenAgents} more`));
      }
      return lines;
    }
  });
}
function herdrWidgetFingerprint(snapshot) {
  return snapshot ? JSON.stringify(snapshot) : void 0;
}

// .pi/agent/extensions/pi-herdr/src/herdr-observer.ts
var HerdrTopologyChangedError = class extends Error {
};
var HerdrCleanupError = class extends AggregateError {
};
function renderHerdrWidget(snapshot, theme, width) {
  return createHerdrWidget(snapshot, theme).render(width);
}
function isRelevantEvent(model, event) {
  if (event.type === "created" || event.type === "updated") {
    return model.isCurrentWorkspace(event.pane.workspaceId);
  }
  if (event.type === "moved") {
    return model.isCurrentPane(event.previousPaneId) || model.isCurrentWorkspace(event.previousWorkspaceId) || model.isCurrentWorkspace(event.pane.workspaceId);
  }
  return "workspaceId" in event && model.isCurrentWorkspace(event.workspaceId);
}
function subscriptionFingerprint(currentPane, panes) {
  const agentPaneIds = panes.filter((pane) => pane.agent !== void 0).map((pane) => pane.paneId).sort();
  return JSON.stringify([currentPane.paneId, currentPane.workspaceId, agentPaneIds]);
}
function waitForRetry(delayMs, signal) {
  if (signal.aborted) return Promise.reject(signal.reason);
  if (delayMs <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, delayMs);
    timer.unref?.();
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    signal.addEventListener("abort", abort, { once: true });
  });
}
function createHerdrWidgetObserver(options) {
  const now = options.now ?? Date.now;
  const random = options.random ?? Math.random;
  const request = options.request ?? requestHerdr;
  const subscribe = options.subscribe ?? openHerdrSubscription;
  const retryDelayMs = options.retryDelayMs ?? 200;
  let generation = 0;
  let publisher;
  let activeSession;
  let controller;
  const ownedTasks = /* @__PURE__ */ new Set();
  const taskErrors = /* @__PURE__ */ new Set();
  let publishedFingerprint;
  let hasPublished = false;
  const owns = (ctx, expectedGeneration = generation) => expectedGeneration === generation && ctx.sessionManager === activeSession;
  const requestId = (kind) => `herdr:pi:widget:${kind}:${now()}:${random().toString(36).slice(2)}`;
  const clearWidget = () => {
    publisher?.publish(void 0);
    publishedFingerprint = void 0;
    hasPublished = false;
  };
  const publish = (ctx, model, expectedGeneration) => {
    if (!owns(ctx, expectedGeneration) || ctx.mode !== "tui") return;
    const snapshot = model.snapshot();
    const fingerprint = herdrWidgetFingerprint(snapshot);
    if (hasPublished && fingerprint === publishedFingerprint) return;
    publisher?.publish(snapshot);
    publishedFingerprint = fingerprint;
    hasPublished = true;
  };
  const loadPaneSet = async (ctx, expectedGeneration, signal) => {
    const currentResult = await request(
      options.environment.socketEndpoint,
      {
        id: requestId("current"),
        method: "pane.current",
        params: { caller_pane_id: options.environment.paneId }
      },
      signal
    );
    if (!owns(ctx, expectedGeneration) || signal.aborted) return void 0;
    const currentPane = parsePaneCurrentResult(currentResult);
    const [listResult, agentResult, workspaceResult] = await Promise.all([
      request(
        options.environment.socketEndpoint,
        {
          id: requestId("list"),
          method: "pane.list",
          params: { workspace_id: currentPane.workspaceId }
        },
        signal
      ),
      request(
        options.environment.socketEndpoint,
        { id: requestId("agents"), method: "agent.list", params: {} },
        signal
      ),
      request(
        options.environment.socketEndpoint,
        {
          id: requestId("workspace"),
          method: "workspace.get",
          params: { workspace_id: currentPane.workspaceId }
        },
        signal
      )
    ]);
    if (!owns(ctx, expectedGeneration) || signal.aborted) return void 0;
    const panes = parsePaneListResult(listResult);
    const paneIds = new Set(panes.map((pane) => pane.paneId));
    const namesByPane = new Map(
      parseAgentListResult(agentResult).filter((pane) => pane.workspaceId === currentPane.workspaceId && paneIds.has(pane.paneId)).map((pane) => [pane.paneId, pane.agentName])
    );
    const withAgentName = (pane) => ({
      ...pane,
      agentName: namesByPane.get(pane.paneId) ?? pane.agentName
    });
    const workspace = parseWorkspaceGetResult(workspaceResult);
    if (workspace.workspaceId !== currentPane.workspaceId) {
      throw new Error("Herdr returned a mismatched workspace");
    }
    return {
      currentPane: withAgentName(currentPane),
      panes: panes.map(withAgentName),
      workspace
    };
  };
  const runAttempt = async (ctx, expectedGeneration, sessionSignal) => {
    const attemptController = new AbortController();
    const abortAttempt = () => attemptController.abort(sessionSignal.reason);
    if (sessionSignal.aborted) abortAttempt();
    else sessionSignal.addEventListener("abort", abortAttempt, { once: true });
    const signal = attemptController.signal;
    let attemptActive = true;
    let subscription;
    let failure;
    let attemptError;
    let cleanupFailure;
    let wake;
    const wakeRefresh = () => {
      const resolve = wake;
      wake = void 0;
      resolve?.();
    };
    signal.addEventListener("abort", wakeRefresh);
    const failAttempt = (error) => {
      if (!attemptActive || signal.aborted) return;
      failure = error;
      try {
        if (owns(ctx, expectedGeneration)) clearWidget();
      } catch (cleanupError) {
        failure = new AggregateError([error, cleanupError], "Herdr subscription and widget cleanup failed");
      } finally {
        attemptController.abort(failure);
      }
    };
    try {
      await (async () => {
        const discovered = await loadPaneSet(ctx, expectedGeneration, signal);
        if (!discovered) return;
        const subscribedFingerprint = subscriptionFingerprint(discovered.currentPane, discovered.panes);
        const model = new HerdrWidgetModel();
        model.reset(discovered.currentPane, discovered.panes, discovered.workspace);
        let dirty = true;
        subscription = await subscribe(
          options.environment.socketEndpoint,
          {
            id: requestId("subscribe"),
            method: "events.subscribe",
            params: { subscriptions: herdrWidgetSubscriptions(discovered.panes) }
          },
          signal,
          (frame) => {
            if (!attemptActive || !owns(ctx, expectedGeneration) || signal.aborted) return;
            const event = parseHerdrPaneEvent(frame);
            if (!event || !isRelevantEvent(model, event)) return;
            dirty = true;
            wakeRefresh();
          }
        ).catch(async (error) => {
          if (!owns(ctx, expectedGeneration) || signal.aborted) throw error;
          const latest = await loadPaneSet(ctx, expectedGeneration, signal);
          if (latest && subscriptionFingerprint(latest.currentPane, latest.panes) !== subscribedFingerprint) {
            throw new HerdrTopologyChangedError();
          }
          throw error;
        });
        void subscription.closed.then(
          () => failAttempt(new Error("Herdr subscription ended")),
          (error) => failAttempt(error instanceof Error ? error : new Error(String(error)))
        );
        while (owns(ctx, expectedGeneration) && !signal.aborted) {
          dirty = false;
          const refreshed = await loadPaneSet(ctx, expectedGeneration, signal);
          if (!refreshed || signal.aborted) break;
          if (dirty) continue;
          if (subscriptionFingerprint(refreshed.currentPane, refreshed.panes) !== subscribedFingerprint) {
            throw new HerdrTopologyChangedError();
          }
          model.reset(refreshed.currentPane, refreshed.panes, refreshed.workspace);
          publish(ctx, model, expectedGeneration);
          await new Promise((resolve) => {
            wake = resolve;
            if (dirty || signal.aborted) wakeRefresh();
          });
        }
        if (failure) throw failure;
      })();
    } catch (error) {
      attemptError = { error };
    } finally {
      attemptActive = false;
      attemptController.abort(new DOMException("Herdr widget attempt ended", "AbortError"));
      signal.removeEventListener("abort", wakeRefresh);
      sessionSignal.removeEventListener("abort", abortAttempt);
      try {
        subscription?.close();
      } catch (cleanupError) {
        cleanupFailure = { error: cleanupError };
      }
    }
    if (cleanupFailure) {
      throw new HerdrCleanupError(
        attemptError ? [attemptError.error, cleanupFailure.error] : [cleanupFailure.error],
        "Herdr subscription cleanup failed"
      );
    }
    if (attemptError) throw attemptError.error;
  };
  const run = async (ctx, expectedGeneration, signal) => {
    let failures = 0;
    while (owns(ctx, expectedGeneration) && !signal.aborted) {
      try {
        await runAttempt(ctx, expectedGeneration, signal);
        return;
      } catch (error) {
        if (error instanceof HerdrCleanupError) throw error;
        if (!owns(ctx, expectedGeneration) || signal.aborted) return;
        try {
          clearWidget();
        } catch (cleanupError) {
          throw new AggregateError([error, cleanupError], "Herdr observation and widget cleanup failed");
        }
        if (error instanceof HerdrTopologyChangedError) continue;
        failures += 1;
        if (failures >= 2) return;
        try {
          await waitForRetry(retryDelayMs, signal);
        } catch {
          return;
        }
        if (!owns(ctx, expectedGeneration) || signal.aborted) return;
      }
    }
  };
  return {
    start(ctx) {
      controller?.abort(new DOMException("Herdr widget session replaced", "AbortError"));
      try {
        publisher?.dispose();
      } finally {
        publisher = void 0;
        generation += 1;
        activeSession = void 0;
        controller = void 0;
        publishedFingerprint = void 0;
        hasPublished = false;
      }
      if (ctx.mode !== "tui") return;
      activeSession = ctx.sessionManager;
      controller = new AbortController();
      const expectedGeneration = generation;
      publisher = createEditorStatusPublisher({
        key: HERDR_WIDGET_KEY,
        context: ctx,
        isCurrent: () => expectedGeneration === generation,
        render: renderHerdrWidget
      });
      const task = run(ctx, expectedGeneration, controller.signal);
      ownedTasks.add(task);
      void task.then(
        () => ownedTasks.delete(task),
        (error) => {
          taskErrors.add(error);
          ownedTasks.delete(task);
        }
      );
    },
    async shutdown(ctx) {
      if (activeSession !== void 0 && !owns(ctx)) return;
      controller?.abort(new DOMException("Herdr widget session shut down", "AbortError"));
      const errors = [];
      try {
        publisher?.dispose();
      } catch (error) {
        errors.push(error);
      } finally {
        publisher = void 0;
        generation += 1;
        publishedFingerprint = void 0;
        hasPublished = false;
      }
      const shutdownGeneration = generation;
      await Promise.allSettled([...ownedTasks]);
      errors.push(...taskErrors);
      taskErrors.clear();
      if (generation === shutdownGeneration) {
        activeSession = void 0;
        controller = void 0;
      }
      if (errors.length === 1) throw errors[0];
      if (errors.length > 1) throw new AggregateError(errors, "Herdr widget cleanup failed");
    }
  };
}

// .pi/agent/extensions/pi-herdr/src/settings.ts
import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { lstat, mkdir, open, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { getAgentDir } from "@earendil-works/pi-coding-agent";
var HERDR_SETTINGS_FILE = "pi-herdr.json";
var MAX_SETTINGS_BYTES = 64 * 1024;
var DEFAULT_SETTINGS = { widget: true };
var queues = /* @__PURE__ */ new Map();
function herdrSettingsPath() {
  return join(getAgentDir(), HERDR_SETTINGS_FILE);
}
function normalizeHerdrSettings(value) {
  if (!isRecord3(value)) return void 0;
  if (Object.hasOwn(value, "widget") && typeof value.widget !== "boolean") {
    return void 0;
  }
  return {
    widget: typeof value.widget === "boolean" ? value.widget : DEFAULT_SETTINGS.widget
  };
}
function readHerdrSettings(settingsPath = herdrSettingsPath()) {
  return enqueue(settingsPath, async () => {
    let document;
    try {
      document = await readSettingsDocument(settingsPath);
    } catch (error) {
      if (isNodeError(error) && error.code === "ENOENT") {
        return { kind: "missing", settings: { ...DEFAULT_SETTINGS } };
      }
      return {
        kind: "invalid",
        reason: `${settingsPath}: ${safeError(error)}`,
        settings: { ...DEFAULT_SETTINGS }
      };
    }
    const settings = normalizeHerdrSettings(document);
    return settings ? { kind: "loaded", settings } : {
      kind: "invalid",
      reason: `${settingsPath}: invalid settings shape`,
      settings: { ...DEFAULT_SETTINGS }
    };
  });
}
function updateHerdrSettings(patch, options = {}) {
  const settingsPath = options.settingsPath ?? herdrSettingsPath();
  return enqueue(settingsPath, async () => {
    const current = await readDocumentForUpdate(settingsPath);
    const updated = { ...current, ...patch };
    const settings = normalizeHerdrSettings(updated);
    if (!settings) throw new Error(`Pi Herdr settings at ${settingsPath} have an invalid shape.`);
    await publishSettings(settingsPath, updated, options);
    return settings;
  });
}
async function awaitHerdrSettingsWrites(settingsPath = herdrSettingsPath()) {
  await queues.get(settingsPath);
}
function enqueue(path2, operation) {
  const previous = queues.get(path2) ?? Promise.resolve();
  const result = previous.then(operation, operation);
  const settled = result.then(
    () => void 0,
    () => void 0
  );
  queues.set(path2, settled);
  void settled.finally(() => {
    if (queues.get(path2) === settled) queues.delete(path2);
  });
  return result;
}
async function readDocumentForUpdate(path2) {
  try {
    const document = await readSettingsDocument(path2);
    if (!normalizeHerdrSettings(document)) throw new Error("invalid settings shape");
    return document;
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return {};
    throw new Error(`Pi Herdr settings at ${path2} are invalid: ${safeError(error)}`);
  }
}
async function readSettingsDocument(path2) {
  const pathStats = await lstat(path2);
  if (pathStats.isSymbolicLink() || !pathStats.isFile()) {
    throw new Error("settings path is not a regular file");
  }
  if (pathStats.size > MAX_SETTINGS_BYTES) {
    throw new Error(`settings file exceeds ${MAX_SETTINGS_BYTES} bytes`);
  }
  const noFollow = constants.O_NOFOLLOW ?? 0;
  const handle = await open(path2, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0) | noFollow);
  try {
    const stats = await handle.stat();
    if (!stats.isFile() || stats.dev !== pathStats.dev || stats.ino !== pathStats.ino) {
      throw new Error("settings path changed while opening");
    }
    const buffer = Buffer.alloc(MAX_SETTINGS_BYTES + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const { bytesRead } = await handle.read(buffer, offset, buffer.length - offset, offset);
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    if (offset > MAX_SETTINGS_BYTES) {
      throw new Error(`settings file exceeds ${MAX_SETTINGS_BYTES} bytes`);
    }
    let contents;
    try {
      contents = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(buffer.subarray(0, offset));
    } catch {
      throw new Error("settings file is not valid UTF-8");
    }
    let parsed;
    try {
      parsed = JSON.parse(contents);
    } catch {
      throw new Error("invalid JSON");
    }
    if (!isRecord3(parsed)) throw new Error("settings document must be a JSON object");
    return parsed;
  } finally {
    await handle.close();
  }
}
async function publishSettings(path2, document, options) {
  const contents = `${JSON.stringify(document, null, 2)}
`;
  if (Buffer.byteLength(contents) > MAX_SETTINGS_BYTES) {
    throw new Error(`Pi Herdr settings document exceeds ${MAX_SETTINGS_BYTES} bytes.`);
  }
  const directory = dirname(path2);
  await mkdir(directory, { recursive: true });
  const temporaryPath = join(directory, `.${basename(path2)}.${process.pid}.${randomUUID()}.tmp`);
  try {
    await writeFile(temporaryPath, contents, { encoding: "utf8", flag: "wx", mode: 384 });
    await options.beforeRename?.(temporaryPath, path2);
    await rename(temporaryPath, path2);
  } catch (error) {
    await rm(temporaryPath, { force: true }).catch(() => void 0);
    throw error;
  }
}
function isRecord3(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isNodeError(error) {
  return error instanceof Error && "code" in error;
}
function safeError(error) {
  return error instanceof Error ? error.message : String(error);
}

// .pi/agent/extensions/pi-herdr/src/herdr-settings-controller.ts
function createHerdrSettingsController(pi, observer, options = {}) {
  const settingsPath = options.settingsPath ?? herdrSettingsPath();
  let generation = 0;
  let owner;
  let controller = new AbortController();
  let enabled = true;
  let changes = Promise.resolve();
  let menuOpen = false;
  const current = (expected) => expected === generation && !controller.signal.aborted;
  pi.registerCommand("herdr", {
    description: "Configure the Herdr agent widget",
    handler: async (args, ctx) => {
      if (args.trim()) throw new Error("/herdr does not accept arguments.");
      if (!ctx.hasUI || ctx.mode !== "tui" && ctx.mode !== "rpc") {
        throw new Error("/herdr requires TUI or RPC mode.");
      }
      if (!owner || ctx.sessionManager !== owner.sessionManager || menuOpen) return;
      const expected = generation;
      const signal = controller.signal;
      menuOpen = true;
      try {
        const [{ runMenu: runMenu2 }, { createHerdrMenu: createHerdrMenu2 }] = await Promise.all([
          Promise.resolve().then(() => (init_runtime(), runtime_exports)),
          Promise.resolve().then(() => (init_herdr_menu(), herdr_menu_exports))
        ]);
        if (!current(expected)) return;
        await runMenu2(
          ctx,
          createHerdrMenu2({
            settingsPath,
            isEnabled: () => enabled,
            toggle: (actionSignal) => {
              const result = changes.then(async () => {
                if (actionSignal.aborted || !current(expected) || !owner) return false;
                const previous = enabled;
                const actionOwner = owner;
                try {
                  enabled = !previous;
                  if (enabled && actionOwner.mode === "tui") observer.start(actionOwner);
                  else await observer.shutdown(actionOwner);
                  if (!current(expected)) return false;
                  await updateHerdrSettings({ widget: enabled }, { settingsPath });
                  return current(expected);
                } catch {
                  if (!current(expected)) return false;
                  enabled = previous;
                  try {
                    if (previous && actionOwner.mode === "tui") observer.start(actionOwner);
                    else await observer.shutdown(actionOwner);
                  } finally {
                    if (current(expected))
                      ctx.ui.notify(
                        "Herdr settings were not saved; the previous widget setting was restored. Check pi-herdr.json and its permissions.",
                        "warning"
                      );
                  }
                  return false;
                }
              });
              changes = result.then(
                () => void 0,
                () => void 0
              );
              return result;
            }
          }),
          {
            getState: () => void 0,
            signal,
            isCurrent: () => current(expected),
            onError: () => {
              if (current(expected)) ctx.ui.notify("The Herdr menu could not be displayed.", "error");
            }
          }
        );
      } finally {
        if (expected === generation) menuOpen = false;
      }
    }
  });
  return {
    async start(ctx) {
      const expected = ++generation;
      controller.abort();
      controller = new AbortController();
      menuOpen = false;
      const previous = owner;
      owner = ctx;
      if (previous) await observer.shutdown(previous);
      if (!current(expected)) return;
      await changes;
      if (!current(expected)) return;
      const loaded = await readHerdrSettings(settingsPath);
      if (!current(expected)) return;
      enabled = loaded.settings.widget;
      if (loaded.kind === "invalid" && ctx.hasUI)
        ctx.ui.notify(
          "Herdr ignored invalid pi-herdr.json settings and kept the widget enabled. Fix the file before saving.",
          "warning"
        );
      if (enabled && ctx.mode === "tui") observer.start(ctx);
    },
    async shutdown(ctx) {
      if (ctx.sessionManager !== owner?.sessionManager) return;
      generation += 1;
      controller.abort();
      owner = void 0;
      menuOpen = false;
      await Promise.all([observer.shutdown(ctx), changes]);
      await awaitHerdrSettingsWrites(settingsPath);
    }
  };
}

// .pi/agent/extensions/pi-herdr/src/herdr-agent-state.ts
var SOURCE = "herdr:pi";
var reportSeq = Date.now() * 1e3;
function nextReportSeq() {
  reportSeq += 1;
  return reportSeq;
}
function resolveSocketEndpoint(socketPath, platform = process.platform) {
  if (!socketPath || platform !== "win32") return socketPath ?? "";
  const normalized = socketPath.toLowerCase();
  if (normalized.startsWith("\\\\.\\pipe\\") || normalized.startsWith("\\\\?\\pipe\\")) {
    return socketPath;
  }
  return `\\\\.\\pipe\\${socketPath}`;
}
function readEnvironment(environment = process.env) {
  const socketPath = environment.HERDR_SOCKET_PATH;
  const paneId = environment.HERDR_PANE_ID;
  return {
    enabled: environment.HERDR_ENV === "1" && !!socketPath && !!paneId,
    paneId: paneId ?? "",
    socketEndpoint: resolveSocketEndpoint(socketPath)
  };
}
function createHerdrAgentStateExtension(options = {}) {
  const environment = options.environment ?? readEnvironment();
  const now = options.now ?? Date.now;
  const random = options.random ?? Math.random;
  const sendRequest = options.sendRequest ?? createBestEffortSender(environment.socketEndpoint);
  const widgetObserver = options.widgetObserver ?? createHerdrWidgetObserver({
    environment,
    now,
    random
  });
  return function herdrAgentState2(pi) {
    if (!environment.enabled) return;
    const widget = createHerdrSettingsController(pi, widgetObserver, options);
    let sessionGeneration = 0;
    let sessionController = new AbortController();
    let activeSession;
    let currentAgentSessionId;
    let currentAgentSessionPath;
    let agentActive = false;
    let blockedCount = 0;
    let blockedMessage;
    const blockedQuestions = /* @__PURE__ */ new Map();
    let lastState;
    let lastMessage;
    let rootSession = false;
    let queuedState;
    let drainTask;
    let queuedMetadata;
    let metadataDrainTask;
    let lastMetadataSnapshot;
    let metadataRefreshTimer;
    const sessionReportTasks = /* @__PURE__ */ new Set();
    let shutdownController;
    let shutdownSession;
    let shutdownTask;
    function requestId(kind) {
      const segment2 = kind ? `${kind}:` : "";
      return `${SOURCE}:${segment2}${now()}:${random().toString(36).slice(2)}`;
    }
    function updateSessionRef(ctx) {
      try {
        const file = ctx.sessionManager.getSessionFile();
        currentAgentSessionPath = typeof file === "string" && path.isAbsolute(file) ? file : void 0;
      } catch {
        currentAgentSessionPath = void 0;
      }
      try {
        const id = ctx.sessionManager.getSessionId();
        currentAgentSessionId = typeof id === "string" && id.length > 0 ? id : void 0;
      } catch {
        currentAgentSessionId = void 0;
      }
    }
    function currentSessionRef() {
      if (currentAgentSessionPath) return { agent_session_path: currentAgentSessionPath };
      if (currentAgentSessionId) return { agent_session_id: currentAgentSessionId };
      return void 0;
    }
    function withSessionRef(params) {
      return { ...params, ...currentSessionRef() };
    }
    async function safeSend(request, signal) {
      try {
        await sendRequest(request, signal);
      } catch {
      }
    }
    function reportSession(sessionStartSource) {
      const sessionRef = currentSessionRef();
      if (!sessionRef) return Promise.resolve();
      const task = safeSend(
        {
          id: requestId("session"),
          method: "pane.report_agent_session",
          params: {
            pane_id: environment.paneId,
            source: SOURCE,
            agent: "pi",
            seq: nextReportSeq(),
            session_start_source: sessionStartSource,
            ...sessionRef
          }
        },
        sessionController.signal
      );
      sessionReportTasks.add(task);
      void task.finally(() => sessionReportTasks.delete(task));
      return task;
    }
    function stateRequest(state) {
      return {
        id: requestId(),
        method: "pane.report_agent",
        params: withSessionRef({
          pane_id: environment.paneId,
          source: SOURCE,
          agent: "pi",
          state: state.state,
          message: state.message,
          seq: state.seq
        })
      };
    }
    function readMetadataSnapshot(ctx) {
      let session;
      let contextUsagePercent;
      try {
        session = pi.getSessionName();
      } catch {
      }
      try {
        contextUsagePercent = ctx.getContextUsage()?.percent;
      } catch {
      }
      return createHerdrMetadataSnapshot({
        model: ctx.model?.id,
        provider: ctx.model?.provider,
        thinking: ctx.thinkingLevel,
        session,
        contextUsagePercent
      });
    }
    function metadataRequest(metadata) {
      return createHerdrMetadataRequest({
        id: requestId(),
        paneId: environment.paneId,
        source: SOURCE,
        seq: metadata.seq,
        snapshot: metadata.snapshot
      });
    }
    async function drainStateQueue() {
      while (queuedState) {
        const next = queuedState;
        queuedState = void 0;
        if (!next.signal.aborted) await safeSend(stateRequest(next), next.signal);
      }
    }
    function queueState(state, message) {
      queuedState = {
        state,
        message,
        seq: nextReportSeq(),
        signal: sessionController.signal
      };
      if (drainTask) return;
      drainTask = drainStateQueue().finally(() => {
        drainTask = void 0;
        if (queuedState) queueState(queuedState.state, queuedState.message);
      });
    }
    async function drainMetadataQueue() {
      while (queuedMetadata) {
        const next = queuedMetadata;
        queuedMetadata = void 0;
        if (next.signal.aborted || next.generation !== sessionGeneration || !rootSession) {
          continue;
        }
        await safeSend(metadataRequest(next), next.signal);
      }
    }
    function startMetadataDrain() {
      if (metadataDrainTask) return;
      metadataDrainTask = drainMetadataQueue().finally(() => {
        metadataDrainTask = void 0;
        if (queuedMetadata) startMetadataDrain();
      });
    }
    function scheduleMetadataRefresh(generation) {
      if (metadataRefreshTimer) clearTimeout(metadataRefreshTimer);
      metadataRefreshTimer = setTimeout(() => {
        metadataRefreshTimer = void 0;
        if (generation !== sessionGeneration || sessionController.signal.aborted || !rootSession || !lastMetadataSnapshot) {
          return;
        }
        queueMetadata(lastMetadataSnapshot, true);
      }, HERDR_METADATA_REFRESH_MS);
      metadataRefreshTimer.unref?.();
    }
    function queueMetadata(snapshot, force = false) {
      if (!rootSession || sessionController.signal.aborted) return;
      if (!force && herdrMetadataSnapshotsEqual(lastMetadataSnapshot, snapshot)) return;
      lastMetadataSnapshot = snapshot;
      queuedMetadata = {
        snapshot,
        seq: nextReportSeq(),
        signal: sessionController.signal,
        generation: sessionGeneration
      };
      scheduleMetadataRefresh(sessionGeneration);
      startMetadataDrain();
    }
    function owns(ctx) {
      return rootSession && ctx.sessionManager === activeSession;
    }
    function publishMetadata(ctx) {
      if (!owns(ctx)) return;
      queueMetadata(readMetadataSnapshot(ctx));
    }
    function desiredState() {
      if (blockedQuestions.size > 0) {
        return { state: "blocked", message: [...blockedQuestions.values()].at(-1) };
      }
      if (blockedCount > 0) return { state: "blocked", message: blockedMessage };
      if (agentActive) return { state: "working" };
      return { state: "idle" };
    }
    function publishState(force = false) {
      const next = desiredState();
      if (!force && next.state === lastState && next.message === lastMessage) return;
      lastState = next.state;
      lastMessage = next.message;
      queueState(next.state, next.message);
    }
    pi.events.on("herdr:blocked", (data) => {
      if (!rootSession || sessionController.signal.aborted || !data?.id) return;
      if (data.sessionId !== currentAgentSessionId) return;
      if (data.active) blockedQuestions.set(data.id, data.label || "Waiting for an answer");
      else blockedQuestions.delete(data.id);
      publishState();
    });
    pi.on("ui_prompt_start", (event, ctx) => {
      if (!owns(ctx)) return;
      blockedCount += 1;
      blockedMessage = event.title?.trim() || event.kind;
      publishState();
    });
    pi.on("ui_prompt_end", (_event, ctx) => {
      if (!owns(ctx)) return;
      blockedCount = Math.max(0, blockedCount - 1);
      if (blockedCount === 0) blockedMessage = void 0;
      publishState();
    });
    pi.on("session_start", async (event, ctx) => {
      const generation = ++sessionGeneration;
      const replaced = new DOMException("Herdr session replaced", "AbortError");
      sessionController.abort(replaced);
      shutdownController?.abort(replaced);
      shutdownController = void 0;
      shutdownTask = void 0;
      shutdownSession = void 0;
      if (metadataRefreshTimer) clearTimeout(metadataRefreshTimer);
      metadataRefreshTimer = void 0;
      queuedMetadata = void 0;
      lastMetadataSnapshot = void 0;
      sessionController = new AbortController();
      activeSession = ctx.sessionManager;
      rootSession = ctx.mode === "tui";
      const widgetStart = widget.start(ctx);
      agentActive = false;
      blockedCount = 0;
      blockedMessage = void 0;
      blockedQuestions.clear();
      lastState = void 0;
      lastMessage = void 0;
      if (!rootSession) {
        await widgetStart;
        return;
      }
      updateSessionRef(ctx);
      const sessionReport = reportSession(event.reason);
      publishMetadata(ctx);
      await Promise.all([sessionReport, widgetStart]);
      if (generation !== sessionGeneration || activeSession !== ctx.sessionManager || sessionController.signal.aborted || !rootSession) {
        return;
      }
      agentActive = !ctx.isIdle();
      publishState(true);
    });
    pi.on("agent_start", (_event, ctx) => {
      if (!owns(ctx)) return;
      updateSessionRef(ctx);
      void reportSession();
      agentActive = true;
      publishState();
    });
    pi.on("agent_settled", (_event, ctx) => {
      if (!owns(ctx)) return;
      publishMetadata(ctx);
      if (!ctx.isIdle()) return;
      agentActive = false;
      publishState();
    });
    pi.on("session_info_changed", (_event, ctx) => publishMetadata(ctx));
    pi.on("model_select", (_event, ctx) => publishMetadata(ctx));
    pi.on("thinking_level_select", (_event, ctx) => publishMetadata(ctx));
    pi.on("session_compact", (_event, ctx) => publishMetadata(ctx));
    pi.on("session_shutdown", async (_event, ctx) => {
      if (ctx.sessionManager !== activeSession) {
        await Promise.allSettled([widget.shutdown(ctx)]);
        return;
      }
      if (shutdownTask && shutdownSession === ctx.sessionManager) {
        await shutdownTask;
        return;
      }
      const session = ctx.sessionManager;
      const task = (async () => {
        const shouldClearMetadata = rootSession;
        const shutdownGeneration = ++sessionGeneration;
        rootSession = false;
        if (metadataRefreshTimer) clearTimeout(metadataRefreshTimer);
        metadataRefreshTimer = void 0;
        sessionController.abort(new DOMException("Herdr session shut down", "AbortError"));
        queuedState = void 0;
        queuedMetadata = void 0;
        await Promise.allSettled([...sessionReportTasks, drainTask, metadataDrainTask, widget.shutdown(ctx)]);
        const stillOwnsShutdown = () => shutdownGeneration === sessionGeneration && activeSession === session && !rootSession;
        if (shouldClearMetadata && stillOwnsShutdown()) {
          const controller = new AbortController();
          shutdownController = controller;
          try {
            await safeSend(
              createHerdrMetadataRequest({
                id: requestId(),
                paneId: environment.paneId,
                source: SOURCE,
                seq: nextReportSeq(),
                snapshot: createHerdrMetadataClearSnapshot()
              }),
              controller.signal
            );
          } finally {
            if (shutdownController === controller) shutdownController = void 0;
          }
        }
        if (!stillOwnsShutdown()) {
          return;
        }
        lastMetadataSnapshot = void 0;
        currentAgentSessionId = void 0;
        currentAgentSessionPath = void 0;
        activeSession = void 0;
      })();
      shutdownSession = session;
      shutdownTask = task;
      await task;
      if (shutdownTask === task) {
        shutdownTask = void 0;
        shutdownSession = void 0;
      }
    });
  };
}
function herdrAgentState(pi) {
  createHerdrAgentStateExtension()(pi);
}
export {
  herdrAgentState as default
};
