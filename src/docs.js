// Opening PDF and EPUB books: page text, page pictures and the original-page view.
import * as pdfjs from 'pdfjs-dist';
import JSZip from 'jszip';

pdfjs.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.mjs';

const norm = (s) => s.replace(/[\s‌‏‎]+/g, ' ').trim().toLowerCase();

export async function openDoc(blob, name = '') {
  const buf = await blob.arrayBuffer();
  const head = new Uint8Array(buf.slice(0, 4));
  const isZip = head[0] === 0x50 && head[1] === 0x4b;
  if (isZip || /\.epub$/i.test(name)) return openEpub(buf, name);
  return openPdf(buf, name);
}

/* ---------------- PDF ---------------- */
async function openPdf(buf, name) {
  const pdf = await pdfjs.getDocument({ data: buf, isEvalSupported: false }).promise;
  let title = name.replace(/\.pdf$/i, '');
  try {
    const meta = await pdf.getMetadata();
    const mt = meta?.info?.Title?.trim();
    if (mt && mt.length > 1 && !/^(untitled|unknown|microsoft word|document)/i.test(mt)) title = mt;
  } catch { /* no metadata */ }

  const textCache = new Map();
  async function pageText(i) {
    if (textCache.has(i)) return textCache.get(i);
    const page = await pdf.getPage(i + 1);
    const tc = await page.getTextContent();
    let text = '';
    const items = [];
    for (const it of tc.items) {
      if (!('str' in it)) continue;
      const start = text.length;
      text += it.str;
      items.push({ it, start, end: text.length });
      text += it.hasEOL ? '\n' : (it.str.endsWith(' ') ? '' : ' ');
    }
    const r = { text: text.replace(/[ \t]+\n/g, '\n').trim(), items, page };
    textCache.set(i, r);
    return r;
  }

  async function renderTo(i, width) {
    const page = await pdf.getPage(i + 1);
    const base = page.getViewport({ scale: 1 });
    const scale = width / base.width;
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport, canvas }).promise;
    return { canvas, viewport };
  }

  return {
    type: 'pdf',
    title,
    numPages: pdf.numPages,
    async getText(i) { return (await pageText(i)).text; },
    async getImage(i) {
      const { canvas } = await renderTo(i, 1400);
      return canvas.toDataURL('image/jpeg', 0.82).split(',')[1];
    },
    async cover() {
      try {
        const { canvas } = await renderTo(0, 240);
        return canvas.toDataURL('image/jpeg', 0.75);
      } catch { return null; }
    },
    async renderOriginal(i, container) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const cssWidth = Math.max(280, container.clientWidth - 2);
      const { canvas, viewport } = await renderTo(i, cssWidth * dpr);
      canvas.style.width = cssWidth + 'px';
      canvas.style.height = (canvas.height / dpr) + 'px';
      const wrap = document.createElement('div');
      wrap.className = 'pdf-page';
      wrap.style.width = cssWidth + 'px';
      wrap.style.height = (canvas.height / dpr) + 'px';
      const layer = document.createElement('div');
      layer.className = 'hl-layer';
      wrap.append(canvas, layer);
      container.replaceChildren(wrap);
      const { text, items } = await pageText(i);
      // Map normalised text offsets back to items.
      let flat = '';
      const spans = [];
      for (const x of items) {
        const s = norm(x.it.str);
        if (!s) continue;
        const start = flat.length;
        flat += s + ' ';
        spans.push({ x, start, end: start + s.length });
      }
      return {
        hasText: text.length > 0,
        highlight(src) {
          layer.replaceChildren();
          if (!src) return;
          const n = norm(src);
          let at = flat.indexOf(n);
          let len = n.length;
          if (at < 0 && n.length > 24) { at = flat.indexOf(n.slice(0, 24)); len = n.length; }
          if (at < 0) return;
          let first = null;
          for (const sp of spans) {
            if (sp.end <= at || sp.start >= at + len) continue;
            const it = sp.x.it;
            const [a, b, , , e, f] = pdfjs.Util.transform(viewport.transform, it.transform);
            const h = Math.hypot(a, b) || Math.abs(it.height * viewport.scale);
            const w = it.width * viewport.scale;
            const box = document.createElement('div');
            box.className = 'hl-box';
            box.style.left = (e / dpr) + 'px';
            box.style.top = ((f - h) / dpr) + 'px';
            box.style.width = (w / dpr) + 'px';
            box.style.height = (h * 1.15 / dpr) + 'px';
            layer.append(box);
            first ||= box;
          }
          first?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        },
      };
    },
  };
}

