// ===================== natur-innen: little things to do in a furnished room (GGINNENTUN) =====================
// Besides sitting, lying, lamps and stoves (gg/gg_nutzen.js): read a page, stroke the cat, play a few chords, put on a record (the garden's one music), a move at nine men's morris,
// a row of knitting, a brush stroke, a sip of tea. One entry of the action button for all of them: it belongs to the nearest such thing within reach.
// The sounds are made in the Web Audio graph (plucked strings, a purr) – no recordings.
import { KERN } from '../core/kern.js';
import { audio } from '../audio/audio.js';
import { PLAY } from '../game/play.js';
import { P } from '../game/walkable.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GGINNEN } from './gg_innen.js';
export const GGINNENTUN = (() => {
  const S = { getan: 0, zuletzt: null };
  // read from the garden books on the shelf: true, short, for the season round
  const SEITEN = [
    '„Gießt man selten, aber gründlich, wachsen die Wurzeln in die Tiefe.“',
    '„Tomaten brauchen Luft an den Blättern und Wasser nur am Fuß.“',
    '„Im Herbst gesäter Spinat steht im April als erster auf dem Tisch.“',
    '„Ein Laubhaufen in der Ecke ist im November das beste Haus für einen Igel.“',
    '„Rosen schneidet man, wenn die Forsythie blüht.“',
    '„Knoblauch kommt im Oktober in die Erde und im Juli wieder heraus.“',
    '„Kompost ist fertig, wenn er nach Waldboden riecht.“',
    '„Bohnen erst nach den Eisheiligen, Mitte Mai, dann holen sie alles auf.“',
    '„Thymian will Sonne und mageren Boden. Dünger nimmt ihm den Duft.“',
    '„Wer Schnittlauch blühen lässt, bekommt Besuch von Hummeln.“',
  ];
  const der = L => {
    let i = Math.floor(Math.random() * L.length);
    return () => L[i++ % L.length];
  };
  const seite = der(SEITEN);
  // ---------------- sounds ----------------
  const roh = () => {
    const r = audio && audio.ready && audio.ready() && audio.raw && audio.raw();
    return r && r.ctx && r.sfx ? r : null;
  };
  let RAUSCH = null;
  const rauschen = c => {
    if (!RAUSCH) {
      RAUSCH = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = RAUSCH.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return RAUSCH;
  };
  // plucked strings, worked out as numbers (a delay line fed by a burst): notes [[seconds, Hz, loudness] …]
  function zupfen(noten, dauer, ton = 0.5) {
    const r = roh();
    if (!r) return null;
    const c = r.ctx,
      sr = c.sampleRate,
      buf = c.createBuffer(1, Math.ceil(sr * dauer), sr),
      d = buf.getChannelData(0);
    for (const [t0, f, a] of noten) {
      const n = Math.round(sr / f),
        z = new Float32Array(n);
      let vor = 0;
      for (let i = 0; i < n; i++) z[i] = vor = vor * 0.45 + (Math.random() * 2 - 1) * 0.55;
      const s = Math.floor(t0 * sr),
        L = Math.min(d.length - s, Math.floor(sr * 2.6));
      for (let i = 0, k = 0; i < L; i++, k = (k + 1) % n) {
        const v = z[k];
        d[s + i] += v * a * Math.min(1, (L - i) / (sr * 0.2));
        z[k] = (v * ton + z[(k + 1) % n] * (1 - ton)) * 0.9965;
      }
    }
    return { r, buf };
  }
  function spiele(q, laut) {
    if (!q) return null;
    const c = q.r.ctx,
      s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = q.buf;
    g.gain.value = laut;
    s.connect(g);
    g.connect(q.r.sfx);
    s.start(c.currentTime + 0.03);
    return { s, g, c };
  }
  const akkord = (t, L) => L.map((f, i) => [t + i * 0.028, f, 0.32]);
  const GRIFF = {
    G: [98, 123.5, 146.8, 196, 246.9, 392],
    D: [146.8, 220, 293.7, 370],
    Em: [82.4, 123.5, 164.8, 196, 246.9, 329.6],
    C: [130.8, 164.8, 196, 261.6, 329.6],
  };
  function gitarre() {
    const N = [];
    ['G', 'D', 'Em', 'C', 'G'].forEach((a, i) => {
      N.push(...akkord(i * 1.35, GRIFF[a]));
      if (i < 4) N.push(...akkord(i * 1.35 + 0.8, GRIFF[a].slice(2).reverse()));
    });
    spiele(zupfen(N, 8.6), 0.34);
  }
  // purring: soft noise swelling with every breath, chopped 25 times a second
  function schnurren() {
    const r = roh();
    if (!r) return;
    const c = r.ctx,
      t = c.currentTime + 0.05,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      h = c.createGain(),
      l = c.createOscillator(),
      lg = c.createGain();
    s.buffer = rauschen(c);
    s.loop = true;
    f.type = 'lowpass';
    f.frequency.value = 260;
    l.frequency.value = 25;
    lg.gain.value = 0.5;
    h.gain.value = 0.5;
    l.connect(lg);
    lg.connect(h.gain);
    g.gain.setValueAtTime(0.0001, t);
    for (let i = 0; i < 4; i++) {
      g.gain.exponentialRampToValueAtTime(0.34, t + i * 1.5 + 0.6);
      g.gain.exponentialRampToValueAtTime(0.09, t + i * 1.5 + 1.4);
    }
    g.gain.exponentialRampToValueAtTime(0.0001, t + 7);
    s.connect(f);
    f.connect(h);
    h.connect(g);
    g.connect(r.sfx);
    s.start(t);
    l.start(t);
    s.stop(t + 7.1);
    l.stop(t + 7.1);
  }
  // ---------------- what is done with which thing: [label, what happens → a thought] ----------------
  const lesen = ['Eine Seite lesen', () => seite()];
  const zug = der([
    'Drei in einer Reihe – eine Mühle! Einen Stein darf man dem anderen nehmen.',
    'Lieber die Ecke des mittleren Rings: von dort gehen drei Wege weiter.',
    'Zwei halb fertige Mühlen sind besser als eine ganze.',
  ]);
  const TUN = {
    lesezeug: lesen,
    buecher: lesen,
    buecherreihe: lesen,
    buecherregal: lesen,
    'wandregal-buecher': lesen,
    katzenkorb: ['Die Katze streicheln', () => (schnurren(), 'Sie schnurrt, ohne die Augen aufzumachen.')],
    gitarre: [
      'Ein paar Akkorde spielen',
      () => (gitarre(), 'G, D, e-Moll, C. Die tiefe Saite müsste man nachstimmen.'),
    ],
    // v26-praxis: one music in the whole garden – the record player is a switch of the same as the radio and „Musik“ in „Werkzeuge“ (gg/gg_musik.js)
    plattenspieler: [
      () => (window.GGMUSIK && window.GGMUSIK.an ? 'Platte anhalten' : 'Eine Platte auflegen'),
      () => {
        const M = window.GGMUSIK;
        if (!M) return null;
        M.schalte();
        return M.an ? `${M.wort().name}. ${M.wort().zeile[0].toUpperCase()}${M.wort().zeile.slice(1)}.` : null;
      },
    ],
    brettspiel: ['Einen Stein setzen', () => zug()],
    strickkorb: ['Eine Reihe stricken', () => 'Zwei rechts, zwei links. Bis zum Winter wird es ein Schal.'],
    staffelei: ['Weitermalen', () => 'Noch etwas Licht auf die Wiese. Der Himmel darf bleiben.'],
    teetablett: ['Einen Schluck Tee trinken', () => 'Pfefferminze aus dem eigenen Beet.'],
    bauklotz: ['Den Zug anschieben', () => 'Einmal um den Turm. Der Turm steht noch.'],
    werkbank: ['Einen Span abhobeln', () => 'Immer mit der Faser. Der Span kommt in einem Stück.'],
    waschtisch: ['Hände waschen', () => 'Das Wasser ist kühl und frisch vom Hahn im Garten.'],
    kuechenzeile: ['Wasser aufsetzen', () => 'In fünf Minuten gibt es Tee. Die Kräuter hängen schon bereit.'],
    kraeuterleiste: [
      'An den Kräutern riechen',
      () => 'Lavendel, Salbei, Kamille. Zwei Wochen luftig und dunkel, dann ins Glas.',
    ],
    saatkasten: ['Im Saatgut blättern', () => 'Mai: Bohnen, Gurken, Zucchini. Juni: noch einmal Salat.'],
    anzuchtschalen: ['Keimlinge gießen', () => 'Nur feucht halten, nicht nass. Morgens lüften.'],
    fusswanne: ['Füße eintauchen', () => 'Erst warm, dann kalt. Danach schläft man gut.'],
  };
  // the nearest such thing in the room one stands in, looked up four times a second
  let blick = { t: -1, h: null };
  function naechstes() {
    const t = performance.now();
    if (t - blick.t < 250) return blick.h;
    let best = null;
    for (const [id, E] of GGINNEN.ALL) {
      const L = GB3D.LIVE.get(id);
      if (!L || !E.group.visible || Math.hypot(P.x - L.it.x, P.y - L.it.y) > 8) continue;
      const R = L.B.innen.raum;
      for (const q of E.things) {
        if (!q.g || !TUN[q.e.d]) continue;
        const p = GB3D.toSite(L.r, q.e.x, q.e.y),
          h = GBINNEN.huelle(q.e, R),
          z = L.gz + R.zf + (h[4] + h[5]) / 2,
          d = Math.hypot(p[0] - P.x, p[1] - P.y) - Math.min(0.5, Math.max(q.d.mass[0], q.d.mass[2]) / 3);
        if (d < 1.15 && (!best || d < best.d)) best = { d, id, q, pos: [p[0], p[1], z] };
      }
    }
    blick = { t, h: best };
    return best;
  }
  // the one action for all of them – there is none before the first furnished room
  const ab = KERN.on('gginnen:ding', () => {
    ab();
    KERN.act({
      id: 'gginnen:tun',
      r: 2.2,
      get prio() {
        return -0.02 + (window.GGGRIFF && GGGRIFF.an ? 3 : 0);
      },
      label: () => {
        if (!GGINNEN.ALL.size || PLAY.seat) return null;
        const h = naechstes();
        if (!h) return null;
        const l = TUN[h.q.e.d][0];
        return typeof l === 'function' ? l() : l;
      },
      pos: () => (blick.h ? blick.h.pos : [P.x, P.y, P.feet - 50]),
      run: () => {
        const h = naechstes();
        if (!h) return;
        const satz = TUN[h.q.e.d][1](h.id, h.q);
        S.getan++;
        S.zuletzt = h.q.e.d;
        KERN.emit('gginnen:tun', { id: h.id, d: h.q.e.d, i: h.q.i });
        if (satz && PLAY.think) PLAY.think(satz);
      },
    });
  });
  return { S, TUN, naechstes };
})();
window.GGINNENTUN = GGINNENTUN;
