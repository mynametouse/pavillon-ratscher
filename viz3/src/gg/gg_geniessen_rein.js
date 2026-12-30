// ===================== natur-geniessen 1: what „Garten genießen“ decides without a picture (GGGENREIN, pure) =====================
// Falko, 24.12.2026: „… durch den garten gehen kann und alle dinge benutzen kann ohne dass ständig dies oder das ‚anfassen‘ stünde, sondern in dem ich einfach
// den garten und alles was darin ist nutzen und genießen kann ohne planung“.
//   erlaubt(id, label)   is this entry of the action button something one uses – or a tool of the planner?
//   kurz(label), art(label)   two or three words for it; the kind it counts as („Tür öffnen“ and „Tür schließen“ are one kind)
//   waehle(K, S)         which of the things near is meant: the one before one's feet and in the middle of the look, or none
//   stunden(auf, unter), naechste(min, H)   the four lights of a day, and the one after now
//   blick(p, yaw, D, zu) which way one looks into the garden on coming in: where most of it stands and no wall is in front
export const GGGENREIN = (() => {
  // ---------------- what belongs to planning and to other games ----------------
  const WERKZEUG =
      /^(gg:|gginnen:waehle$|gbfrei:|ggmasse:|gplan:|ggtb:|vsm:|mit:|fell:|veh:|trailer:|netz:|verkehr:|kran:|winde:|diesel:|fire:)/,
    // (V65: umstellen, umpflanzen, Form ändern … – what one does to a garden one plans, not in one one enjoys)
    WORTE =
      /anfassen|versetzen|umsetzen|umstellen|umpflanzen|form ändern|hier (ab)?setzen|entfernen|baukasten|planen|einrichten|maßband|messen/i;
  const erlaubt = (id, label) => !WERKZEUG.test(String(id || '')) && !!label && !WORTE.test(label);

  // ---------------- words ----------------
  function kurz(label) {
    const t = String(label || '')
      .split(' · ')[0]
      .split(': ')[0]
      .replace(/\s*\(.*$/, '')
      .trim();
    // (laying the wood and lighting it is one thing here)
    if (/^Holz einlegen/.test(t)) return 'Feuer anzünden';
    if (t.split(/\s+/).length > 3) {
      if (/^(auf|ans?|ins?|oben|unten)\b.*\ssetzen$/i.test(t)) return 'Hinsetzen';
      if (/^(auf|ins?|oben|unten)\b.*\s(legen|ausstrecken)$/i.test(t)) return 'Hinlegen';
    }
    return t;
  }
  const ARTEN = [
    [/^(tür|.*tür|.*tor|.*fenster|.*klappe|.*luke|lüften|schließen).*(öffnen|schließen|schieben)?$/i, 'tuer'],
    [/setzen$/i, 'sitzen'],
    [/grill/i, 'grill'],
    [/feuer|^holz|glut/i, 'feuer'],
    [/(legen|ausstrecken)$/i, 'liegen'],
    [/^licht|(laterne|lampe|kerze|fackel|leuchte|windlicht).*|(anzünden|löschen)$/i, 'licht'],
    [/dusche/i, 'dusche'],
    [/wasser (an|aus)|^wasser/i, 'wasser'],
    [/radio|platte|musik/i, 'musik'],
    [/pflücken|ernten|schneiden|aufsammeln|ausgraben|^ziehen/i, 'ernte'],
    [/streicheln/i, 'tier'],
    [/^(ein|aus)schalten/i, 'maschine'],
    [/^mit .* sprechen/i, 'reden'],
  ];
  function art(label) {
    const t = kurz(label);
    for (const [r, a] of ARTEN) if (r.test(t)) return a;
    return t
      .toLowerCase()
      .replace(/[\d.,]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // ---------------- which thing is meant ----------------
  const grad = v => (v * 180) / Math.PI,
    norm = a => ((((a + 180) % 360) + 360) % 360) - 180,
    kompass = (a, b) => grad(Math.atan2(b[0] - a[0], b[1] - a[1]));
  const WEITER = 0.75, // m: one may stand a step farther away than the planner lets one – a look at the bench is enough
    HOECHST = 2.8;
  // how well one thing is looked at: 0 straight, 1 at the edge of what counts, more: not meant. S: { auge, yaw, pitch }
  function neben(p, S) {
    const l = Math.max(0.05, Math.hypot(p[0] - S.auge[0], p[1] - S.auge[1])),
      quer = l < 0.35 ? 0 : Math.abs(norm(kompass(S.auge, p) - S.yaw)),
      hoch = Math.abs(grad(Math.atan2(p[2] - S.auge[2], l)) - S.pitch),
      // what is close fills more of the picture
      d = Math.hypot(l, p[2] - S.auge[2]);
    return Math.hypot(quer / (15 + 17 / Math.max(0.7, d)), hoch / (28 + 20 / Math.max(0.7, d)));
  }
  // K: [{ id, p: [x, y, z], r: its reach, prio }], S: { fuss: [x, y, z], koerper: which way the feet stand, auge, yaw, pitch, war: the id chosen last }
  // → its index, or −1
  function waehle(K, S) {
    let best = -1,
      bs = Infinity;
    K.forEach((k, i) => {
      // something going on (a throw, a swing) has the button to itself
      if (k.prio >= 40) {
        if (bs > -k.prio) [best, bs] = [i, -k.prio];
        return;
      }
      const d = Math.hypot(k.p[0] - S.fuss[0], k.p[1] - S.fuss[1]);
      if (d > Math.max(k.r, Math.min(HOECHST, k.r + WEITER)) || k.p[2] < S.fuss[2] - 0.7 || k.p[2] > S.fuss[2] + 2.6)
        return;
      // (seen over the figure's shoulder: not what lies between the camera and its back)
      if (d > 0.6 && Math.abs(norm(kompass(S.fuss, k.p) - S.yaw)) > 80) return;
      const n = neben(k.p, S);
      if (n > (k.id === S.war ? 1.15 : 1)) return;
      // (the planner lifts what one uses over „anfassen“ by three: that says nothing here)
      const pr = Math.max(-1, Math.min(1, k.prio > 1.9 ? k.prio - 3 : k.prio || 0)),
        s = n + d * 0.32 - pr * 0.22 - (k.id === S.war ? 0.14 : 0);
      if (s < bs) [best, bs] = [i, s];
    });
    return best;
  }

  // ---------------- the lights of a day ----------------
  // auf, unter: minutes of the day the sun rises and sets
  function stunden(auf, unter) {
    const a = Number.isFinite(auf) ? auf : 360,
      u = Number.isFinite(unter) ? unter : 1200;
    return [
      { id: 'morgen', name: 'Morgen', min: Math.round(a + 50) },
      { id: 'mittag', name: 'Mittag', min: Math.round(Math.max(a + 130, Math.min(u - 170, 13 * 60))) },
      { id: 'abend', name: 'Abend', min: Math.round(u - 42) },
      // (dark enough for every lamp, blue enough to see the garden)
      { id: 'nacht', name: 'Nacht', min: Math.round(Math.min(23 * 60 + 40, u + 62)) },
    ];
  }
  function naechste(min, H) {
    const m = ((min % 1440) + 1440) % 1440;
    // (past the night's hour comes the morning, also after midnight)
    return H.find(h => h.min > m + 12) || H[0];
  }
  const uhr = min => {
    const n = ((Math.round(min) % 1440) + 1440) % 1440;
    return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  };

  // ---------------- the first look ----------------
  // p: where one stands, yaw: along the way, D: [{ x, y, w: how much it counts }], zu(x, y): something stands here that one cannot look through
  function blick(p, yaw, D, zu = () => false) {
    let best = { yaw, s: -Infinity };
    for (let k = -5; k <= 5; k++) {
      const y = yaw + k * 9,
        a = (y * Math.PI) / 180;
      let s = -Math.abs(k) * 0.12;
      for (const q of D) {
        const d = Math.hypot(q.x - p[0], q.y - p[1]);
        if (d < 1.5 || d > 45) continue;
        const w = Math.abs(norm(kompass(p, [q.x, q.y]) - y));
        if (w < 34) s += ((q.w ?? 1) * (1 - w / 40)) / (1 + d / 12);
      }
      // a wall or a hedge a few steps ahead takes the view
      for (let t = 1; t <= 7; t++) if (zu(p[0] + Math.sin(a) * t, p[1] + Math.cos(a) * t)) s -= 2.4 / t;
      if (s > best.s) best = { yaw: y, s };
    }
    return ((best.yaw % 360) + 360) % 360;
  }
  return { erlaubt, kurz, art, neben, waehle, stunden, naechste, uhr, blick, norm, kompass };
})();
