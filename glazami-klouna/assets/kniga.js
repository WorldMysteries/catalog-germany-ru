// Чтение собственного файла: FB2, FB2.ZIP, EPUB, TXT. Всё происходит в браузере.
(() => {
  'use strict';
  const { $, el, store, toast, reading, goTo, X } = window.CLOWN;
  const D = document;
  const start = $('#own-start'), box = $('#own-book'), errBox = $('#own-error'), input = $('#own-file'), drop = $('#drop');
  const LIMIT = 80 * 1024 * 1024;
  class Oops extends Error {}

  /* ---------- хранилище: одна книга в IndexedDB ---------- */
  const db = (mode, fn) => new Promise((ok, no) => {
    let rq;
    try { rq = indexedDB.open('clown', 1); } catch (e) { no(e); return; }
    rq.onupgradeneeded = () => rq.result.createObjectStore('book');
    rq.onerror = () => no(rq.error);
    rq.onsuccess = () => {
      const base = rq.result, t = base.transaction('book', mode), r = fn(t.objectStore('book'));
      t.oncomplete = () => { ok(r && r.result); base.close(); };
      t.onerror = t.onabort = () => { no(t.error); base.close(); };
    };
  });
  const loadBook = () => db('readonly', (s) => s.get('current'));
  const keepBook = (b) => db('readwrite', (s) => s.put(b, 'current'));
  const dropBook = () => db('readwrite', (s) => s.delete('current'));

  /* ---------- кодировки ---------- */
  function decode(buf, hint) {
    const u = new Uint8Array(buf);
    if (u[0] === 0xEF && u[1] === 0xBB && u[2] === 0xBF) return new TextDecoder('utf-8').decode(u);
    if (u[0] === 0xFF && u[1] === 0xFE) return new TextDecoder('utf-16le').decode(u);
    if (u[0] === 0xFE && u[1] === 0xFF) return new TextDecoder('utf-16be').decode(u);
    if (hint) { try { return new TextDecoder(hint).decode(u); } catch (e) { /* неизвестная кодировка, угадываем ниже */ } }
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch (e) { /* не UTF-8 */ }
    let best = '', top = -1;
    for (const enc of ['windows-1251', 'koi8-r', 'ibm866']) {
      const s = new TextDecoder(enc).decode(u), score = (s.slice(0, 40000).match(/[оеаинтсрвл ]/g) || []).length;
      if (score > top) { top = score; best = s; }
    }
    return best;
  }
  const xmlHint = (buf) => {
    const head = new TextDecoder('latin1').decode(new Uint8Array(buf, 0, Math.min(300, buf.byteLength)));
    const m = head.match(/encoding\s*=\s*["']([\w-]+)["']/i);
    return m && m[1];
  };

  /* ---------- ZIP ---------- */
  async function unzip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf);
    let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Oops('Архив повреждён, открыть его не получилось.');
    const count = v.getUint16(e + 10, true), files = new Map();
    let p = v.getUint32(e + 16, true);
    for (let i = 0; i < count && v.getUint32(p, true) === 0x02014b50; i++) {
      const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
      const name = new TextDecoder('utf-8').decode(u.subarray(p + 46, p + 46 + nl));
      files.set(name, { method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) });
      p += 46 + nl + xl + cl;
    }
    const read = async (name) => {
      const f = files.get(name);
      if (!f) return null;
      const from = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), data = u.slice(from, from + f.size);
      if (f.method === 0) return data.buffer;
      if (f.method !== 8) throw new Oops('В архиве незнакомый способ сжатия.');
      if (!('DecompressionStream' in window)) throw new Oops('Этот браузер не умеет распаковывать архивы. Попробуйте FB2 или TXT без сжатия либо обновите браузер.');
      return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    };
    return { names: [...files.keys()], read };
  }

  /* ---------- общая модель: главы из простых блоков ----------
     ['p'|'h'|'q'|'v', [[текст, стиль]…]], ['hr'], ['sp'], ['img', data-адрес, подпись] */
  const clean = (s) => s.replace(/[\u00AD\u200B\uFEFF]/g, '').replace(/[ \t\r\n]+/g, ' ');
  function tidy(runs) {
    const out = [];
    for (const [t, s] of runs) {
      const last = out[out.length - 1];
      if (last && last[1] === s) last[0] += t; else out.push([t, s]);
    }
    for (const r of out) r[0] = clean(r[0]);
    if (out.length) { out[0][0] = out[0][0].replace(/^ +/, ''); const z = out[out.length - 1]; z[0] = z[0].replace(/ +$/, ''); }
    return out.filter((r) => r[0]);
  }
  const textOf = (runs) => runs.map((r) => r[0]).join('').trim();
  const size = (blocks) => blocks.reduce((n, b) => n + (Array.isArray(b[1]) ? textOf(b[1]).length : 0), 0);
  const nice = (t) => (/^\d{1,3}\.?$/.test(t) ? 'Глава ' + parseInt(t, 10) : t);
  const HEAD = /^(глава|часть|книга|пролог|эпилог|послесловие|предисловие|chapter|kapitel|part|teil)(?=$|[\s.:№])/i;
  const NUM = /^(\d{1,3}|[IVXLC]{1,7})\.?$/;

  function finish(chapters, title, author) {
    const list = chapters.filter((c) => c.b.some((b) => b[0] !== 'sp' && b[0] !== 'hr'));
    if (!list.length) throw new Oops('В этом файле не нашлось текста.');
    // очень длинные куски без заголовков режем на части, чтобы страница не тормозила
    const out = [];
    for (const c of list) {
      if (size(c.b) < 90000) { out.push(c); continue; }
      let part = [], n = 1, len = 0;
      const push = () => { if (part.length) out.push({ t: `${c.t}, часть ${n++}`, b: part }); part = []; len = 0; };
      for (const b of c.b) { part.push(b); len += size([b]); if (len > 45000) push(); }
      push();
    }
    return { title: title || 'Книга без названия', author: author || '', chapters: out };
  }

  /* ---------- TXT ---------- */
  function fromTxt(text, name) {
    const lines = text.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/\s+$/, ''));
    const full = lines.filter((l) => l.trim());
    if (!full.length) throw new Oops('Файл пустой.');
    const long = full.filter((l) => l.length > 160).length / full.length > 0.08;
    const ind = full.filter((l) => /^(\s{2,}|\t|\u00A0)/.test(l)).length / full.length;
    const useIndent = !long && ind > 0.04 && ind < 0.75;
    const paras = [];
    let cur = '';
    const flush = () => { if (cur.trim()) paras.push(clean(cur).trim()); cur = ''; };
    for (const l of lines) {
      const t = l.trim();
      if (!t) { flush(); continue; }
      const head = t.length < 70 && (HEAD.test(t) || NUM.test(t));
      if (long || head || (useIndent && /^\s/.test(l)) || (!useIndent && /^[—–-]\s/.test(t))) flush();
      cur += (cur ? ' ' : '') + t;
      if (long || head) flush();
    }
    flush();
    const chapters = [];
    let c = { t: 'Начало', b: [] };
    chapters.push(c);
    for (const p of paras) {
      if (p.length < 70 && (HEAD.test(p) || NUM.test(p))) chapters.push(c = { t: nice(p), b: [] });
      else if (/^(\*\s*){3,}$/.test(p)) c.b.push(['hr']);
      else c.b.push(['p', [[p, '']]]);
    }
    return finish(chapters, name.replace(/\.(txt|zip)$/ig, '').replace(/_/g, ' '), '');
  }

  /* ---------- FB2 ---------- */
  function fromFb2(xml, name) {
    let doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) {
      const fixed = xml.replace(/&(?!(#\d+|#x[\da-f]+|amp|lt|gt|quot|apos);)/gi, '&amp;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
      doc = new DOMParser().parseFromString(fixed, 'application/xml');
      if (doc.getElementsByTagName('parsererror').length) throw new Oops('Файл FB2 повреждён: в нём нарушена разметка.');
    }
    const kids = (n, tag) => [...n.children].filter((x) => !tag || x.localName === tag);
    const one = (n, tag) => n && n.getElementsByTagName(tag)[0];
    const info = one(doc, 'title-info') || doc.documentElement;
    const title = one(info, 'book-title') ? clean(one(info, 'book-title').textContent).trim() : name.replace(/\.fb2(\.zip)?$/i, '');
    const au = one(info, 'author');
    const author = au ? ['first-name', 'last-name'].map((t) => (one(au, t) ? one(au, t).textContent.trim() : '')).filter(Boolean).join(' ') : '';
    const bin = {};
    for (const b of [...doc.getElementsByTagName('binary')]) {
      const type = b.getAttribute('content-type') || '';
      if (/^image\/(jpe?g|png|gif|webp)$/.test(type)) bin[b.getAttribute('id')] = `data:${type};base64,${b.textContent.replace(/\s+/g, '')}`;
    }
    const runs = (n, s = '') => tidy(raw(n, s));
    const raw = (n, s) => [...n.childNodes].flatMap((c) => {
      if (c.nodeType === 3 || c.nodeType === 4) return [[c.data, s]];
      if (c.nodeType !== 1) return [];
      const t = c.localName, add = t === 'emphasis' ? 'i' : t === 'strong' ? 'b' : '';
      return raw(c, add && !s.includes(add) ? s + add : s);
    });
    const blocks = (n, kind = 'p') => {
      const out = [];
      for (const c of kids(n)) {
        const t = c.localName;
        if (t === 'p') out.push([kind, runs(c)]);
        else if (t === 'subtitle') { const r = runs(c); out.push(/^[\s*•·]+$/.test(textOf(r)) ? ['hr'] : ['h', r]); }
        else if (t === 'empty-line') out.push(['sp']);
        else if (t === 'cite' || t === 'epigraph' || t === 'annotation') out.push(...blocks(c, 'q'));
        else if (t === 'text-author') out.push(['q', runs(c, 'i')]);
        else if (t === 'poem' || t === 'stanza') { out.push(...blocks(c, 'v')); out.push(['sp']); }
        else if (t === 'v') out.push(['v', runs(c)]);
        else if (t === 'image') { const id = [...c.attributes].filter((a) => a.localName === 'href').map((a) => a.value.replace(/^#/, ''))[0]; if (bin[id]) out.push(['img', bin[id], c.getAttribute('alt') || '']); }
        else if (t === 'table') for (const r of [...c.getElementsByTagName('tr')]) out.push(['p', [[kids(r).map((x) => clean(x.textContent).trim()).join(' · '), '']]]);
      }
      return out.filter((b) => !Array.isArray(b[1]) || b[1].length);
    };
    const heading = (sec) => { const t = kids(sec, 'title')[0]; return t ? kids(t, 'p').map((p) => textOf(runs(p))).filter(Boolean).join('. ') : ''; };
    const chapters = [];
    const walk = (sec, pre) => {
      const own = heading(sec), t = [pre, nice(own)].filter(Boolean).join('. '), b = blocks(sec), subs = kids(sec, 'section');
      if (b.length) {
        const last = chapters[chapters.length - 1];
        if (!t && last) last.b.push(['hr'], ...b);
        else chapters.push({ t: t || 'Начало', b });
      }
      subs.forEach((s, i) => walk(s, !b.length && i === 0 ? t : ''));
    };
    for (const body of [...doc.getElementsByTagName('body')]) {
      const notes = /notes|comments/.test(body.getAttribute('name') || '');
      if (notes) {
        const b = kids(body, 'section').flatMap((s) => [['h', [[heading(s) || '*', '']]], ...blocks(s)]);
        if (b.length) chapters.push({ t: 'Примечания', b });
      } else {
        const lead = blocks(body);
        if (lead.length) chapters.push({ t: 'Начало', b: lead });
        kids(body, 'section').forEach((s) => walk(s, ''));
      }
    }
    return finish(chapters, title, author);
  }

  /* ---------- EPUB ---------- */
  async function fromEpub(zip, name) {
    const text = async (p) => { const b = await zip.read(p); return b && decode(b, xmlHint(b)); };
    const xml = (s) => new DOMParser().parseFromString(s, 'application/xml');
    const box0 = await text('META-INF/container.xml');
    const root = box0 && xml(box0).getElementsByTagName('rootfile')[0];
    if (!root) throw new Oops('Это не похоже на книгу EPUB.');
    const opfPath = root.getAttribute('full-path'), opf = xml(await text(opfPath));
    const dir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
    const join = (base, href) => {
      const parts = (base + decodeURIComponent(href.split('#')[0])).split('/'), out = [];
      for (const p of parts) { if (p === '..') out.pop(); else if (p && p !== '.') out.push(p); }
      return out.join('/');
    };
    const meta = (t) => { const n = opf.getElementsByTagNameNS('*', t)[0]; return n ? clean(n.textContent).trim() : ''; };
    if ([...zip.names].includes('META-INF/encryption.xml') && /content/i.test(await text('META-INF/encryption.xml')) && zip.names.includes('META-INF/rights.xml')) throw new Oops('Книга защищена от копирования, открыть её здесь не получится.');
    const items = {};
    for (const i of [...opf.getElementsByTagNameNS('*', 'item')]) items[i.getAttribute('id')] = { path: join(dir, i.getAttribute('href') || ''), type: i.getAttribute('media-type') || '', prop: i.getAttribute('properties') || '' };
    const byPath = Object.fromEntries(Object.values(items).map((i) => [i.path, i]));

    // названия глав из оглавления книги
    const names = {};
    const ncx = Object.values(items).find((i) => /ncx/.test(i.type)), nav = Object.values(items).find((i) => /\bnav\b/.test(i.prop));
    const baseOf = (p) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '');
    if (ncx) for (const n of [...xml(await text(ncx.path) || '<x/>').getElementsByTagNameNS('*', 'navPoint')]) {
      const src = n.getElementsByTagNameNS('*', 'content')[0], lab = n.getElementsByTagNameNS('*', 'text')[0];
      if (src && lab) names[join(baseOf(ncx.path), src.getAttribute('src'))] ||= clean(lab.textContent).trim();
    }
    if (nav) for (const a of [...new DOMParser().parseFromString(await text(nav.path) || '', 'text/html').querySelectorAll('nav a[href]')]) names[join(baseOf(nav.path), a.getAttribute('href'))] ||= clean(a.textContent).trim();

    const BLOCK = /^(p|li|blockquote|div|section|article|pre|table|tbody|tr|ul|ol|dl|dt|dd|figure|figcaption|header|footer|aside|main|center)$/;
    const pics = {};
    async function picture(base, href) {
      const p = join(base, href);
      if (pics[p] !== undefined) return pics[p];
      const type = (byPath[p] && byPath[p].type) || '', b = /^image\/(jpe?g|png|gif|webp)$/.test(type) && await zip.read(p);
      if (!b || b.byteLength > 3e6) return (pics[p] = '');
      return (pics[p] = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(''); r.readAsDataURL(new Blob([b], { type })); }));
    }
    async function blocks(body, base) {
      const out = [];
      async function walk(node, kind) {
        let line = [];
        const flush = (k = kind) => { const r = tidy(line); if (r.length) out.push([k, r]); line = []; };
        async function inline(n, s) {
          for (const c of [...n.childNodes]) {
            if (c.nodeType === 3 || c.nodeType === 4) { line.push([c.data, s]); continue; }
            if (c.nodeType !== 1) continue;
            const t = c.localName.toLowerCase();
            if (/^(script|style|head|title|template)$/.test(t)) continue;
            if (/^h[1-6]$/.test(t)) { flush(); await inline(c, ''); flush('h'); }
            else if (t === 'hr') { flush(); out.push(['hr']); }
            else if (t === 'br') flush(kind === 'p' ? 'v' : kind);
            else if (t === 'img' || t === 'image') {
              const href = c.getAttribute('src') || c.getAttribute('href') || c.getAttribute('xlink:href'), src = href && !/^(https?:|data:)/.test(href) && await picture(base, href);
              if (src) { flush(); out.push(['img', src, c.getAttribute('alt') || '']); }
            } else if (BLOCK.test(t)) { flush(); await walk(c, t === 'blockquote' ? 'q' : kind); }
            else await inline(c, /^(i|em|cite)$/.test(t) && !s.includes('i') ? s + 'i' : /^(b|strong)$/.test(t) && !s.includes('b') ? s + 'b' : s);
          }
        }
        await inline(node, '');
        flush();
      }
      await walk(body, 'p');
      return out;
    }
    const chapters = [];
    for (const r of [...opf.getElementsByTagNameNS('*', 'itemref')]) {
      const it = items[r.getAttribute('idref')];
      if (!it || !/html|xml/.test(it.type) || (it === nav && r.getAttribute('linear') === 'no')) continue;
      const src = await text(it.path);
      if (!src) continue;
      let doc = new DOMParser().parseFromString(src, 'application/xhtml+xml');
      if (doc.getElementsByTagName('parsererror').length) doc = new DOMParser().parseFromString(src, 'text/html');
      const body = doc.getElementsByTagName('body')[0];
      if (!body) continue;
      const b = await blocks(body, baseOf(it.path));
      const heads = b.filter((x) => x[0] === 'h');
      if (heads.length > 1 && size(b) > 40000) { // вся книга одним файлом: делим по заголовкам
        let c = { t: names[it.path] || 'Начало', b: [] };
        chapters.push(c);
        for (const x of b) { if (x[0] === 'h') chapters.push(c = { t: nice(textOf(x[1])), b: [] }); else c.b.push(x); }
        continue;
      }
      if (size(b) < 3 && !b.some((x) => x[0] === 'img')) continue;
      const first = b.findIndex((x) => x[0] === 'h'), ht = first >= 0 && first < 3 ? textOf(b[first][1]) : '';
      const t = names[it.path] || ht;
      if (ht && (!names[it.path] || clean(ht).toLowerCase() === names[it.path].toLowerCase())) b.splice(first, 1);
      const last = chapters[chapters.length - 1];
      if (!t && last && size(b)) last.b.push(...b); else chapters.push({ t: nice(t) || 'Начало', b });
    }
    return finish(chapters, meta('title') || name.replace(/\.epub$/i, ''), meta('creator'));
  }

  /* ---------- определить, что за файл ---------- */
  async function parse(file) {
    if (file.size > LIMIT) throw new Oops('Файл больше 80 МБ. Для книги это многовато, попробуйте другой.');
    const buf = await file.arrayBuffer(), u = new Uint8Array(buf);
    if (!u.length) throw new Oops('Файл пустой.');
    if (u[0] === 0x25 && u[1] === 0x50 && u[2] === 0x44 && u[3] === 0x46) throw new Oops('PDF здесь не откроется: в нём хранится картинка страницы, а не текст книги. Подойдут FB2, EPUB или TXT.');
    if (u[0] === 0x50 && u[1] === 0x4B) {
      const zip = await unzip(buf);
      if (zip.names.includes('META-INF/container.xml')) return fromEpub(zip, file.name);
      const fb = zip.names.find((n) => /\.fb2$/i.test(n));
      if (fb) { const b = await zip.read(fb); return fromFb2(decode(b, xmlHint(b)), fb); }
      const tx = zip.names.find((n) => /\.txt$/i.test(n));
      if (tx) return fromTxt(decode(await zip.read(tx)), tx);
      throw new Oops('В этом архиве нет книги в формате FB2, EPUB или TXT.');
    }
    const text = decode(buf, xmlHint(buf));
    if (/<FictionBook/i.test(text.slice(0, 3000))) return fromFb2(text, file.name);
    if (text.slice(0, 4000).includes('\u0000')) throw new Oops('Не получается распознать этот файл. Подойдут FB2, EPUB или TXT.');
    return fromTxt(text, file.name);
  }

  /* ---------- показ ---------- */
  let book = null, at = 0, track = null, list = null;
  const pos = () => store.get('own', { c: 0, p: null, o: 0 });

  function draw(block, i) {
    const [k, v, alt] = block;
    if (k === 'hr') return el('hr');
    if (k === 'sp') return el('p', { class: 'verse', 'aria-hidden': 'true' }, '\u00A0');
    if (k === 'img') return el('img', { src: v, alt: alt || '', loading: 'lazy' });
    const inner = v.map(([t, s]) => { let n = D.createTextNode(t); if (s.includes('i')) n = el('em', null, n); if (s.includes('b')) n = el('strong', null, n); return n; });
    const id = 'p' + (i + 1);
    if (k === 'h') return el('h3', { id }, inner);
    if (k === 'q') return el('blockquote', null, el('p', { id }, inner));
    return el('p', { id, class: k === 'v' ? 'verse' : null }, inner);
  }

  function show(i, para, part) {
    if (track) track.stop();
    at = Math.max(0, Math.min(book.chapters.length - 1, i));
    const c = book.chapters[at], next = book.chapters[at + 1], prev = book.chapters[at - 1];
    const art = el('article', { class: 'prose' }, c.b.map(draw));
    const name = [book.author, book.title].filter(Boolean).join('. ');
    const h1 = el('h1', { tabindex: '-1', text: c.t });
    box.replaceChildren(
      el('header', { class: 'head' }, el('div', { class: 'head-main' }, el('div', { class: 'own-meta' }, el('span', { text: name }), el('span', { text: `${at + 1} из ${book.chapters.length}` })), h1)),
      art,
      el('nav', { class: 'pager', 'aria-label': 'Соседние главы' },
        next ? el('a', { class: 'pager-next', rel: 'next', href: '#c' + (at + 2) }, el('span', { class: 'field', 'aria-hidden': 'true', text: at + 2 }), el('span', { class: 'pager-t' }, el('small', { text: 'Дальше' }), next.t))
          : el('p', { class: 'pager-t', style: 'padding:1.375rem 0', text: 'Конец книги' }),
        prev ? el('a', { class: 'pager-prev', rel: 'prev', href: '#c' + at, text: 'Назад: ' + prev.t }) : ''),
      el('div', { class: 'own-meta', style: 'margin-top:2.5rem' }, el('span', { text: 'Книга хранится только в этом браузере.' }), el('button', { class: 'linkish', type: 'button', text: 'Убрать книгу', onclick: close })));
    start.hidden = true; box.hidden = false;
    D.title = `${c.t} · ${book.title}`;
    const spot = para && D.getElementById(para);
    if (spot) goTo(spot, part || 0, false); else { scrollTo(0, 0); h1.focus({ preventScroll: true }); }
    track = reading(art, { dwell: 3000, save: (s) => store.set('own', { c: at, p: s.p, o: s.o }) });
    window.CLOWN.tracker = track;
    store.set('own', { c: at, p: para || null, o: part || 0 });
  }

  function close() {
    const old = book, was = pos();
    if (track) track.stop();
    track = window.CLOWN.tracker = null; book = null;
    dropBook().catch(() => {});
    box.replaceChildren(); box.hidden = true; start.hidden = false;
    $('.bar-line i').style.setProperty('--done', 0);
    D.title = 'Своя книга · Глазами клоуна';
    try { history.replaceState(null, '', location.pathname); } catch (e) { location.hash = ''; }
    scrollTo(0, 0);
    toast('Книга убрана из браузера.', ['Вернуть', () => { book = old; keepBook(old).catch(() => {}); show(was.c, was.p, was.o); }], 9000);
  }

  // оглавление открытой книги вместо общего
  window.OWN = {
    toc() {
      if (!book) return false;
      if (list) list.remove();
      list = el('dialog', { class: 'drawer', 'aria-labelledby': 'own-h' },
        el('div', { class: 'drawer-top' }, el('h2', { id: 'own-h', text: 'Содержание' }), el('button', { class: 'x', type: 'button', 'aria-label': 'Закрыть', html: X, onclick: () => list.close() })),
        el('h3', { text: book.title }),
        el('ol', null, book.chapters.map((c, i) => el('li', null, el('a', { href: '#c' + (i + 1), 'aria-current': i === at ? 'page' : null }, el('span', { class: 'field', 'aria-hidden': 'true', text: i + 1 }), el('span', { text: c.t }))))),
        el('h3', { text: 'Путеводитель' }),
        el('ul', { class: 'drawer-pages' }, el('li', null, el('a', { href: 'index.html#glavy', text: 'Пересказ и комментарии по главам' })), el('li', null, el('a', { href: 'geroi.html', text: 'Герои' })), el('li', null, el('a', { href: 'slovar.html', text: 'Словарь' }))));
      list.addEventListener('click', (e) => {
        if ((e.target === list && e.clientX > list.getBoundingClientRect().right) || e.target.closest('a[href^="#"]')) list.close();
      });
      D.body.append(list);
      list.showModal();
      const cur = $('[aria-current]', list);
      if (cur) cur.scrollIntoView({ block: 'center' });
      return true;
    },
  };

  addEventListener('hashchange', () => {
    const m = location.hash.match(/^#c(\d+)$/);
    if (book && m && +m[1] - 1 !== at) show(+m[1] - 1);
  });

  /* ---------- выбор файла ---------- */
  let busy = false;
  async function take(file) {
    if (!file || busy) return;
    busy = true;
    errBox.textContent = '';
    const cap = $('b', drop), old = cap.textContent;
    cap.textContent = 'Открываю…';
    try {
      const b = await parse(file);
      book = b;
      store.set('own', { c: 0, p: null, o: 0 });
      try { await keepBook(b); } catch (e) { toast('Браузер не дал сохранить книгу. В следующий раз файл придётся выбрать снова.', null, 8000); }
      show(0);
    } catch (e) {
      errBox.textContent = e instanceof Oops ? e.message : 'Не получилось прочитать файл. Возможно, он повреждён. Подойдут FB2, EPUB или TXT.';
    } finally {
      busy = false; cap.textContent = old; input.value = '';
    }
  }
  input.addEventListener('change', () => take(input.files[0]));
  addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('is-over'); });
  addEventListener('dragleave', (e) => { if (!e.relatedTarget) drop.classList.remove('is-over'); });
  addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('is-over'); take(e.dataTransfer && e.dataTransfer.files[0]); });

  loadBook().then((b) => {
    if (!b || book) return;
    book = b;
    const p = pos(), m = location.hash.match(/^#c(\d+)$/);
    if (m && +m[1] - 1 !== p.c) show(+m[1] - 1); else show(p.c, p.p, p.o);
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(() => { const s = p.p && D.getElementById(p.p); if (s && at === p.c) goTo(s, p.o, false); });
  }).catch(() => {});
})();
