// ===================== natur-aufbau 3: „Aufbau und Zeitplan“ – the fold in the sheet of the production, the ways on the workshop's floor (GGFLAUF) =====================
// Falko, 24.12.2026, 16:22: „… Aufbau der Werkstatt, der optimiert werden könnte … wie man alleine oder zu zweit die Stirnholzbretter baut … auch gerne Zeit- und Kostenschätzung für die
// Klingenholzwerkstatt vor Ort … integriert … in den Garten“. A block of boards on the clock, for one or for two (fert/fert_plan.js), what shortens it – five things at most, each a switch –,
// and how far everything is carried (fert/fert_lauf.js): the ways lie on the floor as thin lines, one click stands the workshop so that nobody bumps into anything. One „Rückgängig“.
//   GGFLAUF.falte(auf, R)      the fold (auf: GGFKETTE's way to make one)        .klick(e) .eingabe(e)  → true when the sheet has to be drawn anew
//   GGFLAUF.zeige(bool)        the ways on the floor        .umstellen() → Promise: the workshop stood anew        .zurueck()        .Z  what is chosen, kept in this browser
import * as THREE from 'three';
import { cam, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { SAVE } from '../core/save.js';
import { toast } from '../audio/audio.js';
import { P } from '../game/walkable.js';
import { FABLAUF as A } from '../fert/fert_ablauf.js';
import { FPLAN } from '../fert/fert_plan.js';
import { FLAUF } from '../fert/fert_lauf.js';
import { WPLATZ } from '../werk/platz.js';
import { WSTUECK } from '../werk/platz_stueck.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GPLAN } from '../gplan/gplan.js';
import { WPREIN } from '../werk/platz_rein.js';
import { GGFKETTE as K } from './gg_fertigung_kette.js';
import { GGFPLATZ } from './gg_fertigung_platz.js';
export const GGFLAUF = (() => {
  const { max, min, round, floor, ceil, hypot, abs, PI } = Math,
    { de, esc } = K,
    KEY = 'pav-fertigung-lauf-v1',
    obj = v => !!v && typeof v === 'object' && !Array.isArray(v),
    rund = v => (v >= 100 ? round(v / 10) * 10 : round(v));
  // ---------------------------------------------------------------- what is chosen ----------------------------------------------------------------
  const AN = ['abend', 'schleifer', 'auslauf', 'wagen'];
  function sauber(v) {
    const Z = { v: 1, leute: 2, bloecke: 1, wann: 'wochenende', an: {} };
    if (!obj(v) || v.v !== 1) return Z;
    if (v.leute === 1) Z.leute = 1;
    if ([1, 2, 3].includes(v.bloecke)) Z.bloecke = v.bloecke;
    if (v.wann === 'taeglich') Z.wann = 'taeglich';
    if (obj(v.an)) for (const k of AN) if (v.an[k]) Z.an[k] = true;
    return Z;
  }
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, {
      owner: 'Fertigung: Zeitplan, allein oder zu zweit',
      kind: 'json',
      def: null,
      check: v => v === null || (obj(v) && v.v === 1),
    });
  const lies = () => {
    try {
      return SAVE.get(KEY);
    } catch {
      return null;
    }
  };
  const Z = sauber(lies()),
    F = { auf: null, wege: false, vorher: null, laeuft: false };
  function merke() {
    try {
      SAVE.set(KEY, Z);
    } catch (e) {
      console.warn('fertigung lauf', e);
    }
  }
  // ---------------------------------------------------------------- the reckoning, once for the same question ----------------------------------------------------------------
  const M = new Map();
  function plan(J, dazu = {}) {
    const o = Object.assign({ leute: Z.leute, bloecke: Z.bloecke, wann: Z.wann, stunden: K.Z.stunden, abend: !!Z.an.abend, schleifer: Z.an.schleifer ? 2 : 1, auslauf: !!Z.an.auslauf }, dazu), // prettier-ignore
      sig = JSON.stringify([o, J.schritte.map(z => [z.weg, round(z.m * 100), round(z.a * 100), z.w, z.p]), J.block.n, J.cnc && round(J.cnc.min * 10)]); // prettier-ignore
    if (!M.has(sig)) {
      if (M.size > 60) M.clear();
      M.set(sig, FPLAN.plane(J, o));
    }
    return M.get(sig);
  }
  let wm = { sig: '', W: null };
  const wege = J => {
    const G = WPLATZ.gebaeude(),
      L = WPLATZ.liste();
    if (!G || L.filter(E => !E.weg).length < 4) return null;
    const sig = JSON.stringify([L.map(E => [E.key, E.x, E.y, E.az, E.w, E.d, !!E.weg]), G.key, G.l, G.d, G.offen, J.schritte.map(z => z.da && z.weg), J.block.n, J.block.kilo]); // prettier-ignore
    if (wm.sig !== sig) wm = { sig, W: FLAUF.wege(L, J, { G }) };
    return wm.W;
  };
  // ---------------------------------------------------------------- the picture of the days ----------------------------------------------------------------
  const GRUPPE = { block: 'Leimen und Sägen', fraes: 'Flächen und Kanten', schleif: 'Schleifen', rauch: 'Räuchern', oel: 'Ölen', ende: 'Packen' }; // prettier-ignore
  function tage(p) {
    const a = floor(min(...p.tage.map(T => T.von)) / 60) * 60,
      b = ceil(max(...p.tage.map(T => T.bis)) / 60) * 60,
      x = t => ((max(a, min(b, t)) - a) / (b - a)) * 100,
      schritt = b - a > 480 ? 120 : 60,
      stunden = [];
    for (let t = a; t <= b; t += schritt) stunden.push(t);
    const zwei = p.o.leute > 1,
      balken = e =>
        `<i class="${e.g}${e.paar ? ' paar' : ''}" style="left:${x(e.von).toFixed(2)}%;width:${max(0.7, x(e.bis) - x(e.von) - 0.25).toFixed(2)}%;--l:${e.paar ? 0 : e.wer}" title="${esc(`${e.name}, ${FPLAN.uhr(e.von)} bis ${FPLAN.uhr(e.bis)} Uhr${zwei ? (e.paar ? ', zu zweit' : '') : ''}`)}">${x(e.bis) - x(e.von) > 11 ? `<span>${esc(e.name)}</span>` : ''}</i>`,
      warten = T => {
        // what goes on by itself, as one line under it: the glue, the box, the oil
        const L = [];
        for (const e of T.warten.filter(q => q.id !== 'waessern').sort((u, v) => u.von - v.von)) {
          const v = L[L.length - 1];
          if (v && v.id === e.id && e.von <= v.bis + 5) v.bis = max(v.bis, e.bis);
          else L.push(Object.assign({}, e));
        }
        return L.filter(e => x(e.bis) - x(e.von) > 1.5)
          .map(
            e =>
              `<u style="left:${x(e.von).toFixed(2)}%;width:${(x(e.bis) - x(e.von)).toFixed(2)}%" title="${esc(`${e.name} ${e.id === 'raeuchern' ? 'wirkt' : 'trocknet'} von allein`)}">${x(e.bis) - x(e.von) > 14 ? esc(`${e.name} ${e.id === 'raeuchern' ? 'wirkt' : 'trocknet'}`) : ''}</u>`
          ) // prettier-ignore
          .join('');
      };
    const da = new Set(p.tage.flatMap(T => T.balken.map(e => e.g)));
    return `<div class="ffl" style="--n:${p.o.leute}"><div class="ffl-uhr"><span></span><div>${stunden.map(t => `<em style="left:${x(t).toFixed(2)}%">${t / 60}</em>`).join('')}</div></div>${p.tage
      .map(T => {
        const w = floor((T.tag - p.erst) / 7),
          wort = T.balken
            .filter(e => !e.paar || !e.wer)
            .map(e => `${e.name} ${FPLAN.uhr(e.von)} bis ${FPLAN.uhr(e.bis)}`)
            .join(', ');
        return `<div class="ffl-tag"><b title="${esc(FPLAN.tag(T.tag * 1440, p.erst * 1440))}">${T.name.slice(0, 2)}${w > 0 ? `<small>+${w} Wo.</small>` : ''}</b><div class="ffl-bahn" role="img" aria-label="${esc(`${T.name}: ${wort}`)}">${T.balken
          .filter(e => !e.paar || !e.wer)
          .map(balken)
          .join('')}${warten(T)}</div></div>`;
      })
      .join('')}<p class="ffl-farben">${Object.entries(GRUPPE)
      .filter(([g]) => da.has(g))
      .map(([g, n]) => `<span><i class="${g}"></i>${n}</span>`)
      .join('')}</p></div>`;
  }
  // ---------------------------------------------------------------- what shortens it ----------------------------------------------------------------
  // how much sooner everything is sanded, in the words of a calendar
  function frueher(p, q) {
    const we = v => new Set(v.tage.filter(T => T.tag >= v.erst && T.tag * 1440 <= v.schliff).map(T => (v.o.wann === 'wochenende' ? floor((T.tag - 5) / 7) : T.tag))).size, // prettier-ignore
      d = we(p) - we(q);
    if (d > 0) return `−${d} ${p.o.wann === 'wochenende' ? (d > 1 ? 'Wochenenden' : 'Wochenende') : d > 1 ? 'Tage' : 'Tag'}`; // prettier-ignore
    const m = (p.schliff - q.schliff) % 1440,
      gleich = floor(p.schliff / 1440) === floor(q.schliff / 1440);
    if (gleich && m >= 10)
      return m >= 75 ? `${de(round(m / 30) / 2, 1)} Std. früher` : `${round(m / 5) * 5} min früher`;
    const h = p.stunden.reduce((s, e) => s + e, 0) - q.stunden.reduce((s, e) => s + e, 0);
    return h > 0.15 ? `−${round((h * 60) / 5) * 5} min Arbeit` : null;
  }
  const PACK = { kontrolle: 'lehre', verpacken: 'platz' };
  function tipps(J, p, W) {
    const satz = K.Z.satz,
      ab = (eur, min1) => {
        const je = (min1 / 60) * satz;
        return je > 0.02 ? rund((eur[0] + eur[1]) / 2 / je) : 0;
      },
      T = [],
      dazu = (id, name, eur, wie, an, bringt, bezahlt) =>
        (an || bringt) && T.push({ id, name, eur, wie, an: !!an, bringt: bringt || '', bezahlt });
    const mit = (k, v0, v1) => {
      const ohne = plan(J, { [k]: v0 }),
        q = plan(J, { [k]: v1 });
      return frueher(ohne, q);
    };
    dazu(
      'abend',
      'Am Abend vorher leimen',
      [0, 0],
      `Der Leim braucht vier Stunden Ruhe. Leimt ihr am Abend, eine gute halbe Stunde zu zweit, könnt ihr morgens gleich sägen.${Z.leute < 2 ? ' Allein geht der Block in zwei Hälften unter die Zwingen, weil der Leim nur zehn Minuten offen bleibt.' : ''}`,
      Z.an.abend,
      mit('abend', false, true)
    );
    if (Z.leute > 1)
      dazu(
        'schleifer',
        'Ein zweiter Exzenterschleifer',
        [80, 160],
        'Zu zweit wartet sonst einer auf das Gerät. Beide zusammen brauchen weniger Strom als der Trommelschleifer. Einer kann schon mit 150 anfangen, während der andere noch mit 120 schleift.',
        Z.an.schleifer,
        mit('schleifer', 1, 2)
      );
    else if (/^(serie|grob)$/.test(J.S['planen-o'].weg)) {
      const m = (J.S['planen-o'].m + J.S['planen-u'].m) * (1 - FPLAN.AUSLAUF);
      dazu(
        'auslauf',
        'Rollenbahn hinter dem Trommelschleifer',
        [40, 120],
        'Allein lauft ihr nach jedem Durchgang um die Maschine und holt die Bretter. Rollen hinter der Walze sammeln die ganze Reihe, und ihr holt sie auf einmal. Die Rollen genau so hoch wie den Tisch stellen, sonst drückt die Walze am Ende eine Kerbe. Ersparnis geschätzt.',
        Z.an.auslauf,
        `−${de(m, 1)} min je Brett`,
        ab([40, 120], m)
      );
    }
    if (W)
      dazu(
        'wagen',
        'Rollwagen für Block und Bretter',
        [60, 150],
        `Ein Wagen in Tischhöhe, zwei Böden, große Rollen mit Bremse. Er spart nur ${de(max(1, round(W.min - W.wagen.min)))} ${W.min - W.wagen.min < 1.5 ? 'Minute' : 'Minuten'} je Block. Aber den Block mit seinen ${de(round(J.block.kilo))} kg trägt niemand mehr, und die Bretter liegen nie auf dem Boden.`,
        Z.an.wagen,
        'schont den Rücken'
      );
    // (these two are ways of the chain itself: switched there, they count everywhere)
    const an = Object.entries(PACK).every(([k, v]) => J.S[k].weg === v),
      ohne = an ? A.rechne(K.E(Object.assign({}, K.wege(), { kontrolle: 'auge', verpacken: 'hand' }))) : J,
      nach = an ? J : A.rechne(K.E(Object.assign({}, K.wege(), PACK))),
      m = ohne.S.kontrolle.m + ohne.S.verpacken.m - nach.S.kontrolle.m - nach.S.verpacken.m,
      eur = [120, 320];
    if (an || (J.S.kontrolle.weg === 'auge' && J.S.verpacken.weg === 'hand'))
      dazu(
        'pack',
        'Ein Platz zum Prüfen und Packen',
        eur,
        'Ein Anschlag mit den drei Brettmaßen zeigt sofort, ob es passt. Eine Lampe flach von der Seite zeigt jeden Schleifkringel. Daneben die drei Kartongrößen gefaltet, Papier, Pflegezettel und Klebeband, alles im Griff. Dann alle Bretter hintereinander.',
        an,
        `−${de(m, 1)} min je Brett`,
        ab(eur, m)
      );
    return T;
  }
  const preis = t => (t.eur[1] < 1 ? 'nichts zu kaufen' : `${de(rund(t.eur[0]))}–${de(rund(t.eur[1]))} €`) + (t.bezahlt ? `, bezahlt nach etwa ${de(t.bezahlt)} Brettern` : ''); // prettier-ignore
  const zeile = t => {
    const auf = F.auf === t.id;
    return `<div class="ff-tipp${t.an ? ' an' : ''}"><input type="checkbox" id="ffl-${t.id}" data-lauf="${t.id}"${t.an ? ' checked' : ''}><label for="ffl-${t.id}"><b>${esc(t.name)}</b><small>${preis(t)}</small></label><span class="ff-br">${esc(t.bringt)}</span><button type="button" class="ff-link" data-laufauf="${t.id}" aria-expanded="${auf}">${auf ? 'zu' : 'wie?'}</button>${auf ? `<p>${esc(t.wie)}</p>` : ''}</div>`;
  };
  // ---------------------------------------------------------------- the fold ----------------------------------------------------------------
  const wahl = (feld, L) =>
    `<div class="ffl-wahl" role="group">${L.map(([v, n]) => `<button type="button" data-lauf-${feld}="${v}" aria-pressed="${String(Z[feld]) === String(v)}">${n}</button>`).join('')}</div>`;
  function wegeHtml(J, W) {
    if (!W) return '<p class="gg-leise">In diesem Entwurf steht keine Werkstatt mit Maschinen.</p>';
    const eng = W.stoesst.length,
      name = k => (W.stationen[k].name === FLAUF.NAME[k] ? W.stationen[k].name : `${FLAUF.NAME[k]}: ${W.stationen[k].name}`), // prettier-ignore
      V0 = F.vorher;
    return `<p>${V0 ? `Umgestellt sind es rund <b>${de(rund(W.m))} m</b> je Block statt ${de(rund(V0.m))}.` : `Für einen Block lauft ihr rund <b>${de(rund(W.m))} m</b>, ${de(max(1, round(W.min)))} Minuten.`} ${
      Z.an.wagen ? `Mit dem Rollwagen bleiben ${de(rund(W.wagen.m))} m. ` : ''
    }${
      eng
        ? `Mehr als die Wege stört die Enge: An ${{ 1: 'einer Stelle', 2: 'zwei Stellen', 3: 'drei Stellen', 4: 'vier Stellen', 5: 'fünf Stellen' }[eng] || `${eng} Stellen`} stoßt ihr an. ${esc(W.stoesst[0].text)}`
        : 'Nirgends stößt etwas an.'
    }</p>
<div class="ff-knoepfe"><button type="button" class="gg-btn" data-akt="lauf-wege" aria-pressed="${F.wege}">${F.wege ? 'Wege ausblenden' : 'Wege zeigen'}</button>${
      V0
        ? '<button type="button" class="gg-btn" data-akt="lauf-zurueck">Wieder wie vorher</button>'
        : `<button type="button" class="gg-btn" data-akt="lauf-um"${F.laeuft ? ' disabled' : ''}>${F.laeuft ? 'Rechnet …' : 'So aufbauen'}</button>`
    }</div>${
      F.wege
        ? `<ol class="ffl-orte">${reihe(W)
            .map(k => `<li>${esc(name(k))}</li>`)
            .join('')}</ol>`
        : ''
    }<p class="gg-leise">„So aufbauen“ stellt Bänke und Maschinen auf kurze Wege, mit Platz zum Stehen und für langes Holz. Geölt wird ${de(FLAUF.STAUB, 1)} m weg vom Schleifstaub, der Generator steht fünf Meter abseits, seine Abgase sind giftig. Blockbandsäge und Fräse bleiben, wo sie sind.</p>`;
  }
  const kurz = J => {
    const p = plan(J),
      m = FPLAN.satz(p).kurz.match(/(an einem Wochenende|an \S+ Wochenenden|an einem Tag|in \S+ Tagen)/);
    return `${Z.leute > 1 ? 'zu zweit' : 'allein'} ${m ? m[1] : ''}`;
  };
  function html(J) {
    const p = plan(J),
      s = FPLAN.satz(p),
      W = wege(J),
      T = tipps(J, p, W),
      h = p.stunden.map(v => de(v, v < 10 ? 1 : 0));
    return `<div class="ffl-kopf">${wahl('leute', [
      [1, 'allein'],
      [2, 'zu zweit'],
    ])}${wahl('bloecke', [
      [1, '1 Block'],
      [2, '2'],
      [3, '3'],
    ])}${wahl('wann', [
      ['wochenende', 'am Wochenende'],
      ['taeglich', 'jeden Tag'],
    ])}</div>
<p><b>${esc(s.kurz)}</b> ${esc(s.dann)}</p>
${tage(p)}
<p>${p.o.leute > 1 ? `Ihr arbeitet ${h[0]} und ${h[1]} Stunden für ${de(p.n)} Bretter.` : `Das sind ${h[0]} Stunden für ${de(p.n)} Bretter.`}${p.eng ? ` Am längsten dauert: ${esc(p.eng.name)}, ${de(p.eng.min / 60, 1)} Stunden.` : ''}</p>
${T.length ? `<h5>Das macht es leichter</h5>${T.map(zeile).join('')}` : ''}
<h5>Wege in der Werkstatt</h5>${wegeHtml(J, W)}
<p class="gg-leise">Angenommen: Beginn um neun, mittags eine halbe Stunde Pause, am Generator läuft immer nur eine große Maschine, ein ganzer Block hat Platz zum Trocknen.${p.stufen > 1 ? ' Allein wird in zwei Hälften geleimt.' : ''} Preise sind geschätzt. Der Arbeitstag steht unter „Meine Zahlen“.</p>`;
  }
  const falte = (auf, R) => auf('lauf', 'Aufbau und Zeitplan', kurz(R.J), () => html(R.J));
  // ---------------------------------------------------------------- the ways on the floor ----------------------------------------------------------------
  // every station once, in the order of the first visit
  const reihe = W => W.folge.filter((k, i) => W.folge.findIndex(q => W.stationen[q].key === W.stationen[k].key) === i);
  const N = { g: null, m: null, z: null, sig: '' };
  const hoehe = (x, y) => (KERN.ground ? KERN.ground(x, y) || 0 : 0);
  function ziffern() {
    if (N.z) return N.z;
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 128;
    const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) {
      x.fillStyle = '#2c2721';
      x.beginPath();
      x.arc(64 + i * 128, 64, 58, 0, PI * 2);
      x.fill();
      x.fillStyle = '#fff8ec';
      x.font = '700 78px Georgia, serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(String(i + 1), 64 + i * 128, 70);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return (N.z = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 })); // prettier-ignore
  }
  function raeume() {
    if (!N.g) return;
    N.g.removeFromParent();
    for (const m of N.g.children) m.geometry.dispose();
    N.g = null;
    markDirty(true);
  }
  function zeichne() {
    raeume();
    if (!F.wege) return;
    const J = K.rechnung().J,
      W = wege(J),
      G = WPLATZ.gebaeude();
    if (!W || !W.teile.length) return;
    N.m =
      N.m ||
      new THREE.MeshBasicMaterial({ color: 0xd9822b, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -10 }); // prettier-ignore
    const pos = [],
      ix = [],
      punkt = (x, y) => {
        const v = V(x, y, hoehe(x, y) + 0.04);
        pos.push(v.x, v.y, v.z);
        return pos.length / 3 - 1;
      },
      oft = new Map();
    for (const e of W.teile) {
      // the same way walked again lies beside the first
      const key = [W.stationen[e.von].key, W.stationen[e.nach].key].sort().join(),
        n = oft.get(key) || 0,
        b = 0.014 + 0.004 * min(6, e.gaenge),
        Q = glatt(e.punkte);
      oft.set(key, n + 1);
      const L = Q.map((p, i) => {
        const a = Q[max(0, i - 1)],
          c = Q[min(Q.length - 1, i + 1)],
          l = hypot(c[0] - a[0], c[1] - a[1]) || 1;
        return { p, n: [-(c[1] - a[1]) / l, (c[0] - a[0]) / l], t: [(c[0] - a[0]) / l, (c[1] - a[1]) / l] };
      });
      let v = null;
      for (const q of L) {
        const s = n * 0.09,
          l = punkt(q.p[0] + q.n[0] * (s + b), q.p[1] + q.n[1] * (s + b)),
          r = punkt(q.p[0] + q.n[0] * (s - b), q.p[1] + q.n[1] * (s - b));
        if (v) ix.push(v[0], v[1], l, v[1], r, l);
        v = [l, r];
      }
      // an arrow in its middle says where to
      const m = L[floor(L.length * 0.55)];
      if (m && e.m > 0.8) {
        const s = n * 0.09,
          [x, y] = [m.p[0] + m.n[0] * s, m.p[1] + m.n[1] * s];
        ix.push(punkt(x + m.t[0] * 0.15, y + m.t[1] * 0.15), punkt(x + m.n[0] * 0.09, y + m.n[1] * 0.09), punkt(x - m.n[0] * 0.09, y - m.n[1] * 0.09)); // prettier-ignore
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    const band = new THREE.Mesh(g, N.m);
    // … and the stations, numbered as in the sheet, turned to the open side
    const p2 = [],
      uv = [],
      i2 = [],
      az = (G ? G.az : 0) * (PI / 180),
      re = [Math.sin(az), Math.cos(az)],
      vo = [-Math.cos(az), Math.sin(az)];
    reihe(W)
      .slice(0, 8)
      .forEach((k, i) => {
        const E = W.stationen[k],
          [x, y] = E.op || [E.x, E.y],
          r = 0.19,
          o = p2.length / 3;
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          // prettier-ignore
          const v = V(x - re[0] * a * r + vo[0] * -b * r, y - re[1] * a * r + vo[1] * -b * r, hoehe(x, y) + 0.055);
          p2.push(v.x, v.y, v.z);
          uv.push((i + (a + 1) / 2) / 8, (b + 1) / 2);
        }
        i2.push(o, o + 1, o + 2, o, o + 2, o + 3);
      });
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3));
    g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g2.setIndex(i2);
    const schild = new THREE.Mesh(g2, ziffern());
    schild.material.side = THREE.DoubleSide;
    N.g = new THREE.Group();
    N.g.name = 'fert:wege';
    N.g.add(band, schild);
    band.renderOrder = 5;
    schild.renderOrder = 6;
    for (const m of N.g.children) {
      m.raycast = () => {};
      m.userData.noMerge = true;
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = false;
    }
    scene.add(N.g);
    markDirty(true);
  }
  // corners rounded, a point every 6 cm: nobody walks round a corner like a chess piece
  function glatt(Q) {
    const L = [];
    for (let i = 1; i < Q.length; i++) {
      const [a, b] = [Q[i - 1], Q[i]],
        n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 0.06));
      for (let k = i > 1 ? 1 : 0; k <= n; k++) L.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
    let W = L;
    for (let r = 0; r < 3; r++)
      W = W.map((p, i) => {
        let x = 0,
          y = 0,
          n = 0;
        for (let k = max(0, i - 4); k <= min(W.length - 1, i + 4); k++) {
          x += W[k][0];
          y += W[k][1];
          n++;
        }
        return i && i < W.length - 1 ? [x / n, y / n] : p;
      });
    return W;
  }
  // the roof is off while one looks at them from above
  function dach() {
    if (!F.wege) return;
    const G = WPLATZ.gebaeude(),
      oben = P.mode !== 'walk';
    if (G && G.key === 'werkstatt') WSTUECK.dach(oben);
    else if (G && window.GGWERK) window.GGWERK.oeffneDach('lauf', oben ? [+G.key.slice(2)] : []);
  }
  // from high above the open side, past the crowns (eggs, as in fert/fert_platz.js): the floor is what one wants to see
  function blick() {
    const G = WPLATZ.gebaeude(),
      GG = window.GG;
    if (!G || !GG || !GG.on) return;
    const blatt = document.getElementById('ggfertigung'),
      links = blatt && !blatt.hidden ? blatt.offsetLeft + blatt.offsetWidth : 0,
      W = wege(K.rechnung().J),
      O = (W ? reihe(W).map(k => W.stationen[k].op || [W.stationen[k].x, W.stationen[k].y]) : []).map(p => WPREIN.lokal(G, p[0], p[1])), // prettier-ignore
      u = [min(-G.l / 2, ...O.map(p => p[0])), max(G.l / 2, ...O.map(p => p[0]))],
      M = WPREIN.welt(G, (u[0] + u[1]) / 2, 0.4),
      R = max(10, (u[1] - u[0]) * 1.22),
      seite = (links / (stage.clientWidth || 1)) * Math.tan((cam.fov * PI) / 360) * cam.aspect * R,
      g = PI / 180,
      z0 = hoehe(G.x, G.y),
      T = ((GPLAN.site ? GPLAN.site() : {}).trees || []).filter(t => hypot(t[0] - G.x, t[1] - G.y) < 22);
    let best = null;
    for (const [i, el] of [60, 68, 52].entries())
      for (const [j, da] of [0, 28, -28, 56, -56, 180].entries()) {
        const az = WPREIN.n360(G.az - 90 + da),
          [sa, ca] = [Math.sin(az * g), Math.cos(az * g)],
          tgt = [M[0] + ca * seite, M[1] - sa * seite],
          auge = [tgt[0] + sa * Math.cos(el * g) * R, tgt[1] + ca * Math.cos(el * g) * R, Math.sin(el * g) * R];
        let zu = 0;
        for (const u of [-0.45, -0.2, 0, 0.2, 0.45])
          for (const v of [-0.3, 0.5]) {
            const p = WPREIN.welt(G, u * G.l, v * G.d),
              D = [auge[0] - p[0], auge[1] - p[1], auge[2]];
            for (const t of T) {
              const [r, h] = [(t[2] || 2) * 1.05, t[3] || 6],
                q = [(p[0] - t[0]) / r, (p[1] - t[1]) / r, -(h * 0.61) / (h * 0.41)],
                w = [D[0] / r, D[1] / r, D[2] / (h * 0.41)],
                a = w[0] ** 2 + w[1] ** 2 + w[2] ** 2,
                b = q[0] * w[0] + q[1] * w[1] + q[2] * w[2],
                k = max(0, min(1, -b / a));
              if (hypot(q[0] + w[0] * k, q[1] + w[1] * k, q[2] + w[2] * k) < 1) {
                zu++;
                break;
              }
            }
          }
        const wert = zu + i * 0.4 + j * 0.35;
        if (!best || wert < best.wert) best = { wert, az, el, tgt: [tgt[0], tgt[1], z0 + 0.3] };
      }
    const los = () => {
      if (P.mode !== 'orbit') return;
      const d = best.az - P.az;
      Object.assign(GGFPLATZ.F, {
        von: { tgt: P.tgt.slice(), r: P.r, el: P.el, az: P.az },
        nach: { tgt: best.tgt, r: R, el: best.el, az: P.az + d - round(d / 360) * 360 },
        t: 0,
        an: true,
      });
      markDirty(true);
    };
    if (P.mode === 'orbit') return los();
    GG.ansicht('vogel', { x: G.x, y: G.y, r: R });
    setTimeout(los, 900);
  }
  function zeige(an = !F.wege, mitBlick = true) {
    an = !!an;
    if (an === F.wege) return an;
    F.wege = an;
    if (an) {
      zeichne();
      dach();
      if (mitBlick) blick();
    } else {
      raeume();
      if (window.GGWERK) {
        window.GGWERK.oeffneDach('lauf', []);
        window.GGWERK.nach();
      }
    }
    return an;
  }
  for (const e of ['gg:auswahl', 'gbau:ansicht', 'gg:flug', 'werk:platz', 'phase'])
    KERN.on(e, () => F.wege && setTimeout(dach, 40));
  KERN.on('werk:platz', () => {
    if (F.wege) zeichne();
  });
  // ---------------------------------------------------------------- stood anew ----------------------------------------------------------------
  const lage = L => JSON.stringify([GBAU.state.entw.cur, L.map(E => [E.key, E.x, E.y, E.az, E.w, E.d, !!E.weg])]);
  // (reckoned a piece at a time, so the picture never stands still)
  function umstellen(neu = () => {}) {
    const G = WPLATZ.gebaeude(),
      L = WPLATZ.liste(),
      J = K.rechnung().J;
    if (!G || F.laeuft) return Promise.resolve(null);
    const S = GPLAN.site ? GPLAN.site() : null,
      R = GPLAN.RULES,
      grenze = S && S.boundary,
      haeuser = ((S && S.buildings) || []).filter(b => b.key !== 'werkstatt' && b.foot).map(b => b.foot),
      draussen = (x, y) => !R || ((!grenze || R.inPoly(x, y, grenze)) && !haeuser.some(f => R.inPoly(x, y, f))),
      war = lage(L),
      gen = FLAUF.besser(L, G, J, { draussen });
    F.laeuft = true;
    neu();
    return new Promise(fertig => {
      const los = () => {
        const t0 = performance.now();
        let r;
        do r = gen.next();
        while (!r.done && performance.now() - t0 < 12);
        if (!r.done) return void setTimeout(los, 0);
        F.laeuft = false;
        const { neu: N1, vor, nach } = r.value,
          // (moved by hand meanwhile: nothing is taken out of anybody's hands)
          geht = lage(WPLATZ.liste()) === war,
          besser = nach.stoesst.length < vor.stoesst.length || nach.m < vor.m * 0.93;
        if (!geht || !besser || !Object.keys(N1).length) {
          toast(geht ? 'Besser geht es hier kaum: Alles steht schon gut.' : 'Inzwischen wurde etwas verschoben. Bitte noch einmal.', 3600); // prettier-ignore
          neu();
          return fertig(null);
        }
        F.vorher = {
          m: vor.m,
          L: L.filter(E => N1[E.key]).map(E => ({ key: E.key, x: E.x, y: E.y, az: E.az })),
          sig: '',
        };
        WPLATZ.setzeAlle(
          Object.entries(N1).map(([key, v]) => Object.assign({ key }, v)),
          'Werkstatt auf kurze Wege gestellt'
        );
        F.vorher.sig = lage(WPLATZ.liste());
        if (F.wege) zeichne();
        else zeige(true);
        toast(`${Object.keys(N1).length} Stücke stehen jetzt anders: ${rund(nach.m)} statt ${rund(vor.m)} m je Block${nach.stoesst.length ? '' : ', und nirgends stößt etwas an'}. „Rückgängig“ stellt alles zurück.`, 4600); // prettier-ignore
        neu();
        fertig(r.value);
      };
      los();
    });
  }
  function zurueck() {
    const V0 = F.vorher;
    F.vorher = null;
    if (!V0) return false;
    WPLATZ.setzeAlle(V0.L, 'Werkstatt wieder wie vorher');
    if (F.wege) zeichne();
    return true;
  }
  // taken back with „Rückgängig“, or moved by hand: then there is no „vorher“ any more
  KERN.on('werk:platz', () => {
    if (F.vorher && F.vorher.sig && lage(WPLATZ.liste()) !== F.vorher.sig) F.vorher = null;
  });
  // ---------------------------------------------------------------- what is done with it ----------------------------------------------------------------
  function klick(e, neu) {
    const b = e.target.closest('button');
    if (!b) return false;
    const d = b.dataset;
    for (const [feld, wert] of [
      ['laufLeute', 'leute'],
      ['laufBloecke', 'bloecke'],
      ['laufWann', 'wann'],
    ])
      // prettier-ignore
      if (d[feld] !== undefined) {
        Z[wert] = wert === 'wann' ? d[feld] : +d[feld];
        merke();
        return true;
      }
    if (d.laufauf) {
      F.auf = F.auf === d.laufauf ? null : d.laufauf;
      return true;
    }
    if (d.akt === 'lauf-wege') return (zeige(), true);
    if (d.akt === 'lauf-zurueck') return (zurueck(), true);
    if (d.akt === 'lauf-um') return (umstellen(neu), false);
    return false;
  }
  function eingabe(e) {
    const t = e.target,
      id = t.dataset && t.dataset.lauf;
    if (!id || e.type !== 'change') return false;
    if (id === 'pack') {
      const w = t.checked ? PACK : { kontrolle: 'auge', verpacken: 'hand' };
      for (const [k, v] of Object.entries(w)) K.waehle(k, v);
    } else {
      if (t.checked) Z.an[id] = true;
      else delete Z.an[id];
      merke();
    }
    return true;
  }
  return { falte, html, klick, eingabe, zeige, umstellen, zurueck, plan, wege, tipps, sauber, Z, F, abs, get band() { return N.g; } }; // prettier-ignore
})();
window.GGFLAUF = GGFLAUF;
