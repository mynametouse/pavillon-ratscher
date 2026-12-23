// ===================== natur-innen: walls, ceiling and floor inside a planned building (GBINNENRAUM, pure) =====================
// Falko, 22.12.2026: „Innen … Bretter, Putz, Lehm, gestrichenes Holz, Farben“. Three choices in a building's options: o.iw the walls, o.ik the ceiling
// between the rafters, o.ib the floor. Without them the room set in effect brings its own (gbau/gb_innen_saetze.js: look), and without that the
// room stays as it was: bare studs, the back of the boards, planks. gbau/gb_innen.js calls baue() inside GBBAU.build – the lining stands 12 mm in front of
// the studs (as the sauna's), round doors and windows a casing, skirting boards, a bead in every corner; the rafters stay to be seen.
// Materials 'iw_…', 'ib_…', 'ic_…', 'il_…': gbau/gb_innen_mat.js.
export const GBINNENRAUM = (() => {
  // id, name, colour (for the chips), skirting and casing
  const WAND = [
    { id: 'roh', name: 'Ständer offen', hex: 0xc9a878 },
    { id: 'bretter', name: 'Fichtenbretter', hex: 0xdcb98a, leiste: 'il_natur' },
    { id: 'weiss', name: 'Bretter, weiß', hex: 0xefebe0, leiste: 'il_weiss' },
    { id: 'salbei', name: 'Bretter, Salbei', hex: 0xa9b49a, leiste: 'il_weiss' },
    { id: 'blau', name: 'Bretter, Taubenblau', hex: 0x8ea3b0, leiste: 'il_weiss' },
    { id: 'putz', name: 'Heller Putz', hex: 0xf0e9da, leiste: 'il_natur' },
    { id: 'lehm', name: 'Lehmputz', hex: 0xd2b48c, leiste: 'il_natur' },
  ];
  const DECKE = [
    { id: 'roh', name: 'Offen, rohe Schalung', hex: 0xc9a878 },
    { id: 'weiss', name: 'Offen, weiß gestrichen', hex: 0xf1ede3, mat: 'ic_weiss' },
    { id: 'hell', name: 'Offen, helle Fichte', hex: 0xe2c398, mat: 'ic_hell' },
    // flat: boards from wall to wall at the height of the eaves, the rafters out of sight
    { id: 'flachweiss', name: 'Flach, weiß', hex: 0xf1ede3, mat: 'ic_weiss', flach: true },
    { id: 'flach', name: 'Flach, helle Fichte', hex: 0xe2c398, mat: 'ic_hell', flach: true },
  ];
  const BODEN = [
    { id: 'roh', name: 'Rohe Dielen', hex: 0xc3a27a },
    { id: 'geoelt', name: 'Geölte Dielen', hex: 0xb5814f },
    { id: 'hell', name: 'Dielen, hell geseift', hex: 0xd8c6a8 },
    { id: 'dunkel', name: 'Dielen, dunkel', hex: 0x5d4533 },
    { id: 'fliesen', name: 'Tonfliesen', hex: 0xb0694a },
  ];
  const D = 0.012, // thickness of the lining
    CASE = 0.055; // width of the casing round an opening
  const hat = (L, id) => L.find(e => e.id === id) || null;
  // which rooms can be finished inside: closed ones with boarded walls (glass houses and the sauna's own lining stay)
  const kann = (T0, o) => !!T0 && T0.kind === 'haus' && o.wand !== 'glas' && o.innen !== 'sauna' && !T0.ganz; // (natur-haeuser: a wagon, a yurt … are finished inside by their own file)
  // what applies: the option, else the set's look, else bare
  function look(o, satz) {
    const s = satz || {};
    return {
      wand: hat(WAND, o.iw) ? o.iw : hat(WAND, s.wand) ? s.wand : 'roh',
      decke: hat(DECKE, o.ik) ? o.ik : hat(DECKE, s.decke) ? s.decke : 'roh',
      boden: hat(BODEN, o.ib) ? o.ib : hat(BODEN, s.boden) ? s.boden : 'roh',
    };
  }
  // free stretches of a0..a1 beside the openings
  function gaps(a0, a1, ops) {
    const out = [];
    let a = a0;
    for (const q of ops.slice().sort((x, y) => x.a0 - y.a0)) {
      if (q.a0 > a + 1e-6) out.push([a, Math.min(q.a0, a1)]);
      a = Math.max(a, q.a1);
    }
    if (a1 > a + 1e-6) out.push([a, a1]);
    return out;
  }
  function baue(K, T0, o, B, T, L) {
    // v25-drinnen: the boards of the floor as they look inside (1 mm over the ones that carry, which are the terrace's: weathered) – the sauna's too
    if (
      T0.kind === 'haus' &&
      !T0.ganz &&
      B.zf &&
      !o.qBoden &&
      !['orangerie', 'gewaechshaus'].includes(o.innen) &&
      o.wand !== 'glas'
    ) {
      if (look(o, L).boden === 'roh' || o.innen === 'sauna') {
        K.phase(2);
        K.teil('Diele');
        K.box('diele_innen', -o.w / 2 + T, o.w / 2 - T, -o.d / 2 + T, o.d / 2 - T, B.zf - 0.004, B.zf + 0.0012, 'x', {
          cast: false,
        });
      }
    }
    if (!kann(T0, o) || !B.WALLS || !B.OPS) return 0;
    // natur-budget: an insulated house is lined already, under its rafters too (gb_budget_bau.js daemmung) – those boards get the finish, no second skin
    // before them; and a floor one paid more for stays unless another is asked for
    const zu = !!o.qDaemm && K.P.some(p => p.bt === 'Innenverkleidung'),
      Dk = hat(DECKE, L.decke) || DECKE[0],
      flach = !!Dk.flach; // (then it hangs below the lined roof, that stays as it is)
    if (zu)
      for (const p of K.P) {
        if (p.bt === 'Innendecke' && Dk.mat && !flach) p.m = Dk.mat;
        if (p.bt === 'Innenverkleidung' && L.wand !== 'roh')
          p.m = p.m === 'schal' ? 'iw_' + L.wand : hat(WAND, L.wand).leiste;
      }
    const hw = o.w / 2 - T,
      hd = o.d / 2 - T,
      zf = B.zf,
      tan = Math.tan(((o.neig || 0) * Math.PI) / 180),
      sattel = o.dach === 'sattel',
      giebel = sattel && o.first === 'giebel',
      zE = zf + o.h,
      TOP = k => zf + B.WALLS[k].top,
      still = { cast: false };
    K.phase(8);
    // ---- floor: boards or tiles on the subfloor, 3 mm to be seen ----
    if (L.boden !== 'roh' && (!o.qBoden || hat(BODEN, o.ib))) {
      K.teil('Bodenbelag');
      K.box('ib_' + L.boden, -hw, hw, -hd, hd, zf - 0.004, zf + 0.0028, 'x', still);
      K.fl('Innenausbau', hat(BODEN, L.boden).name, 4 * hw * hd);
    }
    // ---- ceiling: boards between the rafters, just under the sheathing ----
    if (flach) {
      K.teil('Deckenbretter');
      const zd = Math.min(TOP('v'), TOP('h'), TOP('l'), TOP('r')) - 0.004;
      K.box(Dk.mat, -hw, hw, -hd, hd, zd, zd + 0.016, 'x', still);
      // a cove where it meets the walls
      const mk = (hat(WAND, L.wand) || {}).leiste || 'il_natur';
      for (const s of [-1, 1]) {
        K.box(mk, -hw, hw, s > 0 ? hd - D - 0.018 : -hd, s > 0 ? hd : -hd + D + 0.018, zd - 0.018, zd, 'x', still);
        K.box(mk, s > 0 ? hw - D - 0.018 : -hw, s > 0 ? hw : -hw + D + 0.018, -hd, hd, zd - 0.018, zd, 'y', still);
      }
      K.fl('Innenausbau', 'Decke: ' + Dk.name, 4 * hw * hd);
    } else if (L.decke !== 'roh' && o.deck !== 'glas' && !zu) {
      const m = Dk.mat,
        tv = (o.deck === 'gruen' ? 0.16 : 0.12) / Math.cos((o.neig * Math.PI) / 180) - 0.004,
        t = 0.004;
      K.teil('Deckenbretter');
      if (sattel) {
        const half = giebel ? o.w / 2 : o.d / 2,
          [a0, a1] = giebel ? [-hd, hd] : [-hw, hw],
          z = b => zE + (half - b) * tan + tv;
        for (const s of [-1, 1]) {
          const P = [
            [0, z(0) - t],
            [s * (half - 0.03), z(half - 0.03) - t],
            [s * (half - 0.03), z(half - 0.03)],
            [0, z(0)],
          ];
          K.prism(m, giebel ? 'y' : 'x', a0, a1, P, still);
        }
        K.fl(
          'Innenausbau',
          'Decke: ' + hat(DECKE, L.decke).name,
          ((2 * half) / Math.cos((o.neig * Math.PI) / 180)) * (a1 - a0)
        );
      } else {
        const vorn = B.WALLS.v.top >= B.WALLS.h.top,
          z = y => zE + ((vorn ? y : -y) + o.d / 2) * tan + tv,
          y0 = -o.d / 2 + 0.03,
          y1 = o.d / 2 - 0.03;
        K.prism(
          m,
          'x',
          -hw,
          hw,
          [
            [y0, z(y0) - t],
            [y1, z(y1) - t],
            [y1, z(y1)],
            [y0, z(y0)],
          ],
          still
        );
        K.fl('Innenausbau', 'Decke: ' + hat(DECKE, L.decke).name, 4 * hw * hd);
      }
    }
    if (L.wand === 'roh') return zu ? D : 0;
    // ---- walls ----
    const m = 'iw_' + L.wand,
      ml = hat(WAND, L.wand).leiste;
    // a box on the inner face of a wall: along it a0..a1, p..q off the studs into the room
    const wb = (mat, k, a0, a1, p, q, z0, z1, g) => {
      if (k === 'h') K.box(mat, a0, a1, -hd + p, -hd + q, z0, z1, g, still);
      else if (k === 'v') K.box(mat, a0, a1, hd - q, hd - p, z0, z1, g, still);
      else if (k === 'l') K.box(mat, -hw + p, -hw + q, a0, a1, z0, z1, g, still);
      else K.box(mat, hw - q, hw - p, a0, a1, z0, z1, g, still);
    };
    let flaeche = 0;
    for (const k of ['v', 'h', 'l', 'r']) {
      const e = k === 'v' || k === 'h' ? hw : hd,
        // (the frame of a deep window field reaches the floor; an opening's own frame is 1 cm wider)
        ops = (B.OPS[k] || []).map(q => ({
          a0: q.a0 - 0.012,
          a1: q.a1 + 0.012,
          s: q.s - (q.s > zf + 0.05 ? 0.024 : 0.2),
          h: q.h + 0.012,
          op: q,
        })),
        zt = TOP(k) - 0.002;
      K.teil('Innenverkleidung', k);
      const putze = (a0, a1, z0, z1) => {
        if (zu || a1 - a0 < 0.004 || z1 - z0 < 0.004) return;
        wb(m, k, a0, a1, 0, D, z0, z1, 'z');
        flaeche += (a1 - a0) * (z1 - z0);
      };
      for (const [a, b] of gaps(-e, e, ops)) putze(a, b, zf, zt);
      for (const q of ops) {
        const a = Math.max(-e, q.a0),
          b = Math.min(e, q.a1);
        putze(a, b, zf, q.s);
        putze(a, b, q.h, zt);
      }
      // under a mono-pitch or flat roof: the open strip between plate and sheathing, the rafters run through it
      if (!zu && !flach && !sattel && (k === 'v' || k === 'h'))
        wb(
          m,
          k,
          -e,
          e,
          0,
          D,
          zt,
          zt +
            0.13 / Math.cos((o.neig * Math.PI) / 180) +
            (k === (B.WALLS.v.top >= B.WALLS.h.top ? 'h' : 'v') ? T * tan : -T * tan),
          'z'
        );
      // the triangle of the gable, the wedge under a mono-pitch roof
      if (zu || flach); // (lined up to the ridge; nobody sees the gable over a flat ceiling)
      else if (sattel && (giebel ? k === 'v' || k === 'h' : k === 'l' || k === 'r')) {
        const half = giebel ? o.w / 2 : o.d / 2,
          t = half - T,
          p = k === 'v' ? [hd - D, hd] : k === 'h' ? [-hd, -hd + D] : k === 'r' ? [hw - D, hw] : [-hw, -hw + D];
        K.prism(
          m,
          giebel ? 'y' : 'x',
          p[0],
          p[1],
          [
            [-t, zE - 0.002],
            [t, zE - 0.002],
            [t, zE + T * tan],
            [0, zE + half * tan],
            [-t, zE + T * tan],
          ],
          still
        );
        flaeche += half * half * tan;
      } else if (!sattel && (k === 'l' || k === 'r') && Math.abs(B.WALLS.v.top - B.WALLS.h.top) > 0.02) {
        const vorn = B.WALLS.v.top > B.WALLS.h.top,
          z = y => zE + ((vorn ? y : -y) + o.d / 2) * tan,
          p = k === 'r' ? [hw - D, hw] : [-hw, -hw + D];
        K.prism(
          m,
          'x',
          p[0],
          p[1],
          [
            [-hd, zE - 0.002],
            [hd, zE - 0.002],
            [hd, z(hd)],
            [-hd, z(-hd)],
          ],
          still
        );
        flaeche += (o.d * o.d * tan) / 2;
      }
      // casing: two uprights and a head, 18 mm thick; the skirting stops at the door's casing
      K.teil('Bekleidung', k);
      for (const q of ops) {
        const tief = q.s < zf + 0.01,
          z0 = tief ? zf : q.op.s,
          a = q.op.a0,
          b = q.op.a1;
        for (const [x0, x1] of [
          [a - CASE, a - 0.004],
          [b + 0.004, b + CASE],
        ])
          if (x1 > -e + 0.004 && x0 < e - 0.004)
            wb(ml, k, Math.max(-e, x0), Math.min(e, x1), 0, D + 0.016, z0, q.op.h + CASE, 'z');
        wb(
          ml,
          k,
          Math.max(-e, a - 0.004),
          Math.min(e, b + 0.004),
          0,
          D + 0.016,
          q.op.h + 0.004,
          q.op.h + CASE,
          k === 'v' || k === 'h' ? 'x' : 'y'
        );
        // the reveal: thin boards from the casing to the window frame
        for (const x of [a - 0.012, b]) wb(ml, k, x, x + 0.012, -0.062, D, z0, q.op.h, 'z');
        wb(ml, k, a, b, -0.062, D, q.op.h, q.op.h + 0.012, k === 'v' || k === 'h' ? 'x' : 'y');
      }
      if (zu) continue; // (with skirting boards)
      K.teil('Sockelleiste', k);
      const boden = ops.filter(q => q.s < zf + 0.01).map(q => ({ a0: q.op.a0 - CASE, a1: q.op.a1 + CASE }));
      for (const [a, b] of gaps(-e, e, boden)) {
        wb(ml, k, a, b, 0, D + 0.013, zf, zf + 0.058, k === 'v' || k === 'h' ? 'x' : 'y');
        wb(ml, k, a, b, 0, D + 0.008, zf + 0.058, zf + 0.066, k === 'v' || k === 'h' ? 'x' : 'y');
      }
    }
    // the switch beside the entrance, at the side of the lock, its cable in a tube up the wall; a socket at the back
    if (B.door) {
      const a = Math.min(hw - 0.1, B.door.a1 + CASE + 0.12),
        zt = TOP('v') - 0.01;
      if (
        a > B.door.a1 + CASE + 0.045 &&
        !(B.OPS.v || []).some(q => q.a0 - CASE < a + 0.05 && q.a1 + CASE > a - 0.05)
      ) {
        K.teil('Schalter', 'v');
        wb('il_weiss', 'v', a - 0.041, a + 0.041, D, D + 0.011, zf + 1.01, zf + 1.092, 'z');
        wb('il_weiss', 'v', a - 0.028, a + 0.028, D, D + 0.0155, zf + 1.023, zf + 1.079, 'z');
        wb('il_weiss', 'v', a - 0.008, a + 0.008, D, D + 0.016, zf + 1.092, zt, 'z');
      }
      K.teil('Steckdose', 'r');
      const y = -hd + 0.32;
      if (!(B.OPS.r || []).some(q => q.s < zf + 0.4 && q.a0 < y + 0.1 && q.a1 > y - 0.1)) {
        wb('il_weiss', 'r', y - 0.076, y + 0.076, D, D + 0.01, zf + 0.26, zf + 0.341, 'z');
        for (const s of [-1, 1])
          wb('il_natur', 'r', y + s * 0.036 - 0.021, y + s * 0.036 + 0.021, D, D + 0.0105, zf + 0.28, zf + 0.321, 'z');
      }
    }
    // a bead in every corner
    K.teil('Eckleiste');
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const x = sx * (hw - D),
          y = sy * (hd - D);
        K.box(
          ml,
          Math.min(x, x - sx * 0.017),
          Math.max(x, x - sx * 0.017),
          Math.min(y, y - sy * 0.017),
          Math.max(y, y - sy * 0.017),
          zf + 0.066,
          Math.min(TOP('l'), TOP('v'), TOP('h')) - 0.01,
          'z',
          still
        );
      }
    if (!zu) K.fl('Innenausbau', 'Wände innen: ' + hat(WAND, L.wand).name, flaeche);
    return D;
  }
  const istFlach = id => !!(hat(DECKE, id) || {}).flach;
  // the flue of a stove that stands in the room: from its own pipe (q: { r, z } – radius and top, z above the floor) at x, y straight up through ceiling and
  // roof, a sheet where it goes in, a flashing with a collar on the covering, doubled above it, a rain cap on three struts. Its mouth stands 40 cm over the
  // ridge or a metre off the roof's skin, whichever is lower (Feuerungsverordnung § 9), 60 cm at least. zD: a flat ceiling's underside, or null
  // → [x, y, height of the mouth above the floor], or null where there is no roof
  function rohr(K, B, x, y, q, zD) {
    const F = B.RF,
      R = B.R;
    if (!F || !R) return null;
    const quer = R.ax === 'x',
      [a, b] = quer ? [x, y] : [y, x],
      zo = F.top(b),
      tan = (F.top(b + 0.01) - F.top(b - 0.01)) / 0.02,
      first = Math.max(...(R.kind === 'sattel' ? [0] : [R.b0, R.b1]).map(F.top)),
      zM = Math.max(zo + 0.6, Math.min(first + 0.4, zo + Math.hypot(1, tan))),
      zA = B.zf + q.z - 0.04,
      still = { cast: false },
      // a sheet along the roof, h: half its side, z(b): its lower face, d: its thickness
      blech = (m, h, z, d, o) =>
        K.prism(
          m,
          R.ax,
          a - h,
          a + h,
          [
            [b - h, z(b - h)],
            [b + h, z(b + h)],
            [b + h, z(b + h) + d],
            [b - h, z(b - h) + d],
          ],
          o
        );
    K.phase(8);
    K.teil('Ofenrohr');
    K.pipe('ofen', 'z', [x, y, (zA + zo) / 2], zo - zA, q.r + 0.003, still);
    K.pipe('ofen', 'z', [x, y, (zo - 0.04 + zM) / 2], zM - zo + 0.04, q.r + 0.028);
    K.teil('Dachdurchführung');
    if (zD === null) blech('ofen', 0.17, v => F.under(v) - 0.005, 0.005, { decke: true, cast: false });
    else K.box('ofen', x - 0.17, x + 0.17, y - 0.17, y + 0.17, zD - 0.005, zD, 'x', { decke: true, cast: false });
    blech('zink', 0.21, F.top, 0.006, still);
    K.pipe('zink', 'z', [x, y, zo + 0.07], 0.15, q.r + 0.075, { r2: q.r + 0.031 });
    K.teil('Regenhaube');
    for (const w of [0.3, 2.4, 4.5]) {
      const u = x + Math.cos(w) * (q.r + 0.02),
        v = y + Math.sin(w) * (q.r + 0.02);
      K.box('ofen', u - 0.004, u + 0.004, v - 0.004, v + 0.004, zM - 0.02, zM + 0.09, 'z', still);
    }
    K.pipe('ofen', 'z', [x, y, zM + 0.11], 0.05, q.r + 0.075, { r2: 0.03, cap: true });
    K.fl(
      'Innenausbau',
      'Ofenrohr doppelwandig mit Dachdurchführung und Regenhaube',
      Math.round((zM - zA) * 100) / 100,
      'm'
    );
    return [x, y, Math.round((zM - B.zf + 0.03) * 100) / 100];
  }
  // the steps of „Echt bauen“ for all this (gbau/gb_werk.js: the parts by their names, in this order; bahn(p): the axis along which a large part is cut
  // into strips one can carry)
  const SCHRITTE = [
    {
      id: 'innendecke',
      bt: ['Deckenbretter'],
      bahn: p => p.ax || 'x',
      worte: {
        titel: 'Decke innen verkleiden',
        was: 'Profilbretter anschrauben: bei offenem Dach zwischen die Sparren auf schmale Leisten, bei flacher Decke quer unter die Balken. An einer Seite beginnen, die Feder zeigt in den Raum.',
        achten: 'Jedes Brett sitzt bis zum Anschlag in der Nut. Alle paar Reihen mit der Wasserwaage prüfen.',
        fehler:
          'Die Bretter gleich nach dem Kauf anschrauben. Erst ein paar Tage im Raum liegen lassen, sonst klaffen im Winter die Fugen.',
        werkzeug: ['Akkuschrauber', 'Säge', 'Leiter', 'Klopfholz'],
      },
    },
    {
      id: 'innenwand',
      bt: ['Innenverkleidung'],
      bahn: p => (p.bg === 'l' || p.bg === 'r' ? 'y' : 'x'),
      worte: {
        titel: 'Wände innen verkleiden',
        was: 'Bretter oder Putzplatten auf die Ständer schrauben, in einer Ecke beginnen. Wer im Winter heizen will, klemmt vorher Holzfaserdämmung zwischen die Ständer und klebt eine Dampfbremse darüber.',
        achten: 'Die Kabel für Licht und Steckdose liegen, bevor das erste Brett sitzt.',
        fehler: 'Die Bretter dicht auf den Boden stoßen. Ein Zentimeter Luft bleibt, die Fußleiste deckt ihn ab.',
        werkzeug: ['Akkuschrauber', 'Säge', 'Wasserwaage', 'Tacker'],
      },
    },
    {
      id: 'innenboden',
      bt: ['Bodenbelag'],
      bahn: () => 'y',
      worte: {
        titel: 'Boden verlegen',
        was: 'Von der hinteren Wand zur Tür hin arbeiten. Dielen verdeckt in der Feder verschrauben und zweimal ölen, Fliesen auf einer Trennplatte kleben und verfugen.',
        achten: 'Rundum bleibt ein Zentimeter Fuge zur Wand.',
        fehler:
          'Lappen mit Leinöl zusammenknüllen. Sie können sich von selbst entzünden. Ausgebreitet im Freien trocknen lassen.',
        werkzeug: ['Akkuschrauber', 'Säge', 'Zugeisen', 'Pinsel'],
      },
    },
    {
      id: 'innenleisten',
      bt: ['Bekleidung', 'Eckleiste', 'Sockelleiste'],
      worte: {
        titel: 'Leisten und Rahmen',
        was: 'Rahmen um Fenster und Tür, Leisten in die Ecken, zuletzt die Fußleisten. Die Ecken auf Gehrung sägen, mit feinen Stiften heften.',
        achten: 'Die Fußleiste sitzt an der Wand fest, nicht am Boden. Der darf sich darunter bewegen.',
        fehler: 'Fugen mit Silikon füllen. Darauf hält keine Farbe. Acryl lässt sich überstreichen.',
        werkzeug: ['Gehrungssäge', 'Hammer', 'Zollstock'],
      },
    },
    {
      id: 'innenstrom',
      bt: ['Schalter', 'Steckdose'],
      worte: {
        titel: 'Lichtschalter und Steckdose',
        was: 'Die Leitung in einem Rohr auf der Wand vom Verteiler zu Schalter, Lampe und Steckdose führen.',
        achten: 'Der Stromkreis hängt an einem FI-Schutzschalter mit 30 mA.',
        fehler: 'Ein Verlängerungskabel als feste Leitung benutzen.',
        sicher: 'Anschließen darf nur eine Elektrofachkraft. Rohr und Dosen kann man selbst anschrauben.',
        werkzeug: ['Akkuschrauber', 'Wasserwaage', 'Säge'],
      },
    },
    {
      id: 'ofenrohr',
      bt: ['Ofenrohr', 'Dachdurchführung', 'Regenhaube'],
      worte: {
        titel: 'Ofenrohr durch das Dach',
        was: 'Das Rohr geht vom Ofen senkrecht durch Decke und Dach und endet 40 cm über dem First oder einen Meter von der Dachhaut. Ab der Decke ist es doppelwandig. Auf dem Dach dichtet eine Manschette, obenauf sitzt die Regenhaube.',
        achten:
          'Jedes Rohr steckt in dem darunter. Kondenswasser läuft dann innen zurück in den Ofen und nicht außen herunter.',
        fehler: 'Holz oder Dämmung ans Rohr lassen. Den Abstand vom Typenschild einhalten und mit Steinwolle füllen.',
        sicher:
          'Vor dem ersten Feuer nimmt der Schornsteinfeger alles ab. Am besten schon vor dem Kauf des Ofens anrufen.',
        werkzeug: ['Stichsäge', 'Blechschere', 'Akkuschrauber', 'Leiter'],
        material: ['Ofenrohr', 'Dachdurchführung', 'Regenhaube'],
      },
    },
  ].map(q => Object.assign({ ph: 8 }, q));
  return { WAND, DECKE, BODEN, look, kann, baue, rohr, istFlach, SCHRITTE, D };
})();