/* ---------------- EPUB ---------------- */
async function openEpub(buf, name) {
  const zip = await JSZip.loadAsync(buf);
  const read = (p) => zip.file(decodeURIComponent(p))?.async('string') ?? zip.file(p)?.async('string');
  const parser = new DOMParser();
  const containerXml = await read('META-INF/container.xml');
  const opfPath = parser.parseFromString(containerXml, 'application/xml').querySelector('rootfile').getAttribute('full-path');
  const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
  const opf = parser.parseFromString(await read(opfPath), 'application/xml');
  const title = opf.querySelector('metadata > *|title, title')?.textContent?.trim() || name.replace(/\.epub$/i, '');
  const manifest = {};
  opf.querySelectorAll('manifest > item').forEach((el) => {
    manifest[el.getAttribute('id')] = { href: opfDir + el.getAttribute('href'), type: el.getAttribute('media-type'), props: el.getAttribute('properties') || '' };
  });
  const spine = [...opf.querySelectorAll('spine > itemref')].map((el) => manifest[el.getAttribute('idref')]).filter((m) => m && /html/.test(m.type));

  const resolve = (base, rel) => {
    const parts = (base.slice(0, base.lastIndexOf('/') + 1) + rel.split('#')[0]).split('/');
    const out = [];
    for (const p of parts) { if (p === '..') out.pop(); else if (p !== '.') out.push(p); }
    return out.join('/');
  };

  const BLOCK = 'p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,figcaption,dt,dd,td,th';
  const pages = [];
  const LIMIT = 1800;
  for (const item of spine) {
    const html = await read(item.href);
    if (!html) continue;
    const doc = parser.parseFromString(html, 'text/html');
    doc.querySelectorAll('script,style,link,iframe,object,embed,form').forEach((e) => e.remove());
    const blocks = [];
    const walker = (node) => {
      for (const el of [...node.children]) {
        if (el.matches('img,svg image') || (el.matches('svg') && el.querySelector('image'))) {
          const img = el.matches('img') ? el : el.querySelector('image');
          const src = img.getAttribute('src') || img.getAttribute('href') || img.getAttribute('xlink:href');
          if (src) blocks.push({ img: resolve(item.href, src), alt: img.getAttribute('alt') || '' });
        } else if (el.matches(BLOCK) && !el.querySelector(BLOCK)) {
          const text = el.textContent.replace(/\s+/g, ' ').trim();
          el.querySelectorAll('img').forEach((im) => { const s = im.getAttribute('src'); if (s) blocks.push({ img: resolve(item.href, s), alt: '' }); });
          if (text) blocks.push({ tag: el.tagName.toLowerCase(), text });
        } else {
          walker(el);
        }
      }
    };
    walker(doc.body || doc.documentElement);
    let cur = [];
    let size = 0;
    const flush = () => { if (cur.length) pages.push(cur); cur = []; size = 0; };
    for (const b of blocks) {
      const s = b.img ? 300 : b.text.length;
      if (size + s > LIMIT && size > 0) flush();
      cur.push(b);
      size += s;
    }
    flush();
  }

  const blobUrls = new Map();
  async function imgUrl(path) {
    if (blobUrls.has(path)) return blobUrls.get(path);
    const f = zip.file(path) || zip.file(decodeURIComponent(path));
    if (!f) return '';
    const url = URL.createObjectURL(await f.async('blob'));
    blobUrls.set(path, url);
    return url;
  }
  const pageText = (i) => (pages[i] || []).filter((b) => b.text).map((b) => b.text).join('\n');

  return {
    type: 'epub',
    title,
    numPages: Math.max(1, pages.length),
    async getText(i) { return pageText(i); },
    async getImage() { return null; },
    async cover() {
      const c = Object.values(manifest).find((m) => /cover-image/.test(m.props)) || Object.values(manifest).find((m) => /image/.test(m.type) && /cover/i.test(m.href));
      if (!c) return null;
      try {
        const blob = await zip.file(c.href)?.async('blob');
        if (!blob) return null;
        return await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
      } catch { return null; }
    },
    async renderOriginal(i, container) {
      const box = document.createElement('div');
      box.className = 'epub-page';
      box.dir = 'auto';
      for (const b of pages[i] || []) {
        if (b.img) {
          const im = document.createElement('img');
          im.alt = b.alt;
          im.src = await imgUrl(b.img);
          box.append(im);
        } else {
          const el = document.createElement(/^h[1-6]$/.test(b.tag) ? b.tag : 'p');
          el.textContent = b.text;
          el.dir = 'auto';
          box.append(el);
        }
      }
      container.replaceChildren(box);
      return {
        hasText: pageText(i).length > 0,
        highlight(src) {
          if (!window.CSS?.highlights) return;
          CSS.highlights.delete('orig');
          if (!src) return;
          const n = norm(src).slice(0, 60);
          for (const el of box.querySelectorAll('p,h1,h2,h3,h4,h5,h6')) {
            const tn = el.firstChild;
            if (!tn || tn.nodeType !== 3) continue;
            const hay = tn.data.toLowerCase();
            const at = hay.replace(/\s+/g, ' ').indexOf(n);
            if (at < 0) continue;
            const range = new Range();
            range.setStart(tn, Math.min(at, tn.length));
            range.setEnd(tn, Math.min(at + norm(src).length, tn.length));
            CSS.highlights.set('orig', new Highlight(range));
            el.scrollIntoView({ block: 'center', behavior: 'smooth' });
            return;
          }
        },
      };
    },
  };
}
