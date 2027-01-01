// ===================== planer: gathered pictures, the thing out of each of them (IDSAMMLUNG) =====================
// The person, 1.1.2027: „es muss auch sichergestellt sein dass man gesammelte fotos von insta oder pinterest sehr einfach analysieren und in den garten holen kann in 3d“.
// A screenshot of a whole board, or several photos at once, lie as tiles on one page (ideen.js, 'brett'). In each the planner finds the thing by itself (id_finden.js) and cuts it out.
// A bench, a pergola, a shed it builds anew out of its pattern book, its back too (id_bau.js); everything else gets the body the picture shows (id_raum.js), one after the other; nobody has
// to tap anything. A tile begins as the photo, the thing stays where it is while the photo round it goes, then it stands there and turns – what was built all the way round. One click puts
// it into the garden, one puts all of them there, one „Rückgängig“ takes them back. Whoever wants something else out of a picture taps the tile: then it opens as every picture does
// (id_ding.js). What nobody would recognise from its side is shown, and said so, but „Alle in den Garten“ leaves it out.
// A building is built after the book or not at all: of a house a photograph shows two walls at most, and the body that came of them was a torn, bulging shell (the person's garden sauna,
// 1.1.2027). What the book does not know of them stays the clean cut, and „Nachbauen“ leads to where it is built.
//   IDSAMMLUNG.geht(B)               is this board one whose pictures can be read? (B of ideen.js: { pins: [{ bild, b, text … }], laeuft })
//   IDSAMMLUNG.los(B)                begins, or goes on when more came
//   IDSAMMLUNG.feld(B, { el, knopf, male })   its part of the window: elements that stay the same ones and follow by themselves (a click must not fall between two drawings)
//   IDSAMMLUNG.S.klein               on a telephone: what was just put there is to be seen, so the window is one line (feld().klein) until somebody wants the pictures again
//   IDSAMMLUNG.frisch()              what stands in the garden may have changed
//   IDSAMMLUNG.klick(what, tile)     → true when the click was one of its own
//   IDSAMMLUNG.uebernimm(B, I)       somebody made another thing of this picture by hand: the tile shows that one
//   await IDSAMMLUNG.nachPlan(p, plan) → true: the tile's thing is now what somebody's own AI wrote a plan for (id_blatt.js)      S.ki: that is being asked, so no bodies meanwhile
//   a pin's d: { stand: 'wartet' | 'sucht' | 'gefunden' | 'baut' | 'rechnet' | 'da' | 'schnitt' (a building, cut out) | 'nichts', L (the pieces of IDFINDEN), was, name, hoehe, M (as
//              IDFORM.schneide), R (the record of id_eigen.js, art: 'bau' when it was built after a pattern), ohne: the book has nothing for the outline the scissors made, film, haelt:
//              0 … 1 how well one sees from its sides what it is, schief: in doubt, so it is not put there with the others, punkt: where the thing lies in its picture, wo: where
//              somebody tapped in it, nach: it is being built after a plan, ki: it was }
// The program beside the page knows one picture at a time (id_auge.js): while somebody has a thing of their own open, everything here waits, and goes on afterwards.
import { GBAU } from '../../gbau/gb_modus.js';
import { GBSZENEN } from '../../gbau/gb_szenen.js';
import { GBFORM } from '../../gbau/gb_form.js';
import { GGSZENEN } from '../../gg/gg_szenen.js';
import { KERN } from '../../core/kern.js';
import { cam, stage } from '../../core/head.js';
import { toast } from '../../audio/audio.js';
import { T } from '../grund_text.js';
import { IDWORTE } from './id_worte.js';
import { IDBILD } from './id_bild.js';
import { IDAUGE } from './id_auge.js';
import { IDFORM } from './id_form.js';
import { IDECKE } from './id_ecke.js';
import { IDEIGEN } from './id_eigen.js';
import { IDRAUM } from './id_raum.js';
import { IDWERK } from './id_werk.js';
import { IDBAU } from './id_bau.js';
import { IDDING } from './id_ding.js';
import { IDFINDEN } from './id_finden.js';
import { IDPREIS } from './id_preis.js';
import { IDREIHEN } from './id_reihen.js';
import { IDALTGLAS } from './id_altglas_bau.js';
import { BAUBUEHNE } from './bau_buehne.js';
import { RAUMART } from './raum_art.js';
export const IDSAMMLUNG = (() => {
  const S = {
      B: null,
      sucht: false,
      nach: false,
      baut: new Set(),
      fragt: false,
      darf: false,
      ki: false,
      zu: false,
      klein: false,
      teil: 0,
      ms: [],
      nr: 0,
    },
    KEINS = new Error('nothing'),
    // two bodies at once: a computer with eight threads and 8 GB has room for that, a telephone has not
    ZWEI = () => navigator.hardwareConcurrency >= 8 && (navigator.deviceMemory || 8) >= 8 && !matchMedia('(pointer:coarse)').matches, // prettier-ignore
    // the angles a tile knows, from its left side to its right one; it rests at the third part, as its picture in the list shows it
    WINKEL = Array.from({ length: 16 }, (_, i) => -1.2 + i * 0.15),
    RUHT = 5,
    // (what was built has a back: all the way round, it rests in the middle, as the photograph shows it)
    RUND = 24,
    // (as large as it turns, and as large as it stands there: that is what one looks at)
    DREHT = 170,
    STEHT = 420;
  const pause = ms => new Promise(gut => setTimeout(gut, ms));
  const geht = B => !!B && !B.nurWorte && B.pins.some(p => (p.bild ? p.bild.lesbar : p.plan));

  // ---------------- one after the other ----------------
  // (whoever taps a thing themselves comes first, and the program beside the page holds their picture as long as they look at it)
  async function dran(B, baut) {
    while (S.B === B && (IDDING.S.I || S.zu || (baut && (S.fragt || S.ki)))) await pause(250);
    return S.B === B;
  }
  async function suche(B) {
    if (S.sucht) return;
    S.sucht = true;
    try {
      for (;;) {
        if (!(await dran(B))) break;
        const p = B.pins.find(q => q.d.stand === 'wartet' && (q.b || !B.laeuft));
        if (!p) {
          if (!B.laeuft) break;
          await pause(120);
          continue;
        }
        if (!p.bild || !p.bild.lesbar) {
          stand(p, 'nichts');
          continue;
        }
        if (await selbst(p)) continue;
        stand(p, 'sucht');
        const L = await IDFINDEN.finde(p.bild.c, p.b || {}, IDAUGE, { bild: 'k' + ++S.nr }).catch(e => (console.warn('ideen/sammlung', e), [])); // prettier-ignore
        if (L.length) Object.assign(p.d, { L, M: L[0].M });
        stand(p, L.length ? 'gefunden' : 'nichts');
      }
    } finally {
      S.sucht = false;
    }
    if (S.B && S.B !== B) los(S.B);
  }
  // ---------------- what the planner draws itself: the greenhouse of old windows (id_altglas_bau.js) ----------------
  // (a picture that is about such a house as a whole gets here what it gets when it is looked at alone, and first of all: there is nothing to cut out and nothing to guess. Together with
  // three others the picture somebody had brought for it became a grey garden house, 1.1.2027)
  async function selbst(p) {
    if (!p.b || !(p.b.altglas >= 0.5)) return false;
    stand(p, 'baut');
    const id = IDALTGLAS.id(IDALTGLAS.aus({ b: p.b })),
      von = { turn: -28, tilt: 10 },
      K = await IDALTGLAS.probe(id, BAUBUEHNE.stoff).catch(e => (console.warn('ideen/sammlung', 'altglas', e), null)),
      film = K && (await rundum((n, view) => BAUBUEHNE.bild(K.G, K.mass, view, n), von));
    if (!film) return false;
    const name = T(IDALTGLAS.NAME);
    // (its name says all there is to it, so nothing of it has to be kept: nr is the whole of that name)
    Object.assign(p.d, { was: 'altglas', name, hoehe: K.mass[1], film, seite: -von.turn, schief: false, R: { art: 'haus', id, nr: id.slice(6), name, mass: K.mass } }); // prettier-ignore
    stand(p, 'da');
    return true;
  }
  // ---------------- built anew: a bench, a pergola, a shed out of our own pattern book (id_bau.js) ----------------
  // (that is quick, asks for no download and knows a back. It goes first; whoever has no pattern goes on to baue(). Nobody who understands pictures is asked here, IDBAU.S.wer: thirty at once
  // are not what somebody has in mind who allowed it for the one he looks at)
  async function nachbau(B) {
    if (S.nach) return;
    S.nach = true;
    try {
      while (await dran(B)) {
        const p = B.pins.find(q => q.d.stand === 'gefunden' && !q.d.ohne);
        if (p) {
          const D = p.d.L[0];
          stand(p, 'baut');
          const K = await muster(p, D.M, D.ganz > 0);
          if (K && (await gebaut(p, K, D))) continue;
          p.d.ohne = true;
          if (D.bau || RAUMART.bau(D.was)) schnitt(p, D);
          else stand(p, 'gefunden');
        } else if (B.laeuft || B.pins.some(q => ['wartet', 'sucht'].includes(q.d.stand))) await pause(60);
        else break;
      }
    } finally {
      S.nach = false;
    }
    if (S.B && S.B !== B) los(S.B);
  }
  // one that convinces, or null. Nobody has pointed at anything here and nobody looks at each picture before it goes into the garden, so only what the book knows for sure is put there with
  // the others (bau_sicher.js: sicher 2, and nothing of another kind as likely beside it. 86 photographs, 1.1.2027: 23 of them, all 23 the right thing). What may be one is offered as soon as
  // its outline is the final one (fest): in doubt, and still good from all sides, where a body out of one photograph is ragged (11 more, 9 of them clearly right). What is full of air, a pergola, an
  // arch, lies over its picture least well, whatever else is likely there
  const klar = K => K.p > K.gegen + 0.05,
    halt = K => K.sicher > 1 && klar(K);
  async function muster(p, M, fest) {
    const K = await IDBAU.muster({ c: p.bild.c, M }).catch(e => (console.warn('ideen/sammlung', 'muster', e), null));
    return K && (halt(K) || (fest && K.sicher && (klar(K) || K.luftig > 0.25))) ? K : null;
  }
  // D: the piece it was built after, { was, M }
  async function gebaut(p, K, D) {
    const d = p.d,
      film = await rundum(...vonAllen(K));
    if (!film) return false;
    // (the sentences for single things know better what it is than the concepts for whole pictures; somebody's plan says it itself, and there is nothing in doubt about it)
    const was = !K.muster ? IDPREIS.art(K.plan) || D.was || '' : D.was in K.kinds ? D.was : Object.keys(K.kinds)[0],
      name = K.plan.name ? (K.muster ? T(K.plan.name) : K.plan.name) : heisst(was);
    Object.assign(d, { was, name, hoehe: K.mass[1], M: D.M, film, schief: !!K.muster && !halt(K), seite: IDBAU.seite(K) }); // prettier-ignore
    d.R = await IDEIGEN.dazu(await IDBAU.stueck(K, { was, name, hoehe: d.hoehe, url: p.url || S.B.url || '' }));
    raeum(K);
    stand(p, 'da');
    return true;
  }
  // a building the book does not know (its name may be that of the bench in it: then the likeliest building)
  function schnitt(p, D) {
    const was = RAUMART.bau(D.was)
      ? D.was
      : Object.keys(D.s).filter(RAUMART.bau).sort((a, b) => D.s[b] - D.s[a])[0] || D.was; // prettier-ignore
    Object.assign(p.d, { was, name: heisst(was), M: D.M, punkt: D.punkte[0] });
    stand(p, 'schnitt');
  }
  // … its picture opens, and the thing in it is tapped for them: there it is built (a picture out of the net may take a moment)
  async function nachbauen(p) {
    KACHELN.get(p).bild.click();
    for (let i = 0; i < 60 && p.I && !(IDWERK.lauf(p.I).bild || {}).c; i++) await pause(150);
    if (p.I && !IDDING.S.I) IDDING.tippe(p.I, ...p.d.punkt);
  }
  // ---------------- built after the plan somebody's own AI wrote for it (id_blatt.js) ----------------
  // (that comes before all the queue makes of it, and the queue is let finish what it has in its hands. What was cut out of the picture says how broad and how coloured it is)
  async function nachPlan(p, plan) {
    while (!p.d.nach && ['sucht', 'baut', 'rechnet'].includes(p.d.stand)) await pause(80);
    const vor = p.d.nach ? 'nichts' : p.d.stand;
    p.d.nach = true;
    stand(p, 'baut');
    const K = await IDBAU.baue(plan, p.d.M ? { c: p.bild.c, M: p.d.M } : null),
      da = !K.fehler && (await gebaut(p, K, p.d).catch(e => (console.warn('ideen/sammlung', 'nachPlan', e), false)));
    p.d.nach = false;
    if (da) p.d.ki = true;
    stand(p, da ? 'da' : vor);
    return da;
  }
  // (wer: 's' or 'z', whose pictures have a program of their own each, id_auge.js)
  async function baue(B, wer) {
    if (S.baut.has(wer)) return;
    S.baut.add(wer);
    try {
      // (the 20 MB come once, with the first)
      while (wer === 'z' && S.B === B && !IDRAUM.S.hier) await pause(200);
      while (await dran(B, true)) {
        const p = B.pins.find(q => q.d.stand === 'gefunden' && q.d.ohne && (!q.d.bild || q.d.bild[0] === wer));
        if (p) await koerper(p, wer);
        else {
          // (nothing to build yet: how far away everything is in the picture that is just being searched will be needed anyway)
          const q = B.pins.find(q => q.d.stand === 'sucht' && !q.d.bild);
          if (q) await IDAUGE.raum(q.bild.c, (q.d.bild = wer + ++S.nr));
          else if (
            B.laeuft ||
            B.pins.some(q => ['wartet', 'sucht', 'baut'].includes(q.d.stand) || (q.d.stand === 'gefunden' && !q.d.ohne))
          )
            await pause(60); // prettier-ignore
          else break;
        }
      }
    } finally {
      S.baut.delete(wer);
    }
    if (S.B && S.B !== B) los(S.B);
    frisch();
  }
  // (one of them: the concepts speak of pictures of whole gardens, „Breite Holzsessel“. id_ding.js knows what one alone is called)
  function heisst(was) {
    const e = was && was !== 'ding' && IDWORTE.von(was);
    return !e ? '' : IDDING.einzeln ? IDDING.einzeln(was) : T(e.name);
  }
  async function koerper(p, wer) {
    const d = p.d,
      c = p.bild.c,
      t = performance.now(),
      v = IDDING.S.v,
      bild = (d.bild = d.bild || wer + ++S.nr),
      // (its picture was taken away by somebody's own tap: once more, later)
      nichts = () => stand(p, IDDING.S.v !== v || !!IDDING.S.I ? 'gefunden' : 'nichts'),
      geht = was => e => (console.warn('ideen/sammlung', was, e), null);
    stand(p, 'rechnet');
    const L = (await IDFINDEN.reihe(c, p.b || {}, d.L, IDAUGE, k => IDAUGE.raum(c, bild, k.punkte, k.maske, true)).catch(geht('reihe'))) || []; // prettier-ignore
    let D = null,
      K = null,
      N = null,
      haus = false;
    for (const k of L.slice(0, 2)) {
      // (its final outline comes before the body: what that is not any more needs no body, then it is the next one's turn)
      K = await IDRAUM.mache(
        { c, bild, punkte: k.punkte, maske: k.maske, was: k.was, hoehe: IDFORM.hoehe(k.was) },
        async M => {
          D = await IDFINDEN.wie(c, p.b || {}, M, k, IDAUGE);
          if (!D) throw KEINS;
          Object.assign(d, { was: D.was, name: heisst(D.was), hoehe: D.hoehe, M });
          stand(p, 'rechnet');
          // (with its legs and its roof in the outline the book may know it after all: then no body is needed)
          N = await muster(p, M, true);
          haus = RAUMART.bau(D.was);
          if (N || haus) throw KEINS;
          return { was: d.was, hoehe: d.hoehe };
        }
      ).catch(e => (e === KEINS ? null : geht('mache')(e)));
      if (K || N || haus) break;
    }
    if (N && (await gebaut(p, N, D))) return void S.ms.push(performance.now() - t);
    if (haus) return schnitt(p, D);
    const was = K ? IDFINDEN.mitMass(D, K.mass) : '';
    if (was && was !== d.was) Object.assign(d, { was, name: heisst(was) });
    const Q = K && (await IDRAUM.stueck(K, { was: d.was, name: d.name, hoehe: d.hoehe, farbe: farbe(c, K.M), url: p.url || S.B.url || '' })), // prettier-ignore
      film = Q && Q.bild && (await drehe(bild)),
      seiten = film && [await IDAUGE.ansicht(bild, -0.5, 260), await IDAUGE.ansicht(bild, 0.6, 260)];
    if (!film || !seiten[0] || !seiten[1]) return nichts();
    d.haelt = await IDFINDEN.haelt(D, seiten.map(flaeche), IDAUGE);
    const guete = IDREIHEN.guete(D.sicher, d.haelt);
    if (!guete) return nichts();
    // (the book knows such things and says this outline is none of them: then its name is a guess)
    d.schief = guete < 2 || IDBAU.hat(d.was);
    Object.assign(d, { M: K.M, film, seite: IDRAUM.seite(K), R: await IDEIGEN.dazu(Q) });
    S.ms.push(performance.now() - t);
    stand(p, 'da');
  }
  function flaeche(B) {
    const k = IDBILD.flaeche(B.b, B.h);
    k.getContext('2d').putImageData(new ImageData(B.px, B.b, B.h), 0, 0);
    return k;
  }
  // the colour of it all together: what a garden that is shared shows of it
  function farbe(c, M) {
    const g = IDBILD.flaeche(M.b, M.h).getContext('2d', { willReadFrequently: true });
    g.drawImage(c, M.x0 * c.width, M.y0 * c.height, (M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height, 0, 0, M.b, M.h);
    return IDFORM.farbe(M, g.getImageData(0, 0, M.b, M.h).data);
  }
  // all its views side by side on one strip: the tile turns at once, long after the program beside the page has gone on to the next picture
  async function drehe(bild) {
    const L = [];
    for (const w of WINKEL) {
      const B = await IDAUGE.ansicht(bild, w, DREHT);
      if (!B) return null;
      L.push(B);
    }
    const G = await IDAUGE.ansicht(bild, WINKEL[RUHT], STEHT);
    // (every view has the same size, with room for the widest and the tallest: what stays empty in all of them goes, so that it stands on the ground and not above it)
    const { b, h } = L[0],
      X = [b, 0],
      Y = [h, 0];
    for (const { px } of L)
      for (let i = 3, n = b * h * 4; i < n; i += 4)
        if (px[i] > 40) {
          const k = i >> 2,
            x = k % b,
            y = (k / b) | 0;
          if (x < X[0]) X[0] = x;
          if (x > X[1]) X[1] = x;
          if (y < Y[0]) Y[0] = y;
          if (y > Y[1]) Y[1] = y;
        }
    if (X[1] <= X[0] || Y[1] <= Y[0]) return null;
    // (raum_runde.js leaves three pixels free round it, whatever its size)
    const f = (STEHT - 6) / (DREHT - 6);
    return G && streifen(L.map(flaeche), X, Y, { n: L.length, ruht: RUHT }, flaeche(G), f, (G.b - b * f) / 2, G.h - 3 - (h - 3) * f); // prettier-ignore
  }
  // gross: the one where it rests, f times as large, moved by x and y
  function streifen(L, X, Y, dazu, gross, f, x = 0, y = 0) {
    const F = { b: X[1] - X[0] + 1, h: Y[1] - Y[0] + 1, ...dazu };
    F.c = IDBILD.flaeche(F.b * L.length, F.h);
    L.forEach((k, i) => F.c.getContext('2d').drawImage(k, X[0], Y[0], F.b, F.h, i * F.b, 0, F.b, F.h));
    F.g = IDBILD.flaeche(F.b * f, F.h * f);
    F.g.getContext('2d').drawImage(gross, -X[0] * f - x, -Y[0] * f - y);
    return F;
  }
  // what was built, from all sides, on the stage of id_bau.js: bild(size, view) → a picture of it, and how the photograph sees it
  const vonAllen = K => [(n, view) => IDBAU.bild(K, n, view), K.passt || K.plan.view || { turn: -30, tilt: 12 }];
  async function rundum(bild, { turn, tilt }) {
    const L = [],
      von = (i, n) => bild(n, { turn: turn + (i - RUND / 2) * (360 / RUND), tilt, schatten: false });
    for (let i = 0; i < RUND; i++) {
      L.push(await von(i, DREHT));
      if (!L[i]) return null;
      if (i % 4 === 3) await pause(0);
    }
    return streifen(L, ...rand(L), { n: RUND, ruht: RUND / 2, rund: true }, await von(RUND / 2, STEHT), STEHT / DREHT); // prettier-ignore
  }
  // (thirty of them: what the graphics card holds of it goes, the photographs of timber and clay that all of them share stay)
  async function raeum(K) {
    const G = await K.netze;
    K.netze = null;
    G.traverse(({ isMesh, geometry, material: m }) => {
      if (!isMesh) return;
      geometry.dispose();
      for (const t of [m.map, m.normalMap]) if (t && t.isDataTexture) t.dispose();
    });
  }
  // what stays empty in all of the pictures goes
  function rand(L) {
    const { width: b, height: h } = L[0],
      X = [b - 1, 0],
      Y = [h - 1, 0];
    for (const k of L) {
      const px = IDBILD.px(k);
      for (let i = 3; i < px.length; i += 4)
        if (px[i] > 90) {
          const x = (i >> 2) % b,
            y = ((i >> 2) / b) | 0;
          ((X[0] = Math.min(X[0], x)),
            (X[1] = Math.max(X[1], x)),
            (Y[0] = Math.min(Y[0], y)),
            (Y[1] = Math.max(Y[1], y)));
        }
    }
    return X[1] > X[0] && Y[1] > Y[0] ? [X, Y] : [[0, b - 1], [0, h - 1]]; // prettier-ignore
  }
  function los(B) {
    if (S.B !== B) S.teil = 0;
    S.klein = false;
    S.B = B;
    for (const p of B.pins) p.d = p.d || { stand: 'wartet' };
    if (!S.sucht)
      IDRAUM.gleich().then(ja => {
        if (S.B !== B) return;
        S.fragt = !ja && !S.darf;
        frisch();
        suche(B);
        nachbau(B);
        baue(B, 's');
        if (ZWEI()) baue(B, 'z');
      });
    frisch();
  }
  IDAUGE.hoer((t, was) => {
    if (was !== 'tiefe' || !S.baut.size) return;
    S.teil = t;
    frisch();
  });

  // ---------------- into the garden ----------------
  const name = R => R.name || T('Ding aus einem Bild'),
    kennung = R => R.id || IDEIGEN.id(R);
  const steht = d => !!d.R && IDEIGEN.steht(d.R.nr);
  // (one alone is looked at first from where its picture shows it; seite: id_raum.js)
  // (halb: from its middle to its front, gbau/gb_szenen.js zumHaus; breit, hoch: for where one sees it from)
  function rezept(L, seite) {
    const M = L.map(R => ({ w: R.mass[0], h: R.mass[1], d: R.mass[2] })),
      hoch = Math.max(...M.map(m => m.h));
    if (L.length === 1)
      return {
        ...IDECKE.einzeln({ id: `idee-ding-${L[0].nr}-${++S.nr}`, name: name(L[0]), ding: kennung(L[0]), seite }),
        halb: M[0].d / 2,
        breit: Math.max(M[0].w, M[0].d),
        hoch,
      };
    const P = IDREIHEN.reihen(M);
    return {
      ...IDECKE.einzeln({ id: `idee-sammlung-${++S.nr}`, name: T('Deine Sammlung') }),
      allein: false,
      halb: Math.max(...M.map((m, i) => P[i].y + m.d / 2)),
      breit: 2 * Math.max(...M.map((m, i) => Math.abs(P[i].x) + m.w / 2)),
      hoch,
      baue(K) {
        L.forEach((R, i) => K.stell([kennung(R)], P[i].x, P[i].y));
      },
    };
  }
  // what one sees of the garden now, and what stands round D in it (V and U of IDREIHEN.blick)
  function sicht(D = []) {
    const W = stage.clientWidth,
      H = Math.max(1, stage.clientHeight),
      [l, r] = window.GGFENSTER && window.GGFENSTER.neben ? window.GGFENSTER.neben() : [0, 0],
      { bauten = [], geplant = [], baeume = [], straeucher = [] } = GGSZENEN.umfeld(),
      // (a planned pavilion hides what is behind it as a house does; what it is all about is among the planned things too)
      neu = geplant.filter(q => !q.fl && !D.some(d => GBFORM.drin(q.P, d.x, d.y))).map(q => ({ P: q.P, h: 2.4 }));
    return [
      { t: Math.tan((cam.fov * Math.PI) / 360), breit: W / H, frei: Math.max(0.35, (W - l - r) / W), neben: (l - r) / H }, // prettier-ignore
      { bauten: bauten.concat(neu), baeume, straeucher, boden: (x, y) => (KERN.ground ? KERN.ground(x, y) : 0) },
    ];
  }
  // into the hand, to its best place and down, in one; false: no place for it. Of the places that would do the one is taken where it can be seen from its front
  function stelle(L, seite = 0) {
    if (GGSZENEN.faengt()) GGSZENEN.ende();
    const Z = GBSZENEN.dazu(rezept(L, seite));
    GGSZENEN.waehle(Z.id);
    const [V, U] = sicht(),
      O = GGSZENEN.orte(Z.id),
      wie = O.map((o, i) => IDREIHEN.blick([{ x: o.x, y: o.y, b: Z.breit / 2, h: Z.hoch }], GBSZENEN.blickVon(o.az) + seite, V, U).p + i * 0.04), // prettier-ignore
      o = O[wie.indexOf(Math.min(...wie))];
    // (every call goes on to the next of them)
    for (let i = 0; i < O.length; i++) {
      GGSZENEN.dorthin();
      const q = GGSZENEN.S.platz;
      if (q && q.x === o.x && q.y === o.y) break;
    }
    const E = GGSZENEN.S.ziel && GGSZENEN.S.erg;
    return !!E && E.lv < 2 && GGSZENEN.setze() > 0;
  }
  function einer(p) {
    if (!p.d.R || steht(p.d)) return;
    if (stelle([p.d.R], p.d.seite)) zeig([p.d.R], p.d.seite);
    else toast(T('Dafür ist gerade kein Platz frei. Klick im Garten auf die Stelle, wo es hin soll.'), 4600);
    frisch();
  }
  // (where there is no room for both the garden comes first)
  function platz(ja) {
    const k = ja && matchMedia('(max-width:900px)').matches;
    if (k === S.klein) return;
    S.klein = k;
    if (H) H.male();
  }
  // all that are finished and not there yet: together where there is room for that, else in smaller groups; one step back takes all of them
  function alle(B) {
    const L = offen(B).map(p => p.d.R),
      G = window.GG;
    let da = 0;
    const tue = A => {
      if (!A.length) return;
      if (stelle(A)) {
        da += A.filter(R => IDEIGEN.steht(R.nr)).length;
        // (what had a tree in its way finds a place of its own)
        const fehlt = A.length > 1 ? A.filter(R => !IDEIGEN.steht(R.nr)) : [];
        fehlt.forEach(R => tue([R]));
      } else if (A.length > 1) {
        const m = Math.ceil(A.length / 2);
        tue(A.slice(0, m));
        tue(A.slice(m));
      } else if (GGSZENEN.faengt()) GGSZENEN.ende();
    };
    if (G && G.verlauf && G.verlauf.gruppe) G.verlauf.gruppe(T('Deine Sammlung'), () => tue(L));
    else tue(L);
    toast(da < L.length ? T('{n} von {m} stehen, für mehr ist kein Platz frei. „Rückgängig“ nimmt alle zurück.', { n: da, m: L.length }) : T('Alle {n} stehen im Garten. Ziehen verschiebt, „Rückgängig“ nimmt alle zurück.', { n: da }), 5600); // prettier-ignore
    if (da) zeig(L);
    frisch();
  }
  // all that has just been put there is to be seen, in a telephone's narrow picture and beside an open window too
  function zeig(L, seite) {
    platz(true);
    hinsehen(L, seite);
    // (GGSZENEN.dorthin looks at the place of the last one a moment later once more)
    setTimeout(() => hinsehen(L, seite), 60);
  }
  function hinsehen(L, seite = 0) {
    const G = window.GG,
      I = L.map(R => ({ R, it: ding(R) })).filter(e => e.it),
      D = I.map(({ R, it }) => ({ x: it.x, y: it.y, b: Math.max(R.mass[0], R.mass[2]) / 2, h: R.mass[1] }));
    if (!D.length || !G || !G.schau) return;
    const [V, U] = sicht(D),
      B = IDREIHEN.blick(D, GBSZENEN.blickVon(I[0].it.az) + seite, V, U);
    G.schau(B.x, B.y, U.boden(B.x, B.y) + B.h, B.r, B.el, B.az);
  }
  const ding = R => GBAU.state.items.find(i => i.typ === 'ding' && (i.o.moebel || []).some(m => String(m.d).endsWith('-' + R.nr))); // prettier-ignore
  const offen = B => B.pins.filter(p => p.d && p.d.stand === 'da' && !p.d.schief && !steht(p.d));
  // somebody took something else out of this picture, or made it taller: that is the tile's thing now
  async function uebernimm(B, I) {
    const p = B && B.pins.find(q => q.I === I),
      D = IDDING.S;
    const baut = D.art === 'bau' && D.B;
    if (!p || !p.d || D.I !== I || D.wahl !== 'form' || !(baut || (D.art === 'raum' && D.K))) return;
    const q = { was: D.was, name: D.name, hoehe: D.hoehe, M: D.M, R: baut ? D.RB : D.R3, wo: (D.punkte || []).slice(), ki: !!(baut && !baut.muster) }, // prettier-ignore
      K = D.K,
      c = p.bild.c;
    S.zu = true; // (the program beside the page still holds its picture: the queue waits)
    try {
      if (baut) {
        q.R = q.R || (await IDEIGEN.dazu(await IDBAU.stueck(baut, { ...q, url: p.url || B.url || '' })));
        const film = q.R && (await rundum(...vonAllen(baut)));
        if (film) (Object.assign(p.d, q, { film, seite: IDBAU.seite(baut), schief: false }), stand(p, 'da'));
        return;
      }
      if (!q.R)
        q.R = await IDEIGEN.dazu(await IDRAUM.stueck(K, { ...q, farbe: farbe(c, q.M), url: p.url || B.url || '' }));
      const film = K.bild && (await drehe(K.bild));
      if (q.R && film) {
        Object.assign(p.d, q, { film, seite: IDRAUM.seite(K), schief: false });
        stand(p, 'da');
      }
    } finally {
      S.zu = false;
    }
  }

  // ---------------- its part of the window ----------------
  let H = null; // { el, knopf, male } of ideen.js
  const KACHELN = new WeakMap();
  // (as object-fit: cover shows it; with M only the thing, at the same place, or by itself and as large as it stands there)
  function foto(c, M, allein) {
    const [u, v, b, h] = allein ? [M.x0 * c.width, M.y0 * c.height, (M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height] : [0, 0, c.width, c.height], // prettier-ignore
      f = allein ? STEHT / Math.max(b, h) : Math.max(328 / b, 264 / h),
      k = allein ? IDBILD.flaeche(b * f, h * f) : IDBILD.flaeche(328, 264),
      g = k.getContext('2d'),
      x = (k.width - b * f) / 2 - u * f,
      y = (k.height - h * f) / 2 - v * f;
    g.imageSmoothingQuality = 'high';
    if (M) {
      const m = IDBILD.flaeche(M.b, M.h),
        q = m.getContext('2d'),
        d = q.createImageData(M.b, M.h);
      for (let i = 0; i < M.a.length; i++) d.data[i * 4 + 3] = M.a[i];
      q.putImageData(d, 0, 0);
      g.drawImage(m, x + M.x0 * c.width * f, y + M.y0 * c.height * f, (M.x1 - M.x0) * c.width * f, (M.y1 - M.y0) * c.height * f); // prettier-ignore
      g.globalCompositeOperation = 'source-in';
    }
    g.drawImage(c, x, y, c.width * f, c.height * f);
    return k;
  }
  function kachel(p, i) {
    const { el, knopf } = H,
      E = { stand: '', M: null, film: null };
    E.bild = knopf('pin', { class: 'b', 'data-w': String(i) });
    E.text = el('b', {});
    E.dazu = el(
      'small',
      { hidden: '' },
      T('Hier ist sich der Planer unsicher. Tippe aufs Bild und zeig selbst, was du meinst.')
    );
    E.haus = el('small', { hidden: '' }, T('Bisher nur ausgeschnitten. Beim Nachbauen wird es ganz, auch von hinten.'));
    E.hin = knopf('shin', { class: 'gg-btn', 'data-w': String(i) });
    E.bau = knopf('sbau', { class: 'gg-btn', 'data-w': String(i), hidden: '' }, T('Nachbauen'));
    E.li = el('li', {}, E.bild, E.text, E.dazu, E.haus, E.hin, E.bau);
    // the pointer goes from one edge of the tile to the other, the thing turns with it
    E.bild.addEventListener('pointermove', e => {
      if (!E.zeig) return;
      const r = E.bild.getBoundingClientRect();
      clearTimeout(E.uhr);
      E.schwingt = false;
      E.zeig(Math.round(((e.clientX - r.left) / r.width) * (E.film.n - 1)));
    });
    E.bild.addEventListener('pointerleave', () => E.zeig && E.zurueck());
    return E;
  }
  function buehne(E, { c, g: gross, b, h, n, ruht, rund }) {
    const k = IDBILD.flaeche(gross.width, gross.height),
      g = k.getContext('2d');
    let da = -1;
    k.className = 'd';
    E.zeig = i => {
      i = rund ? (i + 2 * n) % n : Math.max(0, Math.min(n - 1, i));
      if (i === da) return;
      g.clearRect(0, 0, k.width, k.height);
      if (i === ruht) g.drawImage(gross, 0, 0);
      else g.drawImage(c, i * b, 0, b, h, 0, 0, k.width, k.height);
      da = i;
    };
    // back to where it rests, step by step
    E.zurueck = () => {
      clearTimeout(E.uhr);
      if (da === ruht) return;
      E.zeig(da + Math.sign(ruht - da));
      E.uhr = setTimeout(E.zurueck, 34);
    };
    E.zeig(ruht);
    return k;
  }
  // it has just been finished: once to one side and the other, so that one sees it is a body; what was built once round, so that one sees its back
  function schwinge(E) {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const t0 = performance.now(),
      { n, ruht, rund } = E.film,
      dauer = rund ? 3600 : 2100;
    E.schwingt = true;
    requestAnimationFrame(function s(t) {
      const q = Math.min(1, (t - t0) / dauer);
      if (!E.schwingt) return;
      if (rund) E.zeig(Math.round(ruht + n * q * q * (3 - 2 * q)));
      else E.zeig(Math.round(ruht + Math.sin(q * 2 * Math.PI) * (1 - q * 0.35) * (q < 0.5 ? n - 1 - ruht : ruht)));
      if (q < 1) requestAnimationFrame(s);
      else E.schwingt = false;
    });
  }
  const SAGT = { wartet: '', sucht: 'Sucht das Ding …', gefunden: 'Ausgeschnitten', baut: 'Baut es …', rechnet: 'Macht es räumlich …' }; // prettier-ignore
  function zeige(p, i) {
    const d = p.d;
    if (!KACHELN.has(p)) KACHELN.set(p, kachel(p, i));
    const E = KACHELN.get(p),
      da = d.stand === 'da',
      haus = d.stand === 'schnitt',
      hier = da && steht(d),
      lesbar = !!p.bild && p.bild.lesbar,
      was = d.name || T('Ding aus einem Bild');
    if (!E.f || E.lesbar !== lesbar) {
      if (E.f) E.f.remove();
      E.lesbar = lesbar;
      E.f = lesbar ? foto(p.bild.c) : H.el('img', { src: p.klein || '', alt: '', referrerpolicy: 'no-referrer' });
      E.f.classList.add('f');
      E.bild.prepend(E.f);
    }
    if (haus && E.film !== d.M) {
      if (E.d) E.d.remove();
      E.d = foto(p.bild.c, (E.film = d.M), true);
      E.d.className = 'd';
      E.zeig = null;
      E.bild.append(E.d);
    }
    if (d.M && E.M !== d.M && !da && !haus && d.stand !== 'nichts') {
      if (E.s) E.s.remove();
      E.s = foto(p.bild.c, (E.M = d.M));
      E.s.className = 's';
      E.bild.append(E.s);
    }
    if (da && E.film !== d.film) {
      if (E.d) E.d.remove();
      E.d = buehne(E, (E.film = d.film));
      E.bild.append(E.d);
      schwinge(E);
    }
    if (E.stand !== d.stand) E.li.className = E.stand = d.stand;
    E.li.classList.toggle('nach', !!d.nach);
    E.li.classList.toggle('steht', hier);
    const text = da || haus ? was : d.stand === 'nichts' ? T('Hier hebt sich nichts gut ab, tippe selbst.') : T(SAGT[d.stand]); // prettier-ignore
    if (E.text.textContent !== text) E.text.textContent = text;
    E.dazu.hidden = !da || !d.schief;
    E.haus.hidden = E.bau.hidden = !haus;
    const sagt = da || haus ? T('{n}: etwas anderes aus diesem Bild nehmen', { n: was }) : T('Diese Idee ansehen');
    if (E.bild.title !== sagt) ((E.bild.title = sagt), E.bild.setAttribute('aria-label', sagt));
    const tut = hier ? T('Steht, hingehen') : d.schief ? T('Trotzdem hinstellen') : T('In den Garten');
    E.hin.hidden = !da;
    if (E.hin.textContent !== tut) ((E.hin.textContent = tut), E.hin.setAttribute('aria-label', `${was}: ${tut}`));
    return E.li;
  }
  function stand(p, s) {
    p.d.stand = s;
    frisch();
  }
  function zahlen(B) {
    const n = B.pins.length,
      da = B.pins.filter(p => p.d && p.d.stand === 'da').length,
      // (nothing found, or a building that waits for somebody to have it built)
      leer = B.pins.filter(p => p.d && ['nichts', 'schnitt'].includes(p.d.stand)).length;
    return {
      n,
      da,
      leer,
      fertig: da + leer === n,
      gut: B.pins.filter(p => p.d && p.d.stand === 'da' && !p.d.schief).length,
      // (these need the network that sees in three dimensions; as long as something is being looked for or built nobody is asked about it)
      rest: !B.laeuft && B.pins.every(p => !p.d || p.d.ohne || ['da', 'schnitt', 'nichts'].includes(p.d.stand)) ? n - da - leer : 0, // prettier-ignore
    };
  }
  // what stays the same elements for as long as the board is open
  function feld(B, h) {
    H = h;
    const { el, knopf } = h;
    if (!B.feld) {
      const F = (B.feld = {});
      F.sagt = el('p', { class: 'wie', role: 'status' });
      F.balken = el('div', { class: 'gp-id-balken', 'aria-hidden': 'true' }, el('i'));
      F.darf = knopf('sdarf', { class: 'gg-btn pri' }, T('Alle in 3D machen, lädt einmal 20 MB'));
      F.ul = el('ul', { class: 'gp-id-samm' });
      F.alle = knopf('salle', { class: 'gg-btn pri' });
      F.klein = el('div', { class: 'gp-id-steht' }, (F.stehen = el('b')), knopf('sbilder', { class: 'gg-btn' }, T('Zurück zu den Bildern'))); // prettier-ignore
      F.fuss = el('div', { class: 'gp-id-tu' }, F.alle);
    }
    frisch(B);
    return B.feld;
  }
  function frisch(B = S.B) {
    const F = B && B.feld;
    if (!F || !H) return;
    const { n, da, leer, fertig, gut, rest } = zahlen(B),
      L = offen(B),
      fragt = S.fragt && !S.darf && rest > 0;
    F.sagt.textContent = fragt
      ? da
        ? T('{a} von {n} sind in 3D fertig. Für die anderen lernt der Planer einmal räumlich sehen.', { a: da, n })
        : T('{n} Bilder sind da. Der Planer holt aus jedem das Ding heraus.', { n })
      : S.teil > 0 && S.teil < 1
        ? T('Lernt einmal räumlich sehen … {p} %', { p: Math.round(S.teil * 100) })
        : fertig
          ? gut < n
            ? T('{a} von {n} sind in 3D gut geworden. Bei den anderen hilft ein Tippen aufs Bild.', { a: gut, n })
            : T('Alle {n} sind in 3D fertig', { n })
          : T('{a} von {n} sind in 3D fertig …', { a: da, n });
    F.balken.firstChild.style.width = `${(100 * (da + leer)) / (n || 1)}%`;
    F.balken.hidden = fertig || fragt;
    F.darf.hidden = !fragt || S.ki;
    F.darf.textContent = da ? T('Die anderen auch, lädt einmal 20 MB') : T('Alle in 3D machen, lädt einmal 20 MB');
    const stehen = B.pins.filter(p => p.d && steht(p.d)).length;
    // (all of it taken back: the pictures again)
    if (S.klein && !stehen) return platz(false);
    F.stehen.textContent = stehen === 1 ? T('Steht im Garten') : T('{n} Dinge stehen im Garten', { n: stehen });
    const LI = B.pins.map(zeige);
    if (LI.length !== F.ul.children.length || LI.some((e, i) => F.ul.children[i] !== e)) F.ul.replaceChildren(...LI);
    F.fuss.hidden = fragt && !da;
    F.alle.disabled = !L.length;
    const text = !L.length && da ? T('Alle stehen im Garten') : L.length === 1 ? T('In den Garten') : L.length ? T('Alle {n} in den Garten', { n: L.length }) : T('Alle in den Garten'); // prettier-ignore
    if (F.alle.textContent !== text) F.alle.textContent = text;
  }
  function klick(w, v) {
    const B = S.B,
      p = B && v !== undefined && B.pins[+v];
    if (w === 'shin') p && (steht(p.d) ? zeig([p.d.R], p.d.seite) : einer(p));
    else if (w === 'sbau') p && nachbauen(p);
    else if (w === 'salle') B && alle(B);
    else if (w === 'sbilder') platz(false);
    else if (w === 'sdarf') ((S.darf = true), (S.fragt = false), frisch());
    else return false;
    return true;
  }
  return { S, geht, los, feld, frisch, klick, uebernimm, nachPlan };
})();
