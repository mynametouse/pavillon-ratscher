// ===================== natur-hirnholz 7: the shelf „Stamm“, „Was wird aus diesem Stamm?“ and what a thing takes (GGHIRN) =====================
// Three small things for the hand: a shelf of the library with everything made from one's own trunk; above its cards the question „Was wird aus diesem
// Stamm?“ – wood, thickness, length and what it is sawn to, the cutting plan over the picture of that slice, what comes out, and which of the things on the
// shelf it is enough for (a click takes that thing into the hand); and a section in the properties of such a thing: which log it takes, how long the wood
// dries, how long it lasts, and – when the wood chain of the game has logs lying in the yard (werk/holz.js HOLZ) – whether one of them will do.
//   GGHIRN.S        the trunk asked about { art, d, l, ziel }
//   GGHIRN.setze(o) … set and shown · GGHIRN.reicht(o) → ids of the things it is enough for
import { V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBHIRNBILD } from '../gbau/gb_hirn_bild.js';
import { GBHIRN3D } from '../gbau/gb_hirn3d.js';
import { GBSTAMM } from '../gbau/gb_stamm.js';
import { HIRNHOLZ } from '../gbau/gb_mehr_hirnholz.js';
export const GGHIRN = (() => {
  const S = { art: 'laerche', d: 40, l: 4, ziel: 'bretter' },
    A = GBHIRNBILD.ARTEN,
    D = [16, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100],
    L = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8],
    de = (v, n = 1) => (+v).toLocaleString('de-DE', { maximumFractionDigits: n }),
    BILD = new Map();
  let GG = null;
  const bild = art => {
    if (!BILD.has(art)) {
      try {
        BILD.set(art, GBHIRN3D.bild('stirn', art, false, 224).toDataURL('image/jpeg', 0.86));
      } catch (e) {
        BILD.set(art, '');
      }
    }
    return BILD.get(art);
  };
  // which things a log is enough for: its thickest piece must come out of it
  function reicht(o = S) {
    return HIRNHOLZ.TYPEN.filter(id => {
      const T = GBKAT.typ(id),
        w = (T.wahl || []).find(e => e.k === 'holzart');
      if (w && !w.opt.some(e => e.id === o.art)) return false;
      const B = GBBAU.build(id, { holzart: o.art }),
        q = B.extra.stamm[0];
      return q.d <= o.d + 2 && q.l <= o.l + 0.05;
    });
  }
  const REICHT = new Map();
  const reichtFest = () => {
    const k = JSON.stringify([S.art, S.d, S.l]);
    if (!REICHT.has(k)) REICHT.set(k, reicht());
    return REICHT.get(k);
  };
  function kopf() {
    const { esc } = GG,
      P = GBSTAMM.schnitt(S),
      Z = GBSTAMM.ZIELE.find(z => z.id === S.ziel),
      stufe = (k, name, wert, i, n) =>
        `<div class="gg-stamm-st"><span>${name}</span><button type="button" class="gg-sq sm" data-stamm="${k}-" aria-label="${name} kleiner"${i <= 0 ? ' disabled' : ''}>−</button><b>${wert}</b><button type="button" class="gg-sq sm" data-stamm="${k}+" aria-label="${name} größer"${i >= n - 1 ? ' disabled' : ''}>+</button></div>`,
      R = reichtFest();
    return (
      `<details class="gg-stamm gg-falt" data-falt="bib:stamm-frage"${GG.falt.offen('bib:stamm-frage', false) ? ' open' : ''}><summary><span class="gg-falt-n">Was wird aus diesem Stamm?</span></summary>` +
      `<div class="gg-row" role="group" aria-label="Holz">${GBHIRNBILD.IDS.map(id => `<button type="button" class="gg-chip sm${id === S.art ? ' on' : ''}" data-stamm="art:${id}" aria-pressed="${id === S.art}">${esc(A[id].name)}</button>`).join('')}</div>` +
      `<div class="gg-stamm-m">${stufe('d', 'Dicke', de(S.d) + ' cm', D.indexOf(S.d), D.length)}${stufe('l', 'Länge', de(S.l) + ' m', L.indexOf(S.l), L.length)}</div>` +
      `<div class="gg-row" role="group" aria-label="Zuschnitt">${GBSTAMM.ZIELE.map(z => `<button type="button" class="gg-chip sm${z.id === S.ziel ? ' on' : ''}" data-stamm="ziel:${z.id}" aria-pressed="${z.id === S.ziel}" title="${esc(z.text)}">${esc(z.name)}</button>`).join('')}</div>` +
      GBSTAMM.svg(P, bild(S.art)) +
      `<ul class="gg-stamm-e">${P.zeilen.map(z => `<li>${esc(z)}</li>`).join('')}</ul>` +
      `<p class="gg-stamm-f"><b>${de(P.fm, 2)} Festmeter</b>, frisch etwa ${de(P.kg, 0)} kg · ${P.ausbeute} % werden ${esc(Z.name)}${P.monate ? ` · ${P.monate} Monate trocknen` : ' · gleich zu gebrauchen'}</p>` +
      `<p class="gg-leise">${esc(P.rat)}</p>` +
      (R.length
        ? `<div class="gg-row gg-stamm-r"><span>Er reicht für</span>${R.map(id => `<button type="button" class="gg-chip sm" data-stamm="bau:${id}">${esc(GBKAT.typ(id).name)}</button>`).join('')}</div>`
        : `<p class="gg-leise">Für ein Möbelstück aus dem Regal ist er zu klein. Als Brennholz ist er gut.</p>`) +
      '</details>'
    );
  }
  function setze(o) {
    Object.assign(S, o);
    if (GG) GG.neu();
  }
  function klick(t) {
    const b = t.closest('[data-stamm]');
    if (!b) return;
    const w = b.dataset.stamm;
    if (w === 'd-' || w === 'd+')
      setze({ d: D[Math.max(0, Math.min(D.length - 1, D.indexOf(S.d) + (w === 'd+' ? 1 : -1)))] });
    else if (w === 'l-' || w === 'l+')
      setze({ l: L[Math.max(0, Math.min(L.length - 1, L.indexOf(S.l) + (w === 'l+' ? 1 : -1)))] });
    else if (w.startsWith('art:')) setze({ art: w.slice(4) });
    else if (w.startsWith('ziel:')) setze({ ziel: w.slice(5) });
    else if (w.startsWith('bau:')) GG.arm('bau', w.slice(4));
  }
  // ---------------- what a thing takes ----------------
  const item = s => (s.art === 'bau' ? GBAU.state.items.find(q => q.id === s.id) : null),
    info = s => {
      const it = item(s),
        B = it && GBAU.built(it);
      return B && B.extra && B.extra.stamm ? B.extra : null;
    };
  // a log of the game's own yard that will do (thinner end, length)
  function imHof(q) {
    const H = window.HOLZ,
      SP = { laerche: 'larch', eiche: 'oak', esche: 'ash', buche: 'beech' };
    if (!H || !Array.isArray(H.logs) || !SP[q.art]) return null;
    return (
      H.logs.find(l => l.st === 'ground' && l.sp === SP[q.art] && Math.min(l.d0, l.d1) >= q.d - 2 && l.L >= q.l) || null
    );
  }
  function teil(s) {
    const I = info(s),
      { esc } = GG;
    if (!I) return '';
    const hof = I.stamm.map(imHof).find(Boolean);
    return (
      `<ul class="gg-stamm-e">${I.stamm.map(q => `<li><b>${esc(A[q.art].name)}, ${de(q.d, 0)} cm, ${de(q.l)} m</b><br>${esc(q.was)}</li>`).join('')}</ul>` +
      `<p class="gg-stamm-f">${de(I.fm, 2)} Festmeter${I.monate ? ` · ${I.dicke ? de(I.dicke) + ' cm dick, ' : ''}${I.monate} Monate trocknen` : ''}${I.halt ? ` · hält ${esc(I.halt.replace(/^(Robinie|Eiche|Lärche) hält /, ''))}` : ''}</p>` +
      (I.rat ? `<p class="gg-leise">${esc(I.rat)}</p>` : '') +
      (hof ? `<p class="gg-note ok"><span>Im Holzlager liegt ein passender Stamm, ${de(hof.L)} m lang.</span></p>` : '')
    );
  }
  // ---------------- the glowing trunk after sunset: its slits warm, the nearest one with one of the garden's lent lights ----------------
  const dunkel = () => {
    const N = window.DN;
    return N && N.active ? !!(N.state && N.state.sunEl < 4) : window.MODE_NOW === 'dusk' || window.MODE_NOW === 'night';
  };
  let naechste = null,
    uhr = 0;
  KERN.tick(dt => {
    if ((uhr += dt) < 0.5) return;
    uhr = 0;
    naechste = null;
    if (!GBAU.state || !GBAU.state.items.some(q => q.typ === 'stammlampe')) return;
    const an = dunkel(),
      o = an ? KERN.where() : null;
    if (GBHIRN3D.nacht(an)) markDirty(true);
    if (!o) return;
    let d = 26;
    for (const L of GB3D.LIVE.values())
      if (L.it.typ === 'stammlampe') {
        const e = Math.hypot(L.it.x - o[0], L.it.y - o[1]);
        if (e < d) {
          d = e;
          naechste = L;
        }
      }
  }, 'gg/gg_hirnholz');
  KERN.lights.borrow({
    id: 'hirnholz:stammlampe',
    n: 1,
    prio: 1,
    want: () => !!naechste,
    on: ls => {
      ls[0].color.setHex(0xffb060);
      ls[0].distance = 5;
      ls[0].decay = 1.6;
    },
    tick: ls => {
      if (!naechste) return;
      ls[0].position.copy(V(naechste.it.x, naechste.it.y, naechste.gz + 0.45));
      ls[0].intensity = 2.4;
    },
  });
  (window.GGQ = window.GGQ || []).push(G => {
    GG = G;
    if (!G.bibliothek || !G.bibliothek.regal) return;
    G.bibliothek.regal({
      id: 'stamm',
      name: 'Aus dem eigenen Stamm',
      kurz: 'Stamm',
      order: 32,
      art: 'bau',
      kopf,
      klick,
      eintraege: () =>
        GBKAT.TYPEN.filter(T => T.gruppe === HIRNHOLZ.GRUPPE).map(T => {
          let b = '';
          try {
            b = (window.GBBILD && window.GBBILD.url('bau', T.id)) || GBAU.pic(T);
          } catch (e) {
            /* no picture yet */
          }
          return {
            id: T.id,
            art: 'bau',
            name: T.name,
            bild: b,
            zeile: T.frei ? 'mit der Maus gezeichnet' : `${de(T.def.w)} × ${de(T.def.d)} m`,
            text: T.text,
            such: 'Hirnholz Stirnholz Holz Säge Klinge ' + T.gruppe,
          };
        }),
    });
    if (G.eigenschaften && G.eigenschaften.teil)
      G.eigenschaften.teil({
        id: 'stamm',
        order: 27,
        fuer: s => !!info(s),
        falt: {
          name: 'Aus welchem Stamm',
          wert: s => {
            const I = info(s);
            return I ? `${A[I.stamm[0].art].name}, ${de(I.stamm[0].d, 0)} cm` : '';
          },
          offen: true,
        },
        html: teil,
      });
  });
  return { S, setze, reicht, kopf: () => (GG ? kopf() : ''), D, L };
})();
window.GGHIRN = GGHIRN;
