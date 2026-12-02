// AI translation through the user's own key (Gemini, Claude, ChatGPT or Grok).
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { lang } from './languages.js';
import { settings, save } from './store.js';

export const PROVIDERS = {
  gemini: {
    name: 'Gemini', company: 'Google', free: true, letter: 'G',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyPrefix: 'AIza',
    fallbackModel: 'gemini-2.5-flash',
    guide: {
      fa: [
        'دکمهٔ «باز کردن صفحهٔ کلید» را بزن.',
        'با حساب گوگل (همان Gmail) وارد شو.',
        'دکمهٔ آبی «Create API key» را بزن. اگر پرسید کدام پروژه، همان اولی را انتخاب کن.',
        'کنار کلید ساخته‌شده، دکمهٔ کپی را بزن (کلید با AIza شروع می‌شود).',
        'به برنامه برگرد و «چسباندن» را بزن.',
      ],
      en: [
        'Tap “Open the key page”.',
        'Sign in with your Google (Gmail) account.',
        'Tap the blue “Create API key” button. If it asks for a project, pick the first one.',
        'Tap the copy button next to the new key (it starts with AIza).',
        'Come back here and tap “Paste”.',
      ],
    },
  },
  claude: {
    name: 'Claude', company: 'Anthropic', free: false, letter: 'C',
    keyUrl: 'https://platform.claude.com/settings/keys',
    keyPrefix: 'sk-ant-',
    fallbackModel: 'claude-sonnet-5-5',
    guide: {
      fa: [
        'دکمهٔ «باز کردن صفحهٔ کلید» را بزن.',
        'ثبت‌نام کن یا وارد شو (با ایمیل یا حساب گوگل).',
        'در بخش Billing کمی اعتبار بخر (مثلاً ۵ دلار). بدون اعتبار، کلید کار نمی‌کند.',
        'در صفحهٔ API keys دکمهٔ «Create Key» را بزن، یک اسم بنویس و کلید را کپی کن (با sk-ant- شروع می‌شود).',
        'به برنامه برگرد و «چسباندن» را بزن.',
      ],
      en: [
        'Tap “Open the key page”.',
        'Sign up or sign in (email or Google account).',
        'Under Billing, add a little credit (for example $5). Keys do not work without credit.',
        'On the API keys page tap “Create Key”, give it a name and copy it (it starts with sk-ant-).',
        'Come back here and tap “Paste”.',
      ],
    },
  },
  openai: {
    name: 'ChatGPT', company: 'OpenAI', free: false, letter: 'O',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyPrefix: 'sk-',
    fallbackModel: 'gpt-4o-mini',
    guide: {
      fa: [
        'دکمهٔ «باز کردن صفحهٔ کلید» را بزن.',
        'با حساب ChatGPT خودت وارد شو (همان حساب کافی است).',
        'در Settings › Billing کمی اعتبار اضافه کن (مثلاً ۵ دلار). اشتراک ChatGPT Plus جدا حساب می‌شود.',
        'دکمهٔ «Create new secret key» را بزن و کلید را کپی کن (با sk- شروع می‌شود).',
        'به برنامه برگرد و «چسباندن» را بزن.',
      ],
      en: [
        'Tap “Open the key page”.',
        'Sign in with your ChatGPT account.',
        'In Settings › Billing add a little credit (for example $5). A ChatGPT Plus subscription is separate.',
        'Tap “Create new secret key” and copy it (it starts with sk-).',
        'Come back here and tap “Paste”.',
      ],
    },
  },
  grok: {
    name: 'Grok', company: 'xAI', free: false, letter: 'X',
    keyUrl: 'https://console.x.ai',
    keyPrefix: 'xai-',
    fallbackModel: 'grok-3-mini',
    guide: {
      fa: [
        'دکمهٔ «باز کردن صفحهٔ کلید» را بزن.',
        'با حساب X (توییتر) یا ایمیل وارد شو.',
        'در بخش Billing کمی اعتبار اضافه کن.',
        'در بخش API Keys دکمهٔ «Create API Key» را بزن و کلید را کپی کن (با xai- شروع می‌شود).',
        'به برنامه برگرد و «چسباندن» را بزن.',
      ],
      en: [
        'Tap “Open the key page”.',
        'Sign in with your X account or email.',
        'Under Billing, add a little credit.',
        'Under API Keys tap “Create API Key” and copy it (it starts with xai-).',
        'Come back here and tap “Paste”.',
      ],
    },
  },
};

