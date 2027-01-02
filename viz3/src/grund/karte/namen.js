// ===================== planer, map: names of streets and numbers of houses over the photo (NAMEN) =====================
// On a photo from above every roof looks like the next one. The names and numbers come from the vector map of Germany (basemap.de), read by daten/mvt.js, and are drawn as signs:
// a street's name along the street, a house's number on the house, blue as the plate on the wall – so that it is not taken for the number of a parcel.
//   NAMEN.baue(karte, { an }) → { an(ja) → bool, neu(), weg() }      hangs itself below the layers that come later; shown over the photo only, the map has its own names
// Beyond the border the map is drawn (weltkarte.js) and has none of its own: there the names come from its tiles, dark on the map, white on a photo, and with them those of the towns
//   pure:  NAMEN.will(layer) → bool, for MVT.lies          NAMEN.lies(tile, z, x, y) → { nummern: [{ w, text }], strassen: [{ P: [w …], text }] }      w: [0 … 1, 0 … 1] of the world
//          NAMEN.verbinde(strassen, tol) → the same with pieces of one street put together
//          NAMEN.setze({ nummern, strassen }, auf(w) → [px, py], B, H, { messe(text, art), rand }) → [{ px, winkel, text, art: 'strasse' | 'nummer', K }]     none covers another, K: boxes round px
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { MVT } from '../daten/mvt.js';
import { BUNDKACHEL } from './bundkachel.js';
import { LAND } from './laender.js';
import { LUFTBILD } from './luftbild.js';
import { WELTKARTE } from './weltkarte.js';
export const NAMEN = (() => {
  const STUFE = BUNDKACHEL.Z, // the finest there is, some 770 m a tile; the only one with house numbers
    AB = 16.2, // from this zoom on: names of streets
    AB_NR = 17.7; // … and numbers of houses
  // names of layers and fields by their letters alone (Straße = strasse)
  const norm = s =>
    String(s ?? '')
      .normalize('NFC')
      .toLowerCase()
      .replace(/[äöüß]/g, c => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[c])
      .replace(/[^a-z0-9]/g, '');
  const will = ebene => /^(adresse|verkehrslinie)$/.test(norm(ebene)),
    KEINE = /bahn|gleis|verkehr|lift|taxiway/;

  // ---------------- out of a tile ----------------
  function lies(E, z, x, y) {
    const aus = { nummern: [], strassen: [] },
      n = 2 ** z;
    for (const [name, { umfang: u, dinge }] of Object.entries(E)) {
      const welt = p => [(x + p[0] / u) / n, (y + p[1] / u) / n],
        art = norm(name);
      for (const d of dinge) {
        const w = Object.fromEntries(Object.entries(d.werte).map(([k, v]) => [norm(k), v]));
        if (art === 'adresse' && d.art === 'punkt') {
          const text = String(w.hausnummer ?? '').trim();
          // (a tile shows a strip of its neighbours, too: what lies there comes with them)
          if (text) for (const p of d.geo) if (p[0] >= 0 && p[1] >= 0 && p[0] < u && p[1] < u) aus.nummern.push({ w: welt(p), text }); // prettier-ignore
        } else if (art === 'verkehrslinie' && d.art === 'linie') {
          const text = String(w.name ?? '').trim(),
            klasse = norm(w.klasse);
          if (!text || (KEINE.test(klasse) && !/autobahn/.test(klasse))) continue;
          for (const L of d.geo) for (const P of schneide(L, u)) aus.strassen.push({ P: P.map(welt), text });
        }
      }
    }
    return aus;
  }
  // the pieces of a line inside the square 0 … u
  function schneide(L, u) {
    const S = [];
    let jetzt = null;
    for (let i = 1; i < L.length; i++) {
      const [a, b] = [L[i - 1], L[i]],
        d = [b[0] - a[0], b[1] - a[1]];
      let t0 = 0,
        t1 = 1;
      for (const [p, q] of [
        [-d[0], a[0]],
        [d[0], u - a[0]],
        [-d[1], a[1]],
        [d[1], u - a[1]],
      ])
        // prettier-ignore
        if (p < 0) t0 = Math.max(t0, q / p);
        else if (p > 0) t1 = Math.min(t1, q / p);
        else if (q < 0) t1 = -1;
      if (t0 >= t1) {
        jetzt = null;
        continue;
      }
      const bei = t => [a[0] + d[0] * t, a[1] + d[1] * t];
      if (!jetzt || t0 > 0) S.push((jetzt = [bei(t0)]));
      jetzt.push(bei(t1));
      if (t1 < 1) jetzt = null;
    }
    return S;
  }
  const ab = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  // a street comes in pieces, from crossing to crossing and from tile to tile: ends that meet are joined, where several meet the two that go on straightest
  function verbinde(strassen, tol) {
    const aus = [],
      M = new Map();
    for (const s of strassen) (M.get(s.text) || M.set(s.text, []).get(s.text)).push(s.P);
    for (const [text, stuecke] of M) {
      const L = stuecke.slice();
      while (L.length) {
        let P = L.shift();
        for (const seite of [0, 1]) {
          if (seite) P = P.slice().reverse();
          for (;;) {
            const e = P[P.length - 1],
              v = P[P.length - 2],
              r = Math.atan2(e[1] - v[1], e[0] - v[0]);
            let best = null,
              knick = 0.8;
            L.forEach((Q, i) => {
              for (const um of [false, true]) {
                const [a, b] = um ? [Q[Q.length - 1], Q[Q.length - 2]] : [Q[0], Q[1]];
                if (ab(a, e) > tol) continue;
                const w = Math.abs(Math.atan2(Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]) - r), Math.cos(Math.atan2(b[1] - a[1], b[0] - a[0]) - r))); // prettier-ignore
                if (w < knick) ((knick = w), (best = { i, um }));
              }
            });
            if (!best) break;
            const [Q] = L.splice(best.i, 1);
            P = [...P, ...(best.um ? Q.slice().reverse() : Q).slice(1)];
          }
        }
        aus.push({ text, P: P.slice().reverse() });
      }
    }
    return aus;
  }

  // ---------------- where to put them ----------------
  function setze({ nummern, strassen }, auf, B, H, { messe, rand = 0 }) {
    const aus = [],
      belegt = new Map(), // squares of 32 pixels → the boxes in them
      felder = k => {
        const F = [];
        for (let x = Math.floor(k[0] / 32); x <= Math.floor(k[2] / 32); x++) for (let y = Math.floor(k[1] / 32); y <= Math.floor(k[3] / 32); y++) F.push(x + '/' + y); // prettier-ignore
        return F;
      },
      frei = K => K.every(k => felder(k).every(f => (belegt.get(f) || []).every(q => q[2] <= k[0] || k[2] <= q[0] || q[3] <= k[1] || k[3] <= q[1]))), // prettier-ignore
      belege = K => K.forEach(k => felder(k).forEach(f => (belegt.get(f) || belegt.set(f, []).get(f)).push(k))),
      drin = p => p[0] > -rand && p[1] > -rand && p[0] < B + rand && p[1] < H + rand,
      WEIT = 250, // so many pixels lie between a name and the same name again
      da = new Map(), // name → where it stands
      um = (K, p) => K.map(k => [k[0] - p[0], k[1] - p[1], k[2] - p[0], k[3] - p[1]]);
    for (const s of strassen) {
      const P = s.P.map(auf),
        W = [0];
      for (let i = 1; i < P.length; i++) W.push(W[i - 1] + ab(P[i - 1], P[i]));
      const lang = W[W.length - 1],
        breit = messe(s.text, 'strasse'),
        halb = breit / 2;
      if (lang < breit + 14 || !P.some((p, i) => drin(p) || (i && GBFORM.fuss([B / 2, H / 2], P[i - 1], p).d < Math.hypot(B, H) / 2 + rand))) continue; // prettier-ignore
      const bei = t => {
        let i = 1;
        while (i < W.length - 1 && W[i] < t) i++;
        const q = (t - W[i - 1]) / (W[i] - W[i - 1] || 1);
        return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * q, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * q];
      };
      const mal = Math.max(1, Math.round(lang / 420)),
        teil = lang / mal;
      for (let m = 0; m < mal; m++) {
        // from the middle of this stretch to both sides, until the street is straight enough and there is room
        for (let j = 0, gut = false; !gut && (j >> 1) * 12 <= teil / 2; j++) {
          const t = (m + 0.5) * teil + (j & 1 ? 1 : -1) * ((j + 1) >> 1) * 12;
          if (t < halb + 7 || t > lang - halb - 7) continue;
          const a = bei(t - halb),
            b = bei(t + halb),
            p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          if (!drin(p) || (da.get(s.text) || []).some(q => ab(p, q) < WEIT)) continue;
          let krumm = 0;
          for (let q = 1; q < 8; q++) krumm = Math.max(krumm, GBFORM.fuss(bei(t - halb + (breit * q) / 8), a, b).d);
          if (krumm > 4) continue;
          let winkel = Math.atan2(b[1] - a[1], b[0] - a[0]);
          if (winkel > Math.PI / 2 + 1e-9) winkel -= Math.PI;
          else if (winkel <= -Math.PI / 2 + 1e-9) winkel += Math.PI;
          const n = Math.max(1, Math.round(breit / 14)),
            K = [...Array(n + 1)].map((_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]).map(q => [q[0] - 8, q[1] - 8, q[0] + 8, q[1] + 8]); // prettier-ignore
          if (!frei(K)) continue;
          belege(K);
          (da.get(s.text) || da.set(s.text, []).get(s.text)).push(p);
          aus.push({ art: 'strasse', text: s.text, px: p, winkel: winkel || 0, K: um(K, p) });
          gut = true;
        }
      }
    }
    for (const q of nummern) {
      const p = auf(q.w);
      if (!drin(p)) continue;
      const b = messe(q.text, 'nummer') / 2 + 1,
        K = [[p[0] - b, p[1] - 9, p[0] + b, p[1] + 9]];
      if (!frei(K)) continue;
      belege(K);
      aus.push({ art: 'nummer', text: q.text, px: p, winkel: 0, K: um(K, p) });
    }
    return aus;
  }

  // the towns of the drawn map, the large ones first: [size in px, from this zoom on, up to this one]
  const ORTE = { country: [15, 0, 6.5], state: [13, 5, 8.5], city: [15, 0, 16.5], town: [13, 8, 16.5], village: [12, 11, 17], suburb: [12, 12.5, 16.5], hamlet: [11.5, 13, 17.5], quarter: [11.5, 13.5, 16.5], neighbourhood: [11, 14.5, 16.5], isolated_dwelling: [11, 15, 18], island: [12, 9, 14], wasser: [12, 9, 15] }, // prettier-ignore
    RANG = Object.keys(ORTE);
  function setzeOrte(orte, auf, B, H, zoom, messe, { rand = 0 } = {}) {
    const da = [];
    return orte
      .filter(o => ORTE[o.art] && zoom >= ORTE[o.art][1] && zoom <= ORTE[o.art][2])
      .sort((a, b) => RANG.indexOf(a.art) - RANG.indexOf(b.art) || a.rang - b.rang)
      .filter(o => {
        const p = auf(o.w),
          b = messe(o.text, ORTE[o.art][0]) / 2 + 5,
          k = [p[0] - b, p[1] - 11, p[0] + b, p[1] + 11];
        if (p[0] < -rand || p[1] < -rand || p[0] > B + rand || p[1] > H + rand) return false;
        return !da.some(q => q[0] < k[2] && k[0] < q[2] && q[1] < k[3] && k[1] < q[3]) && da.push(k);
      })
      .map(o => ({ w: o.w, text: o.text, art: o.art, px: ORTE[o.art][0] }));
  }

  // ---------------- the layer ----------------
  function baue(karte, { an = true } = {}) {
    const kacheln = new Map(), // 'x/y' → { nummern, strassen } | { laedt } | { wieder }
      SCHRIFT = { strasse: '600 13px "IBM Plex Sans", system-ui, sans-serif', nummer: '600 11px "IBM Plex Sans", system-ui, sans-serif' }, // prettier-ignore
      RAND = 260;
    let satz = null, // { zoom, L }: what is shown, set anew when the map has come to rest
      laufend = 0,
      schlecht = 0,
      g0 = null;
    // abroad: where the map is a drawn one
    const fremd = () => !!karte.weltkarte && !LAND.bei(karte.ort().lon, karte.ort().lat, 0).length,
      aufFoto = () => karte.modus() === 'luftbild' && (!fremd() || LAND.dienste(karte.ort().lon, karte.ort().lat, 0).length > 0) && karte.ort().zoom >= LUFTBILD.AB, // prettier-ignore
      sicht = () => (karte.modus() === 'luftbild' || fremd()) && karte.ort().zoom >= AB;
    const breiten = new Map(),
      messe = (text, art) => {
        const k = art + text;
        if (!breiten.has(k)) {
          g0 = g0 || karte.el.ownerDocument.createElement('canvas').getContext('2d');
          g0.font = SCHRIFT[art];
          breiten.set(k, Math.max(art === 'nummer' ? 17 : 0, g0.measureText(text).width + (art === 'nummer' ? 8 : 0)));
        }
        return breiten.get(k);
      };
    async function lade(k, x, y) {
      kacheln.set(k, { laedt: true });
      laufend++;
      try {
        if (k[0] === 'w') kacheln.set(k, await vonWelt(x, y));
        else {
          const b = await BUNDKACHEL.bytes(x, y);
          kacheln.set(k, lies(b.length ? MVT.lies(await MVT.auf(b), will) : {}, STUFE, x, y));
        }
        schlecht = 0;
      } catch (e) {
        kacheln.set(k, { wieder: Date.now() + 30000 });
        schlecht++;
      } finally {
        laufend--;
      }
      if (!laufend) neu();
      else hole();
    }
    // a tile of the drawn map, its streets cut at its rim
    async function vonWelt(x, y) {
      const Z = WELTKARTE.STUFE,
        n = 2 ** Z,
        N = WELTKARTE.namen(await karte.weltkarte.hole(Z, x, y), Z, x, y, T.sprache);
      return {
        nummern: N.nummern,
        strassen: N.strassen.flatMap(s => schneide(s.P.map(w => [(w[0] * n - x) * 4096, (w[1] * n - y) * 4096]), 4096).map(L => ({ text: s.text, P: L.map(p => [(x + p[0] / 4096) / n, (y + p[1] / 4096) / n]) }))), // prettier-ignore
      };
    }
    // the towns: out of the tiles that lie on the screen just now
    let orte = [],
      orteLauf = 0;
    async function holeOrte() {
      const lauf = ++orteLauf,
        zoom = karte.ort().zoom;
      if (!fremd()) return void (orte = []);
      const z = Math.max(0, Math.min(WELTKARTE.STUFE, Math.round(zoom) - 1)),
        [w, s, o, n] = karte.kasten(),
        [x0, y0] = GRUNDGEO.kachel(z, w, n).map(Math.floor),
        [x1, y1] = GRUNDGEO.kachel(z, o, s).map(Math.floor),
        L = [];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (L.length < 30) L.push(karte.weltkarte.hole(z, x, y).then(K => WELTKARTE.namen(K, z, x, y, T.sprache).orte, () => [])); // prettier-ignore
      const da = (await Promise.all(L)).flat();
      if (lauf !== orteLauf) return;
      const messeOrt = (text, px) => {
        g0 = g0 || karte.el.ownerDocument.createElement('canvas').getContext('2d');
        g0.font = ortSchrift(px);
        return g0.measureText(text).width;
      };
      orte = setzeOrte(da, karte.ausWelt, karte.el.clientWidth, karte.el.clientHeight, zoom, messeOrt, { rand: 200 });
      orte.zoom = zoom;
      karte.neu();
    }
    const ortSchrift = px => `600 ${px}px "IBM Plex Sans", system-ui, sans-serif`;
    function maleOrte(g) {
      if (!orte.length || !fremd() || Math.abs(karte.ort().zoom - orte.zoom) > 0.6) return;
      const foto = aufFoto();
      if (foto && !an) return;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      for (const o of orte) {
        const [x, y] = karte.ausWelt(o.w);
        g.font = ortSchrift(o.px);
        g.lineWidth = 3.4;
        g.strokeStyle = foto ? 'rgba(20,28,16,.78)' : 'rgba(255,255,255,.92)';
        g.strokeText(o.text, x, y);
        g.fillStyle = foto ? '#fff' : o.art === 'wasser' ? '#3f6ea8' : '#33352c';
        g.fillText(o.text, x, y);
      }
    }
    // the tiles of what is seen; the names are an extra, so they wait for nothing and nothing waits for them
    function hole() {
      if (!an || !sicht()) return;
      const [w, s, o, n] = karte.kasten(),
        [x0, y0] = GRUNDGEO.kachel(STUFE, w, n),
        [x1, y1] = GRUNDGEO.kachel(STUFE, o, s);
      for (let y = Math.floor(y0); y <= y1; y++)
        for (let x = Math.floor(x0); x <= x1; x++) {
          // (beyond the border the tiles are twice as wide)
          const dort = fremd(),
            [a, b] = dort ? [x >> 1, y >> 1] : [x, y],
            k = (dort ? 'w' : '') + a + '/' + b,
            q = kacheln.get(k);
          if (laufend < 4 && (!q || (q.wieder && q.wieder < Date.now() && schlecht < 6))) lade(k, a, b);
        }
      if (kacheln.size > 80) for (const k of [...kacheln.keys()].slice(0, 30)) if (!kacheln.get(k).laedt) kacheln.delete(k); // prettier-ignore
    }
    function neu() {
      satz = null;
      quelle();
      if (!an || !sicht()) return karte.neu();
      const B = karte.el.clientWidth,
        H = karte.el.clientHeight,
        zoom = karte.ort().zoom,
        a = karte.welt(karte.vomBild([-RAND, -RAND])),
        b = karte.welt(karte.vomBild([B + RAND, H + RAND])),
        nah = w => w[0] > a[0] && w[0] < b[0] && w[1] > a[1] && w[1] < b[1],
        quer = P => [0, 1].every(k => P.some(w => w[k] > a[k]) && P.some(w => w[k] < b[k])), // (its ends may both lie outside)
        nummern = [],
        strassen = [];
      for (const q of kacheln.values()) {
        if (!q.nummern) continue;
        if (zoom >= AB_NR) for (const m of q.nummern) if (nah(m.w)) nummern.push(m);
        for (const s of q.strassen) if (quer(s.P)) strassen.push(s);
      }
      const L = setze({ nummern, strassen: verbinde(strassen, 1.5 / 4096 / 2 ** STUFE) }, karte.ausWelt, B, H, { messe, rand: RAND - 60 }); // prettier-ignore
      for (const q of L) q.w = karte.welt(karte.vomBild(q.px));
      satz = { zoom, L };
      karte.neu();
    }
    const quelle = () => karte.quelle('namen', an && sicht() && !fremd() && [...kacheln.values()].some(q => q.nummern) ? [{ text: LUFTBILD.text(LUFTBILD.BASIS), link: 'https://basemap.de' }] : null); // prettier-ignore
    function male(g) {
      maleOrte(g);
      if (!satz || !sicht()) return;
      const B = karte.el.clientWidth,
        H = karte.el.clientHeight,
        nr = karte.ort().zoom >= AB_NR - 0.3,
        hell = !aufFoto(); // (on the drawn map)
      // (on the way to another zoom they would run into each other: they come back when it is quiet)
      if (Math.abs(karte.ort().zoom - satz.zoom) > 0.45) return;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      for (const q of satz.L) {
        const [x, y] = karte.ausWelt(q.w);
        if (x < -90 || y < -90 || x > B + 90 || y > H + 90 || (q.art === 'nummer' && !nr)) continue;
        for (const k of q.K) karte.platz([x + k[0], y + k[1], x + k[2], y + k[3]], true); // (what is written later keeps clear of it)
        g.font = SCHRIFT[q.art];
        if (q.art === 'nummer') {
          const b = messe(q.text, 'nummer');
          g.fillStyle = '#1d4f91';
          g.strokeStyle = 'rgba(255,255,255,.9)';
          g.lineWidth = 1.2;
          g.beginPath();
          g.roundRect(x - b / 2, y - 7.5, b, 15, 3.5);
          g.fill();
          g.stroke();
          g.fillStyle = '#fff';
          g.fillText(q.text, x, y + 0.5);
          continue;
        }
        g.save();
        g.translate(x, y);
        g.rotate(q.winkel);
        g.lineWidth = 3.4;
        g.strokeStyle = hell ? 'rgba(255,255,255,.9)' : 'rgba(20,28,16,.78)';
        g.strokeText(q.text, 0, 0);
        g.fillStyle = hell ? '#4a4b42' : '#fff';
        g.fillText(q.text, 0, 0);
        g.restore();
      }
    }
    const schicht = karte.schicht({ male }),
      schalter = karte.schalter(T('Straßennamen'), T('Straßennamen und Hausnummern zeigen'), () => setz(!an));
    function zeigSchalter() {
      schalter.setAttribute('aria-pressed', String(an));
      schalter.parentNode.hidden = !sicht();
    }
    function setz(ja) {
      if (ja !== undefined && ja !== an) {
        an = ja;
        zeigSchalter();
        hole();
        neu();
        ohren.forEach(fn => fn(an));
      }
      return an;
    }
    const ohren = new Set(),
      ruhig = () => (zeigSchalter(), hole(), neu(), holeOrte());
    const weg = [karte.hoer('ruht', ruhig), karte.hoer('modus', ruhig)];
    ruhig();
    return {
      an: setz,
      hoer: fn => (ohren.add(fn), () => ohren.delete(fn)),
      laedt: () => laufend > 0,
      gezeigt: () => (satz ? satz.L : []),
      neu: ruhig,
      weg() {
        weg.forEach(f => f());
        schicht.weg();
        schalter.parentNode.remove();
      },
    };
  }
  return { baue, will, lies, verbinde, setze, setzeOrte, AB, AB_NR };
})();
