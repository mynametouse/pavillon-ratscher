// ===================== natur-strom 2: the electrical rules of a garden without a grid (VSELEK, pure) =====================
// Falko, 22.12.2026: „die sollen verkabelt werden, und das ist natürlich alles elektrisch korrekt. Hier möchte ich verstehen, wie das
// funktioniert … und schauen, worauf es ankommt“. Every check answers { lv: 0 fits | 1 mind this | 2 not like this, text, warum } in plain
// words. Sources of the numbers:
//   cold modules: Voc rises by |kv| % per kelvin below 25 °C; -15 °C is the design temperature here (a clear January morning in the valley)
//   voltage drop: ΔU = 2 · l · I / (κ · A) for direct and single-phase current, κ copper = 56 m/(Ω mm²) at 20 °C; 3 % is the usual aim
//   what a wire may carry: DIN VDE 0298-4 / IEC 60364-5-52 table B.52.2, PVC copper, two loaded wires, clipped to a wall (method C), 30 °C
//   fuse: protects the wire – at least the current that flows, never more than the wire may carry
export const VSELEK = (() => {
  const KALT = -15,
    WARM = 65, // a module's cells on a hot June noon
    KAPPA = 56,
    Q = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95],
    IZ = { 1.5: 19.5, 2.5: 27, 4: 36, 6: 46, 10: 63, 16: 85, 25: 112, 35: 138, 50: 168, 70: 213, 95: 258 },
    SICH = [2, 4, 6, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 150, 200, 250];
  const de = (v, n = 0) => (+v).toFixed(n).replace('.', ','),
    r1 = v => Math.round(v * 10) / 10;
  const s = (lv, text, warum = '') => ({ lv, text, warum });
  const ernst = L => L.reduce((m, e) => Math.max(m, e.lv), 0);
  // ---------------------------------------------------------------- modules in a row and side by side ----------------------------------------------------------------
  // n modules in a row (their volts add), par rows side by side (their amperes add)
  function strang(M, n = 1, par = 1) {
    return {
      n,
      par,
      p: M.p * n * par,
      voc: r1(M.voc * n),
      vocKalt: r1(M.voc * n * (1 + (M.kv / 100) * (KALT - 25))),
      vmp: r1(M.vmp * n),
      // (the working voltage falls a little faster than the open one: power's coefficient less the current's)
      vmpWarm: r1(M.vmp * n * (1 + ((M.kp - M.ki) / 100) * (WARM - 25))),
      isc: r1(M.isc * par),
      imp: r1(M.imp * par),
    };
  }
  // an input: { v: [lowest, highest], a, p, hart? } – E.start: the lowest voltage from which it begins (a charge controller: battery + 5 V)
  function passt(M, n, par, E) {
    const S = strang(M, n, par),
      L = [],
      min = Math.max(E.v[0], E.start || 0);
    if (S.vocKalt > E.v[1])
      L.push(
        s(
          2,
          `${de(S.vocKalt)} V bei Frost – der Eingang verträgt ${de(E.v[1])} V.`,
          `In Reihe addieren sich die Volt, und kalte Module liefern mehr: ${n} × ${de(M.voc, 1)} V werden bei −15 °C zu ${de(S.vocKalt)} V. Zu viel Spannung zerstört den Eingang sofort. Weniger Module in Reihe, dafür eine zweite Reihe daneben.`
        )
      );
    else if (S.vocKalt > E.v[1] * 0.96)
      L.push(
        s(
          1,
          `${de(S.vocKalt)} V bei Frost, erlaubt sind ${de(E.v[1])} V – sehr knapp.`,
          'An einem klaren, sehr kalten Morgen fehlt nur noch wenig bis zur Grenze. Sicherer ist ein Modul mit weniger Spannung oder ein Eingang bis 150 V.'
        )
      );
    if (S.vmpWarm < min)
      L.push(
        s(
          2,
          `Im Sommer nur ${de(S.vmpWarm)} V – der Eingang braucht mindestens ${de(min)} V.`,
          'Warme Module liefern weniger Spannung. Reicht sie nicht, lädt nichts: ein Modul mehr in Reihe.'
        )
      );
    if (E.hart && S.isc > E.hart)
      L.push(
        s(
          2,
          `${de(S.isc, 1)} A Kurzschlussstrom – der Regler verträgt ${de(E.hart)} A.`,
          'Nebeneinander geschaltete Reihen addieren ihre Ampere. Weniger Reihen, dafür mehr Module in Reihe, oder ein zweiter Regler.'
        )
      );
    else if (S.imp > E.a * 1.02)
      L.push(
        s(
          1,
          `Der Eingang nutzt ${de(E.a, 1)} A von ${de(S.imp, 1)} A.`,
          'Das schadet nicht, der Eingang nimmt nur, was er braucht. Mittags im Sommer bleibt etwas liegen; an trüben Tagen merkt man davon nichts.'
        )
      );
    if (par > 2 && M.sich)
      L.push(
        s(
          1,
          `${par} Reihen nebeneinander: jede braucht eine eigene Sicherung (höchstens ${M.sich} A).`,
          'Fällt eine Reihe aus, drücken die anderen ihren Strom hinein. Bei zwei Reihen reicht das nicht für einen Schaden, ab dreien schon.'
        )
      );
    // what the input can really take at noon
    const pStrom = Math.min(S.imp, E.a) * S.vmp,
      pNutz = Math.round(Math.min(S.p, pStrom, E.p || Infinity));
    if (E.p && S.p > E.p * 1.5)
      L.push(
        s(
          1,
          `${de(S.p)} W Module an ${de(E.p)} W Eingang.`,
          'Im Sommer bleibt mittags viel liegen, im Winter hilft jedes Modul mehr. Ein zweites Gerät oder ein zweiter Eingang nutzt sie besser.'
        )
      );
    if (!L.length)
      L.push(
        s(
          0,
          `Passt: ${de(S.vmp)} V, ${de(S.imp, 1)} A, bei Frost höchstens ${de(S.vocKalt)} V.`,
          `Erlaubt sind ${de(E.v[0])} bis ${de(E.v[1])} V. Die Zahl bei Frost zählt, nicht die auf dem Typenschild.`
        )
      );
    return Object.assign(S, { lv: ernst(L), saetze: L, pNutz, ein: E });
  }
  // the good ways to wire so many modules to one input, the best first: everything used, nothing forbidden, few rows, low current
  function wege(M, zahl, E) {
    const L = [];
    for (let n = 1; n <= zahl; n++)
      for (let par = 1; n * par <= zahl; par++) {
        const W = passt(M, n, par, E);
        if (W.lv < 2) L.push(Object.assign(W, { frei: zahl - n * par }));
      }
    return L.sort((a, b) => b.pNutz - a.pNutz || a.frei - b.frei || a.lv - b.lv || a.par - b.par);
  }
  // so many modules on all the inputs of a device → { teile: [{ ein, n, par, … }], uebrig, pNutz }
  function verteile(M, zahl, EIN) {
    let best = null;
    const geh = (i, rest, teile, p) => {
      if (i === EIN.length) {
        const q = { teile, uebrig: rest, pNutz: p };
        if (!best || p > best.pNutz + 1 || (Math.abs(p - best.pNutz) <= 1 && rest < best.uebrig)) best = q;
        return;
      }
      geh(i + 1, rest, teile, p);
      const seen = new Set();
      for (const w of wege(M, rest, EIN[i])) {
        const k = w.n * w.par;
        if (seen.has(k)) continue;
        seen.add(k);
        geh(i + 1, rest - k, teile.concat(w), p + w.pNutz);
      }
    };
    geh(0, zahl, [], 0);
    return best;
  }
  // ---------------------------------------------------------------- wire ----------------------------------------------------------------
  // l: metres one way, i: amperes, u: volts, q: mm² → drop, loss, what the wire may carry
  function leitung(l, i, u, q) {
    const du = (2 * l * i) / (KAPPA * q);
    return { l, i, u, q, du, proz: (du / u) * 100, verlust: du * i, iz: IZ[q] || 0 };
  }
  // the thinnest wire that keeps the drop and carries the current (with a quarter in reserve: it runs for hours)
  function querschnitt(l, i, u, max = 3) {
    for (const q of Q) {
      const W = leitung(l, i, u, q);
      if (W.proz <= max && IZ[q] >= i * 1.25) return W;
    }
    return null;
  }
  function pruefeLeitung(l, i, u, q, max = 3) {
    const W = leitung(l, i, u, q),
      B = querschnitt(l, i, u, max),
      rat = B
        ? `Hier sind ${de(B.q, B.q % 1 ? 1 : 0)} mm² richtig.`
        : 'Dafür gibt es kein vernünftiges Kabel: höhere Spannung oder kürzerer Weg.';
    let e;
    if (i > W.iz)
      e = s(
        2,
        `${de(q, q % 1 ? 1 : 0)} mm² trägt ${de(W.iz)} A, es fließen ${de(i, 1)} A.`,
        `Das Kabel wird heiß, im schlimmsten Fall brennt es. ${rat}`
      );
    else if (W.proz > max * 2)
      e = s(
        2,
        `${de(W.proz, 1)} % gehen im Kabel verloren (${de(W.du, 1)} von ${de(u)} V).`,
        `Lampen werden dunkel, Motoren laufen nicht an, Regler schalten ab. ${rat} Oder die Spannung erhöhen: doppelte Volt, halber Strom, ein Viertel Verlust.`
      );
    else if (W.proz > max)
      e = s(
        1,
        `${de(W.proz, 1)} % Verlust im Kabel, ${max} % sind das Ziel.`,
        `${rat} Halber Strom bei doppelter Spannung wäre ein Viertel des Verlustes.`
      );
    else
      e = s(
        0,
        `${de(q, q % 1 ? 1 : 0)} mm² passt: ${de(W.proz, 1)} % Verlust auf ${de(l)} m.`,
        `Es fließen ${de(i, 1)} A bei ${de(u)} V, das Kabel trägt ${de(W.iz)} A. Zu dünn hieße: warm, dunkel, schwach.`
      );
    return Object.assign(W, { lv: e.lv, satz: e, best: B ? B.q : null });
  }
  // the fuse for a wire: it carries the current with a quarter in reserve and blows before the wire suffers; null: the wire is too thin
  function sicherung(i, q) {
    const f = SICH.find(a => a >= i * 1.25);
    return f && f <= IZ[q] ? f : SICH.filter(a => a >= i && a <= IZ[q]).pop() || null;
  }
  // ---------------------------------------------------------------- motors ----------------------------------------------------------------
  // what a machine takes when it starts: an induction motor (table saw, planer, pump, compressor) five to seven times its power for a blink,
  // a universal motor (hand tool) about three times, with soft start hardly more than running. An inverter that cannot give it switches off.
  const ANLAUF = { induktion: 4, universal: 2.5, sanft: 1.3, elektronik: 1.2, ohm: 1 };
  function anlauf(g, WRq) {
    const w = g.w * (ANLAUF[g.motor] || 1);
    if (g.w > WRq.ac)
      return s(
        2,
        `${g.name}: ${de(g.w)} W – mehr als ${de(WRq.ac)} W Dauerleistung.`,
        'Das Gerät schaltet sofort ab. Dafür braucht es einen größeren Wechselrichter.'
      );
    if (w > WRq.spitze)
      return s(
        g.motor === 'induktion' && w > WRq.spitze * 1.6 ? 2 : 1,
        `${g.name}: läuft mit ${de(g.w)} W, zieht beim Anlaufen rund ${de(w)} W – es gibt ${de(WRq.spitze)} W.`,
        'Motoren brauchen beim Start für einen Augenblick ein Vielfaches. Ein Sanftanlauf davor (50 bis 250 €) hilft, oder ein größerer Wechselrichter.'
      );
    return s(
      0,
      `${g.name} läuft an: rund ${de(w)} W beim Start, möglich sind ${de(WRq.spitze)} W.`,
      'Beim Einschalten zählt die Spitzenleistung, danach die Dauerleistung.'
    );
  }
  // ---------------------------------------------------------------- wind and water, honestly ----------------------------------------------------------------
  // a wind wheel with diameter d in a place with a mean wind of vm m/s: the winds of a year spread as Rayleigh, cp what a small wheel really
  // takes from the wind (0.28), nothing below v0, never more than p → kWh a year
  function wind(W, vm, cp = 0.28) {
    const A = (Math.PI * W.d * W.d) / 4;
    let kwh = 0;
    for (let v = 0.25; v < 25; v += 0.5) {
      const f = ((Math.PI * v) / (2 * vm * vm)) * Math.exp((-Math.PI * v * v) / (4 * vm * vm)) * 0.5,
        p = v < W.v0 ? 0 : Math.min(W.p, 0.5 * 1.2 * A * v * v * v * cp);
      kwh += (p * f * 8766) / 1000;
    }
    return { A: r1(A * 10) / 10, kwh };
  }
  // a water wheel: q litres a second falling h metres, a third to a half of it becomes current (wheel, gear, generator)
  const wasserrad = (q, h, eta = 0.4) => {
    const w = q * 9.81 * h * eta;
    return { w, kwhTag: (w * 24) / 1000, kwh: (w * 8766) / 1000 };
  };
  // ---------------------------------------------------------------- the sauna ----------------------------------------------------------------
  // an electric heater: about 1 kW per cubic metre (never under 3), an hour to heat up, then an hour and a half at half power
  function sauna(m3) {
    const kw = Math.max(3, Math.round(m3 * 1.0 * 2) / 2),
      kwh = kw * (1 + 1.5 * 0.5);
    // dry beech: 4 kWh a kilo, a sauna stove brings 60 % of it into the room and the stones
    return { kw, kwh: r1(kwh), holzKg: r1(kwh / (4 * 0.6)), drehstrom: kw > 3.6 };
  }
  // ---------------------------------------------------------------- a day with a battery ----------------------------------------------------------------
  // ernte, last: 24 values in Wh; A: { wh, nutz, laden: [t0, t1], heizt }, o: { idle W, wg inverter, temp °C at the battery, soc: at the start }
  // → what was taken and what was missing, the battery hour by hour (share), what the full battery let lie
  function tag(ernte, last, A, o = {}) {
    const cap = A.wh * (A.nutz || 0.95),
      wg = o.wg || 0.9,
      idle = o.idle || 0,
      kalt = o.temp !== undefined && o.temp < A.laden[0] && !A.heizt,
      auf = 0.95; // into the battery and out again
    let c = (o.soc === undefined ? 0.5 : o.soc) * cap,
      fehlt = 0,
      frei = 0,
      nutz = 0,
      min = c;
    const soc = [];
    for (let h = 0; h < 24; h++) {
      let e = ernte[h];
      const b = last[h] / wg + (last[h] > 0 || o.immer ? idle : 0),
        direkt = Math.min(e, b);
      e -= direkt;
      let rest = b - direkt;
      const ausAkku = Math.min(rest, c);
      c -= ausAkku;
      rest -= ausAkku;
      if (e > 0) {
        const rein = kalt ? 0 : Math.min(e * auf, cap - c);
        c += rein;
        frei += e - rein / auf;
      }
      fehlt += rest * wg;
      nutz += last[h] - Math.min(last[h], rest * wg);
      min = Math.min(min, c);
      soc.push(cap ? c / cap : 0);
    }
    return { fehlt, frei, nutz, soc, ende: cap ? c / cap : 0, min: cap ? min / cap : 0, kalt };
  }
  return {
    KALT,
    WARM,
    KAPPA,
    Q,
    IZ,
    SICH,
    ANLAUF,
    strang,
    passt,
    wege,
    verteile,
    leitung,
    querschnitt,
    pruefeLeitung,
    sicherung,
    anlauf,
    wind,
    wasserrad,
    sauna,
    tag,
    ernst,
    de,
  };
})();
