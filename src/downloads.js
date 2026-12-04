// Big downloads (voices, offline AI) run in Android's background, with a progress notification.
// They keep going when you leave or close the app, and are picked up again when it opens.
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';

const STORE = 'downloads';
const listeners = new Set();
let plugin;

function read() { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch { return {}; } }
function write(j) { try { localStorage.setItem(STORE, JSON.stringify(j)); } catch { /* ignore */ } }
function emit() { const j = read(); listeners.forEach((fn) => { try { fn(j); } catch { /* ignore */ } }); }
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// id -> {title, native, files, progress, state: 'running'|'error', error}
export const job = (id) => read()[id] || null;
export const active = (id) => job(id)?.state === 'running';

function update(id, patch) {
  const j = read();
  if (patch === null) delete j[id]; else j[id] = { ...(j[id] || {}), ...patch };
  write(j);
  emit();
}
const byNative = (nid) => Object.entries(read()).find(([, v]) => v.native === nid)?.[0];

async function load() {
  if (plugin || !Capacitor.isNativePlatform()) return plugin;
  ({ CapacitorDownloader: plugin } = await import('@capgo/capacitor-downloader'));
  plugin.addListener('downloadProgress', (e) => { const id = byNative(e.id); if (id) update(id, { progress: e.progress || 0, state: 'running' }); });
  plugin.addListener('downloadCompleted', (e) => { const id = byNative(e.id); if (id) update(id, null); });
  plugin.addListener('downloadFailed', (e) => { const id = byNative(e.id); if (id) update(id, { state: 'error', error: e.error || 'failed' }); });
  return plugin;
}

// files: [{url, path}] where path is inside the app's private files folder.
// Android 13+: a download only survives closing the app if we may show its notification.
async function askNotifications() {
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const st = await LocalNotifications.checkPermissions();
    if (st.display !== 'granted') await LocalNotifications.requestPermissions();
  } catch { /* older Android: nothing to ask */ }
}

async function removeFiles(files) {
  for (const f of files || []) await Filesystem.deleteFile({ path: f.path, directory: Directory.Data }).catch(() => {});
}

export async function start(id, title, files) {
  const p = await load();
  if (!p) throw new Error('only on the phone');
  await askNotifications();
  const old = job(id);
  if (old?.native) { try { await p.stop({ id: old.native }); } catch { /* gone */ } }
  await removeFiles(files);
  for (const f of files) {
    const dir = f.path.slice(0, f.path.lastIndexOf('/'));
    if (dir) await Filesystem.mkdir({ path: dir, directory: Directory.Data, recursive: true }).catch(() => {});
  }
  const native = `${id}-${Date.now()}`;
  update(id, { title, native, files, progress: 0, state: 'running', error: null });
  try {
    await p.download({
      id: native,
      files: files.map((f) => ({ url: f.url, destination: 'files/' + f.path })),
      androidHttpEngine: 'okhttp',
      notification: 'progress',
      title,
      retries: 8,
      network: 'cellular',
    });
  } catch (e) {
    update(id, { state: 'error', error: String(e?.message || e) });
    throw e;
  }
}

export async function cancel(id) {
  const j = job(id);
  if (!j) return;
  try { await (await load())?.stop({ id: j.native }); } catch { /* already gone */ }
  await removeFiles(j.files); // never leave half-downloaded files that look installed
  update(id, null);
}

// On app start: ask Android how unfinished downloads are doing, and restart lost ones.
export async function sync() {
  const p = await load();
  if (!p) return;
  for (const [id, j] of Object.entries(read())) {
    if (j.state !== 'running') continue;
    try {
      const s = await p.checkStatus({ id: j.native });
      if (s.state === 'DONE') update(id, null);
      else if (s.state === 'ERROR') update(id, { state: 'error', error: 'failed' });
      else if (s.state === 'PAUSED') await p.resume({ id: j.native });
      else update(id, { progress: s.progress || j.progress });
    } catch {
      start(id, j.title, j.files).catch(() => {});
    }
  }
}
