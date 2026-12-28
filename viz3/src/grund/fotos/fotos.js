// ===================== planer: „Eigene Fotos“ – one's own photo beside the plan (FOTOS) =====================
// Everything about photos is there already: the diary (gg/gg_tagebuch*.js) keeps them in this browser, finds the camera, lays photo and garden side by side. Here it becomes one
// movement: a photo dropped on the garden → „Wo wurde das Foto gemacht?“, answered as far as the phone wrote it down (foto_exif.js, foto_lage.js) → three rings dragged into
// place (foto_buehne.js) → photo and plan with a slider between them, before and after as one picture (foto_bild.js). The diary has the photo on the page of its day.
//   FOTOS.nimm(files) → [ids of the photos]     FOTOS.richte(id): where was it taken      FOTOS.vergleiche(id): beside the plan      FOTOS.zeige(on): the window
// The degrees in a photo are read once, to put the camera there; they are kept nowhere.
import { $, stage } from '../../core/head.js';
import { KERN } from '../../core/kern.js';
import { toast } from '../../audio/audio.js';
import { GGORD } from '../../gg/gg_ordnung.js';
import { GGTBKAM } from '../../gg/gg_tagebuch_kamera.js';
import { GGTBREIN } from '../../gg/gg_tagebuch_rein.js';
import { GGTBBLICK } from '../../gg/gg_tagebuch_blick.js';
import { GGTAGEBUCH } from '../../gg/gg_tagebuch.js';
import { T } from '../grund_text.js';
import { FOTOEXIF } from './foto_exif.js';
import { FOTOLAGE } from './foto_lage.js';
import { FOTOBUEHNE } from './foto_buehne.js';
import { FOTOBILD } from './foto_bild.js';
export const FOTOS = (() => {
  const TB = GGTAGEBUCH,
    R = GGTBREIN,
    U = { an: false, el: null, laedt: 0, weg: '', bilder: new Map() },
    WEISS = new Map(); // what the phones said about the photos of this visit: id → { genau, blick, fern }
  let nun = null; // the photo on the stage, when it did not come out of the book
  const alle = () => TB.alle().flatMap(e => e.fotos.map((f, i) => ({ e, f, i }))),
    finde = id => alle().find(q => q.f.id === id),
    platz = id => TB.standpunkte().find(s => s.R.some(r => r.f.id === id)),
    istBild = f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|hei[cf])$/i.test(f.name);
  // (the book is closed: what it shows when the stage goes stays away)
  const ohneBuch = () => {
    if (TB.an) return;
    if (TB.U.el) TB.U.el.hidden = true;
    delete document.body.dataset.ggtb;
  };

  // ---------------- a photo comes in ----------------
  async function nimm(dateien, { sp = null } = {}) {
    const F = [...dateien].filter(istBild).slice(0, 30),
      neu = [];
    if (!F.length) return neu;
    U.laedt += F.length;
    male();
    toast(F.length > 1 ? T('{n} Fotos kommen …', { n: F.length }) : T('Das Foto kommt …'), 2500);
    await TB.bereit();
    for (const d of F) {
      try {
        const kopf = new Uint8Array(await d.slice(0, 393216).arrayBuffer()),
          tag = R.bilddaten(kopf).tag || R.tagVon(new Date(d.lastModified || Date.now())),
          // (photos of one day lie on one page)
          seite = TB.alle().find(e => e.tag === tag && e.fotos.length && e.fotos.length < R.MAXFOTOS),
          war = new Set(alle().map(q => q.f.id));
        await TB.fotos([d], { sp, ...(seite && { id: seite.id }) });
        if (!TB.an) await TB.fertig();
        const q = alle().find(q => !war.has(q.f.id));
        if (!q) continue; // (the book has said why)
        const N = sp ? null : FOTOEXIF.lies(kopf);
        if (N) await stelle(q, N);
        neu.push(q.f.id);
      } finally {
        U.laedt--;
      }
    }
    male();
    if (neu.length && !sp) richte(neu[0]);
    return neu;
  }
  // the camera the phone's notes stand for, in metres of the garden
  async function stelle({ e, f }, N) {
    const s = FOTOLAGE.start(N, {
      paket: window.GRUNDSTUECK,
      hoehe: FOTOBUEHNE.boden,
      fov: f.b35 ? GGTBKAM.fov35(f.b35, f.w / f.h) : 53,
    });
    WEISS.set(f.id, { genau: s.genau, blick: s.blick, fern: s.kam ? 0 : s.fern });
    if (!s.kam) return;
    const kam = TB.zurZeichnung(s.kam);
    await TB.aendere(e.id, { fotos: e.fotos.map(q => (q.id === f.id ? { ...q, kam } : q)) }, true);
  }
  function waehle(o = {}) {
    const i = document.createElement('input');
    Object.assign(i, { type: 'file', accept: 'image/*,.heic,.heif', multiple: !o.sp, hidden: true });
    i.dataset.fo = 'datei';
    i.addEventListener('change', () => {
      const F = [...(i.files || [])];
      i.remove();
      nimm(F, o);
    });
    document.body.append(i);
    i.click();
  }

  // ---------------- its place, then beside the plan ----------------
  function richte(id) {
    const q = finde(id);
    if (!q) return false;
    zeige(false);
    nun = TB.an ? null : { id };
    document.body.dataset.ggtb = '1'; // (the keys are the stage's)
    TB.richte(q.e.id, q.i);
    return true;
  }
  FOTOBUEHNE.weiss = o => {
    const offen = TB.an && TB.alle().find(e => e.id === TB.U.id),
      id = nun ? nun.id : offen && offen.fotos[TB.U.foto] ? offen.fotos[TB.U.foto].id : '',
      q = finde(id),
      w = q && !q.f.paare ? WEISS.get(id) : null;
    if (!nun) return w;
    return {
      ...w,
      knopf: T('Fertig, vergleichen'),
      fertig: async r => {
        const geschrieben = new Promise(ja => {
          const aus = KERN.on('ggtagebuch:geaendert', () => {
            aus();
            setTimeout(ja, 0); // (the book has its say first)
          });
        });
        o.fertig(r);
        await geschrieben;
        ohneBuch();
        await benenne(id);
        vergleiche(id);
      },
      ab: st => {
        o.ab(st);
        ohneBuch();
        zeige(true);
      },
    };
  };
  // its page in the book is called after the view, until one gives it a name
  async function benenne(id) {
    const q = finde(id),
      s = platz(id);
    if (q && s && !q.e.titel) await TB.aendere(q.e.id, { titel: s.name }, true);
  }
  function vergleiche(id) {
    const s = platz(id);
    if (!s) return richte(id);
    zeige(false);
    return TB.vergleiche(s.id, s.R.findIndex(r => r.f.id === id)); // prettier-ignore
  }
  // opened from the garden, not from the book: its buttons lead back here
  FOTOBUEHNE.kopf = o => {
    const S = GGTBBLICK.S;
    FOTOBILD.knopf(S.q.kopf);
    if (TB.an) return;
    const zu = S.q.kopf.querySelector('[data-tbk="zu"]');
    if (zu) zu.lastChild.textContent = T('Garten');
    const id = () => o.fotos[S.i].id;
    const { zu: schluss } = o;
    o.zu = () => {
      if (schluss) schluss();
      zeige(true); // (there it lies from now on)
    };
    o.ausrichten = i => richte(o.fotos[i].id);
    o.neu = () => {
      const s = platz(id());
      delete document.body.dataset.ggtb;
      waehle({ sp: s && s.id });
    };
  };

  // ---------------- dropped on the garden: before the book takes it (its listener asks defaultPrevented) ----------------
  // (grund/ideen/ideen.js asks at every drag whether it is an idea out of another page or a photo of one's own garden: then it is that window's, which hands the photo over here)
  const kommt = e =>
    !TB.an &&
    !GGTBBLICK.an &&
    !!window.PAV_LOADED &&
    !(window.IDEEN && window.IDEEN.nimmt(e)) &&
    [...((e.dataTransfer && e.dataTransfer.types) || [])].includes('Files');
  let ziel = null;
  const zeigeZiel = v => {
    if (!ziel) {
      if (!v) return;
      ziel = document.createElement('div');
      ziel.className = 'gp-fo-ziel';
      ziel.append(Object.assign(document.createElement('b'), { textContent: T('Foto hier loslassen') }));
      ($('p-3d') || stage).append(ziel);
    }
    ziel.hidden = !v;
  };
  window.addEventListener('dragover', e => {
    if (!kommt(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    zeigeZiel(true);
  });
  window.addEventListener('dragleave', e => !e.relatedTarget && zeigeZiel(false));
  window.addEventListener(
    'drop',
    e => {
      zeigeZiel(false);
      if (!kommt(e)) return;
      e.preventDefault();
      nimm(e.dataTransfer.files);
    },
    true
  );

  // ---------------- the window: „Vergleichen“, its tab „Eigenes Foto“ ----------------
  const el = (art, attr = {}, ...kinder) => {
    const e = document.createElement(art);
    for (const [k, v] of Object.entries(attr)) if (v !== false && v != null) e.setAttribute(k, v);
    e.append(...kinder.filter(Boolean));
    return e;
  };
  function mache() {
    const e = el('section', { id: 'gpfotos', class: 'gg-fenster', 'data-platz': 'rechts', hidden: '', 'aria-label': GGORD.werkzeug('foto').voll }); // prettier-ignore
    (($('npcpanel') && $('npcpanel').parentNode) || stage).append(e);
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      e.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    e.addEventListener('click', klick);
    return (U.el = e);
  }
  // (the small pictures: made once for this visit)
  async function klein(id, m) {
    if (!U.bilder.has(id)) {
      const b = await TB.speicher.bild(id, true);
      if (b && !U.bilder.has(id)) U.bilder.set(id, URL.createObjectURL(b));
    }
    if (U.bilder.has(id)) m.src = U.bilder.get(id);
  }
  function male() {
    if (!U.an) return;
    const L = alle().reverse(),
      name = new Map(TB.standpunkte().flatMap(s => s.R.map(r => [r.f.id, s.name]))),
      h = document.createElement('template');
    h.innerHTML = GGORD.kopf('foto', 'data-fo="zu"');
    U.el.replaceChildren(
      h.content,
      el(
        'div',
        { class: 'gg-inhalt' },
        el(
          'button',
          { type: 'button', class: 'gp-fo-ab' + (L.length ? '' : ' gross'), 'data-fo': 'dazu' },
          el('b', {}, U.laedt ? T('Einen Augenblick …') : T('Foto in den Garten ziehen')),
          el('span', {}, T('oder anklicken und auswählen'))
        ),
        !L.length && el('p', {}, T('Dein Foto von heute liegt dann genau über dem 3D-Garten. Mit einem Schieber siehst du vorher und nachher, von derselben Stelle.')), // prettier-ignore
        L.length &&
          el(
            'ul',
            { class: 'gp-fo-g' },
            ...L.map(({ e, f }) => {
              const m = el('img', { alt: '' }),
                da = name.has(f.id),
                frage = U.weg === f.id;
              klein(f.id, m);
              return el(
                'li',
                {},
                el('button', { type: 'button', 'data-fo': 'auf', 'data-id': f.id, title: da ? T('Neben den Plan legen') : T('Zeigen, wo es gemacht wurde') }, m), // prettier-ignore
                el('b', {}, da ? name.get(f.id) : T('Noch ohne Stelle')),
                el('small', {}, R.datum(e.tag)),
                el('button', { type: 'button', class: 'gp-fo-weg' + (frage ? ' ja' : ''), 'data-fo': 'weg', 'data-id': f.id, title: T('Foto löschen'), 'aria-label': T('Foto löschen') }, frage ? T('Löschen?') : '×') // prettier-ignore
              );
            })
          ),
        el('p', { class: 'gp-fo-leise' }, T('Deine Fotos bleiben in diesem Browser. Nichts wird hochgeladen.'))
      )
    );
  }
  function klick(ev) {
    const b = ev.target.closest('[data-fo]');
    if (!b) return;
    const { fo, id } = b.dataset;
    if (fo === 'zu') zeige(false);
    else if (fo === 'dazu') waehle();
    else if (fo === 'auf') vergleiche(id);
    else if (fo === 'weg') {
      // (gone is gone: asked for twice)
      if (U.weg === id) loesche(id);
      U.weg = U.weg === id ? '' : id;
      male();
    }
  }
  async function loesche(id) {
    const q = finde(id);
    if (!q) return;
    const e = { ...q.e, fotos: q.e.fotos.filter(f => f.id !== id), geaendert: Date.now() };
    // a page that held nothing but this photo goes with it
    if (!e.fotos.length && !e.text && !e.stunden && !e.kosten && !e.wetter && !e.bau) e.weg = Date.now();
    await TB.speicher.schreibe({ eintraege: [e], ohne: [id] });
    KERN.emit('ggtagebuch:geaendert', {});
    male();
  }
  function zeige(v) {
    v = !!v;
    if (v === U.an) return U.an;
    U.an = v;
    if (!U.el) mache();
    U.el.hidden = !v;
    U.weg = '';
    if (v) {
      male();
      TB.bereit().then(male);
    }
    const G = window.GG;
    if (G && G.neu) G.neu();
    return U.an;
  }
  KERN.on('ggtagebuch:geaendert', male);
  const V = GGORD.WERKZEUG.vergleichen;
  V.teile.push('foto');
  V.satz = T('Der Entwurf, der Garten von heute, dein eigenes Foto');
  GGORD.REITER.foto = {
    g: 'vergleichen',
    name: T('Foto'),
    satz: T('Dein Foto über dem 3D-Garten, von derselben Stelle'),
    such: 'foto bild kamera handy aufnahme vorher nachher eigene fotos',
  };
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.werkzeug) GG.werkzeug({ id: 'foto', name: T('Eigenes Foto'), order: 40, an: () => U.an, schalte: v => zeige(v) }); // prettier-ignore
    if (GG.melde)
      GG.melde({ id: 'gpfotos', name: GGORD.werkzeug('foto').voll, platz: 'rechts', el: () => U.el, offen: () => U.an, zu: () => zeige(false) }); // prettier-ignore
  });
  return {
    nimm,
    richte,
    vergleiche,
    waehle,
    loesche,
    zeige,
    alle,
    // the diary or its stage is open: a picture let fall now is theirs
    get belegt() {
      return !!TB.an || !!GGTBBLICK.an;
    },
    get an() {
      return U.an;
    },
  };
})();
window.FOTOS = FOTOS;
