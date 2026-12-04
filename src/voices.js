// Piper voices: the catalog, downloads (from our GitHub first, then Hugging Face) and local files.
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import * as dl from './downloads.js';
import { piperPrefix } from './languages.js';
import { settings, save } from './store.js';

const REPO = __REPO__;
const MIRROR = `https://github.com/${REPO}/releases/download/voices-v1`;
const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main';

const GENDER = { magnoliasis: 'female', amir: 'male', gyro: 'male', ganji: 'male', ganji_adabi: 'male', lessac: 'female', amy: 'female', ryan: 'male', kristin: 'female', joe: 'male', alba: 'female', alan: 'male', siwis: 'female', tom: 'male', thorsten: 'male', kerstin: 'female', irina: 'female', denis: 'male', dmitri: 'male', fahrettin: 'male', davefx: 'male', paola: 'female', riccardo: 'male', faber: 'male', huayan: 'female', gosia: 'female', darkman: 'male', kareem: 'male' };

// Used until the full catalog (made at build time) is available.
const FALLBACK = [
  { key: 'fa_IR-amir-medium', lang: 'fa_IR', name: 'amir', quality: 'medium', size: 63201294, path: 'fa/fa_IR/amir/medium/fa_IR-amir-medium.onnx', mirrored: true },
  { key: 'fa_IR-gyro-medium', lang: 'fa_IR', name: 'gyro', quality: 'medium', size: 63201294, path: 'fa/fa_IR/gyro/medium/fa_IR-gyro-medium.onnx', mirrored: true },
  { key: 'en_US-lessac-medium', lang: 'en_US', name: 'lessac', quality: 'medium', size: 63201294, path: 'en/en_US/lessac/medium/en_US-lessac-medium.onnx', mirrored: true },
];

let catalogP;
let bundled = [];
export function catalog() {
  if (!catalogP) {
    catalogP = (async () => {
      try { bundled = await (await fetch('./voices/bundled.json')).json(); } catch { bundled = []; }
      try {
        const list = await (await fetch('./voices/catalog.json')).json();
        if (Array.isArray(list) && list.length) return list;
      } catch { /* dev build without catalog */ }
      return FALLBACK;
    })();
  }
  return catalogP;
}

export const gender = (v) => GENDER[v.name] || null;
export const isBundled = (key) => bundled.includes(key);
export const prettyName = (v) => v.name.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export async function voicesFor(code) {
  const pre = piperPrefix(code);
  return (await catalog()).filter((v) => v.key.startsWith(pre) || v.lang.startsWith(pre));
}

const localPath = (key, ext) => `voices/${key}${ext}`;

export async function isInstalled(key) {
  await catalog();
  if (isBundled(key)) return true;
  if (!Capacitor.isNativePlatform()) return !!localStorage.getItem('webvoice:' + key);
  if (dl.job('voice:' + key)) return false;
  try {
    await Filesystem.stat({ path: localPath(key, '.onnx'), directory: Directory.Data });
    await Filesystem.stat({ path: localPath(key, '.onnx.json'), directory: Directory.Data });
    return true;
  } catch { return false; }
}

const urlFor = (v, ext) => (v.mirrored ? `${MIRROR}/${v.key}${ext}` : `${HF}/${v.path}${ext === '.onnx' ? '' : '.json'}`);

// Starts a background download (keeps going when the app is closed). Progress: downloads.onChange.
export async function download(v) {
  if (!Capacitor.isNativePlatform()) { localStorage.setItem('webvoice:' + v.key, '1'); return; }
  await dl.start('voice:' + v.key, `${prettyName(v)} · ${v.lang}`, [
    { url: urlFor(v, '.onnx.json'), path: localPath(v.key, '.onnx.json') },
    { url: urlFor(v, '.onnx'), path: localPath(v.key, '.onnx') },
  ]);
}

export async function remove(key) {
  await dl.cancel('voice:' + key);
  if (!Capacitor.isNativePlatform()) { localStorage.removeItem('webvoice:' + key); return; }
  for (const ext of ['.onnx', '.onnx.json']) await Filesystem.deleteFile({ path: localPath(key, ext), directory: Directory.Data }).catch(() => {});
}

// Returns URLs the voice engine can fetch() for the model and its config.
export async function modelUrls(key) {
  await catalog();
  if (isBundled(key)) return { model: `./voices/${key}.onnx`, config: `./voices/${key}.onnx.json` };
  if (!Capacitor.isNativePlatform()) {
    const v = (await catalog()).find((x) => x.key === key);
    return { model: `${HF}/${v.path}`, config: `${HF}/${v.path}.json` };
  }
  const m = await Filesystem.getUri({ path: localPath(key, '.onnx'), directory: Directory.Data });
  const c = await Filesystem.getUri({ path: localPath(key, '.onnx.json'), directory: Directory.Data });
  return { model: Capacitor.convertFileSrc(m.uri), config: Capacitor.convertFileSrc(c.uri) };
}

// The voice to use for a language: the user's choice, else the best installed one.
export async function voiceForLang(code) {
  const chosen = settings().voiceByLang[code];
  if (chosen && await isInstalled(chosen)) return chosen;
  const list = await voicesFor(code);
  const preferred = { fa: 'fa_IR-amir-medium', en: 'en_US-lessac-medium' }[code];
  const order = [...list].sort((a, b) => (b.key === preferred) - (a.key === preferred));
  for (const v of order) if (await isInstalled(v.key)) return v.key;
  return null;
}

export function chooseVoice(code, key) {
  save({ voiceByLang: { ...settings().voiceByLang, [code]: key } });
}
