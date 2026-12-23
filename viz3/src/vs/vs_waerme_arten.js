// ===================== versorgung waerme 1b: houses that are no framed box – wagon, yurt, round house, tea house, tree house, barrel (VSWART, pure) =====================
// The library's houses with a build-up of their own (T.ganz, gbau/gb_haus_*.js, chat `haeuser`) as heat sees them: felt under canvas, clay with logs, paper
// screens, staves. Sizes from the same options, layers from their own material lists; what the lists do not say is an assumption and stands in `annahme`.
//   VSWART.von(T, o)     S as VSWHAUS.vonO gives it, and: art (the type), ofen (the stove that is built in, or null), hilft [{ text, S }] what makes it
//                        warmer – in place of boards of insulation, which none of them can take · sommer: why no stove belongs into it
//   VSWART.mass(T, o)    { zb floor, traufe, first, halb, form: 'rund' | 'bogen' | 'dach', quer: the ridge runs along x, weich: a roof of cloth } over the ground: where a stove stands, where its pipe comes out
// A type nobody has told it about: by its box, said so.
export const VSWART = (() => {
  const RSI = 0.13,
    RSE = 0.04,
    UNTEN = 0.17, // towards a floor
    HOLZ = 0.13,
    FASER = 0.038,
    FILZ = 0.045, // felt of wool, 10 mm a layer
    LUFT = 0.16, // a still layer of air behind a cloth or a board
    ISO = 1.5, // double glazing with its frame
    HF = 0.13; // share of the frame's timber
  const klemm = (v, a, b) => Math.max(a, Math.min(b, v)),
    U = r => 1 / r,
    // insulation between timbers: r0 all other layers and both surfaces
    fach = (r0, d, l = FASER) => (1 - HF) / (r0 + d / l) + HF / (r0 + d / HOLZ),
    tan = g => Math.tan((g * Math.PI) / 180);
  const eing = o => o.innen !== 'leer';
  const teil = (k, name, A, u, f = 1) => ({ k, name, A: Math.max(0, A), U: u, f });
  const ofen = (name, kw, kg, x) => Object.assign({ name, kw, eta: 0.78, kg, art: 'dauer', eingebaut: true }, x);
  // common to all: what follows from the parts
  function fertig(T, S, o, x) {
    const flaeche = S.teile.reduce((s, t) => s + t.A, 0);
    return Object.assign(
      {
        name: T.name,
        art: T.id,
        g: 0.6,
        holz: flaeche,
        cwirk: 15 * S.V,
        warm: { stoff: 'keine', cm: 0, glas: 'zwei' },
        kabine: false,
        glashaus: false,
        ofen: null,
        hilft: [],
        annahme: [],
      },
      S,
      x
    );
  }
  // the same building with other parts: f(part) → its new U
  const mit = (S, f, x) =>
    Object.assign({}, S, { teile: S.teile.map(t => Object.assign({}, t, { U: f(t) })), hilft: [] }, x);

  const ARTEN = {
    // ---- shepherd's wagon: 6 cm of wood fibre in a light frame, 8 cm under the boards, a barrel roof ----
    schaeferwagen(T, o) {
      const bi = o.w - 0.19,
        ti = o.d - 0.19,
        st = 0.15 * o.w + 0.09, // the arch over the walls
        V = bi * ti * (o.h + st * 0.66),
        hf = klemm(o.h - 0.38, 0, 1.5) - 0.82,
        fenster =
          {
            eins: 1.4 * hf,
            zwei: 2.48 * hf + 0.28,
            band: Math.min(2.2, o.d - 1.9) * (Math.min(1.5, o.h - 0.36) - 0.95) + 0.7 * hf,
            tief: Math.min(1.5, o.w - 0.6) * (o.h - 0.64) + 1.4 * hf,
          }[o.fenster] || 0,
        doppel = /doppel/.test(o.tuer),
        tuer = (doppel ? 1.2 : 0.74) * Math.min(1.9, o.h + st - 0.16),
        brutto = 2 * (bi + ti) * o.h + (4 / 3) * bi * st,
        dach = o.w * (1 + (8 / 3) * (st / o.w) ** 2) * ti,
        r0 = RSI + 0.014 / HOLZ + 0.022 / HOLZ + RSE;
      const S = fertig(
        T,
        {
          V,
          grund: bi * ti,
          n: 0.7,
          teile: [
            teil('wand', 'Wände', brutto - fenster - tuer, fach(r0, 0.06)),
            teil('glas', 'Fenster', fenster, ISO),
            teil('tuer', doppel ? 'Türen' : 'Tür', tuer, /glas/.test(o.tuer) ? 2 : 2.2),
            teil('dach', 'Dach', dach, fach(RSI + 0.013 / HOLZ + 0.019 / HOLZ + RSE, 0.06)),
            // the wind goes under the wagon
            teil('boden', 'Boden', bi * ti, fach(UNTEN + 0.027 / HOLZ + RSE, 0.08)),
          ],
          glas: fenster * 0.75,
        },
        o,
        {
          ofen: eing(o) ? ofen('Kleiner Holzofen', 4, 60) : null,
          annahme: [
            '6 cm Holzfaser in Wänden und Dach, 8 cm im Boden',
            'Fenster mit Isolierglas',
            'Luftwechsel 0,7 je Stunde',
          ],
        }
      );
      S.hilft = [
        {
          text: 'Ein dicker Vorhang vor der Tür und Läden zu bei Nacht',
          S: mit(S, t => (t.k === 'tuer' || t.k === 'glas' ? U(1 / t.U + LUFT) : t.U)),
        },
      ];
      return S;
    },
    // ---- yurt: 10 mm of felt under canvas, lattice and inner cloth before it; the deck has 8 cm of insulation ----
    jurte(T, o) {
      const Ra = o.w / 2,
        Ri = Ra - 0.075,
        rK = klemm(o.w * 0.125, 0.5, 0.8),
        hk = (Ra - 0.055 - rK) * tan(o.neig || 30),
        fl = 0.62 * (Math.min(1.28, o.h - 0.3) - 0.62),
        fenster = ({ eins: 1, zwei: 2, band: 4, tief: 3 }[o.fenster] || 0) * fl,
        doppel = /doppel/.test(o.tuer),
        tuer = (doppel ? 1.2 : 0.86) * (o.h - 0.1),
        filz = lagen => U(RSI + LUFT + (0.01 * lagen) / FILZ + RSE),
        kegel = Math.PI * (Ra + rK) * Math.hypot(Ra - rK, hk);
      const S = fertig(
        T,
        {
          V: Math.PI * Ri * Ri * (o.h + hk * 0.4),
          grund: Math.PI * Ri * Ri,
          n: 1.5,
          teile: [
            teil('wand', 'Wand aus Filz', 2 * Math.PI * Ra * o.h - fenster - tuer, filz(1)),
            teil('glas', 'Fenster und Kuppel', fenster + Math.PI * rK * rK, 5.2),
            teil('tuer', doppel ? 'Türen' : 'Tür', tuer, 2.6),
            teil('dach', 'Dach aus Filz', kegel, filz(1)),
            teil('boden', 'Boden', Math.PI * Ra * Ra, fach(UNTEN + 0.027 / HOLZ + RSE, 0.08)),
          ],
          glas: fenster * 0.75 + Math.PI * rK * rK * 0.8,
        },
        o,
        {
          g: 0.8,
          cwirk: 10 * Math.PI * Ri * Ri * (o.h + hk * 0.4),
          ofen: eing(o) ? ofen('Kleiner Holzofen', 5, 70) : null,
          // (Thüringer Feuerungsverordnung § 9 (1) Nr. 3: a roof that is not „hart“ – at the ridge and 80 cm over it)
          rohr: 'Das Dach ist aus Tuch. Darum endet das Ofenrohr 80 cm über dem Kranz, so verlangt es die Thüringer Feuerungsverordnung (§ 9).',
          annahme: ['Eine Lage Filz, 10 mm', 'Kuppel aus einfachem Acrylglas', 'Luftwechsel 1,5 je Stunde'],
        }
      );
      S.hilft = [
        {
          text: 'Eine zweite Lage Filz auf Wand und Dach',
          S: mit(S, t => (t.k === 'wand' || t.k === 'dach' ? filz(2) : t.U), { n: 1.2 }),
        },
        {
          text: 'Eine dritte Lage, wie sie in der Mongolei im Winter aufliegt',
          S: mit(S, t => (t.k === 'wand' || t.k === 'dach' ? filz(3) : t.U), { n: 1 }),
        },
      ];
      return S;
    },
    // ---- round house: 32 cm of clay with straw (and logs), boards and 12 cm of soil on the roof, dry fill under the floor ----
    rundhaus(T, o) {
      const R = o.w / 2,
        Ri = R - 0.32,
        gross = o.w >= 5.2,
        ro = klemm(o.w * 0.09, 0.42, 0.62),
        b = gross ? 0.56 : 0.46,
        fenster = 2 * b * 0.48 + (Math.PI * b * b) / 2 + 2 * Math.PI * 0.36 ** 2,
        tuer = 0.98 * 1.5 + (Math.PI * 0.49 ** 2) / 2,
        h = o.h + 0.2,
        wand = 2 * Math.PI * (R - 0.16) * h - fenster - tuer,
        dach = (Math.PI * R * R) / Math.cos(((o.neig || 22) * Math.PI) / 180),
        // clay with straw of 1200 kg/m³; the logs walled in across it are a little lighter and drier
        uw = U(RSI + 0.32 / (o.mauer === 'glatt' ? 0.47 : 0.38) + RSE),
        gruen = extra => U(RSI + 0.022 / HOLZ + 0.12 / 0.6 + RSE + extra),
        V = Math.PI * Ri * Ri * (o.h + 0.6);
      const S = fertig(
        T,
        {
          V,
          grund: Math.PI * Ri * Ri,
          n: 0.8,
          teile: [
            teil('wand', 'Lehmwand', wand, uw),
            teil('glas', 'Fenster und Kuppel', fenster + Math.PI * ro * ro, 2),
            teil('tuer', 'Tür', tuer, 2.4),
            teil('dach', 'Gründach', dach, gruen(0)),
            teil('boden', 'Boden', Math.PI * Ri * Ri, U(UNTEN + 0.03 / HOLZ + LUFT + 0.15 / 0.13), 0.45),
          ],
          glas: fenster * 0.7 + Math.PI * ro * ro * 0.7,
        },
        o,
        {
          // the clay takes the heat slowly and keeps it: its inner ten centimetres, the bench and the stove
          cwirk: 15 * V + 33 * wand + 420,
          haut: (wand * 36e3 + (dach + Math.PI * Ri * Ri) * 9400) / (wand + dach + Math.PI * Ri * Ri),
          ofen: eing(o) ? ofen('Lehmofen', 2.4, 900, { eta: 0.85, art: 'speicher', abbrand: 19 }) : null,
          annahme: [
            'Lehm mit Stroh, 1200 kg je Kubikmeter',
            '15 cm Blähton unter den Dielen',
            'Isolierglas, Kuppel mit zwei Schalen',
            'Luftwechsel 0,8 je Stunde',
          ],
        }
      );
      S.hilft = [
        {
          text: 'Unter die Erde auf dem Dach 12 cm Kork oder Holzfaserplatten legen, gleich beim Bauen',
          S: mit(S, t => (t.k === 'dach' ? gruen(0.12 / 0.042) : t.U), { n: 0.6 }),
        },
      ];
      return S;
    },
    // ---- tea house: sliding screens on two sides, clay on reed on the other two, a floor over open air ----
    teehaus(T, o) {
      const rm = klemm(o.h * 0.27, 0.5, 0.62),
        papier = o.wand2 !== 'glas',
        rund = Math.PI * rm * rm,
        schirm = (o.w + o.d) * o.h,
        us = laden => U(RSI + (papier ? 0.01 : 0.006) + RSE + laden);
      const S = fertig(
        T,
        {
          V: o.w * o.d * o.h,
          grund: o.w * o.d,
          n: 3,
          teile: [
            teil('glas', papier ? 'Papierwände' : 'Glaswände', schirm, us(0)),
            teil('wand', 'Lehmwände', schirm - rund, 1.4),
            teil('fenster', 'Rundes Fenster', rund, 3),
            teil('dach', 'Dach', o.w * o.d * 1.06, 1.6),
            teil('boden', 'Boden', o.w * o.d, U(UNTEN + 0.027 / HOLZ + RSE)),
          ],
          glas: papier ? schirm * 0.3 : schirm * 0.7,
        },
        o,
        {
          sommer: papier
            ? 'Papier hält den Wind ab, aber nicht die Kälte. Und ein Feuer gehört nicht zwischen Papier und Binsenmatten.'
            : 'Die Schiebewände schließen nicht dicht, und ein Feuer gehört nicht zwischen Binsenmatten.',
          annahme: [
            'Schiebewände ohne Dichtung, Luftwechsel 3 je Stunde',
            'Lehm auf Schilf, 10 cm mit Luft dazwischen',
          ],
        }
      );
      S.hilft = [
        {
          text: 'Läden zu, eine Decke über die Knie, heißer Tee: So geht es von April bis Oktober',
          S: null,
        },
      ];
      return S;
    },
    // ---- tree house: boards outside and inside with air between, a floor in the wind ----
    baumhaus(T, o) {
      const giebel = (o.w * o.w * tan(o.neig || 38)) / 2,
        fenster = Math.PI * (0.33 ** 2 + 0.2 ** 2) + 0.45,
        tuer = 0.74 * Math.min(1.72, o.h - 0.16),
        dach = (o.w * o.d) / Math.cos(((o.neig || 38) * Math.PI) / 180);
      return fertig(
        T,
        {
          V: o.w * o.d * (o.h + o.w * 0.2),
          grund: o.w * o.d,
          n: 1.5,
          teile: [
            teil('wand', 'Wände', 2 * (o.w + o.d) * o.h + giebel - fenster - tuer, U(RSI + 0.038 / HOLZ + LUFT + RSE)),
            teil('glas', 'Fenster', fenster, 5.2),
            teil('tuer', 'Tür', tuer, 3.2),
            teil('dach', 'Dach', dach, 2.4),
            teil('boden', 'Boden', o.w * o.d, U(UNTEN + 0.032 / HOLZ + RSE)),
          ],
          glas: fenster * 0.75,
        },
        o,
        {
          sommer: 'Ein Ofen gehört nicht hinein: Der Weg hinaus führt über einen Steg, und ringsum ist Laub.',
          hilft: [
            {
              text: 'Mit Schlafsack und Wärmflasche schläft man hier von April bis Oktober',
              S: null,
            },
          ],
          annahme: ['Bretter außen und innen, dazwischen Luft', 'Luftwechsel 1,5 je Stunde'],
        }
      );
    },
    // ---- barrel sauna: nothing but 42 mm of larch ----
    'fass-sauna'(T, o) {
      const R = o.w / 2,
        Ri = R - 0.042,
        rf = Math.min(0.27, R * 0.25),
        stirn = 2 * Math.PI * Ri * Ri - Math.PI * rf * rf - 0.64 * 1.6,
        V = Math.PI * Ri * Ri * o.d;
      return fertig(
        T,
        {
          V,
          grund: 2 * Ri * 0.8 * o.d,
          n: 2,
          teile: [
            teil('wand', 'Fass', 2 * Math.PI * R * o.d, U(RSI + 0.042 / HOLZ + RSE)),
            teil('stirn', 'Vorn und hinten', stirn, U(RSI + 0.044 / HOLZ + RSE)),
            teil('glas', 'Glastür und Fenster', 0.64 * 1.6 + Math.PI * rf * rf, 5),
          ],
          glas: 0,
        },
        o,
        {
          kabine: true,
          haut: 9400,
          ofen: eing(o) ? ofen('Saunaofen', 10, 80, { eta: 0.65, sauna: true }) : null,
          annahme: ['42 mm Lärche, keine Dämmung', 'Luftwechsel 2 je Stunde'],
        }
      );
    },
  };
  // somebody's new house: its box, boards on a frame
  function kiste(T, o) {
    const A = 2 * (o.w + o.d) * o.h,
      f = o.fenster === 'keine' ? 0 : A * 0.08;
    return fertig(
      T,
      {
        V: o.w * o.d * o.h * 1.1,
        grund: o.w * o.d,
        n: 1.2,
        teile: [
          teil('wand', 'Wände', A - f - 1.6, 2.4),
          teil('glas', 'Fenster', f, 3),
          teil('tuer', 'Tür', 1.6, 3),
          teil('dach', 'Dach', o.w * o.d * 1.1, 2.4),
          teil('boden', 'Boden', o.w * o.d, 1.9, 0.8),
        ],
        glas: f * 0.75,
      },
      o,
      { annahme: ['Nur nach dem Umriss geschätzt'] }
    );
  }
  const von = (T, o) => (!T || !o ? null : (ARTEN[T.id] || kiste)(T, o));

  // ---------------- heights over the ground (gbau/gb_haus_*.js) ----------------
  const STUFE = { niedrig: 1.6, mittel: 2.2, hoch: 2.8 };
  const MASS = {
    schaeferwagen: o => {
      const st = 0.15 * o.w + 0.09,
        t = 0.822 + o.h;
      return { zb: 0.822, traufe: t + 0.11, first: t + st + 0.115, halb: o.w / 2, form: 'bogen' };
    },
    jurte: o => {
      const rK = klemm(o.w * 0.125, 0.5, 0.8),
        t = 0.34 + o.h;
      return {
        zb: 0.34,
        traufe: t,
        first: t + (o.w / 2 - 0.055 - rK) * tan(o.neig || 30) + 0.35,
        halb: o.w / 2,
        form: 'rund',
        weich: true,
      };
    },
    rundhaus: o => {
      const t = 0.3 + o.h + 0.35;
      return { zb: 0.3, traufe: t, first: t + (o.w / 2 - 0.5) * tan(o.neig || 22) + 0.45, halb: o.w / 2, form: 'rund' };
    },
    teehaus: o => ({
      zb: 0.5,
      traufe: 0.4 + o.h,
      first: 0.4 + o.h + (o.d / 2 + 1.05) * tan(32) + 0.1,
      halb: o.d / 2 + 1.05,
      form: 'dach',
      quer: true,
    }),
    baumhaus: o => {
      const zb = STUFE[o.stelz] || 2.2;
      return { zb, traufe: zb + o.h, first: zb + o.h + (o.w / 2) * tan(38) + 0.2, halb: o.w / 2, form: 'dach' };
    },
    'fass-sauna': o => ({ zb: 0.422, traufe: 0.17 + o.w / 2, first: 0.2 + o.w, halb: o.w / 2, form: 'bogen' }),
  };
  const mass = (T, o) =>
    (MASS[T.id] || (q => ({ zb: 0.25, traufe: 0.4 + q.h, first: 0.6 + q.h + q.w * 0.3, halb: q.w / 2, form: 'dach' })))(
      o
    );
  return { von, mass, KENNT: Object.keys(ARTEN) };
})();
