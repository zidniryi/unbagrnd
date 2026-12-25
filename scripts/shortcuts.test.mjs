import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { matchShortcut, shortcutList } from "../src/shortcuts.js";

const press = (key, mods = {}) => ({ key, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...mods });
const screen = (overlay = null, typing = false) => ({ overlay, typing });

test("undo and redo work while refining, on both platforms", () => {
  assert.equal(matchShortcut(press("z", { metaKey: true }), screen("refine"), true), "undo");
  assert.equal(matchShortcut(press("Z", { metaKey: true, shiftKey: true }), screen("refine"), true), "redo");
  assert.equal(matchShortcut(press("z", { ctrlKey: true }), screen("refine"), false), "undo");
  assert.equal(matchShortcut(press("y", { ctrlKey: true }), screen("refine"), false), "redo");
  assert.equal(matchShortcut(press("z", { metaKey: true }), screen(), true), null);
});

test("the platform's own modifier is required", () => {
  assert.equal(matchShortcut(press("o", { ctrlKey: true }), screen(), true), null);
  assert.equal(matchShortcut(press("o", { metaKey: true }), screen(), false), null);
  assert.equal(matchShortcut(press("o", { ctrlKey: true, shiftKey: true }), screen(), false), "openFolder");
});

test("single letters depend on the screen and never fire while typing", () => {
  assert.equal(matchShortcut(press("r"), screen(), true), "refine");
  assert.equal(matchShortcut(press("r"), screen("refine"), true), "restore");
  assert.equal(matchShortcut(press("r"), screen(null, true), true), null);
  assert.equal(matchShortcut(press("b"), screen("settings"), true), null);
});

test("escape only closes something that is open", () => {
  assert.equal(matchShortcut(press("Escape"), screen(), true), null);
  assert.equal(matchShortcut(press("Escape"), screen("background"), true), "close");
});

test("every help row has a translation in every language", () => {
  for (const lang of ["en", "zh-CN", "id"]) {
    const catalog = JSON.parse(readFileSync(new URL(`../src/locales/${lang}.json`, import.meta.url)));
    for (const [, key] of shortcutList(true)) {
      assert.ok(key.split(".").reduce((node, part) => node?.[part], catalog), `${lang}: ${key}`);
    }
  }
});
