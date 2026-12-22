// ===================== natur versorgung: the weather a supply has to live with (VSWETTER, pure, imports nothing) =====================
// Twelve months in typical days at the garden (50.499° N, 10.769° E, 375 m), hour by hour. The monthly values are read from the German weather
// service's grids at the garden's own square kilometre – no guess:
//   DWD Climate Data Center, grids_germany/multi_annual, means 1991–2020 (https://opendata.dwd.de/climate_environment/CDC/grids_germany/multi_annual/,
//   read 23.12.2026, licence CC BY 4.0): radiation_global (kWh/m²), sunshine_duration (h), air_temp_min / air_temp_max (°C), precipitation (mm),
//   frost_days (98 a year), ice_days (25); wind_parameters/resol_200x200 (1981–2000): 2.9 m/s at 10 m over open ground.
// What is derived: a month is a mixture of sunny, mixed and dark days whose shares give exactly the month's radiation and, as near as they can, its
// hours of sunshine. The sun's height comes from the date, the light of a slanted surface from beam, sky and ground (diffuse share after Erbs 1982).
// Assumptions (marked in the tool as „Annahme“): how much warmer a sunny summer day is, that most rain falls on dark days, that the
// wind in the hedged valley reaches three quarters of the open ground's.
//   VSWETTER.M[m]                    the month's values (m 0 … 11)
//   VSWETTER.tage(m)                 { sonne, misch, trueb } shares of the days, sum 1
//   VSWETTER.folge(m)                30 days in runs as they come: ['trueb', 'trueb', 'misch' …] – a battery has to last through a run
//   VSWETTER.stunde(m, art, h)       { m, art, h, G (W/m² level), Gb, Gd, el, az (sun, degrees, true north), T (°C), wind (m/s), regen (mm/h) } – h 0 … 23, solar time
//   VSWETTER.flaeche(W, neig, az, o) W/m² on a surface tilted by neig°, facing az° (true compass)     o: { horizont: degrees, schatten: 0 … 1 of the beam lost }
//   VSWETTER.ertrag(neig, az, o)     { monat: [kWh a year's month per kWp], jahr }     o as above, pr: performance ratio (0.82)
export const VSWETTER = (() => {
  const BR = 50.4991,
    R = Math.PI / 180,
    { sin, cos, tan, acos, asin, atan2, PI, max, min } = Math;
  const NAME = [
      'Januar',
      'Februar',
      'März',
      'April',
      'Mai',
      'Juni',
      'Juli',
      'August',
      'September',
      'Oktober',
      'November',
      'Dezember',
    ],
    KURZ = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
    TAGE = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
    MITTE = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344]; // day of the year whose sun stands for the month (Klein 1977)
  const G = [22.4, 40.0, 77.2, 121.1, 151.0, 160.7, 161.1, 138.1, 92.5, 52.6, 22.7, 16.2],
    S = [42, 68, 115, 174, 199, 203, 213, 204, 146, 95, 42, 32],
    TN = [-3.0, -2.8, -0.1, 3.1, 7.0, 10.4, 12.4, 12.1, 8.4, 4.8, 1.3, -1.6],
    TX = [2.2, 3.7, 8.3, 14.0, 18.2, 21.5, 23.5, 23.4, 18.4, 12.6, 6.6, 3.0],
    N = [75, 56, 55, 41, 66, 69, 85, 66, 63, 62, 66, 84],
    // the year's 2.9 m/s at 10 m over the months (winter windier than summer: assumption after the usual inland course) × 0.75 in the valley
    WIND = [1.18, 1.14, 1.12, 1.02, 0.94, 0.88, 0.86, 0.84, 0.9, 0.98, 1.04, 1.12].map(f => f * 2.9 * 0.75);
  const ARTEN = ['sonne', 'misch', 'trueb'],
    ARTNAME = { sonne: 'sonniger Tag', misch: 'gemischter Tag', trueb: 'trüber Tag' },
    // the share of the light above the air that arrives (kt), the share of the day's length the sun is out
    KT = { sonne: 0.66, misch: 0.42, trueb: 0.16 },
    SA = { sonne: 0.85, misch: 0.42, trueb: 0.02 };
  const M = NAME.map((name, m) => {
    const n = MITTE[m],
      dek = 23.45 * sin(((2 * PI) / 365) * (284 + n)),
      ws = acos(max(-1, min(1, -tan(BR * R) * tan(dek * R)))),
      H0 =
        ((24 * 1.367) / PI) *
        (1 + 0.033 * cos((2 * PI * n) / 365)) *
        (cos(BR * R) * cos(dek * R) * sin(ws) + ws * sin(BR * R) * sin(dek * R)); // kWh/m² a day above the air
    return {
      name,
      kurz: KURZ[m],
      tage: TAGE[m],
      G: G[m],
      sonne: S[m],
      Tmin: TN[m],
      Tmax: TX[m],
      T: (TN[m] + TX[m]) / 2,
      regen: N[m],
      wind: WIND[m],
      dek,
      H0,
      hell: (ws * 24) / PI,
      frost: TN[m] < 0.5,
    };
  });
  // the shares of the three kinds of days, and the factor that makes the month's radiation exact
  const MIX = M.map(e => {
    const kt = e.G / e.tage / e.H0,
      sa = e.sonne / e.tage / e.hell;
    let best = null;
    for (let a = 0; a <= 100; a++)
      for (let c = 0; a + c <= 100; c++) {
        const s = a / 100,
          t = c / 100,
          u = 1 - s - t,
          ek = s * KT.sonne + u * KT.misch + t * KT.trueb - kt,
          es = s * SA.sonne + u * SA.misch + t * SA.trueb - sa,
          f = ek * ek * 6 + es * es + 0.12 * (u - 0.35) ** 2; // (real months are more sunny and dark days than average ones)
        if (!best || f < best.f) best = { f, sonne: s, misch: u, trueb: t };
      }
    const roh = best.sonne * KT.sonne + best.misch * KT.misch + best.trueb * KT.trueb;
    return { sonne: best.sonne, misch: best.misch, trueb: best.trueb, f: kt / roh };
  });
  const tage = m => ({ sonne: MIX[m].sonne, misch: MIX[m].misch, trueb: MIX[m].trueb });
  // 30 days in runs: the dark ones come in spells (in winter a week and more), sunny ones in between
  const FOLGE = [];
  function folge(m) {
    if (FOLGE[m]) return FOLGE[m];
    const n = { sonne: Math.round(MIX[m].sonne * 30), trueb: Math.round(MIX[m].trueb * 30) };
    n.misch = 30 - n.sonne - n.trueb;
    const lauf = Math.max(2, Math.round(n.trueb / 2)), // the longest spell: half of the month's dark days
      L = [];
    const nimm = (a, k) => {
      for (; k > 0 && n[a] > 0; k--, n[a]--) L.push(a);
    };
    while (n.sonne + n.misch + n.trueb > 0) {
      nimm('trueb', L.length ? Math.ceil(lauf / 2) : lauf);
      nimm('misch', 2);
      nimm('sonne', 2);
      if (!n.trueb && !n.misch) nimm('sonne', 30);
      if (!n.trueb && !n.sonne) nimm('misch', 30);
    }
    return (FOLGE[m] = L);
  }
  // the sun of the month's middle day at a solar hour: height and direction (true north 0, east 90)
  function sonne(m, h) {
    const d = M[m].dek * R,
      w = (h - 12) * 15 * R,
      b = BR * R,
      el = asin(sin(b) * sin(d) + cos(b) * cos(d) * cos(w));
    return { el: el / R, az: (((atan2(sin(w), cos(w) * sin(b) - tan(d) * cos(b)) / R + 180) % 360) + 360) % 360 };
  }
  // light over the day: the share of the day's sum that falls into the hour from h to h + 1 (Collares-Pereira and Rabl 1979)
  function anteil(m, h) {
    const d = M[m].dek * R,
      ws = acos(max(-1, min(1, -tan(BR * R) * tan(d)))),
      w = (h + 0.5 - 12) * 15 * R;
    if (Math.abs(w) >= ws) return 0;
    const a = 0.409 + 0.5016 * sin(ws - PI / 3),
      b = 0.6609 - 0.4767 * sin(ws - PI / 3);
    return max(0, ((PI / 24) * (a + b * cos(w)) * (cos(w) - cos(ws))) / (sin(ws) - ws * cos(ws)));
  }
  const ANT = M.map((e, m) => {
    const L = Array.from({ length: 24 }, (_, h) => anteil(m, h)),
      s = L.reduce((a, b) => a + b, 0);
    return L.map(v => v / s);
  });
  // how much warmer or colder a kind of day is than the month's mean – the month's mean stays
  const TAB = M.map((e, m) => {
    const wi = 0.5 + 0.5 * cos((2 * PI * (m - 0.3)) / 12), // 1 in deep winter, 0 in high summer
      roh = { sonne: 3.5 - 6 * wi, misch: 0.3, trueb: -2.5 + 3.5 * wi },
      q = MIX[m],
      mi = q.sonne * roh.sonne + q.misch * roh.misch + q.trueb * roh.trueb;
    return { sonne: roh.sonne - mi, misch: roh.misch - mi, trueb: roh.trueb - mi };
  });
  const AMP = { sonne: 1.45, misch: 1, trueb: 0.5 },
    REGEN = { sonne: 0, misch: 0.25, trueb: 0.75 },
    WI = { sonne: 0.8, misch: 1, trueb: 1.12 };
  const STD = new Map();
  function stunde(m, art, h) {
    h = ((Math.floor(h) % 24) + 24) % 24;
    const key = m * 100 + h + (art === 'sonne' ? 0 : art === 'misch' ? 2000 : 4000);
    let W = STD.get(key);
    if (W) return W;
    const e = M[m],
      q = MIX[m],
      kt = KT[art] * q.f,
      tag = kt * e.H0, // kWh/m²
      Gh = tag * ANT[m][h] * 1000,
      s = sonne(m, h + 0.5);
    // diffuse share of a day's light (Erbs, Klein and Duffie 1982, hourly form with the day's kt)
    const fd =
      kt <= 0.22
        ? 1 - 0.09 * kt
        : kt <= 0.8
          ? 0.9511 - 0.1604 * kt + 4.388 * kt ** 2 - 16.638 * kt ** 3 + 12.336 * kt ** 4
          : 0.165;
    const Gd = Gh * fd,
      hub = ((e.Tmax - e.Tmin) / 2) * AMP[art],
      reg = q.misch * REGEN.misch + q.trueb * REGEN.trueb || 1;
    W = {
      m,
      art,
      h,
      G: Gh,
      Gd,
      Gb: Gh - Gd,
      el: s.el,
      az: s.az,
      T: e.T + TAB[m][art] - hub * cos(((h - 3.5) / 24) * 2 * PI), // coldest before sunrise, warmest at half past three
      wind: e.wind * WI[art] * (1 + 0.25 * cos(((h - 14) / 24) * 2 * PI)),
      regen: (e.regen / e.tage) * (REGEN[art] / reg) * (1 / 24),
    };
    STD.set(key, W);
    return W;
  }
  // light on a surface: beam by its angle, the sky evenly, a fifth from the ground
  function flaeche(W, neig, az, o = {}) {
    if (W.G <= 0) return 0;
    const n = neig * R,
      z = (90 - W.el) * R,
      hor = o.horizont ?? 3, // the hills round the village (as gplan/gplan_sun.js)
      c = cos(z) * cos(n) + sin(z) * sin(n) * cos((W.az - az) * R),
      rb = W.el > hor ? min(6, max(0, c) / max(0.05, cos(z))) : 0;
    return (
      W.Gb * rb * (1 - (o.schatten || 0)) + W.Gd * ((1 + cos(n)) / 2) * (o.himmel ?? 1) + W.G * 0.2 * ((1 - cos(n)) / 2)
    );
  }
  function ertrag(neig, az, o = {}) {
    const pr = o.pr ?? 0.82,
      monat = M.map((e, m) => {
        let s = 0;
        for (const a of ARTEN) {
          let d = 0;
          for (let h = 0; h < 24; h++) d += flaeche(stunde(m, a, h), neig, az, o);
          s += (d / 1000) * MIX[m][a];
        }
        return s * e.tage * pr;
      });
    return { monat, jahr: monat.reduce((a, b) => a + b, 0) };
  }
  return {
    M,
    NAME,
    KURZ,
    ARTEN,
    ARTNAME,
    BREITE: BR,
    FROSTTAGE: 98,
    EISTAGE: 25,
    KAELTE: -15, // a hard night, for the module's voltage and the stove's size (assumption after the region's usual design temperature)
    tage,
    folge,
    sonne,
    stunde,
    flaeche,
    ertrag,
    QUELLE: 'Deutscher Wetterdienst, Rasterdaten 1991–2020 am Garten',
    URL: 'https://opendata.dwd.de/climate_environment/CDC/grids_germany/multi_annual/',
  };
})();
if (typeof window !== 'undefined') window.VSWETTER = VSWETTER;
