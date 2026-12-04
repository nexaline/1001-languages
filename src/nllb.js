// Offline AI translator: Meta's NLLB-200 (600M, 200 languages incl. Persian), on the phone.
// Downloaded once from our GitHub release (Hugging Face as a backup). License: CC-BY-NC 4.0.
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { FileTransfer } from '@capacitor/file-transfer';

const REPO = __REPO__;
const GH = `https://github.com/${REPO}/releases/download/models-v1`;
const HF = 'https://huggingface.co/Xenova/nllb-200-distilled-600M/resolve/main';

// [path on the phone, name in our release, Hugging Face path]
const FILES = [
  ['nllb/config.json', 'nllb600m--config.json', 'config.json'],
  ['nllb/generation_config.json', 'nllb600m--generation_config.json', 'generation_config.json'],
  ['nllb/tokenizer_config.json', 'nllb600m--tokenizer_config.json', 'tokenizer_config.json'],
  ['nllb/special_tokens_map.json', 'nllb600m--special_tokens_map.json', 'special_tokens_map.json'],
  ['nllb/tokenizer.json', 'nllb600m--tokenizer.json', 'tokenizer.json'],
  ['ort/ort-wasm-simd-threaded.asyncify.mjs', 'tfrt--ort-wasm-simd-threaded.asyncify.mjs', null],
  ['ort/ort-wasm-simd-threaded.asyncify.wasm', 'tfrt--ort-wasm-simd-threaded.asyncify.wasm', null],
  ['nllb/onnx/encoder_model_quantized.onnx', 'nllb600m--onnx-encoder_model_quantized.onnx', 'onnx/encoder_model_quantized.onnx'],
  ['nllb/onnx/decoder_model_merged_quantized.onnx', 'nllb600m--onnx-decoder_model_merged_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx'],
];
export const SIZE_MB = 900;

// App language code -> NLLB code.
const CODES = { fa: 'pes_Arab', en: 'eng_Latn', ar: 'arb_Arab', fr: 'fra_Latn', es: 'spa_Latn', de: 'deu_Latn', it: 'ita_Latn', pt: 'por_Latn', 'pt-BR': 'por_Latn', ru: 'rus_Cyrl', tr: 'tur_Latn', az: 'azj_Latn', zh: 'zho_Hans', 'zh-TW': 'zho_Hant', yue: 'yue_Hant', ja: 'jpn_Jpan', ko: 'kor_Hang', ur: 'urd_Arab', ps: 'pbt_Arab', ku: 'ckb_Arab', tg: 'tgk_Cyrl', he: 'heb_Hebr', hy: 'hye_Armn', ka: 'kat_Geor', uz: 'uzn_Latn', kk: 'kaz_Cyrl', tk: 'tuk_Latn', pl: 'pol_Latn', uk: 'ukr_Cyrl', nl: 'nld_Latn', sv: 'swe_Latn', no: 'nob_Latn', da: 'dan_Latn', fi: 'fin_Latn', is: 'isl_Latn', el: 'ell_Grek', cs: 'ces_Latn', sk: 'slk_Latn', hu: 'hun_Latn', ro: 'ron_Latn', bg: 'bul_Cyrl', sr: 'srp_Cyrl', hr: 'hrv_Latn', bs: 'bos_Latn', sl: 'slv_Latn', mk: 'mkd_Cyrl', sq: 'als_Latn', lt: 'lit_Latn', lv: 'lvs_Latn', et: 'est_Latn', ca: 'cat_Latn', eu: 'eus_Latn', gl: 'glg_Latn', ga: 'gle_Latn', cy: 'cym_Latn', eo: 'epo_Latn', id: 'ind_Latn', ms: 'zsm_Latn', tl: 'tgl_Latn', vi: 'vie_Latn', th: 'tha_Thai', km: 'khm_Khmr', lo: 'lao_Laoo', my: 'mya_Mymr', mn: 'khk_Cyrl', ne: 'npi_Deva', sw: 'swh_Latn', am: 'amh_Ethi', so: 'som_Latn', ha: 'hau_Latn', yo: 'yor_Latn', zu: 'zul_Latn', af: 'afr_Latn' };
export const code = (c) => CODES[c] || CODES[(c || '').split('-')[0]] || null;

