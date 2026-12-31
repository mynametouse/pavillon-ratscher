// ===================== planer: a garden for somebody else – as a file, as a link (TEILEN) =====================
// Without an account and without a server: the file is the packet itself (grund_schema.js) as text, the link carries it behind the # of the address, a part no browser sends.
// What comes in may come from anybody. It is data and never trusted: bounded, cleaned of markup, hidden signs and addresses that do something, then checked by GRUND.lies.
//   TEILEN.alsDatei(paket | [paket …]) → { name: 'Garten-am-Hang.garten.json', text }        TEILEN.lade(datei) → the browser saves it (needs the page)
//   TEILEN.alsLink(paket, { basis }) → { link, laenge, passt (else: the file), weggelassen: [German] }        basis: the address of the page that opens it (none: this one)
//   TEILEN.ausLink(location.hash | text) → null: no garden in it | { paket | null, fehler, hinweise }          teilen_schlank.js what is told, teilen_packen.js how
//   await TEILEN.ausDatei(file | text) → { paket: the first | null, pakete, fehler: [German], hinweise: [German] }     each with a new name for the shelf (paket.id)
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { ABLAGE } from './ablage.js';
import { RAUM } from './raum.js';
import { PACKEN } from './teilen_packen.js';
import { SCHLANK } from './teilen_schlank.js';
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
  // … where it may end up within quotation marks: none of those, nothing that reads as a sign written out, no address that does something
  const FEST = { '"': '”', "'": '’', '`': '‘' },
    festes = t => {
      const s = wort(t)
        .replace(/["'`]/g, c => FEST[c])
        .replace(/&(?=#|\w+;)/g, '＆');
      return /^\W*(javascript|vbscript|data\s*:\s*text)\s*[:/]/i.test(s) ? '' : s;
    };
  // a value without anything that could do harm: texts are texts, an address is one of the web or none, no key that reaches behind an object
  function sauber(v, w = wort, tief = 0) {
    if (typeof v === 'string') return w(v);
    if (!v || typeof v !== 'object') return v;
    if (tief > TIEF) throw new Error('zu tief');
    if (Array.isArray(v)) return v.map(e => (typeof e === 'number' ? e : sauber(e, w, tief + 1)));
    const o = {};
    for (const k of Object.keys(v)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      const e = sauber(v[k], w, tief + 1);
      o[w(k)] = /^(link|url|href)$/i.test(k) && typeof e === 'string' && !/^https?:\/\//i.test(e) ? '' : e;
    }
    return o;
  }
  // the plan (raum.js): texts the program reads from its own store and trusts, most of them JSON inside. Each is taken apart, cleaned and put together again; one's own stays word
  // for word as it was. Only plain names, and none that is a key to something
  function plan(e) {
    if (!e || typeof e !== 'object' || !e.lager || typeof e.lager !== 'object') return undefined;
    const lager = {};
    for (const [n, t] of Object.entries(e.lager)) {
      if (typeof t !== 'string' || !RAUM.erlaubt(n)) continue;
      let v;
      try {
        v = JSON.parse(t);
      } catch (x) {
        lager[n] = festes(t);
        continue;
      }
      const rein = JSON.stringify(sauber(v, festes));
      lager[n] = rein === JSON.stringify(v) ? t : rein;
    }
    return { v: 1, stand: Number.isFinite(e.stand) ? e.stand : 1, lager };
  }
  function garten(roh) {
    if (!roh || typeof roh !== 'object') return null;
    const { entwurf, ...p } = roh,
      e = plan(entwurf);
    return e ? { ...sauber(p), entwurf: e } : sauber(p);
  }
  const nichts = (...fehler) => ({ paket: null, pakete: [], fehler, hinweise: [] });
  // an object that came in → its gardens, checked
  function pruefe(j) {
    if (j && j.art === 'pavillon-ratscher-entwurf')
      // (what the drafts' window of the 3D page saves, gg/gg_datei.js)
      return nichts(T('In dieser Datei stecken einzelne Entwürfe, kein ganzer Garten. Öffne den Garten, zu dem sie gehören, und lade sie dort bei den Entwürfen mit „Aus Datei laden“.')); // prettier-ignore
    const viele = !!j && j.art === ALLE && Array.isArray(j.gaerten),
      pakete = [],
      fehler = [],
      hinweise = [];
    for (const roh of viele ? j.gaerten : [j]) {
      let e = null;
      try {
        e = garten(roh);
      } catch (x) {} // (nested beyond all reason)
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
      j = JSON.parse(text);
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
  // (keys to other services never leave, should one ever have got into a packet)
  function heraus(p) {
    if (!p.entwurf || !p.entwurf.lager) return p;
    return { ...p, entwurf: { ...p.entwurf, lager: Object.fromEntries(Object.entries(p.entwurf.lager).filter(([n]) => RAUM.erlaubt(n))) } }; // prettier-ignore
  }
  function alsDatei(q) {
    const p = Array.isArray(q) ? q.map(heraus) : heraus(q);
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
  // ---------------- the link: …/planer/#garten=1.<letters>, 1 the way of packing ----------------
  // How long a message may be (as wordcountertool.net lists it, 27.12.2026, not checked with the makers): Discord and Facebook 2000 letters, Telegram 4096, WhatsApp 65536. So: the
  // finest telling that is under 1900, else under 4000; only what is still longer than MAXLINK (many programs cut long addresses off somewhere) loses something one can see
  const KURZ = 1900,
    MAXLINK = 8000;
  function alsLink(
    p,
    { basis = location.href.replace(/[?#].*$/, '').replace(/(index|garten|neu|alles)(\.html)?$/, '') } = {}
  ) {
    const da = [],
      stufe = i => {
        if (da[i]) return da[i];
        const { kurz, weg } = SCHLANK.mach(p, i),
          link = `${basis}#garten=1.${PACKEN.buchstaben(PACKEN.klein(kurz))}`;
        return (da[i] = { link, laenge: link.length, passt: link.length <= MAXLINK, weggelassen: weg });
      };
    for (const bis of [KURZ, 4000])
      for (let i = 0; i < SCHLANK.UNSICHTBAR; i++) if (stufe(i).laenge <= bis) return stufe(i);
    let i = SCHLANK.UNSICHTBAR - 1;
    while (!stufe(i).passt && i < SCHLANK.STUFEN.length - 1) i++;
    return stufe(i);
  }
  const LINK = /#garten(?:=|%3D)(\d+)\.([\w-]*)/i;
  function ausLink(text) {
    const t = String(text || ''),
      nein = s => ({ paket: null, fehler: [s], hinweise: [] });
    if (!LINK.test(t)) return null;
    // as it stands there; or broken into lines by a mail program
    for (const s of [t, t.replace(/\s+/g, '')]) {
      const [, v, b] = LINK.exec(s);
      if (v !== '1')
        return nein(T('Dieser Link stammt aus einer neueren Fassung des Planers. Bitte die Seite neu laden.'));
      try {
        const { paket, fehler, hinweise } = pruefe(SCHLANK.zurueck(PACKEN.gross(PACKEN.bytes(b))));
        return { paket, fehler, hinweise };
      } catch (e) {}
    }
    return nein(
      T('Der Link ist nicht vollständig angekommen. Lass ihn dir noch einmal schicken, oder den Garten als Datei.')
    );
  }
  return { KURZ, alsDatei, ausDatei, lade, alsLink, ausLink, sauber, pruefe };
})();
