// Desktop keyboard shortcuts. `matchShortcut` only decides what a key press
// means on the current screen; main.js carries it out.

/**
 * `ctx.overlay` is the dialog or editor on top ("help", "settings", "refine",
 * "background" or null). `ctx.typing` is true while a text field or a select
 * has focus. Returns an action name, or null to leave the key alone.
 */
export function matchShortcut(event, ctx, isMac) {
  if (event.altKey || event.isComposing) return null;
  const mod = isMac ? event.metaKey : event.ctrlKey;
  if (!mod && (isMac ? event.ctrlKey : event.metaKey)) return null;
  const key = event.key.toLowerCase();
  const { overlay, typing } = ctx;

  if (key === "escape") return overlay ? "close" : null;
  if (mod && key === "/") return "help";
  if (overlay === "help") return null;
  if (mod && key === ",") return "settings";
  if (overlay === "settings") return null;

  if (mod) {
    if (key === "s") return "save";
    if (overlay === "refine") {
      if (key === "z") return event.shiftKey ? "redo" : "undo";
      if (key === "y" && !isMac) return "redo";
      return null;
    }
    if (key === "c") return typing || event.shiftKey ? null : "copy";
    if (overlay) return null;
    if (key === "o") return event.shiftKey ? "openFolder" : "open";
    if (key === "n") return "another";
    if (key === "1") return "tabSingle";
    if (key === "2") return "tabBatch";
    return null;
  }

  if (typing) return null;
  if (key === "?") return "help";
  if (overlay === "refine") {
    if (key === "e") return "erase";
    if (key === "r") return "restore";
    if (key === "[") return "brushSmaller";
    if (key === "]") return "brushLarger";
    return null;
  }
  if (overlay) return null;
  if (key === "r") return "refine";
  if (key === "b") return "background";
  return null;
}

/** The rows of the shortcut help: [keys, locale key]. */
export function shortcutList(isMac) {
  const mod = isMac ? "⌘" : "Ctrl+";
  const shift = isMac ? "⇧⌘" : "Ctrl+Shift+";
  return [
    [`${mod}O`, "shortcuts.open"],
    [`${shift}O`, "shortcuts.openFolder"],
    [`${mod}V`, "shortcuts.paste"],
    [`${mod}C`, "shortcuts.copy"],
    [`${mod}S`, "shortcuts.save"],
    [`${mod}N`, "shortcuts.another"],
    [`${mod}1 / ${mod}2`, "shortcuts.tabs"],
    ["R", "shortcuts.refine"],
    ["B", "shortcuts.background"],
    ["E / R", "shortcuts.brushMode"],
    ["[ / ]", "shortcuts.brushSize"],
    [`${mod}Z`, "shortcuts.undo"],
    [isMac ? "⇧⌘Z" : "Ctrl+Shift+Z / Ctrl+Y", "shortcuts.redo"],
    ["Esc", "shortcuts.close"],
    [`${mod}, `.trim(), "shortcuts.settings"],
    [`? / ${mod}/`, "shortcuts.help"],
  ];
}
