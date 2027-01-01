// ===================== planer: several things on one sheet (IDVIELE) =====================
// Whoever has gathered pictures does not want to carry each of them into a chat: four of them lie on one sheet, each under its number, one order goes with it, one answer comes back with a
// plan for every number (id_blatt.js). Measured on 1 January 2027 with nine photographs and Claude Sonnet, every sheet answered once: of four on a sheet each came out as well as alone, of
// six two were visibly poorer, of nine four (docs/planer/ideen-eigene-ki.md).
//   IDVIELE.text({ sprache, nummern, ringe })   what is asked for a sheet with these numbers; ringe: those of them where a ring marks what is meant
//   IDVIELE.teile(text, nummern)    the answer, taken apart: [{ nr, plan, ganz }]      nr: null when nobody can know      ganz: false: it broke off in this one, or is still being written
//   IDVIELE.fehlt(nummern, sprache) one sentence for the chat: these are missing
//   IDVIELE.blaetter(nummern)       → [[1, 2, 3, 4], [5, 6, 7]]: dealt out to sheets, as evenly as it goes
//   IDVIELE.anordnung([b / h …])    → { b, h, L: [{ x, y, b, h }] }: how the photographs lie on it, KOPF free above each for its number
// How a plan is written stands in one place only, id_auftrag.js: what is asked here is made out of that.
import { IDAUFTRAG } from './id_auftrag.js';
import { BAUPLAN } from './bau_plan.js';
export const IDVIELE = (() => {
  const welche = s => (String(s || 'de').slice(0, 2).toLowerCase() === 'de' ? 'de' : 'en'), // prettier-ignore
    VORN = {
      de: 'Bitte beschreibe die {n} Dinge auf diesem Blatt als JSON, wie unten beschrieben. Daraus baut sie mein Gartenplaner in 3D.',
      en: 'Please describe the {n} things on this sheet as JSON, as said below. My garden planner builds them in 3D from it.',
    };
  // ---------------- what is asked ----------------
  // (the photographs lie there as they are. What a program had cut out of them was shown in full colour before, the rest faded, and nobody kept to it: of one chair out of two, both came. And
  // leaves of a tree behind a roof that the cut had left in full colour grew on that roof, id_auftrag.js)
  const KOPF = (N, R) =>
    `You see numbered photos (${N.join(', ')}). Each shows a thing for a garden: what somebody would keep that photo for.${R.length ? ` A thin pink ring${R.length < N.length ? ` in ${R.join(', ')}` : ''} marks what is meant and is no part of it.` : ''} For each: Write the plan from which a program builds exactly this thing in 3D, whole, to be walked round: back, underside and inside too, with the care it would get alone. All that belongs to it is meant (legs, wheels, frame, roof, ropes, what stands in it), nothing that only shows behind, beside or under it (trees, a hedge, the terrace). Of a building find the corners and where its edges run to; openings are open, with a room behind. Dusk makes colours darker and bluer than they are.`;
  function text({ sprache = 'de', nummern, ringe = [] }) {
    let t = IDAUFTRAG.text({ sprache });
    const statt = (von, bis, neu) => {
      const i = t.indexOf(von),
        j = bis ? t.indexOf(bis, i) : i + von.length;
      if (i >= 0 && j >= 0) t = t.slice(0, i) + neu + t.slice(j + bis.length);
    };
    if (nummern.length > 1) statt('', '\n\n', VORN[welche(sprache)].replace('{n}', nummern.length) + '\n\n');
    // (all it says about one picture, however that is worded)
    statt('You see a photo', 'First think:', `${KOPF(nummern, ringe.filter(n => nummern.includes(n)))}\n\nFirst think, for each:`); // prettier-ignore
    statt('and nothing else:', '', `and nothing else, {${nummern.map(n => `"${n}":plan`).join(',')}}, each plan so:`);
    statt(',"cut":', 'in full colour', '');
    statt('one sentence in', '', 'in');
    statt('the hidden sides",', '', 'hidden sides","price":[from,to in euros, new in Germany],');
    statt('20 to 90 entries.', '', '20 to 60 entries each.');
    // (a shorter example: the whole of it has to stay a text, IDAUFTRAG.MAX)
    for (const [w, neu = ''] of [
      [',"e":{"kind":"soil","color":"#4a3a2c"}'],
      ['{"is":"box","at":[0,0.47,0],"size":[0.74,0.03,0.36],"mat":"e"},'],
      ['"groups":{},'],
      [',"worn":0.3'],
      ['Hinten mit denselben Brettern geschlossen.', 'Hinten wie vorn.'],
    ])
      // prettier-ignore
      statt(w, '', neu);
    return t;
  }
  const FEHLT = {
    de: ['Bitte schick noch die Bauanleitung für {n}, in derselben Form als JSON.', 'Nummer ', 'die Nummern ', ' und '],
    en: ['Please send the building plan for {n} too, in the same form as JSON.', 'number ', 'the numbers ', ' and '],
  };
  function fehlt(N, sprache = 'de') {
    const [satz, eine, mehr, und] = FEHLT[welche(sprache)];
    return satz.replace('{n}', N.length > 1 ? mehr + N.slice(0, -1).join(', ') + und + N[N.length - 1] : eine + N[0]); // prettier-ignore
  }

  // ---------------- what comes back ----------------
  // what of it is JSON, one piece after the other: { text, vor: the words before it, ganz: it is closed, fertig: so many plans in it are }      (a brace between marks is a word like others)
  const MARKEN = { '"': '"', '“': '”“', '”': '”“', '„': '“”' };
  function stuecke(t) {
    const L = [],
      S = [];
    let [war, von, fertig, zu] = [0, 0, 0, ''];
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (zu) {
        if (c === '\\') i++;
        else if (zu.includes(c)) zu = '';
      } else if (S.length && MARKEN[c]) zu = MARKEN[c];
      else if (c === '{' || c === '[') {
        if (!S.length) ((von = i), (fertig = 0));
        if (c === '[' && S.length && /parts["“”„']?\s*:\s*$/.test(t.slice(Math.max(0, i - 14), i))) S[S.length - 1] = 'plan'; // prettier-ignore
        S.push(c);
      } else if ((c === '}' || c === ']') && S.length) {
        if (S.pop() === 'plan' && !S.includes('plan')) fertig++;
        if (!S.length) (L.push({ text: t.slice(von, i + 1), vor: t.slice(war, von), ganz: true, fertig }), (war = i + 1)); // prettier-ignore
      }
    }
    if (S.length) L.push({ text: t.slice(von), vor: t.slice(war, von), ganz: false, fertig });
    return L;
  }
  // (under which number: a key, „Nr. 5“, a field of its own, or the line above it)
  const nummer = w => +((/^\D{0,12}(\d{1,3})\D{0,40}$/.exec(String(w ?? '')) || [])[1] || 0) || null;
  function ueber(t) {
    const z = t.replace(/json5?/gi, '').split('\n').filter(q => /\d/.test(q)).pop() || ''; // prettier-ignore
    return +((/^[\s#>*_-]*(?:[A-Za-zäöü]{2,8}\.?\s*)?#?(\d{1,3})\b/.exec(z) || [])[1] || 0) || null;
  }
  function plaene(o, nr = null) {
    if (!o || typeof o !== 'object') return [];
    if (Array.isArray(o)) return o.flatMap(q => plaene(q));
    const sein = nummer(o.nr ?? o.number ?? o.nummer ?? o.no ?? o.id) || nr;
    if (Array.isArray(o.parts)) return [{ nr: sein, plan: o, ganz: true }];
    if (o.plan && typeof o.plan === 'object') return plaene(o.plan, sein);
    return Object.entries(o).flatMap(([k, q]) => plaene(q, nummer(k)));
  }
  function teile(text, nummern = []) {
    const t = String(text || '').replace(/([{,]\s*)(\d{1,3})(?=\s*:)/g, '$1"$2"'),
      L = stuecke(t).flatMap(q => {
        const o = BAUPLAN.aus(q.text[0] === '[' ? `{"plans":${q.text}${q.ganz ? '}' : ''}` : q.text),
          P = plaene(o);
        if (P.length === 1 && P[0].plan === o) P[0].nr = P[0].nr || ueber(q.vor);
        if (!q.ganz && P.length > q.fertig) P[P.length - 1].ganz = false;
        return P;
      }),
      k = nummern.length;
    // (counted from one again)
    if (k && L.every(q => q.nr && q.nr <= k) && !L.some(q => nummern.includes(q.nr))) for (const q of L) q.nr = nummern[q.nr - 1]; // prettier-ignore
    // (without any: in their order, and one alone only where there is no other)
    const frei = nummern.filter(n => !L.some(q => q.nr === n));
    if (L.length > 1 || k === 1) for (const q of L) if (!q.nr) q.nr = frei.shift() ?? null;
    return L;
  }

  // ---------------- the sheets ----------------
  const JE = 4,
    GROSS = 2048, // (no chat looks at more of it)
    PUNKTE = 2.5e6,
    EINES = 1280, // (… and a picture kept here has 768)
    ZAHL = 60,
    RAND = 14;
  function blaetter(N) {
    const n = Math.ceil(N.length / JE),
      L = [];
    for (let i = 0, von = 0; i < n; i++) {
      const k = Math.ceil((N.length - von) / (n - i));
      L.push(N.slice(von, von + k));
      von += k;
    }
    return L;
  }
  // rows from the left to the right, each as broad as the sheet; of all the ways to break them the one where the smallest photograph is largest
  function anordnung(V) {
    const n = V.length;
    let gut = null;
    for (let m = 0; m < 1 << (n - 1); m++) {
      const Z = [[0]];
      for (let i = 1; i < n; i++) (m >> (i - 1)) & 1 ? Z.push([i]) : Z[Z.length - 1].push(i);
      const A = gesetzt(V, Z);
      if (!gut || A.klein > gut.klein) gut = A;
    }
    return { b: gut.b, h: gut.h, L: gut.L };
  }
  function gesetzt(V, Z) {
    const mit = b => {
      const L = [];
      let y = 0;
      for (const z of Z) {
        const h = Math.floor((b - (z.length + 1) * RAND) / z.reduce((s, i) => s + V[i], 0));
        let x = RAND;
        y += ZAHL;
        for (const i of z) (L.push({ x, y, b: Math.floor(h * V[i]), h }), (x += Math.floor(h * V[i]) + RAND));
        y += h + RAND;
      }
      return { b, h: y, L };
    };
    let A = mit(GROSS);
    for (let b = GROSS; b > 200 && (A.h > GROSS || A.b * A.h > PUNKTE || A.L.some(q => Math.max(q.b, q.h) > EINES)); ) A = mit((b = Math.floor(b * 0.985))); // prettier-ignore
    return { ...A, klein: Math.min(...A.L.map(q => q.b * q.h)) };
  }
  return { text, fehlt, teile, blaetter, anordnung, KOPF: ZAHL };
})();
