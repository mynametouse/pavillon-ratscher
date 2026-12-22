// ===================== versorgung waerme 2: firewood from the family's own forest (VSWHOLZ, pure) =====================
// How much wood a heat demand needs, how long it dries, how many hours it takes, what the forest gives year after year.
// Densities and heating values: LfL Bayern/C.A.R.M.E.N., Merkblatt 12 „Der Energiegehalt von Holz“ (2024; densities from Kollmann 1982): dry matter per
// Festmeter spruce 379, pine 431, beech 558, oak 571 kg; larch 487 kg from the same source book (Annahme: not in the leaflet). 0.7 fm per Raummeter,
// 0.45–0.5 fm per Schüttraummeter of split logs. Fuel at most 20 % water, i.e. 25 % moisture of the dry wood (1. BImSchV § 3 Abs. 3).
// Drying and working hours: LWF Merkblatt 20 „Scheitholz“ (2025: split and well stored under 20 % within a year, whole up to two), the month's pace and
// the hours by hand are assumptions, marked below.
//   VSWHOLZ.kwhRm(art, w)  kWh a Raummeter gives at water content w      .menge(kWh, { art, eta, w }) → { rm, fm, srm, kg }
//   VSWHOLZ.trocken({ art, monat, spalt, dach }) → { kurve: [[month, w] …], fertig: months until 20 % }
//   VSWHOLZ.arbeit(rm, { spalter }) → { h, teile: [[what, h] …] }       .wald(ha) → { zuwachs, brenn (fm a year) }     .lager(o) → Raummeter a shed holds
export const VSWHOLZ = (() => {
  const FM_RM = 0.7;
  const ART = {
    fichte: {
      name: 'Fichte',
      tm: 379,
      nadel: true,
      srm: 0.45,
      u0: 1.2,
      k: 1.15,
      text: 'Brennt schnell und heiß an, gut zum Anheizen. Harz knistert.',
    },
    kiefer: {
      name: 'Kiefer',
      tm: 431,
      nadel: true,
      srm: 0.45,
      u0: 1.1,
      k: 1.1,
      text: 'Wie Fichte, etwas schwerer und harzreicher.',
    },
    laerche: {
      name: 'Lärche',
      tm: 487,
      nadel: true,
      srm: 0.45,
      u0: 0.8,
      k: 1,
      text: 'Das schwerste Nadelholz: brennt länger als Fichte, spritzt aber – nur hinter der Ofentür.',
    },
    buche: {
      name: 'Buche',
      tm: 558,
      nadel: false,
      srm: 0.5,
      u0: 0.8,
      k: 1,
      text: 'Hält die Glut lange, spritzt nicht.',
    },
    eiche: {
      name: 'Eiche',
      tm: 571,
      nadel: false,
      srm: 0.5,
      u0: 0.8,
      k: 0.62,
      text: 'Braucht zwei Jahre im Stapel, dann lange Glut.',
    },
  };
  const artOk = a => ART[a] || ART.fichte;
  // net heating value (kWh/kg) at water content w; 18.8 MJ/kg dry conifer, 18.0 broadleaf; 2.443 MJ for each kg of water that must boil off
  const heizwert = (art, w) => ((artOk(art).nadel ? 18.8 : 18) * (1 - w) - 2.443 * w) / 3.6;
  const kwhFm = (art, w = 0.2) => (artOk(art).tm / (1 - w)) * heizwert(art, w);
  const kwhRm = (art, w = 0.2) => kwhFm(art, w) * FM_RM;
  // heat wanted in the room (kWh) → wood; eta: the stove's efficiency
  function menge(kwh, x = {}) {
    const art = x.art || 'fichte',
      w = x.w ?? 0.18,
      eta = x.eta ?? 0.78,
      fm = kwh / eta / kwhFm(art, w);
    return { fm, rm: fm / FM_RM, srm: fm / artOk(art).srm, kg: (fm * artOk(art).tm) / (1 - w) };
  }
  // the month's pace of drying (Annahme, set so that split conifer felled in January is ready by the end of summer – as the LWF leaflet says)
  const TEMPO = [0.05, 0.08, 0.18, 0.28, 0.36, 0.4, 0.42, 0.4, 0.28, 0.14, 0.06, 0.04];
  function trocken(x = {}) {
    const A = artOk(x.art),
      k = A.k * (x.spalt === false ? 0.42 : 1) * (x.dach === false ? 0.6 : 1) * (x.sonne === false ? 0.75 : 1),
      ug = 0.16;
    let u = A.u0,
      fertig = null;
    const kurve = [[0, u / (1 + u)]];
    for (let i = 0; i < 36; i++) {
      const m = ((x.monat ?? 0) + i) % 12,
        u1 = ug + (u - ug) * Math.exp(-TEMPO[m] * k);
      // 20 % water of the whole = 25 % of the dry wood
      if (fertig === null && u1 <= 0.25) fertig = i + (u - 0.25) / Math.max(1e-6, u - u1);
      u = u1;
      kurve.push([i + 1, u / (1 + u)]);
    }
    return { kurve, fertig };
  }
  // hours for a Raummeter from the standing tree to the stack, two people used to it (Annahmen; a hydraulic splitter: 3–5 rm an hour, LWF leaflet)
  function arbeit(rm, x = {}) {
    const T = [
      ['Fällen und entasten', 0.6],
      ['Rücken mit Traktor und Winde', 0.5],
      ['Auf 33 cm sägen', 0.5],
      [x.spalter ? 'Spalten mit dem Spalter' : 'Spalten mit der Axt', x.spalter ? 0.3 : 1.1],
      ['Fahren', 0.3],
      ['Aufsetzen', 0.5],
    ].map(e => [e[0], e[1] * rm]);
    return { teile: T, h: T.reduce((s, e) => s + e[1], 0) };
  }
  // the family's forest at the Klinge: about 2.3 ha (world/forest.js – uncertain); growth 8 fm a hectare and year, a third of it too thin or crooked for timber
  const KLINGE_HA = 2.3;
  const wald = (ha = KLINGE_HA) => ({ ha, zuwachs: ha * 8, brenn: (ha * 8) / 3, rm: (ha * 8) / 3 / FM_RM });
  // a spruce of 25 cm at breast height, 22 m tall: about half a Festmeter
  const BAUM_FM = 0.5;
  // Raummeter in the garden's wood shed (type 'holzlager'): rows of 33 cm logs behind one another, stacked 25 cm below the eaves
  function lager(o) {
    const reihen = Math.max(1, Math.floor((o.d - 0.12) / 0.36));
    return Math.max(0, o.w - 0.24) * Math.max(0, o.h - 0.35) * reihen * 0.33;
  }
  // a round stack (Holzhausen): a cylinder with a cone of logs on it; the shell lies in order, the inside is thrown in (0.6 of a stacked one)
  function hausen(w, h) {
    const r = w / 2,
      ri = Math.max(0, r - 0.35),
      hz = h - 0.28 * r - 0.1;
    return Math.PI * ((r * r - ri * ri) * hz + ri * ri * hz * 0.75) + (Math.PI * r * r * 0.28 * r * 0.75) / 3;
  }
  return { ART, FM_RM, BAUM_FM, KLINGE_HA, TEMPO, heizwert, kwhFm, kwhRm, menge, trocken, arbeit, wald, lager, hausen };
})();
