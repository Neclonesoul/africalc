import { access, readFile, stat } from 'node:fs/promises';

const required = ['index.html', 'app.webmanifest', 'sw.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
for (const path of required) await access(new URL(`../dist/${path}`, import.meta.url));

const manifest = JSON.parse(await readFile(new URL('../dist/app.webmanifest', import.meta.url), 'utf8'));
if (manifest.name !== 'AFRICALC — Computation System' || manifest.display !== 'standalone' || manifest.icons.length < 3) throw new Error('PWA manifest contract failed');
for (const icon of manifest.icons) {
  const file = new URL(`../dist${icon.src}`, import.meta.url);
  if ((await stat(file)).size < 1000) throw new Error(`PWA icon is invalid: ${icon.src}`);
}

const index = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
const assets = [...index.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
if (assets.length < 2) throw new Error('Production HTML is missing bundled assets');
const sw = await readFile(new URL('../dist/sw.js', import.meta.url), 'utf8');
for (const asset of assets) if (!sw.includes(JSON.stringify(asset))) throw new Error(`Offline precache omits ${asset}`);
if (/const GENERATED_ASSETS = \[\];/.test(sw)) throw new Error('Service-worker asset generation did not run');
console.log(`Build audit passed: manifest, icons and ${assets.length} bundled assets are offline-addressable.`);
