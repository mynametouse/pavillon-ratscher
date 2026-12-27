// ===================== planer: a garden for somebody else – as a file, as a link (TEILEN) =====================
// Without an account and without a server: the file is the packet itself (grund_schema.js) as text, the link carries it behind the # of the address, a part no browser sends.
// What comes in may come from anybody. It is data and never trusted: bounded, cleaned of markup, hidden signs and addresses that do something, then checked by GRUND.lies.
//   TEILEN.alsDatei(paket | [paket …]) → { name: 'Garten-am-Hang.garten.json', text }        TEILEN.lade(datei) → the browser saves it (needs the page)
//   await TEILEN.ausDatei(file | text) → { paket: the first | null, pakete, fehler: [German], hinweise: [German] }     each with a new name for the shelf (paket.id)
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { ABLAGE } from './ablage.js';
export const TEILEN = (() => {
  const ALLE = 'gaerten', // the art of a file with several gardens
    MAX = 40e6, // letters of a file one reads at all
    TIEF = 24;
  // ---------------- what comes from a stranger ----------------
  const STEUER = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b\u200c\u200e\u200f\u2028-\u202e\u2066-\u2069]+/g;
  const wort = t => {
    const s = t.replace(/</g, '‹').replace(/>/g, '›');
    return s.search(STEUER) < 0 ? s : s.replace(STEUER, ' ').replace(/ {2,}/g, ' ').trim();
  };
  // a value without anything that could do harm: texts are texts, an address is one of the web or none, no key that reaches behind an object
  function sauber(v, tief = 0) {
    if (typeof v === 'string') return wort(v);
    if (!v || typeof v !== 'object') return v;
    if (tief > TIEF) throw new Error('zu tief');
    if (Array.isArray(v)) return v.map(e => (typeof e === 'number' ? e : sauber(e, tief + 1)));
    const o = {};
    for (const k of Object.keys(v)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      const e = sauber(v[k], tief + 1);
      o[wort(k)] = /^(link|url|href)$/i.test(k) && typeof e === 'string' && !/^https?:\/\//i.test(e) ? '' : e;
    }
    return o;
  }
  const nichts = (...fehler) => ({ paket: null, pakete: [], fehler, hinweise: [] });
  // an object that came in → its gardens, checked
  function pruefe(j) {
    if (j && j.art === 'pavillon-ratscher-entwurf')
      return nichts(T('Das ist ein Entwurf für den Garten bei Ratscher. Er lässt sich nur dort öffnen.'));
    const viele = !!j && j.art === ALLE && Array.isArray(j.gaerten),
      pakete = [],
      fehler = [],
      hinweise = [];
    for (const e of viele ? j.gaerten : [j]) {
      const r = GRUND.lies(e);
      if (r.paket) {
        r.paket.id = ABLAGE.neueId();
        pakete.push(r.paket);
        hinweise.push(...r.hinweise);
      } else if (viele)
        hinweise.push(T('„{name}“ fehlt: {grund}', { name: String((e && e.name) || T('Ein Garten')).slice(0, 80), grund: r.fehler.join(' ') })); // prettier-ignore
      else fehler.push(...r.fehler);
    }
    if (!pakete.length && !fehler.length) fehler.push(T('Das ist keine Garten-Datei.'));
    return { paket: pakete[0] || null, pakete, fehler, hinweise };
  }
  function lies(text) {
    let j = null;
    try {
      j = sauber(JSON.parse(text));
    } catch (e) {}
    return pruefe(j);
  }

  // ---------------- the file ----------------
  // one line for every thing: a person can read it, and see what is different in two of them
  function zeilen(v, vor) {
    if (Array.isArray(v) && v.length && v.every(e => e && typeof e === 'object' && !Array.isArray(e)))
      return `[\n${v.map(e => vor + ' ' + JSON.stringify(e)).join(',\n')}\n${vor}]`;
    if (
      v &&
      typeof v === 'object' &&
      !Array.isArray(v) &&
      Object.values(v).some(e => Array.isArray(e) && e[0] && typeof e[0] === 'object')
    )
      // prettier-ignore
      return objekt(v, vor);
    return JSON.stringify(v);
  }
  const objekt = (o, vor = '') =>
    `{\n${Object.keys(o)
      .filter(k => o[k] !== undefined)
      .map(k => `${vor} ${JSON.stringify(k)}: ${zeilen(o[k], vor + ' ')}`)
      .join(',\n')}\n${vor}}`;
  const UML = { ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss' };
  const dateiname = t =>
    String(t || '')
      .replace(/[äöüÄÖÜß]/g, c => UML[c])
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
  function alsDatei(p) {
    if (!Array.isArray(p)) return { name: (dateiname(p.name) || 'Garten') + '.garten.json', text: objekt(p) + '\n' };
    const d = new Date(),
      zwei = n => String(n).padStart(2, '0'),
      tag = `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
    return {
      name: `Meine-Gaerten-${tag}.garten.json`,
      text: `{\n "v": 1,\n "art": "${ALLE}",\n "gaerten": [\n${p.map(q => objekt(q, ' ')).join(',\n')}\n ]\n}\n`,
    };
  }
  function lade({ name, text }) {
    const a = document.createElement('a'),
      url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return name;
  }
  async function ausDatei(f) {
    if (typeof f === 'string') return lies(f);
    if (!f || f.size > MAX) return nichts(T('Diese Datei ist zu groß für eine Garten-Datei.'));
    let t;
    try {
      t = await f.text();
    } catch (e) {
      return nichts(T('Diese Datei ließ sich nicht lesen.'));
    }
    return lies(t);
  }
  return { alsDatei, ausDatei, lade, sauber, pruefe };
})();
