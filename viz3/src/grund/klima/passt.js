// ===================== planer: does a plant suit the place? (PASST, pure) =====================
// Compares what a plant needs (an entry of the plant data: gplan_schema.js, frosthaerte_c, licht, boden { art, ph, feuchte }, bluete { monate, spaetfrost }) with what the
// place gives, reason by reason, and says so in German. Rules and where they come from: docs/planer/klima.md
//   PASST.pflanze(art, { klima, boden, licht }) → { passt: 'ja' | 'knapp' | 'nein', warum, gruende: [{ was, passt, text }] }
//       art: the plant's entry, or its id once PASST.dazu knew it     klima: KLIMA (klima.js)     boden: { art, ph, quelle, kalk, nass }     licht: 'sonne' | 'halbschatten' | 'schatten' or hours of sun a day
//       what is missing is left out: without a climate nothing is said about frost.   was: frost, sommer, bluete, licht, boden, ph, wasser, hitze
//   PASST.liste(arten, { klima, boden, licht }, { nur }) → [{ id, name, art, passt, warum, gruende, pflanze }], what suits first      nur: 'ja' | 'knapp' (and better)
//   PASST.licht(hours) → 'sonne' …      PASST.dazu(arten, mehr)  remember these entries; mehr: { id: { trocken, hitze, giftig … } } goes into them
import { KLIMA } from './klima.js';
import { T } from '../grund_text.js';
export const PASST = (() => {
  const zahl = Number.isFinite,
    RANG = { ja: 0, knapp: 1, nein: 2 },
    LICHT = ['schatten', 'halbschatten', 'sonne'],
    HIER = { sonne: 'Sonne', halbschatten: 'Halbschatten', schatten: 'Schatten' },
    grad = v => String(Math.round(v)).replace('-', '−') + ' °C',
    komma = v => String(v).replace('.', ',');
  const kennt = new Map();
  function dazu(arten, mehr = {}) {
    for (const p of arten) kennt.set(p.id, { ...p, ...(mehr[p.id] || {}) });
  }
  // six hours and more in summer are full sun, under three it is shade
  const licht = h => (h >= 6 ? 'sonne' : h >= 3 ? 'halbschatten' : 'schatten');
  // sown again every year or two: the winter does not matter, the summer does
  const kurz = p => p.form === 'einjaehrig' || p.lebensdauer_j <= 2;

  // ---------------- one reason each: { passt, text }, or null when nothing can be said ----------------
  function frost(p, k) {
    if (kurz(p) || !zahl(p.frosthaerte_c) || !zahl(k.tmin)) return null;
    const luft = k.tmin - p.frosthaerte_c,
      w = { hart: grad(p.frosthaerte_c), hier: grad(k.tmin) };
    if (luft >= 3) return { passt: 'ja', kurz: T('winterhart bis {hart}', w) };
    const klein = p.kuebel || (p.schicht !== 'baum' && p.schicht !== 'kleinbaum'); // (an olive, a lemon: small trees that live in a tub for decades)
    if (luft >= -3)
      return { passt: 'knapp', text: T('Verträgt nur bis {hart}, hier werden es im Winter {hier}: geschützter Platz und Winterschutz.', w) }; // prettier-ignore
    return {
      passt: 'nein',
      text: klein
        ? T(
            'Verträgt nur bis {hart}, hier werden es im Winter {hier}: besser im Topf, im Winter hell und kühl ins Haus.',
            w
          )
        : T('Verträgt nur bis {hart}, hier werden es im Winter {hier}.', w),
    };
  }
  const tage = KLIMA.frei,
    BODEN = 7; // days: on clear nights the ground freezes while the air two metres up does not (a guess, on the safe side)
  function sommer(p, k) {
    if (!kurz(p) || !k.frostfrei) return null;
    if (!(p.frosthaerte_c >= -2)) return { passt: 'ja', kurz: T('verträgt leichten Frost') };
    const n = tage(k),
      ab = KLIMA.wort(KLIMA.datum(KLIMA.tag(k.spaet || k.frostfrei[0]) + BODEN));
    if (n >= 155) return { passt: 'ja', kurz: T('darf ab dem {tag} hinaus', { tag: ab }) };
    return { passt: 'knapp', text: T('Nur {n} Tage ohne Frost: vorziehen und ab dem {tag} pflanzen, am besten ins Gewächshaus.', { n, tag: ab }) }; // prettier-ignore
  }
  // on the average the last frost comes after the twentieth of the month it blossoms in („hoch“), or in the month after („mittel“; hazel and cornel, in winter, are used to it)
  function bluete(p, k) {
    const b = p.bluete;
    if (kurz(p) || !b || !b.monate || !k.frostfrei || !(b.spaetfrost in { hoch: 1, mittel: 1 })) return null;
    const m = b.monate[0],
      grenze = KLIMA.tag(String(m).padStart(2, '0') + '-01') + (b.spaetfrost === 'hoch' ? 20 : 36);
    if (m > 6 || m < (b.spaetfrost === 'hoch' ? 3 : 4) || KLIMA.tag(KLIMA.nord(k).frostfrei[0]) <= grenze) return null;
    return { passt: 'knapp', text: T('Die Blüte im {monat} kann hier erfrieren: an eine warme Hauswand setzen oder bei Frost abdecken.', { monat: KLIMA.monat(KLIMA.sued(k) ? ((m + 5) % 12) + 1 : m) }) }; // prettier-ignore
  }
  function hell(p, l) {
    if (!Array.isArray(p.licht) || !p.licht.length) return null;
    const hier = LICHT.indexOf(l),
      will = p.licht.map(x => LICHT.indexOf(x)),
      d = Math.min(...will.map(x => Math.abs(x - hier)));
    if (d === 0) return { passt: 'ja', licht: l };
    const dunkel = Math.min(...will) > hier,
      w = { will: T(HIER[LICHT[dunkel ? Math.min(...will) : Math.max(...will)]]), hier: T(HIER[l]) };
    if (d === 1)
      return dunkel
        ? { passt: 'knapp', text: T('Braucht {will}, hier ist {hier}: wächst, blüht und trägt aber weniger.', w) }
        : { passt: 'knapp', text: T('Mag es schattiger ({will}): in der Sonne viel gießen.', w) };
    return dunkel
      ? { passt: 'nein', text: T('Braucht {will}, hier ist {hier}.', w) }
      : { passt: 'nein', text: T('Braucht {will} und verträgt keine volle Sonne.', w) };
  }
  // light to heavy; what the four soils of a place are on the same scale
  const SCHWER = { sand: 0, lehmsand: 1, lehm: 2, tonlehm: 3, ton: 4 },
    HAT = { sand: 0.4, lehm: 2, schluff: 2.2, ton: 3.6 },
    DEIN = { sand: 'Sandboden', lehm: 'Lehmboden', schluff: 'Schluffboden', ton: 'Tonboden' };
  function erde(p, b) {
    const will = ((p.boden && p.boden.art) || []).map(a => SCHWER[a]).filter(zahl),
      hier = HAT[b.art];
    if (!will.length || !zahl(hier)) return null;
    const d = Math.min(...will.map(x => Math.abs(x - hier)));
    if (d <= 0.75) return { passt: 'ja', boden: T(DEIN[b.art]) };
    if (Math.max(...will) < hier)
      return { passt: 'knapp', text: d > 2 ? T('Will leichten, durchlässigen Boden: am besten ein Hochbeet mit viel Sand.') : T('Will leichteren Boden: groben Sand und Kompost einarbeiten.') }; // prettier-ignore
    return {
      passt: 'knapp',
      text: T('Will schwereren Boden: viel Kompost einarbeiten, mulchen und im Sommer gießen.'),
    };
  }
  function saeure(p, b) {
    const will = p.boden && p.boden.ph;
    if (!Array.isArray(will)) return null;
    const [von, bis] = will,
      w = { von: komma(von), bis: komma(bis), hier: komma(b.ph) };
    // (lime keeps a soil at pH 7 and above; how much of it there is the soil map does not say)
    if (!zahl(b.ph) && b.kalk && bis <= 6.5)
      return { passt: 'knapp', text: bis <= 5.5 ? T('Braucht sauren Boden (pH {von} bis {bis}), hier ist er kalkhaltig: nur im Moorbeet oder Kübel.', w) : T('Mag es saurer (pH {von} bis {bis}), hier ist der Boden kalkhaltig: keinen Kalk geben, mit Laubkompost mulchen.', w) }; // prettier-ignore
    if (!zahl(b.ph))
      return bis <= 5.5 ? { passt: 'knapp', text: T('Braucht sauren Boden (pH {von} bis {bis}): Moorbeet oder Kübel mit Rhododendronerde.', w) } : null; // prettier-ignore
    const sauer = b.ph > bis,
      d = sauer ? b.ph - bis : von - b.ph;
    if (d <= 0.5) return { passt: 'ja' }; // tests and tables are no finer than that
    // lime makes a soil less sour within a few years, but nothing makes it sour for good
    if (d >= (sauer ? 1 : 2) + (b.quelle === 'SoilGrids' ? 0.6 : 0))
      return { passt: 'nein', text: sauer ? T('Braucht sauren Boden (pH {von} bis {bis}), hier ist er bei {hier}: nur im Moorbeet oder Kübel.', w) : T('Braucht pH {von} bis {bis}, dein Boden ist mit {hier} viel zu sauer.', w) }; // prettier-ignore
    return { passt: 'knapp', text: sauer ? T('Mag es saurer (pH {von} bis {bis}, hier {hier}): keinen Kalk geben, mit Laubkompost mulchen.', w) : T('Mag weniger sauren Boden (pH {von} bis {bis}, hier {hier}): Gartenkalk geben.', w) }; // prettier-ignore
  }
  // rain from May to August and what the soil keeps of it: 0 dry, 1 fresh; 2 damp only where much rain meets clay, elsewhere it runs off
  const NASS = { trocken: 0, frisch: 1, feucht: 2, nass: 3 },
    HAELT = { sand: -60, lehm: 0, schluff: 20, ton: 20 };
  function feucht(k, b) {
    const mm =
      KLIMA.nord(k)
        .regen.slice(4, 8)
        .reduce((a, c) => a + c, 0) + ((b && HAELT[b.art]) || 0);
    return mm < 230 ? 0 : mm > 400 && b && b.art === 'ton' ? 2 : 1;
  }
  function wasser(p, k, b) {
    const will = ((p.boden && p.boden.feuchte) || []).map(f => NASS[f]).filter(zahl);
    if (!will.length) return null;
    // the ground itself is wet, says the soil map: whoever likes it so is at home there, whoever wants it dry stands higher
    if (b && b.nass) {
      const nein = p.boden.staunaesse === 'nein';
      if (nein && will.includes(0) && Math.max(...will) < 2)
        return { passt: 'knapp', text: T('Verträgt keine Nässe: ins Hochbeet oder auf einen Hügel setzen.') };
      return { passt: 'ja', senke: nein };
    }
    if (!k.regen) return null;
    const hier = feucht(k, b),
      zu = Math.min(...will) - hier;
    if (zu >= 2 || (p.trocken === 0 && hier === 0))
      return { passt: 'knapp', text: T('Will es feucht, hier ist der Sommer trocken: oft gießen.') };
    if (Math.min(...will) >= 2)
      return { passt: 'knapp', text: T('Will nassen Boden: an einen Teich oder Bach, sonst viel gießen.') };
    if (hier > Math.max(...will) && (hier === 1 || p.boden.staunaesse === 'nein'))
      return { passt: 'knapp', text: T('Will es trocken: auf Kies oder ins Hochbeet, damit das Wasser abläuft.') };
    return { passt: 'ja', durst: zu >= 1 };
  }
  const hitze = (p, k) => (p.hitze === 0 && k.heiss >= 12 ? { passt: 'knapp', text: T('Leidet in heißen Sommern: nicht an eine Südwand setzen und gießen.') } : null); // prettier-ignore

  // ---------------- all together ----------------
  function pflanze(art, { klima, boden, licht: l } = {}) {
    const p = typeof art === 'string' ? kennt.get(art) : art;
    if (!p || typeof p !== 'object') throw new TypeError('PASST: unbekannte Pflanze ' + art);
    const G = {},
      gib = (was, g) => g && (G[was] = g);
    if (klima) {
      gib('frost', frost(p, klima));
      gib('sommer', sommer(p, klima));
      gib('bluete', bluete(p, klima));
    }
    if (l !== undefined && l !== null) gib('licht', hell(p, zahl(l) ? licht(l) : l));
    if (boden) {
      gib('boden', erde(p, boden));
      gib('ph', saeure(p, boden));
    }
    if (klima) {
      gib('wasser', wasser(p, klima, boden));
      gib('hitze', hitze(p, klima));
    }
    const alle = Object.entries(G),
      passt = alle.reduce((a, [, g]) => (RANG[g.passt] > RANG[a] ? g.passt : a), 'ja');
    let warum;
    if (!alle.length) warum = T('Zu diesem Platz fehlen noch Angaben.');
    else if (passt === 'ja') {
      // „Winterhart bis −30 °C, mag Lehmboden und Sonne.“
      const mag = [G.boden && G.boden.boden, G.licht && T(HIER[G.licht.licht])].filter(Boolean),
        teile = [G.frost && G.frost.kurz, G.sommer && G.sommer.kurz, mag.length && T('passt zu {was}', { was: mag.join(' ' + T('und') + ' ') })].filter(Boolean), // prettier-ignore
        s = teile.join(', ') || T('passt hierher');
      warum =
        s[0].toUpperCase() +
        s.slice(1) +
        '.' +
        (G.wasser && G.wasser.durst ? ' ' + T('In trockenen Sommern gießen.') : '') +
        (G.wasser && G.wasser.senke ? ' ' + T('Nicht in eine Senke setzen, in der Wasser steht.') : '');
    } else
      warum = alle
        .filter(([, g]) => g.passt === passt)
        .slice(0, 2)
        .map(([, g]) => g.text)
        .join(' ');
    return { passt, warum, gruende: alle.map(([was, g]) => ({ was, passt: g.passt, text: g.text || '' })) };
  }
  function liste(arten, umstaende, { nur } = {}) {
    const L = arten.map(a => {
      const p = typeof a === 'string' ? kennt.get(a) : a;
      return {
        id: p.id,
        name: p.sorte ? `${p.name} ${p.sorte}` : p.name,
        art: p.art,
        ...pflanze(p, umstaende),
        pflanze: p,
      };
    });
    const knapp = r => r.gruende.filter(g => g.passt !== 'ja').length;
    return L.filter(r => !nur || RANG[r.passt] <= RANG[nur]).sort(
      (a, b) => RANG[a.passt] - RANG[b.passt] || knapp(a) - knapp(b) || a.name.localeCompare(b.name, 'de')
    );
  }
  return { pflanze, liste, licht, dazu, kennt };
})();
