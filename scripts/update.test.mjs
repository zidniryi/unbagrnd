import assert from "node:assert/strict";
import { test } from "node:test";

import { findUpdate, isNewer } from "../src/update.js";

const release = (tag) => async () => ({
  ok: true,
  json: async () => ({ tag_name: tag, html_url: "https://example.test/release" }),
});

test("compares versions by number, not by text", () => {
  assert.ok(isNewer("v0.10.0", "0.9.9"));
  assert.ok(!isNewer("v0.7.0", "0.7.0"));
  assert.ok(!isNewer("0.6.9", "0.7.0"));
});

test("reports only a newer release, and stays quiet on errors", async () => {
  assert.deepEqual(await findUpdate("0.7.0", release("v0.8.0")), {
    version: "0.8.0",
    url: "https://example.test/release",
  });
  assert.equal(await findUpdate("0.7.0", release("v0.7.0")), null);
  assert.equal(await findUpdate("0.7.0", async () => ({ ok: false })), null);
  assert.equal(await findUpdate("0.7.0", async () => { throw new Error("offline"); }), null);
});
