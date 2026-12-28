// ===================== planer: what a garden plan has to ask for in a protected area (SCHUTZREIN, pure) =====================
// The areas come with the packet (grund/karte/schutz.js). Where the whole property lies in one, the plan gets one hint, as soon as something is planned that needs leave there; where
// only a part does, each thing that stands in it. The law is federal and only a frame: what exactly holds stands in the ordinance of each area, so the hint says whom to ask.
//   SCHUTZREIN.rat([{ id, typ, x, y, az, B }], SCHUTZ.lies(schutz), { platz: is it about things in their place? }) → hints as gbau/gb_regeln.js gives them, k 'schutzgebiet' | 'hochwasser' | 'wasserschutz'
//   SCHUTZREIN.linie(gebiet, border) → { wege: [[x, y] …] …, schild: { x, y, nx, ny } | null }: its edge inside the property, and where its name goes (n: to the protected side)
//   SCHUTZREIN.plan([things], BPLAN.lies(bplan), { platz }) → at most one hint, k 'bplan'
//   SCHUTZREIN.ergaenze(hints, schutz, land) → the same; the word on the building permit says so where the map does not know the landscape protection areas of that state
import { GBFORM } from '../../gbau/gb_form.js';
import { GBKAT } from '../../gbau/gb_katalog.js';
import { GBREGELN } from '../../gbau/gb_regeln.js';
import { T } from '../grund_text.js';
import { BPLAN } from '../karte/bplan.js';
import { LAND } from '../karte/laender.js';
import { SCHUTZ } from '../karte/schutz.js';
export const SCHUTZREIN = (() => {
  // what a planned thing is to an authority: 'bau' | 'zaun' | 'hecke' | 'boden' (earthworks, ponds) | 'wasser' (wells, waste water) | '' (nobody asks about a bed or a bench)
  const BAU = new Set(['Häuser', 'Sauna', 'Glashäuser', 'Offene Bauten', 'Anbauten']);
  function was({ typ }) {
    const g = (GBKAT.typ(typ) || {}).gruppe;
    if (/^vs-(brunnen|toilette|schilfbeet|erdtank)$/.test(typ)) return 'wasser';
    if (BAU.has(g) || typ === 'baumhaus') return 'bau';
    if (g === 'Hecken und Zäune') return /hecke/.test(typ) ? 'hecke' : 'zaun';
    return g === 'Gelände' || /^(teich|wasserlauf|staustufe)/.test(typ) ? 'boden' : '';
  }
  const FRAGT = {
    lsg: ['bau', 'zaun', 'boden', 'wasser'],
    ffh: ['bau', 'boden', 'wasser'],
    spa: ['bau', 'boden', 'wasser'],
    usg: ['bau', 'zaun', 'hecke', 'boden'], // (whatever holds the water up, and every change of the ground: § 78a (1) WHG)
    wsg: ['bau', 'wasser'],
    hqs: ['wasser'],
  };
  const { WASSER } = SCHUTZ;
  const betrifft = (g, it) => (g.streng && !WASSER.has(g.art) ? true : [...FRAGT[g.art], ...(g.art === 'wsg' && g.streng ? ['boden'] : [])].includes(was(it))); // prettier-ignore
  const steht = (g, it) => [[it.x, it.y], ...GBREGELN.grundriss(it, it.B)].some(([x, y]) => SCHUTZ.drin(g, x, y));

  function grund(g, mehr) {
    const warum =
      g.art === 'usg'
        ? T('Was das Wasser aufhält oder den Boden verändert, ist in Überschwemmungsgebieten untersagt (§§ 78 und 78a Wasserhaushaltsgesetz). Ausnahmen erlaubt die untere Wasserbehörde.') // prettier-ignore
        : WASSER.has(g.art)
        ? T('Was dort verboten oder nur mit Genehmigung erlaubt ist, legt die Verordnung des Gebiets fest (§ 52 Wasserhaushaltsgesetz). Auskunft gibt die untere Wasserbehörde.') // prettier-ignore
        : g.streng
          ? T('So steht es im Bundesnaturschutzgesetz (§§ 23 bis 29). Was genau gilt, legt die Verordnung des Gebiets fest. Auskunft gibt die untere Naturschutzbehörde.') // prettier-ignore
          : g.art === 'lsg'
            ? T('Verboten ist dort, was den Charakter des Gebiets verändert (§ 26 Bundesnaturschutzgesetz). Was genau gilt, legt die Verordnung des Gebiets fest. Auskunft gibt die untere Naturschutzbehörde.') // prettier-ignore
            : T('Verboten ist, was die geschützten Arten und Lebensräume erheblich beeinträchtigt (§ 33 Bundesnaturschutzgesetz). Auskunft gibt die untere Naturschutzbehörde.'); // prettier-ignore
    return [warum, ...SCHUTZ.auch(mehr), T('Aus einer amtlichen Karte, kein Bescheid.')].join(' ');
  }
  function plan(g) {
    const im = SCHUTZ.im(g);
    if (g.art === 'usg') return T('Das Grundstück liegt {im}: Bauten, Mauern, Hecken und Erdarbeiten sind dort ohne Erlaubnis verboten.', { im }); // prettier-ignore
    if (g.art === 'hqs') return T('Das Grundstück liegt {im}: Frag vor einem Brunnen bei der Wasserbehörde.', { im });
    if (g.art === 'wsg')
      return g.streng
        ? T('Das Grundstück liegt {im}: Bauten, Brunnen und Erdarbeiten sind dort meist verboten.', { im })
        : T('Das Grundstück liegt {im}: Frag vor Bauten, Brunnen und Toiletten bei der Wasserbehörde.', { im });
    if (g.streng) return T('Das Grundstück liegt {im}: Dort ist verboten, was das Gebiet verändert.', { im });
    return g.art === 'lsg'
      ? T('Das Grundstück liegt {im}: Für Bauten, Zäune und Erdarbeiten braucht es dort oft eine Erlaubnis.', { im })
      : T('Das Grundstück liegt {im}: Frag vor Bauten, Teichen und Erdarbeiten bei der Naturschutzbehörde.', { im });
  }
  function ding(g, name) {
    const w = { name, im: SCHUTZ.im(g) };
    if (g.art === 'usg') return T('{name}: Steht {im}, dort ist das ohne Erlaubnis verboten.', w);
    return g.streng
      ? T('{name}: Steht {im}, dort ist das meist verboten.', w)
      : T('{name}: Steht {im}, dort braucht es dafür oft eine Erlaubnis.', w);
  }

  function rat(dinge, G, { platz = true } = {}) {
    const L = [];
    for (const [k, GG] of [
      ['schutzgebiet', G.filter(g => !WASSER.has(g.art))],
      ['hochwasser', G.filter(g => g.art === 'usg')],
      ['wasserschutz', G.filter(g => g.art === 'wsg' || g.art === 'hqs')],
    ]) {
      // prettier-ignore
      // the whole property: the strictest area that minds anything of the plan speaks for all
      const ganz = GG.filter(g => !g.flaechen),
        g = ganz.find(q => dinge.some(it => betrifft(q, it)));
      if (g) L.push({ id: null, lvl: g.streng ? 'warn' : 'hint', k, text: plan(g), grund: grund(g, k === 'schutzgebiet' ? ganz.filter(q => q !== g) : []) }); // prettier-ignore
      // a part of it: what stands there (unless that has been said for all of it already)
      if (!platz || (g && g.streng)) continue;
      for (const it of dinge) {
        const t = GG.find(q => q.flaechen && (!g || q.streng) && betrifft(q, it) && steht(q, it));
        if (t) L.push({ id: it.id, lvl: t.streng ? 'warn' : 'hint', k, kurz: SCHUTZ.kurz(t), text: ding(t, it.B.facts.name || it.typ), grund: grund(t, []) }); // prettier-ignore
      }
    }
    return L;
  }
  // the development plans that hold there (BPLAN.lies): said once, as soon as something is planned that such a plan may order, and where it covers but a part, in that part. What it
  // orders stands in it alone, so no place is better or worse for it: asked without a site the hint comes as well, and the place finder (gbau/gb_zonen.js) takes it for nothing new
  function plan0(dinge, P, { platz = true } = {}) {
    const D = dinge.filter(it => ['bau', 'zaun', 'hecke', 'boden'].includes(was(it))),
      trifft = q => D.some(it => !q.flaechen || !platz || steht(q, it)),
      p = P.find(q => !q.neu && trifft(q)) || P.find(trifft);
    if (!p) return [];
    const w = { was: p.neu ? BPLAN.wort(p) : BPLAN.titel(p) },
      [l] = BPLAN.links(p);
    return [
      {
        ...(l && { link: { wort: l.wort, url: l.link, ...(l.wo && { wo: l.wo }) } }),
        id: null,
        lvl: 'hint',
        k: 'bplan',
        text: p.neu ? T('{was}: Kann bald für das Grundstück gelten, frag vor dem Bauen beim Bauamt.', w) : p.flaechen ? T('Für einen Teil des Grundstücks gilt: {was}. Sieh vor dem Bauen hinein.', w) : T('Für das Grundstück gilt: {was}. Sieh vor dem Bauen hinein.', w), // prettier-ignore
        grund: BPLAN.istPlan(p)
          ? T('Ein Bebauungsplan kann festlegen, wo Gebäude stehen dürfen, wie hoch Zäune sind und was gepflanzt werden muss (§ 9 Baugesetzbuch). Unsere Karte kennt nur seinen Umriss, was genau gilt, steht im Plan. Auskunft gibt das Bauamt.') // prettier-ignore
          : T('Unsere Karte kennt nur den Umriss der Satzung, was genau gilt, steht in ihrem Text. Auskunft gibt das Bauamt.'), // prettier-ignore
      },
    ];
  }
  function ergaenze(L, schutz, land) {
    if (!schutz || !SCHUTZ.fehlt(land, schutz).includes('lsg')) return L;
    return L.map(w => (w.k === 'aussenbereich' ? { ...w, grund: `${w.grund} ${T('Landschaftsschutzgebiete kennt unsere Karte {wo} nicht: Frag auch danach.', { wo: LAND.IN[land] })}` } : w)); // prettier-ignore
  }

  // ---------------- its line ----------------
  // the edge of an area as far as it runs through the property P, and a place for its name: half way along the longest piece, n to the side that is protected
  function linie(g, P) {
    const wege = [];
    for (const { umriss, loecher } of g.flaechen || [])
      for (const R of [umriss, ...loecher]) {
        const Q = R.flatMap((p, i) => {
            const q = R[(i + 1) % R.length],
              n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.5));
            return Array.from({ length: n }, (_, k) => [
              p[0] + ((q[0] - p[0]) * k) / n,
              p[1] + ((q[1] - p[1]) * k) / n,
            ]);
          }),
          drin = Q.map(p => GBFORM.abstand(P, ...p) > 0.1),
          raus = drin.indexOf(false);
        if (raus < 0) wege.push([...Q, Q[0]]);
        else
          for (let k = 1, L = null; k <= Q.length; k++) {
            const i = (raus + k) % Q.length;
            if (drin[i]) L ? L.push(Q[i]) : wege.push((L = [Q[i]]));
            else L = null;
          }
      }
    const lang = wege.map(L => [GBFORM.laenge(L), L]).filter(q => q[0] > 1).sort((a, b) => b[0] - a[0]); // prettier-ignore
    if (!lang.length) return { wege: [], schild: null };
    const L = lang[0][1],
      m = L.length >> 1,
      [a, b] = [L[Math.max(0, m - 6)], L[Math.min(L.length - 1, m + 6)]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      [x, y] = L[m],
      [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
      s = SCHUTZ.drin(g, x + nx, y + ny) ? 1 : -1;
    return { wege: lang.map(q => GBFORM.duenn(q[1], 0.05)), schild: { x, y, nx: nx * s, ny: ny * s } };
  }
  return { rat, plan: plan0, ergaenze, linie };
})();
