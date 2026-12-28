// ===================== planer: the soil of a place (BODEN, pure) =====================
// The federal soil map (grund/karte/bodenkarte.js) knows the soil of Germany by the neighbourhood, SoilGrids that of the world in squares of 250 m: enough for a first guess, not for
// a garden. So their answer only fills in the form, and three questions tell the soil that is really there – knead, roll, rub, as the soil surveyors do it (Fingerprobe, Bayerische Landesanstalt für Landwirtschaft). docs/planer/klima.md
//   await BODEN.vorschlag({ lat, lon, land }, { holen = fetch, abbruch }) → { art: 'sand' | 'lehm' | 'ton' | 'schluff' | 'moor', ph | null, quelle, quellen: [as in the packet], hinweis,
//       the map: kalk?, stein?, nass?: 'grund' | 'stau' (bodenkarte.js)      SoilGrids: fein: 'sandiger Lehm', sand, schluff, ton (%) } | null (nobody knows).   Throws only when given up (error.art === 'abbruch').
//   BODEN.FRAGEN → [{ id: 'kneten' | 'rollen' | 'reiben', tun, frage, antworten: [{ id, text }] } × 3]
//   BODEN.ausAntworten({ kneten, rollen, reiben }) → { art, ph: null, name, text, tun, quelle, quellen } | null while one is missing
//   BODEN.ART.lehm → { name, text, tun } what the soil means for the garden      BODEN.ausKorn({ sand, schluff, ton }) → { art, fein }      BODEN.trageEin(paket, boden) → a packet
import { NETZ } from '../daten/netz.js';
import { T } from '../grund_text.js';
import { BODENKARTE } from '../karte/bodenkarte.js';
export const BODEN = (() => {
  const zahl = Number.isFinite;
  const ART = {
    sand: {
      name: T('Sandboden'),
      text: T('Leicht und warm, aber Wasser und Nährstoffe laufen schnell durch.'),
      tun: T('Jedes Jahr Kompost einarbeiten, mulchen und in kleinen Mengen öfter gießen.'),
    },
    lehm: {
      name: T('Lehmboden'),
      text: T('Hält Wasser und Nährstoffe gut. Fast alles wächst darin.'),
      tun: T('Mit Kompost und Mulch locker halten, nicht bei Nässe betreten.'),
    },
    ton: {
      name: T('Tonboden'),
      text: T('Nährstoffreich, aber schwer: im Winter nass, im Sommer hart.'),
      tun: T('Im Herbst groben Sand und Kompost einarbeiten, nie bei Nässe graben.'),
    },
    schluff: {
      name: T('Schluffboden'),
      text: T('Fruchtbar und mehlig fein. Nach Regen verschlämmt er leicht und bildet eine Kruste.'),
      tun: T('Immer bedeckt halten, mit Mulch oder Pflanzen, und Kompost einarbeiten.'),
    },
    // (only a map says so)
    moor: {
      name: T('Moorboden'),
      text: T('Dunkel, locker und meist nass. Trocknet er aus, sackt er zusammen.'),
      tun: T('Nicht entwässern, Beete hoch anlegen und mit Mulch bedecken.'),
    },
  };
  // the main groups of the German soil survey (KA5), a little simplified
  function ausKorn({ sand, schluff, ton }) {
    if (ton >= 35) return { art: 'ton', fein: ton >= 45 ? T('schwerer Ton') : T('lehmiger Ton') };
    if (schluff >= 62 && ton < 28) return { art: 'schluff', fein: ton >= 12 ? T('lehmiger Schluff') : sand >= 20 ? T('sandiger Schluff') : T('Schluff') }; // prettier-ignore
    if (sand >= 62 && ton < 17) return { art: 'sand', fein: sand >= 82 ? T('Sand') : T('lehmiger Sand') };
    return { art: 'lehm', fein: ton >= 28 ? T('toniger Lehm') : sand >= 42 ? T('sandiger Lehm') : schluff >= 55 ? T('schluffiger Lehm') : T('Lehm') }; // prettier-ignore
  }

  // ---------------- the suggestion ----------------
  const DIENST = {
    was: 'Boden',
    von: 'SoilGrids 2.0 (ISRIC – World Soil Information)',
    lizenz: 'CC BY 4.0',
    stand: '2020',
    link: 'https://www.isric.org/explore/soilgrids',
  };
  const adresse = (lat, lon) =>
    `https://rest.isric.org/soilgrids/v2.0/properties/query?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}` +
    ['clay', 'sand', 'silt', 'phh2o'].map(p => '&property=' + p).join('') +
    ['0-5cm', '5-15cm', '15-30cm'].map(d => '&depth=' + d).join('') +
    '&value=mean';
  // the mean of the upper 30 cm, each layer by its thickness
  function lesen(j) {
    const w = {};
    for (const l of (j && j.properties && j.properties.layers) || []) {
      let s = 0,
        g = 0;
      for (const d of l.depths || []) {
        const v = d.values && d.values.mean,
          dick = d.range ? d.range.bottom_depth - d.range.top_depth : 1;
        if (zahl(v)) ((s += v * dick), (g += dick));
      }
      if (g) w[l.name] = s / g / ((l.unit_measure && l.unit_measure.d_factor) || 10);
    }
    const alle = w.clay + w.sand + w.silt;
    if (!(alle > 50)) return null;
    const p = v => Math.round((v / alle) * 100),
      korn = { sand: p(w.sand), schluff: p(w.silt), ton: p(w.clay) };
    return { ...ausKorn(korn), ph: zahl(w.phh2o) ? Math.round(w.phh2o * 10) / 10 : null, ...korn };
  }
  async function ausSoilgrids({ lat, lon }, netz) {
    // towns are blank there: then the open country two and four kilometres off
    for (const [dy, dx] of [
      [0, 0],
      [0.02, 0.03],
      [-0.03, -0.05],
    ]) {
      const b = lesen(await netz.hole(adresse(lat + dy, lon + dx), 'json'));
      if (b)
        return {
          ...b,
          quelle: 'SoilGrids',
          hinweis: T(
            'Das ist nur eine grobe Schätzung für die Gegend. Mit drei Fragen findest du heraus, wie dein Boden wirklich ist.'
          ),
          quellen: [DIENST],
        };
    }
    return null;
  }
  async function ausKarte(ort, netz) {
    const b = (ort.land || 'DE') === 'DE' && (await BODENKARTE.frage(ort, netz));
    return b
      ? {
          ...b,
          ph: null,
          quelle: 'Bodenkarte',
          hinweis: T(
            'Das gilt für die Gegend, nicht für dein Beet. Mit drei Fragen findest du heraus, wie dein Boden wirklich ist.'
          ),
          quellen: [BODENKARTE.QUELLE],
        }
      : null;
  }
  // who is asked, the best first: whoever is silent or knows nothing leaves it to the next
  const DIENSTE = [ausKarte, ausSoilgrids];
  async function vorschlag(ort, { holen, abbruch, zeit = 15000, versuche = 2 } = {}) {
    const netz = NETZ.mach({ holen, abbruch, zeit, versuche });
    for (const frag of DIENSTE)
      try {
        const b = await frag(ort, netz);
        if (b) return b;
      } catch (e) {
        if (e.art === 'abbruch') throw e;
      }
    return null;
  }

  // ---------------- three questions ----------------
  const FRAGEN = [
    {
      id: 'kneten',
      tun: T('Nimm eine Handvoll feuchte Erde aus Spatentiefe und drücke sie zur Kugel.'),
      frage: T('Was macht die Kugel?'),
      antworten: [
        { id: 'zerfaellt', text: T('Sie zerfällt sofort') },
        { id: 'broeckelt', text: T('Sie hält, bröckelt aber bei leichtem Druck') },
        { id: 'haelt', text: T('Sie hält fest und lässt sich formen wie Knete') },
      ],
    },
    {
      id: 'rollen',
      tun: T('Rolle die Erde auf der Handfläche zu einer Wurst, so dünn wie ein Bleistift.'),
      frage: T('Klappt das?'),
      antworten: [
        { id: 'nein', text: T('Nein, sie zerbricht vorher') },
        { id: 'einmal', text: T('Einmal ja, nach neuem Kneten zerbröckelt sie') },
        { id: 'immer', text: T('Ja, immer wieder') },
      ],
    },
    {
      id: 'reiben',
      tun: T('Reibe ein wenig feuchte Erde zwischen Daumen und Zeigefinger.'),
      frage: T('Wie fühlt sie sich an?'),
      antworten: [
        { id: 'koernig', text: T('Rau, einzelne Körner sind zu spüren') },
        { id: 'mehlig', text: T('Samtig wie Mehl, sie bleibt in den Fingerrillen') },
        { id: 'gemischt', text: T('Etwas körnig und etwas klebrig') },
        { id: 'klebrig', text: T('Klebrig und schmierig, sie glänzt') },
      ],
    },
  ];
  const FINGER = {
    was: 'Boden',
    von: 'Eigene Fingerprobe, nach der Anleitung der Bayerischen Landesanstalt für Landwirtschaft',
    lizenz: '',
    stand: '',
    link: 'https://www.lfl.bayern.de/mam/cms07/zentrale_analytik/dateien/fingerprobe.pdf',
  };
  // rolling decides (not at all: sand or silt, once: silt or loam, again and again: clay), rubbing says which
  const TAFEL = {
    nein: { koernig: 'sand', mehlig: 'schluff', gemischt: 'sand', klebrig: 'lehm' },
    einmal: { koernig: 'lehm', mehlig: 'schluff', gemischt: 'lehm', klebrig: 'lehm' },
    immer: { koernig: 'lehm', mehlig: 'lehm', gemischt: 'lehm', klebrig: 'ton' },
  };
  function ausAntworten(a) {
    if (!a || !FRAGEN.every(f => f.antworten.some(x => x.id === a[f.id]))) return null;
    let art = TAFEL[a.rollen][a.reiben];
    // the ball: a clay never falls apart, a sand never kneads
    if (art === 'ton' && a.kneten !== 'haelt') art = 'lehm';
    if (art === 'sand' && a.kneten === 'haelt') art = 'lehm';
    return { art, ph: null, ...ART[art], quelle: T('Fingerprobe'), quellen: [FINGER] };
  }
  function trageEin(paket, b) {
    const { art, quelle, fein, sand, schluff, ton } = b,
      alt = paket.boden || {},
      // (three questions tell the soil itself, the map alone knows of lime, stones and water: that stays)
      karte = Object.fromEntries(['kalk', 'stein', 'nass'].map(k => [k, b[k] ?? alt[k]]).filter(q => q[1])),
      boden = { art, ph: b.ph ?? alt.ph ?? null, quelle, ...(fein ? { fein, sand, schluff, ton } : {}), ...karte };
    return { ...paket, boden, quellen: [...(paket.quellen || []).filter(q => q.was !== 'Boden'), ...b.quellen.map(q => ({ ...q }))] }; // prettier-ignore
  }
  return { vorschlag, FRAGEN, ausAntworten, ausKorn, ART, adresse, trageEin };
})();
