// Tiny translation layer: the frontend has no bundler, so this is plain ES
// modules plus the JSON catalogs in `locales/`. To add a language, see
// `locales/README.md`.

/** Selectable languages. `label` is shown in its own language, so it is never translated. */
export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "zh-CN", label: "简体中文" },
  { code: "id", label: "Bahasa Indonesia" },
];
const FALLBACK = "en";

let catalogs = { [FALLBACK]: {} };
let current = FALLBACK;
let backendPatterns = [];

/** Flattens `{ a: { b: "x" } }` into `{ "a.b": "x" }`. */
export function flatten(tree, prefix = "", out = {}) {
  for (const [key, value] of Object.entries(tree)) {
    if (typeof value === "string") out[prefix + key] = value;
    else flatten(value, `${prefix}${key}.`, out);
  }
  return out;
}

/** Maps a stored preference ("auto" or a language code) to a language we ship. */
export function resolveLanguage(preference, systemLanguages = []) {
  if (LANGUAGES.some((l) => l.code === preference)) return preference;
  // Only the user's first (primary) system language counts for "auto".
  const primary = String(systemLanguages[0] ?? "").toLowerCase();
  // Traditional Chinese readers are better served by English than by
  // Simplified Chinese until a zh-TW catalog exists.
  if (/^zh\b(?!.*(hant|tw|hk|mo))/.test(primary)) return "zh-CN";
  // "in" is the code older Android WebViews report for Indonesian.
  if (/^(id|in)\b/.test(primary)) return "id";
  return FALLBACK;
}

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The Rust side reports errors as English sentences. Every `backend.*` entry
 * in en.json is one of those sentences with `{placeholders}` for the variable
 * parts, so it doubles as the pattern that recognizes it.
 */
function compileBackendPatterns(english) {
  return Object.entries(english)
    .filter(([key]) => key.startsWith("backend."))
    .map(([key, template]) => {
      const names = [];
      const parts = template.split(/\{(\w+)\}/);
      const source = parts
        .map((part, i) => {
          if (i % 2 === 0) return escapeRegExp(part);
          names.push(part);
          return "([\\s\\S]*?)";
        })
        .join("");
      const literalLength = parts.filter((_, i) => i % 2 === 0).join("").length;
      return { key, names, regex: new RegExp(`^${source}$`), literalLength };
    })
    .sort((a, b) => b.literalLength - a.literalLength); // most specific first
}

/** Installs the catalogs (nested objects keyed by language code). */
export function setCatalogs(trees) {
  catalogs = Object.fromEntries(Object.entries(trees).map(([code, tree]) => [code, flatten(tree)]));
  backendPatterns = compileBackendPatterns(catalogs[FALLBACK] ?? {});
}

export async function loadCatalogs() {
  const entries = await Promise.all(
    LANGUAGES.map(async ({ code }) => {
      try {
        const response = await fetch(`locales/${code}.json`);
        return [code, await response.json()];
      } catch (err) {
        console.error(`could not load locale ${code}`, err);
        return [code, {}];
      }
    }),
  );
  setCatalogs(Object.fromEntries(entries));
}

export function setLanguage(code) {
  current = catalogs[code] ? code : FALLBACK;
  return current;
}

/** Looks `key` up in the current language, then English, then returns the key itself. */
export function t(key, params = {}) {
  const template = catalogs[current]?.[key] ?? catalogs[FALLBACK]?.[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

export function hasKey(key) {
  return Boolean(catalogs[current]?.[key] ?? catalogs[FALLBACK]?.[key]);
}

/** Translates a backend error message; unrecognized ones are returned unchanged. */
export function localizeError(error) {
  const message = String(error?.message ?? error);
  for (const { key, names, regex } of backendPatterns) {
    const match = regex.exec(message);
    if (!match) continue;
    // A captured part may itself be a known message ("...failed: <cause>").
    const params = Object.fromEntries(names.map((name, i) => [name, localizeError(match[i + 1])]));
    return t(key, params);
  }
  return message;
}

/**
 * Sets an element's text from a function, and remembers it so a later
 * language change can redraw it (status line, badges, batch rows, ...).
 */
export function bindText(el, render) {
  el._i18nRender = render;
  el.setAttribute("data-i18n-bound", "");
  el.textContent = render();
}

const ATTRIBUTES = [
  ["data-i18n-title", "title"],
  ["data-i18n-aria-label", "aria-label"],
  ["data-i18n-alt", "alt"],
];

/**
 * Translates everything marked up with `data-i18n*`. An element with
 * `data-slot` children keeps them, placed wherever the translation has the
 * matching `{slot}` (for inline `<kbd>`/`<code>`).
 */
export function applyTranslations(root = document) {
  for (const el of root.querySelectorAll("[data-i18n]")) {
    const text = t(el.dataset.i18n);
    const slots = [...el.children].filter((child) => child.dataset.slot);
    if (slots.length === 0) {
      el.textContent = text;
      continue;
    }
    const nodes = text.split(/\{(\w+)\}/).map((part, i) => {
      if (i % 2 === 0) return document.createTextNode(part);
      return slots.find((s) => s.dataset.slot === part) ?? document.createTextNode(`{${part}}`);
    });
    el.replaceChildren(...nodes);
  }
  for (const [data, attribute] of ATTRIBUTES) {
    for (const el of root.querySelectorAll(`[${data}]`)) {
      el.setAttribute(attribute, t(el.getAttribute(data)));
    }
  }
  for (const el of root.querySelectorAll("[data-i18n-bound]")) {
    el.textContent = el._i18nRender();
  }
  if (root === document) document.documentElement.lang = current;
}
