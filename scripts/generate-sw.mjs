import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const root = new URL('../dist/', import.meta.url);
const swPath = new URL('sw.js', root);

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path)); else files.push(path);
  }
  return files;
}

const rootPath = root.pathname;
const assets = (await walk(rootPath))
  .filter((file) => !file.endsWith('/sw.js') && !file.endsWith('.map'))
  .map((file) => `/${relative(rootPath, file).split(sep).join('/')}`)
  .sort();
const source = await readFile(swPath, 'utf8');
if (!source.includes('const GENERATED_ASSETS = [];')) throw new Error('Service-worker generation marker is missing');
await writeFile(swPath, source.replace('const GENERATED_ASSETS = [];', `const GENERATED_ASSETS = ${JSON.stringify(assets)};`));
console.log(`Service worker precaches ${assets.length} production assets.`);
