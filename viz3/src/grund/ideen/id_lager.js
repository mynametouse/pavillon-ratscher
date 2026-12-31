// ===================== planer: where ideas are kept (IDLAGER) =====================
// In this browser's own database: „pav-ideen“, in the general planner „gp-ideen“ for all its gardens together (not one per garden, as SAVE.name would have it): what one likes stays
// liked when the garden changes. Never part of a garden's packet, a link or a file. Of pictures out of Pinterest or Instagram only the address and what somebody decided about them is kept, the
// picture itself comes from there again each time; pictures of one's own (a screenshot, a file) lie here, made small.
//   await IDLAGER.alle()               → [idea …], the newest first           an idea: { id, art, url, bild (address of the picture) , name, b, farben, stil, wille, zeit … }
//   await IDLAGER.merke(idea, blob?)   write it (and its picture)              await IDLAGER.weg(id)
//   await IDLAGER.bild(id)             → its picture as a file, or null        await IDLAGER.formen() / .form(id, value)   shapes made from pictures (id_form.js)
//   await IDLAGER.eingang({ dateien, html, uri, text, neu })   what was brought on a page before the garden (id_eingang.js) waits here, for a day; neu: for the garden that is yet to be made
//   await IDLAGER.eingang()            → takes it out, or null                 await IDLAGER.wartet()   → does one wait for a new garden?
// A browser that keeps nothing (private window, blocked cookies): everything lasts as long as this visit.
import { SAVE } from '../../core/save.js';
export const IDLAGER = (() => {
  const LAGER = ['ideen', 'bilder', 'formen'],
    MEM = Object.fromEntries(LAGER.map(n => [n, new Map()])),
    HOECHSTENS = 200,
    NAME = SAVE.raum ? 'gp-ideen' : SAVE.name('pav-ideen');
  let auf = null;
  const S = { art: '' };
  function oeffne() {
    return (auf =
      auf ||
      new Promise(gut => {
        let r;
        try {
          r = window.indexedDB && window.indexedDB.open(NAME, 1);
        } catch {
          r = null;
        }
        if (!r) return void ((S.art = 'fluechtig'), gut(null));
        r.onupgradeneeded = () => {
          for (const n of LAGER) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n);
        };
        r.onsuccess = () => {
          S.art = 'browser';
          // (another window wants a newer one: let go)
          r.result.onversionchange = () => {
            r.result.close();
            auf = null;
          };
          gut(r.result);
        };
        r.onerror = r.onblocked = () => {
          S.art = 'fluechtig';
          gut(null);
        };
      }));
  }
  // one step in one store; without a database in the memory of this visit
  async function tue(n, art, fn) {
    const db = await oeffne();
    if (!db) return fn(null, MEM[n]);
    return new Promise((gut, schlecht) => {
      let q;
      try {
        const t = db.transaction(n, art);
        q = fn(t.objectStore(n), null);
        t.oncomplete = () => gut(q && q.result);
        t.onabort = t.onerror = () => schlecht(t.error || new Error('voll'));
      } catch (e) {
        schlecht(e);
      }
    });
  }
  const lies = (n, id) => tue(n, 'readonly', (s, m) => (s ? s.get(id) : m.get(id))).catch(() => MEM[n].get(id));
  const alles = n => tue(n, 'readonly', (s, m) => (s ? s.getAll() : [...m.values()])).catch(() => [...MEM[n].values()]);
  const setz = (n, id, v) =>
    tue(n, 'readwrite', (s, m) => (s ? s.put(v, id) : void m.set(id, v))).then(
      () => true,
      // (full: it lasts for this visit)
      () => (MEM[n].set(id, v), false)
    );
  const nimm = (n, id) => (
    MEM[n].delete(id),
    tue(n, 'readwrite', (s, m) => (s ? s.delete(id) : void m.delete(id))).catch(() => {})
  );
  async function alle() {
    const L = [...new Map([...(await alles('ideen')), ...MEM.ideen.values()].map(e => [e.id, e])).values()];
    return L.filter(e => e && e.id).sort((p, q) => (q.zeit || 0) - (p.zeit || 0));
  }
  async function merke(e, blob) {
    const ok = await setz('ideen', e.id, JSON.parse(JSON.stringify(e)));
    if (blob) await setz('bilder', e.id, blob);
    // (the oldest make room)
    const L = await alle();
    for (const w of L.slice(HOECHSTENS)) await weg(w.id);
    return ok;
  }
  const TAG = 86400000;
  async function eingang(d) {
    if (d) return setz('bilder', 'eingang', { zeit: Date.now(), dateien: [...(d.dateien || [])].slice(0, 12), html: d.html || '', uri: d.uri || '', text: d.text || '', neu: !!d.neu }); // prettier-ignore
    const e = await lies('bilder', 'eingang');
    if (e) await nimm('bilder', 'eingang');
    return e && Date.now() - e.zeit < TAG ? e : null;
  }
  async function wartet() {
    const e = await lies('bilder', 'eingang');
    return !!e && !!e.neu && Date.now() - e.zeit < TAG;
  }
  async function weg(id) {
    await nimm('ideen', id);
    await nimm('bilder', id);
  }
  return {
    S,
    alle,
    merke,
    weg,
    eingang,
    wartet,
    bild: async id => (await lies('bilder', id)) || null,
    formen: () => alles('formen'),
    form: (id, v) => (v === undefined ? lies('formen', id) : v === null ? nimm('formen', id) : setz('formen', id, v)),
  };
})();
