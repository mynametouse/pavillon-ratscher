// ===================== natur-stimmung: what mood a moment of the garden has – pure, imports nothing (STIMREIN) =====================
// From the sun's height, whether it climbs or sinks, the weather and the season: how warm the light, how blue the shade, how thick the
// ground mist, how much dew. render/stimmung.js puts it into the picture. All numbers 0–1 unless said otherwise.
//   lage({ el, steigt, cover, rain, snow, wind (m/s), temp (°C or null), nass, schnee, monat (1–12) })
// And the seven moods of the planner's chooser (gg/gg_stimmung.js): MOODS, uhrzeit(mood, sunrise, sunset).
export const STIMREIN = (() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
    sst = (a, b, x) => {
      const t = clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    },
    mix = (a, b, t) => a + (b - a) * t,
    mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  // how readily mist forms over brook and meadow in each month: long clear nights over warm ground in late summer and autumn most
  const NEBEL = [0.45, 0.4, 0.45, 0.55, 0.65, 0.7, 0.75, 0.9, 1, 1, 0.8, 0.5];
  function lage(q) {
    const el = q.el,
      c = clamp(q.cover || 0, 0, 1),
      still = 1 - sst(2.2, 5, q.wind || 0),
      trocken = 1 - sst(0.02, 0.3, (q.rain || 0) + (q.snow || 0)),
      klar = 1 - sst(0.35, 0.8, c),
      warm = q.temp == null ? 1 : sst(-1, 3, q.temp),
      offen = 1 - 0.85 * sst(0.55, 0.95, c),
      schnee = clamp(q.schnee || 0, 0, 1);
    // the sun low over the hills (gone when it has set, gone when it stands high), full day, the blue hour, night
    const tief = sst(-1.5, 2.5, el) * sst(26, 7, el) * offen,
      tag = sst(18, 38, el),
      blau = sst(-9, -4.5, el) * sst(1.5, -2, el),
      nacht = sst(-5, -11, el);
    const m = NEBEL[((((q.monat || 6) - 1) % 12) + 12) % 12];
    // ground mist: after a clear still night, thickest round sunrise, burnt off by the time the sun stands ~16° high; a breath of it
    // in the evening when the meadow cools; after rain a thin steam over warm ground
    const frueh = q.steigt ? sst(-9, -2, el) * sst(17, 7, el) : 0.22 * sst(4, -3, el) * sst(-14, -8, el),
      nass = clamp(q.nass || 0, 0, 1) * (1 - schnee),
      dampf = 0.05 * nass * sst(4, 20, el) * (1 - 0.6 * c),
      nebel = clamp(
        frueh * m * still * klar * trocken * (1 - 0.6 * schnee) + dampf * trocken * still * (1 - schnee),
        0,
        1
      );
    // dew: from late evening on, gone by about nine in June (sun ~34°)
    const tau =
      (q.steigt ? sst(36, 27, el) : sst(-3, -8, el)) *
      still *
      klar *
      trocken *
      warm *
      (1 - schnee) *
      (1 - sst(0.5, 1, q.nass || 0));
    // haze over the valley (exponential density per metre): it turns woods and hills into planes one behind the other
    const dunst0 =
        (0.00009 + 0.00022 * tief + 0.00012 * (q.steigt ? sst(30, 10, el) : 0)) * (1 - nacht) * (1 - 0.35 * schnee) +
        0.00004 * nacht,
      // just after rain the air is washed clean and the sun comes strong: everything crisp and full of colour
      frisch = nass * trocken * offen * (1 - nacht),
      // on snow the low sun stays nearly white (its shade is blue enough)
      gelb = tief * (1 - 0.55 * schnee),
      dunst = dunst0 * (1 - 0.5 * frisch);
    // the light: the sun's colour is multiplied, the shade gets the sky's blue
    const sonne = mix3([1, 1, 1], [1.12, 0.84, 0.56], gelb),
      sonneK = 1 + 0.55 * tief * sst(9, 2, el) + 0.12 * tag + 0.25 * frisch,
      himmelK = 1 - 0.2 * tief - 0.06 * tag * offen;
    // the finish of the picture: shade and light tinted apart, a little more colour, softer corners; the night blue instead of brown
    let schatten = mix3([1, 1, 1], [0.93, 0.97, 1.1], tief),
      licht = mix3([1, 1, 1], [1.07, 1.005, 0.9], gelb);
    licht = mix3(licht, [1.03, 1.015, 0.975], tag * offen);
    schatten = mix3(schatten, [0.8, 0.97, 1.2], blau);
    schatten = mix3(schatten, [0.8, 0.97, 1.24], nacht);
    licht = mix3(licht, [0.98, 1.0, 1.04], blau);
    const satt =
        1 + 0.13 * tief + 0.1 * tag * offen + 0.05 * blau - 0.22 * nacht - 0.04 * sst(0.7, 1, c) + 0.1 * frisch,
      kontrast = 1 + 0.05 * tief + 0.07 * tag * offen + 0.05 * sst(0.7, 1, c) * (1 - nacht) + 0.06 * frisch,
      heller = 1 + 0.03 * tag + 0.15 * tief + 0.12 * nacht - 0.16 * blau + 0.06 * frisch;
    // the sky: tint at the horizon towards the sun, away from it, at the zenith; how much
    const abends = clamp(blau + nacht, 0, 1),
      hH = mix3(mix3([1.02, 1.01, 0.98], [1.3, 0.86, 0.55], tief), [1.34, 0.92, 0.66], blau),
      hG = mix3(mix3([1, 1, 1], [1.06, 0.9, 0.95], tief), [0.54, 0.82, 1.14], blau),
      hZ = mix3(mix3([0.78, 0.89, 1.06], [0.74, 0.85, 1.05], tief), [0.4, 0.74, 1.26], abends),
      himmel = clamp(Math.max(tief, 0.85 * tag * offen, 0.95 * abends), 0, 1);
    return {
      tief,
      tag,
      frisch,
      blau,
      nacht,
      nebel,
      tau,
      dunst,
      sonne,
      sonneK,
      himmelK,
      schatten,
      licht,
      satt,
      kontrast,
      heller,
      hH,
      hG,
      hZ,
      himmel,
    };
  }
  // ---- the moods: date, hour (fixed or from sunrise/sunset, in hours), weather (a preset of wetter/wx_data.js), lamps ----
  const MOODS = {
    nebel: {
      name: 'Morgennebel',
      tipp: 'Ein klarer Septembermorgen, kurz nach Sonnenaufgang',
      m: 9,
      d: 12,
      auf: 0.75,
      w: 'still',
    },
    mittag: { name: 'Sommermittag', tipp: '21. Juni, 13 Uhr, ein paar Wolken', m: 6, d: 21, h: 13, w: 'sonnig' },
    regen: {
      name: 'Nach dem Regen',
      tipp: 'Juni, der Schauer zieht ab, alles tropft und glänzt',
      m: 6,
      d: 21,
      h: 19.4,
      w: 'nachregen',
    },
    abend: {
      name: 'Abendlicht',
      tipp: 'Eine gute Stunde vor Sonnenuntergang im Juli',
      m: 7,
      d: 15,
      unter: -1.1,
      w: 'still',
    },
    lampen: {
      name: 'Lampenabend',
      tipp: 'Nach Sonnenuntergang im August: Lampen, Fenster, Glut',
      m: 8,
      d: 20,
      unter: 0.95,
      w: 'still',
      lampen: true,
    },
    herbst: { name: 'Herbst', tipp: '18. Oktober, tiefe Nachmittagssonne', m: 10, d: 18, unter: -1.6, w: 'herbst' },
    schnee: { name: 'Schnee', tipp: 'Januar, frisch verschneit, klare Luft', m: 1, d: 15, h: 11.5, w: 'verschneit' },
  };
  // hour of the day for a mood (rise, set: hours, or null in a place without them)
  function uhrzeit(k, rise, set) {
    const M = MOODS[k];
    if (!M) return null;
    if (M.h != null) return M.h;
    if (M.auf != null) return (rise == null ? 6 : rise) + M.auf;
    return (set == null ? 20 : set) + M.unter;
  }
  return { lage, MOODS, uhrzeit, sst, mix, NEBEL };
})();
