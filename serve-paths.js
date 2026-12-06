// Path rules for serve.js, kept apart so they can be tested without
// starting a server.

import { extname, isAbsolute, relative, sep } from "node:path";

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json",
};

// True when `real` (a resolved real path) is a file inside `root` (also a
// real path) and no part of it below `root` starts with a dot, so .git and
// .claude are never served.
export function isServable(root, real) {
  const rel = relative(root, real);
  if (rel === "" || isAbsolute(rel)) return false;
  return !rel.split(sep).some((part) => part.startsWith("."));
}

export function contentType(file) {
  return types[extname(file).toLowerCase()] ?? "application/octet-stream";
}
