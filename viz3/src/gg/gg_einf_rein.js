// ===================== natur-einfuehrung 1: the introduction – the pure part (GGEINREIN) =====================
// Falko, 25.12.2026, 21:47: „eine richtig schöne Intro und Einführung in … den ganzen Planer, weil es hat im Moment so viele Funktionen“. Chosen by click: a film,
// trying it oneself, a guided tour, hints by the way – for themselves, family and friends, in short sentences. Here is what needs no page:
//   LEKTION                the three lessons, one for every area of the bar: name, sentence, minutes
//   FILM                   the film's chapters: from which second, what it says (also what is read out where there is no sound)
//   FILME, filmLang(id)    the longer films, one for every area (26.12.2026): name, sentence, seconds, where they lie
//   ok(v), stand(v)        what is remembered: lessons done, the film seen, hints given
//   karte(F, z, k, o)      where the card stands: beside what it speaks of, never on it → { x, y, seite, pfeil }
//   TIPP, tipp(offen, s, o)  the hints: one sentence for a window opened for the first time; which one is due
//   gleit(a, b, k)         the pointer's way from one place to the other, in a light bow, soft at both ends
//   strecke(P, k)          a point on a line of points, at an even pace
export const GGEINREIN = (() => {
  const { min, max, hypot, abs } = Math;
  const klemm = (v, a, b) => max(a, min(b, v));
  // ---------------------------------------------------------------- the lessons ----------------------------------------------------------------
  const LEKTION = {
    garten: { name: 'Garten', satz: 'Etwas hineinstellen, einen Weg ziehen, Abend machen, hineingehen', min: 3 },
    werkstatt: { name: 'Werkstatt', satz: 'Eine Halle auswählen, einrichten, beim Aufbau zusehen', min: 2 },
    geniessen: { name: 'Genießen', satz: 'Hindurchgehen, hinsetzen, den Abend anschalten', min: 1 },
  };
  // ---------------------------------------------------------------- the film ----------------------------------------------------------------
  // [second, what is said]
  const FILM = [
    [0, 'Ein Morgen im Garten bei Ratscher.'],
    [9.3, 'So steht er heute da. Das Holzhaus, der Bungalow, die Werkstatt, die alte Garage.'],
    [18.4, 'Und so könnte er werden.'],
    [27.5, 'Links aussuchen, in den Garten klicken, fertig. Wege und Beete zieht ihr mit der Maus.'],
    [36.6, 'Oder ihr nehmt gleich einen fertigen Garten.'],
    [43.5, 'Schaut ihn euch im Frühling an, im Herbst und im ersten Schnee.'],
    [50.3, 'Hinten am Rand entsteht eure Werkstatt. Handgriff für Handgriff, bis zum ersten Brett.'],
    [61.7, 'Und abends geht ihr einfach hinein und setzt euch ans Feuer.'],
    [70.8, 'Planen. Bauen. Genießen. Womit fangt ihr an?'],
  ];
  // „Ein ausführlicher Intro-Film je Bereich, gerne auch mit diversen Details wäre super!“ (Falko, 26.12.2026). They lie beside the program (branch „filme“, not in the
  // source: tools/film/filme.py makes them); chapters and sentences come with each as <id>.json
  const FILME = {
    garten: {
      name: 'Den Garten planen',
      kurz: 'Garten planen',
      satz: 'Wege, Beete, Häuser, Waldgarten',
      sek: 251,
      musik: 'Fresh Air',
    },
    werkstatt: {
      name: 'Die Werkstatt',
      kurz: 'Werkstatt',
      satz: 'Vom Block zum Brett, und wie es schneller geht',
      sek: 244,
      musik: 'Wholesome',
    },
    geniessen: {
      name: 'Genießen',
      kurz: 'Genießen',
      satz: 'Ernten, kochen, ausruhen, Abend am Feuer',
      sek: 240,
      musik: 'Meditation Impromptu 02',
    },
  };
  const minuten = sek => Math.round(sek / 60) + ' min';
  const satz = t => {
    let s = FILM[0][1];
    for (const [a, w] of FILM) if (t >= a) s = w;
    return s;
  };
  // ---------------------------------------------------------------- what is remembered ----------------------------------------------------------------
  // { v: 1, fertig: { garten: 1 }, film: 1, tipps: { ggvor: 1 }, aus: true (no more hints) }
  const flach = o => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length <= 80;
  const ok = v => v === null || (!!v && v.v === 1 && flach(v.fertig || {}) && flach(v.tipps || {}));
  const stand = v =>
    Object.assign(
      { v: 1, fertig: {}, film: 0, tipps: {}, aus: false },
      ok(v) && v ? JSON.parse(JSON.stringify(v)) : {}
    );
  // ---------------------------------------------------------------- where the card stands ----------------------------------------------------------------
  // F: { w, h } the picture, z: { l, t, r, b } what the card speaks of (null: nothing, or the whole picture), k: { w, h } the card
  // o: { l, r, oben, unten } how far the library, the properties, the bar and the lever reach into the picture; frei: rectangles it had better not cover;
  // ein: the window the thing lies in
  const LUFT = 16,
    RAND = 12;
  const deckt = (a, b) => max(0, min(a.r, b.r) - max(a.l, b.l)) * max(0, min(a.b, b.b) - max(a.t, b.t));
  function karte(F, z, k, o = {}) {
    const l = o.l || 0,
      r = F.w - (o.r || 0),
      oben = (o.oben || 0) + RAND;
    if (!z)
      return {
        x: Math.round(klemm((l + r) / 2 - k.w / 2, RAND, max(RAND, F.w - k.w - RAND))),
        y: Math.round(oben),
        seite: '',
        pfeil: 0,
      };
    const mx = (z.l + z.r) / 2,
      my = (z.t + z.b) / 2,
      // (what lies in a window has its card beside that window, so that its neighbours stay in sight)
      e = o.ein || z,
      W = {
        unten: [mx - k.w / 2, e.b + LUFT],
        oben: [mx - k.w / 2, e.t - LUFT - k.h],
        rechts: [e.r + LUFT, my - k.h / 2],
        links: [e.l - LUFT - k.w, my - k.h / 2],
      },
      // what lies in the bar has its card under it, what lies at the bottom above it; at the sides beside it
      REIHE = o.ein
        ? mx < F.w * 0.5
          ? ['rechts', 'links', 'unten', 'oben']
          : ['links', 'rechts', 'unten', 'oben']
        : z.b < 80
          ? ['unten']
          : z.t > F.h - 110
            ? ['oben']
            : mx < F.w * 0.36
              ? ['rechts', 'unten', 'oben']
              : mx > F.w * 0.64
                ? ['links', 'unten', 'oben']
                : ['unten', 'oben', 'rechts', 'links'];
    let best = null;
    REIHE.forEach((s, i) => {
      const x = klemm(W[s][0], RAND, max(RAND, F.w - k.w - RAND)),
        y = klemm(W[s][1], RAND, max(RAND, F.h - k.h - RAND)),
        q = { l: x, t: y, r: x + k.w, b: y + k.h },
        voll = k.w * k.h,
        // (on the thing itself it never stands if there is any other way; on a window only if it must)
        d = deckt(q, z),
        n = (d ? 1 + (d / voll) * 10 : 0) + (o.frei || []).reduce((n0, f) => n0 + deckt(q, f) / voll, 0) * 2 + i * 0.05;
      if (!best || n < best.n - 1e-9) best = { n, s, x, y };
    });
    const quer = best.s === 'unten' || best.s === 'oben';
    return {
      x: Math.round(best.x),
      y: Math.round(best.y),
      seite: best.s,
      // the little arrow points at the middle of the thing
      pfeil: Math.round(quer ? klemm(mx - best.x, 22, k.w - 22) : klemm(my - best.y, 20, k.h - 20)),
    };
  }
  // ---------------------------------------------------------------- the hints ----------------------------------------------------------------
  // by the name a window has among the open ones (gg/gg_fenster.js), „ansicht:“ a view, „wahl“ a thing chosen. One sentence each: what one does not see by oneself
  const TIPP = {
    ggvor: 'Ein Klick baut den Vorschlag in den Garten. Bleiben tut er erst mit „Behalten“.',
    ggwb: 'Oben im Fenster stehen vier Schritte: auswählen, einrichten, aufbauen, arbeiten.',
    ggzeit: 'Das ändert nur das Licht. Dein Entwurf bleibt, wie er ist.',
    gggaeste: 'Nach dem Fest steht hier, was dem Garten noch fehlt.',
    ggvs: 'Jede Stufe hat ihren Preis, und „Zuschauen“ zeigt, wie sie eingebaut wird.',
    ggernte: 'Ein Klick auf eine Pflanze führt zu ihr in den Garten.',
    ggbluete: 'Fahr mit der Maus über die Monate, dann blüht im Garten, was dann blüht.',
    ggjahre: 'Zieh am Regler, und alles, was gepflanzt ist, wächst mit.',
    ggluft: 'Hier lassen sich Häuser, Bäume und die Grenze an ihren echten Platz ziehen.',
    ggproj: 'Gib jedem Bau ein Jahr. Der Regler zeigt dann, wie der Garten Jahr für Jahr entsteht.',
    ggpflege: 'Oben steht, wie viele Stunden der Garten in der Woche braucht, darunter, wie es weniger werden.',
    ggwaldgarten: 'Unten stellst du ein, wie alt der Garten ist, vom ersten bis zum zwanzigsten Jahr.',
    ggwochenende: 'Der Einkauf dafür passt auf eine Seite A4, zum Drucken oder als PDF.',
    ggfertigung: 'Alles beginnt mit eurem Weg von heute. Andere Wege wählst du bei den einzelnen Schritten.',
    ggfblock: 'Unten springst du von Kapitel zu Kapitel. „Augen“ zeigt es mit den eigenen Händen.',
    'ggpop:werkzeuge': 'Am schnellsten findet alles die Suche links. Taste B, dann tippen.',
    'ggpop:listen': 'Von hier kommen der Plan zum Ausdrucken, die Holzliste und der Einkauf.',
    'ggpop:entwplus': 'Bis zu acht Entwürfe haben Platz. Als Datei gesichert überstehen sie auch einen neuen Browser.',
    'ggpop:hinweise': 'Ein Klick auf einen Hinweis zeigt die Stelle im Garten.',
    'ansicht:plan': 'Im Plan stehen Maße und Abstände. Die Taste Tab wechselt die Ansicht.',
    'ansicht:fuss': 'E benutzt, wovor du stehst. H zeigt dieselbe Stelle, wie sie heute aussieht.',
    wahl: 'Rechts stehen Größe, Ausführung und Preis. Mit R drehst du, Entf nimmt es wieder weg.',
    heim: 'Leg dir den Garten auf den Home-Bildschirm. Dann bleiben deine Entwürfe da, und er öffnet sich auch ohne Netz.', // (v60: only on a phone or a tablet)
  };
  // (v60) the same where a finger does it: what a key or the pointer of a mouse does has another way there
  const TIPPFINGER = {
    ggvor: 'Einmal tippen baut den Vorschlag in den Garten. Bleiben tut er erst mit „Behalten“.',
    ggernte: 'Tippe auf eine Pflanze, dann führt der Garten dich zu ihr.',
    ggbluete: 'Tippe einen Monat an, dann blüht im Garten, was dann blüht.',
    'ggpop:werkzeuge': 'Am schnellsten findet alles die Suche in der Bibliothek.',
    'ggpop:hinweise': 'Tippe auf einen Hinweis, dann siehst du die Stelle im Garten.',
    'ansicht:plan': 'Im Plan stehen Maße und Abstände. Zwei Finger machen ihn größer.',
    'ansicht:fuss': '', // (the line above says how one walks; the card would lie on the circle)
    wahl: 'Unten stehen Größe, Ausführung und Preis. Zieh das Stück, und es rückt.',
  };
  const tippText = (id, finger) => (finger ? (TIPPFINGER[id] ?? TIPP[id]) : TIPP[id]) || '';
  const RUHE = 25; // s between two hints
  // offen: the names of what is open now, the newest last; s: stand; o: { jetzt, zuletzt } seconds
  function tipp(offen, s, o = {}) {
    if (!s || s.aus) return null;
    if ((o.jetzt || 0) - (o.zuletzt === undefined ? -1e9 : o.zuletzt) < RUHE) return null;
    for (const id of offen.slice().reverse()) if (TIPP[id] && !s.tipps[id]) return id;
    return null;
  }
  // ---------------------------------------------------------------- the pointer that shows the way ----------------------------------------------------------------
  const sanft = k => {
    const t = klemm(k, 0, 1);
    return t * t * (3 - 2 * t);
  };
  function gleit(a, b, k) {
    const t = sanft(k),
      L = hypot(b[0] - a[0], b[1] - a[1]) || 1,
      h = min(38, L * 0.12) * 4 * t * (1 - t),
      // (a hand draws a bow, always to the same side)
      n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    return [a[0] + (b[0] - a[0]) * t + n[0] * h, a[1] + (b[1] - a[1]) * t + n[1] * h];
  }
  // how long it takes (s): a short way as calm as a long one
  const dauer = (a, b) => klemm(0.45 + hypot(b[0] - a[0], b[1] - a[1]) / 900, 0.5, 1.5);
  function strecke(P, k) {
    if (P.length < 2) return P[0].slice();
    const L = P.slice(1).map((p, i) => hypot(...p.map((v, j) => v - P[i][j])));
    let s = klemm(k, 0, 1) * L.reduce((a, b) => a + b, 0);
    for (let i = 0; i < L.length; i++) {
      if (s <= L[i] || i === L.length - 1) {
        const t = L[i] ? klemm(s / L[i], 0, 1) : 0;
        return P[i].map((v, j) => v + (P[i + 1][j] - v) * t);
      }
      s -= L[i];
    }
    return P[P.length - 1].slice();
  }
  // ---------------------------------------------------------------- how a lesson goes on ----------------------------------------------------------------
  // the next step that has something to do here; -1: over
  function weiter(L, i, geht) {
    for (let k = i + 1; k < L.length; k++) if (!geht || geht(L[k])) return k;
    return -1;
  }
  // which lesson to offer next: the first one not done
  const naechste = s => Object.keys(LEKTION).find(k => !s.fertig[k]) || null;
  return {
    LEKTION,
    FILM,
    FILME,
    minuten,
    satz,
    ok,
    stand,
    karte,
    deckt,
    TIPP,
    RUHE,
    tipp,
    tippText,
    TIPPFINGER,
    gleit,
    dauer,
    strecke,
    sanft,
    weiter,
    naechste,
    winkel: (a, b) => abs(((a - b + 540) % 360) - 180),
  };
})();
