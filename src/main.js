// 1001 Languages — by MAGI Labs. Developer: Mohammad Reza Samadian.
import { Capacitor } from '@capacitor/core';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { t, setUiLang, uiLang, nf } from './i18n.js';
import { LANGUAGES, AUTO, lang, isRtl } from './languages.js';
import { books, cache, settings, save } from './store.js';
import { openDoc } from './docs.js';
import { PROVIDERS, connect, translatePage, detectProvider, disconnect, connected, refreshAll } from './ai.js';
import * as nllb from './nllb.js';
import * as dl from './downloads.js';
import * as voices from './voices.js';
import * as tts from './tts.js';
import { APP_VERSION, checkForUpdate } from './updater.js';
import * as offline from './offline.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app');

const ICON = {
  back: '<svg viewBox="0 0 24 24" class="ic flip"><path d="M15 6l-6 6 6 6"/></svg>',
  search: '<svg viewBox="0 0 24 24" class="ic"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  plus: '<svg viewBox="0 0 24 24" class="ic"><path d="M12 5v14M5 12h14"/></svg>',
  books: '<svg viewBox="0 0 24 24" class="ic"><path d="M4 5h6v14H4zM14 5h6v14h-6z"/></svg>',
  translate: '<svg viewBox="0 0 24 24" class="ic"><path d="M4 6h10M9 4v2M6 6c1 4 4 7 7 8M13 20l4-9 4 9M14.5 17h5"/></svg>',
  wave: '<svg viewBox="0 0 24 24" class="ic"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/></svg>',
  gear: '<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>',
  play: '<svg viewBox="0 0 24 24" class="ic fill"><path d="M7 5l12 7-12 7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" class="ic fill"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  prev: '<svg viewBox="0 0 24 24" class="ic flip"><path d="M15 6l-6 6 6 6M6 6v12"/></svg>',
  next: '<svg viewBox="0 0 24 24" class="ic flip"><path d="M9 6l6 6-6 6M18 6v12"/></svg>',
  swap: '<svg viewBox="0 0 24 24" class="ic"><path d="M4 8h14l-3-3M20 16H6l3 3"/></svg>',
  check: '<svg viewBox="0 0 24 24" class="ic"><path d="M5 12l5 5 9-10"/></svg>',
  down: '<svg viewBox="0 0 24 24" class="ic"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  ext: '<svg viewBox="0 0 24 24" class="ic"><path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/></svg>',
  moon: '<svg viewBox="0 0 24 24" class="ic"><path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/></svg>',
  more: '<svg viewBox="0 0 24 24" class="ic fill"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" class="ic"><path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" class="ic"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></svg>',
  key: '<svg viewBox="0 0 24 24" class="ic"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/></svg>',
  trash: '<svg viewBox="0 0 24 24" class="ic"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
};

const MODES = [
  { id: 'simple', icon: '<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="8"/><path d="M9 14c1.5 1.5 4.5 1.5 6 0"/></svg>', tone: 'teal' },
  { id: 'medium', icon: ICON.check, tone: 'orange' },
  { id: 'pro', icon: '<svg viewBox="0 0 24 24" class="ic"><path d="M12 3l2.6 5.6 6 .7-4.5 4 1.3 6L12 16.3 6.6 19.3l1.3-6-4.5-4 6-.7z"/></svg>', tone: 'blue' },
  { id: 'literal', icon: '<svg viewBox="0 0 24 24" class="ic"><rect x="3" y="7" width="7" height="10" rx="1.5"/><rect x="14" y="7" width="7" height="10" rx="1.5"/><path d="M10 12h4"/></svg>', tone: 'grey' },
  { id: 'slang', icon: '<svg viewBox="0 0 24 24" class="ic"><path d="M4 5h16v10H9l-5 4z"/></svg>', tone: 'sand' },
];
const modeName = (id) => (id === 'slang' ? lang(settings().target).slang || 'Slang' : t({ simple: 'modeSimple', medium: 'modeMedium', pro: 'modePro', literal: 'modeLiteral' }[id]));
const modeDesc = (id) => t({ simple: 'modeSimpleD', medium: 'modeMediumD', pro: 'modeProD', literal: 'modeLiteralD', slang: 'modeSlangD' }[id]);
const langLabel = (code) => { const l = lang(code); return `<bdi>${l.flag} ${esc(code === 'auto' ? (uiLang() === 'fa' ? l.fa : l.en) : l.name)}</bdi>`; };

/* ---------------- navigation ---------------- */
const nav = { stack: [] };
function go(view, params = {}, replace = false) {
  if (view !== 'reader' && reader.playing) stopPlayback();
  if (replace) nav.stack.pop();
  nav.stack.push({ view, params });
  render();
}
function back() {
  if (nav.stack.length > 1) { nav.stack.pop(); if (reader.playing && current().view !== 'reader') stopPlayback(); render(); }
}
const current = () => nav.stack[nav.stack.length - 1];

let renderId = 0;
function render() {
  renderId++;
  const { view, params } = current();
  document.body.dataset.screen = view;
  ({ library: viewLibrary, translate: viewTranslate, langs: viewLangs, reader: viewReader, voices: viewVoices, settings: viewSettings, ai: viewAi, guide: viewGuide, welcome: viewWelcome }[view])(params);
}

function bottomNav(active) {
  const item = (v, icon, label) => `<button class="nav-item ${active === v ? 'on' : ''}" data-go="${v}">${icon}<span>${t(label)}</span></button>`;
  return `<nav class="bottom-nav three">${item('library', ICON.books, 'library')}${item('voices', ICON.down, 'downloads')}${item('settings', ICON.gear, 'settings')}</nav>`;
}
function bindNav() {
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => { nav.stack = []; go(b.dataset.go); }));
  $$('[data-back]').forEach((b) => b.addEventListener('click', back));
}
function header(title, sub = '') {
  return `<header class="top"><button class="icon-btn" data-back aria-label="${t('back')}">${ICON.back}</button><div class="top-title"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div></header>`;
}

let toastTimer;
function toast(msg, ms = 3500) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.append(el); }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

/* ---------------- welcome ---------------- */
function viewWelcome() {
  app.innerHTML = `<section class="screen welcome">
    <img src="img/icon-192.png" alt="" class="welcome-logo">
    <h1>${t('appName')}</h1><p class="muted">${t('tagline')}</p>
    <h2>${t('welcomeLang')}</h2>
    <label class="search">${ICON.search}<input id="q" placeholder="${t('searchLang')}"></label>
    <div class="lang-list" id="list"></div>
  </section>`;
  const draw = (q = '') => {
    const ql = q.trim().toLowerCase();
    $('#list').innerHTML = LANGUAGES.filter((l) => !ql || [l.name, l.en, l.fa, l.code].some((x) => x.toLowerCase().includes(ql)))
      .map((l) => `<button class="lang-row" data-code="${l.code}"><span class="flag">${l.flag}</span><span class="ln" dir="auto">${esc(l.name)}</span><span class="muted small">${esc(uiLang() === 'fa' ? l.fa : l.en)}</span></button>`).join('');
    $$('#list .lang-row').forEach((b) => b.addEventListener('click', () => {
      const code = b.dataset.code;
      const ui = code === 'fa' ? 'fa' : 'en';
      save({ target: code, uiLang: ui, onboarded: true });
      setUiLang(ui);
      nav.stack = [];
      go('library');
      go('ai', { first: true });
    }));
  };
  $('#q').addEventListener('input', (e) => draw(e.target.value));
  draw();
}

