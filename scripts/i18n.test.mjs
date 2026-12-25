// Run with `npm test`. Checks the locale catalogs against each other, the
// markup, the frontend code and the Rust error messages.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

import { LANGUAGES, flatten, localizeError, resolveLanguage, setCatalogs, setLanguage } from "../src/i18n.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const trees = Object.fromEntries(LANGUAGES.map(({ code }) => [code, JSON.parse(read(`src/locales/${code}.json`))]));
const en = flatten(trees.en);
const placeholders = (s) => (s.match(/\{\w+\}/g) ?? []).sort();

test("every catalog has the same keys and placeholders as English", () => {
  for (const [code, tree] of Object.entries(trees)) {
    const flat = flatten(tree);
    assert.deepEqual(Object.keys(flat).sort(), Object.keys(en).sort(), code);
    for (const key of Object.keys(en)) {
      assert.deepEqual(placeholders(flat[key]), placeholders(en[key]), `${code}: ${key}`);
    }
  }
});

test("keys used by the markup and the code exist", () => {
  const html = [...read("src/index.html").matchAll(/data-i18n(?:-title|-aria-label|-alt)?="([^"]+)"/g)];
  // Any literal that starts with a catalog group is a key.
  const groups = Object.keys(trees.en).join("|");
  const js = [...read("src/main.js").matchAll(new RegExp(`"((?:${groups})\\.[\\w.]+)"`, "g"))];
  assert.ok(html.length > 50 && js.length > 50);
  for (const [, key] of [...html, ...js]) assert.ok(key in en, key);
});

test("backend messages still match the Rust source", () => {
  const rust = ["src-tauri/src", "core/src"]
    .flatMap((dir) => readdirSync(new URL(`../${dir}`, import.meta.url)).map((f) => read(`${dir}/${f}`)))
    .join("\n")
    .replace(/\\\n\s*/g, "") // join `\`-continued string literals
    .replaceAll('\\"', '"');
  for (const [key, message] of Object.entries(en)) {
    if (!key.startsWith("backend.")) continue;
    for (const literal of message.split(/\{\w+\}/)) assert.ok(rust.includes(literal), `${key}: ${literal}`);
  }
});

test("auto follows the primary system language", () => {
  assert.equal(resolveLanguage("auto", ["zh-CN", "en"]), "zh-CN");
  assert.equal(resolveLanguage("auto", ["zh"]), "zh-CN");
  assert.equal(resolveLanguage("auto", ["zh-Hans-SG"]), "zh-CN");
  assert.equal(resolveLanguage("auto", ["zh-TW"]), "en");
  assert.equal(resolveLanguage("auto", ["id-ID", "zh-CN"]), "id");
  assert.equal(resolveLanguage("auto", ["in-ID"]), "id");
  assert.equal(resolveLanguage("auto", ["fr-FR"]), "en");
  assert.equal(resolveLanguage("auto", []), "en");
  assert.equal(resolveLanguage("en", ["zh-CN"]), "en");
  assert.equal(resolveLanguage("zh-CN", ["en"]), "zh-CN");
});

test("backend errors are translated, including nested causes", () => {
  setCatalogs(trees);
  setLanguage("zh-CN");
  assert.equal(localizeError("nothing to undo"), "没有可撤销的操作");
  assert.equal(localizeError("model download failed: server returned HTTP 404"), "模型下载失败：服务器返回 HTTP 404");
  assert.equal(localizeError("background task failed: inference failed: boom"), "后台任务失败：推理失败：boom");
  assert.equal(localizeError('invalid color "#zz" (expected #rrggbb)'), "无效的颜色“#zz”（应为 #rrggbb）");
  assert.equal(localizeError("something new"), "something new");
});
