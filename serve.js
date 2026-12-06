// A tiny static file server for playing the game locally: `npm start`.
// ES modules don't load from file://, so the page needs to be served.

import { createServer } from "node:http";
import { readFile, realpath } from "node:fs/promises";
import { realpathSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isServable, contentType } from "./serve-paths.js";

// .native expands Windows short names (ADVENT~1) the same way realpath()
// below does, so the two paths can be compared.
const root = realpathSync.native(
  resolve(fileURLToPath(new URL(".", import.meta.url))),
);
const port = Number(process.env.PORT) || 8080;

createServer(async (req, res) => {
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    res.writeHead(400).end("Bad request");
    return;
  }
  // Never serve dotfiles or dot-folders such as .git or .claude.
  if (path.split(/[\\/]/).some((part) => part.startsWith("."))) {
    res.writeHead(404).end("Not found");
    return;
  }
  if (path.endsWith("/")) path += "index.html";
  const file = resolve(join(root, path));
  if (file !== root && !file.startsWith(root + sep)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  try {
    // Check the real path too: on Windows a short name such as GIT~1 opens
    // .git without any segment of the request starting with a dot.
    const real = await realpath(file);
    if (!isServable(root, real)) {
      res.writeHead(404).end("Not found");
      return;
    }
    const body = await readFile(real);
    res.writeHead(200, { "Content-Type": contentType(real) });
    res.end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`Adventure game running at http://localhost:${port}`);
});
