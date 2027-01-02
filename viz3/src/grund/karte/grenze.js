// ===================== planer, map: the border, clicked together or drawn (GRENZE) =====================
// Hangs a layer into the map (karte.js). Two ways lead to the same border: official parcels taken with a click each (flurstuecke.js), or points set by hand. Whatever way,
// afterwards every point and every side can be dragged, points come and go, and every step can be taken back.
//   GRENZE.baue(karte, { sammler, start, schreber }) → G      schreber: SCHREBER (schreber.js); then a click into a colony of allotments means one garden of it, not the colony
//   G.garten('weiter' | 'ganz' | 'suche' | 'teil')  in a colony: the next proposal, the whole colony after all, look for the garden where the map was clicked last; teil: the same in any large parcel
//       stand().garten → { wie: 'foto' | 'osm', name, nummer, n: so many proposals, i } | null        .sucht: it is being looked for        .anlage → { name } the whole colony is chosen | null
//   G.art('klick' | 'zeichnen')    G.stand() → { P: [[x, y] …] metres around o, zu, S: [parcel …], hand, o: { lat, lon } | null, flaeche, umfang, kreuzt, wahl }
//   G.hoer(fn) → weg()    the state changed    G.zurueck() .vor() .leere() .loesche() (the chosen point) .schliesse()    G.setze(stand)    G.kasten() → [w, s, o, n] | null
//   G.nimm(lon, lat) as if clicked there    G.nimmWeg(i) parcel i of S goes
//   G.nimmAdresse({ lon, lat, strasse, nr, amtlich }) all parcels that belong to an address (vorwahl.js); then stand().adresse → { name, wie, nummern }, until something is changed; null: no longer      G.holeUm(lon, lat) asks for the parcels there already
//   G.abstand([lon, lat]) → metres from the border to a place, 0: in it, or there is none yet    G.woanders() begins anew because the person has gone on to another place, and says so
//   GRENZE.herkunft(stand) → 'amtlich' as the land register has it · 'abgelesen' off the official picture · 'geaendert' official, then moved by hand · 'gezeichnet' by hand
//   GRENZE.abweichung(stand) → by how many m² the area entered officially is larger than the one of the map, 0 when they agree or nobody knows
//   GRENZE.worte(stand) → { art, titel, saetze: [sentence …], achtung } what the panel says of a closed border: its kind, where the choice comes from, what to look at (achtung) | null
//   G.an(true | false | 'zeigen')      'zeigen': the border alone, nothing can be moved
//   G.sag = fn(text)      a short word for the person, when a click could not do what was meant
//   G.paket({ id, name, bundesland, staat, quellen }) → a packet of GRUND, its origin in the middle of the border        staat: 'IT' …, where somebody has said so (SUCHE.wo)
//   G.um({ lat, lon }) → the border in metres around that place (a garden planned in already keeps its origin)
//   G.bisher(ort, P, land) begins with a border that is there already, nothing before it to go back to. It lies in S like a parcel (bisher: true), so that others can be clicked to it
//                          and away again
import { GRUNDGEO } from '../grund_geo.js';
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { GBFORM } from '../../gbau/gb_form.js';
import { FLUR } from './flurstuecke.js';
import { HERKUNFT } from './herkunft.js';
import { LAND } from './laender.js';
import { UMRISS } from './umriss.js';
import { VORWAHL } from './vorwahl.js';
export const GRENZE = (() => {
  const GELB = '#ffd24a',
    DUNKEL = '#1f2a1b',
    ROT = '#e5402f',
    NAH = 11, // so many pixels away a point is grabbed
    NAHF = 22, // … with a finger
    PLUS = 76, // so long is a side on the screen that shows its plus to a finger
    AB_FLUR = 17.2; // from this zoom on the parcels are asked for and shown
  const LEER = { o: null, P: [], zu: false, S: [], hand: false }; // o: the origin of the metres, where the first point was set
  const m1 = v => T('{m} m', { m: v < 100 ? Math.round(v * 10) / 10 : Math.round(v) });

  const TEILBAR = 2500; // m²: from here on it is asked whether only a part of the parcel is the garden
  const ANLAGE = 1000; // m²: a parcel in a colony that is larger holds several gardens (kleingartenkarte.js gross)
  function baue(karte, { sammler, start, schreber } = {}) {
    const ohren = new Set();
    let art = 'klick',
      V = UMRISS.verlauf(LEER),
      vorO = { lon: 0, lat: 0 }, // (an origin before there is a point)
      zeiger = null, // { px, q, rast }: the mouse over the open line
      ueber = null, // { art: 'punkt' | 'mitte' | 'kante', i }: what the mouse points at
      wahl = -1, // the chosen point
      zug = null, // what is being dragged
      feld = null, // the parcel under the mouse
      an = true,
      finger = typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches; // the last one on the map was a finger: it needs more room, and it never points at anything
    const G = { sag: () => {} };
    const S = () => V.jetzt(),
      sagAllen = () => {
        const s = stand();
        ohren.forEach(fn => fn(s));
        karte.neu();
      };
    const setz = s => {
      V.neu(s);
      if (wahl >= s.P.length) wahl = -1;
      sagAllen();
    };

    // ---------------- metres, map, pixels ----------------
    const kreuze = new WeakMap(); // list of points → its crossing sides (a park may have two thousand corners)
    const kreuzungen = s => {
      let q = kreuze.get(s.P);
      if (!q || q.zu !== s.zu) kreuze.set(s.P, (q = { zu: s.zu, K: UMRISS.kreuzungen(s.P, s.zu) }));
      return q.K;
    };
    const welt = new WeakMap(), // point → its place on the map
      O = () => S().o || vorO,
      ursprung = ll => ({ lon: Math.round(ll[0] * 1e6) / 1e6, lat: Math.round(ll[1] * 1e6) / 1e6 }),
      inMeter = (ll, o = O()) => GRUNDGEO.meter(o, ll[0], ll[1]),
      wp = p => {
        let w = welt.get(p);
        if (!w) welt.set(p, (w = karte.welt(GRUNDGEO.grad(O(), p[0], p[1]))));
        return w;
      },
      px = p => karte.ausWelt(wp(p)),
      ab2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const meterBei = p => {
      const ll = karte.vomBild(p);
      if (!S().o && Math.abs(ll[0] - vorO.lon) + Math.abs(ll[1] - vorO.lat) > 0.004) vorO = ursprung(ll);
      return inMeter(ll);
    };
    // official corners in metres, kept with the parcel
    const ringe = new WeakMap();
    const ringeVon = f => {
      const o = O();
      let R = ringe.get(f);
      if (!R || R.o !== o) ringe.set(f, (R = { o, L: f.teile.map(t => t.aussen.map(p => inMeter(p, o))) }));
      return R.L;
    };
    function umkreis(q, r) {
      const [lon, lat] = GRUNDGEO.grad(O(), q[0], q[1]),
        dy = r / 111000,
        dx = dy / Math.cos((lat * Math.PI) / 180),
        R = [];
      for (const f of sammler ? sammler.flaechen.values() : []) {
        const k = kasten(f);
        if (k[0] - dx < lon && lon < k[2] + dx && k[1] - dy < lat && lat < k[3] + dy) R.push(...ringeVon(f));
      }
      return R;
    }
    const kaesten = new WeakMap();
    function kasten(f) {
      let k = kaesten.get(f);
      if (!k) {
        k = [180, 90, -180, -90];
        for (const t of f.teile)
          for (const [x, y] of t.aussen) k = [Math.min(k[0], x), Math.min(k[1], y), Math.max(k[2], x), Math.max(k[3], y)]; // prettier-ignore
        kaesten.set(f, k);
      }
      return k;
    }
    // where the mouse really means: an official corner near by, a right angle with Shift, else just there (Alt: always just there)
    function ziel(p, e, ohne = -1) {
      const q = meterBei(p),
        mpp = karte.meterProPx(),
        L = S().P;
      if (e && e.shiftKey && L.length && ohne < 0) {
        const a = L[L.length - 1];
        return { q: UMRISS.winkel(a, L[L.length - 2], q), rast: 'winkel' };
      }
      if (e && e.altKey) return { q, rast: null };
      const r = UMRISS.einrasten(q, { ringe: umkreis(q, NAH * mpp), r: NAH * mpp, rk: 6 * mpp });
      return r ? { q: r.p, rast: r.art } : { q, rast: null };
    }

    // ---------------- clicking: parcels ----------------
    function flurZeigen() {
      if (!sammler || an !== true) return;
      const w = karte.ort();
      if (w.zoom < AB_FLUR) return;
      sammler.zeige(karte.kasten(), LAND.dienste(w.lon, w.lat, 0.8).slice(0, 2));
    }
    // a piece of a parcel as the state keeps it: its number and its place, nothing about people or houses
    const marke = (f, t) => f.id + '#' + f.teile.indexOf(t),
      eintrag = (f, t, ring) => ({ k: marke(f, t), id: f.id, nummer: f.nummer, gemarkung: f.gemarkung, flaeche: f.teile.length > 1 || t.innen.length ? null : f.flaeche, land: f.land, ring, ...(f.gelesen ? { gelesen: true } : {}), ...(f.recht ? { recht: true } : {}) }); // prettier-ignore
    function nimm(b, von = S()) {
      let s = von;
      const { f, t } = b;
      if (s.P.length && weitWeg(t.aussen)) {
        s = LEER;
        G.sag(T('Neu angefangen, weil das Flurstück weit weg liegt. Mit „Rückgängig“ kommt die alte Grenze zurück.'));
      }
      const o = s.o || ursprung(t.aussen[0]),
        ring = t.aussen.map(p => inMeter(p, o)),
        da = s.S.findIndex(q => q.k === marke(f, t));
      if (da >= 0) return nimmWeg(da); // (clicked again)
      const neu = eintrag(f, t, ring);
      if (!s.P.length || !s.zu) return setz({ o, P: UMRISS.glatt(ring), zu: true, S: [neu], hand: false });
      const v = vereinige(s.hand ? [s.P, ring] : [...s.S.map(q => q.ring), ring], [...s.S, neu]);
      if (!v) return G.sag(T('Dieses Flurstück lässt sich nicht anfügen. Zieh die Punkte der Grenze dorthin, wo sie hinsollen.')); // prettier-ignore
      if (v.teile.some(Boolean)) return G.sag(T('Dieses Flurstück grenzt nicht an deines. Nimm zuerst das dazwischen dazu.')); // prettier-ignore
      if (s.S.some(q => q.bisher) && Math.abs(GRUND.inhalt(v.ring)) - Math.abs(GRUND.inhalt(s.P)) < 1)
        return G.sag(T('Das gehört schon dazu.'));
      setz({ o, P: v.ring, zu: true, S: [...s.S, neu], hand: s.hand, loecher: v.loecher.length });
    }
    // ---------------- V65: one garden of a colony ----------------
    // The register has the whole colony as one parcel. It is taken as any other, and while one still sees that, its photo from the air is asked for the garden that was clicked (schreber.js)
    const FLURE = new Map(); // mark of the parcel → { b: the parcel, name: of the colony | null: none } – once asked, known
    let sucht = 0,
      zuletzt = null; // where the map was clicked last
    const inhaltVon = t => GBFORM.inhalt(t.aussen.map(p => inMeter(p)));
    function ob(ll, b) {
      const k = marke(b.f, b.t);
      if (!schreber || inhaltVon(b.t) < ANLAGE) return;
      const da = FLURE.get(k);
      if (da) return void (da.name !== null && suchGarten(ll, k));
      if (!LAND.NAME[b.f.land]) return void (FLURE.set(k, { b, name: null }), sagAllen()); // (no colony, and nobody in Germany is asked)
      schreber.anlage(ll[0], ll[1]).then(q => {
        FLURE.set(k, { b, name: q ? q.name : null, osm: !!q && q.osm });
        const s = S();
        if (q && s.S.length === 1 && s.S[0].k === k && !s.hand) suchGarten(ll, k);
        else sagAllen();
      });
    }
    function suchGarten(ll, k) {
      const { b, name, osm, teil } = FLURE.get(k),
        lauf = ++sucht,
        vorher = S();
      zuletzt = ll;
      sagAllen();
      schreber
        .suche({ lon: ll[0], lat: ll[1], land: b && b.f.land })
        .catch(() => ({ vorschlaege: [], stumm: true }))
        .then(r => {
          if (lauf !== sucht) return;
          sucht = 0;
          if (S() !== vorher) return sagAllen(); // (the person has gone on by now)
          if (r.vorschlaege.length) setzGarten({ ...r, name, flur: k, ll, ...(osm && { osm }), ...(teil && { teil }) }, 0);
          else (sagAllen(), G.sag(r.stumm ? T('Das Luftbild kommt gerade nicht. Versuch es gleich noch einmal, oder zeichne deinen Garten selbst ein.') : T('Hier erkenne ich keinen einzelnen Garten. Klick mitten hinein, oder zeichne ihn selbst ein.'))); // prettier-ignore
        });
    }
    function setzGarten(g, i) {
      const v = g.vorschlaege[i],
        o = ursprung(v.ring[0]),
        ring = v.ring.map(p => inMeter(p, o));
      setz({ o, P: ring, zu: true, hand: false, S: [{ k: g.flur, id: g.flur, nummer: '', gemarkung: '', flaeche: null, land: (FLURE.get(g.flur) || {}).b ? FLURE.get(g.flur).b.f.land : null, ring, gelesen: true, garten: { ...g, i } }] }); // prettier-ignore
      if (G.gefunden) G.gefunden(kastenGrad());
    }
    const gartenVon = s => (s.S.length === 1 && s.S[0].garten) || null;
    // … and where no parcel comes, or none can be read from the picture of the office: the photo knows more of these gardens than the register. → is one being looked for?
    async function ohneFlur(ll, gilt) {
      const q = schreber && LAND.bei(...ll, 0.8).length > 0 && (await schreber.anlage(ll[0], ll[1]));
      if (!q || !gilt()) return false;
      wartetAuf = null;
      FLURE.set('ort', { b: null, name: q.name, osm: q.osm });
      if (gartenVon(S())) setz(LEER);
      suchGarten(ll, 'ort');
      return true;
    }
    function garten(was) {
      const s = S(),
        g = gartenVon(s);
      if (was === 'weiter' && g) return setzGarten(g, (g.i + 1) % g.vorschlaege.length);
      const k = g ? g.flur : s.S.length === 1 && s.S[0].k,
        // (a garden kept from the last visit: its colony is asked for again where the garden lies)
        ll = zuletzt || (g && g.ll) || [karte.ort().lon, karte.ort().lat];
      // (a large parcel no map calls a colony, and somebody says that only a part of it is their garden: the photo is asked there, too)
      if (was === 'teil' && FLURE.has(k) && !g) {
        FLURE.set(k, { ...FLURE.get(k), name: '', teil: true });
        return suchGarten(ll, k);
      }
      if (was === 'ganz' && g && g.teil) FLURE.set(k, { ...FLURE.get(k), name: null, teil: false });
      if (was === 'ganz') klickFlur(ll, karte.ort().zoom, true);
      else if (was === 'suche' && FLURE.has(k)) suchGarten(ll, k);
    }

    // the parcels of an address, all in one step
    function nimmAlle({ stuecke, wie, nummern }, { strasse, nr }) {
      const o = ursprung(stuecke[0].t.aussen[0]),
        L = stuecke.map(({ f, t }) => eintrag(f, t, t.aussen.map(p => inMeter(p, o)))), // prettier-ignore
        v = L.length > 1 && vereinige(L.map(q => q.ring), L), // prettier-ignore
        adresse = { name: strasse ? `${strasse} ${nr}` : T('Hausnummer {nr}', { nr }), wie, nummern };
      setz({ o, P: v ? v.ring : UMRISS.glatt(L[0].ring), zu: true, S: L, hand: false, loecher: v ? v.loecher.length : 0, adresse }); // prettier-ignore
    }
    // (what was read off a picture fits together less exactly)
    const vereinige = (ringe, teile) => UMRISS.vereinige(ringe, Math.max(...teile.map(q => FLUR.toleranz(q.land))));
    // a parcel goes: the border is put together anew from the others
    function nimmWeg(i) {
      const s = S(),
        rest = s.S.filter((_, k) => k !== i);
      if (!rest.length) return setz(LEER);
      if (s.hand) return G.sag(T('Du hast die Grenze schon von Hand geändert. Mit „Rückgängig“ gehst du Schritt für Schritt zurück.')); // prettier-ignore
      const v = vereinige(rest.map(q => q.ring), rest); // prettier-ignore
      if (!v || v.teile.some(Boolean)) return G.sag(T('Ohne dieses Flurstück hängt der Rest nicht mehr zusammen.'));
      setz({ o: s.o, P: v.ring, zu: true, S: rest, hand: false, loecher: v.loecher.length });
    }
    // more than 300 m between the border and this ring? Then it is another property
    const weitWeg = ring => abstand(ring) > 300;
    // how many metres there are between the border and what lies elsewhere; none yet: 0
    function abstand(ring) {
      const a = kastenGrad();
      if (!a) return 0;
      const x = ring.map(p => p[0]),
        y = ring.map(p => p[1]),
        fy = 111200,
        fx = fy * Math.cos((a[1] * Math.PI) / 180),
        dx = Math.max(Math.min(...x) - a[2], a[0] - Math.max(...x), 0) * fx,
        dy = Math.max(Math.min(...y) - a[3], a[1] - Math.max(...y), 0) * fy;
      return Math.hypot(dx, dy);
    }
    let wartetAuf = null; // { da: () → it has come and is taken, nichts: () → what to say when nothing comes, bis }
    const pruefe = () => {
      const w = wartetAuf;
      if (!w || w.da()) return;
      if (sammler.laedt() && Date.now() < w.bis) return;
      wartetAuf = null;
      w.nichts();
    };
    const ausfall = laender => {
      const l = laender.find(q => (sammler.stand(q) || {}).schlecht); // (the service is out: that says nothing about parcels)
      if (l) G.sag(T('Die amtlichen Grenzen {in} antworten gerade nicht. Versuch es gleich noch einmal, oder zeichne selbst.', { in: LAND.IN[l] })); // prettier-ignore
      return !!l;
    };
    const nurBild = laender => !!(FLUR.LAND[laender[0]] || {}).bild;
    function nimmHier(ll, b, ganz) {
      const s = S(),
        k = marke(b.f, b.t),
        g = gartenVon(s);
      zuletzt = ll;
      if (ganz) return nimm(b, LEER);
      // (a garden that is there already, grenze.bisher: what is clicked joins on to it – but in a colony of allotments the click means another garden of it, never all of them on top)
      if (s.S.length === 1 && s.S[0].bisher && schreber && inhaltVon(b.t) >= ANLAGE) {
        if (GBFORM.drin(s.P, ...inMeter(ll))) return G.sag(T('Das gehört schon dazu.'));
        const los = () => (FLURE.get(k).name !== null ? suchGarten(ll, k) : nimm(b, s));
        if (FLURE.has(k)) return los();
        return void schreber.anlage(ll[0], ll[1]).then(q => {
          FLURE.set(k, { b, name: q ? q.name : null, osm: !!q && q.osm });
          if (S() === s) los();
        });
      }
      // (one garden of this colony is chosen, or none is known yet: the click means the garden under it)
      if (FLURE.has(k) && FLURE.get(k).name !== null && ((g && g.flur === k) || (s.S.length === 1 && s.S[0].k === k && !s.hand))) return suchGarten(ll, k); // prettier-ignore
      nimm(b, g ? LEER : s); // (another parcel somewhere else: it does not join on to an allotment)
      ob(ll, b);
    }
    let klicks = 0;
    function klickFlur(ll, zoom, ganz) {
      const b = sammler && sammler.bei(ll[0], ll[1]);
      wartetAuf = null;
      sucht = 0;
      if (b) return nimmHier(ll, b, ganz);
      if (!sammler) return;
      const laender = LAND.dienste(ll[0], ll[1], 0.8).slice(0, 2);
      if (!laender.length) return G.sag(T('Flurstücke gibt es hier nur für Deutschland und Sizilien. Zeichne die Grenze selbst.')); // prettier-ignore
      const da = () => {
        const b = sammler.bei(...ll);
        if (b) ((wartetAuf = null), nimmHier(ll, b, ganz));
        return !!b;
      };
      const lauf = ++klicks,
        gilt = () => !ganz && lauf === klicks && !sammler.bei(...ll),
        leer = () => ausfall(laender) || G.sag(nurBild(laender) ? T('Hier lässt sich keine Fläche ablesen. Klick mitten hinein, oder zeichne die Grenze selbst.') : T('Hier gibt es kein Flurstück.')), // prettier-ignore
        nichts = () => ohneFlur(ll, gilt).then(ja => ja || (lauf === klicks && leer()));
      // not there yet: ask for it, and take it as soon as it comes
      const auf = (wartetAuf = { da, nichts, bis: Date.now() + 25000 });
      setTimeout(() => wartetAuf === auf && ohneFlur(ll, gilt), 4000);
      sammler.hole(ll, laender);
      if (!sammler.laedt()) pruefe();
      else if (zoom < AB_FLUR) sagAllen();
    }
    // the parcels 100 m around a place, wherever the map is on its way to
    function holeUm(lon, lat, laender = LAND.dienste(lon, lat, 0.8).slice(0, 2)) {
      if (!sammler || !laender.length) return;
      const r = 100 / 111200,
        q = r / Math.cos((lat * Math.PI) / 180);
      if (laender.some(l => (FLUR.LAND[l] || {}).bild)) sammler.hole([lon, lat], laender);
      sammler.zeige([lon - q, lat - r, lon + q, lat + r], laender);
    }
    function nimmAdresse(a) {
      wartetAuf = null;
      if (!a) return;
      const ll = [a.lon, a.lat],
        laender = LAND.dienste(...ll, 0.8).slice(0, 2),
        vorher = S();
      if (!sammler || !laender.length) return;
      let geduld = 0;
      const da = () => {
        if (S() !== vorher || art !== 'klick') return !(wartetAuf = null); // (the person has begun by now)
        const W = VORWAHL.waehle(sammler.flaechen.values(), a);
        if (!W.stuecke.length) return false;
        // (its other parcels may still be on their way: a moment for them)
        geduld = geduld || Date.now() + 4000;
        if (sammler.laedt() && Date.now() < geduld) return !!setTimeout(pruefe, 4100);
        wartetAuf = null;
        nimmAlle(W, a);
        return true;
      };
      const nichts = () => ausfall(laender) || G.sag(nurBild(laender) ? T('Hier lässt sich keine Fläche ablesen. Klick mitten hinein, oder zeichne die Grenze selbst.') : T('Zu dieser Adresse finde ich kein Flurstück. Klick auf dein Grundstück.')); // prettier-ignore
      wartetAuf = { da, nichts, bis: Date.now() + 25000 };
      holeUm(...ll, laender);
      if (sammler.laedt()) sagAllen();
      else pruefe();
    }
    const abFlur = sammler ? sammler.hoer(() => (pruefe(), sagAllen())) : () => {};

    // ---------------- drawing: points ----------------
    function setzPunkt(p, e) {
      const s = S();
      if (!s.P.length) vorO = ursprung(karte.vomBild(p));
      if (s.P.length >= 3 && ab2(px(s.P[0]), p) <= nah(s) + 2) return schliesse();
      const { q } = ziel(p, e);
      if (s.P.length && ab2(px(s.P[s.P.length - 1]), px(q)) < 5) return; // (the second half of a double click)
      setz({ ...s, o: O(), P: [...s.P, q], zu: false, S: s.P.length ? s.S : [], hand: true });
    }
    function schliesse() {
      const s = S();
      if (s.zu || s.P.length < 3) return false;
      zeiger = null;
      setz({ ...s, zu: true, hand: true });
      return true;
    }
    function loesche(i = wahl) {
      const s = S();
      if (i < 0 || i >= s.P.length) return false;
      if (s.zu && s.P.length <= 3) {
        G.sag(T('Drei Punkte braucht die Grenze mindestens.'));
        return false;
      }
      wahl = -1;
      ueber = null;
      setz({ ...s, P: s.P.filter((_, k) => k !== i), hand: true });
      return true;
    }
    // (where the points stand close a finger gets no more room than the mouse: whoever wants to slide the map would bend the border)
    const dicht = s => s.P.length > 3 && UMRISS.kanten(s.P, s.zu).reduce((q, k) => q + k.l, 0) / s.P.length < 26 * karte.meterProPx(), // prettier-ignore
      nah = s => (finger && !dicht(s) ? NAHF : NAH);
    // what lies under the mouse: a point, the middle of a side (a new point waits there), a side
    function was(p) {
      const s = S();
      if (!s.P.length) return null;
      let best = null,
        d = nah(s);
      s.P.forEach((q, i) => {
        const e = ab2(px(q), p);
        if (e <= d) ((d = e), (best = { art: 'punkt', i }));
      });
      if (best || !s.zu) return best;
      for (const k of UMRISS.kanten(s.P, true)) {
        const a = px(k.a),
          b = px(k.b);
        if (ab2(a, b) < (finger ? PLUS : 34)) continue;
        if (ab2([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], p) <= (finger ? 18 : 9)) return { art: 'mitte', i: k.i };
      }
      const f = UMRISS.kanteBei(s.P.map(px), true, p, 7);
      return f && ab2(px(s.P[f.i]), px(s.P[(f.i + 1) % s.P.length])) >= 34 ? { art: 'kante', i: f.i } : null;
    }
    const ZEIGER = { punkt: 'move', mitte: 'copy', kante: 'move' };

    // ---------------- the layer ----------------
    function maus(ev) {
      if (an !== true) return false;
      if (ev.typ === 'pointerdown') finger = ev.e.pointerType === 'touch';
      const s = S(),
        p = ev.px,
        cv = karte.el.querySelector('canvas');
      if (ev.typ === 'pointerdown') {
        if (ev.e.button) return false;
        const w = was(p);
        if (!w || (!s.zu && w.i === 0 && s.P.length >= 3)) {
          if (wahl >= 0) ((wahl = -1), sagAllen());
          return false;
        }
        zug = { ...w, p, vor: s, P: s.P, q: meterBei(p), los: false };
        if (w.art === 'punkt') wahl = w.i;
        return true;
      }
      if (ev.typ === 'pointermove' && zug) {
        if (!zug.los) {
          if (ab2(zug.p, p) < 3) return true;
          zug.los = true;
          if (zug.art === 'mitte') {
            const k = UMRISS.kanten(zug.P, true)[zug.i];
            zug.P = [...zug.P.slice(0, zug.i + 1), k.m, ...zug.P.slice(zug.i + 1)];
            zug.i++;
            zug.art = 'punkt';
            wahl = zug.i;
          }
          V.neu({ ...s, P: zug.P, hand: true });
        }
        let P;
        if (zug.art === 'punkt') {
          const z = ziel(p, ev.e, zug.i);
          zug.rast = z.rast;
          P = zug.P.map((q, k) => (k === zug.i ? z.q : q));
        } else {
          const q = meterBei(p);
          P = UMRISS.kanteWeg(zug.P, zug.i, [q[0] - zug.q[0], q[1] - zug.q[1]]);
        }
        V.statt({ ...S(), P });
        cv.style.cursor = 'grabbing';
        sagAllen();
        return true;
      }
      if (ev.typ === 'pointerup' && zug) {
        zug = null;
        cv.style.cursor = '';
        sagAllen();
        return true;
      }
      if (ev.typ === 'pointermove') {
        const w = was(p),
          offen = art === 'zeichnen' && !s.zu;
        const f = !w && !offen && art === 'klick' && sammler && karte.ort().zoom >= AB_FLUR - 1 ? sammler.bei(...karte.vomBild(p)) : null; // prettier-ignore
        zeiger = offen ? { px: p, ...ziel(p, ev.e) } : null;
        ueber = w;
        feld = f && f.f;
        cv.style.cursor = w ? ZEIGER[w.art] : offen ? 'crosshair' : art === 'klick' && !w ? 'pointer' : '';
        karte.el.title = '';
        karte.neu();
        return true;
      }
      if (ev.typ === 'pointerleave') {
        zeiger = ueber = feld = null;
        karte.neu();
        return false;
      }
      if (ev.typ === 'dblclick') {
        const w = was(p);
        if (s.zu && w && w.art === 'punkt') return (loesche(w.i), true);
        if (!s.zu && art === 'zeichnen' && s.P.length) return (schliesse(), true);
        return art === 'klick' && karte.ort().zoom >= AB_FLUR ? true : false;
      }
      if (ev.typ === 'contextmenu') {
        const w = was(p);
        if (w && w.art === 'punkt') return (loesche(w.i), true);
        return false;
      }
      return false;
    }

    function zugVon(g, L, zu) {
      g.beginPath();
      L.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
      if (zu) g.closePath();
    }
    const formen = new WeakMap(); // parcel → its rings on the map, with their box
    function form(f) {
      let q = formen.get(f);
      if (!q) {
        const R = f.teile.flatMap(t => [t.aussen, ...t.innen]).map(r => r.map(p => karte.welt(p))),
          k = [1, 1, 0, 0];
        for (const r of R) for (const [x, y] of r) ((k[0] = Math.min(k[0], x)), (k[1] = Math.min(k[1], y)), (k[2] = Math.max(k[2], x)), (k[3] = Math.max(k[3], y))); // prettier-ignore
        formen.set(f, (q = { R, k }));
      }
      return q;
    }
    function maleFlur(g) {
      const zoom = karte.ort().zoom;
      if (!sammler || zoom < AB_FLUR - 0.4 || !sammler.flaechen.size) return;
      const B = karte.el.clientWidth,
        H = karte.el.clientHeight,
        stark = art === 'klick' ? 1 : 0.55,
        weg = new Path2D(),
        wahlen = new Set(S().S.map(q => q.id)),
        schrift = [];
      for (const f of sammler.flaechen.values()) {
        const { R, k } = form(f),
          a = karte.ausWelt([k[0], k[1]]),
          b = karte.ausWelt([k[2], k[3]]);
        if (b[0] < 0 || a[0] > B || b[1] < 0 || a[1] > H) continue;
        for (const r of R) {
          r.forEach((w, i) => {
            const p = karte.ausWelt(w);
            weg[i ? 'lineTo' : 'moveTo'](p[0], p[1]);
          });
          weg.closePath();
        }
        if (f === feld && !wahlen.has(f.id)) {
          const F = new Path2D();
          for (const r of R) {
            r.forEach((w, i) => {
              const p = karte.ausWelt(w);
              F[i ? 'lineTo' : 'moveTo'](p[0], p[1]);
            });
            F.closePath();
          }
          g.fillStyle = 'rgba(255,210,74,.28)';
          g.fill(F, 'evenodd');
        }
        if (art === 'klick' && zoom > 18.3 && f.nummer && b[0] - a[0] > 46 && b[1] - a[1] > 22) schrift.push([f, a, b]);
      }
      g.lineJoin = 'round';
      g.strokeStyle = `rgba(20,28,16,${0.4 * stark})`;
      g.lineWidth = 3;
      g.stroke(weg);
      g.strokeStyle = `rgba(255,255,255,${0.85 * stark})`;
      g.lineWidth = 1.2;
      g.stroke(weg);
      g.font = '500 11px "IBM Plex Sans", system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const [f, a, b] of schrift) {
        const t = f.teile[0],
          m = schwerpunkt(t.aussen),
          p = karte.ausWelt(karte.welt(m));
        if (p[0] < a[0] || p[0] > b[0]) continue;
        // (beside the names of the streets and the numbers of the houses: a little higher or lower, or not at all)
        const w = g.measureText(f.nummer).width / 2 + 3,
          y = [0, -16, 16].map(d => p[1] + d).find(v => v > a[1] + 7 && v < b[1] - 7 && karte.platz([p[0] - w, v - 7, p[0] + w, v + 7])); // prettier-ignore
        if (y === undefined) continue;
        g.lineWidth = 3;
        g.strokeStyle = 'rgba(20,28,16,.7)';
        g.strokeText(f.nummer, p[0], y);
        g.fillStyle = '#fff';
        g.fillText(f.nummer, p[0], y);
      }
    }
    const mitten = new WeakMap();
    function schwerpunkt(R) {
      let m = mitten.get(R);
      if (!m) {
        let x = 0,
          y = 0,
          s = 0;
        const [ox, oy] = R[0];
        for (let i = 0; i < R.length; i++) {
          const a = R[i],
            b = R[(i + 1) % R.length],
            k = (a[0] - ox) * (b[1] - oy) - (b[0] - ox) * (a[1] - oy);
          x += (a[0] + b[0] - 2 * ox) * k;
          y += (a[1] + b[1] - 2 * oy) * k;
          s += k;
        }
        m = Math.abs(s) > 1e-14 ? [ox + x / (3 * s), oy + y / (3 * s)] : R[0];
        mitten.set(R, m);
      }
      return m;
    }
    function schild(g, text, x, y, belegt, immer) {
      const w = g.measureText(text).width + 12,
        k = [x - w / 2, y - 10, x + w / 2, y + 10];
      if (!immer && belegt.some(q => q[0] < k[2] && k[0] < q[2] && q[1] < k[3] && k[1] < q[3])) return;
      belegt.push(k);
      g.fillStyle = 'rgba(255,250,240,.95)';
      g.beginPath();
      g.roundRect(k[0], k[1], w, 20, 6);
      g.fill();
      g.fillStyle = DUNKEL;
      g.fillText(text, x, y + 0.5);
    }
    function male(g) {
      if (!an) return;
      if (an !== 'zeigen') maleFlur(g);
      const s = S(),
        L = s.P.map(px),
        n = L.length;
      if (!n) {
        if (zeiger && (zeiger.rast === 'punkt' || zeiger.rast === 'linie')) kringel(g, px(zeiger.q));
        return;
      }
      const B = karte.el.clientWidth,
        H = karte.el.clientHeight,
        rot = kreuzungen(s);
      if (s.zu) {
        // everything that is not the property steps back
        g.beginPath();
        g.rect(0, 0, B, H);
        L.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
        g.closePath();
        g.fillStyle = art === 'klick' ? 'rgba(18,26,14,.24)' : 'rgba(18,26,14,.36)';
        g.fill('evenodd');
      }
      g.lineJoin = g.lineCap = 'round';
      zugVon(g, L, s.zu);
      g.strokeStyle = 'rgba(20,28,16,.75)';
      g.lineWidth = 5.5;
      g.stroke();
      g.strokeStyle = GELB;
      g.lineWidth = 2.6;
      g.stroke();
      for (const i of rot) {
        zugVon(g, [L[i], L[(i + 1) % n]]);
        g.strokeStyle = ROT;
        g.lineWidth = 4;
        g.stroke();
      }
      g.font = '600 12px "IBM Plex Sans", system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const belegt = [],
        links = GRUND.inhalt(s.P) > 0 ? 1 : -1;
      // lengths beside the sides, outside; the long ones first
      const K = UMRISS.kanten(s.P, s.zu).map(k => ({ ...k, a: L[k.i], b: L[(k.i + 1) % n] })).map(k => ({ ...k, d: ab2(k.a, k.b) })); // prettier-ignore
      const zieht = zug && zug.los ? (zug.art === 'punkt' ? [(zug.i + n - 1) % n, zug.i] : [zug.i]) : [];
      const zeig = k => {
        const nx = ((k.b[1] - k.a[1]) / (k.d || 1)) * (s.zu ? links : 1),
          ny = (-(k.b[0] - k.a[0]) / (k.d || 1)) * (s.zu ? links : 1);
        // (on the screen y runs down: outside of a counter-clockwise border is to the right of its sides)
        const w = finger && s.zu && k.d >= PLUS ? 12 : 0; // (beside its plus)
        schild(g, m1(k.l), (k.a[0] + k.b[0]) / 2 - nx * (21 + w), (k.a[1] + k.b[1]) / 2 - ny * (15 + w), belegt, zieht.includes(k.i)); // prettier-ignore
      };
      for (const i of zieht) if (K[i]) zeig(K[i]);
      for (const k of K.slice().sort((a, b) => b.d - a.d)) if (k.d > 44 && !zieht.includes(k.i)) zeig(k);
      // the line on its way
      const offen = !s.zu && art === 'zeichnen';
      if (offen && zeiger && zeiger.q && !zug) {
        const z = px(zeiger.q),
          zuSchluss = n >= 3 && ab2(L[0], zeiger.px) <= NAH + 2,
          e = zuSchluss ? L[0] : z;
        g.setLineDash([7, 6]);
        zugVon(g, [L[n - 1], e]);
        g.strokeStyle = 'rgba(20,28,16,.7)';
        g.lineWidth = 4.5;
        g.stroke();
        g.strokeStyle = GELB;
        g.lineWidth = 2;
        g.stroke();
        g.setLineDash([]);
        const l = Math.hypot(zeiger.q[0] - s.P[n - 1][0], zeiger.q[1] - s.P[n - 1][1]);
        if (!zuSchluss && ab2(L[n - 1], z) > 24) schild(g, m1(l), e[0] + 6, e[1] + 26, belegt, true);
        if (zuSchluss) schild(g, T('Klick schließt die Grenze'), L[0][0], L[0][1] + 28, belegt, true);
        else if (zeiger.rast === 'punkt' || zeiger.rast === 'linie') kringel(g, z);
      }
      if (zug && zug.los && zug.rast && zug.rast !== 'winkel') kringel(g, L[zug.i]);
      // handles: all of them while there are few, small ones where they stand close
      if (an === 'zeigen') return;
      const dicht = n > 3 && K.reduce((q, k) => q + k.d, 0) / K.length < 26;
      L.forEach((q, i) => {
        const da = (ueber && ueber.art === 'punkt' && ueber.i === i) || wahl === i || (offen && i === 0 && n >= 3);
        g.beginPath();
        g.arc(q[0], q[1], da ? 7 : dicht ? 3 : 5, 0, 7);
        g.fillStyle = wahl === i ? GELB : '#fff';
        g.fill();
        g.lineWidth = da ? 2.5 : dicht ? 1.2 : 2;
        g.strokeStyle = DUNKEL;
        g.stroke();
      });
      // the plus of a side: of the one the mouse is over; a finger is never over one, it sees them all
      const mitPlus = !s.zu || (zug && zug.los) ? [] : finger ? K.filter(k => k.d >= PLUS) : ueber && ueber.art !== 'punkt' && K[ueber.i] ? [K[ueber.i]] : []; // prettier-ignore
      for (const k of mitPlus) {
        const m = [(k.a[0] + k.b[0]) / 2, (k.a[1] + k.b[1]) / 2];
        g.beginPath();
        g.arc(m[0], m[1], 8, 0, 7);
        g.fillStyle = !finger && ueber.art === 'mitte' ? GELB : 'rgba(255,255,255,.92)';
        g.fill();
        g.lineWidth = 1.8;
        g.strokeStyle = DUNKEL;
        g.stroke();
        zugVon(g, [[m[0] - 4, m[1]], [m[0] + 4, m[1]]]); // prettier-ignore
        g.stroke();
        zugVon(g, [[m[0], m[1] - 4], [m[0], m[1] + 4]]); // prettier-ignore
        g.stroke();
      }
    }
    function kringel(g, q) {
      g.beginPath();
      g.arc(q[0], q[1], 10, 0, 7);
      g.strokeStyle = 'rgba(20,28,16,.7)';
      g.lineWidth = 4;
      g.stroke();
      g.strokeStyle = '#8fe07a';
      g.lineWidth = 2;
      g.stroke();
    }

    // ---------------- keys ----------------
    function taste(e) {
      if (an !== true || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
      const s = S(),
        strg = e.ctrlKey || e.metaKey;
      let gut = false;
      if (strg && e.key.toLowerCase() === 'z') gut = e.shiftKey ? vor() : zurueck();
      else if (strg && e.key.toLowerCase() === 'y') gut = vor();
      else if (strg) return;
      else if (e.key === 'Enter' && !s.zu && (e.target === karte.el || e.target === karte.el.ownerDocument.body))
        gut = schliesse(); // prettier-ignore
      else if (e.key === 'Delete' || e.key === 'Backspace')
        gut = wahl >= 0 ? loesche() : !s.zu && s.P.length ? (setz({ ...s, P: s.P.slice(0, -1) }), true) : false; // prettier-ignore
      else if (e.key === 'Escape' && wahl >= 0) ((wahl = -1), sagAllen(), (gut = true));
      if (gut) e.preventDefault();
    }
    function zurueck() {
      wahl = -1;
      const s = V.zurueck();
      if (s) sagAllen();
      return !!s;
    }
    function vor() {
      wahl = -1;
      const s = V.vor();
      if (s) sagAllen();
      return !!s;
    }

    // ---------------- what others see ----------------
    function stand() {
      const s = S();
      return {
        ...s,
        adresse: (!s.hand && s.adresse) || null, // (changed by hand: the address no longer stands for it)
        art,
        wahl,
        flaeche: s.zu ? GBFORM.inhalt(s.P) : 0,
        umfang: GBFORM.laenge(s.P, s.zu),
        kreuzt: s.P.length > 2 && kreuzungen(s).size > 0,
        kannZurueck: V.kannZurueck(),
        kannVor: V.kannVor(),
        laedt: !!(sammler && sammler.laedt()),
        wartet: !!wartetAuf,
        garten: (g => g && { wie: g.vorschlaege[g.i].wie, nummer: g.vorschlaege[g.i].nummer || '', name: g.name, n: g.vorschlaege.length, i: g.i, ...(g.teil && { teil: true }) })(gartenVon(s)), // prettier-ignore
        teilbar: s.zu && !s.hand && s.S.length === 1 && !gartenVon(s) && (FLURE.get(s.S[0].k) || {}).name === null && GBFORM.inhalt(s.P) > TEILBAR, // prettier-ignore
        sucht: !!sucht,
        anlage: s.S.length === 1 && !s.S[0].garten && FLURE.has(s.S[0].k) && FLURE.get(s.S[0].k).name !== null ? { name: FLURE.get(s.S[0].k).name } : null, // prettier-ignore
      };
    }
    function kastenGrad() {
      const { o, P } = S();
      if (!P.length) return null;
      const E = P.map(p => GRUNDGEO.grad(o, p[0], p[1])),
        x = E.map(p => p[0]),
        y = E.map(p => p[1]);
      return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
    }
    // what the border rests on: { quellen: [FLUR.quelle …] of the parcels, or whoever drew the one garden, kleingarten: { name, stand, osm? } | null, bisher: is it still the one it began with }
    function belege() {
      const s = S(),
        g = gartenVon(s);
      return {
        quellen: g ? [g.vorschlaege[g.i].quelle].filter(Boolean) : [...new Set(s.S.filter(q => !q.bisher).map(q => q.land))].map(FLUR.quelle).filter(Boolean), // prettier-ignore
        kleingarten: g && !g.teil ? { name: g.name || '', stand: new Date().toISOString().slice(0, 10), ...(g.osm && { osm: true }) } : null, // prettier-ignore
        bisher: s.S.some(q => q.bisher),
      };
    }
    function paket({ id = 'garten', name, bundesland, staat, quellen = [] } = {}) {
      const s = S();
      if (!s.zu || s.P.length < 3) return null;
      const { o } = s,
        [lon, lat] = GRUNDGEO.grad(o, ...GBFORM.mitte(s.P)),
        land = (s.S[0] && s.S[0].land) || bundesland || LAND.bei(lon, lat, 0.5)[0],
        // (a state only in Germany: whoever asks a law or an office looks for it)
        wo = LAND.NAME[land] ? 'DE' : staat || LAND.staat(lon, lat) || 'DE',
        ort = { lat: +lat.toFixed(7), lon: +lon.toFixed(7), land: wo, bundesland: LAND.NAME[land] ? land : undefined, zeitzone: wo === 'IT' ? 'Europe/Rome' : 'Europe/Berlin' }, // prettier-ignore
        grenze = s.P.map(p => GRUNDGEO.meter(ort, ...GRUNDGEO.grad(o, p[0], p[1])).map(GRUND.r2));
      const p = GRUND.leer({ id, name, ort, grenze });
      const B = belege();
      if (B.kleingarten) p.kleingarten = B.kleingarten;
      p.quellen = HERKUNFT.eintraege(B.quellen, s.hand).concat(quellen);
      return GRUND.lies(p);
    }

    function um(ort) {
      const { o, P } = S();
      return P.map(p => GRUNDGEO.meter(ort, ...GRUNDGEO.grad(o, p[0], p[1])).map(GRUND.r2));
    }

    const schicht = karte.schicht({ male, maus });
    const weg = [
      karte.hoer('klick', ({ lonlat, px: p, e }) => {
        if (an !== true) return;
        const s = S();
        if (art === 'zeichnen') {
          // (drawn somewhere else: the border that lies far away is in nobody's way)
          if (s.zu && weitWeg([lonlat])) G.woanders();
          if (!S().zu) setzPunkt(p, e);
        } else if (!was(p)) klickFlur(lonlat, karte.ort().zoom);
      }),
      karte.hoer('ruht', flurZeigen),
      abFlur,
    ];
    karte.el.ownerDocument.addEventListener('keydown', taste);

    Object.assign(G, {
      hoer: fn => (ohren.add(fn), () => ohren.delete(fn)),
      stand,
      art(neu) {
        if (neu && neu !== art) {
          art = neu;
          wahl = -1;
          zeiger = ueber = feld = null;
          // (a line begun by hand is given up when the person goes over to clicking; „undo“ brings it back)
          const s = S();
          if (art === 'klick' && !s.zu && s.P.length) V.neu(LEER);
          sagAllen();
        }
        return art;
      },
      zurueck,
      vor,
      schliesse,
      loesche,
      nimmWeg,
      nimm: (lon, lat) => klickFlur([lon, lat], karte.ort().zoom),
      nimmAdresse,
      garten,
      holeUm: (lon, lat) => holeUm(lon, lat),
      leere() {
        wahl = -1;
        if (S().P.length) setz(LEER);
      },
      // [lon, lat] → metres from the border, 0: in it, or there is none yet
      abstand: ll => abstand([ll]),
      // the person has gone on to another place: begin anew, „undo“ brings the old border back
      woanders() {
        G.leere();
        G.sag(T('Neu angefangen, die alte Grenze liegt woanders. Mit „Rückgängig“ kommt sie zurück.'));
      },
      setze({ o, P, zu = true, S: teile = [], hand = true, art: a }) {
        if (a) art = a;
        wahl = -1;
        V = UMRISS.verlauf(LEER);
        V.neu({ o, P, zu, S: teile, hand });
        sagAllen();
      },
      bisher(o, P, land) {
        wahl = -1;
        V = UMRISS.verlauf({ o, P, zu: true, hand: false, S: [{ k: 'bisher', id: 'bisher', bisher: true, nummer: '', gemarkung: '', flaeche: null, land, ring: P }] }); // prettier-ignore
        sagAllen();
      },
      an(ja) {
        if (ja !== undefined && ja !== an) {
          an = ja;
          zeiger = ueber = feld = zug = null;
          karte.neu();
          if (an) flurZeigen();
        }
        return an;
      },
      kasten: kastenGrad,
      flurZeigen,
      paket,
      belege,
      um,
      weg() {
        weg.forEach(f => f());
        schicht.weg();
        karte.el.ownerDocument.removeEventListener('keydown', taste);
      },
    });
    if (start) G.setze(start);
    flurZeigen();
    return G;
  }
  const herkunft = ({ S, hand }) => (!S.length ? 'gezeichnet' : hand ? 'geaendert' : S.some(q => q.garten) ? 'garten' : S.some(q => q.gelesen) ? 'abgelesen' : 'amtlich'); // prettier-ignore
  function abweichung({ S, zu, hand, flaeche, loecher }) {
    if (!S.length || !zu || hand || loecher || !S.every(q => q.flaeche)) return 0;
    const d = S.reduce((a, q) => a + q.flaeche, 0) - flaeche;
    return Math.abs(d) > Math.max(10, flaeche * 0.02) ? Math.round(d) : 0;
  }
  // V65: the street in front of the house is a parcel, too, and it lies right under the needle of a place without a number. A strip that long and narrow → { l, b } in metres (as a rectangle
  // of the same area and the same way round); a garden behind a terraced house (6 × 40 m) is none
  function streifen(flaeche, umfang) {
    const s = umfang / 4,
      w = s * s - flaeche;
    if (!(w > 0)) return null;
    const l = s + Math.sqrt(w),
      b = flaeche / l;
    return b < 16 && l > 90 && l > 8 * b ? { l: Math.round(l / 10) * 10, b: Math.round(b) } : null;
  }
  function worte(g) {
    if (!g.zu || g.kreuzt) return null;
    const G = g.S.length === 1 && g.S[0].garten,
      v = G && G.vorschlaege[G.i];
    // V65: one garden of a colony: nobody has measured it, and one is told so
    if (v)
      return {
        art: herkunft(g),
        titel: v.wie === 'osm' ? T('In OpenStreetMap eingezeichnet.') : T('Vom Luftbild abgelesen.'),
        saetze: [
          v.nummer && T('Dort hat er die Nummer {n}.', { n: v.nummer }),
          g.hand ? T('Du hast sie geändert.') : v.wie === 'osm' ? T('Schau, ob die Linie auf deinen Hecken und Zäunen liegt.') : T('Hecken, Zäune und Wege verraten die Grenze, auf etwa einen Meter genau.'), // prettier-ignore
        ].filter(Boolean),
        achtung: !g.hand,
      };
    const art = herkunft(g),
      gelesen = g.S.some(q => q.gelesen),
      geraten = !!g.adresse && g.adresse.wie === 'geraten',
      abgelesen = T('Vom amtlichen Kartenbild abgelesen, auf etwa 20 cm genau.'),
      titel = geraten
        ? T('Nur eine Vermutung.')
        : { amtlich: T('Amtliche Grenze.'), geaendert: gelesen ? T('Vom amtlichen Kartenbild abgelesen und von dir geändert.') : T('Amtliche Grenze, von dir geändert.'), abgelesen, gezeichnet: T('Von dir gezeichnet.') }[art], // prettier-ignore
      d = abweichung(g),
      recht = g.S.some(q => q.recht),
      soll = !g.hand && !geraten && g.S.length && g.S.every(q => q.flaeche),
      weg = !g.hand && g.S.length > 0 && streifen(g.flaeche, g.umfang),
      w = { f: g.S.reduce((a, q) => a + q.flaeche, 0), d: Math.abs(d) },
      // Italy: the map of the land register shows roughly where the borders are (Codice civile, art. 950: it holds where nothing better is known), and a house often has a parcel of its own
      insel = g.S.length > 0 && g.S.every(q => q.land === 'SIZ');
    return {
      art,
      titel,
      saetze: [
        VORWAHL.satz(g.adresse, g.S.length),
        weg && T('Die Fläche ist etwa {l} m lang und nur {b} m breit, vielleicht eine Straße oder ein Weg. Dann nimm sie mit dem × wieder weg und wähl das Grundstück daneben.', weg), // prettier-ignore
        geraten && (gelesen ? T('Die Grenze ist vom amtlichen Kartenbild abgelesen, auf etwa 20 cm genau.') : T('Die Grenze selbst ist amtlich.')), // prettier-ignore
        d > 0 && T('Eingetragen sind {f} m², {d} m² mehr als auf der Karte.', w),
        d < 0 && T('Eingetragen sind {f} m², {d} m² weniger als auf der Karte.', w),
        d ? T('Sie ist hier ungenau, miss im Zweifel nach.') : soll && T('Eingetragen sind {f} m².', w),
        insel && !g.hand && T('Auf Sizilien kann die amtliche Karte ein paar Meter danebenliegen. Schau, ob die Linie zu Mauern und Wegen auf dem Bild passt.'), // prettier-ignore
        insel && g.S.length === 1 && g.flaeche < 500 && T('Dort hat das Haus oft ein eigenes Flurstück. Gehört dir der Garten daneben, klick ihn auch an.'), // prettier-ignore
        recht && T('Hier wird der Boden gerade neu geordnet (Umlegung oder Flurbereinigung). Die gültige Grenze kann eine andere sein.'), // prettier-ignore
      ].filter(Boolean),
      achtung: !!d || recht || geraten || !!weg,
    };
  }
  return { baue, herkunft, abweichung, worte, streifen, AB_FLUR };
})();
