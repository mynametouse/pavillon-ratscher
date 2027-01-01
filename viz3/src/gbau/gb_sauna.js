// ===================== a sauna that runs on current (GBSAUNA, pure; planer, F17 package 5) =====================
// A sauna comes with its wood stove (gbau/gb_bau.js). Most garden saunas here are heated by current, though, and a wood stove keeps five metres from every
// building: on a small plot the electric one is often the only one that fits. Chosen in the catalogue (o.ofen: 'holz' | 'strom'); what has no choice burns wood.
//   ist(o)           it runs on current
//   kw(o)            how strong, in the sizes one can buy: small rooms a kilowatt for each cubic metre (BAUR, toom, EnBW), from 9 m³ what the makers' data
//                    sheets say (EOS Euromax and Saunadome; all read 1.1.2027)
//   bau(K, o, B, q)  the heater where the wood stove would stand, its control outside beside the door → its power
//   preis(bez)       what a row of its list costs, or 0 (sets of heater, stones and control: 670 to 1,350 € for 9 to 11 kW, toom, 1.1.2027; above 9 kW the
//                    control needs a switching unit beside it, EOS)
// Imports nothing (the catalogue, the list and the steps ask it).
export const GBSAUNA = (() => {
  const { max, min } = Math,
    T = 0.09, // its walls (gbau/gb_bau.js)
    ist = o => !!o && o.innen === 'sauna' && o.ofen === 'strom',
    STAERKE = [[3, 3], [4.5, 4.5], [6, 6], [7.5, 7.5], [14, 9], [18, 12], [25, 15], [30, 18], [1e9, 24]], // prettier-ignore
    kw = o => {
      const m3 = (o.w - 2 * T) * (o.d - 2 * T) * o.h;
      return STAERKE.find(([bis]) => m3 <= bis)[1];
    };
  // q: { hw, hd: the room's half sizes, zf: its floor, sx, sy: the middle of the heater, sd: on which side of the room }
  function bau(K, o, B, { hw, hd, zf, sx, sy, sd }) {
    const P = kw(o),
      glatt = { cast: false };
    // (the water of the Aufguss drips there, not on the boards)
    K.teil('Ofenplatte');
    K.box('platte', max(-hw, sx - 0.36), min(hw, sx + 0.36), sy - 0.4, hd - 0.012, zf, zf + 0.03, 'x', glatt);
    // a dark body on four feet, steel slats round it, the warm air rises between them
    K.teil('Ofen');
    for (const x of [-0.15, 0.15])
      for (const y of [-0.15, 0.15])
        K.box('ofen', sx + x - 0.02, sx + x + 0.02, sy + y - 0.02, sy + y + 0.02, zf + 0.03, zf + 0.12, 'z', glatt);
    K.box('vs_dunkel', sx - 0.185, sx + 0.185, sy - 0.185, sy + 0.185, zf + 0.12, zf + 0.74, 'z');
    for (let i = 0; i < 9; i++) {
      const u = -0.188 + i * 0.047;
      K.box('stahl', sx + u - 0.016, sx + u + 0.016, sy - 0.2, sy - 0.185, zf + 0.14, zf + 0.72, 'z', glatt);
      for (const s of [-1, 1]) {
        const a = sx + s * 0.185,
          b = sx + s * 0.2;
        K.box('stahl', min(a, b), max(a, b), sy + u - 0.016, sy + u + 0.016, zf + 0.14, zf + 0.72, 'z', glatt);
      }
    }
    K.box('ofen', sx - 0.215, sx + 0.215, sy - 0.215, sy + 0.215, zf + 0.72, zf + 0.78, 'z', glatt);
    // the stones, heaped over its rods
    K.teil('Ofenstein');
    for (let i = 0; i < 26; i++) {
      const a = i * 2.399,
        r = i < 9 ? 0.03 + i * 0.008 : 0.11 + ((i * 7) % 5) * 0.012;
      K.ball(
        'ofenstein',
        [sx + Math.cos(a) * r, sy + Math.sin(a) * r, zf + (i < 9 ? 0.86 : 0.8) + ((i * 13) % 5) * 0.008],
        0.045 + ((i * 7) % 4) * 0.007,
        0.8
      );
    }
    K.col(sx - 0.26, sx + 0.26, sy - 0.3, sy + 0.3, zf, zf + 0.85);
    // switches have no place in the heat: the control hangs outside beside the door, on the heater's side, its cable comes up from the ground
    const x = sd > 0 ? B.door.a1 + 0.21 : B.door.a0 - 0.21,
      y = o.d / 2;
    K.teil('Saunasteuerung');
    K.box('vs_dunkel', x - 0.11, x + 0.11, y, y + 0.07, zf + 1.24, zf + 1.5, 'x', glatt);
    K.box('vs_anzeige', x - 0.06, x + 0.06, y + 0.07, y + 0.074, zf + 1.38, zf + 1.45, 'x', glatt);
    K.pipe('vs_grau', 'z', [x + 0.05 * sd, y + 0.018, zf + 0.64], 1.2, 0.012, glatt);
    const de = v => String(v).replace('.', ',');
    K.fl('Sauna', `Elektro-Saunaofen mit Steuergerät und Steinen (${de(P)} kW)`, 1, 'Stück');
    K.fl('Sauna', 'Kabel und Anschluss durch die Elektrofachkraft (geschätzt)', 1, 'Satz');
    return P;
  }
  const preis = bez => {
    const m = /^Elektro-Saunaofen .*\(([\d,]+) kW\)/.exec(bez);
    if (m) {
      const P = parseFloat(m[1].replace(',', '.'));
      return 500 + 50 * P + (P > 9 ? 200 : 0);
    }
    return bez.startsWith('Kabel und Anschluss') ? 600 : 0;
  };
  return { ist, kw, bau, preis };
})();
