// ===================== planer: „Meine Gärten“ – the gardens of this browser (ABLAGE) =====================
// Every garden is one packet (grund_schema.js) in the browser's own database „gp-gaerten“; nothing leaves the device. A list to show (with a small plan of each), the last
// five states to go back to, a bin for thirty days. What can go wrong is said in German, and nothing is lost: what the browser would not take stays for this visit and is
// written with the next chance. No window needed: runs in node with a store in memory (ABLAGE.mach({ lager, jetzt })).
//   await ABLAGE.schreib(paket)       → { ok, id, grund: '' | 'paket' | 'voll' | 'fehler', text }   call it after every change; a new garden gets its name here (paket.id)
//         … (paket, { geaendert, merken })     a version from another device (planer/konto/abgleich.js): when it was changed there; merken: what it replaces is kept as a state in any case
//   await ABLAGE.lies(id)             → paket | null (a copy)
//   await ABLAGE.liste()              → [{ id, name, flaeche, umfang, angelegt, geaendert, bild (SVG text: RISS.bild), staende (how many), nurHier?, erfunden? }]   the newest first
//   await ABLAGE.habe(paket, nurSo)   → the id of this very garden, if it is here already, planned in since it came or not (nurSo: only as it came) | null
//   await ABLAGE.merke(paket, q)      a link tells of this garden as q, a little simpler than it is: habe(q) finds it, too
//   await ABLAGE.nenne(id, name)  .kopiere(id)  .weg(id)  .hole(id) (back from the bin)  .geloescht() → like liste(), with weg: since when
//   await ABLAGE.dazu(id, paket, t)   a version from another device goes among the earlier states of this garden (t: when it was changed there); the garden itself stays as it is
//   ABLAGE.gleich(p, q)               are these two the same garden, whatever else the program keeps for it (view, hints, sound)
//   await ABLAGE.vergiss([ids])       off this device for good, not into the bin (they lie in an account: planer/konto/konto.js)
//   await ABLAGE.staende(id)          → [{ t, name, flaeche, bild }]   the youngest first          .stand(id, t) → { ok, paket }: that one again; today's is kept instead
//   await ABLAGE.zustand()            → { art: 'browser' | 'fluechtig', offen, text }   text: a sentence for the person, '' when all is well
//   ABLAGE.nachholen()  .hoer(fn) → stop  .neueId()
//   ABLAGE.WICHTIG                    the names in paket.entwurf.lager (raum.js) that make up the garden; the others – sound, windows, hints – are kept, but change nothing about it
import { FERNELAGER } from '../ferne/ferne_lager.js';
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { RISS } from './ablage_riss.js';
export const ABLAGE = (() => {
  const NAME = 'gp-gaerten',
    LAGER = ['karten', 'pakete', 'staende'],
    STAENDE = 5,
    PAUSE = 10 * 60e3, // so long one plans on before the state before is kept
    FRIST = 30 * 864e5, // in the bin
    GEDULD = 10e3, // … and so long the database may take for an answer
    WICHTIG = ['gbau-v1', 'gplan-v1', 'site', 'gbumbau-heute-v1', 'pfade-v1', 'gg-zonen-v2', 'vs-v1', 'vs-wasser-eur', 'vs-strom-eur', 'gg-geld-v1', 'gg-vor-v1', 'pflege-v1', 'stil-v1', 'boden-v1', 'haus-aussehen-v1', 'ideen-bau-v1']; // prettier-ignore
  const kopie = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v))),
    neueId = () => 'g-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8).padEnd(6, '0');
  // a short sign for a text: the same text, the same sign (53 bits, after cyrb53 – public domain)
  function abdruck(s) {
    let a = 0xdeadbeef,
      b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }

  // … for all of a packet, and for what the garden is: whatever its name on the shelf, whatever else the program keeps for it
  const ganz = p => abdruck(JSON.stringify(p)),
    inhalt = ({ entwurf: e, ...p }) =>
      abdruck(JSON.stringify({ ...p, id: '', e: e && e.lager ? WICHTIG.map(n => e.lager[n] ?? null) : e }));

  // ---------------- where things lie: the browser's database, or only the memory ----------------
  // bereit()   may one write here (else it throws)          alle(store) → [value …]          lies(store, id) → value
  // tue(fn)    fn gets { lies, alle, setz(store, value), weg(store, id) }: all it does is kept, or nothing of it
  function imSpeicher() {
    const M = Object.fromEntries(LAGER.map(n => [n, new Map()]));
    let reihe = Promise.resolve();
    return {
      art: 'fluechtig',
      bereit: async () => {},
      alle: async n => [...M[n].values()].map(kopie),
      lies: async (n, id) => kopie(M[n].get(id)),
      tue: fn =>
        (reihe = reihe
          .catch(() => {})
          .then(async () => {
            const N = Object.fromEntries(LAGER.map(n => [n, new Map(M[n])])),
              raus = await fn({
                lies: async (n, id) => kopie(N[n].get(id)),
                alle: async n => [...N[n].values()].map(kopie),
                setz: (n, v) => void N[n].set(v.id, kopie(v)),
                weg: (n, id) => void N[n].delete(id),
              });
            for (const n of LAGER) M[n] = N[n];
            return raus;
          })),
    };
  }
  function imBrowser(idb) {
    let auf = null;
    const oeffne = () =>
      auf ||
      (auf = new Promise((ja, nein) => {
        const I = idb === undefined ? globalThis.indexedDB : idb; // (blocked cookies: asking for it throws)
        if (!I) throw new Error('keine Datenbank');
        const t = setTimeout(() => nein(new Error('antwortet nicht')), 6000),
          r = I.open(NAME, 1);
        r.onupgradeneeded = () => {
          for (const n of LAGER)
            if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' });
        };
        r.onsuccess = () => {
          clearTimeout(t);
          const db = r.result;
          db.onversionchange = () => (db.close(), (auf = null));
          db.onclose = () => (auf = null);
          ja(db);
        };
        r.onerror = e => {
          clearTimeout(t);
          if (e && e.preventDefault) e.preventDefault();
          nein(r.error || new Error('lässt sich nicht öffnen'));
        };
      })).catch(e => {
        auf = null;
        throw e;
      });
    // one transaction; the connection may have been closed meanwhile: once more with a new one
    async function gang(art, fn) {
      let db = await oeffne(),
        t;
      try {
        t = db.transaction(LAGER, art);
      } catch (e) {
        auf = null;
        db = await oeffne();
        t = db.transaction(LAGER, art);
      }
      const frage = r =>
        new Promise((ja, nein) => {
          r.onsuccess = () => ja(r.result);
          r.onerror = () => nein(r.error);
        });
      return new Promise((ja, nein) => {
        let raus, fehler;
        // (somebody else holds the database and does not let go: better an answer than none. The second look: a page that was busy for so long first hears what has come meanwhile)
        const uhr = setTimeout(() => setTimeout(() => nein(new Error('antwortet nicht')), 1500), GEDULD),
          fertig = (wie, was) => (clearTimeout(uhr), wie(was));
        t.oncomplete = () => fertig(ja, raus);
        t.onabort = () => fertig(nein, fehler || t.error || new Error('abgebrochen'));
        t.onerror = () => (fehler = fehler || t.error);
        fn({
          lies: (n, id) => frage(t.objectStore(n).get(id)),
          alle: n => frage(t.objectStore(n).getAll()),
          setz: (n, v) => void t.objectStore(n).put(v),
          weg: (n, id) => void t.objectStore(n).delete(id),
        }).then(
          v => (raus = v),
          e => {
            fehler = e;
            try {
              t.abort();
            } catch (x) {
              nein(e);
            }
          }
        );
      });
    }
    return {
      art: 'browser',
      bereit: async () => void (await oeffne()),
      alle: n => gang('readonly', t => t.alle(n)),
      lies: (n, id) => gang('readonly', t => t.lies(n, id)),
      tue: fn => gang('readwrite', fn),
    };
  }

  // which states stay: the youngest, and of the older ones those that lie furthest apart for their age – so five reach from ten minutes ago back over days
  function bleiben(L, n, jetzt) {
    const S = L.slice().sort((a, b) => a.t - b.t);
    while (S.length > n) {
      let wen = 0,
        eng = Infinity;
      for (let i = 0; i < S.length - 1; i++) {
        const luecke = (S[i + 1].t - (i ? S[i - 1].t : 2 * S[0].t - jetzt)) / Math.max(1, jetzt - S[i].t);
        if (luecke < eng) [wen, eng] = [i, luecke];
      }
      S.splice(wen, 1);
    }
    return S;
  }

  function mach({ lager, idb, jetzt = Date.now } = {}) {
    let L = lager || imBrowser(idb),
      auf = null;
    const nurHier = new Map(), // what the browser would not take: id → { karte, paket }
      bekannt = new Map(), // the sign of every garden as this window last saw it
      zugeteilt = new Map(), // names given to gardens that came without one of their own
      hoerer = new Set(),
      Z = { voll: false };
    const melde = () => {
      for (const f of [...hoerer]) f();
    };
    // the store opened once; when that is not possible: the memory. What has been in the bin for long enough goes
    const da = () =>
      auf ||
      (auf = L.bereit().then(
        () => leere(k => jetzt() - k.weg > FRIST).catch(() => {}),
        () => void (L = imSpeicher())
      ));
    // the bin: everything in it that fn says yes to is gone for good → how many
    const leere = fn =>
      L.tue(async t => {
        const K = (await t.alle('karten')).filter(k => k.weg && fn(k));
        for (const k of K) for (const n of LAGER) t.weg(n, k.id);
        return K.length;
      });
    // no room: the bin, then all states but the youngest of each garden → was there something to give
    async function raeume() {
      const n = await leere(() => true);
      if (n) return true;
      return L.tue(async t => {
        let frei = false;
        for (const s of await t.alle('staende')) {
          if (s.L.length < 2) continue;
          const k = await t.lies('karten', s.id);
          s.L = s.L.slice(-1);
          t.setz('staende', s);
          if (k) t.setz('karten', { ...k, staende: 1 });
          frei = true;
        }
        return frei;
      });
    }

    // ---------------- writing ----------------
    // the packet p goes onto the shelf; what it replaces is kept as a state when planning has gone on for a while, or when it came from another window
    async function einlegen(t, p, merken, geaendert) {
      const z = jetzt(),
        alt = await t.lies('karten', p.id),
        zeichen = inhalt(p),
        alles = ganz(p);
      if (alt && !alt.weg && alt.zeichen === zeichen) {
        if (alt.alles === alles) return alt;
        // (only what does not make the garden: kept without a word; what is planned may come into the picture a little after the plan, riss_merken.js)
        t.setz('karten', { ...alt, alles, bild: RISS.svg(p) });
        t.setz('pakete', { id: p.id, paket: p });
        return alt;
      }
      const k = {
        id: p.id,
        name: p.name,
        flaeche: Math.round(GRUND.inhalt(p.grenze)),
        umfang: Math.round(GRUND.umfang(p.grenze)),
        angelegt: alt ? alt.angelegt : z,
        geaendert: geaendert || z,
        gemerkt: alt ? alt.gemerkt : z,
        staende: alt ? alt.staende : 0,
        zeichen,
        alles,
        von: alt ? alt.von || {} : { [zeichen]: zeichen }, // signs by which it is known again → its own at that time
        bild: RISS.svg(p),
        ...(GRUND.erfunden(p) && { erfunden: true }),
      };
      if (alt && (merken || z - alt.gemerkt >= PAUSE || bekannt.get(p.id) !== alt.zeichen)) {
        const vorher = await t.lies('pakete', p.id),
          S = (await t.lies('staende', p.id)) || { id: p.id, L: [] };
        if (vorher) {
          const juengster = S.L.reduce((m, q) => Math.max(m, q.t), 0);
          S.L = bleiben([...S.L, { t: Math.max(alt.geaendert, juengster + 1), paket: vorher.paket }], STAENDE, z);
          t.setz('staende', S);
          k.staende = S.L.length;
          k.gemerkt = z;
        }
      }
      t.setz('karten', k);
      t.setz('pakete', { id: p.id, paket: p });
      return k;
    }
    const VOLL = () =>
        T(
          'Der Speicher dieses Browsers ist voll. Sichere deine Gärten als Datei und lösche, was du nicht mehr brauchst.'
        ),
      FEHLER = () => T('Dieser Garten ließ sich gerade nicht speichern. Sichere ihn als Datei.');
    async function buche(p, merken, geaendert) {
      await da();
      for (let mal = 0; ; mal++)
        try {
          const k = await L.tue(t => einlegen(t, p, merken, geaendert));
          bekannt.set(p.id, k.zeichen);
          nurHier.delete(p.id);
          Z.voll = false;
          return { ok: true, id: p.id, grund: '', text: '' };
        } catch (e) {
          const voll = /quota|full/i.test(`${e && e.name} ${e && e.message}`) || (e && e.name) === 'QuotaExceededError';
          // (first the bin, then the old states: each makes room once)
          if (voll && mal < 3 && (await raeume().catch(() => false))) continue;
          const z = jetzt();
          Z.voll = voll;
          nurHier.set(p.id, {
            paket: p,
            karte: {
              id: p.id,
              name: p.name,
              flaeche: Math.round(GRUND.inhalt(p.grenze)),
              umfang: Math.round(GRUND.umfang(p.grenze)),
              angelegt: z,
              geaendert: z,
              staende: 0,
              bild: RISS.svg(p),
              nurHier: true,
            },
          });
          return { ok: false, id: p.id, grund: voll ? 'voll' : 'fehler', text: voll ? VOLL() : FEHLER() };
        }
    }
    // one after the other; what waits is overtaken by a newer version of the same garden
    let reihe = Promise.resolve();
    const wartet = new Map();
    function einreihen(p, merken, geaendert) {
      const w = wartet.get(p.id);
      if (w) {
        w.p = p;
        w.merken = w.merken || merken;
        w.geaendert = geaendert;
        return w.fertig;
      }
      const neu = { p, merken, geaendert };
      wartet.set(p.id, neu);
      return (neu.fertig = reihe =
        reihe.then(async () => {
          wartet.delete(p.id);
          const r = await buche(neu.p, neu.merken, neu.geaendert);
          melde();
          return r;
        }));
    }
    // a name of its own: what begins with g- is one; „garten“ or that of an example is none
    function eigen(p) {
      if (/^g-/.test(p.id)) return p.id;
      const wo = `${p.id}|${p.ort.lat}|${p.ort.lon}`;
      if (!zugeteilt.has(wo)) zugeteilt.set(wo, neueId());
      return zugeteilt.get(wo);
    }
    function schreib(paket, { geaendert, merken } = {}) {
      const { paket: p, fehler } = GRUND.lies(paket);
      if (!p) return Promise.resolve({ ok: false, id: '', grund: 'paket', text: fehler.join(' ') });
      p.id = eigen(p);
      if (paket && typeof paket === 'object') paket.id = p.id;
      return einreihen(p, merken, geaendert);
    }
    async function nachholen() {
      let r = { ok: true, id: '', grund: '', text: '' };
      for (const { paket } of [...nurHier.values()]) {
        const q = await einreihen(paket);
        if (!q.ok) r = q;
      }
      return r;
    }

    // ---------------- reading ----------------
    const karten = async () => {
      await da();
      await reihe;
      return L.alle('karten');
    };
    const fein = ({ zeichen, alles, von, gemerkt, ...k }) => k;
    async function liste() {
      const K = (await karten()).filter(k => !k.weg && !nurHier.has(k.id)).map(fein);
      for (const h of nurHier.values()) K.push({ ...h.karte });
      return K.sort((a, b) => b.geaendert - a.geaendert);
    }
    const geloescht = async () =>
      (await karten())
        .filter(k => k.weg)
        .map(fein)
        .sort((a, b) => b.weg - a.weg);
    async function lies(id) {
      const K = await karten();
      if (nurHier.has(id)) return kopie(nurHier.get(id).paket);
      const k = K.find(q => q.id === id);
      if (!k || k.weg) return null;
      const q = await L.lies('pakete', id);
      if (!q) return null;
      bekannt.set(id, k.zeichen);
      return GRUND.lies(q.paket).paket;
    }
    // this very garden, already here under some name → its id | null
    async function habe(paket, nurSo) {
      const { paket: p } = GRUND.lies(paket),
        z = p && inhalt(p),
        K = z ? (await karten()).filter(q => !q.weg) : [],
        damals = q => (q.von || {})[z],
        k = K.find(q => q.zeichen === z || damals(q) === q.zeichen) || (!nurSo && K.find(damals));
      return k ? k.id : null;
    }
    async function staende(id) {
      await karten();
      const S = await L.lies('staende', id);
      return ((S && S.L) || [])
        .map(q => ({
          t: q.t,
          name: q.paket.name,
          flaeche: Math.round(GRUND.inhalt(q.paket.grenze)),
          bild: RISS.svg(q.paket),
        }))
        .sort((a, b) => b.t - a.t);
    }

    // ---------------- what one does with a garden ----------------
    // a change of the shelf itself, in its turn
    const wandle = fn =>
      (reihe = reihe.then(async () => {
        await da();
        try {
          const r = await L.tue(fn);
          if (r) melde();
          return { ok: !!r };
        } catch (e) {
          return { ok: false };
        }
      }));
    async function weg(id) {
      if (nurHier.delete(id)) {
        melde();
        return { ok: true };
      }
      return wandle(async t => {
        const k = await t.lies('karten', id);
        if (k) t.setz('karten', { ...k, weg: jetzt() });
        return !!k;
      });
    }
    // (nothing one sees of it: nobody is told)
    const merke = (paket, q) =>
      wandle(async t => {
        const p = GRUND.lies(paket).paket,
          r = GRUND.lies(q).paket,
          k = p && r && (await t.lies('karten', p.id));
        if (k) t.setz('karten', { ...k, von: Object.fromEntries([...Object.entries(k.von || {}).slice(-9), [inhalt(r), inhalt(p)]]) }); // prettier-ignore
      });
    const dazu = (id, paket, t0) =>
      wandle(async t => {
        const p = GRUND.lies(paket).paket,
          k = p && (await t.lies('karten', id));
        if (!k) return false;
        const S = (await t.lies('staende', id)) || { id, L: [] },
          juengster = S.L.reduce((m, q) => Math.max(m, q.t), 0);
        S.L = bleiben([...S.L, { t: Math.max(t0, juengster + 1), paket: { ...p, id } }], STAENDE, jetzt());
        t.setz('staende', S);
        t.setz('karten', { ...k, staende: S.L.length });
        return true;
      });
    const hole = id =>
      wandle(async t => {
        const k = await t.lies('karten', id);
        if (k) {
          delete k.weg;
          t.setz('karten', k);
        }
        return !!k;
      });
    // (and what was fetched and worked out for their plots: photos and heights, drawn plans, the far land. All but the last lie there without a name; a garden that stays gets them again.
    // Three seconds at most: Safari may hold a database shut)
    async function vergiss(ids) {
      const weg = ['gp-dienste', 'gp-plaene', 'gp-vorrat'].map(async n => globalThis.caches && caches.delete(n));
      await Promise.race([Promise.allSettled([...weg, FERNELAGER.weg(ids)]), new Promise(f => setTimeout(f, 3000))]);
      return wandle(async t => {
        for (const id of ids) for (const n of LAGER) t.weg(n, id);
        for (const id of ids) (nurHier.delete(id), bekannt.delete(id));
        return ids.length > 0;
      });
    }
    async function nenne(id, name) {
      const n = String(name || '').trim().slice(0, 80); // prettier-ignore
      const p = n && (await lies(id));
      if (!p) return { ok: false };
      return einreihen({ ...p, name: n });
    }
    async function kopiere(id) {
      const p = await lies(id);
      if (!p) return { ok: false };
      const da = new Set((await liste()).map(k => k.name)),
        stamm = p.name.replace(/ \(Kopie( \d+)?\)$/, '').slice(0, 68);
      let name = `${stamm} (Kopie)`;
      for (let i = 2; da.has(name); i++) name = `${stamm} (Kopie ${i})`;
      return einreihen({ ...p, id: neueId(), name });
    }
    async function stand(id, t0) {
      let paket = null;
      const r = await wandle(async t => {
        const S = await t.lies('staende', id),
          q = S && S.L.find(e => e.t === t0),
          alt = q && (await t.lies('karten', id)),
          vorher = alt && (await t.lies('pakete', id));
        if (!vorher) return false;
        // its place among the states is taken by what was there until now
        S.L = S.L.filter(e => e !== q);
        const spaet = S.L.reduce((m, e) => Math.max(m, e.t), 0);
        S.L.push({ t: Math.max(alt.geaendert, spaet + 1), paket: vorher.paket });
        t.setz('staende', S);
        bekannt.set(id, alt.zeichen);
        t.setz('karten', { ...alt, gemerkt: jetzt(), staende: S.L.length });
        // (its plan is newer than what the program's room holds now, or it would not be put back there: raum.js)
        const e = vorher.paket.entwurf;
        paket = { ...q.paket, id };
        if (paket.entwurf || e) paket.entwurf = { v: 1, lager: {}, ...paket.entwurf, stand: Math.max(jetzt(), ((e && e.stand) || 0) + 1) }; // prettier-ignore
        const k = await einlegen(t, paket, false);
        bekannt.set(id, k.zeichen);
        return true;
      });
      return { ok: r.ok, paket: r.ok ? GRUND.lies(paket).paket : null };
    }
    async function zustand() {
      await karten();
      const text = Z.voll
        ? VOLL()
        : nurHier.size
          ? FEHLER()
          : L.art === 'fluechtig'
            ? T('Dieser Browser hebt hier nichts auf, vielleicht ist es ein privates Fenster. Sichere deine Gärten als Datei, bevor du es schließt.') // prettier-ignore
            : '';
      return { art: L.art, offen: nurHier.size, text };
    }
    return {
      schreib,
      lies,
      liste,
      habe,
      merke,
      dazu,
      gleich: (p, q) => inhalt(GRUND.lies(p).paket) === inhalt(GRUND.lies(q).paket),
      nenne,
      kopiere,
      weg,
      hole,
      vergiss,
      geloescht,
      staende,
      stand,
      zustand,
      nachholen,
      hoer: f => (hoerer.add(f), () => void hoerer.delete(f)),
      neueId,
    };
  }
  return { mach, imSpeicher, NAME, WICHTIG, abdruck, ...mach() };
})();