async function http(url, { method = 'GET', headers = {}, data } = {}) {
  if (Capacitor.isNativePlatform()) {
    const r = await CapacitorHttp.request({ url, method, headers: { 'Content-Type': 'application/json', ...headers }, data, connectTimeout: 30000, readTimeout: 180000 });
    let body = r.data;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { /* text */ } }
    return { status: r.status, data: body };
  }
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: data ? JSON.stringify(data) : undefined });
  let body = await r.text();
  try { body = JSON.parse(body); } catch { /* text */ }
  return { status: r.status, data: body };
}

function errText(r) {
  const d = r.data;
  return (d && (d.error?.message || d.error?.type || d.message)) || (typeof d === 'string' ? d.slice(0, 200) : '') || `HTTP ${r.status}`;
}

/* ---------- Picking a good model automatically ---------- */
const ver = (s) => (s.match(/\d+(\.\d+)?/g) || ['0']).map(Number).reduce((a, n, i) => a + n / 100 ** i, 0);

export async function listModels(provider, key) {
  if (provider === 'gemini') {
    const r = await http(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}&pageSize=200`);
    if (r.status !== 200) throw new Error(errText(r));
    return (r.data.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace('models/', ''));
  }
  if (provider === 'claude') {
    const r = await http('https://api.anthropic.com/v1/models?limit=100', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' } });
    if (r.status !== 200) throw new Error(errText(r));
    return (r.data.data || []).map((m) => m.id);
  }
  const base = provider === 'grok' ? 'https://api.x.ai/v1' : 'https://api.openai.com/v1';
  const r = await http(`${base}/models`, { headers: { Authorization: `Bearer ${key}` } });
  if (r.status !== 200) throw new Error(errText(r));
  return (r.data.data || []).map((m) => m.id);
}

export function pickModel(provider, ids) {
  const pick = (re, avoid = /preview|exp|tts|audio|image|vision|embed|live|lite|nano|search|realtime|transcribe|codex|thinking/i) => ids.filter((m) => re.test(m) && !avoid.test(m)).sort((a, b) => ver(b) - ver(a))[0];
  if (provider === 'gemini') return pick(/^gemini-[\d.]+-flash$/) || pick(/^gemini-[\d.]+-flash/) || pick(/flash/, /tts|image|embed|live|audio/) || PROVIDERS.gemini.fallbackModel;
  if (provider === 'claude') return ids.find((m) => /sonnet/.test(m)) || ids.find((m) => /haiku/.test(m)) || ids[0] || PROVIDERS.claude.fallbackModel;
  if (provider === 'openai') return pick(/^gpt-[\d.o]+-mini$/) || pick(/^gpt-[\d.o]+$/) || PROVIDERS.openai.fallbackModel;
  if (provider === 'grok') return pick(/^grok-[\d.]+(-fast)?(-non-reasoning)?$/, /image|vision|code|reasoning$/) || pick(/^grok/) || PROVIDERS.grok.fallbackModel;
  return null;
}

export async function connect(provider, key) {
  const ids = await listModels(provider, key);
  const model = pickModel(provider, ids);
  const s = settings();
  save({ provider, keys: { ...s.keys, [provider]: key }, models: { ...s.models, [provider]: model } });
  return model;
}

/* ---------- Prompts ---------- */
function instructions(mode, target, source) {
  const T = lang(target);
  const tname = T.en;
  const style = {
    simple: `Rewrite it in very simple ${tname} that a 10-year-old can follow: short sentences, everyday words, briefly explain hard terms. Keep the meaning and the order of ideas.`,
    medium: `Translate into natural, fluent ${tname}, like a well-edited published translation.`,
    pro: `Translate into polished, high-register ${tname}, preserving tone, style, nuance and technical terms, as a professional literary translator would.`,
    literal: `Translate word by word into ${tname}, keeping the source word order as closely as ${tname} grammar allows. This is for language learners, so do not paraphrase.`,
    slang: target === 'fa'
      ? 'Translate into casual spoken Tehrani Persian (محاوره‌ای تهرونی), the way people really talk on the street in Tehran — e.g. «میخوام»، «میره»، «اونجا»، «چیکار کنیم». Keep the meaning. Do not add profanity that is not in the source.'
      : `Translate into casual, everyday spoken ${tname} with natural slang that native speakers use (${T.slang}). Keep the meaning. Do not add profanity that is not in the source.`,
  }[mode] || '';
  const from = source && source !== 'auto' ? `The book is in ${lang(source).en}.` : 'Detect the language of the page yourself.';
  return [
    'You translate one page of a book so it can be read aloud.',
    from,
    style,
    'Skip running headers, footers, page numbers and footnote markers.',
    'Return ONLY a JSON array, no other text. Each element is {"s": "...", "t": "..."} where "s" is one sentence (or a short phrase group, max about 40 words) copied EXACTLY, character for character, from the original page, and "t" is its translation.',
    'Cover all of the page text in reading order. Write "t" so it sounds good when spoken aloud (spell out symbols; write numbers the way a narrator would say them).',
    'If the source language already equals the target language, still return the array with "t" rewritten in the requested style.',
  ].join('\n');
}

function parseSegments(text) {
  if (Array.isArray(text)) return text;
  if (typeof text !== 'string') return [];
  const a = text.indexOf('[');
  const b = text.lastIndexOf(']');
  if (a < 0 || b < a) return [];
  try {
    const arr = JSON.parse(text.slice(a, b + 1));
    return arr.filter((x) => x && typeof x.t === 'string' && x.t.trim()).map((x) => ({ s: String(x.s || ''), t: x.t.trim() }));
  } catch { return []; }
}

// Busy / rate-limited / temporary server errors are worth retrying.
const BUSY = /high demand|overloaded|unavailable|try again|rate limit|resource.?exhausted|quota|timeout|HTTP 5\d\d|HTTP 429/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Other models to try when the chosen one is busy.
const BACKUP = {
  gemini: ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-2.0-flash'],
  claude: ['claude-haiku-4-5'],
  openai: ['gpt-4o-mini', 'gpt-4.1-mini'],
  grok: ['grok-3-mini'],
};

export async function translatePage(args, onRetry) {
  const s = settings();
  const provider = s.provider;
  if (!provider || !s.keys[provider]) throw Object.assign(new Error('no-key'), { code: 'no-key' });
  const first = s.models[provider] || PROVIDERS[provider].fallbackModel;
  const models = [first, ...BACKUP[provider].filter((m) => m !== first)];
  let lastErr;
  for (let mi = 0; mi < models.length; mi++) {
    const tries = mi === 0 ? 3 : 1;
    for (let k = 0; k < tries; k++) {
      try {
        const segs = await translateWith(models[mi], args);
        // Remember a backup model that worked, so the next pages go faster.
        if (mi > 0) save({ models: { ...settings().models, [provider]: models[mi] } });
        return segs;
      } catch (e) {
        lastErr = e;
        const msg = String(e.message || e);
        const notFound = /not found|does not exist|not supported|404/i.test(msg);
        if (notFound) break; // try the next model
        if (!BUSY.test(msg)) throw e; // a real error (bad key etc.)
        onRetry?.(models[mi]);
        if (k < tries - 1) await sleep(2000 * (k + 1) + Math.random() * 800);
      }
    }
  }
  const err = new Error(String(lastErr?.message || lastErr));
  err.code = 'busy';
  throw err;
}

async function translateWith(model, { text, imageB64, mode, target, source }) {
  const s = settings();
  const provider = s.provider;
  const key = s.keys[provider];
  const sys = instructions(mode, target, source);
  const userText = text && text.trim().length > 20
    ? `PAGE TEXT:\n${text}`
    : 'The page is a picture (scanned). Read the text in the picture and translate it. "s" must be the text as it appears in the picture.';
  const useImage = !(text && text.trim().length > 20) && imageB64;
  let r;
  if (provider === 'gemini') {
    const parts = [{ text: userText }];
    if (useImage) parts.push({ inline_data: { mime_type: 'image/jpeg', data: imageB64 } });
    r = await http(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      data: { system_instruction: { parts: [{ text: sys }] }, contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.3, responseMimeType: 'application/json' } },
    });
    if (r.status !== 200) throw new Error(errText(r));
    const out = (r.data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
    return parseSegments(out);
  }
  if (provider === 'claude') {
    const content = [{ type: 'text', text: userText }];
    if (useImage) content.unshift({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageB64 } });
    r = await http('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      data: { model, max_tokens: 8000, system: sys, messages: [{ role: 'user', content }] },
    });
    if (r.status !== 200) throw new Error(errText(r));
    return parseSegments((r.data.content || []).map((c) => c.text || '').join(''));
  }
  const base = provider === 'grok' ? 'https://api.x.ai/v1' : 'https://api.openai.com/v1';
  const content = [{ type: 'text', text: userText }];
  if (useImage) content.push({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageB64}` } });
  r = await http(`${base}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}` },
    data: { model, messages: [{ role: 'system', content: sys }, { role: 'user', content }] },
  });
  if (r.status !== 200) throw new Error(errText(r));
  return parseSegments(r.data.choices?.[0]?.message?.content || '');
}
