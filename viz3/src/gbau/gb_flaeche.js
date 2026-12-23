// ===================== natur-flaechen 3: beds and meadows with a natural outline (GBFLAECHE, pure) =====================
// Falko, 22.12.2026: „auch die sonstigen Teile wie Beete, Blumenwiesen und so weiter … organisch vorbereitet“. Types with a free form
// (frei: 'flaeche', o.f – gb_form.js): the soil, its edging and what lies on it are those of the ways (gb_weg.js belag, rand), what grows in it comes
// from the rules of gb_pflanzung.js and is built plant by plant in gb_gruen.js. The first card of a type stands in the garden with one click: every
// type has an outline of its own (form).
//   GBFLAECHE.SORTEN      { typen, klein } for gb_mehr_formen.js
//   GBFLAECHE.boden(D)    how high a bed's soil stands d metres inside its outline (a bed is never flat: it is filled up and settles at the edge)
import { GBFORM } from './gb_form.js';
import { GBHUEGEL } from './gb_huegel.js';
import { GBPFLANZUNG } from './gb_pflanzung.js';
import { GBWEG } from './gb_weg.js';
import { GPKUECHE } from '../gplan/gp_ernte_arten.js'; // natur-ernte: the kitchen garden
export const GBFLAECHE = (() => {
  const { rnd } = GBFORM,
    { min, max, round, hypot } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = (a, b, v) => {
      const t = clamp((v - a) / (b - a || 1e-9), 0, 1);
      return t * t * (3 - 2 * t);
    },
    r1 = v => Math.round(v * 10) / 10,
    r2 = v => Math.round(v * 100) / 100;
  // the seed of a thing: its first point – the kinds stay while the rest of the outline is being drawn
  const saat = f => Math.abs(round(f.p[0][0] * 7.3) * 31 + round(f.p[0][1] * 5.9) * 17) % 997;
  const boden = D => {
    const h = min(0.13, 0.04 + D * 0.08);
    return d => (d <= 0 ? 0 : h * glatt(0, min(0.9, D), d));
  };
  // what was laid flat (gb_weg.js belag: soil, loose chips, blades) follows the bed's curve; the soil under and close to the plants is darker
  function woelbe(K, n0, P, hoch, pfl) {
    for (let j = n0; j < K.P.length; j++) {
      const t = K.P[j];
      if (t.t !== 'netz') continue;
      const n = t.pos.length / 3;
      for (let i = 0; i < n; i++) {
        const x = t.pos[i * 3],
          y = t.pos[i * 3 + 1],
          d = GBFORM.abstand(P, x, y);
        t.pos[i * 3 + 2] += hoch(d);
        if (!t.f || !pfl) continue;
        let s = 0;
        for (const p of pfl) {
          const q = hypot(p.x - x, p.y - y);
          if (q < 0.62) s += (1 - q / 0.62) * 0.55;
        }
        const f = 1 - 0.55 * min(1, s);
        t.f[i * 4] *= f;
        t.f[i * 4 + 1] *= f;
        t.f[i * 4 + 2] *= f;
      }
    }
  }
  const zaehle = pfl => {
    const z = {};
    for (const p of pfl) z[p.art] = (z[p.art] || 0) + 1;
    return z;
  };

  const PFLANZUNG = [
    { id: 'stauden', name: 'Stauden', text: 'blüht von Mai bis Oktober, in Gruppen gepflanzt' },
    { id: 'praerie', name: 'Präriebeet', text: 'Gräser und Sonnenhut, luftig, kaum Pflege' },
    // natur-ernte: vegetables and herbs to harvest (gplan/gp_ernte_arten.js garten)
    { id: 'gemuese', name: 'Küchengarten', text: 'Tomaten, Bohnen, Salat, Möhren und Kräuter in Reihen, zum Ernten' },
    { id: 'leer', name: 'leer', text: 'gemulcht, zum selbst Bepflanzen' },
  ];
  function beet(K, T0, o, B) {
    const P = GBFORM.umriss(o.f),
      k = saat(o.f),
      A = GBFORM.inhalt(P),
      U = GBFORM.laenge(P, true),
      leer = o.pflanzung === 'leer',
      kueche = o.pflanzung === 'gemuese', // natur-ernte
      Q = leer
        ? { pflanzen: [], D: max(0.35, ...GBFORM.streu(P, 0.25, 1).map(q => GBFORM.abstand(P, q[0], q[1]))) }
        : kueche
          ? GPKUECHE.garten(P, { k, abstand: GBFORM.abstand })
          : GBPFLANZUNG.beet(P, o.pflanzung, { k }),
      hoch = boden(Q.D || 0.5),
      n0 = K.P.length;
    GBWEG.belag(K, P, 'mulch', { rand: o.rand, k, zelle: 0.32, lose: 0.55, gras: o.rand === 'weich' ? 0.9 : 0.5 });
    woelbe(K, n0, P, hoch, Q.pflanzen);
    GBWEG.rand(K, P, o.rand, { zu: true, k, aussen: aussen(P) });
    GBWEG.randListe(K, U, o.rand);
    K.fl('Garten', 'Mulch oder Häcksel, 5 cm', r2(A * 0.05), 'm³');
    if (Q.pflanzen.length) {
      K.P.push({
        t: 'gruen',
        m: 'gruen',
        ph: 0,
        kueche, // natur-ernte
        c: [0, 0, 0.3],
        r: hypot(o.w, o.d) / 2,
        // a large bed takes fewer leaves to the plant: about 60 000 triangles, whatever its size
        fein: clamp(Math.sqrt(95 / Q.pflanzen.length), 0.4, 1),
        liste: Q.pflanzen.map(p => ({ art: p.art, x: p.x, y: p.y, z: 0.03 + hoch(p.d), h: p.h, k: p.k })),
      });
      if (kueche) K.fl('Garten', 'Jungpflanzen und Saatgut fürs Gemüse', Q.pflanzen.length, 'Stück');
      else K.fl('Garten', 'Stauden im 9-cm-Topf (6 bis 8 je m²)', Q.pflanzen.length, 'Stück');
      B.info = { pflanzen: Q.pflanzen.length, arten: zaehle(Q.pflanzen) };
    }
    B.drape = true;
    B.top = leer ? 0.15 : 1.2;
    return B;
  }
  // which side of a closed line is the outer one: 1 its left
  function aussen(P) {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s > 0 ? -1 : 1;
  }

  const WIESEN = [
    { id: 'bunt', name: 'bunt', text: 'Margerite, Kornblume, Mohn, Schafgarbe, Glockenblume, Klee' },
    { id: 'margerite', name: 'Margeriten', text: 'weiß und gelb im Juni, dazwischen Glockenblumen' },
    { id: 'mohn', name: 'Mohn und Kornblume', text: 'rot und blau wie am Feldrand' },
    { id: 'hoch', name: 'hohes Gras', text: 'Rispen und Dolden, für Falter und Igel' },
  ];
  // what the vegetation template lets grow there (bewuchs/bw_phaeno.js 31): the sward of a poor hay meadow without the flowers it draws elsewhere
  const KLASSE = 31,
    SCHNITT = [196, 268]; // … and is cut on the same days
  function wiese(K, T0, o, B) {
    const P = GBFORM.umriss(o.f),
      k = saat(o.f),
      A = GBFORM.inhalt(P),
      Q = GBPFLANZUNG.wiese(P, o.wiese, { k });
    K.P.push({
      t: 'gruen',
      m: 'gruen',
      ph: 0,
      c: [0, 0, 0.3],
      r: hypot(o.w, o.d) / 2,
      schnitt: SCHNITT,
      liste: [...Q.boden, ...Q.pflanzen].map(p => ({ art: p.art, x: p.x, y: p.y, z: 0, h: p.h, k: p.k })),
    });
    K.fl('Garten', 'Blumenwiesen-Saatgut aus der Region (4 g je m²)', r1(A));
    B.drape = true;
    B.bareForm = []; // the sward stays – as a meadow
    B.klasse = KLASSE;
    B.top = 0.7;
    B.info = { pflanzen: Q.pflanzen.length, arten: zaehle(Q.pflanzen) };
    return B;
  }

  // ---------------- a gentle mound (gb_huegel.js): the lawn itself rises; what covers it lies on it ----------------
  const DECKEN = [
    { id: 'rasen', name: 'Rasen', text: 'der Rasen läuft ohne Kante darüber' },
    { id: 'wiese', name: 'Blumenwiese', text: 'oben hohe Gräser, Margeriten, Mohn' },
    { id: 'beet', name: 'Stauden', text: 'rundum bepflanzt, das Hohe oben' },
  ];
  const HNAME = { rasen: 'Rasenhügel', wiese: 'Blütenhügel', beet: 'Staudenhügel' };
  function huegel(K, T0, o, B) {
    const P = GBFORM.umriss(o.f),
      F = GBHUEGEL.feld(o.f, o.h),
      N = GBFORM.netz(P, 0.4, 0.2),
      A = GBFORM.inhalt(P);
    K.P.push({
      t: 'haut',
      m: 'hg_haut',
      ph: 0,
      c: [0, 0, 0],
      r: hypot(o.w, o.d) / 2,
      pos: N.pos,
      tri: N.tri,
      z: 0.003,
    });
    if (o.decke === 'beet') beet(K, T0, Object.assign({}, o, { pflanzung: 'stauden', rand: 'weich' }), B);
    else if (o.decke === 'wiese') wiese(K, T0, Object.assign({}, o, { wiese: 'bunt' }), B);
    else {
      K.fl('Garten', 'Rasensaat (Kräuter- oder Gebrauchsrasen, 25 g je m²)', r1(A));
      B.bareForm = [];
      B.klasse = 1;
    }
    K.fl('Garten', 'Hügelerde, in Lagen geschüttet und angetreten', r1(F.m3 * 1.1), 'm³');
    B.drape = true;
    B.name = HNAME[o.decke];
    B.top = max(o.h, F.hoch + (o.decke === 'rasen' ? 0.05 : 0.2));
    B.info = Object.assign(B.info || {}, { hoch: r2(F.hoch), m3: r1(F.m3), steil: r2(F.steil) });
    return B;
  }

  const wahl = (k, name, def, opt) => ({ k, name, def, opt });
  const RAENDER = GBWEG.RAENDER;
  // the outline a type has when nobody drew one: w × d, softly swinging (saat: another one of the same kind)
  const form =
    (k, wellig) =>
    (r, saat = 0) => ({ p: GBFORM.rund(r.w, r.d, k + saat, { wellig }), zu: true });
  const typen = (H, KLEIN) =>
    [
      {
        id: 'beet-frei',
        name: 'Blumenbeet',
        text: 'Beet in jeder Form: hohe Stauden in der Mitte, niedrige am Rand, in Gruppen gepflanzt, die ineinander laufen – es blüht von Mai bis Oktober.',
        w: 5.2,
        d: 2.8,
        k: 3,
        wellig: 0.13,
        lim: { w: [0.8, 40], d: [0.8, 40], h: [0.1, 0.1] },
        wahl: [wahl('pflanzung', 'Bepflanzung', 'stauden', PFLANZUNG), wahl('rand', 'Rand', 'weich', RAENDER)],
        karten: [
          {
            id: 'stauden',
            name: 'Staudenbeet',
            text: 'Rittersporn, Salbei, Margeriten, Frauenmantel – in Gruppen, hoch in der Mitte.',
            o: { pflanzung: 'stauden' },
          },
          {
            id: 'praerie',
            name: 'Präriebeet',
            text: 'Gräser, Sonnenhut, Schafgarbe – luftig, trocken, wenig Arbeit.',
            o: { pflanzung: 'praerie' },
          },
          {
            id: 'gemuese',
            name: 'Küchengarten',
            text: 'Tomaten am Stab, Bohnen, Salat, Möhren, Erdbeeren und Kräuter – hingehen und ernten.',
            o: { pflanzung: 'gemuese', rand: 'holz' },
          },
        ],
        zeichen: { fuell: '#6b5a45' },
      },
      {
        id: 'wiese-frei',
        name: 'Blumenwiese',
        text: 'Wiese in jeder Form mit Margeriten, Kornblumen, Mohn und Schafgarbe zwischen hohen Gräsern – zweimal im Jahr gemäht, voller Leben.',
        w: 7,
        d: 4.6,
        k: 5,
        wellig: 0.16,
        lim: { w: [1.5, 60], d: [1.5, 60], h: [0.1, 0.1] },
        wahl: [wahl('wiese', 'Blumen', 'bunt', WIESEN)],
        karten: WIESEN.map(e => ({
          id: e.id,
          name: { bunt: 'Blumenwiese', margerite: 'Margeritenwiese', mohn: 'Mohn und Kornblumen', hoch: 'Hohes Gras' }[
            e.id
          ],
          text: e.text,
          o: { wiese: e.id },
        })),
        zeichen: { fuell: '#a9cf7c' },
      },
      {
        id: 'huegel-frei',
        name: 'Sanfter Hügel',
        gruppe: 'Gelände',
        text: 'Flacher Erdhügel in jeder Form, ohne Kante aus dem Rasen heraus: man geht darüber, Bänke, Beete und Wege liegen darauf. Der Aushub vom Teich findet hier seinen Platz.',
        w: 6.6,
        d: 4.8,
        h: 0.55,
        k: 9,
        wellig: 0.14,
        lim: { w: [2, 40], d: [2, 40], h: [0.2, 1.2] },
        // (hoch: another word for its height, for those who set one from outside)
        passe(r, o) {
          if (!Number.isFinite(o.h) && Number.isFinite(o.hoch)) r.h = Math.round(clamp(o.hoch, 0.2, 1.2) * 20) / 20;
        },
        wahl: [wahl('decke', 'Darauf', 'rasen', DECKEN)],
        karten: DECKEN.map(e => ({ id: e.id, name: HNAME[e.id], text: e.text, o: { decke: e.id } })),
        zeichen: { fuell: '#8fb466' },
      },
    ].map(T => ({
      id: T.id,
      name: T.name,
      gruppe: T.gruppe || 'Flächen und Beete',
      kind: 'klein',
      fl: true,
      frei: 'flaeche',
      text: T.text,
      def: Object.assign(
        H({
          w: T.w,
          d: T.d,
          h: T.h || 0.1,
          dach: 'pergola',
          neig: 0,
          ueb: 0,
          farbe: 'natur',
          innen: T.id,
          regen: false,
        }),
        Object.fromEntries(T.wahl.map(e => [e.k, e.def]))
      ),
      gr: [],
      lim: T.lim,
      fest: KLEIN,
      wahl: T.wahl,
      karten: T.karten,
      zeichen: T.zeichen,
      passe: T.passe,
      form: form(T.k, T.wellig),
    }));
  // ---------------- the adviser's words (gb_regeln.js asks for them): [level, id, text, more] ----------------
  const de = v => String(r1(v)).replace('.', ',');
  function rat(typ, B, { schatten = [] } = {}) {
    const o = B.o,
      A = B.facts.grund,
      I = B.extra || {},
      out = [];
    if (typ === 'beet-frei') {
      const n = I.pflanzen || 0,
        sonnig = o.pflanzung === 'stauden' || o.pflanzung === 'praerie';
      if (sonnig && schatten.length)
        out.push([
          'hint',
          'beet-schatten',
          `Das Beet liegt unter ${schatten[0]} – die meisten dieser Stauden brauchen Sonne.`,
          'Vier Stunden Sonne am Tag sollten es sein. Unter Bäumen halten sich Storchschnabel, Frauenmantel, Purpurglöckchen, Funkien und Farne; Baumwurzeln nehmen dem Beet viel Wasser.',
        ]);
      if (n && o.pflanzung === 'gemuese')
        // natur-ernte
        out.push([
          'tipp',
          'kueche',
          `Küchengarten ${de(A)} m²: ${n} Pflanzen in ${Object.keys(I.arten).length} Arten, das Hohe hinten.`,
          'Möhren, Zwiebeln und Salat ab April, Tomaten, Bohnen und Zucchini erst nach den Eisheiligen Mitte Mai: auf 400 m friert es bis dahin. Im nächsten Jahr die Reihen tauschen, dann bleibt der Boden gesund. Die hohe Reihe gehört nach Norden, damit sie den Salat nicht beschattet.',
        ]);
      else if (n)
        out.push([
          'tipp',
          'stauden',
          `${B.facts.name} ${de(A)} m²: ${n} Pflanzen in ${Object.keys(I.arten).length} Arten, zu dreien, fünfen und siebenen gesetzt.`,
          'Im Oktober oder April pflanzen. Die Töpfe erst auslegen und von allen Seiten ansehen: Hohes in die Mitte, Niedriges an den Rand, nie in Reihen. Im ersten Sommer gießen, danach kommt das Beet allein zurecht; 5 cm Mulch sparen Wasser und Jäten. Die trockenen Stängel über den Winter stehen lassen – darin schlafen Wildbienen, an den Samen picken die Finken – und erst Ende Februar schneiden.',
        ]);
      else
        out.push([
          'tipp',
          'beet-leer',
          `Leeres Beet ${de(A)} m²: Platz für etwa ${round(A * 7)} Stauden.`,
          'Den Rasen abstechen und kopfüber einbauen, 5 cm Kompost darüber, mulchen. Pflanzen aus der Bibliothek hineinsetzen oder oben eine Bepflanzung wählen.',
        ]);
    } else if (typ === 'huegel-frei') {
      const h = Math.round(I.hoch * 100);
      if (o.h > I.hoch + 0.07)
        out.push([
          'hint',
          'huegel-schmal',
          `Für ${de(o.h)} m Höhe ist der Hügel zu schmal: so wird er ${h} cm hoch.`,
          'Steiler als 1 : 2 rutscht die Erde, und der Mäher kippt. Breiter ziehen, dann wächst er mit.',
        ]);
      if (schatten.length)
        out.push([
          'hint',
          'huegel-baum',
          `Der Hügel liegt unter ${schatten[0]}: Erde über den Wurzeln schadet dem Baum.`,
          'Schon 10 cm Auftrag nehmen den Wurzeln die Luft. Mit dem Fuß des Hügels außerhalb der Krone bleiben.',
        ]);
      out.push([
        'tipp',
        'huegel',
        `${B.facts.name} ${h} cm hoch: ${de(I.m3)} m³ Erde – etwa ${Math.round((I.m3 * 1000) / 70 / 5) * 5} Schubkarren.`,
        'Die Grasnarbe vorher abstechen und beiseitelegen, sonst verrottet sie darunter. Unten Aushub vom Teich, in Lagen von 20 cm antreten, oben 15 cm Mutterboden; er setzt sich im ersten Jahr um ein Zehntel. Flacher als 1 : 3 lässt er sich gut mähen. Das Wasser läuft an seinem Fuß zusammen – ihn nicht an eine Hauswand schieben.',
      ]);
    } else if (typ === 'wiese-frei')
      out.push([
        'tipp',
        'wiese',
        `Blumenwiese ${de(A)} m²: zweimal im Jahr mähen, Mitte Juli und Ende September, nicht düngen.`,
        'Das Heu ein paar Tage liegen lassen, damit die Samen ausfallen, dann abräumen – auf magerem Boden blüht es am reichsten. Die Grasnarbe vor der Saat abtragen oder fräsen, mit Sand mischen, im September oder April säen (4 g je m²) und andrücken. Im ersten Jahr kommen Mohn und Kornblume, ab dem zweiten die Margeriten. Ein gemähter Streifen ringsum zeigt: das ist gewollt.',
      ]);
    return out;
  }
  const SORTEN = { typen, klein: { 'beet-frei': beet, 'wiese-frei': wiese, 'huegel-frei': huegel }, ganz: {} };
  return { SORTEN, rat, boden, saat, aussen, woelbe, PFLANZUNG, WIESEN, zaehle, glatt, rnd };
})();
if (typeof window !== 'undefined') window.GBFLAECHE = GBFLAECHE;
