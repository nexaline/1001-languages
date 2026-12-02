// Local storage: books and translations in IndexedDB, settings in localStorage.
const DB_NAME = 'hezar-zaban';
let dbp;

function db() {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const d = req.result;
        d.createObjectStore('books', { keyPath: 'id' });
        d.createObjectStore('files');
        d.createObjectStore('cache');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbp;
}

async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tr = d.transaction(store, mode);
    const s = tr.objectStore(store);
    const r = fn(s);
    tr.oncomplete = () => resolve(r && 'result' in r ? r.result : undefined);
    tr.onerror = () => reject(tr.error);
  });
}

export const books = {
  all: () => tx('books', 'readonly', (s) => s.getAll()).then((a) => (a || []).sort((x, y) => (y.openedAt || 0) - (x.openedAt || 0))),
  get: (id) => tx('books', 'readonly', (s) => s.get(id)),
  put: (b) => tx('books', 'readwrite', (s) => s.put(b)),
  remove: async (id) => {
    await tx('books', 'readwrite', (s) => s.delete(id));
    await tx('files', 'readwrite', (s) => s.delete(id));
    const d = await db();
    await new Promise((resolve) => {
      const tr = d.transaction('cache', 'readwrite');
      const s = tr.objectStore('cache');
      const req = s.openCursor();
      req.onsuccess = () => {
        const c = req.result;
        if (!c) return;
        if (String(c.key).startsWith(id + '|')) c.delete();
        c.continue();
      };
      tr.oncomplete = resolve;
      tr.onerror = resolve;
    });
  },
  file: (id) => tx('files', 'readonly', (s) => s.get(id)),
  putFile: (id, blob) => tx('files', 'readwrite', (s) => s.put(blob, id)),
};

export const cache = {
  get: (k) => tx('cache', 'readonly', (s) => s.get(k)),
  put: (k, v) => tx('cache', 'readwrite', (s) => s.put(v, k)),
};

const DEFAULTS = {
  uiLang: null,
  target: null,
  source: 'auto',
  mode: 'medium',
  provider: null,
  keys: {},
  models: {},
  theme: 'light',
  fontSize: 18,
  speed: 1,
  volume: 1,
  view: 'translation',
  subtitles: true,
  highlight: true,
  autoTurn: true,
  voiceByLang: {},
  onboarded: false,
};

let cached;
export function settings() {
  if (!cached) {
    try { cached = { ...DEFAULTS, ...JSON.parse(localStorage.getItem('settings') || '{}') }; } catch { cached = { ...DEFAULTS }; }
  }
  return cached;
}
export function save(patch) {
  cached = { ...settings(), ...patch };
  try { localStorage.setItem('settings', JSON.stringify(cached)); } catch { /* storage full or blocked */ }
  return cached;
}
