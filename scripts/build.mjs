import { cp, mkdir, rm, lstat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.join(root, "dist");
if (existsSync(output) && (await lstat(output)).isSymbolicLink())
  throw new Error("Refusing to overwrite a symlinked build directory.");
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(path.join(root, "index.html"), path.join(output, "index.html"));
for (const directory of ["mailforge", "phone-validator", "shared"]) {
  await cp(path.join(root, directory), path.join(output, directory), {
    recursive: true,
  });
}
for (const item of [
  "index.html",
  "movies.js",
  "series.js",
  "js",
  "styles",
  "assets",
]) {
  await cp(
    path.join(root, "moviesearch", item),
    path.join(output, "moviesearch", item),
    { recursive: true },
  );
}
console.log(
  "Built all three tools from current source; server code and credentials excluded from public output.",
);
