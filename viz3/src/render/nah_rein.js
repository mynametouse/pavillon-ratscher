// ===================== natur-nah 3: when is there dew, when do drops hang, when does a snail's trail shine – pure (NAHREIN) =====================
// Dew comes down in clear, still nights of the warm half of the year: the lawn and the webs cool under the open sky. It lies thickest at sunrise and
// is gone by about nine o'clock (in June a little earlier, in October later). Cloud keeps the night warm, wind dries: less or none. After a shower
// drops hang on everything for an hour or two (the weather module's own wetness). A snail's trail shines in the morning and dries to a dull line.
export const NAHREIN = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    st = (a, b, x) => {
      const t = clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
  // how much the nights of a month bring (January … December): frost instead of dew in winter
  const MONAT = [0, 0, 0.15, 0.55, 0.9, 1, 1, 1, 1, 0.9, 0.35, 0],
    // when it is gone (o'clock, summer time from April to October)
    WEG = [10, 10, 10, 9.6, 9.2, 9, 9, 9.2, 9.6, 10.2, 10, 10];
  // h: o'clock (0 … 24), monat 0 … 11, decke: cloud 0 … 1, wind m/s, regen mm/h, nass: 0 … 1 the wetness of the ground after rain
  function wetter({ h, monat = 5, decke = 0, wind = 0, regen = 0, nass = 0 }) {
    const w = WEG[monat],
      // from midnight on it settles, thickest from four to seven, then the sun takes it
      zeit = h < 12 ? st(-1, 4, h) * (1 - st(w - 2, w, h)) : 0.25 * st(21.5, 24, h),
      klar = 1 - 0.85 * st(0.45, 0.95, decke),
      still = 1 - 0.9 * st(2.5, 6, wind),
      tau = regen > 0.05 ? 0 : MONAT[monat] * zeit * klar * still,
      tropfen = clamp(Math.max(nass, regen > 0.05 ? 1 : 0), 0, 1);
    return {
      tau: clamp(tau, 0, 1),
      nass: tropfen,
      morgen:
        monat >= 3 && monat <= 9
          ? clamp((h < 12 ? 1 - st(9.5, 11.5, h) : st(21, 23, h)) * (0.55 + 0.45 * Math.max(nass, tau)), 0, 1)
          : 0,
    };
  }
  return { wetter, MONAT, WEG };
})();
