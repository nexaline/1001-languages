// Free offline translation on the phone (Google ML Kit). No AI key and no internet needed
// once the two language packs (about 30 MB each) are downloaded.
import { Capacitor } from '@capacitor/core';

const ML = new Set('af ar be bg bn ca cs cy da de el en eo es et fa fi fr ga gl gu he hi hr ht hu id is it ja ka kn ko lt lv mk mr ms mt nl no pl pt ro ru sk sl sq sv sw ta te th tl tr uk ur vi zh'.split(' '));
const toMl = (code) => {
  if (!code) return null;
  const base = { 'pt-BR': 'pt', 'zh-TW': 'zh', yue: 'zh' }[code] || code.split('-')[0];
  return ML.has(base) ? base : null;
};

let plugins;
async function load() {
  if (!Capacitor.isNativePlatform()) return null;
  if (!plugins) {
    try {
      const [{ Translation }, { LanguageIdentification }] = await Promise.all([
        import('@capacitor-mlkit/translation'),
        import('@capacitor-mlkit/language-identification'),
      ]);
      plugins = { Translation, LanguageIdentification };
    } catch { plugins = null; }
  }
  return plugins;
}

// True when this app version can translate offline at all (needs APK 0.1.3 or newer).
export async function available() {
  const p = await load();
  if (!p || !Capacitor.isPluginAvailable('Translation')) return false;
  return true;
}

export function supports(src, tgt) {
  return !!toMl(tgt) && (src === 'auto' || !!toMl(src));
}

export async function detect(text) {
  const p = await load();
  if (!p) return null;
  try {
    const r = await p.LanguageIdentification.identifyLanguage({ text: text.slice(0, 1500), confidenceThreshold: 0.4 });
    return r.language && r.language !== 'und' ? r.language : null;
  } catch { return null; }
}

export async function installed() {
  const p = await load();
  if (!p) return [];
  try { return (await p.Translation.getDownloadedModels()).languages || []; } catch { return []; }
}

// Downloads the language packs that are missing (needs internet once).
export async function prepare(src, tgt) {
  const p = await load();
  if (!p) throw new Error('offline translation needs the newest app version');
  const have = new Set(await installed());
  for (const l of [toMl(src), toMl(tgt), 'en']) {
    if (l && !have.has(l)) await p.Translation.downloadModel({ language: l });
  }
}

const SENT = typeof Intl !== 'undefined' && Intl.Segmenter;
function sentences(text, code) {
  const clean = text.replace(/-\n(\p{Ll})/gu, '$1').replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
  if (!clean) return [];
  let parts;
  if (SENT) {
    const seg = new Intl.Segmenter(code || undefined, { granularity: 'sentence' });
    parts = [...seg.segment(clean)].map((s) => s.segment.trim());
  } else {
    parts = clean.split(/(?<=[.!?؟。！？])\s+/);
  }
  // Join very short pieces so the voice does not stop every two words.
  const out = [];
  for (const p of parts.filter(Boolean)) {
    if (out.length && (out[out.length - 1].length < 25 || p.length < 8)) out[out.length - 1] += ' ' + p;
    else out.push(p);
  }
  return out;
}

// Returns [{s, t}] like the AI translator, so the reader works the same way.
export async function translatePageOffline({ text, source, target }) {
  const p = await load();
  if (!p) throw Object.assign(new Error('no-offline'), { code: 'no-offline' });
  let src = source && source !== 'auto' ? toMl(source) : null;
  if (!src) src = toMl(await detect(text));
  const tgt = toMl(target);
  if (!src || !tgt) throw Object.assign(new Error('lang-not-supported'), { code: 'offline-lang' });
  const have = new Set(await installed());
  if (!have.has(src) || !have.has(tgt) || !have.has('en')) {
    throw Object.assign(new Error('needs-pack'), { code: 'offline-pack', src, tgt });
  }
  const segs = [];
  for (const s of sentences(text, src)) {
    if (src === tgt) { segs.push({ s, t: s }); continue; }
    const r = await p.Translation.translate({ text: s, sourceLanguage: src, targetLanguage: tgt });
    segs.push({ s, t: r.text });
  }
  return segs;
}
