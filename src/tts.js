// Offline speech with Piper voices (espeak-ng phonemes + ONNX model), all on the phone.
import * as ort from 'onnxruntime-web/wasm';
import createPiperPhonemize from '@diffusionstudio/piper-wasm/build/piper_phonemize.js';
import { modelUrls } from './voices.js';

ort.env.wasm.wasmPaths = new URL('./ort/', location.href).href;
ort.env.wasm.numThreads = 1;

let dataBuf;
let wasmBuf;
let loaded = { key: null, session: null, cfg: null };
let loading = null;

async function phonemizerFiles() {
  if (!dataBuf) {
    const [d, w] = await Promise.all([
      fetch('./piper/piper_phonemize.data').then((r) => r.arrayBuffer()),
      fetch('./piper/piper_phonemize.wasm').then((r) => r.arrayBuffer()),
    ]);
    dataBuf = d;
    wasmBuf = w;
  }
}

export async function phonemeIds(text, voice) {
  await phonemizerFiles();
  return new Promise((resolve, reject) => {
    let done = false;
    createPiperPhonemize({
      print: (data) => {
        if (done) return;
        try { done = true; resolve(JSON.parse(data).phoneme_ids); } catch (e) { reject(e); }
      },
      printErr: () => {},
      wasmBinary: wasmBuf,
      getPreloadedPackage: () => dataBuf,
      locateFile: (url) => './piper/' + url,
    }).then((mod) => {
      mod.callMain(['-l', voice, '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data']);
      if (!done) setTimeout(() => !done && reject(new Error('phonemize failed')), 50);
    }, reject);
  });
}

export async function loadVoice(key, onProgress) {
  if (loaded.key === key) return;
  if (loading?.key === key) return loading.p;
  const p = (async () => {
    const urls = await modelUrls(key);
    const cfg = await (await fetch(urls.config)).json();
    const res = await fetch(urls.model);
    const total = +(res.headers.get('Content-Length') || 0);
    let buf;
    if (onProgress && res.body && total) {
      const reader = res.body.getReader();
      const out = new Uint8Array(total);
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        out.set(value, got);
        got += value.length;
        onProgress(got / total);
      }
      buf = out.buffer;
    } else {
      buf = await res.arrayBuffer();
    }
    const session = await ort.InferenceSession.create(buf, { executionProviders: ['wasm'] });
    loaded = { key, session, cfg };
  })();
  loading = { key, p };
  try { await p; } finally { loading = null; }
}

function split(text, max = 380) {
  if (text.length <= max) return [text];
  const out = [];
  let cur = '';
  for (const w of text.split(/(?<=[،,;؛:])\s+|\s+/)) {
    if ((cur + ' ' + w).length > max && cur) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) out.push(cur);
  return out;
}

function wav(pcm, rate) {
  const view = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const w = (o, s) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); view.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  w(36, 'data'); view.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
  return new Blob([view.buffer], { type: 'audio/wav' });
}

// Turns text into a WAV blob with the currently loaded voice.
export async function synth(text) {
  const { session, cfg } = loaded;
  if (!session) throw new Error('voice not loaded');
  const rate = cfg.audio.sample_rate;
  const pcms = [];
  const silence = new Float32Array(Math.floor(rate * 0.18));
  for (const chunk of split(text.trim())) {
    if (!chunk) continue;
    const ids = await phonemeIds(chunk, cfg.espeak.voice);
    const feeds = {
      input: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
      input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)])),
      scales: new ort.Tensor('float32', Float32Array.from([cfg.inference.noise_scale, cfg.inference.length_scale, cfg.inference.noise_w])),
    };
    if (cfg.num_speakers > 1) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([0n]));
    const out = await session.run(feeds);
    pcms.push(out.output.data, silence);
  }
  const len = pcms.reduce((a, p) => a + p.length, 0);
  const all = new Float32Array(len);
  let o = 0;
  for (const p of pcms) { all.set(p, o); o += p.length; }
  return wav(all, rate);
}

export const currentVoice = () => loaded.key;
