import { cp, mkdir, readFile, rm, lstat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist');
if (existsSync(output) && (await lstat(output)).isSymbolicLink()) throw new Error('Refusing to overwrite a symlinked build directory.');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of ['index.html', 'mailforge/index.html', 'phone-validator/index.html']) {
  // Keep unrelated committed tools in local builds without restoring the user's deleted working files.
  const source = path.join(root, file);
  const content = existsSync(source) ? await readFile(source) : execFileSync('git', ['show', `HEAD:${file}`], { cwd: root });
  await mkdir(path.dirname(path.join(output, file)), { recursive: true });
  await writeFile(path.join(output, file), content);
}
for (const item of ['index.html', 'movies.js', 'series.js', 'js', 'styles', 'assets']) {
  await cp(path.join(root, 'moviesearch', item), path.join(output, 'moviesearch', item), { recursive: true });
}
console.log('Built public pages; server functions, PHP, credentials and repository metadata excluded from static output.');