// Where the files live (a URL the app can load). Browser test builds use ./models/.
async function baseUrl() {
  if (!Capacitor.isNativePlatform()) return new URL('./models/', location.href).href;
  const { uri } = await Filesystem.getUri({ path: 'models/', directory: Directory.Data });
  return Capacitor.convertFileSrc(uri.endsWith('/') ? uri : uri + '/');
}

export async function installed() {
  if (!Capacitor.isNativePlatform()) {
    try { return (await fetch('./models/nllb/onnx/decoder_model_merged_quantized.onnx', { method: 'HEAD' })).ok; } catch { return false; }
  }
  try {
    for (const [p] of FILES) await Filesystem.stat({ path: 'models/' + p, directory: Directory.Data });
    return true;
  } catch { return false; }
}

export async function download(onProgress) {
  if (!Capacitor.isNativePlatform()) throw new Error('only on the phone');
  let sizes = {};
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/tags/models-v1`);
    for (const a of (await r.json()).assets || []) sizes[a.name] = a.size;
  } catch { sizes = {}; }
  const total = FILES.reduce((n, f) => n + (sizes[f[1]] || 1e6), 0);
  let doneBytes = 0;
  for (const [path, gh, hf] of FILES) {
    const target = 'models/' + path;
    const have = await Filesystem.stat({ path: target, directory: Directory.Data }).catch(() => null);
    if (have && (!sizes[gh] || have.size === sizes[gh])) { doneBytes += sizes[gh] || 1e6; onProgress?.(doneBytes / total); continue; }
    await Filesystem.mkdir({ path: target.slice(0, target.lastIndexOf('/')), directory: Directory.Data, recursive: true }).catch(() => {});
    const { uri } = await Filesystem.getUri({ path: target + '.part', directory: Directory.Data });
    let ok = false;
    let lastErr;
    for (const url of [`${GH}/${gh}`, hf && `${HF}/${hf}`].filter(Boolean)) {
      const h = await FileTransfer.addListener('progress', (p) => onProgress?.((doneBytes + (p.bytes || 0)) / total));
      try { await FileTransfer.downloadFile({ url, path: uri, progress: true }); ok = true; break; } catch (e) { lastErr = e; } finally { h.remove(); }
    }
    if (!ok) throw lastErr || new Error('download failed');
    await Filesystem.rename({ from: target + '.part', to: target, directory: Directory.Data, toDirectory: Directory.Data });
    doneBytes += sizes[gh] || 1e6;
    onProgress?.(doneBytes / total);
  }
}

export async function remove() {
  await Filesystem.rmdir({ path: 'models', directory: Directory.Data, recursive: true }).catch(() => {});
  worker?.terminate();
  worker = null;
  ready = null;
}

let worker;
let ready;
let seq = 0;
const waiting = new Map();
function call(msg) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    waiting.set(id, { resolve, reject });
    worker.postMessage({ ...msg, id });
  });
}
function start() {
  if (!ready) {
    worker = new Worker('./nllb-worker.js', { type: 'module' });
    worker.onmessage = ({ data }) => {
      const w = waiting.get(data.id);
      if (!w) return;
      waiting.delete(data.id);
      if (data.ok) w.resolve(data.result); else w.reject(new Error(data.error));
    };
    ready = (async () => {
      const base = await baseUrl();
      await call({ type: 'init', base, ort: base + 'ort/' });
    })().catch((e) => { ready = null; worker?.terminate(); throw e; });
  }
  return ready;
}

// Translates a list of sentences.
export async function translate(sentences, src, tgt) {
  await start();
  const out = [];
  for (let i = 0; i < sentences.length; i += 4) {
    out.push(...await call({ type: 'translate', texts: sentences.slice(i, i + 4), src: code(src), tgt: code(tgt) }));
  }
  return out;
}
