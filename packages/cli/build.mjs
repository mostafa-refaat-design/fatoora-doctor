import { build } from 'esbuild';
import { chmodSync, readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
await build({ entryPoints: [here + 'src/index.ts'], outfile: here + 'dist/fatoora.js', bundle: true, platform: 'node', format: 'esm', target: 'node18', minify: false });
chmodSync(here + 'dist/fatoora.js', 0o755);
console.log('cli built', Math.round(readFileSync(here + 'dist/fatoora.js').length / 1024) + ' KB');
