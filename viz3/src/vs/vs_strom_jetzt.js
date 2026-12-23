// ===================== natur-strom 14: what flows at this moment (VSJETZT, pure) =====================
// The meter in one's hand (vs/vs_strom_messen.js) asks: how many volts, how many amperes, here, now? The hours come from the same sum as the year
// (vs/vs_kern.js tag: weather of the German weather service, who is there, what runs), a moment lies between two of them.
//   VSJETZT.tag(N, nutzung, m, art)     the day it is: m 0 … 11, art 'sonne' | 'misch' | 'trueb'
//   VSJETZT.jetzt(D, id, h)             what the island round a device does at the hour h (solar): { da, nimmt, braucht, gibt, laedt (W), voll 0 … 1, kwh, kalt, T, tief: hours it still lasts }
//   VSJETZT.punkt(D, k, pid, h)         what the meter shows at a point (VSTROM.punkte): { zahl, einheit, art, titel, satz }
//   VSJETZT.fluss(D, id, h)            what runs through the wires of a switchboard: { pv, pv2, pvs, akku (− out of it), wr, ac } in watts
//   VSJETZT.zelle(voll, c)              volts of one lithium iron phosphate cell, c: current in shares of its capacity an hour (+ charging)
import { VSELEK } from './vs_strom_rein.js';
import { VSTROM } from './vs_strom.js';
import { VSKERN } from './vs_kern.js';
export const VSJETZT = (() => {
  const de = VSELEK.de,
    { max, min, abs, floor } = Math;
  // volts at rest by charge: the usual table for this chemistry (assumption: every maker's curve is a little different) – flat in the middle, that is why a
  // battery of this kind counts what goes in and out instead of guessing from its volts
  const RUHE = [
    [0, 2.5],
    [0.09, 3.0],
    [0.14, 3.125],
    [0.17, 3.2],
    [0.2, 3.225],
    [0.3, 3.25],
    [0.4, 3.275],
    [0.7, 3.3],
    [0.9, 3.325],
    [0.99, 3.35],
    [1, 3.4],
  ];
  function zelle(voll, c = 0) {
    const v = max(0, min(1, voll));
    let i = 1;
    while (i < RUHE.length - 1 && RUHE[i][0] < v) i++;
    const [a, u0] = RUHE[i - 1],
      [b, u1] = RUHE[i];
    return max(2.5, min(3.6, u0 + ((u1 - u0) * (v - a)) / (b - a) + 0.14 * max(-1, min(1, c))));
  }
  // the volts and cells of the store behind a device
  function speicher(D, id) {
    const I = insel(D, 0, id);
    if (!I) return null;
    let k = null;
    for (const q of D.N.knoten.values())
      if (q.gewerk === 'strom' && q.w && q.w.kwh && I.ids.has(q.id) && (!k || q.w.kwh > k.w.kwh)) k = q;
    if (!k) return null;
    const u = k.w.u || (k.w.tragbar ? 48 : 12.8);
    return { k, u, n: Math.round(u / 3.2) };
  }
  const insel = (D, h, id) => {
    const J = D.T.stunden[((h % 24) + 24) % 24].strom.je || [];
    return J.find(i => i.ids.has(id)) || null;
  };
  function tag(N, nutzung, m, art) {
    VSTROM.EXT.je = true;
    try {
      return { N, m, art, T: VSKERN.tag(N, nutzung, m, art) };
    } finally {
      VSTROM.EXT.je = false;
    }
  }
  function jetzt(D, id, h) {
    const x = h - 0.5,
      k = floor(x),
      f = x - k,
      a = insel(D, k, id),
      b = insel(D, k + 1, id);
    if (!a || !b) return null;
    const mix = n => a[n] + (b[n] - a[n]) * f,
      kh = floor(h),
      s0 = insel(D, kh - 1, id),
      s1 = insel(D, kh, id),
      W = D.T.stunden[((kh % 24) + 24) % 24].W,
      R = { kwh: a.kwh, wp: a.wp, kalt: (f < 0.5 ? a : b).kalt, T: W.T, wind: W.wind, regen: W.regen };
    for (const n of ['da', 'nimmt', 'braucht', 'gibt', 'laedt']) R[n] = mix(n);
    R.voll = kh > 0 ? s0.voll + (s1.voll - s0.voll) * (h - kh) : s1.voll;
    R.mod = {};
    for (const i of Object.keys(a.mod || {})) R.mod[i] = a.mod[i] + ((b.mod[i] || 0) - a.mod[i]) * f;
    // how long it lasts like this: hour by hour through the day that comes
    let e = R.voll * R.kwh,
      n = 0;
    for (; n < 48 && e > 0.02 * R.kwh; n++) {
      const q = insel(D, kh + 1 + n, id);
      if (!q) break;
      e = min(R.kwh, e + (q.laedt / 1000) * (q.laedt > 0 ? 0.95 : 1));
    }
    R.tief = n;
    return R;
  }
  // what a field gives now, and at what volts: at the edge of the light the volts are nearly there, the amperes are missing
  function feld(D, k, h) {
    const s = VSTROM.schaltung(D.N, k);
    if (!s) return null;
    const J = jetzt(D, k.id, h),
      p0 = s.S.p * 0.84,
      da = J ? J.mod[k.id] || 0 : 0,
      drossel = J && J.da > 20 ? max(0, 1 - J.nimmt / J.da) : 0, // the battery is full: the controller holds back
      g = da / p0;
    if (g < 0.002) return { s, J, w: 0, da: 0, u: g > 0 ? 3 : 0.2, i: 0, drossel: 0 };
    const w = da * (s.E ? 1 - drossel : 0),
      last = s.E ? min(1, 1 - drossel) : 0,
      um =
        s.S.vmp *
        max(0.55, 1 + 0.045 * Math.log(max(0.003, g))) *
        (1 - 0.0027 * max(-10, (J ? J.T : 15) + 25 * g - 25)),
      uo = um * (s.S.voc / s.S.vmp),
      u = um + (uo - um) * (1 - last);
    return { s, J, w, da, u, i: w / u, drossel };
  }
  const stunden = n =>
    n >= 45
      ? 'länger als zwei Tage'
      : n < 1
        ? 'weniger als eine Stunde'
        : n === 1
          ? 'noch eine Stunde'
          : `noch ${n} Stunden`;
  const watt = w => (w >= 995 ? `${de(w / 1000, 1)} Kilowatt` : `${de(w)} Watt`);
  // the fields that end at one input of a controller
  const felder = (D, k, ein) =>
    D.N.kanten
      .filter(
        e => e.netz === 'pv' && [e.von, e.nach].some(v => v[0] === k.id && (v[1] === 'pv2' ? 'pv2' : 'pv') === ein)
      )
      .map(e => D.N.knoten.get(e.von[0] === k.id ? e.nach[0] : e.von[0]))
      .filter(q => q && q.w && q.w.produkt);
  // what runs through the wires of a switchboard, in watts: from its two fields, into the battery (out of it: below nothing), to the inverter
  function fluss(D, id, h) {
    const J = jetzt(D, id, h),
      k = D.N.knoten.get(id);
    if (!J || !k) return null;
    const an = ein => felder(D, k, ein).reduce((s, q) => s + ((feld(D, q, h) || {}).w || 0), 0),
      pv = an('pv'),
      pv2 = an('pv2');
    return { pv, pv2, pvs: pv + pv2, akku: J.laedt, wr: J.gibt, ac: J.gibt };
  }
  function punkt(D, k, pid, h) {
    if (pid === 'module' || pid === 'module2') {
      const ein = pid === 'module2' ? 'pv2' : 'pv';
      // at the switchboard: all fields that end at this controller, else the field itself
      const L = k.art === 'modul' ? [k] : felder(D, k, ein);
      if (!L.length)
        return {
          zahl: 0,
          einheit: 'V',
          art: 'V=',
          titel: 'Kabel von den Modulen',
          satz:
            ein === 'pv2'
              ? '0 Volt: Der zweite Regler wartet noch auf sein Feld. So können Module nach Süden und nach Westen beide ihr Bestes geben.'
              : '0 Volt: Hier hängt noch kein Modul. Ohne Sonne von draußen ist der Akku bald leer.',
        };
      const F = L.map(q => feld(D, q, h)).filter(Boolean),
        f = F[0],
        w = F.reduce((s, q) => s + q.w, 0),
        da = F.reduce((s, q) => s + q.da, 0),
        i = F.reduce((s, q) => s + q.i, 0),
        reihe = f.s.n > 1 ? `${f.s.n} Module in Reihe: Ihre Volt addieren sich.` : 'Ein Modul allein.';
      return {
        zahl: f.u,
        einheit: 'V',
        art: 'V=',
        titel: 'Kabel von den Modulen',
        neben: w > 1 ? `${de(i, 1)} A, ${watt(w)}` : '',
        satz: !f.s.E
          ? `${reihe} Angeschlossen ist noch nichts, darum fließt kein Strom.`
          : f.da < 1
            ? 'Dunkel. Die Module ruhen, jetzt lebt alles vom Akku.'
            : f.drossel > 0.25
              ? `Der Akku ist voll, der Regler bremst: ${watt(da)} wären da, ${watt(w)} werden gebraucht.`
              : w < f.s.S.p * 0.12
                ? `Wenig Licht, wenig Strom: ${watt(w)} von ${watt(f.s.S.p)}. Die Volt sind trotzdem fast da.`
                : `${reihe} Gerade kommen ${watt(w)}.`,
      };
    }
    const J = jetzt(D, k.id, h),
      B = speicher(D, k.id),
      leer = !J || !J.kwh || (J.voll < 0.02 && J.da < 20);
    if (!J || !B)
      return {
        zahl: 0,
        einheit: 'V',
        art: pid === 'dose' ? 'V~' : 'V=',
        titel: '',
        satz: '0 Volt: Dieses Kabel endet noch an keinem Akku.',
      };
    const c = J.laedt / 1000 / (J.kwh || 1),
      u = B.n * zelle(J.voll, c),
      pr = de(J.voll * 100);
    if (pid === 'dose')
      return {
        zahl: leer ? 0 : 230 + 1.4 * Math.sin(h * 7.3),
        einheit: 'V',
        art: 'V~',
        titel: 'Steckdose',
        satz: leer
          ? J.wp
            ? '0 Volt: Der Akku ist leer, der Wechselrichter hat abgeschaltet.'
            : '0 Volt: Hier hängt noch kein Modul, darum ist der Akku leer.'
          : 'Wie zu Hause, 50-mal in der Sekunde hin und her. Hier ist es lebensgefährlich: Messen darf nur, wer es gelernt hat.',
      };
    if (pid === 'licht')
      return {
        zahl: leer ? 0 : 12.8 + 0.5 * max(-1, min(1, c)),
        einheit: 'V',
        art: 'V=',
        titel: 'Gartenlicht',
        satz: '12 Volt: Das spürt die Hand nicht einmal. Darum darf dieses Kabel jeder selbst verlegen.',
      };
    if (pid === 'sicherung')
      return {
        zahl: 0,
        einheit: 'V',
        art: 'V=',
        titel: 'Hauptsicherung',
        satz: `0 Volt von einem Ende zum anderen: Die Sicherung ist heil. Wäre sie durch, stünden hier ${de(u)} Volt.`,
      };
    if (pid === 'strom') {
      const i = J.laedt / u,
        w = abs(J.laedt),
        voll = J.laedt > 5 ? ((1 - J.voll) * J.kwh * 1000) / (J.laedt * 0.95) : 0;
      return {
        zahl: i,
        einheit: 'A',
        art: 'A',
        titel: 'Kabel zum Akku',
        neben: w > 1 ? watt(w) : '',
        satz: J.kalt
          ? 'Es friert, der Akku nimmt keinen Strom an. Er wartet, bis es wieder taut.'
          : J.laedt > 5
            ? `Der Akku lädt mit ${watt(w)}.${voll < 14 ? ` In ${voll < 1.5 ? 'einer Stunde' : `etwa ${de(voll)} Stunden`} wäre er voll.` : ''}`
            : J.voll > 0.985 && w < 6
              ? 'Der Akku ist voll und ruht.'
              : `Er gibt ${watt(max(1, w))} ab. So wie es heute aussieht, reicht er ${stunden(J.tief)}.`,
      };
    }
    // the rails (and the 12-volt socket of a station)
    if (B.k.w.tragbar)
      return {
        zahl: leer ? 0 : 13.2 + 0.3 * max(-1, min(1, c)),
        einheit: 'V',
        art: 'V=',
        titel: '12-Volt-Buchse',
        satz: leer
          ? J.wp
            ? '0 Volt: Der Akku ist leer.'
            : '0 Volt: Hier hängt noch kein Modul, darum ist der Akku leer.'
          : `Wie im Auto. Handy und Licht laufen hier sparsamer als an der Steckdose. Der Akku hat ${pr} Prozent.`,
      };
    return {
      zahl: u,
      einheit: 'V',
      art: 'V=',
      titel: 'Sammelschiene',
      satz:
        J.voll > 0.2 && J.voll < 0.95
          ? `${pr} Prozent voll. An den Volt sieht man das kaum: Zwischen fast leer und fast voll liegen nur ${de(B.n * 0.1, 1)} Volt.`
          : J.voll >= 0.95
            ? `Voll. Rot ist Plus, Schwarz ist Minus, ${B.n} Zellen stehen hintereinander.`
            : `Nur noch ${pr} Prozent. Jetzt lieber nichts Großes einschalten.`,
    };
  }
  return { tag, jetzt, punkt, fluss, feld, zelle, speicher };
})();
if (typeof window !== 'undefined') window.VSJETZT = VSJETZT;
