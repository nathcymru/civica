// Rebuilds docs/icon-library/mdi-paths.json from an unpacked @mdi/svg package.
// The icon set is hosted in this repository so documentation pages never load
// icons from a CDN. Usage: node docs/scripts/sync-mdi.mjs <path to unpacked package>
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageDir = process.argv[2];
if (!packageDir) throw new Error('Pass the path to the unpacked @mdi/svg package');
const target = resolve(dirname(fileURLToPath(import.meta.url)), '../icon-library/mdi-paths.json');
const version = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8')).version;
const icons = {};
for (const file of readdirSync(join(packageDir, 'svg')).sort()) {
  const svg = readFileSync(join(packageDir, 'svg', file), 'utf8');
  const path = svg.match(/ d="([^"]+)"/);
  if (!path) throw new Error(`No path in ${file}`);
  icons[file.replace(/\.svg$/, '')] = path[1];
}
writeFileSync(target, JSON.stringify({ source: '@mdi/svg', version, licence: 'Apache-2.0', icons }) + '\n');
console.log(`${Object.keys(icons).length} icons from @mdi/svg ${version}`);
