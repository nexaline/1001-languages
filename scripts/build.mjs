// Builds the web part of 1001 Languages into www/.
// Usage: node scripts/build.mjs [--version 0.1.23]
import { build } from 'esbuild';
import { cpSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const vIdx = args.indexOf('--version');
const version = vIdx >= 0 ? args[vIdx + 1] : (process.env.APP_VERSION || '0.1.0-dev');
const repo = process.env.GITHUB_REPOSITORY || 'nexaline/1001-languages';
const nm = 'node_modules';

mkdirSync('www/vendor', { recursive: true });
mkdirSync('www/ort', { recursive: true });
mkdirSync('www/piper', { recursive: true });
mkdirSync('www/fonts', { recursive: true });

await build({
  entryPoints: { app: 'src/main.js', 'nllb-worker': 'src/nllb-worker.js' },
  bundle: true,
  format: 'esm',
  target: ['chrome100'],
  outdir: 'www',
  minify: true,
  sourcemap: false,
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __REPO__: JSON.stringify(repo),
  },
  external: ['fs', 'path', 'crypto', 'worker_threads'],
  logLevel: 'info',
});

// Third-party runtime files that are loaded by URL at run time.
cpSync(join(nm, 'pdfjs-dist/build/pdf.worker.min.mjs'), 'www/vendor/pdf.worker.min.mjs');
cpSync(join(nm, 'onnxruntime-web/dist/ort-wasm-simd-threaded.wasm'), 'www/ort/ort-wasm-simd-threaded.wasm');
cpSync(join(nm, 'onnxruntime-web/dist/ort-wasm-simd-threaded.mjs'), 'www/ort/ort-wasm-simd-threaded.mjs');
for (const f of ['piper_phonemize.wasm', 'piper_phonemize.data']) {
  cpSync(join(nm, '@diffusionstudio/piper-wasm/build', f), join('www/piper', f));
}
for (const w of ['Regular', 'Medium', 'Bold', 'ExtraBold']) {
  cpSync(join(nm, `vazirmatn/fonts/webfonts/Vazirmatn-${w}.woff2`), `www/fonts/Vazirmatn-${w}.woff2`);
}
for (const w of ['400', '600', '700']) {
  cpSync(join(nm, `@fontsource/montserrat/files/montserrat-latin-${w}-normal.woff2`), `www/fonts/montserrat-${w}.woff2`);
}

writeFileSync('www/version.json', JSON.stringify({ version, repo, built: new Date().toISOString() }, null, 2));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
console.log(`Built ${pkg.name} web ${version}`);
