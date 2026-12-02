// Silent live updates: the app's screens and logic update from GitHub without reinstalling.
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

export const APP_VERSION = __APP_VERSION__;
const REPO = __REPO__;
const LATEST = `https://github.com/${REPO}/releases/latest/download/web.json`;

const newer = (a, b) => {
  const pa = String(a).split(/[.-]/).map((x) => parseInt(x, 10) || 0);
  const pb = String(b).split(/[.-]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  }
  return false;
};

// Returns {ready: bool, apkUrl?: string} so the app can show a small note.
export async function checkForUpdate() {
  if (!Capacitor.isNativePlatform()) return {};
  try { await CapacitorUpdater.notifyAppReady(); } catch { /* first run */ }
  try {
    const r = await CapacitorHttp.get({ url: LATEST + '?t=' + Date.now(), connectTimeout: 15000, readTimeout: 20000 });
    const info = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
    if (!info?.version) return {};
    const result = {};
    const native = (await CapacitorUpdater.getBuiltinVersion?.().catch(() => null))?.version;
    if (info.minNative && native && newer(info.minNative, native)) result.apkUrl = info.apk;
    if (newer(info.version, APP_VERSION) && !result.apkUrl) {
      const bundle = await CapacitorUpdater.download({ url: info.url, version: info.version });
      await CapacitorUpdater.next({ id: bundle.id });
      result.ready = true;
    }
    return result;
  } catch {
    return {};
  }
}
