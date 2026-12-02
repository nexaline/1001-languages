// Makes www/voices/catalog.json from Piper's voices.json.
// Usage: node scripts/voices-catalog.mjs voices.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const src = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const mirror = readFileSync('voices/mirror.txt', 'utf8').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
const mirrored = (key) => mirror.some((m) => (m.endsWith('*') ? key.startsWith(m.slice(0, -1)) : key === m));
// Indian languages are not offered in this app.
const SKIP = /^(hi|bn|ml|te|ta|mr|gu|kn|pa|or|as|sa)_/;

const out = Object.values(src)
  .filter((v) => !SKIP.test(v.key))
  .map((v) => {
    const onnx = Object.keys(v.files).find((f) => f.endsWith('.onnx'));
    return { key: v.key, lang: v.language.code, name: v.name, quality: v.quality, size: v.files[onnx]?.size_bytes || 0, path: onnx, mirrored: mirrored(v.key) };
  })
  .sort((a, b) => a.key.localeCompare(b.key));

mkdirSync('www/voices', { recursive: true });
writeFileSync('www/voices/catalog.json', JSON.stringify(out));
writeFileSync('voices-to-mirror.txt', out.filter((v) => v.mirrored).map((v) => `${v.key} ${v.path}`).join('\n') + '\n');
console.log(`${out.length} voices, ${out.filter((v) => v.mirrored).length} mirrored`);
