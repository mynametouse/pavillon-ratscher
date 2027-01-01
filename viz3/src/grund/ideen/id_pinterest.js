// ===================== planer: the pictures of a public board (IDPIN) =====================
// Pinterest itself hands out what lies on a public board – up to fifty pins, without an account, for the widgets of other pages. The answer comes as a program, so it is asked for in a
// frame without rights (viz3/planer/pinnwand.html) and only read here, field by field. Nothing of it is kept: an idea remembers the pin's address and what somebody decided about it.
//   await IDPIN.brett({ nutzer, brett, teil })   → { name, von, url, pins: [{ pin, url, adr, klein, text, farbe }] } or { grund: 'geheim' | 'netz' | 'leer' }
//   await IDPIN.pins([ids])                      → the same for single pins
//   await IDPIN.person(name)                     → what somebody put up last, and the boards it lies on: { von, url, pins, bretter: [{ art: 'brett', nutzer, brett, name, url, zahl, klein }] }
import { IDORT } from './id_ort.js';
export const IDPIN = (() => {
  let rahmen = null,
    da = null,
    nr = 0;
  const offen = new Map();
  function oeffne() {
    if (da) return da;
    rahmen = document.createElement('iframe');
    rahmen.setAttribute('sandbox', 'allow-scripts');
    rahmen.setAttribute('aria-hidden', 'true');
    rahmen.tabIndex = -1;
    rahmen.referrerPolicy = 'no-referrer';
    rahmen.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden';
    da = new Promise(gut => {
      window.addEventListener('message', e => {
        if (!rahmen || e.source !== rahmen.contentWindow) return;
        const m = e.data || {};
        if (m.da) return void gut(true);
        const o = offen.get(m.nr);
        if (!o) return;
        offen.delete(m.nr);
        o(m);
      });
      setTimeout(() => gut(false), 8000);
    });
    rahmen.src = IDORT.zu('pinnwand.html');
    document.body.append(rahmen);
    return da;
  }
  async function frage(q) {
    if (!(await oeffne())) return { grund: 'netz' };
    const m = await new Promise(gut => {
      const n = ++nr;
      offen.set(n, gut);
      rahmen.contentWindow.postMessage({ ...q, nr: n }, '*');
      setTimeout(() => offen.delete(n) && gut({ grund: 'zeit' }), 15000);
    });
    if (!m.d) return { grund: 'netz' };
    try {
      return JSON.parse(m.d);
    } catch {
      return { grund: 'netz' };
    }
  }
  // (its words come as they stand in a page: „Tips &amp; Trends“. Here they are only ever written as text)
  const KLAR = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' },
    klar = s =>
      s.replace(/&(?:#(\d{1,6})|#x([\da-f]{1,5})|(amp|lt|gt|quot|apos|nbsp));/gi, (_, d, x, w) =>
        w ? KLAR[w.toLowerCase()] : String.fromCodePoint(d ? +d : parseInt(x, 16))
      ),
    wort = (s, n = 600) => (typeof s === 'string' ? klar(s).replace(/\s+/g, ' ').trim().slice(0, n) : '');
  function pin(p) {
    const id = String((p && p.id) || ''),
      I = Object.values((p && p.images) || {})
        .map(b => wort(b && b.url, 400).replace(/^http:/, 'https:'))
        .filter(u => /^https:\/\/i\.pinimg\.com\/[\w./-]+$/.test(u));
    if (!/^\d{6,25}$/.test(id) || !I.length || p.is_video) return null;
    const auf = n => I[0].replace(/^(https:\/\/i\.pinimg\.com\/)(\d+x\d*(?:_RS)?|originals)\//, `$1${n}/`);
    return {
      pin: id,
      url: `https://www.pinterest.com/pin/${id}/`,
      adr: auf('736x'),
      klein: auf('236x'),
      text: wort(p.description),
      farbe: /^#[0-9a-f]{6}$/i.test(p.dominant_color || '') ? p.dominant_color : '',
    };
  }
  function lies(r, url) {
    if (r.grund) return r;
    if (r.status === 'failure' || !r.data) return { grund: 'geheim' };
    const D = Array.isArray(r.data) ? { pins: r.data } : r.data,
      pins = (Array.isArray(D.pins) ? D.pins : []).map(pin).filter(Boolean);
    if (!pins.length) return { grund: 'leer' };
    return { name: wort((D.board || {}).name, 120), von: wort((D.user || {}).full_name, 80), url, pins };
  }
  // (Pinterest tells the last fifty pins of a person, each with its board: these are the boards somebody is at just now)
  function person(r, name) {
    if (r.status === 'failure') return { grund: 'geheim' };
    const R = lies(r, `https://www.pinterest.com/${name}/`),
      B = new Map();
    if (R.grund) return R;
    for (const p of r.data.pins || []) {
      const b = p.board || {},
        q = pin(p),
        m = /^\/([^/]+)\/([^/]+)\/$/.exec(wort(b.url, 300));
      if (!m || !q || B.has(m[2])) continue;
      B.set(m[2], { art: 'brett', nutzer: decodeURIComponent(m[1]), brett: decodeURIComponent(m[2]), name: wort(b.name, 80) || m[2], url: 'https://www.pinterest.com' + b.url, zahl: Math.max(1, b.pin_count | 0), klein: q.klein }); // prettier-ignore
    }
    return { ...R, bretter: [...B.values()] };
  }
  return {
    person: async name => person(await frage({ art: 'person', nutzer: name }), name),
    brett: async l => lies(await frage({ art: 'brett', nutzer: l.nutzer, brett: l.brett, teil: l.teil || '' }), l.url),
    pins: async ids => lies(await frage({ art: 'pins', pins: ids }), ''),
  };
})();