/* ---------------- library ---------------- */
async function viewLibrary() {
  const my = renderId;
  const list = await books.all();
  if (my !== renderId) return;
  const last = list.find((b) => b.page > 0) || list[0];
  const card = (b) => `<button class="book" data-open="${b.id}">
      <div class="cover">${b.cover ? `<img src="${b.cover}" alt="">` : `<span dir="auto">${esc(b.title)}</span>`}</div>
      <span class="book-title" dir="auto">${esc(b.title)}</span>
      <span class="muted small">${t('page')} ${nf((b.page || 0) + 1)} ${t('of')} ${nf(b.numPages || 1)}</span>
    </button>`;
  app.innerHTML = `<section class="screen has-nav">
    <header class="brand"><img src="img/icon-192.png" alt="" class="brand-icon"><div><b>${t('appName')}</b><span class="brand-sub" dir="ltr">1001 LANGUAGES</span></div></header>
    ${last ? `<div class="continue">
      <div class="cover big">${last.cover ? `<img src="${last.cover}" alt="">` : `<span dir="auto">${esc(last.title)}</span>`}</div>
      <div class="continue-body">
        <span class="eyebrow">${t('continueReading')}</span>
        <b dir="auto">${esc(last.title)}</b>
        <span class="small">${langLabel(last.source || 'auto')} ← ${langLabel(settings().target)} · ${esc(modeName(settings().mode))}</span>
        <div class="bar"><i style="width:${Math.round(((last.page || 0) + 1) / (last.numPages || 1) * 100)}%"></i></div>
        <div class="row between"><span class="small">${t('page')} ${nf((last.page || 0) + 1)} ${t('of')} ${nf(last.numPages || 1)}</span><button class="btn primary sm" data-open="${last.id}">${t('continue')}</button></div>
      </div></div>` : ''}
    <div class="section-head"><h2>${t('myBooks')}</h2></div>
    ${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : `<p class="empty">${t('emptyLibrary')}</p>`}
    <label class="fab">${ICON.plus}<span>${t('addBook')}</span><input type="file" id="file" accept=".pdf,.epub,application/pdf,application/epub+zip" hidden></label>
    ${bottomNav('library')}
  </section>`;
  bindNav();
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => openBook(b.dataset.open)));
  $$('.book').forEach((b) => {
    let timer;
    b.addEventListener('touchstart', () => { timer = setTimeout(() => askDelete(b.dataset.open), 700); }, { passive: true });
    b.addEventListener('touchend', () => clearTimeout(timer));
    b.addEventListener('contextmenu', (e) => { e.preventDefault(); askDelete(b.dataset.open); });
  });
  $('#file').addEventListener('change', (e) => e.target.files[0] && importBook(e.target.files[0]));
}

async function askDelete(id) {
  const b = await books.get(id);
  if (b && confirm(`${t('confirmDelete')}\n${b.title}`)) { await books.remove(id); render(); }
}

async function importBook(file) {
  toast('…', 60000);
  try {
    const doc = await openDoc(file, file.name);
    const id = Date.now().toString(36);
    await books.putFile(id, file);
    await books.put({ id, title: doc.title || file.name, type: doc.type, numPages: doc.numPages, cover: await doc.cover(), page: 0, source: 'auto', openedAt: Date.now() });
    $('#toast')?.classList.remove('show');
    openBook(id);
  } catch (e) {
    console.error(e);
    toast(t('pdfLoadError'));
  }
}

/* ---------------- translate settings ---------------- */
function viewTranslate() {
  const s = settings();
  const bookSource = reader.book?.source || s.source;
  app.innerHTML = `<section class="screen">${header(t('translate'))}
    <div class="row gap">
      <button class="lang-chip" id="src"><span class="muted small">${t('from')}</span><b>${langLabel(bookSource)}</b></button>
      <button class="icon-btn dark" id="swap" aria-label="swap">${ICON.swap}</button>
      <button class="lang-chip" id="dst"><span class="muted small">${t('to')}</span><b>${langLabel(s.target)}</b></button>
    </div>
    <h2>${t('howTranslate')}</h2>
    <div class="modes">${MODES.map((m) => `<button class="mode ${s.mode === m.id ? 'on' : ''}" data-mode="${m.id}"><span class="mode-ic ${m.tone}">${m.icon}</span><span><b>${esc(modeName(m.id))}</b><span class="muted small">${modeDesc(m.id)}</span></span></button>`).join('')}</div>
    <button class="note" id="prov">${s.provider ? `${t('aiTitle')}: <b>${PROVIDERS[s.provider].name}</b>` : t('needKey')}</button>
    ${reader.book ? `<button class="btn primary block" id="start">${t('startReading')}</button>` : ''}
  </section>`;
  bindNav();
  $('#src').addEventListener('click', () => go('langs', { kind: 'source' }));
  $('#dst').addEventListener('click', () => go('langs', { kind: 'target' }));
  $('#swap').addEventListener('click', async () => {
    if (bookSource === 'auto') return;
    const tgt = s.target;
    save({ target: bookSource });
    await setSource(tgt);
    render();
  });
  $$('[data-mode]').forEach((b) => b.addEventListener('click', () => { save({ mode: b.dataset.mode }); render(); }));
  $('#prov').addEventListener('click', () => go('ai'));
  $('#start')?.addEventListener('click', () => go('reader', { id: reader.book.id }));
}

async function setSource(code) {
  if (reader.book) { reader.book.source = code; await books.put(reader.book); } else save({ source: code });
}

function viewLangs({ kind }) {
  const s = settings();
  const cur = kind === 'source' ? (reader.book?.source || s.source) : s.target;
  const all = kind === 'source' ? [AUTO, ...LANGUAGES] : LANGUAGES;
  app.innerHTML = `<section class="screen">${header(kind === 'source' ? t('bookLanguage') : t('yourLanguage'))}
    <label class="search">${ICON.search}<input id="q" placeholder="${t('searchLang')}"></label>
    <div class="lang-list" id="list"></div></section>`;
  bindNav();
  const draw = (q = '') => {
    const ql = q.trim().toLowerCase();
    $('#list').innerHTML = all.filter((l) => !ql || [l.name, l.en, l.fa, l.code].some((x) => x.toLowerCase().includes(ql)))
      .map((l) => `<button class="lang-row ${l.code === cur ? 'on' : ''}" data-code="${l.code}"><span class="flag">${l.flag}</span><span class="ln" dir="auto">${esc(l.code === 'auto' ? (uiLang() === 'fa' ? l.fa : l.en) : l.name)}</span><span class="muted small">${l.code === cur ? t('selected') : esc(uiLang() === 'fa' ? l.fa : l.en)}</span></button>`).join('');
    $$('#list .lang-row').forEach((b) => b.addEventListener('click', async () => {
      if (kind === 'source') await setSource(b.dataset.code); else save({ target: b.dataset.code });
      back();
    }));
  };
  $('#q').addEventListener('input', (e) => draw(e.target.value));
  draw();
}

