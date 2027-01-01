// ===================== garten-richtig (V20v): drafts as files (GGDATEI) =====================
// Falko, 10.12.2026: „… und dann eben muss ich auch speichern können. Das wäre auch wichtig.“ The drafts live in this browser; a file
// keeps one or all of them beside it – to put them away, to take them to another device, to send them. The file is JSON:
//   { art: 'pavillon-ratscher-entwurf', v: 1, ts, entwuerfe: [{ k, name, items: [{ typ, x, y, az, o }], pflanzen: [{ id, x, y, jahr }],
//     best: { [key]: { dx, dy, da, weg }, baeume: [idx …] } }], rahmen?, lage? }
//   (lage: rahmen: 2 – its coordinates are those of the garden at its real place, none: the drawing's; gbau/gb_rahmen.js converts on loading)
// – the planned things, the planned plants and what the draft changes of the garden of today (gbau/gb_bestand.js). Loading puts every
// draft of the file into a free one of the eight (the frame's GG.entwurf.neu: what is broken is left out by GBAU.draftNew, what only a
// newer version knows waits in the draft – fremd, gbau/gb_fremd.js), nothing that is there is replaced.
// Beside the drafts (V75): bau: { [number]: { plan, name, view } } – what was built after a picture (grund/ideen/bau_mit.js). In the draft it is only a name that says how large it is and
// of which colour; without its plan it stood on another device as a plain box.
//   GGDATEI.paket(keys?, mit)   the file's object for the drafts named (default: the one shown), mit: false: without those plans     GGDATEI.text(keys?)   as text
//   GGDATEI.MIT.von        who knows those plans: { gib(text) → those of the things this text names | null, nimm(bau) }
//   GGDATEI.sichere(alle)  download the draft shown, or all that are used → the file's name
//   GGDATEI.lies(text)     → { ok, n, voll, namen, grund }     GGDATEI.waehleDatei()   the browser's file dialog, then lies
import { toast } from '../audio/audio.js';
import { SAVE } from '../core/save.js'; // v25-haerte
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL } from '../gplan/gplan_model.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GBRAHMEN } from '../gbau/gb_rahmen.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGSTAENDEREIN } from './gg_staende_rein.js'; // v25-haerte
export const GGDATEI = (() => {
  const ART = 'pavillon-ratscher-entwurf';
  let GGr = null;
  // v25-haerte: when a draft was last put away as a file – the plan is in this browser only, and the drafts' menu says so
  const KT = SAVE.key('pav-gbau-datei-v1', {
      owner: 'Garten gestalten: wann zuletzt als Datei gesichert',
      kind: 'num',
      def: 0,
    }),
    gesichert = () => {
      const t = SAVE.get(KT);
      return t > 0
        ? `Zuletzt gesichert: ${GGSTAENDEREIN.wann(t, Date.now())}.`
        : 'Noch nie gesichert: Der Plan liegt nur in diesem Browser.';
    };
  const kopie = v => JSON.parse(JSON.stringify(v));
  // one draft as the file has it: the one shown from the live state, the others as they wait
  function einer(k) {
    const E = GBAU.state.entw,
      cur = k === E.cur,
      d = cur
        ? {
            items: GBAU.state.items,
            best: GBAU.state.best,
            fremd: GBAU.state.fremd,
            pfl: GPLAN.plannedGet ? GPLAN.plannedGet() : [],
          }
        : E.rest[k];
    if (!d) return null;
    return {
      k,
      name: GBAU.draftName(k) || '',
      items: (d.items || []).map(it => ({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, o: kopie(it.o || {}) })),
      pflanzen: (d.pfl || []).map(GPMODEL.kurz),
      best: kopie(d.best || {}),
      ...(d.fremd ? { fremd: kopie(d.fremd) } : {}), // v25-haerte: what only a newer version knows (gbau/gb_fremd.js)
    };
  }
  const MIT = { von: null };
  function paket(keys, mit = true) {
    const entwuerfe = (keys || [GBAU.state.entw.cur]).map(einer).filter(Boolean),
      bau = mit && MIT.von ? MIT.von.gib(JSON.stringify(entwuerfe)) : null;
    return { art: ART, v: 1, ...GBLAGE.marke(), ts: Date.now(), entwuerfe, ...(bau ? { bau } : {}) };
  }
  const text = keys => JSON.stringify(paket(keys), null, 1) + '\n';
  // a name for the file: letters, digits, - and _ only
  const sauber = t =>
    String(t || '')
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/ß/g, 'ss')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
  function sichere(alle) {
    const keys = alle ? GBAU.ALLE.filter(k => GBAU.draftUsed(k)) : [GBAU.state.entw.cur],
      tag = new Date().toISOString().slice(0, 10),
      nm = alle ? 'alle' : sauber(GBAU.draftName(keys[0])) || 'Entwurf-' + keys[0],
      datei = 'Garten-' + nm + '-' + tag + '.json',
      a = document.createElement('a'),
      url = URL.createObjectURL(new Blob([text(keys)], { type: 'application/json' }));
    a.href = url;
    a.download = datei;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    SAVE.set(KT, Date.now()); // v25-haerte
    toast(
      (keys.length === 1 ? 'Entwurf ' + keys[0] : keys.length + ' Entwürfe') +
        ' als Datei gesichert: ' +
        datei +
        ' (im Download-Ordner).',
      4200
    );
    return datei;
  }
  // the drafts of a file's text, cleaned up: [{ name, items, pflanzen, best }]
  function lese(t) {
    let j = null;
    try {
      j = JSON.parse(t);
    } catch (e) {}
    if (!j || j.art !== ART || j.v !== 1 || !Array.isArray(j.entwuerfe)) return null;
    // (first the plans: the things are built as soon as their draft is there)
    if (j.bau && MIT.von) MIT.von.nimm(j.bau);
    j = GBRAHMEN.datei(j, LAGE);
    const db = GPLAN.data && GPLAN.data.db ? GPLAN.data.db.byId : null,
      fin = Number.isFinite,
      // (v25-haerte: a type unknown here is handed on – it waits in the new draft)
      dinge = L =>
        (Array.isArray(L) ? L : [])
          .filter(q => q && typeof q.typ === 'string' && /^[a-z0-9-]{1,60}$/.test(q.typ))
          .filter(q => fin(q.x) && fin(q.y) && Math.abs(q.x) < 400 && Math.abs(q.y) < 400)
          .map(q => ({
            id: q.id, // (natur-versorgung: a line names the things at its ends)
            typ: q.typ,
            x: q.x,
            y: q.y,
            az: fin(q.az) ? q.az : GBLAGE.lies(270),
            o: q.o && typeof q.o === 'object' && !Array.isArray(q.o) ? kopie(q.o) : {},
          })),
      werte = b => (b && typeof b === 'object' && !Array.isArray(b) ? kopie(b) : {});
    return j.entwuerfe
      .filter(e => e && typeof e === 'object')
      .slice(0, 8)
      .map(e => ({
        name: typeof e.name === 'string' ? e.name.trim().slice(0, 40) : '',
        items: dinge(e.items),
        ...(e.fremd ? { fremd: { items: dinge(e.fremd.items), best: werte(e.fremd.best) } } : {}),
        pflanzen: (Array.isArray(e.pflanzen) ? e.pflanzen : [])
          .filter(q => q && typeof q.id === 'string' && fin(q.x) && fin(q.y) && (!db || db.has(q.id)))
          .map(GPMODEL.kurz),
        best: werte(e.best),
      }));
  }
  function lies(t) {
    const L = lese(t);
    if (!L) return { ok: false, n: 0, grund: 'keine Entwurfs-Datei' };
    if (!L.length) return { ok: false, n: 0, grund: 'die Datei enthält keinen Entwurf' };
    if (!GGr) return { ok: false, n: 0, grund: 'der Gartenmodus läuft nicht' };
    const namen = [];
    let voll = false,
      fremd = 0;
    for (const e of L) {
      if (!GBAU.ALLE.some(k => !GBAU.draftUsed(k))) {
        voll = true;
        break;
      }
      const k = GGr.entwurf.neu(e.name, { items: e.items, pflanzen: e.pflanzen, best: e.best, fremd: e.fremd });
      if (!k) {
        voll = true;
        break;
      }
      namen.push(k);
      fremd += [...e.items, ...((e.fremd && e.fremd.items) || [])].filter(q => !GBKAT.typ(q.typ)).length;
    }
    return {
      ok: namen.length > 0,
      n: namen.length,
      von: L.length,
      voll,
      namen,
      fremd,
      grund: voll ? 'alle acht Entwürfe belegt' : '',
    };
  }
  function sage(r) {
    if (r.ok)
      toast(
        (r.n === 1 ? 'Entwurf ' + r.namen[0] + ' aus der Datei geladen.' : r.n + ' Entwürfe aus der Datei geladen.') +
          (r.voll ? ' Für die übrigen ist kein Entwurf mehr frei – erst einen leeren.' : '') +
          (r.fremd
            ? ` ${r.fremd === 1 ? 'Ein Ding daraus gibt' : r.fremd + ' Dinge daraus gibt'} es nur in der neueren Fassung – im Entwurf aufgehoben.`
            : ''),
        4600
      );
    else
      toast(
        r.voll
          ? 'Alle acht Entwürfe sind belegt – erst einen leeren, dann laden.'
          : 'Das ist keine Entwurfs-Datei (' + r.grund + ').',
        4600
      );
    return r;
  }
  // the browser's file dialog; resolves with what lies says (null: nothing chosen)
  function waehleDatei() {
    return new Promise(res => {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = '.json,application/json';
      inp.hidden = true;
      inp.dataset.ggDatei = '1';
      inp.addEventListener('change', () => {
        const f = inp.files && inp.files[0];
        inp.remove();
        if (!f) return res(null);
        if (f.size > 4e6) return res(sage({ ok: false, n: 0, grund: 'die Datei ist zu groß' }));
        const rd = new FileReader();
        rd.onload = () => res(sage(lies(String(rd.result || ''))));
        rd.onerror = () => res(sage({ ok: false, n: 0, grund: 'die Datei lässt sich nicht lesen' }));
        rd.readAsText(f);
      });
      document.body.appendChild(inp);
      inp.click();
    });
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GGr = GG;
  });
  return { ART, MIT, paket, text, sichere, gesichert, lies, lese, sage, waehleDatei };
})();
window.GGDATEI = GGDATEI;
