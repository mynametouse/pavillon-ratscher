// ===================== planer: the building plan of a thing (BAUPLAN, pure) =====================
// Somebody who understands pictures – a model at a service, the chat a visitor has anyway – looks at a photograph and says what the thing in it is made of: its parts, their measures, what they
// are made of, and what has to be behind it. That is a plan (JSON; format: docs/planer/ideen.md, „Die Bauanleitung“), and bau_form.js builds it. Nothing of the photograph is in it.
// What comes from a model is never quite right: here it is read kindly – a fence of words round it, a comma too many, „0,5 m“ –, put right where it can be, and kept within bounds.
//   BAUPLAN.lies(text or object) → { plan, hinweise: [what was put right] } or { fehler }
//   BAUPLAN.stuecke(plan) → [{ is, mat, q: the part, M: its place (12 numbers, three columns and a shift), nr, seen }]   every single piece: groups opened, rows and rings counted out, mirrored
//     … and, where there is something to say: step: in which of plan.steps it comes (1 …; out of its group, if it says none of its own), in: [{ use: the group's name, k: the how manieth time that
//     group stands there, M: its place }], from the outermost inwards
// How it comes to be and what one does with it (Falko, 1.1.2027, F23; all of it may be missing, then the planner concludes it from the parts: bau_schritte.js, bau_tun.js):
//   plan.made 'built' | 'kit' | 'bought'      plan.steps [{ name, why }]      part.step      plan.use [{ do: 'sit' | 'lie', at, turn, wide } | { do: 'light', mat } | { do: 'fire' | 'water', at } |
//   { do: 'door', group, hinge: [x, z], open: degrees } | { do: 'door', group, slide: [dx, dz] } | { do: 'room', from: [x, z], to: [x, z], floor, high }]
//   BAUPLAN.STOFFE   the kinds of material      BAUPLAN.kurz(plan) → the same as short as it goes, to be kept and sent
// Metres; the origin on the ground under its middle, x to the right, y up, z towards whoever stands before its front.
import { BAUDACH } from './bau_dach.js';
export const BAUPLAN = (() => {
  const { abs, max, min, round, sin, cos, PI, hypot } = Math,
    RAD = PI / 180;
  const STOFFE = [
      'wood',
      'paint',
      'metal',
      'rust',
      'stone',
      'concrete',
      'brick',
      'clay',
      'glass',
      'cloth',
      'wicker',
      'plastic',
      'soil',
      'gravel',
      'water',
      'leaves',
      'straw',
      'felt',
      'glow',
    ],
    // (what else they are called)
    AUCH = { timber: 'wood', holz: 'wood', bamboo: 'wood', bark: 'wood', painted: 'paint', 'painted wood': 'paint', lack: 'paint', steel: 'metal', iron: 'metal', aluminium: 'metal', aluminum: 'metal', chrome: 'metal', brass: 'metal', copper: 'metal', zinc: 'metal', 'corten steel': 'rust', corten: 'rust', marble: 'stone', granite: 'stone', slate: 'stone', rock: 'stone', plaster: 'concrete', cement: 'concrete', bricks: 'brick', masonry: 'brick', terracotta: 'clay', ceramic: 'clay', ceramics: 'clay', porcelain: 'clay', fabric: 'cloth', textile: 'cloth', canvas: 'cloth', leather: 'cloth', rope: 'straw', rattan: 'wicker', earth: 'soil', dirt: 'soil', mulch: 'soil', sand: 'gravel', pebbles: 'gravel', foliage: 'leaves', hedge: 'leaves', moss: 'leaves', grass: 'leaves', thatch: 'straw', rubber: 'plastic', resin: 'plastic', bitumen: 'felt', asphalt: 'felt', 'tar paper': 'felt', 'roofing felt': 'felt', shingle: 'wood', light: 'glow', flame: 'glow', fire: 'glow', ember: 'glow', bulb: 'glow', lamp: 'glow', lit: 'glow' }, // prettier-ignore
    FORMEN = ['box', 'bar', 'tube', 'chain', 'lathe', 'plate', 'panel', 'loft', 'ball', 'plant', 'group'],
    PFLANZEN = ['succulent', 'herb', 'grass', 'shrub', 'vine', 'flower'],
    // (more would be too much for a garden full of things)
    ENDE = { teile: 400, stuecke: 2600, punkte: 64, weite: 30 };

  // ---------------- the JSON in what a model says ----------------
  function aus(text) {
    let t = String(text).replace(/^\uFEFF/, ''); // prettier-ignore
    const zaun = /```(?:json5?|JSON)?\s*([\s\S]*?)```/.exec(t);
    if (zaun && zaun[1].includes('{')) t = zaun[1];
    const a = t.indexOf('{');
    if (a < 0) return null;
    t = t.slice(a);
    const e = t.lastIndexOf('}'),
      ganz = e > 0 ? t.slice(0, e + 1) : t;
    for (const s of [ganz, sauber(ganz), ergaenzt(sauber(t))]) {
      try {
        const o = JSON.parse(s);
        if (o && typeof o === 'object') return o;
      } catch {}
    }
    return null;
  }
  // what other chats, their pages and the clipboard make of it: remarks, commas too many, curly or single marks, names and words without any, hard spaces, fractions. What stands in
  // marks stays as it is
  const ZU = { '"': '"', '“': '”“"', '”': '”“"', '„': '“”"', "'": "'" },
    WORT = { true: 'true', True: 'true', false: 'false', False: 'false', null: 'null', None: 'null', undefined: 'null', NaN: 'null' }, // prettier-ignore
    HART = /[\u00a0\u1680\u2000-\u200d\u202f\u205f\u2060\u3000\ufeff]/g,
    bloss = t =>
      t
        .replace(HART, ' ')
        .replace(/…|\.{3}/g, '')
        .replace(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/g, (_, a, b) => String(+(a / (+b || 1)).toFixed(6)))
        .replace(/([{,]\s*)([A-Za-z_]\w*)(?=\s*:)/g, '$1"$2"')
        .replace(/([:[,]\s*)([A-Za-z_]\w*)(?=\s*[,}\]])/g, (_, v, w) => v + (WORT[w] || `"${w}"`))
        .replace(/,(\s*[}\]])/g, '$1')
        .replace(/([[,:]\s*)\+(?=[\d.])/g, '$1')
        .replace(/([[,:]\s*-?)\.(\d)/g, '$10.$2');
  function sauber(t) {
    let aus = '',
      da = ''; // (what stands outside of marks since the last ones)
    for (let i = 0; i < t.length; i++) {
      const c = t[i],
        zu = ZU[c];
      if (zu) {
        let w = '';
        // (an apostrophe in a word ends nothing: after the last mark comes a comma, a colon or a bracket)
        for (i++; i < t.length && !(zu.includes(t[i]) && (c !== "'" || /^\s*([,:}\]]|$)/.test(t.slice(i + 1, i + 40)))); i++) // prettier-ignore
          w += t[i] === '\\' ? (t[i + 1] === "'" ? t[++i] : t[i] + (t[++i] ?? '\\')) : t[i] === '"' ? '\\"' : t[i] === '\n' ? ' ' : t[i]; // prettier-ignore
        aus += bloss(da) + `"${w.replace(HART, ' ')}"`;
        da = '';
      } else if (c === '/' && t[i + 1] === '/') {
        while (i < t.length && t[i] !== '\n') i++;
        da += '\n';
      } else if (c === '/' && t[i + 1] === '*') {
        i = t.indexOf('*/', i + 2);
        if (i < 0) break;
        i++;
      } else da += c;
    }
    return aus + bloss(da);
  }
  // an answer that broke off: what is complete of it
  function ergaenzt(t) {
    const S = [];
    let in_ = false,
      gut = null;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (in_) {
        if (c === '\\') i++;
        else if (c === '"') in_ = false;
        continue;
      }
      if (c === '"') in_ = true;
      else if (c === '{' || c === '[') S.push(c === '{' ? '}' : ']');
      else if (c === '}' || c === ']') {
        S.pop();
        // (after a whole part)
        if (c === '}' && S.length && S[S.length - 1] === ']') gut = [i + 1, [...S]];
        if (!S.length) return t.slice(0, i + 1);
      }
    }
    return gut ? t.slice(0, gut[0]) + gut[1].reverse().join('') : t;
  }

  // ---------------- what it says, put right ----------------
  const zahl = (v, sonst = 0) => {
      if (typeof v === 'string') v = parseFloat(v.replace(',', '.')) * (/\dcm\b|\d\s*cm\b/.test(v) ? 0.01 : /\d\s*mm\b/.test(v) ? 0.001 : 1); // prettier-ignore
      return Number.isFinite(v) ? v : sonst;
    },
    grenze = (v, a, b) => max(a, min(b, v)),
    weit = v => grenze(zahl(v), -ENDE.weite, ENDE.weite),
    punkt = (v, n = 3) => {
      if (v && !Array.isArray(v) && typeof v === 'object')
        v = n === 2 ? [v.x ?? v.u, v.y ?? v.v ?? v.z] : [v.x, v.y, v.z];
      return Array.isArray(v) && v.length >= n ? v.slice(0, n).map(weit) : null;
    },
    punkte = (v, n, k = 2) => (Array.isArray(v) ? v.map(p => punkt(p, n)).filter(Boolean).slice(0, ENDE.punkte) : []).length >= k ? v.map(p => punkt(p, n)).filter(Boolean).slice(0, ENDE.punkte) : null, // prettier-ignore
    masse = (v, n = 3) => {
      if (typeof v === 'number' || typeof v === 'string') v = Array(n).fill(v);
      return Array.isArray(v) && v.length ? Array.from({ length: n }, (_, i) => grenze(abs(zahl(v[i] ?? v[v.length - 1], 0.02)), 0.0015, ENDE.weite)) : null; // prettier-ignore
    },
    NAMEN = { white: 'f2f1ec', black: '242424', grey: '8c8c88', gray: '8c8c88', brown: '7a5638', red: 'a83a2c', green: '5b7a4a', blue: '48688a', yellow: 'd9b64a', orange: 'c9743a', beige: 'd8c9ae', silver: 'b9bcbd', gold: 'b8953f', pink: 'd59aa6', purple: '77597f', turquoise: '4fa39b', terracotta: 'b5673f', cream: 'ece3cd', anthracite: '3c3f42', copper: 'a9683f', teal: '2f7472' }, // prettier-ignore
    farbe = (v, sonst) => {
      if (typeof v !== 'string') return sonst;
      const t = v
        .trim()
        .toLowerCase()
        .replace(/^#|^0x/, '');
      if (/^[0-9a-f]{6}([0-9a-f]{2})?$/.test(t)) return t.slice(0, 6);
      if (/^[0-9a-f]{3}$/.test(t)) return [...t].map(c => c + c).join('');
      const m = /^rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/.exec(t);
      if (m) return [1, 2, 3].map(i => min(255, +m[i]).toString(16).padStart(2, '0')).join(''); // prettier-ignore
      return NAMEN[t] || sonst;
    },
    FARBE = { wood: '9c7a54', paint: 'e4e2da', metal: '6f7376', rust: '8a5236', stone: '9a958a', concrete: 'b0aca3', brick: '9c5a44', clay: 'b5673f', glass: 'cfdcd4', cloth: 'd9d2c3', wicker: 'a98a62', plastic: 'd0d0cc', soil: '4b3a2c', gravel: 'a8a296', water: '5f8a90', leaves: '5c7c46', straw: 'c2a86c', felt: '4a4b4b', glow: 'ffc46a' }, // prettier-ignore
    eins = (v, sonst) => (v === undefined || v === null || v === '' ? sonst : grenze(zahl(v, sonst), 0, 1));
  function stoff(m, name) {
    if (typeof m === 'string') m = { kind: m };
    m = m && typeof m === 'object' ? m : {};
    const roh = String(m.kind || m.type || name || '').toLowerCase().trim(),
      kind = STOFFE.includes(roh) ? roh : AUCH[roh] || STOFFE.find(s => roh.includes(s)) || (Object.entries(AUCH).find(([k]) => roh.includes(k)) || [])[1] || 'wood'; // prettier-ignore
    const aus = { kind, color: farbe(m.color ?? m.colour, FARBE[kind]) };
    if (m.color2 !== undefined) aus.color2 = farbe(m.color2, FARBE[kind]);
    for (const k of ['worn', 'gloss', 'clear']) if (eins(m[k]) !== undefined) aus[k] = eins(m[k]);
    const j = m.joint && masse(m.joint, 2);
    if (j) aus.joint = j;
    const p = String(m.pattern || '').toLowerCase();
    if (/^(stripes|checks|boards|planks|tiles|corrugated|shingles|bands)$/.test(p)) aus.pattern = p;
    else if (/shingle|shake|slate|pantile|roof ?tile/.test(p)) aus.pattern = 'shingles';
    // (stripes that are not all alike: each with its colour and how broad it is, in metres)
    const S = Array.isArray(m.bands) ? m.bands.slice(0, 40).map(q => [farbe(q && q[0], ''), grenze(abs(zahl(q && q[1])), 0, 5)]).filter(q => q[0] && q[1] >= 0.002) : []; // prettier-ignore
    if (S.length > 1) {
      aus.bands = S;
      if (aus.pattern !== 'stripes') aus.pattern = 'bands';
    } else if (aus.pattern === 'bands') aus.pattern = 'stripes';
    return aus;
  }
  // (an AI that took "is" for a name – "is": "Seitenwand", "outline": … – has still said what it is by what it has, 1.1.2027)
  const hat = (q, n) => Array.isArray(q) && q.length >= n,
    gestalt = p =>
      typeof p.use === 'string' ? 'group'
      : hat(p.outline, 3) ? 'plate'
      : hat(p.profile, 2) ? 'lathe'
      : hat(p.rings, 2) ? 'loft'
      : hat(p.corners, 3) ? 'panel'
      : hat(p.path, 2) ? (p.link !== undefined ? 'chain' : 'tube')
      : hat(p.from, 3) && hat(p.to, 3) ? 'bar'
      : PFLANZEN.includes(p.kind) && p.at ? 'plant'
      : hat(p.at, 3) && hat(p.size, 3) ? 'box'
      : ''; // prettier-ignore
  // one part: null when nothing can be made of it
  function teil(p, stoffe, gruppen, H) {
    if (!p || typeof p !== 'object') return null;
    let is = String(p.is || p.type || p.shape || '').toLowerCase();
    is = { cube: 'box', cuboid: 'box', cushion: 'box', beam: 'bar', cylinder: 'bar', rod: 'bar', post: 'bar', pipe: 'tube', curve: 'tube', revolve: 'lathe', turned: 'lathe', board: 'plate', extrude: 'plate', polygon: 'plate', quad: 'panel', sheet: 'panel', roof: 'panel', sphere: 'ball', ellipsoid: 'ball', skin: 'loft' }[is] || is; // prettier-ignore
    if (!FORMEN.includes(is)) is = gestalt(p) || is;
    if (!FORMEN.includes(is)) return void H.add('form ' + (is || '?'));
    const q = { is },
      fehlt = was => void H.add(is + ': ' + was);
    if (is !== 'group') {
      const m = typeof p.mat === 'string' ? p.mat : p.material;
      q.mat = m in stoffe ? m : Object.keys(stoffe).find(k => k.toLowerCase() === String(m).toLowerCase());
      if (!q.mat && is !== 'plant') {
        // (a kind of material where the name of one should stand)
        const k = typeof m === 'string' && m ? m : 'wood';
        stoffe[k] = stoffe[k] || stoff(k, k);
        q.mat = k;
      }
    }
    if (is === 'box' || is === 'ball') {
      q.at = punkt(p.at ?? p.center ?? p.position);
      q.size = masse(p.size);
      if (!q.at || !q.size) return fehlt('at, size');
      if (p.round) q.round = grenze(zahl(p.round), 0, 0.5 * min(...q.size));
    } else if (is === 'bar') {
      q.from = punkt(p.from);
      q.to = punkt(p.to);
      q.thick = masse(p.thick ?? p.size ?? 0.04, 2);
      if (!q.from || !q.to || hypot(...q.from.map((v, i) => v - q.to[i])) < 1e-3) return fehlt('from, to');
      if (p.round) q.round = true;
      // (a beam that tapers, a cone)
      const e = p.end !== undefined && masse(p.end, 2);
      if (e) q.end = e;
    } else if (is === 'tube') {
      q.path = punkte(p.path ?? p.points, 3);
      q.thick = masse(p.thick ?? 0.03, 2);
      if (!q.path) return fehlt('path');
      if (p.closed) q.closed = true;
      if (p.round === false) q.round = false;
    } else if (is === 'chain') {
      q.path = punkte(p.path ?? p.points ?? [p.from, p.to], 3);
      q.thick = masse(p.thick ?? 0.005, 1)[0];
      q.link = masse(p.link ?? q.thick * 7, 1)[0];
      if (!q.path) return fehlt('path');
    } else if (is === 'lathe') {
      const at = Array.isArray(p.at)
        ? p.at.length > 2
          ? p.at.map(weit)
          : [weit(p.at[0]), 0, weit(p.at[1])]
        : [0, 0, 0];
      q.at = at.slice(0, 3);
      q.profile = punkte(p.profile ?? p.points, 2);
      if (!q.profile) return fehlt('profile');
      q.profile = q.profile.map(([r, y]) => [abs(r), y]);
      if (zahl(p.sides) >= 3) q.sides = grenze(round(zahl(p.sides)), 3, 24);
    } else if (is === 'plate') {
      q.plane = { front: 'front', back: 'front', side: 'side', left: 'side', right: 'side', top: 'top', bottom: 'top', ground: 'top' }[String(p.plane || 'front').toLowerCase()] || 'front'; // prettier-ignore
      q.at = Array.isArray(p.at) ? weit(p.at[{ front: 2, side: 0, top: 1 }[q.plane]] ?? p.at[0]) : weit(p.at);
      q.thick = masse(p.thick ?? 0.02, 1)[0];
      q.outline = punkte(p.outline ?? p.points, 2, 3);
      if (!q.outline) return fehlt('outline');
      const L = (Array.isArray(p.holes) ? p.holes : []).map(h => punkte(h, 2, 3)).filter(Boolean);
      if (L.length) q.holes = L;
      if (p.smooth) q.smooth = true;
    } else if (is === 'panel') {
      q.corners = punkte(p.corners ?? p.points, 3, 3);
      if (!q.corners) return fehlt('corners');
      q.corners = q.corners.slice(0, 4);
      q.thick = masse(p.thick ?? 0.01, 1)[0];
      if (p.sag) q.sag = grenze(zahl(p.sag), -2, 2);
    } else if (is === 'loft') {
      q.axis = ['x', 'y', 'z'].includes(p.axis) ? p.axis : 'y';
      q.rings = (Array.isArray(p.rings) ? p.rings : [])
        .map(r => (Array.isArray(r) ? r : r && [...(r.at || [0, 0, 0]), ...(r.size || [0.1, 0.1]), r.square, r.turn]))
        .filter(r => r && r.length >= 5 && r.slice(0, 5).every(v => Number.isFinite(zahl(v, NaN))))
        .slice(0, ENDE.punkte)
        .map(r => [weit(r[0]), weit(r[1]), weit(r[2]), abs(weit(r[3])), abs(weit(r[4])), eins(r[5], 0), zahl(r[6])]);
      if (q.rings.length < 2) return fehlt('rings');
    } else if (is === 'plant') {
      const k = String(p.kind || '').toLowerCase();
      q.kind = PFLANZEN.find(s => k.includes(s)) || { fern: 'herb', bush: 'shrub', hedge: 'shrub', tree: 'shrub', ivy: 'vine', climber: 'vine', rose: 'flower', cactus: 'succulent', lavender: 'herb', moss: 'herb' }[k] || 'herb'; // prettier-ignore
      q.at = punkt(p.at ?? p.position);
      q.size = masse(p.size ?? 0.3);
      if (!q.at) return fehlt('at');
      q.color = farbe(p.color, { succulent: '7f9a82', herb: '5f8347', grass: '7d9450', shrub: '4f7040', vine: '4c7040', flower: '5f8347' }[q.kind]); // prettier-ignore
      if (p.bloom || k === 'lavender') q.bloom = farbe(p.bloom, k === 'lavender' ? '6a55a8' : 'd9a0b4');
      if (p.leaf) q.leaf = grenze(abs(zahl(p.leaf)), 0.008, 1);
    } else {
      q.use = String(p.use || p.group || '');
      if (!gruppen || !(q.use in gruppen)) return fehlt(q.use || 'use');
      q.at = punkt(p.at) || [0, 0, 0];
      if (p.scale !== undefined)
        q.scale = Array.isArray(p.scale) ? masse(p.scale) : grenze(abs(zahl(p.scale, 1)), 0.01, 50);
    }
    const dreh = Array.isArray(p.rot)
      ? [0, 1, 2].map(i => zahl(p.rot[i]) % 360)
      : p.rot
        ? [0, zahl(p.rot) % 360, 0]
        : null;
    if (dreh && dreh.some(v => v)) q.rot = dreh;
    const R = [p.repeat].flat().filter(r => r && typeof r === 'object').slice(0, 2).map(r => {
        const n = grenze(round(zahl(r.n ?? r.count, 1)), 1, 400),
          step = punkt(r.step);
        if (step) return { n, step };
        const around = punkt(r.around) || (Array.isArray(r.around) && r.around.length === 2 ? [weit(r.around[0]), 0, weit(r.around[1])] : [0, 0, 0]);
        return { n, around, axis: ['x', 'y', 'z'].includes(r.axis) ? r.axis : 'y', angle: zahl(r.angle, 360) };
      }).filter(r => r.n > 1); // prettier-ignore
    if (R.length) q.repeat = R;
    const s = String(p.mirror || '').toLowerCase();
    if (/[xz]/.test(s)) q.mirror = (s.includes('x') ? 'x' : '') + (s.includes('z') ? 'z' : '');
    if (p.seen === false) q.seen = false;
    // (in which step of its building it comes)
    const st = Array.isArray(p.step) ? 0 : round(zahl(p.step));
    if (st >= 1) q.step = min(st, 99);
    return q;
  }
  // ---------------- how it comes to be, and what one does with it ----------------
  const WIE = { built: /built|build|on.?site|masonry|gebaut/, kit: /kit|assembl|prefab|bausatz/, bought: /bought|buy|deliver|ready|whole|purchas|shop|gekauft|fertig/ }, // prettier-ignore
    wie = v => (typeof v === 'string' && Object.keys(WIE).find(k => WIE[k].test(v.toLowerCase()))) || '',
    satz = (v, n) =>
      typeof v === 'string'
        ? v
            .replace(/[<>\s]+/g, ' ')
            .trim()
            .slice(0, n)
        : '',
    SCHRITTE = 9;
  // the steps; neu[n]: the number the n-th one has here (one without a name falls out, more than nine are not followed by anybody: what comes in them belongs to the last)
  function schritte(v) {
    const L = [],
      neu = [0];
    for (const s of (Array.isArray(v) ? v : []).slice(0, 40)) {
      const [a, b] = typeof s === 'string' ? [s.split(/[:–]/)[0], s.split(/[:–]/).slice(1).join(':')] : [s && (s.name ?? s.title), s && (s.why ?? s.reason ?? s.text)], // prettier-ignore
        name = satz(a, 40);
      if (name && L.length < SCHRITTE) L.push({ name, why: satz(b, 200) });
      neu.push(max(1, L.length));
    }
    return { L, neu };
  }
  const TUT = { sit: /sit|seat|bench|chair/, lie: /lie|lying|bed|sleep|recline/, light: /light|lamp|lit|glow|shine/, fire: /fire|flame|burn|grill/, water: /water|fountain|tap/, door: /door|gate|open|flap/, room: /room|inside|enter|interior|walk/ }, // prettier-ignore
    eben = v => (Array.isArray(v) && v.length > 2 ? punkt([v[0], v[2]], 2) : v && !Array.isArray(v) && typeof v === 'object' ? punkt([v.x, v.z ?? v.y], 2) : punkt(v, 2)), // prettier-ignore
    winkel = v => {
      const w = zahl(v) % 360;
      return w > 180 ? w - 360 : w <= -180 ? w + 360 : w;
    };
  function nutzen(v, mats, groups, da) {
    const L = [];
    for (const u of (Array.isArray(v) ? v : []).slice(0, 40)) {
      if (!u || typeof u !== 'object' || L.length >= 16) continue;
      const t = String(u.do || u.is || u.what || '').toLowerCase(),
        tut = t in TUT ? t : Object.keys(TUT).find(k => TUT[k].test(t)),
        at = punkt(u.at ?? u.position);
      if (tut === 'sit' || tut === 'lie') {
        if (at) L.push({ do: tut, at, turn: winkel(u.turn), wide: grenze(abs(zahl(u.wide ?? u.width, tut === 'sit' ? 0.5 : 0.7)), 0.3, 12) }); // prettier-ignore
      } else if (tut === 'light') {
        const m = u.mat ?? u.material,
          mat = m in mats ? m : Object.keys(mats).find(k => k.toLowerCase() === String(m).toLowerCase()) || Object.keys(mats).find(k => mats[k].kind === 'glow'); // prettier-ignore
        if (mat && !L.some(q => q.do === 'light' && q.mat === mat)) L.push({ do: 'light', mat });
      } else if (tut === 'fire' || tut === 'water') {
        if (at) L.push({ do: tut, at });
      } else if (tut === 'door') {
        const g = u.group ?? u.use ?? u.parts,
          group = g in groups ? g : Object.keys(groups).find(k => k.toLowerCase() === String(g).toLowerCase());
        // (a door nobody has hung, or the same one twice)
        if (!group || !da.has(group) || L.some(q => q.group === group)) continue;
        const hinge = eben(u.hinge ?? u.axis),
          slide = eben(u.slide);
        L.push({ do: 'door', group, ...(slide && hypot(...slide) > 0.05 ? { slide } : { ...(hinge ? { hinge } : {}), open: grenze(zahl(u.open ?? u.angle, 90), -180, 180) || 90 }) }); // prettier-ignore
      } else if (tut === 'room') {
        const [a, b] = [eben(u.from), eben(u.to)];
        if (!a || !b) continue;
        const [x0, x1, z0, z1] = [min(a[0], b[0]), max(a[0], b[0]), min(a[1], b[1]), max(a[1], b[1])];
        if (x1 - x0 < 0.5 || z1 - z0 < 0.5) continue;
        L.push({ do: 'room', from: [x0, z0], to: [x1, z1], floor: grenze(zahl(u.floor), -2, 6), high: grenze(abs(zahl(u.high ?? u.height, 2.1)), 1.5, 9) }); // prettier-ignore
      }
    }
    return L;
  }
  // A bar's two measures are „level, across it“ and „the other way“. Whoever writes down the brace of a door, the boards along a gable or a trellis thinks as with a post: how broad it looks, how
  // deep it goes. Then it stood on edge and stuck out of the door as a thin line: in 4 of 19 plans after real photographs (1.1.2027), and in seven of our own patterns. So a board that leans
  // within a wall lies with its broad side in that wall, unless its like lie close beside it (a roof, the back of a chair) or it is as broad as a ramp
  function breitseite(L) {
    const S = L.filter(q => q.is === 'bar' && !q.round).map(q => ({ q, d: q.to.map((v, i) => v - q.from[i]) }));
    for (const { q, d } of S) {
      const [a, b] = q.thick,
        l = hypot(...d),
        steil = abs(d[1]) / l,
        quer = [2, 0].find(i => abs(d[i]) < 0.02 * l),
        nah = 3.5 * a;
      if (a < 1.3 * b || a > min(0.13, 0.22 * l) || quer === undefined || steil < 0.1 || steil > (quer ? 0.97 : 0.85)) continue; // prettier-ignore
      if (q.rot && (q.rot[0] || q.rot[2])) continue;
      const reihe = (q.repeat || []).some(r => !r.step || (abs(r.step[quer]) > 1e-4 && abs(r.step[quer]) < nah)),
        zwilling = (q.mirror || '').includes('xyz'[quer]) && 2 * abs(q.from[quer]) < nah,
        daneben = S.some(p => p.q !== q && abs(p.q.from[quer] - q.from[quer]) > 1e-4 && abs(p.q.from[quer] - q.from[quer]) < nah && [0, 1, 2].every(i => abs(p.d[i] - d[i]) < 0.05 * l && (i === quer || abs(p.q.from[i] - q.from[i]) < 0.05 * l))); // prettier-ignore
      if (reihe || zwilling || daneben) continue;
      q.thick = [b, a];
      if (q.end) q.end = [q.end[1], q.end[0]];
    }
    return L;
  }
  const preis = p => {
    const [a, b] = Array.isArray(p) && p.length === 2 ? p.map(v => zahl(v)) : [0, 0];
    return a >= 1 && b >= a && b <= 5e5 && b / a <= 12 ? [a, b] : null;
  };
  function lies(x) {
    const o = typeof x === 'string' ? aus(x) : x;
    if (!o || typeof o !== 'object') return { fehler: 'kein JSON' };
    const H = new Set(),
      roh = o.parts || (o.plan && o.plan.parts) ? (o.parts ? o : o.plan) : null;
    if (!roh || !Array.isArray(roh.parts)) return { fehler: 'keine Teile' };
    const mats = {};
    for (const [k, m] of Object.entries(roh.mats || roh.materials || {})) mats[k] = stoff(m, k);
    // groups that use groups: each only what stands before it
    const groups = {};
    for (const [k, L] of Object.entries(roh.groups || {})) groups[k] = breitseite((Array.isArray(L) ? L : (L && L.parts) || []).slice(0, ENDE.teile).map(p => teil(p, mats, groups, H)).filter(Boolean)); // prettier-ignore
    const parts = breitseite(roh.parts.slice(0, ENDE.teile).map(p => teil(p, mats, groups, H)).filter(Boolean)); // prettier-ignore
    if (!parts.length) return { fehler: 'keine Teile' };
    const { L: steps, neu } = schritte(roh.steps),
      alle = [...Object.values(groups), parts],
      made = wie(roh.made);
    if (steps.length) for (const L of alle) for (const q of L) if (q.step) q.step = neu[min(q.step, neu.length - 1)];
    const use = nutzen(
      roh.use,
      mats,
      groups,
      new Set(
        alle
          .flat()
          .filter(q => q.is === 'group')
          .map(q => q.use)
      )
    );
    const view = roh.view && typeof roh.view === 'object' ? roh.view : {},
      // (so much broader, higher, deeper than its parts say: bau_passt.js has laid it over the photograph)
      // (and what is at this height comes to that one, all of it as high as before: the seat, the eaves)
      bend = Array.isArray(roh.bend) && roh.bend.length === 2 && roh.bend.map(v => grenze(zahl(v), 0, ENDE.weite)),
      fit = Array.isArray(roh.fit) && roh.fit.length === 3 && roh.fit.map(v => grenze(zahl(v, 1), 0.5, 2)),
      // (and what is turned is so many times as broad at this height: its belly, its rim, out of the photograph)
      form = Array.isArray(roh.form) && roh.form.length > 1 && roh.form.length <= 64 && roh.form.every(p => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'number' && v === v)) && roh.form.map(([y, f]) => [grenze(y, -1, ENDE.weite), grenze(f, 0.3, 3)]).sort((a, b) => a[0] - b[0]), // prettier-ignore
      plan = {
        v: 1,
        name: String(roh.name || '').slice(0, 60),
        kind: typeof roh.kind === 'string' ? roh.kind.slice(0, 30) : '',
        size: masse(roh.size) || null,
        view: { turn: grenze(zahl(view.turn), -180, 180), tilt: grenze(zahl(view.tilt, 10), -30, 89) },
        guess: String(roh.guess || '').slice(0, 300),
        // (what such a thing costs, as whoever wrote the plan knows it: [from, to] in euro; id_preis.js)
        ...(preis(roh.price) ? { price: preis(roh.price) } : {}),
        ...(made ? { made } : {}),
        ...(steps.length ? { steps } : {}),
        ...(use.length ? { use } : {}),
        // (what was cut out of the photograph is only a part of it: bau_passt.js must not press the whole thing into that)
        ...(roh.cut === 'part' ? { cut: 'part' } : {}),
        mats,
        groups,
        parts,
        ...(fit && fit.some(v => abs(v - 1) > 1e-3) ? { fit } : {}),
        ...(bend && bend[0] > 0.01 && bend[1] > 0.01 && abs(bend[0] - bend[1]) > 1e-3 ? { bend } : {}),
        ...(form ? { form } : {}),
      };
    return { plan: BAUDACH.recht(plan, stuecke), hinweise: [...H] };
  }

  // ---------------- every single piece ----------------
  // a place: [xx, xy, xz, yx, yy, yz, zx, zy, zz, tx, ty, tz], the three columns first
  const EINS = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    mal = (A, B) => {
      const C = Array(12);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 3; i++) C[j * 3 + i] = A[i] * B[j * 3] + A[3 + i] * B[j * 3 + 1] + A[6 + i] * B[j * 3 + 2] + (j === 3 ? A[9 + i] : 0); // prettier-ignore
      return C;
    },
    schub = ([x, y, z]) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z],
    dreh = (axis, w) => {
      const [s, c] = [sin(w), cos(w)];
      return axis === 'x' ? [1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0] : axis === 'y' ? [c, 0, -s, 0, 1, 0, s, 0, c, 0, 0, 0] : [c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]; // prettier-ignore
    },
    // turned about x, then y, then z
    drehung = R => (R ? [['z', R[2]], ['y', R[1]], ['x', R[0]]].reduce((M, [a, w]) => (w ? mal(M, dreh(a, w * RAD)) : M), EINS) : EINS), // prettier-ignore
    groesse = s =>
      Array.isArray(s) ? [s[0], 0, 0, 0, s[1], 0, 0, 0, s[2], 0, 0, 0] : [s, 0, 0, 0, s, 0, 0, 0, s, 0, 0, 0],
    SPIEGEL = { x: [-1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], z: [1, 0, 0, 0, 1, 0, 0, 0, -1, 0, 0, 0] };
  // where a part's own middle is: it is turned about that
  const MITTE = {
    box: q => q.at,
    ball: q => q.at,
    plant: q => q.at,
    group: q => q.at,
    lathe: q => q.at,
    bar: q => q.from.map((v, i) => (v + q.to[i]) / 2),
    tube: q => [0, 1, 2].map(i => q.path.reduce((s, p) => s + p[i], 0) / q.path.length),
    chain: q => [0, 1, 2].map(i => q.path.reduce((s, p) => s + p[i], 0) / q.path.length),
    panel: q => [0, 1, 2].map(i => q.corners.reduce((s, p) => s + p[i], 0) / q.corners.length),
    loft: q => [0, 1, 2].map(i => q.rings.reduce((s, p) => s + p[i], 0) / q.rings.length),
    plate: q => {
      const [u, v] = [0, 1].map(i => (min(...q.outline.map(p => p[i])) + max(...q.outline.map(p => p[i]))) / 2);
      return q.plane === 'front' ? [u, v, q.at] : q.plane === 'side' ? [q.at, v, u] : [u, q.at, v];
    },
  };
  // (the parts whose measures are said from their middle stand there, all others where they say)
  const AMORT = new Set(['box', 'ball', 'plant', 'group', 'lathe']);
  function stuecke(plan, ende = ENDE.stuecke) {
    const L = [],
      oft = new Map();
    let nr = 0;
    const gib = (Q, M0, seen, tief, step, ahnen) => {
      for (const q of Q) {
        const m = MITTE[q.is](q),
          eigen = AMORT.has(q.is) ? mal(schub(m), drehung(q.rot)) : q.rot ? mal(mal(schub(m), drehung(q.rot)), schub(m.map(v => -v))) : EINS; // prettier-ignore
        let W = [EINS];
        for (const r of q.repeat || []) {
          const T = [];
          for (let k = 0; k < r.n; k++)
            T.push(r.step ? schub(r.step.map(v => v * k)) : mal(mal(schub(r.around), dreh(r.axis, (k * r.angle * RAD) / (abs(r.angle) >= 359 ? r.n : r.n - 1))), schub(r.around.map(v => -v)))); // prettier-ignore
          W = T.flatMap(t => W.map(w => mal(t, w)));
        }
        for (const s of q.mirror || '') W = [...W, ...W.map(w => mal(SPIEGEL[s], w))];
        nr++;
        for (const w of W) {
          if (L.length >= ende) return;
          const M = mal(M0, mal(w, eigen)),
            da = seen && q.seen !== false,
            s = q.step || step;
          if (q.is !== 'group')
            L.push({ is: q.is, mat: q.mat, q, M, nr, seen: da, ...(s ? { step: s } : {}), ...(ahnen ? { in: ahnen } : {}) }); // prettier-ignore
          else if (tief < 4) {
            const G = q.scale ? mal(M, groesse(q.scale)) : M,
              k = oft.get(q.use) || 0;
            oft.set(q.use, k + 1);
            gib(plan.groups[q.use] || [], G, da, tief + 1, s, [...(ahnen || []), { use: q.use, k, M: G }]);
          }
        }
      }
    };
    gib(plan.parts, EINS, true, 0, 0, null);
    return L;
  }

  // ---------------- as short as it goes ----------------
  const rund = v => (typeof v === 'number' ? round(v * 1e4) / 1e4 : Array.isArray(v) ? v.map(rund) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, rund(w)])) : v), // prettier-ignore
    kurz = plan => JSON.stringify(rund(plan));
  return { lies, stuecke, kurz, aus, STOFFE, PFLANZEN, FORMEN, ENDE, mal, schub, drehung, EINS };
})();
