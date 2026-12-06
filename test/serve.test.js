import { test } from "node:test";
import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { isServable, contentType } from "../serve-paths.js";

const root = resolve("/game");

test("files inside the game folder are servable", () => {
  assert.equal(isServable(root, join(root, "index.html")), true);
  assert.equal(isServable(root, join(root, "js", "main.js")), true);
});

test("dotfiles and dot-folders are not servable", () => {
  assert.equal(isServable(root, join(root, ".git", "HEAD")), false);
  assert.equal(isServable(root, join(root, ".gitignore")), false);
  assert.equal(isServable(root, join(root, "js", ".secret")), false);
});

test("files outside the game folder, or the folder itself, are not servable", () => {
  assert.equal(isServable(root, resolve("/elsewhere/file.js")), false);
  assert.equal(isServable(root, resolve(root, "..", "game2", "x.js")), false);
  assert.equal(isServable(root, root), false);
});

test("content type ignores case and falls back to binary", () => {
  assert.equal(contentType("INDEX.HTML"), "text/html; charset=utf-8");
  assert.equal(contentType("art.webp"), "image/webp");
  assert.equal(contentType("notes.xyz"), "application/octet-stream");
});