/* ---------------- AI providers ---------------- */
function viewAi({ first } = {}) {
  const s = settings();
  const list = connected();
  const row = (id) => {
    const p = PROVIDERS[id];
    const models = (s.modelLists || {})[id] || [];
    const manual = (s.manualModel || {})[id] || '';
    return `<div class="prov on">
      <span class="prov-ic ${id}">${p.letter}</span>
      <div class="grow col">
        <span><b>${p.name}</b> ${id === s.provider ? `<span class="pill ok">${t('mainAi')}</span>` : ''}</span>
        <label class="small muted">${t('model')}
          <select data-model="${id}" dir="ltr"><option value="">${t('autoModel')} (${esc(s.models[id] || '')})</option>${models.map((m) => `<option ${m === manual ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>
        </label>
        <div class="row gap">${id !== s.provider ? `<button class="btn sm" data-main="${id}">${t('makeMain')}</button>` : ''}<button class="btn sm ghost" data-rm="${id}">${t('removeKey')}</button></div>
      </div>
    </div>`;
  };
  app.innerHTML = `<section class="screen">${first ? `<h1 class="page-title">${t('aiTitle')}</h1>` : header(t('aiTitle'))}
    <div class="key-box">
      <label class="small muted" for="key">${t('pasteAnyKey')}</label>
      <div class="row gap"><input id="key" dir="ltr" autocomplete="off" spellcheck="false" placeholder="AIza… / sk-… / sk-ant-… / xai-…"><button class="btn sm" id="paste">${t('paste')}</button></div>
      <p class="small" id="msg"></p>
      <button class="btn primary block" id="add">${t('test')}</button>
    </div>
    ${list.length ? `<h3>${t('connectedAis')}</h3><div class="provs">${list.map(row).join('')}</div><p class="muted small">${t('multiHint')}</p>` : ''}
    <h3>${t('howGetKey')}</h3>
    <div class="row gap wrap">${Object.keys(PROVIDERS).map((id) => `<button class="btn sm" data-guide="${id}"><span class="prov-ic mini ${id}">${PROVIDERS[id].letter}</span>${PROVIDERS[id].name}${PROVIDERS[id].free ? ` · <span class="teal">${t('free')}</span>` : ''}</button>`).join('')}</div>
    <p class="muted small center">${t('keyLocal')}</p>
    ${first ? `<button class="btn ghost block" id="skip">${t('skip')}</button>` : ''}
  </section>`;
  bindNav();
  $('#paste').addEventListener('click', async () => { try { $('#key').value = (await navigator.clipboard.readText()).trim(); } catch { $('#key').focus(); } });
  $('#add').addEventListener('click', async () => {
    const key = $('#key').value.trim();
    const id = detectProvider(key);
    const msg = $('#msg');
    if (!id) { msg.textContent = t('unknownKey'); msg.className = 'small err'; return; }
    msg.textContent = `${PROVIDERS[id].name} · ${t('testing')}`; msg.className = 'small muted';
    try { const model = await connect(id, key); toast(`${PROVIDERS[id].name}: ${t('keyOk')} (${model})`); render(); } catch (e) { msg.textContent = `${t('keyBad')} — ${e.message || e}`; msg.className = 'small err'; }
  });
  $$('[data-model]').forEach((el) => el.addEventListener('change', () => save({ manualModel: { ...(settings().manualModel || {}), [el.dataset.model]: el.value } })));
  $$('[data-main]').forEach((b) => b.addEventListener('click', () => { save({ provider: b.dataset.main }); render(); }));
  $$('[data-rm]').forEach((b) => b.addEventListener('click', () => { disconnect(b.dataset.rm); render(); }));
  $$('[data-guide]').forEach((b) => b.addEventListener('click', () => go('guide', { id: b.dataset.guide })));
  $('#skip')?.addEventListener('click', () => { nav.stack = []; go('library'); });
}

function viewGuide({ id }) {
  const p = PROVIDERS[id];
  const s = settings();
  const steps = p.guide[uiLang()] || p.guide.en;
  app.innerHTML = `<section class="screen">${header(`${t('getKeyTitle')} ${p.name}`, `${nf(steps.length)} ${t('steps')}${p.free ? ' · ' + t('freeStart').split('·')[0] : ''}`)}
    <ol class="steps">${steps.map((st, i) => `<li><span class="num">${nf(i + 1)}</span><span>${esc(st)}</span></li>`).join('')}</ol>
    <button class="btn outline block" id="open">${ICON.ext}${t('openSite')}</button>
    <div class="key-box">
      <label class="small muted" for="key">${t('pasteKey')}</label>
      <div class="row gap"><input id="key" dir="ltr" autocomplete="off" spellcheck="false" placeholder="${p.keyPrefix}…" value="${esc(s.keys[id] || '')}"><button class="btn sm" id="paste">${t('paste')}</button></div>
      <p class="small" id="msg"></p>
      <button class="btn primary block" id="save">${t('test')}</button>
    </div>
  </section>`;
  bindNav();
  $('#open').addEventListener('click', () => window.open(p.keyUrl, '_blank'));
  $('#paste').addEventListener('click', async () => {
    try { $('#key').value = (await navigator.clipboard.readText()).trim(); } catch { $('#key').focus(); }
  });
  $('#save').addEventListener('click', async () => {
    const key = $('#key').value.trim();
    if (!key) return;
    $('#msg').textContent = t('testing');
    $('#msg').className = 'small muted';
    try {
      const model = await connect(id, key);
      $('#msg').textContent = `${t('keyOk')} (${model})`;
      $('#msg').className = 'small teal';
      setTimeout(back, 900);
    } catch (e) {
      $('#msg').textContent = `${t('keyBad')} — ${e.message || e}`;
      $('#msg').className = 'small err';
    }
  });
}

/* ---------------- voices ---------------- */
async function viewVoices({ code } = {}) {
  const s = settings();
  const c = code || s.target;
  const list = await voices.voicesFor(c);
  const chosen = await voices.voiceForLang(c);
  const my = renderId;
  const rows = await Promise.all(list.map(async (v) => {
    const inst = await voices.isInstalled(v.key);
    const job = dl.job('voice:' + v.key);
    const g = voices.gender(v);
    return `<div class="voice ${chosen === v.key ? 'on' : ''}">
      <span class="avatar ${g || ''}">${esc(v.name[0].toUpperCase())}</span>
      <div class="grow"><b dir="ltr">${esc(voices.prettyName(v))}</b><br><span class="small muted">${g ? t(g) + ' · ' : ''}${t('quality')} ${esc(v.quality)} · ${v.lang}${voices.isBundled(v.key) ? ' · ' + t('builtIn') : ''}${!inst && v.size ? ' · ' + nf(Math.round(v.size / 1e6)) + ' ' + t('mb') : ''}</span>
        ${jobHtml('voice:' + v.key)}</div>
      ${job ? '' : inst
        ? `<div class="col"><button class="btn sm ${chosen === v.key ? 'primary' : ''}" data-use="${v.key}">${chosen === v.key ? t('selected') : t('useVoice')}</button><button class="btn sm ghost" data-listen="${v.key}">${ICON.play}</button></div>`
        : `<button class="btn sm teal" data-dl="${v.key}">${ICON.down}${t('download')}</button>`}
      ${inst && !job && !voices.isBundled(v.key) ? `<button class="icon-btn" data-del="${v.key}" aria-label="${t('deleteVoice')}">${ICON.trash}</button>` : ''}
    </div>`;
  }));
  if (my !== renderId) return;
  const tabs = [...new Set([s.target, 'fa', 'en'])];
  app.innerHTML = `<section class="screen has-nav">
    <h1 class="page-title">${t('downloads')}</h1>
    <div class="card" id="offai">
      <h3>${t('offAiTitle')}</h3>
      <p class="small muted">${t('offAiIntro')}</p>
      <div id="offai-body" class="col"></div>
    </div>
    <h3>${t('voices')}</h3>
    <p class="muted small">${t('voicesIntro')}</p>
    <div class="tabs">${tabs.map((x) => `<button class="tab ${x === c ? 'on' : ''}" data-tab="${x}">${langLabel(x)}</button>`).join('')}<button class="tab ${!tabs.includes(c) ? 'on' : ''}" id="other">${t('otherLanguages')}</button></div>
    ${rows.length ? `<div class="voices">${rows.join('')}</div>` : `<p class="empty">${t('noVoiceForLang')}</p>`}
    <p class="small muted">${t('lowerQualityHint')} ${t('resumeHint')}</p>
    ${bottomNav('voices')}
  </section>`;
  bindNav();
  offAiCard();
  $$('[data-tab]').forEach((b) => b.addEventListener('click', () => go('voices', { code: b.dataset.tab }, true)));
  $('#other').addEventListener('click', () => pickLangThen((code2) => go('voices', { code: code2 }, true)));
  $$('[data-use]').forEach((b) => b.addEventListener('click', () => { voices.chooseVoice(c, b.dataset.use); render(); }));
  $$('[data-del]').forEach((b) => b.addEventListener('click', async () => { await voices.remove(b.dataset.del); render(); }));
  $$('[data-listen]').forEach((b) => b.addEventListener('click', () => sample(b.dataset.listen, c)));
  bindJobs();
  $$('[data-dl]').forEach((b) => b.addEventListener('click', async () => {
    const v = list.find((x) => x.key === b.dataset.dl);
    b.disabled = true;
    try {
      await voices.download(v);
      if (!settings().voiceByLang[c]) voices.chooseVoice(c, v.key);
    } catch (e) { toast(`${t('error')}: ${e.message || e}`); }
    render();
  }));
}

// Progress block for a running/failed background download.
function jobHtml(id) {
  const j = dl.job(id);
  if (!j) return '';
  const pc = Math.round((j.progress || 0) * 100);
  return j.state === 'error'
    ? `<div class="job err-job" data-job="${id}"><span class="small err">${t('dlFailed')}</span><button class="btn sm" data-retry="${id}">${t('retry')}</button><button class="btn sm ghost" data-stop="${id}">${t('cancel')}</button></div>`
    : `<div class="job" data-job="${id}"><div class="row between"><span class="small"><span class="spin-dot"></span>${t('downloading')}… <b data-pc>${nf(pc)}٪</b></span><button class="btn sm ghost" data-stop="${id}">${t('cancel')}</button></div><div class="prog"><i data-bar style="width:${pc}%"></i></div><span class="small muted">${t('bgHint')}</span></div>`;
}
function bindJobs(root = document) {
  $$('[data-stop]', root).forEach((b) => b.addEventListener('click', async () => { await dl.cancel(b.dataset.stop); render(); }));
  $$('[data-retry]', root).forEach((b) => b.addEventListener('click', async () => { const j = dl.job(b.dataset.retry); await dl.start(b.dataset.retry, j.title, j.files).catch((e) => toast(`${t('error')}: ${e.message || e}`)); render(); }));
}
// Live progress on the Downloads screen without redrawing everything.
let lastJobs = '';
dl.onChange((jobs) => {
  if (current()?.view !== 'voices') return;
  const ids = Object.keys(jobs).sort().join(',') + Object.values(jobs).map((j) => j.state).join(',');
  if (ids !== lastJobs) { lastJobs = ids; render(); return; }
  for (const [id, j] of Object.entries(jobs)) {
    const el = document.querySelector(`[data-job="${CSS.escape(id)}"]`);
    if (!el) continue;
    const pc = Math.round((j.progress || 0) * 100);
    const bar = el.querySelector('[data-bar]'); if (bar) bar.style.width = pc + '%';
    const lab = el.querySelector('[data-pc]'); if (lab) lab.textContent = nf(pc) + '٪';
  }
});
async function offAiCard() {
  const body = $('#offai-body');
  if (!body) return;
  const job = dl.job('nllb');
  const inst = !job && await nllb.installed();
  if (!$('#offai-body')) return;
  body.innerHTML = job ? jobHtml('nllb')
    : inst
      ? `<span class="pill ok">${ICON.check}${t('installed')}</span><button class="btn sm ghost" id="offai-rm">${ICON.trash}${t('deleteVoice')}</button>`
      : `<button class="btn teal" id="offai-dl">${ICON.down}${t('download')} (~${nf(nllb.SIZE_MB)} ${t('mb')})</button><span class="small muted">${t('offAiWifi')}</span>`;
  bindJobs(body);
  $('#offai-dl')?.addEventListener('click', async () => {
    try { await nllb.download(); } catch (e) { toast(`${t('error')}: ${e.message || e}`, 6000); }
    render();
  });
  $('#offai-rm')?.addEventListener('click', async () => { await nllb.remove(); offAiCard(); });
}

function pickLangThen(fn) {
  app.innerHTML = `<section class="screen">${header(t('otherLanguages'))}<div class="lang-list">${LANGUAGES.map((l) => `<button class="lang-row" data-code="${l.code}"><span class="flag">${l.flag}</span><span class="ln" dir="auto">${esc(l.name)}</span></button>`).join('')}</div></section>`;
  $('[data-back]').addEventListener('click', render);
  $$('.lang-row').forEach((b) => b.addEventListener('click', () => fn(b.dataset.code)));
}

const SAMPLE = { fa: 'سلام! من صدای این کتاب‌خوان هستم.', en: 'Hello! I am the voice of your book reader.' };
async function sample(key, code) {
  try {
    toast(t('preparingVoice'));
    await tts.loadVoice(key);
    const blob = await tts.synth(SAMPLE[code] || SAMPLE.en);
    const a = new Audio(URL.createObjectURL(blob));
    a.play();
  } catch (e) { toast(`${t('error')}: ${e.message || e}`); }
}

/* ---------------- settings ---------------- */
function viewSettings() {
  const s = settings();
  app.innerHTML = `<section class="screen has-nav">
    <h1 class="page-title">${t('settings')}</h1>
    <div class="card">
      <h3>${t('aiTitle')}</h3>
      <button class="row-btn" id="ai"><span>${connected().length ? connected().map((p) => PROVIDERS[p].name).join(' · ') : t('connectAi')}</span>${ICON.back.replace('flip', '')}</button>
    </div>
    <div class="card">
      <h3>${t('theme')}</h3>
      <div class="row gap wrap">${['light', 'night', 'paper'].map((th) => `<button class="theme-dot ${th} ${s.theme === th ? 'on' : ''}" data-theme="${th}"><span></span>${t('theme' + th[0].toUpperCase() + th.slice(1))}</button>`).join('')}</div>
      <div class="row between"><span>${t('fontSize')}</span><span class="row gap"><button class="btn sm" id="fsdown">A-</button><b>${nf(s.fontSize)}</b><button class="btn sm" id="fsup">A+</button></span></div>
      <div class="row between"><span>${t('offlineOnly')}</span><input type="checkbox" class="switch" id="offonly" ${s.offlineOnly ? 'checked' : ''}></div>
      <div class="row between"><span>${t('autoTurn')}</span><input type="checkbox" class="switch" id="autoturn" ${s.autoTurn ? 'checked' : ''}></div>
      <div class="row between"><span>${t('uiLanguage')}</span><span class="row gap"><button class="btn sm ${uiLang() === 'fa' ? 'primary' : ''}" data-ui="fa">فارسی</button><button class="btn sm ${uiLang() === 'en' ? 'primary' : ''}" data-ui="en">English</button></span></div>
    </div>
    <div class="about">
      <div class="magi" dir="ltr">MAGI<span>LABS</span></div>
      <p>${t('madeBy')} <b>MAGI Labs</b></p>
      <p class="muted">${t('developer')}: ${t('devName')}</p>
      <p class="small muted">${t('version')} ${esc(APP_VERSION)} · ${t('autoUpdate')}</p>
    </div>
    ${bottomNav('settings')}
  </section>`;
  bindNav();
  $('#ai').addEventListener('click', () => go('ai'));
  $$('[data-theme]').forEach((b) => b.addEventListener('click', () => { save({ theme: b.dataset.theme }); applyLook(); render(); }));
  $('#fsdown').addEventListener('click', () => { save({ fontSize: Math.max(14, s.fontSize - 1) }); applyLook(); render(); });
  $('#fsup').addEventListener('click', () => { save({ fontSize: Math.min(30, s.fontSize + 1) }); applyLook(); render(); });
  $('#autoturn').addEventListener('change', (e) => save({ autoTurn: e.target.checked }));
  $('#offonly').addEventListener('change', (e) => save({ offlineOnly: e.target.checked }));
  $$('[data-ui]').forEach((b) => b.addEventListener('click', () => { save({ uiLang: b.dataset.ui }); setUiLang(b.dataset.ui); render(); }));
}

function applyLook() {
  const s = settings();
  document.documentElement.dataset.theme = s.theme;
  document.documentElement.style.setProperty('--fs', s.fontSize + 'px');
}

/* ---------------- reader ---------------- */
const reader = { book: null, doc: null, page: 0, segs: [], idx: 0, playing: false, orig: null, audio: new Audio(), audioCache: new Map(), loadToken: 0, voiceKey: null, synthQueue: Promise.resolve() };
reader.audio.preservesPitch = true;

async function openBook(id) {
  const b = await books.get(id);
  if (!b) return;
  if (reader.book?.id !== id) {
    stopPlayback();
    const file = await books.file(id);
    try { reader.doc = await openDoc(file, b.title + (b.type === 'epub' ? '.epub' : '.pdf')); } catch { toast(t('pdfLoadError')); return; }
    reader.book = b;
    reader.page = Math.min(b.page || 0, reader.doc.numPages - 1);
  }
  b.openedAt = Date.now();
  books.put(b);
  go('reader', { id });
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];

function viewReader() {
  const s = settings();
  const b = reader.book;
  if (!b) { go('library', {}, true); return; }
  const v = s.view;
  app.innerHTML = `<section class="screen reader view-${v}">
    <header class="top">
      <button class="icon-btn" data-back aria-label="${t('back')}">${ICON.back}</button>
      <div class="top-title"><h1 dir="auto">${esc(b.title)}</h1><p id="pageinfo"></p></div>
      <button class="pill ${s.offlineOnly ? 'dark' : 'ok'}" id="net" aria-label="${t('offlineOnly')}">${s.offlineOnly ? ICON.phone + t('offlineShort') : ICON.cloud + t('onlineShort')}</button>
      <button class="pill orange" id="mode">${esc(modeName(s.mode))}</button>
    </header>
    <div class="seg-row">
      <div class="seg">${['original', 'translation', 'split'].map((x) => `<button data-view="${x}" class="${v === x ? 'on' : ''}">${t({ original: 'viewOriginal', translation: 'viewTranslation', split: 'viewSplit' }[x])}</button>`).join('')}</div>
      <button class="chip" id="pre" aria-label="${t('moreOptions')}">${ICON.more}</button>
    </div>
    <div class="stage">
      <div class="orig" id="orig"></div>
      <div class="trans" id="trans" dir="${isRtl(s.target) ? 'rtl' : 'ltr'}" lang="${s.target}"></div>
      <div class="subtitle" id="subtitle" dir="${isRtl(s.target) ? 'rtl' : 'ltr'}" ${s.subtitles && v === 'original' ? '' : 'hidden'}></div>
    </div>
    <p class="status" id="status"></p>
    <div class="player">
      <div class="row gap progress"><span id="pnum"></span><input type="range" id="seek" min="1" max="${reader.doc.numPages}" value="${reader.page + 1}" dir="ltr"><span>${nf(reader.doc.numPages)}</span></div>
      <div class="controls">
        <button class="ctl" id="prev" aria-label="${t('prevPage')}">${ICON.prev}</button>
        <button class="ctl big" id="play" aria-label="${t('play')}">${reader.playing ? ICON.pause : ICON.play}</button>
        <button class="ctl" id="next" aria-label="${t('nextPage')}">${ICON.next}</button>
      </div>
      <div class="mini">
        <button id="speed"><span class="small">${t('speed')}</span><b>${s.speed}×</b></button>
        <label><span class="small">${t('volume')}</span><input type="range" id="vol" min="0" max="1" step="0.05" value="${s.volume}" dir="ltr"></label>
        <button id="voice"><span class="small">${t('narrator')}</span><b id="vname">—</b></button>
      </div>
    </div>
  </section>`;
  bindNav();
  $$('[data-view]').forEach((x) => x.addEventListener('click', () => { save({ view: x.dataset.view }); keepPlaying(viewReader); }));
  $('#pre').addEventListener('click', readerMenu);
  $('#net').addEventListener('click', () => { save({ offlineOnly: !settings().offlineOnly }); toast(settings().offlineOnly ? t('nowOffline') : t('nowOnline')); const was = reader.playing; stopPlayback(); viewReader(); if (was) setTimeout(() => startPlayback(0), 0); });
  $('#mode').addEventListener('click', modeSheet);
  $('#prev').addEventListener('click', () => turn(-1));
  $('#next').addEventListener('click', () => turn(1));
  $('#play').addEventListener('click', togglePlay);
  $('#seek').addEventListener('change', (e) => gotoPage(+e.target.value - 1));
  $('#speed').addEventListener('click', () => {
    const sp = SPEEDS[(SPEEDS.indexOf(settings().speed) + 1) % SPEEDS.length];
    save({ speed: sp });
    reader.audio.playbackRate = sp;
    $('#speed b').textContent = sp + '×';
  });
  $('#vol').addEventListener('input', (e) => { save({ volume: +e.target.value }); reader.audio.volume = +e.target.value; });
  $('#voice').addEventListener('click', () => go('voices', { code: settings().target }));
  reader.audio.volume = s.volume;
  reader.audio.playbackRate = s.speed;
  loadPage(reader.page, { keepAudio: reader.playing });
}

// Re-render the reader without interrupting the voice.
function keepPlaying(fn) { fn(); }

function status(msg) { const el = $('#status'); if (el) el.textContent = msg || ''; }

async function gotoPage(i) {
  const was = reader.playing;
  stopPlayback();
  await loadPage(i);
  if (was) startPlayback(0);
}
function turn(d) {
  const n = reader.page + d;
  if (n < 0 || n >= reader.doc.numPages) return;
  gotoPage(n);
}

const keyBase = (b, i) => { const s = settings(); return `${b.id}|${i}|${s.target}|${b.source || 'auto'}`; };
const aiKey = (b, i) => { const s = settings(); return `${keyBase(b, i)}|${s.mode}|${s.provider || 'none'}`; };
const offKey = (b, i) => `${keyBase(b, i)}|offline`;
const hasAi = () => connected().length > 0;
const tag = (segs, offline) => { segs.offline = offline; return segs; };

// AI translation if we can; otherwise (no key, no internet, AI failing) the free offline one.
async function segmentsFor(i, { book = reader.book, doc = reader.doc, aiOnly = false, quiet = false } = {}) {
  const s = settings();
  const hit = s.offlineOnly ? null : await cache.get(aiKey(book, i));
  if (hit) return tag(hit, false);
  const text = await doc.getText(i);
  let aiErr = null;
  if (hasAi() && navigator.onLine && !s.offlineOnly) {
    try {
      let image = null;
      if (text.trim().length < 20) {
        image = await doc.getImage(i);
        if (!image) return tag([], false);
      }
      const segs = await translatePage({ text, imageB64: image, mode: s.mode, target: s.target, source: book.source },
        () => { if (!quiet && book === reader.book && i === reader.page) status(t('busyRetry')); });
      if (segs.length) await cache.put(aiKey(book, i), segs);
      return tag(segs, false);
    } catch (e) {
      if (aiOnly || e.code === 'no-key') throw e;
      aiErr = e;
      if (!/busy/.test(e.code || '') && navigator.onLine && !/network|failed to fetch|timeout|unable to resolve|connect/i.test(String(e.message))) throw e;
    }
  }
  if (aiOnly) throw Object.assign(new Error(t('offline')), { code: 'net' });
  const offHit = await cache.get(offKey(book, i));
  if (offHit) return tag(offHit, true);
  if (text.trim().length < 20) {
    if (aiErr) throw aiErr;
    return tag([], true);
  }
  try {
    const segs = await offline.translatePageOffline({ text, source: book.source, target: s.target });
    if (segs.length) await cache.put(offKey(book, i), segs);
    return tag(segs, true);
  } catch (e) {
    if (e.code === 'no-offline' && !hasAi()) throw Object.assign(new Error('no-key'), { code: 'no-key' });
    if (aiErr && e.code === 'no-offline') throw aiErr;
    throw e;
  }
}

const pending = new Map();
function segmentsOnce(i, opts = {}) {
  const k = `${aiKey(reader.book, i)}|${opts.aiOnly ? 'ai' : 'any'}`;
  if (!pending.has(k)) pending.set(k, segmentsFor(i, opts).finally(() => setTimeout(() => pending.delete(k), 0)));
  return pending.get(k);
}

/* ---- translating ahead, in the background, while online ---- */
const pre = { running: false, bookId: null, from: 0, to: 0, done: 0, stop: false };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitOnline = () => (navigator.onLine ? Promise.resolve() : new Promise((r) => window.addEventListener('online', r, { once: true })));

async function readyCount(book, from, to) {
  let n = 0;
  for (let i = from; i <= to; i++) if (await cache.get(aiKey(book, i))) n++;
  return n;
}

async function startPrefetch(from, to) {
  const b = reader.book;
  if (!b || !hasAi()) { go('ai'); return; }
  to = Math.min(to, reader.doc.numPages - 1);
  b.prefetch = { from, to };
  await books.put(b);
  pre.stop = false;
  if (pre.running && pre.bookId === b.id) { pre.from = from; pre.to = to; return; }
  runPrefetch();
}

async function runPrefetch() {
  const b = reader.book;
  if (!b?.prefetch || pre.running) return;
  Object.assign(pre, { running: true, bookId: b.id, from: b.prefetch.from, to: b.prefetch.to, stop: false });
  pre.done = await readyCount(b, pre.from, pre.to);
  preBadge();
  for (let i = pre.from; i <= pre.to && !pre.stop && reader.book === b; i++) {
    if (await cache.get(aiKey(b, i))) continue;
    let tries = 0;
    for (;;) {
      if (pre.stop || reader.book !== b) break;
      await waitOnline();
      try {
        await segmentsOnce(i, { aiOnly: true, quiet: true });
        pre.done++;
        preBadge();
        await sleep(1500);
        break;
      } catch (e) {
        if (e.code === 'no-key' || !/busy|net/.test(e.code || '') && navigator.onLine && tries > 1) { pre.stop = true; toast(`${t('aiError')}: ${e.message}`); break; }
        tries++;
        await sleep(Math.min(60000, 10000 * tries));
      }
    }
  }
  const finished = !pre.stop && reader.book === b;
  pre.running = false;
  if (finished) { delete b.prefetch; await books.put(b); toast(t('preDone')); }
  preBadge();
}

function stopPrefetch() {
  pre.stop = true;
  if (reader.book) { delete reader.book.prefetch; books.put(reader.book); }
  preBadge();
}

function preBadge() {
  const el = $('#pre');
  if (!el) return;
  const on = pre.running && reader.book && pre.bookId === reader.book.id;
  el.classList.toggle('on', on);
  el.innerHTML = on ? `${ICON.down}<small>${nf(pre.done)}/${nf(pre.to - pre.from + 1)}</small>` : ICON.more;
}

async function prefetchSheet() {
  const b = reader.book;
  const s = settings();
  const n = reader.doc.numPages;
  const canOff = await offline.available();
  const sheet = document.createElement('div');
  sheet.className = 'sheet-wrap';
  const opt = (id, label, sub) => `<button class="mode" data-pre="${id}"><span class="mode-ic teal">${ICON.down}</span><span><b>${label}</b><span class="muted small">${sub}</span></span></button>`;
  sheet.innerHTML = `<div class="sheet">
    <h3>${t('preTitle')}</h3>
    <p class="muted small">${t('preIntro')}</p>
    ${pre.running && pre.bookId === b.id ? `<div class="note">${t('preRunning')} ${nf(pre.done)}/${nf(pre.to - pre.from + 1)}</div><button class="btn block" data-pre="stop">${t('preStop')}</button>` : ''}
    ${opt('10', t('preNext10'), t('preNextSub'))}
    ${opt('50', t('preNext50'), t('preNextSub'))}
    ${opt('all', t('preAll'), `${nf(n)} ${t('prePages')}`)}
    <h3>${t('offTitle')}</h3>
    <p class="muted small">${t('offAiHint')}</p>
    ${canOff ? `<p class="muted small">${t('offIntro')}</p>` : ''}
    ${canOff ? `<button class="btn block outline" id="offpack">${ICON.down}${t('offDownload')} (${lang(b.source === 'auto' ? 'en' : b.source).name} + ${lang(s.target).name})</button><p class="small muted" id="offmsg"></p>` : ''}
  </div>`;
  document.body.append(sheet);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.remove(); });
  $$('[data-pre]', sheet).forEach((x) => x.addEventListener('click', () => {
    const v = x.dataset.pre;
    sheet.remove();
    if (v === 'stop') return stopPrefetch();
    const from = reader.page;
    startPrefetch(v === 'all' ? 0 : from, v === 'all' ? n - 1 : from + (+v) - 1);
    toast(t('preStarted'));
  }));
  $('#offpack', sheet)?.addEventListener('click', () => downloadPacks($('#offmsg', sheet), $('#offpack', sheet)));
}

async function downloadPacks(msgEl, btn) {
  const b = reader.book;
  let src = b.source;
  if (src === 'auto') src = (await offline.detect(await reader.doc.getText(reader.page))) || 'en';
  if (btn) btn.disabled = true;
  if (msgEl) msgEl.textContent = t('offDownloading');
  try {
    if (!offline.supports(src, settings().target)) throw new Error(t('offLangNo'));
    await offline.prepare(src, settings().target);
    if (msgEl) msgEl.textContent = t('offReady');
    toast(t('offReady'));
    if (!reader.segs.length) loadPage(reader.page);
  } catch (e) {
    if (msgEl) msgEl.textContent = `${t('error')}: ${e.message || e}`;
    else toast(`${t('error')}: ${e.message || e}`);
    if (btn) btn.disabled = false;
  }
}

async function loadPage(i, { keepAudio = false } = {}) {
  const token = ++reader.loadToken;
  const s = settings();
  reader.page = i;
  reader.book.page = i;
  books.put(reader.book);
  if (!keepAudio) { reader.idx = 0; reader.audioCache.clear(); }
  $('#pageinfo') && ($('#pageinfo').textContent = `${t('page')} ${nf(i + 1)} ${t('of')} ${nf(reader.doc.numPages)}`);
  $('#pnum') && ($('#pnum').textContent = nf(i + 1));
  $('#seek') && ($('#seek').value = i + 1);
  const origEl = $('#orig');
  const transEl = $('#trans');
  reader.orig = null;
  if (s.view !== 'translation' && origEl) {
    origEl.innerHTML = '<div class="spinner"></div>';
    try { reader.orig = await reader.doc.renderOriginal(i, origEl); } catch (e) { console.error(e); }
    if (token !== reader.loadToken) return;
  }
  transEl.innerHTML = '<div class="spinner"></div>';
  status(t('translating'));
  let segs = [];
  try {
    segs = await segmentsOnce(i);
  } catch (e) {
    if (token !== reader.loadToken) return;
    status('');
    const canOff = await offline.available();
    if (e.code === 'no-key') {
      transEl.innerHTML = `<div class="callout"><p>${t('needKey')}</p><button class="btn primary" id="conn">${t('connectAi')}</button>${canOff ? `<p class="small muted">${t('orOffline')}</p><button class="btn outline" id="pack">${t('offDownload')}</button>` : ''}</div>`;
      $('#conn').addEventListener('click', () => go('ai'));
    } else if (e.code === 'offline-pack') {
      transEl.innerHTML = `<div class="callout"><p>${t('offNeedPack')}</p><button class="btn primary" id="pack">${t('offDownload')}</button><p class="small muted" id="packmsg"></p>${hasAi() ? `<button class="btn" id="retry">${t('retry')}</button>` : ''}</div>`;
    } else if (e.code === 'offline-lang') {
      transEl.innerHTML = `<div class="callout"><p>${t('offLangNo')}</p><button class="btn" id="retry">${t('retry')}</button></div>`;
    } else {
      const why = !navigator.onLine ? t('offline') : e.code === 'busy' ? t('busyFail') : e.message;
      transEl.innerHTML = `<div class="callout"><p>${t('aiError')}: ${esc(why)}</p>${e.code === 'busy' ? `<button class="btn ghost" id="other">${t('tryOtherAi')}</button>` : ''}<button class="btn" id="retry">${t('retry')}</button></div>`;
      $('#other')?.addEventListener('click', () => go('ai'));
    }
    $('#retry')?.addEventListener('click', () => loadPage(i));
    $('#pack')?.addEventListener('click', () => downloadPacks($('#packmsg'), $('#pack')));
    stopPlayback();
    return;
  }
  if (token !== reader.loadToken) return;
  reader.segs = segs;
  status(segs.length ? (segs.offline ? t('offUsed') : '') : t('noText'));
  transEl.innerHTML = segs.map((sg, j) => `<span class="sg" data-i="${j}">${esc(sg.t)}</span> `).join('');
  $$('.sg', transEl).forEach((el) => el.addEventListener('click', () => { const was = reader.playing; stopPlayback(); reader.idx = +el.dataset.i; mark(reader.idx); if (was || true) startPlayback(reader.idx); }));
  if (reader.playing || keepAudio) mark(reader.idx);
  // Prepare the next two pages in the background.
  (async () => { for (let k = 1; k <= 2 && i + k < reader.doc.numPages; k++) { if (token !== reader.loadToken) return; await segmentsOnce(i + k).catch(() => {}); } })();
  if (reader.book.prefetch && !pre.running) runPrefetch();
  preBadge();
  voiceLabel();
}

async function voiceLabel() {
  const key = await voices.voiceForLang(settings().target);
  reader.voiceKey = key;
  const el = $('#vname');
  if (el) el.textContent = key ? voices.prettyName({ name: key.split('-')[1] || key }) : '—';
}

function mark(j) {
  const s = settings();
  $$('.sg.on').forEach((e) => e.classList.remove('on'));
  const el = $(`.sg[data-i="${j}"]`);
  if (el) { el.classList.add('on'); if (s.view !== 'original') el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  const sg = reader.segs[j];
  const sub = $('#subtitle');
  if (sub) sub.textContent = sg ? sg.t : '';
  const ab = $('#ab-text');
  if (ab) ab.textContent = sg ? sg.t : '';
  if (s.highlight && reader.orig) reader.orig.highlight(sg?.s);
}

function audioFor(j) {
  if (!reader.audioCache.has(j)) {
    const text = reader.segs[j]?.t;
    const p = reader.synthQueue = reader.synthQueue.catch(() => {}).then(() => tts.synth(text));
    reader.audioCache.set(j, p);
  }
  return reader.audioCache.get(j);
}

async function startPlayback(from = reader.idx) {
  if (!reader.segs.length) return;
  const key = reader.voiceKey || await voices.voiceForLang(settings().target);
  if (!key) { toast(t('noVoiceForLang'), 5000); go('voices', { code: settings().target }); return; }
  reader.playing = true;
  setPlayIcon();
  KeepAwake.keepAwake().catch(() => {});
  try {
    if (tts.currentVoice() !== key) { status(t('preparingVoice')); await tts.loadVoice(key); status(''); }
  } catch (e) { status(''); toast(`${t('error')}: ${e.message || e}`); stopPlayback(); return; }
  const token = reader.loadToken;
  for (let j = from; reader.playing && j < reader.segs.length; j++) {
    reader.idx = j;
    mark(j);
    let blob;
    try { blob = await audioFor(j); } catch (e) { console.error(e); continue; }
    audioFor(j + 1 < reader.segs.length ? j + 1 : j);
    if (!reader.playing || token !== reader.loadToken) return;
    await playBlob(blob);
  }
  if (reader.playing && token === reader.loadToken) {
    if (settings().autoTurn && reader.page + 1 < reader.doc.numPages) {
      await loadPage(reader.page + 1);
      startPlayback(0);
    } else stopPlayback();
  }
}

function playBlob(blob) {
  return new Promise((resolve) => {
    const a = reader.audio;
    const url = URL.createObjectURL(blob);
    a.src = url;
    a.playbackRate = settings().speed;
    a.volume = settings().volume;
    const done = () => { a.onended = a.onpause = a.onerror = null; URL.revokeObjectURL(url); resolve(); };
    a.onended = done;
    a.onerror = done;
    a.onpause = () => { if (!reader.playing) done(); };
    a.play().catch(done);
  });
}

function stopPlayback() {
  reader.playing = false;
  try { reader.audio.pause(); } catch { /* ignore */ }
  KeepAwake.allowSleep().catch(() => {});
  setPlayIcon();
}
function togglePlay() { if (reader.playing) stopPlayback(); else startPlayback(reader.idx); }
function setPlayIcon() {
  for (const id of ['#play', '#ab-play']) { const el = $(id); if (el) el.innerHTML = reader.playing ? ICON.pause : ICON.play; }
}

function readerMenu() {
  const s = settings();
  const sheet = document.createElement('div');
  sheet.className = 'sheet-wrap';
  const sw = (id, label, on) => `<label class="row between menu-row"><span>${label}</span><input type="checkbox" class="switch" id="${id}" ${on ? 'checked' : ''}></label>`;
  sheet.innerHTML = `<div class="sheet">
    <button class="menu-item" id="m-mode">${ICON.translate}<span class="grow"><b>${t('howTranslate')}</b><br><span class="small muted">${esc(modeName(s.mode))} · ${langLabel(reader.book.source || 'auto')} ← ${langLabel(s.target)}</span></span></button>
    <button class="menu-item" id="m-pre">${ICON.down}<span class="grow"><b>${t('preTitle')}</b><br><span class="small muted">${t('preShort')}</span></span></button>
    <button class="menu-item" id="m-book">${ICON.moon}<span class="grow"><b>${t('audiobook')}</b><br><span class="small muted">${t('audiobookShort')}</span></span></button>
    ${sw('m-off', t('offlineOnly'), s.offlineOnly)}
    ${sw('m-sub', t('subtitles'), s.subtitles)}
    ${sw('m-hl', t('highlightOriginal'), s.highlight)}
    ${sw('m-turn', t('autoTurn'), s.autoTurn)}
  </div>`;
  document.body.append(sheet);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.remove(); });
  $('#m-mode', sheet).addEventListener('click', () => { sheet.remove(); modeSheet(); });
  $('#m-pre', sheet).addEventListener('click', () => { sheet.remove(); prefetchSheet(); });
  $('#m-book', sheet).addEventListener('click', () => { sheet.remove(); audiobook(); });
  $('#m-sub', sheet).addEventListener('change', (e) => { save({ subtitles: e.target.checked }); const el = $('#subtitle'); if (el) el.hidden = !(e.target.checked && settings().view === 'original'); });
  $('#m-hl', sheet).addEventListener('change', (e) => { save({ highlight: e.target.checked }); if (!e.target.checked) reader.orig?.highlight(null); });
  $('#m-turn', sheet).addEventListener('change', (e) => save({ autoTurn: e.target.checked }));
  $('#m-off', sheet).addEventListener('change', (e) => { save({ offlineOnly: e.target.checked }); sheet.remove(); const was = reader.playing; stopPlayback(); loadPage(reader.page).then(() => was && startPlayback(0)); });
}

function modeSheet() {
  const s = settings();
  const sheet = document.createElement('div');
  sheet.className = 'sheet-wrap';
  sheet.innerHTML = `<div class="sheet"><h3>${t('howTranslate')}</h3>${MODES.map((m) => `<button class="mode ${s.mode === m.id ? 'on' : ''}" data-m="${m.id}"><span class="mode-ic ${m.tone}">${m.icon}</span><span><b>${esc(modeName(m.id))}</b><span class="muted small">${modeDesc(m.id)}</span></span></button>`).join('')}
    <button class="row-btn" id="langs"><span>${langLabel(reader.book.source || 'auto')} ← ${langLabel(s.target)}</span></button></div>`;
  document.body.append(sheet);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.remove(); });
  $$('[data-m]', sheet).forEach((b) => b.addEventListener('click', () => { save({ mode: b.dataset.m }); sheet.remove(); const was = reader.playing; stopPlayback(); viewReader(); if (was) setTimeout(() => startPlayback(0), 0); }));
  $('#langs', sheet).addEventListener('click', () => { sheet.remove(); go('translate'); });
}

function audiobook() {
  const ov = document.createElement('div');
  ov.className = 'audiobook';
  ov.innerHTML = `<p class="ab-title" dir="auto">${esc(reader.book.title)}</p><p class="ab-text" id="ab-text" dir="auto"></p>
    <button class="ctl big" id="ab-play">${reader.playing ? ICON.pause : ICON.play}</button><p class="ab-hint">${t('audiobookHint')}</p>`;
  document.body.append(ov);
  $('#ab-play').addEventListener('click', (e) => { e.stopPropagation(); togglePlay(); });
  let lastTap = 0;
  ov.addEventListener('click', () => { const now = Date.now(); if (now - lastTap < 400) ov.remove(); lastTap = now; });
  if (!reader.playing) startPlayback(reader.idx);
}

/* ---------------- start ---------------- */
async function start() {
  const s = settings();
  const ui = s.uiLang || ((navigator.language || 'en').startsWith('fa') ? 'fa' : 'en');
  setUiLang(ui);
  applyLook();
  if (!s.onboarded) go('welcome'); else go('library');
  document.addEventListener('backbutton', back);
  if (Capacitor.isNativePlatform()) {
    import('@capacitor/app').then(({ App }) => App.addListener('backButton', () => { if ($('.audiobook')) $('.audiobook').remove(); else if ($('.sheet-wrap')) $('.sheet-wrap').remove(); else if (nav.stack.length > 1) back(); else App.minimizeApp(); })).catch(() => {});
  }
  refreshAll();
  dl.sync();
  const up = await checkForUpdate();
  if (up.apkUrl) { toast(t('newApk'), 8000); $('#toast').onclick = () => window.open(up.apkUrl, '_blank'); }
}
start();
if (location.port && location.hostname === 'localhost') window.__dbg = { tts, voices, settings, save };
