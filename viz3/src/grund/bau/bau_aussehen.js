// ===================== bau3d: what somebody knows of a house's look (AUSSEHEN, pure) =====================
// The official data know the outline of a house, its heights and its roof; materials, colours, windows and shutters are guessed (bau_look.js). Whoever knows the house says how it
// looks – a part of it or all of it, what is missing stays a guess: haus.aussehen, its form in aussehen_form.js.
//   AUSSEHEN.auf(L, a)         → the look L of BAULOOK.von with what is known laid over it: a wall of bricks brings its plinth, one of boards the boards at its corners
//   AUSSEHEN.wahl(haus, L, { tor }) → what one can choose for such a building: [{ id, name, farbe: true: any colour will do, wahl: [{ wert, name, hex, an }] }]   wert null: as guessed
//   AUSSEHEN.mit(a, id, wert)  → a with one choice more (null: none is left)        AUSSEHEN.pruef(a)   (aussehen_form.js)
import { AUSSEHENFORM } from './aussehen_form.js';
import { T } from '../grund_text.js';
import { BAUNETZ } from './bau_netz.js';
export const AUSSEHEN = (() => {
  const { pruef, WAENDE, DAECHER } = AUSSEHENFORM,
    // (a white wall in the sun throws back four fifths, not all: as in bau_look.js)
    HELL = { putz: 0.82, fachwerk: 0.82 },
    BALKEN = '#4a3527',
    KIES = '#8f8c84';
  const f = (h, k = 1) => BAUNETZ.farbe(h).map(v => v * k),
    mittel = c => (c[0] + c[1] + c[2]) / 3,
    // linear → '#rrggbb'
    hex = (c, k = 1) =>
      '#' +
      c
        .map(v => Math.min(1, Math.max(0, v / k)))
        .map(v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))
        .map(v =>
          Math.round(v * 255)
            .toString(16)
            .padStart(2, '0')
        ) // prettier-ignore
        .join('');

  // the colours there are, the most usual first
  const FARBEN = {
    putz: () => [
      ['#f4f2ec', T('Weiß')],
      ['#f1e8cf', T('Creme')],
      ['#efdc9c', T('Hellgelb')],
      ['#ddb978', T('Ocker')],
      ['#ecc7a4', T('Apricot')],
      ['#cb8b6b', T('Terrakotta')],
      ['#ecd0c6', T('Rosé')],
      ['#cfe0c5', T('Hellgrün')],
      ['#c5d5e0', T('Hellblau')],
      ['#d8d6cf', T('Hellgrau')],
      ['#a5a6a3', T('Grau')],
      ['#54585b', T('Anthrazit')],
    ],
    klinker: () => [
      ['#8f5c4b', T('Rot')],
      ['#7a4438', T('Dunkelrot')],
      ['#9b6a55', T('Rotbraun')],
      ['#6f4c44', T('Dunkelbraun')],
      ['#b9976b', T('Gelb')],
      ['#a7a099', T('Grau')],
      ['#4f4c4b', T('Anthrazit')],
      ['#dcd6cb', T('Weiß')],
    ],
    holz: () => [
      ['#a07b52', T('Naturholz')],
      ['#948c80', T('Vergraut')],
      ['#5f4a38', T('Dunkelbraun')],
      ['#8a3a2c', T('Schwedenrot')],
      ['#e6e3db', T('Weiß')],
      ['#4a4e51', T('Anthrazit')],
      ['#4d6350', T('Moosgrün')],
      ['#5c7489', T('Blau')],
    ],
    stein: () => [
      ['#b9a179', T('Sandstein')],
      ['#cfc6b1', T('Kalkstein')],
      ['#8f8d89', T('Granit')],
      ['#a06a56', T('Roter Sandstein')],
    ],
    schiefer: () => [
      ['#4a4e54', T('Dunkelgrau')],
      ['#6a6e73', T('Grau')],
    ],
    blech: () => [
      ['#d9dad8', T('Weiß')],
      ['#8d9499', T('Zink')],
      ['#54585b', T('Anthrazit')],
      ['#7f9a80', T('Graugrün')],
      ['#7d4338', T('Rot')],
    ],
    dachziegel: () => [
      ['#9a5238', T('Ziegelrot')],
      ['#83412f', T('Dunkelrot')],
      ['#74503f', T('Rotbraun')],
      ['#5e4238', T('Braun')],
      ['#6d6e70', T('Grau')],
      ['#434549', T('Anthrazit')],
      ['#2c2d30', T('Schwarz')],
    ],
    dachblech: () => [
      ['#8d9499', T('Zink')],
      ['#434549', T('Anthrazit')],
      ['#7fa08c', T('Kupfergrün')],
      ['#7d3f35', T('Rot')],
      ['#5e4238', T('Braun')],
    ],
    bitumen: () => [
      ['#5d5c5a', T('Grau')],
      ['#3a3b3d', T('Schwarz')],
      ['#55624f', T('Moosgrün')],
      ['#7c4a3e', T('Rot')],
    ],
    eternit: () => [
      ['#8a857d', T('Grau')],
      ['#54555a', T('Anthrazit')],
      ['#7c5a4a', T('Rotbraun')],
    ],
    rahmen: () => [
      ['#eceae4', T('Weiß')],
      ['#a07b52', T('Naturholz')],
      ['#5a4232', T('Dunkelbraun')],
      ['#8b8f92', T('Grau')],
      ['#3b3f43', T('Anthrazit')],
      ['#3f5a46', T('Dunkelgrün')],
      ['#59708a', T('Blau')],
    ],
    laden: () => [
      ['#3f5a46', T('Dunkelgrün')],
      ['#6b3f2c', T('Braun')],
      ['#59708a', T('Blau')],
      ['#7b2f2a', T('Rot')],
      ['#e8e6df', T('Weiß')],
      ['#8b8f92', T('Grau')],
    ],
    tuer: () => [
      ['#e8e6df', T('Weiß')],
      ['#7a5a3a', T('Naturholz')],
      ['#4b3a2c', T('Dunkelbraun')],
      ['#7b2f2a', T('Rot')],
      ['#2f4a3c', T('Dunkelgrün')],
      ['#3f5a78', T('Blau')],
      ['#8b8f92', T('Grau')],
      ['#3a3d41', T('Anthrazit')],
    ],
  };
  const DACHFARBEN = { ziegel: 'dachziegel', blech: 'dachblech' },
    WAND = {
      putz: () => T('Putz'),
      klinker: () => T('Klinker'),
      holz: () => T('Holz'),
      fachwerk: () => T('Fachwerk'),
      stein: () => T('Naturstein'),
      schiefer: () => T('Schiefer'),
      blech: () => T('Blech'),
    },
    DACH = {
      ziegel: () => T('Ziegel'),
      schiefer: () => T('Schiefer'),
      blech: () => T('Blech'),
      bitumen: () => T('Dachpappe'),
      eternit: () => T('Faserzement'),
      kies: () => T('Kies'),
    };
  const wandfarben = s => FARBEN[s === 'fachwerk' ? 'putz' : s](),
    dachfarben = s => (s === 'kies' ? [] : FARBEN[DACHFARBEN[s] || s]());

  const stoffWand = L => (L.fachwerk ? 'fachwerk' : L.wand.stoff);
  function auf(L, roh) {
    const a = pruef(roh);
    if (!a) return L;
    const M = { ...L };
    if (a.rahmen) M.rahmen = f(a.rahmen);
    if (a.wand) {
      const s = a.wand.stoff || stoffWand(L),
        neu = s !== stoffWand(L),
        c = a.wand.farbe ? f(a.wand.farbe, HELL[s]) : neu ? f(wandfarben(s)[0][0], HELL[s]) : L.wand.farbe;
      M.wand = { stoff: s === 'fachwerk' ? 'putz' : s, farbe: c };
      M.fachwerk = s === 'fachwerk' ? L.fachwerk || { farbe: f(BALKEN), ab: 0 } : null;
      M.faschen = L.faschen && s === 'putz' ? c.map(v => v * 0.55 + 0.42) : null;
      // (boards painted dark have corners in the colour of the window frames, as on a Swedish house)
      M.eck = s !== 'holz' ? null : mittel(c) < 0.25 && mittel(M.rahmen) > 0.5 ? M.rahmen.map(v => v * 0.95) : c.map(v => v * 0.7); // prettier-ignore
      if (s === 'klinker') {
        M.sockel = { stoff: 'klinker', farbe: c.map(v => v * 0.72), hoehe: L.sockel.hoehe };
        M.bank = c.map(v => v * 0.8);
      } else if (L.sockel.stoff === 'klinker') {
        M.sockel = { stoff: 'putz', farbe: f('#8d8880'), hoehe: L.sockel.hoehe };
        M.bank = f('#b9b8b3');
      }
      if (neu) M.giebel = null;
    }
    if (a.sockel) M.sockel = { ...M.sockel, farbe: f(a.sockel) };
    if (a.giebel !== undefined)
      M.giebel = a.giebel && { stoff: a.giebel.stoff || 'holz', farbe: f(a.giebel.farbe || FARBEN[a.giebel.stoff || 'holz']()[0][0]) }; // prettier-ignore
    if (a.giebel === false) M.giebel = null;
    if (a.dach) {
      const s = a.dach.stoff || L.dach.stoff;
      M.dach = { stoff: s, farbe: a.dach.farbe ? f(a.dach.farbe) : s === L.dach.stoff ? L.dach.farbe : f(s === 'kies' ? KIES : dachfarben(s)[0][0]) }; // prettier-ignore
    }
    if (a.sprossen !== undefined) M.sprossen = a.sprossen;
    if (a.laeden !== undefined) M.laeden = a.laeden ? f(a.laeden) : null;
    if (a.laeden) M.rollladen = false;
    if (a.tuer) M.tuer = f(a.tuer);
    if (a.tor) M.tor = f(a.tor);
    if (a.fenster) M.fenster = { ...L.fenster, ...a.fenster };
    return M;
  }

  // ---------------- to choose from ----------------
  const HAUS = /^(wohnhaus|mehrfamilienhaus|oeffentlich|gewerbe|kirche)$/,
    KLEIN = ['putz', 'klinker', 'holz', 'stein', 'fachwerk'],
    WANDWAHL = {
      garage: ['putz', 'klinker', 'holz', 'blech'],
      schuppen: ['holz', ...KLEIN.filter(s => s !== 'holz'), 'blech'],
      scheune: ['holz', ...KLEIN.filter(s => s !== 'holz'), 'blech'],
      technik: ['putz', 'klinker', 'holz'],
      gewerbe: ['blech', 'putz', 'klinker', 'holz'],
    };
  function wahl(d, L, { tor = false } = {}) {
    const a = pruef(d.aussehen) || {},
      R = [];
    if (L.art === 'gewaechshaus') return R;
    // a row of names, and one of colours: the first is the guess – or what stands there now, if no list has it
    const namen = (id, name, W, ist) => R.push({ id, name, wahl: W.map(([wert, n]) => ({ wert, name: n, an: wert === ist })) }), // prettier-ignore
      farben = (id, name, W, ist, jetzt, sonst = T('geschätzt'), vorn = []) =>
        R.push({
          id,
          name,
          farbe: true,
          wahl: [
            ...vorn,
            { wert: null, name: sonst, hex: jetzt, an: ist === undefined },
            ...W.map(([h, n]) => ({ wert: h, name: n, hex: h, an: h === ist })),
            ...(ist && !W.some(w => w[0] === ist) ? [{ wert: ist, name: T('eigene Farbe'), hex: ist, an: true }] : []),
          ],
        });
    const w = a.wand || {},
      s = stoffWand(L);
    if (L.art !== 'dach') namen('wand', T('Wand'), (WANDWAHL[L.art] || WAENDE.slice(0, 6)).map(k => [k, WAND[k]()]), s); // prettier-ignore
    farben('wandfarbe', L.art === 'dach' ? T('Pfosten') : T('Farbe der Wand'), wandfarben(s === 'lack' ? 'holz' : s), w.farbe, hex(L.wand.farbe, HELL[s])); // prettier-ignore
    const flach = d.dach === 'flach',
      da = a.dach || {},
      ds = flach && !/^(bitumen|blech)$/.test(L.dach.stoff) ? 'kies' : L.dach.stoff;
    namen(
      'dach',
      T('Dach'),
      (flach ? ['kies', 'bitumen', 'blech'] : DAECHER.slice(0, 5)).map(k => [k, DACH[k]()]),
      ds
    );
    if (ds !== 'kies') farben('dachfarbe', T('Farbe des Dachs'), dachfarben(ds), da.farbe, hex(L.dach.farbe), d.dachfarbe && !da.stoff ? T('aus dem Luftbild') : T('geschätzt')); // prettier-ignore
    if (HAUS.test(L.art)) {
      farben('rahmen', T('Fensterrahmen'), FARBEN.rahmen(), a.rahmen, hex(L.rahmen));
      namen('sprossen', T('Sprossen'), [[0, T('keine')], [1, T('Fensterkreuz')], [2, T('viele kleine Scheiben')]], L.sprossen); // prettier-ignore
      if (L.art !== 'kirche' && L.art !== 'gewerbe')
        farben('laeden', T('Fensterläden'), FARBEN.laden(), a.laeden || undefined, hex(L.laeden || f('#8b8f92')), T('geschätzt'), [{ wert: false, name: T('keine'), an: a.laeden === false }]); // prettier-ignore
    }
    if (L.art !== 'garage' && L.art !== 'dach') farben('tuer', HAUS.test(L.art) ? T('Haustür') : T('Tür'), FARBEN.tuer(), a.tuer, hex(L.tuer)); // prettier-ignore
    if (tor || L.art === 'garage' || L.art === 'scheune') farben('tor', T('Tor'), FARBEN.tuer(), a.tor, hex(L.tor));
    return R;
  }
  function mit(a0, id, wert) {
    const a = JSON.parse(JSON.stringify(pruef(a0) || {})),
      teil = /^(wand|dach)(farbe)?$/.exec(id);
    if (teil) {
      const [, k, bunt] = teil,
        t = a[k] || {};
      if (bunt) a[k] = { ...t, farbe: wert };
      else a[k] = wert === null ? null : t.stoff === wert ? t : { stoff: wert };
      if (a[k] && (a[k].farbe === null || a[k].farbe === undefined)) delete a[k].farbe;
    } else if (id === 'giebel') a.giebel = wert ? { stoff: wert } : wert;
    else a[id] = wert;
    return pruef(a);
  }
  return { pruef, auf, wahl, mit, hex, WAENDE, DAECHER };
})();
