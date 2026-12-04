// AI translation through the user's own key (Gemini, Claude, ChatGPT or Grok).
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { lang } from './languages.js';
import { settings, save } from './store.js';

export const PROVIDERS = {
  gemini: {
    name: 'Gemini', company: 'Google', free: true, letter: 'G',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyPrefix: 'AIza',
    fallbackModel: 'gemini-flash-latest',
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

// Which company a key belongs to, from how it starts.
export function detectProvider(key) {
  const k = key.trim();
  if (/^AIza/.test(k)) return 'gemini';
  if (/^sk-ant-/.test(k)) return 'claude';
  if (/^xai-/.test(k)) return 'grok';
  if (/^sk-/.test(k)) return 'openai';
  return null;
}

export async function connect(provider, key) {
  const ids = await listModels(provider, key);
  const model = pickModel(provider, ids);
  const s = settings();
  save({
    provider: s.provider && s.keys[s.provider] ? s.provider : provider,
    keys: { ...s.keys, [provider]: key },
    models: { ...s.models, [provider]: model },
    modelLists: { ...(s.modelLists || {}), [provider]: ids.filter((m) => !/embed|tts|image|audio|vision|realtime|transcribe|moderation|dall-e|whisper|babbage|davinci/i.test(m)).slice(0, 60) },
  });
  return model;
}

export function disconnect(provider) {
  const s = settings();
  const keys = { ...s.keys }; delete keys[provider];
  save({ keys, provider: s.provider === provider ? Object.keys(keys)[0] || null : s.provider });
}

// Connected companies, the main one first.
export function connected() {
  const s = settings();
  const list = Object.keys(s.keys || {}).filter((p) => PROVIDERS[p] && s.keys[p]);
  return list.sort((a, b) => (b === s.provider) - (a === s.provider));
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

// An answer that was cut off (or is not valid JSON) for a page that has text means: try the page in two halves.
function checked(out, cutOff, pageText) {
  const segs = parseSegments(out);
  if ((cutOff || !segs.length) && pageText && pageText.trim().length > 40) {
    if (!segs.length || cutOff) throw Object.assign(new Error('answer was cut off'), { code: 'truncated' });
  }
  return segs;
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
// Backup models: taken from the key's own up-to-date model list (newest first), plus "latest" aliases.
const ALIASES = { gemini: ['gemini-flash-latest', 'gemini-flash-lite-latest'], claude: [], openai: ['gpt-4o-mini'], grok: [] };
function backups(provider) {
  const ids = (settings().modelLists || {})[provider] || [];
  const newest = (re, avoid = /preview|exp|tts|image|audio|live|embed|vision|realtime|search|codex|thinking/i) => ids.filter((m) => re.test(m) && !avoid.test(m)).sort((x, y) => ver(y) - ver(x));
  const byProvider = {
    gemini: [...newest(/^gemini-[\d.]+-flash$/), ...newest(/^gemini-[\d.]+-flash-lite$/), ...newest(/flash/, /tts|image|audio|live|embed/)],
    claude: [...newest(/haiku/, /^$/), ...newest(/sonnet/, /^$/)],
    openai: newest(/^gpt-[\d.o]+(-mini)?$/),
    grok: newest(/^grok/, /image|vision|code/),
  };
  return [...byProvider[provider] || [], ...ALIASES[provider]].slice(0, 6);
}
const GONE = /no longer available|deprecated|retired|not found|does not exist|not supported|unsupported|404/i;

// Refreshes a provider's model list (once a day, or when a model has been retired).
export async function refreshModels(provider, force = false) {
  const s = settings();
  const key = s.keys[provider];
  if (!key) return;
  const at = (s.modelsCheckedAt || {})[provider] || 0;
  if (!force && Date.now() - at < 24 * 3600 * 1000) return;
  try {
    const ids = await listModels(provider, key);
    const cur = settings();
    const best = pickModel(provider, ids);
    save({
      models: { ...cur.models, [provider]: best },
      modelLists: { ...(cur.modelLists || {}), [provider]: ids.filter((m) => !/embed|tts|image|audio|vision|realtime|transcribe|moderation|dall-e|whisper|babbage|davinci/i.test(m)).slice(0, 60) },
      modelsCheckedAt: { ...(cur.modelsCheckedAt || {}), [provider]: Date.now() },
      // a manually chosen model that no longer exists goes back to automatic
      manualModel: { ...(cur.manualModel || {}), [provider]: ids.includes((cur.manualModel || {})[provider]) ? cur.manualModel[provider] : '' },
    });
  } catch { /* offline or key problem: keep what we have */ }
}

export async function refreshAll() {
  for (const p of connected()) await refreshModels(p);
}


async function tryProvider(provider, args, onRetry) {
  const s = settings();
  const chosen = s.manualModel?.[provider];
  const best = s.models[provider] || PROVIDERS[provider].fallbackModel;
  const models = [...new Set([chosen, best, ...backups(provider)].filter(Boolean))];
  let refreshed = false;
  let lastErr;
  for (let mi = 0; mi < models.length; mi++) {
    const tries = mi === 0 ? 3 : 1;
    for (let k = 0; k < tries; k++) {
      try {
        const segs = await translateWith(provider, models[mi], args);
        return segs;
      } catch (e) {
        lastErr = e;
        if (e.code === 'truncated') throw e;
        const msg = String(e.message || e);
        if (GONE.test(msg)) {
          // Google/OpenAI retired this model: get the fresh list once, then go on to the next model.
          if (!refreshed) { refreshed = true; await refreshModels(provider, true); }
          break;
        }
        if (!BUSY.test(msg)) throw e;
        onRetry?.(models[mi]);
        if (k < tries - 1) await sleep(2000 * (k + 1) + Math.random() * 800);
      }
    }
  }
  throw Object.assign(new Error(String(lastErr?.message || lastErr)), { code: 'busy' });
}

// Halves of a page, cut at a paragraph or sentence end near the middle.
function halves(text) {
  const mid = Math.floor(text.length / 2);
  let cut = text.lastIndexOf('\n', mid + 200);
  if (cut < mid - 400) cut = text.slice(0, mid + 150).search(/[.!?؟。][^.!?؟。]*$/) + 1;
  if (cut <= 0 || cut >= text.length) cut = mid;
  return [text.slice(0, cut), text.slice(cut)];
}

export async function translatePage(args, onRetry, depth = 0) {
  const list = connected();
  if (!list.length) throw Object.assign(new Error('no-key'), { code: 'no-key' });
  let firstErr;
  for (const provider of list) {
    try {
      return await tryProvider(provider, args, onRetry);
    } catch (e) {
      if (e.code === 'truncated' && args.text && args.text.length > 300 && depth < 3) {
        const [a, b] = halves(args.text);
        const one = await translatePage({ ...args, text: a }, onRetry, depth + 1);
        const two = await translatePage({ ...args, text: b }, onRetry, depth + 1);
        return [...one, ...two];
      }
      firstErr ||= e;
    }
  }
  throw firstErr;
}

async function translateWith(provider, model, { text, imageB64, mode, target, source }) {
  const key = settings().keys[provider];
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
    const c = r.data.candidates?.[0];
    return checked((c?.content?.parts || []).map((p) => p.text || '').join(''), c?.finishReason === 'MAX_TOKENS', text);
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
    return checked((r.data.content || []).map((c) => c.text || '').join(''), r.data.stop_reason === 'max_tokens', text);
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
  return checked(r.data.choices?.[0]?.message?.content || '', r.data.choices?.[0]?.finish_reason === 'length', text);
}
