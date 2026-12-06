import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { realpath } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isServable, contentType, gameRoot } from "../serve-paths.js";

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

test("a game folder at a drive or filesystem root is servable", () => {
  const top = resolve("/");
  assert.equal(isServable(top, join(top, "index.html")), true);
  assert.equal(isServable(top, join(top, ".git", "HEAD")), false);
});

// The server compares its root with each file's realpath(), so the root must
// resolve names the same way, including Windows short names like ADVENT~1.
const here = resolve(".");
const shortHere =
  process.platform === "win32"
    ? execFileSync("cmd", ["/c", `for %I in ("${here}") do @echo %~sI`], {
        windowsVerbatimArguments: true,
      })
        .toString()
        .trim()
    : here;

test(
  "the game root matches realpath() even when started from a short path",
  { skip: shortHere === here && "no short name for this folder" },
  async () => {
    const url = pathToFileURL(join(shortHere, "serve.js"));
    assert.equal(gameRoot(url), await realpath(here));
  },
);
