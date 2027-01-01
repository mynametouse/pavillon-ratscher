// ===================== v25-pflege 4: what the work in a garden is reckoned with (PFWERT, data; imports the rates of „Jahre“) =====================
// One source for all: lawn, meadow, beds, hedges, fruit trees, watering, leaves stand in gplan/gp_jahre_daten.js (GPJDAT) with their pages and are used from
// there – „Jahre“ and „Pflege“ never tell two stories. Here is only what was missing: edges, wood, gutters, winter, compost, airing, looking after the devices.
// Every rate is a range [at least, at most]; the garden is reckoned with the middle. Where no page is named it is assumed and says so („angenommen“) – one
// reads it behind „Woher?“ in the window.
//   ARBEIT[id] = { name, tun (as one says it: „Der Rasen“), mon: how it spreads over the months, wo: what it is counted by, woher: [sentence, source or ''] }
import { GPJDAT as D } from '../gplan/gp_jahre_daten.js';
export const PFWERT = (() => {
  const LWG = 'Bayerische Landesanstalt für Weinbau und Gartenbau, Merkblatt „Zeit für Grün“ (2021)',
    LWGS = 'Bayerische Landesanstalt für Weinbau und Gartenbau, „Streuobstbau“',
    AN = ''; // (assumed: the window says so)
  // minutes per unit and year unless said otherwise
  const W = {
    kanten: [0.6, 1.6], // a metre of lawn's edge: six times a year, 6 to 16 seconds
    wand: [2.2, 4], // a m² of painted boards: two coats every 6 to 8 years, 8 to 14 minutes each
    deck: [5, 9], // a m² of deck: scrubbed in spring, oiled once
    moebel: [9, 24], // a bench or a table of wood: washed, oiled
    rinne: [1.6, 3], // a metre of gutter: emptied twice a year
    winter: [150, 270], // the garden as a whole: water off, hoses, cushions, pots in; the same back in spring
    wintergeraet: [8, 20], // … and every tap, pump, tank and drip line that must be emptied
    glas: [45, 90], // a glasshouse: panes and shelves washed once a year
    kompost: [60, 120], // a compost bay: turned once, spread in spring
    lueften: [3, 5], // a glasshouse opened and closed, a day one is there (May to September)
    technik: [10, 30], // a device: looked at, cleaned
    maeher: [90, 200], // a mower on its own: cleaned, new blades, fetched from under the hedge
    topf: [0.5, 1], // a pot or a box watered, once
  };
  const FL = D.FLAECHEN,
    E = D.EINZELN,
    GL = D.GIESSEN.mon,
    min = r => `${de(r[0])} bis ${de(r[1])} Minuten`,
    de = v => String(v).replace('.', ',');
  const ARBEIT = {
    rasen: {
      name: 'Rasen mähen',
      mon: FL.rasen.mon,
      woher: [
        `${min(FL.rasen.min)} je m² im Jahr. Über ${D.GROSS.m2} m² nur noch ${de(D.GROSS.rasen)} Minuten, weil der Mäher dann schon draußen steht (zehn Schnitte).`,
        LWG,
      ],
    },
    kanten: {
      name: 'Ränder nachschneiden',
      mon: [0, 0, 0, 1, 2, 2, 1, 1, 1, 0, 0, 0],
      woher: [
        'An Beeten, Wegen, Mauern und Zäunen kommt der Mäher nicht heran: sechsmal im Jahr 6 bis 16 Sekunden je Meter.',
        AN,
      ],
    },
    wiese: {
      name: 'Wiese mähen',
      mon: FL.wiese.mon,
      woher: [
        `${min(FL.wiese.min)} je m² im Jahr: zweimal schneiden, das Heu abräumen. Über ${D.GROSS.m2} m² ${de(D.GROSS.wiese)} Minuten.`,
        LWG,
      ],
    },
    stauden: {
      name: 'Beete jäten und schneiden',
      mon: FL.stauden.mon,
      woher: [
        `${min(FL.stauden.min)} je m² im Jahr. Dichte Mischungen (Prärie, Gräser, Schatten, Steingarten) etwa die Hälfte, weil sie den Boden schließen (dieser Abschlag ist angenommen).`,
        LWG,
      ],
    },
    gemuese: {
      name: 'Gemüse säen, pflanzen, jäten',
      mon: FL.gemuese.mon,
      woher: [`${min(FL.gemuese.min)} je m² im Jahr.`, LWG],
    },
    giessen: {
      name: 'Gießen',
      mon: GL,
      woher: [
        'Eine halbe Minute je m² Gemüse, am Wochenendgarten einmal in der Woche, sonst zwei- bis dreimal, Mai bis September. Stauden, Hecken und Bäume nur in den ersten beiden Sommern, danach holen sie sich ihr Wasser selbst.',
        AN,
      ],
    },
    hecke: {
      name: 'Hecke schneiden',
      mon: FL.hecke.mon,
      woher: [`${min(FL.hecke.min)} je m² Grundfläche im Jahr für eine geschnittene Hecke.`, LWG],
    },
    wildhecke: {
      name: 'Sträucher auslichten',
      mon: FL.wildhecke.mon,
      woher: [`${min(FL.wildhecke.min)} je m² im Jahr für eine Hecke, die wachsen darf.`, LWG],
    },
    obstbaum: {
      name: 'Obstbäume schneiden',
      mon: E.obstbaum.mon,
      woher: ['0,4 bis 1 Stunde je Baum im Jahr, rund 35 Stunden in fünfzig Jahren.', LWGS],
    },
    beere: { name: 'Beeren schneiden', mon: E.beere.mon, woher: ['9 bis 24 Minuten je Strauch im Jahr.', AN] },
    ranke: {
      name: 'Kletterpflanzen binden',
      mon: E.ranke.mon,
      woher: ['Gut eine halbe bis anderthalb Stunden je Pflanze im Jahr.', AN],
    },
    mulchen: {
      name: 'Mulchen',
      mon: D.MULCHEN.mon,
      woher: ['Anderthalb Minuten je m² Beet, zehn je jungem Baum. Das spart später Jäten und Gießen.', AN],
    },
    teilen: {
      name: 'Stauden teilen',
      mon: D.TEILEN.mon,
      woher: ['Alle vier Jahre vier Minuten je m², hier auf ein Jahr verteilt.', AN],
    },
    laub: {
      name: 'Laub rechen',
      mon: D.LAUB.mon,
      woher: [`${de(D.LAUB.min)} Minuten je m² Krone. Unter Sträuchern darf es liegen bleiben.`, AN],
    },
    ernten: {
      name: 'Ernten',
      mon: null,
      woher: [
        `Mit dem Korb ${D.PFLUECKEN.baum} kg Äpfel, ${D.PFLUECKEN.beet} kg Gemüse oder ${D.PFLUECKEN.beere} kg Beeren in der Stunde.`,
        AN,
      ],
    },
    teich: {
      name: 'Teich pflegen',
      mon: FL.teich.mon,
      woher: [`${min(FL.teich.min)} je m² im Jahr: Laub abfischen, Algen, Pflanzen zurückschneiden.`, AN],
    },
    kies: { name: 'Wege und Plätze jäten', mon: FL.kies.mon, woher: [`${min(FL.kies.min)} je m² im Jahr.`, AN] },
    holz: {
      name: 'Holz streichen und ölen',
      mon: [0, 0, 0, 2, 3, 2, 1, 1, 1, 0, 0, 0],
      woher: [
        'Wände alle sechs bis acht Jahre zweimal streichen, hier auf ein Jahr verteilt. Decks jedes Jahr schrubben und ölen, Bänke waschen und ölen.',
        AN,
      ],
    },
    rinne: {
      name: 'Dachrinnen leeren',
      mon: [0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 3, 1],
      woher: ['Zweimal im Jahr, zusammen anderthalb bis drei Minuten je Meter.', AN],
    },
    kompost: {
      name: 'Kompost umsetzen',
      mon: [0, 0, 2, 1, 0, 0, 0, 0, 0, 1, 0, 0],
      woher: ['Ein bis zwei Stunden je Kammer im Jahr.', AN],
    },
    lueften: {
      name: 'Gewächshaus lüften',
      mon: [0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0],
      woher: [
        'Drei bis fünf Minuten an jedem Tag, an dem jemand da ist, Mai bis September. Ist niemand da, bleibt es zu und wird heiß.',
        AN,
      ],
    },
    winter: {
      name: 'Winterfest machen',
      mon: [0, 0, 1, 2, 0, 0, 0, 0, 0, 2, 3, 0],
      woher: [
        'Wasser abstellen und leeren, Schläuche, Polster und Töpfe hinein, im Frühling alles zurück: zusammen zweieinhalb bis viereinhalb Stunden, dazu 8 bis 20 Minuten je Gerät mit Wasser.',
        AN,
      ],
    },
    technik: {
      name: 'Nach den Geräten sehen',
      mon: [0, 0, 1, 2, 2, 2, 2, 2, 1, 1, 1, 0],
      woher: [
        '10 bis 30 Minuten je Gerät im Jahr. Ein Mähroboter braucht anderthalb bis gut drei Stunden: sauber machen, neue Klingen, ab und zu unter der Hecke hervorholen.',
        AN,
      ],
    },
    tiere: {
      name: 'Tiere versorgen',
      mon: new Array(12).fill(1),
      woher: ['Füttern, Wasser, Ausmisten: je nach Stall 5 bis 20 Minuten am Tag.', AN],
    },
  };
  // what a dense mixture asks for, as a share of an ordinary bed (assumed; stein: gravel on top, weeds hardly root)
  const DICHT = {
    praerie: 0.5,
    graeser: 0.5,
    schatten: 0.5,
    steingarten: 0.6,
    falter: 0.8,
    rosen: 1.25,
    bauern: 1.2,
    kraeuter: 0.9,
    essbar: 0.6, // v27-insel: it covers the ground and comes back by itself
    waldboden: 0.45,
    teppich: 0.4, // (closed from its third summer on: what comes up is pulled in passing, in February the dry leaves are cut)
    polster: 0.4,
    kiesbeet: 0.5,
  };
  // what one does differently from now on: no thing in the plan, but less work. f: what is left of a work, dazu: minutes a year that come with it
  // ([at least, at most], from the hours before it), preis: euros once. All of it assumed (docs/features/natur-pflege.md)
  const GEWOHNT = {
    seltener: { f: { rasen: 0.7 } },
    saum: { f: { kanten: 0.6 } },
    mulch: {
      f: { stauden: 0.6, gemuese: 0.75, giessen: 0.7 },
      dazu: { mulchen: c => mal2([1, 2], (c.m2.stauden || 0) + (c.m2.gemuese || 0)) },
    },
    laub: { f: { laub: 0.4 } },
    einmal: { f: { hecke: 0.65 } },
    drittel: { f: { wildhecke: 0.6 } },
    zweijahr: { f: { obstbaum: 0.55 } },
    gitter: { f: { rinne: 0.4 } },
    ziegen: { f: { wiese: 0.25 }, dazu: { tiere: () => [90, 210] } },
    oeffner: { f: { lueften: 0.1 } },
    haufen: { f: { kompost: 0.5 } },
  };
  function mal2(r, k) {
    return [r[0] * k, r[1] * k];
  }
  return { W, ARBEIT, DICHT, GEWOHNT, LWG };
})();
if (typeof window !== 'undefined') window.PFWERT = PFWERT;
