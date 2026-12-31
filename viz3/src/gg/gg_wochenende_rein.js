// ===================== v25-praxis: „Dieses Wochenende“ – what two days and so many hands get done, worked out (GGWOREIN, pure) =====================
// Falko, 23.12.2026: „… wirklich das gesamte Potenzial … auch an Dinge, an die ich noch nicht gedacht habe“. He is in the garden at weekends, without power and without
// a shop round the corner: what is not in the car on Friday is missing on Saturday. The planner knows the steps of a building (gbau/gb_werk.js), how long a crew takes
// (gb_trupp.js), what it needs (gb_heft.js) – this module lays them into two real days: with the light there is, the weather as forecast, no saw on a Sunday, concrete and
// paint only when it is warm enough, the waiting in between, something under the roof when it rains.
//   GGWOREIN.wochenenden('2026-12-23', 4)   the next weekends, longer where a holiday of Thuringia joins them: [{ id, tage: [TAG], name, text, einkauf }]
//     TAG { n (days since 1970), iso, y, m, d, w (0 Sunday), name, kurz, feiertag, ruhe, licht: { auf, unter } }
//   GGWOREIN.wetter(hours, TAG)             of WXDATA's hours (Map unix hour → record): { vm, nm, nacht, tmin, tmax } | null    GGWOREIN.ueblich(TAG)  the same from the climate
//   GGWOREIN.hindert(N, TAG, h)             why a step cannot be done now ('' it can)          GGWOREIN.braucht(W, s) → N what a step asks for
//   GGWOREIN.plane({ vor: [{ W, ab, name }], n, tempo, werkzeug, tage: [TAG + wetter], garten }) → { n, tage: [{ tag, von, bis, frei, zeilen }], gruende, stunden,
//     vor: [{ W, name, nrn (steps touched), ab, bis (index of the next step), rest (minutes left of it), geschafft, fertig, weiter, wann }] }
//     vor[0] is what one wants most; the others have their turn while it waits. zeilen: schritt · anders (blocked, what else) · warten (concrete, paint) · vor (sawn
//     ahead for the quiet Sunday) · ende (tidying up)
//   GGWOREIN.blatt({ we, H, n, tempo, werkzeug, eigen, kalender, heute, vor: [{ W, B, E, ab, name }] })   all of it for the window and the sheet of paper
//   GGWOREIN.kette({ vor, n, tempo, werkzeug, H }, weekends)   one weekend after the other, each begins where the last one ended      GGWOREIN.fertigAm(kette)   when it stands
//   GGWOREIN.text(D)   the same as plain text      GGWOREIN.helfer(D)   a short message to those who come along      GGWOREIN.zeileText(zeile, TAG)   one line of a day in words
//   GGWOREIN.garten(tage, { kalender })     what the garden asks for in these days, the urgent first      GGWOREIN.ohnePlan(typ, name, std, B)   steps for what has no work plan
//   GGWOREIN.jetzt(typ, month) → can one begin with it then      .amEnde(typ) → true: what is made last (a lawn, a meadow)
//   GGWOREIN.abNach(W, stunden)             the step to go on with after so many hours in the diary
// Every number is an estimate and is called so where it is shown.
import { GBTRUPP } from '../gbau/gb_trupp.js';
import { GBHEFT } from '../gbau/gb_heft.js';
import { GBKAUF } from '../gbau/gb_kauf.js';
import { VSWETTER } from '../vs/vs_wetter.js';
export const GGWOREIN = (() => {
  const TAG = 864e5,
    LAT = 50.47, // the garden, as the weather module has it (wetter/wx_data.js)
    LON = 10.78,
    { sin, cos, tan, acos, max, min, round, floor, PI } = Math;
  const WT = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
    WK = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
    MO = VSWETTER.NAME;
  const de = (v, n = 1) => String(round(v * 10 ** n) / 10 ** n).replace('.', ',');
  const uhr = h => {
    const m = round(h * 12) * 5;
    return `${floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  };
  const dauer = min_ => {
    if (min_ < 55) return `${max(5, round(min_ / 5) * 5)} Min.`;
    const h = round(min_ / 30) / 2;
    return `${de(h)} Std.`;
  };
  // ---------------------------------------------------------------- the calendar ----------------------------------------------------------------
  const zahl = s => round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / TAG);
  function ostern(y) {
    const a = y % 19,
      b = floor(y / 100),
      c = y % 100,
      d = floor(b / 4),
      e = b % 4,
      f = floor((b + 8) / 25),
      g = floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30,
      i = floor(c / 4),
      k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7,
      m = floor((a + 11 * h + 22 * l) / 451),
      q = h + l - 7 * m + 114;
    return round(Date.UTC(y, floor(q / 31) - 1, (q % 31) + 1) / TAG);
  }
  // the holidays of Thuringia (ThürFtG § 2; World Children's Day since 2019)
  const FEST = {
    '1-1': 'Neujahr',
    '5-1': 'Tag der Arbeit',
    '9-20': 'Weltkindertag',
    '10-3': 'Tag der Deutschen Einheit',
    '10-31': 'Reformationstag',
    '12-25': '1. Weihnachtstag',
    '12-26': '2. Weihnachtstag',
  };
  function feiertag(n) {
    const t = new Date(n * TAG),
      y = t.getUTCFullYear(),
      f = FEST[`${t.getUTCMonth() + 1}-${t.getUTCDate()}`];
    if (f) return f;
    const o = ostern(y);
    return (
      {
        [-2]: 'Karfreitag',
        0: 'Ostersonntag',
        1: 'Ostermontag',
        39: 'Himmelfahrt',
        49: 'Pfingstsonntag',
        50: 'Pfingstmontag',
      }[n - o] || ''
    );
  }
  // summer time: from the last Sunday of March to the last Sunday of October
  function sommerzeit(n) {
    const y = new Date(n * TAG).getUTCFullYear(),
      letzter = m => {
        const e = round(Date.UTC(y, m, 0) / TAG); // the last day of month m
        return e - new Date(e * TAG).getUTCDay();
      };
    return n >= letzter(3) && n < letzter(10);
  }
  // sunrise and sunset by the clock on the wall, in hours (NOAA's short formula, good to a few minutes)
  function licht(n) {
    const t = new Date(n * TAG),
      tag = n - round(Date.UTC(t.getUTCFullYear(), 0, 1) / TAG),
      g = ((2 * PI) / 365) * (tag + 0.5),
      zg = 229.18 * (0.000075 + 0.001868 * cos(g) - 0.032077 * sin(g) - 0.014615 * cos(2 * g) - 0.040849 * sin(2 * g)),
      dk =
        0.006918 -
        0.399912 * cos(g) +
        0.070257 * sin(g) -
        0.006758 * cos(2 * g) +
        0.000907 * sin(2 * g) -
        0.002697 * cos(3 * g) +
        0.00148 * sin(3 * g),
      b = (LAT * PI) / 180,
      ha = (acos(max(-1, min(1, cos((90.833 * PI) / 180) / (cos(b) * cos(dk)) - tan(b) * tan(dk)))) * 180) / PI,
      z = sommerzeit(n) ? 2 : 1;
    return { auf: (720 - 4 * (LON + ha) - zg) / 60 + z, unter: (720 - 4 * (LON - ha) - zg) / 60 + z };
  }
  function tagVon(n) {
    const t = new Date(n * TAG),
      f = feiertag(n),
      w = t.getUTCDay();
    return {
      n,
      iso: t.toISOString().slice(0, 10),
      y: t.getUTCFullYear(),
      m: t.getUTCMonth() + 1,
      d: t.getUTCDate(),
      w,
      name: WT[w],
      kurz: WK[w],
      feiertag: f,
      ruhe: w === 0 || !!f, // no saw, no hammer
      licht: licht(n),
    };
  }
  // the last day on which the shops are open before a day, and till when
  function einkaufsTag(n) {
    let k = n - 1;
    while (new Date(k * TAG).getUTCDay() === 0 || feiertag(k)) k--;
    const t = tagVon(k),
      kurz = (t.m === 12 && (t.d === 24 || t.d === 31)) || false; // (Christmas Eve, New Year's Eve: till two)
    return { tag: t, kurz, text: `${t.name}, ${t.d}. ${MO[t.m - 1]}${kurz ? ', 14 Uhr' : ''}` };
  }
  // Saturday and Sunday from a day on; holidays that touch them make them longer. bis: the days up to this one (since 1970) are done with
  function wochenenden(heute, k = 4, bis = 0) {
    const n0 = zahl(heute),
      w0 = new Date(n0 * TAG).getUTCDay(),
      L = [];
    let sa = w0 === 0 ? n0 - 1 : n0 + 6 - w0;
    for (let i = 0; L.length < k; i++, sa += 7) {
      let T = [sa, sa + 1];
      while (T.length < 5 && feiertag(T[0] - 1)) T.unshift(T[0] - 1);
      while (T.length < 5 && feiertag(T[T.length - 1] + 1)) T.push(T[T.length - 1] + 1);
      T = T.filter(n => n > bis);
      if (!T.length) continue;
      const tage = T.map(tagVon),
        a = tage[0],
        b = tage[tage.length - 1],
        feste = [...new Set(tage.map(t => t.feiertag).filter(Boolean))],
        fest = feste.some(f => /Weihnacht/.test(f))
          ? 'Weihnachten'
          : feste.some(f => /Oster|Kar/.test(f))
            ? 'Ostern'
            : feste.some(f => /Pfingst/.test(f))
              ? 'Pfingsten'
              : feste[0] || '';
      L.push({
        id: a.iso,
        tage,
        name: i === 0 ? 'Dieses Wochenende' : i === 1 ? 'Nächstes Wochenende' : `Wochenende ab ${a.d}. ${MO[a.m - 1]}`,
        text:
          a === b
            ? `${a.name}, ${a.d}. ${MO[a.m - 1]}`
            : `${a.kurz} ${a.d}.${a.m !== b.m ? ' ' + MO[a.m - 1] : ''} bis ${b.kurz} ${b.d}. ${MO[b.m - 1]}`,
        fest,
        einkauf: einkaufsTag(a.n),
      });
    }
    return L;
  }
  // over the shopping list: till when the shops are open – on the Saturday itself they still are, on Sunday it is too late
  function kaufTitel(we, heute) {
    if (!heute || heute <= we.einkauf.tag.n) return `Einkaufen bis ${we.einkauf.text}`;
    const t = tagVon(heute);
    return t.ruhe ? 'Das braucht ihr, die Läden sind heute zu' : 'Heute noch einkaufen';
  }
  // ---------------------------------------------------------------- the weather ----------------------------------------------------------------
  // H: Map of unix hours → { T, P (mm in the hour before), SN (cm), G (gusts km/h), WC, H (%), C (%) } as wetter/wx_data.js reads them
  function wetter(H, t) {
    if (!H || !H.size) return null;
    const u0 = t.n * 24 - (sommerzeit(t.n) ? 2 : 1),
      teil = (a, b) => {
        const L = [];
        for (let h = a; h < b; h++) {
          const r = H.get(u0 + h),
            s = H.get(u0 + h + 1);
          if (r && Number.isFinite(r.T))
            L.push({ ...r, P: s && Number.isFinite(s.P) ? s.P : r.P, SN: s && Number.isFinite(s.SN) ? s.SN : r.SN });
        }
        if (L.length < (b - a) * 0.6) return null;
        const mit = k => L.map(r => r[k]).filter(Number.isFinite),
          mw = (k, v) => (mit(k).length ? mit(k).reduce((s, x) => s + x, 0) / mit(k).length : v),
          T = mit('T');
        return {
          T: mw('T', 8),
          tmin: min(...T),
          tmax: max(...T),
          regen: mit('P').reduce((s, x) => s + x, 0),
          schnee: mit('SN').reduce((s, x) => s + x, 0),
          boe: max(0, ...mit('G')),
          wolken: mw('C', 60),
          feucht: mw('H', 75),
          gewitter: mit('WC').some(c => c >= 95),
        };
      },
      vm = teil(8, 13),
      nm = teil(13, 18);
    if (!vm || !nm) return null;
    const na = teil(-5, 8),
      nb = teil(18, 32);
    return {
      vm,
      nm,
      nacht: na ? na.tmin : vm.tmin - 3, // the night before
      nacht2: nb ? nb.tmin : nm.tmin - 4, // the one after
      tmin: min(vm.tmin, nm.tmin),
      tmax: max(vm.tmax, nm.tmax),
      regen: vm.regen + nm.regen,
      boe: max(vm.boe, nm.boe),
    };
  }
  // no forecast (too far ahead, no net): what these weeks are like as a rule – dry, but as warm and as cold as it usually is
  function ueblich(t) {
    const e = VSWETTER.M[t.m - 1],
      mitte = t.d - 15,
      f = VSWETTER.M[(t.m - 1 + (mitte < 0 ? 11 : 1)) % 12],
      k = Math.abs(mitte) / 30,
      m = (a, b) => a + (b - a) * k,
      lo = m(e.Tmin, f.Tmin),
      hi = m(e.Tmax, f.Tmax),
      teil = T => ({
        T,
        tmin: T - 1,
        tmax: T + 1,
        regen: 0,
        schnee: 0,
        boe: 20,
        wolken: 60,
        feucht: 75,
        gewitter: false,
      }),
      truebe = VSWETTER.tage(t.m - 1).trueb;
    return {
      ueblich: true,
      vm: teil(lo + (hi - lo) * 0.6),
      nm: teil(lo + (hi - lo) * 0.92),
      nacht: lo,
      nacht2: lo,
      tmin: lo,
      tmax: hi,
      regen: 0,
      boe: 20,
      truebe,
    };
  }
  const nass = q => q.regen >= 0.4 || q.schnee >= 0.3;
  function wort(q) {
    if (q.gewitter) return 'Gewitter';
    if (q.schnee >= 0.3) return q.schnee >= 3 ? 'viel Schnee' : 'Schnee';
    if (q.regen >= 4) return 'Regen';
    if (q.regen >= 0.4) return 'Schauer';
    return q.wolken < 35 ? 'sonnig' : q.wolken < 75 ? 'wolkig' : 'bedeckt';
  }
  function wetterText(w) {
    if (!w) return '';
    const g = `${de(w.tmin, 0)} bis ${de(w.tmax, 0)} °C`.replace(/-/g, '−');
    if (w.ueblich) return `meist ${g}`;
    const a = wort(w.vm),
      b = wort(w.nm);
    return `${a === b ? a : `vormittags ${a}, nachmittags ${b}`}, ${g}${w.boe >= 45 ? `, Böen ${de(w.boe / 5, 0) * 5} km/h` : ''}`;
  }
  // ---------------------------------------------------------------- what a step asks for ----------------------------------------------------------------
  const BR = new WeakMap();
  function braucht(W, s) {
    let N = BR.get(s);
    if (N) return N;
    const q = GBTRUPP.schau(W, s),
      a = q.anteil,
      t = s.titel || '',
      ph = s.phase || '',
      mat = (s.material || []).join(' · '),
      wz = (s.werkzeug || []).join(' · '),
      dach =
        /(dach|schindel|vordeck|traufblech|deckung|rauspund|first\b)/i.test(t) && !/dachstuhl|keile unter/i.test(t);
    N = {
      beton:
        /beton (mischen|gießen|einfüllen)|fundamente? gießen|mauern\b|ein fundament, das/i.test(t) ||
        /\bZement|mörtel|\d m³ Beton\b/i.test(mat),
      farbe:
        /streich|ölen|lasier|leim|kleb/i.test(t) || /\bl Farbe|Kaltkleber|Leim|Holzöl|Hartwachsöl|Leinöl/i.test(mat),
      drinnen: /vorstreich|zuschneiden|sägen|sortier|liegend zusammenbauen|verleimen/i.test(t), // can be done under the roof of the workshop
      dach: dach || /^Dach(deckung|schalung)/i.test(ph),
      hoch: q.hoch > 2.1,
      boden:
        /graben|löcher|aushub|ausheb|abstech|einstampf|schotter|grube|mutterboden|roden|bohren und das rohr/i.test(t) ||
        (a.graben || 0) > 0.2,
      pflanzt: /pflanz|säen|saat\b/i.test(t),
      gemuese: /jungpflanzen|tomaten|zucchini/i.test(mat + ' ' + (s.was || '')) && /pflanz/i.test(t),
      laut:
        (a.saegen || 0) +
        0.8 * (a.haemmern || 0) +
        0.5 * (a.stampfen || 0) +
        (/trennschleif|rüttel|motorsäge|bohrhammer/i.test(wz) ? 0.5 : 0),
      saegen: a.saegen || 0,
    };
    BR.set(s, N);
    return N;
  }
  // why not now? One sentence, or '' when nothing speaks against it. t: the day with its weather, h: the hour
  function hindert(N, t, h) {
    const w = t.wetter,
      q = h < 13 ? w.vm : w.nm,
      winter = t.m <= 3 || t.m >= 11;
    if (q.gewitter) return 'Gewitter: niemand steht auf der Leiter oder unter Bäumen.';
    if (!N.drinnen && q.boe >= 65) return 'Sturm: draußen nichts Hohes und nichts Großes in die Hand nehmen.';
    if (N.beton && (q.T < 5 || w.nacht2 < 0))
      return 'Zu kalt für Beton und Mörtel: Unter 5 °C und bei Nachtfrost binden sie nicht ab.';
    if (N.beton && q.regen >= 4) return 'Es regnet in den Beton.';
    if (N.farbe && q.T < 8) return 'Zu kalt für Farbe, Öl und Kleber: Unter 8 °C trocknet nichts.';
    if (N.farbe && !N.drinnen && (nass(q) || q.feucht > 90)) return 'Zu nass für Farbe, Öl und Kleber.';
    if (N.dach && nass(q)) return 'Das Dach braucht trockenes Wetter, nasse Schalung ist glatt.';
    if ((N.dach || N.hoch) && q.boe >= 45) return 'Zu windig auf der Leiter.';
    if (N.boden && winter && q.T < 0.5 && w.nacht < -3) return 'Der Boden ist gefroren.';
    if (N.boden && q.regen >= 5) return 'Zu nass zum Graben: Die Löcher laufen voll.';
    if (N.gemuese && (t.m < 5 || (t.m === 5 && t.d < 15) || t.m > 8))
      return 'Jungpflanzen erst nach den Eisheiligen, ab dem 15. Mai.';
    if (N.pflanzt && (q.T < 2 || w.nacht2 < -3)) return 'Zu kalt zum Pflanzen: Der Boden muss offen sein.';
    if (!N.drinnen && (q.regen >= 4 || q.schnee >= 3)) return 'Bei Dauerregen besser unter dem Dach arbeiten.';
    return '';
  }
  // ---------------------------------------------------------------- the two days ----------------------------------------------------------------
  const AUFRAEUMEN = 0.4; // hours at the end of a day: cover holes and timber, count the tools
  // what of the steps to come can be done under the roof: sawing, painting ahead
  function unterDach(W, i, c, w, schon) {
    const L = [],
      S = W.schritte.filter((s, k) => k >= i && k < i + 12 && !(schon && schon(k))),
      sg = S.filter(s => braucht(W, s).saegen > 0.06),
      m = sg.reduce((x, s) => x + GBTRUPP.dauer(W, s, c) * braucht(W, s).saegen, 0);
    if (sg.length && m > 10)
      L.push({
        text: `Zuschneiden, was die nächsten Schritte brauchen: ${sg
          .slice(0, 2)
          .map(s => `„${s.titel}“`)
          .join(' und ')}${sg.length > 2 ? ' und weitere' : ''}.`,
        min: m,
      });
    for (const s of S.filter(s => /liegend|verleim/i.test(s.titel) && !sg.includes(s)).slice(0, 2))
      L.push({ text: `„${s.titel}“ (Schritt ${s.nr}) unter ein Dach verlegen.`, min: GBTRUPP.dauer(W, s, c) });
    const v = S.find(s => /vorstreich/i.test(s.titel));
    if (v && (!w || w.T >= 8))
      L.push({ text: `„${v.titel}“ (Schritt ${v.nr}) vorziehen, mit offenem Tor.`, min: GBTRUPP.dauer(W, v, c) });
    return L;
  }
  // o.vor: the things one wants to build, the most important first: [{ W, ab, name }]. While the concrete of the first hardens or the rain keeps one off its roof, the
  // next one that can be done has its turn. What a weekend before it left over: rest (minutes of the step begun), bereit (the hour since 1970, by the clock on the
  // wall, at which its concrete is hard), vorab (steps done ahead of their turn)
  function plane(o) {
    const V = o.vor.map(v => ({
        W: v.W,
        S: v.W.schritte,
        ab: min(max(0, v.ab || 0), v.W.schritte.length),
        name: v.name || v.W.name,
        rest: v.rest || null,
        bereit: v.bereit || 0,
        vorab: v.vorab || [],
      })),
      c = GBTRUPP.wahl({ n: o.n, tempo: o.tempo, werkzeug: o.werkzeug }),
      T = GBTRUPP.TEMPO[c.tempo],
      tage = o.tage,
      nachPause = v => {
        for (const [a, d] of T.pausen) if (v >= a - 1e-6 && v < a + d - 1e-6) return a + d;
        return v;
      },
      sg = (p, i) => braucht(V[p].W, V[p].S[i]).saegen;
    // a run through the days; vor: minutes sawn ahead per day index, leise: „project:step“ whose sawing was done the day before
    const lauf = (vor, leise) => {
      const R = [],
        gruende = [],
        // vorab: steps done before their turn (boards painted under a roof while it rains on the building) → the hour at which they are dry
        Q = V.map(v => ({
          i: v.ab,
          rest: v.rest,
          warteBis: v.bereit ? v.bereit - tage[0].n * 24 : -1,
          auf: v.bereit ? v.S[v.ab - 1] || null : null,
          nrn: [],
          std: 0,
          wann: new Map(),
          vorab: new Map(v.vorab.map(i => [i, -1])),
          vrest: new Map(),
        })),
        gliste = (o.garten || []).slice();
      let std = 0;
      // what can be done ahead of its turn, under a roof, while rain, frost or fresh concrete stop the work outside: the walls are put together lying, the boards of the
      // façade painted before they are nailed on; → the index of the step | -1
      const voraus = (p, q, t, h, bis) =>
        q.rest != null || bis - h <= 0.7
          ? -1
          : V[p].S.findIndex((e, i) => {
              if (i <= q.i || i >= q.i + 14 || q.vorab.has(i) || !/vorstreich|liegend/i.test(e.titel)) return false;
              const N = braucht(V[p].W, e);
              return !hindert(N, t, h) && !(t.ruhe && N.laut > 0.5);
            });
      // the garden's own tasks for a time in which the building has to rest
      const imGarten = (stunden, trocken, ruhe) => {
        const L = [];
        for (let rest = stunden * 60 * max(1, c.n * 0.8); rest > 15;) {
          const i = gliste.findIndex(q => (trocken || q.regen) && !(ruhe && q.laut));
          if (i < 0) break;
          const q = gliste.splice(i, 1)[0];
          L.push({ text: q.text, min: q.min });
          rest -= q.min;
        }
        return L;
      };
      tage.forEach((t, k) => {
        const letzter = k === tage.length - 1,
          von = max(T.ab, t.licht.auf + 0.25),
          ende = min(letzter ? 15.75 : T.bis + 0.6, t.licht.unter - 0.2),
          bis = ende - AUFRAEUMEN - (vor[k] || 0) / 60,
          Z = [];
        let h = Math.ceil(von * 12) / 12;
        for (let sicher = 0; sicher < 90; sicher++) {
          h = nachPause(h);
          if (h >= bis - 0.12 || Q.every((q, p) => q.i >= V[p].S.length)) break;
          const jetzt = (t.n - tage[0].n) * 24 + h;
          let wahl = -1,
            j = -1, // the step of it, its own turn or ahead of it
            grund = null,
            wartet = null;
          for (let p = 0; p < V.length && wahl < 0; p++) {
            const q = Q[p];
            while (q.vorab.has(q.i)) {
              if (q.vorab.get(q.i) > jetzt) {
                q.warteBis = q.vorab.get(q.i);
                q.auf = V[p].S[q.i];
              }
              q.i++;
            }
            if (q.rest == null && q.vrest.has(q.i)) {
              q.rest = q.vrest.get(q.i);
              q.vrest.delete(q.i);
            }
            const s = V[p].S[q.i];
            if (!s) continue;
            if (jetzt < q.warteBis - 1e-6) {
              if (!wartet || q.warteBis < Q[wartet.p].warteBis) wartet = { p };
              const v = voraus(p, q, t, h, min(bis, h + q.warteBis - jetzt));
              if (v > 0) {
                wahl = p;
                j = v;
              }
              continue;
            }
            const N = braucht(V[p].W, s),
              g = hindert(N, t, h) || (t.ruhe && N.laut > 0.5 && !leise.has(p + ':' + q.i) ? 'ruhe' : '');
            if (g) {
              if (!grund) grund = { p, text: g, nr: s.nr, titel: s.titel };
              if (g !== 'ruhe' && !gruende.some(e => e.text === g))
                gruende.push({ text: g, p, nr: s.nr, titel: s.titel, tag: t.kurz });
              const v = voraus(p, q, t, h, bis);
              if (v > 0) {
                wahl = p;
                j = v;
              }
              continue;
            }
            const m =
              q.rest != null ? q.rest : GBTRUPP.dauer(V[p].W, s, c) * (leise.has(p + ':' + q.i) ? 1 - N.saegen : 1);
            // what cannot get far any more waits for the next morning
            if (bis - h < 0.4 && m > (bis - h) * 60 * 1.6) continue;
            wahl = p;
            j = q.i;
          }
          if (wahl < 0) {
            // nothing of it can be done now: the time till the waiting is over, till noon, till the evening
            const halb = h < 12.4 ? min(bis, 12.5) : bis,
              e = wartet ? min(halb, h + Q[wartet.p].warteBis - jetzt) : halb,
              p0 = grund ? grund.p : wartet ? wartet.p : V.findIndex((v, p) => Q[p].i < v.S.length),
              da = Z[Z.length - 1];
            if (e <= h + 0.05) break;
            if (!grund && !wartet) break; // (only too little time left)
            const trocken = !nass(h < 13 ? t.wetter.vm : t.wetter.nm);
            if (
              da &&
              da.art !== 'schritt' &&
              da.art === (grund ? 'anders' : 'warten') &&
              (da.grund || '') === (grund ? grund.text : '')
            ) {
              da.bis = e;
              da.garten.push(...imGarten(e - h, trocken, t.ruhe));
            } else
              Z.push({
                art: grund ? 'anders' : 'warten',
                von: h,
                bis: e,
                p: p0,
                grund: grund ? grund.text : '',
                nr: grund ? grund.nr : 0,
                titel: grund ? grund.titel : '',
                auf: grund ? null : Q[p0].auf,
                tun: unterDach(
                  V[p0].W,
                  Q[p0].i,
                  c,
                  h < 13 ? t.wetter.vm : t.wetter.nm,
                  i => Q[p0].vorab.has(i) || Q[p0].vrest.has(i)
                ),
                garten: imGarten(e - h, trocken, t.ruhe),
              });
            h = e;
            continue;
          }
          const p = wahl,
            q = Q[p],
            s = V[p].S[j],
            vorab = j !== q.i,
            key = p + ':' + j,
            r0 = vorab ? q.vrest.get(j) : q.rest,
            m = r0 != null ? r0 : GBTRUPP.dauer(V[p].W, s, c) * (leise.has(key) ? 1 - sg(p, j) : 1),
            a = h,
            // (ahead of its turn only as long as the bad weather lasts: till noon, then one looks again)
            stopp = vorab && h < 12.4 ? min(bis, 12.5) : bis;
          const std0 = q.std;
          let l = m / 60;
          while (l > 1e-6 && h < stopp - 1e-6) {
            h = nachPause(h);
            const e = min((T.pausen.find(x => x[0] > h + 1e-6) || [24])[0], stopp),
              d = min(l, e - h);
            if (d <= 0) break;
            h += d;
            l -= d;
            std += d;
            q.std += d;
          }
          // (nobody stops a quarter of an hour before a thing is done)
          if (l > 1e-3 && l <= 0.3) {
            h += l;
            std += l;
            q.std += l;
            l = 0;
          }
          if (!q.nrn.includes(s.nr)) q.nrn.push(s.nr);
          // (the same step again after the break at noon is one line)
          const vz = Z[Z.length - 1];
          if (vz && vz.art === 'schritt' && vz.p === p && vz.i === j && a - vz.bis < 1.05) {
            vz.bis = h;
            vz.offen = l > 1e-3;
            vz.rest = l * 60;
            vz.std += q.std - std0;
          } else
            Z.push({
              art: 'schritt',
              p,
              i: j,
              von: a,
              bis: h,
              nr: s.nr,
              titel: s.titel,
              s,
              vorab,
              weiter: r0 != null,
              offen: l > 1e-3,
              rest: l * 60, // minutes of it left
              std: q.std - std0, // hours worked on it, without the breaks
              min: m,
              leise: t.ruhe && sg(p, j) > 0.06 && !leise.has(key),
            });
          if (vorab) {
            if (l > 1e-3) q.vrest.set(j, l * 60);
            else {
              q.vorab.set(j, (t.n - tage[0].n) * 24 + h + (s.warten || 0));
              q.wann.set(j, { tag: t, h });
            }
            continue;
          }
          if (l > 1e-3) {
            q.rest = l * 60;
            break;
          }
          q.rest = null;
          q.wann.set(j, { tag: t, h });
          q.i++;
          if (s.warten >= 1 && q.i < V[p].S.length) {
            q.warteBis = (t.n - tage[0].n) * 24 + h + s.warten;
            q.auf = s;
          }
        }
        if (vor[k]) {
          Z.push({
            art: 'vor',
            von: h,
            bis: h + vor[k] / 60,
            min: vor[k],
            fuer: [...leise].map(x => x.split(':')).map(([p, i]) => V[p].S[i]),
          });
          h += vor[k] / 60;
        }
        if (Z.length)
          Z.push({
            art: 'ende',
            von: h,
            bis: min(ende, h + AUFRAEUMEN),
            letzter: letzter || Q.every((q, p) => q.i >= V[p].S.length),
          });
        R.push({ tag: t, von, bis: ende, frei: max(0, ende - (Z.length ? h + AUFRAEUMEN : von)), zeilen: Z });
      });
      return { tage: R, Q, gruende, std };
    };
    let L = lauf([], new Set());
    // the saw is silent on Sundays and holidays: what the quiet day needs is cut on the working day before it
    tage.forEach((t, k) => {
      if (!t.ruhe || !k || tage[k - 1].ruhe) return;
      const ss = L.tage[k].zeilen.filter(z => z.art === 'schritt' && sg(z.p, z.i) > 0.06),
        idx = new Set(ss.map(z => z.p + ':' + z.i)),
        m = ss.reduce((x, z) => x + GBTRUPP.dauer(V[z.p].W, z.s, c) * sg(z.p, z.i), 0);
      if (!idx.size || m < 8) return;
      const vor = [];
      vor[k - 1] = min(100, max(10, round(m / 5) * 5));
      L = lauf(vor, idx);
    });
    return {
      n: c.n,
      tage: L.tage,
      gruende: L.gruende,
      stunden: L.std,
      vor: V.map((v, p) => {
        const q = L.Q[p],
          abend = (tage[tage.length - 1].n - tage[0].n) * 24 + 24;
        return {
          bereit: q.warteBis > abend ? tage[0].n * 24 + q.warteBis : 0,
          vorab: [...q.vorab.keys()].filter(i => i >= q.i),
          std: q.std, // hours by the clock
          W: v.W,
          name: v.name,
          mitten: v.rest > 0, // the first step was begun before
          nrn: q.nrn.sort((a, b) => a - b),
          ab: v.ab,
          bis: q.i, // the index of the step the next weekend begins with
          rest: q.rest,
          geschafft: q.i - v.ab,
          fertig: q.i >= v.S.length,
          weiter: v.S[q.i] || null,
          wann: q.wann,
        };
      }),
    };
  }
  // the same plan as it stands after a day (n: days since 1970): on Saturday evening only Saturday is done. vor: what plane was given → as plane().vor
  function bisTag(P, vor, n) {
    const Z = P.tage
      .filter(t => t.tag.n <= n)
      .flatMap(t => t.zeilen.filter(z => z.art === 'schritt').map(z => ({ z, tag: t.tag })));
    return P.vor.map((v, p) => {
      const S = v.W.schritte,
        L = Z.filter(e => e.z.p === p),
        // (the last word on a step counts: begun on one day, finished on the next)
        M = new Map(L.map(e => [e.z.i, e])),
        fertig = new Set([
          ...((vor[p] && vor[p].vorab) || []),
          ...[...M].filter(([, e]) => !e.z.offen).map(([i]) => i),
        ]);
      let i = v.ab;
      while (fertig.has(i)) i++;
      const e = M.get(i - 1),
        offen = M.get(i);
      return {
        ...v,
        nrn: [...M.keys()].map(k => S[k].nr).sort((a, b) => a - b),
        bis: i,
        rest: offen && offen.z.offen && !offen.z.vorab ? offen.z.rest : null,
        vorab: [...fertig].filter(k => k > i),
        bereit: e && S[i - 1].warten >= 1 ? e.tag.n * 24 + e.z.bis + S[i - 1].warten : 0,
        std: L.reduce((s, q) => s + q.z.std, 0),
        geschafft: i - v.ab,
        fertig: i >= S.length,
      };
    });
  }
  // one weekend after the other, as if each went as planned: [{ we, P (plane), vor: what each begins with }], till everything stands or the weekends are at an end.
  // The first ones with the forecast H, the later ones as these weeks usually are
  const mitWetter = (we, H) => we.tage.map(t => ({ ...t, wetter: wetter(H, t) || ueblich(t) }));
  function kette(o, WE) {
    const L = [];
    let vor = o.vor;
    for (const we of WE) {
      if (vor.every(v => (v.ab || 0) >= v.W.schritte.length)) break;
      const P = plane({ vor, n: o.n, tempo: o.tempo, werkzeug: o.werkzeug, tage: mitWetter(we, o.H) });
      L.push({ we, P, vor });
      vor = vor.map((v, i) => ({
        ...v,
        ab: P.vor[i].bis,
        rest: P.vor[i].rest,
        bereit: P.vor[i].bereit,
        vorab: P.vor[i].vorab,
      }));
    }
    return L;
  }
  // when the first of them stands if one builds at weekends only: { we, n: how many weekends, ruht: those without a step, grund } | null: not within these weekends
  function fertigAm(K) {
    const i = K.findIndex(k => k.P.vor[0].fertig);
    if (i < 0) return null;
    const leer = K.slice(0, i).filter(k => !k.P.vor[0].nrn.length),
      G = new Map();
    for (const k of leer) for (const g of k.P.gruende) if (g.p === 0) G.set(g.text, (G.get(g.text) || 0) + 1);
    const g = [...G].sort((a, b) => b[1] - a[1])[0];
    return { we: K[i].we, n: i + 1, ruht: leer.length, grund: g ? g[0] : '' };
  }
  // ---------------------------------------------------------------- what stands on Sunday evening ----------------------------------------------------------------
  const STEHT = {
    1: 'sitzt das Fundament',
    2: 'liegt der Boden',
    3: 'steht das Gerüst',
    4: 'steht der Dachstuhl',
    5: 'ist das Dach zu',
    6: 'sind Fassade und Tür fertig',
    7: 'hängen Rinne und Veranda',
  };
  const wannText = w => `Am ${w.tag.name}${w.h < 12.2 ? 'vormittag' : w.h < 17 ? 'nachmittag' : 'abend'}`;
  // one sentence for a project
  function marke(P) {
    const S = P.W.schritte,
      a = S[P.ab];
    if (!a) return `„${P.name}“ ist fertig.`;
    if (!P.nrn.length) return `An „${P.name}“ geht an diesen Tagen nichts voran.`;
    // what got done in these days, those pulled ahead too
    const G = [...P.wann.keys()].sort((x, y) => x - y),
      getan = `Schritt ${reihe(G.map(i => S[i].nr))} von ${S.length} sind getan.`,
      zuletzt = P.wann.get(P.bis - 1) || P.wann.get(G[G.length - 1]),
      // … and what waits under a roof for its turn
      k = G.filter(i => i >= P.bis && /liegend/i.test(S[i].titel)).length,
      voraus = [
        k
          ? `${k === 1 ? 'Eine Wand liegt' : `${['', '', 'Zwei', 'Drei', 'Vier'][k] || k} Wände liegen`} fertig unter Dach`
          : '',
        G.some(i => i >= P.bis && /vorstreich/i.test(S[i].titel)) ? 'die Fassadenbretter sind gestrichen' : '',
      ]
        .filter(Boolean)
        .join(', ')
        .replace(/^d/, 'D');
    if (P.fertig && zuletzt) return `${wannText(zuletzt)} ist „${P.name}“ fertig.`;
    if (S.length > 8 && !P.W.ohne)
      for (const p of [7, 6, 5, 4, 3, 2, 1]) {
        const l = S.reduce((k, s, i) => (s.ph === p ? i : k), -1);
        if (l >= 0 && l < P.bis && l >= P.ab && zuletzt)
          return `${wannText(P.wann.get(l) || zuletzt)} ${STEHT[p]}.${G.length > 1 ? ' ' + getan : ''}`;
      }
    if (!G.length) {
      const s = S.find(q => q.nr === P.nrn[0]);
      return `Schritt ${s.nr}, „${s.titel}“, wird angefangen.`;
    }
    if (voraus) return `${voraus}. ${getan}`;
    return G.length === 1 ? `Schritt ${S[G[0]].nr} von ${S.length} ist getan: „${S[G[0]].titel}“.` : getan;
  }
  // 1, 2, 3, 4, 9, 11 → „1 bis 4, 9 und 11“
  function reihe(N) {
    const L = [];
    for (const n of N) {
      const l = L[L.length - 1];
      if (l && n === l[1] + 1) l[1] = n;
      else L.push([n, n]);
    }
    const T = L.flatMap(([a, b]) => (b - a > 1 ? [`${a} bis ${b}`] : b > a ? [a, b] : [a]));
    return T.length > 1 ? `${T.slice(0, -1).join(', ')} und ${T[T.length - 1]}` : String(T[0] || '');
  }
  // … for all of them: what gets done in one sentence, then the others
  function saetze(P) {
    const L = P.vor.filter((q, i) => !i || q.nrn.length),
      F = L.filter(q => q.fertig && q.wann.get(q.W.schritte.length - 1));
    if (F.length < 2) return L.map(marke);
    const l = F.map(q => q.wann.get(q.W.schritte.length - 1)).sort((a, b) => a.tag.n - b.tag.n || a.h - b.h),
      N = F.map(q => `„${q.name}“`);
    return [
      `${wannText(l[l.length - 1])} sind ${N.slice(0, -1).join(', ')} und ${N[N.length - 1]} fertig.`,
      ...L.filter(q => !F.includes(q)).map(marke),
    ];
  }
  // ---------------------------------------------------------------- what to bring ----------------------------------------------------------------
  // vor: [{ E: GBHEFT.einkauf(…), W: its plan, nrn: the steps of these days, erster: the number of the first step still open, anfang: the work begins now }], eigen: the timber comes from one's own saw. The same thing
  // for two buildings is one line. What a step before these days needed too was bought then: nochDa, to look for and not to pay again
  // one line for the shop, with what belongs to it: a foundation is no thing one can buy, its cement and gravel are
  const kaufZeile = z => {
    const dabei = (z.dabei || []).slice(0, 6).join(', '),
      L = [z.sind, dabei && (/fundament/i.test(z.was) ? 'aus ' : 'dazu ') + dabei].filter(Boolean);
    return `${z.menge} ${z.was}`.trim() + (L.length ? ` (${L.join(', ')})` : '');
  };
  function einkauf(vor, o = {}) {
    const holz = [],
      L = [],
      nochDa = [],
      dazu = (A, z, g) => {
        const m = /^(rund )?(\d+(?:,\d+)?)(?: (Sack|t|m³|m²|m|l|kg))?$/.exec(z.menge || ''),
          da = A.find(q => q.was === z.was);
        if (!da)
          A.push({
            was: z.was,
            menge: z.menge,
            eur: z.eur,
            g,
            kg: z.kg || z.kgHolz || 0,
            lose: !!z.lose,
            m,
            last: z.last || [],
            dabei: z.dabei || [],
            sind: z.sind || '',
          });
        else {
          if (da.m && m && (da.m[3] || '') === (m[3] || '')) {
            const v = parseFloat(da.m[2].replace(',', '.')) + parseFloat(m[2].replace(',', '.'));
            da.menge = `${da.m[1] || m[1] || ''}${de(v, 2)}${m[3] ? ' ' + m[3] : ''}`;
            da.m = /^(rund )?(\d+(?:,\d+)?)(?: (Sack|t|m³|m²|m|l|kg))?$/.exec(da.menge);
          } else if (z.menge && z.menge !== da.menge) da.menge = da.menge ? da.menge + ' + ' + z.menge : z.menge;
          da.eur = (da.eur || 0) + (z.eur || 0) || da.eur;
          da.kg += z.kg || z.kgHolz || 0;
          da.last = [...da.last, ...(z.last || [])];
          da.dabei = [...new Set([...da.dabei, ...(z.dabei || [])])];
          da.sind = '';
        }
      };
    for (const v of vor) {
      const S = new Set(v.nrn),
        // where the first step cuts all pieces at once, all the wood lies ready for it, not only when its piece is set
        s1 = v.W && v.W.schritte[0],
        schnitt = s1 && /zuschneiden|sägen/i.test(s1.titel) ? [s1.nr] : [],
        wann = (g, z) => (g.id === 'holz' ? [...schnitt, ...z.schritte] : z.schritte);
      for (const g of (v.E && v.E.gruppen) || [])
        for (const z of g.zeilen)
          // (what no step names, a solar panel, the pump itself, is bought before the work on it begins)
          if (
            g.id !== 'da' &&
            (z.eur !== 0 || g.id === 'holz') &&
            !/^Reserve/.test(z.was) &&
            (wann(g, z).length ? wann(g, z).some(n => S.has(n)) : v.anfang)
          ) {
            if (v.erster && wann(g, z).some(n => n < v.erster)) nochDa.push(z.was);
            // (slats and pegs for a time come from the same saw)
            else dazu(g.id === 'holz' || /^(Latten?|Montagelatte|Pflöcke)\b/.test(z.was) ? holz : L, z, g.id);
          }
    }
    L.sort((a, b) => (b.eur || 0) - (a.eur || 0));
    holz.sort((a, b) => (b.kg || 0) - (a.kg || 0));
    const kaufen = o.eigen ? L : [...holz, ...L],
      F = GBKAUF.fracht([
        ...(o.eigen || !holz.length
          ? []
          : [
              {
                was: 'Holz',
                kg: holz.reduce((s, z) => s + z.kg, 0),
                lang: max(
                  0,
                  ...holz.flatMap(z =>
                    [...String(z.menge).matchAll(/× (\d+(?:,\d+)?) m\b/g)].map(e => +e[1].replace(',', '.'))
                  )
                ),
              },
            ]),
        ...L.flatMap(q => [q, ...q.last])
          .filter(q => q.kg > 0)
          .map(q => ({ was: q.was.replace(/ \d.*$/, ''), kg: q.kg, lose: q.lose })),
      ]);
    return {
      kaufen,
      holz: o.eigen ? holz : [],
      nochDa: [...new Set(nochDa)].filter(w => !kaufen.some(z => z.was === w)),
      eur: kaufen.reduce((s, q) => s + (q.eur || 0), 0),
      fracht: F,
    };
  }
  const daheim = (E, nrn) => {
    const S = new Set(nrn),
      g = ((E && E.gruppen) || []).find(q => q.id === 'da');
    return g
      ? g.zeilen.filter(z => z.schritte.some(n => S.has(n))).map(z => `${z.menge ? z.menge + ' ' : ''}${z.was}`.trim())
      : [];
  };
  // charge for the cordless tools: of the time a step gives to sawing the saw runs some 8 % at 600 W, the rest is measuring and laying down; a long screw takes a
  // fifth of a watt hour (assumed). A pack of 18 V and 5 Ah gives 80 Wh
  function strom(W, nrn) {
    const S = new Set(nrn);
    let wh = 0;
    for (const s of W.schritte)
      if (S.has(s.nr)) {
        const q = GBTRUPP.schau(W, s),
          a = q.anteil;
        wh += q.arbeit * ((a.saegen || 0) * 0.8 + (a.schrauben || 0) * 0.35 + (a.bohren || 0) * 0.5);
      }
    return { wh, akkus: Math.ceil(wh / 80 - 0.2) };
  }
  // what has to be asked or ordered before one begins; vor: the projects with B, P of plane().vor
  function klaeren(vor, EK, we, o = {}) {
    const L = [];
    for (const { B, P } of vor) {
      const W = P.W,
        S = W.schritte.filter(s => P.nrn.includes(s.nr)),
        f = (B && B.facts) || {},
        bau = !W.ohne && (f.geschlossen || f.kind === 'offen');
      if (!S.length) continue;
      // (as the adviser says it, gbau/gb_regeln.js: closed buildings need a permit out here, pergolas and terraces do not)
      if (S.some(s => (s.ph || 0) <= 1) && P.ab < 6 && bau && B.o.dach !== 'pergola')
        L.push(
          f.geschlossen
            ? `Bauamt: Im Außenbereich braucht „${P.name}“ voraussichtlich eine Genehmigung. Erst die Antwort, dann der Spaten.`
            : `Bauamt: Vor dem Graben kurz fragen, ob „${P.name}“ im Außenbereich stehen darf.`
        );
      if (S.some(s => braucht(W, s).boden && /graben|löcher|bohren|ausheb/i.test(s.titel)))
        L.push(
          'Liegt unter dem Platz ein Kabel oder Rohr? Beim Netzbetreiber und beim Nachbarn fragen, das dauert einige Tage.'
        );
      if (S.some(s => /elektrofachkraft|elektriker/i.test(`${s.titel} ${s.was} ${s.sicher}`)))
        L.push('230 Volt schließt nur die Elektrofachkraft an: Termin ausmachen.');
      if (S.some(s => /schornsteinfeger/i.test(`${s.was} ${s.sicher} ${s.achten}`)))
        L.push('Schornsteinfeger anrufen, bevor der Ofen steht.');
      // (a garden path of forty metres is nine cubic metres of earth: twelve tons nobody thought of)
      if (W.aushub > 1.5 && S[0].nr === 1)
        L.push(
          `Aushub: rund ${de(W.aushub, 0)} m³ Erde fallen an. Vorher überlegen, wohin damit: ein Hügel, das Hochbeet, eine Senke.`
        );
      for (const s of S) if (/^Vorher /.test(s.sicher || '') && !/leitung/i.test(s.sicher)) L.push(s.sicher);
      // (who helps with more than a small favour is insured by law, and the owner has to register him: Sozialgesetzbuch VII § 2, § 129, § 192 – from memory, the
      // bound of some 40 hours of work is assumed: more than a favour, a week of work)
      if (o.n > 1 && !P.ab && bau && GBTRUPP.arbeit(W) > 40)
        L.push(
          'Helfer versichern: Wer bei einem größeren Bau mithilft, wird bei der Berufsgenossenschaft Bau gemeldet. Vorher dort anrufen.'
        );
      if (o.eigen && EK.holz.length && bau)
        L.push('Holzfeuchte messen: Was trägt, hat unter 20 %. Frisches Holz verdreht sich.');
    }
    if (EK.fracht.liefern) {
      // two working days ahead, for the last day somebody delivers
      const da = we.einkauf.tag,
        vor2 = einkaufsTag(einkaufsTag(da.n).tag.n).tag,
        was = `${EK.fracht.loses} (${GBKAUF.kgText(EK.fracht.lose)})`;
      if (o.heute && vor2.n < o.heute) {
        const n = Math.ceil(EK.fracht.kg / GBKAUF.LADUNG - 0.05);
        L.push(`${was}: Für eine Lieferung ist es zu spät. Selbst holen oder ein anderes Wochenende nehmen.`);
        EK.fracht.text = `Zusammen etwa ${GBKAUF.kgText(EK.fracht.kg)}, das sind ${n} Fahrten mit dem Autoanhänger (rund ${GBKAUF.LADUNG} kg Ladung).`;
      } else L.push(`${was} bis ${vor2.name} bestellen, für ${da.name} liefern lassen.`);
    }
    if ((we.einkauf.kurz || we.tage[0].feiertag) && !(o.heute > we.einkauf.tag.n))
      L.push(`Läden: Vor diesen Tagen ist zuletzt am ${we.einkauf.text.replace(', 14 Uhr', ' bis 14 Uhr')} offen.`);
    return [...new Set(L)];
  }
  // ---------------------------------------------------------------- the garden itself ----------------------------------------------------------------
  // What a garden in the Thuringian hills (375 m, late frosts in the valley) asks for, month by month. [text, minutes for one, where: 0 outside in dry weather, 1 also in
  // light rain, 2 under a roof, from day, to day, needs open ground]. Common gardening practice; the hedge: Bundesnaturschutzgesetz § 39 (5).
  const GARTEN = {
    1: [
      ['Apfel- und Birnbäume schneiden, an frostfreien Tagen', 120, 0],
      ['Nistkästen säubern und aufhängen, bis Ende Februar', 40, 0],
      ['Brennholz spalten und luftig stapeln', 120, 1],
      ['Sägen und Scheren schärfen, Stiele ölen', 60, 2],
    ],
    2: [
      ['Hecken und Sträucher kräftig schneiden: nur noch bis 28. Februar, danach brüten die Vögel', 150, 0],
      ['Obstbäume fertig schneiden, bevor die Knospen schwellen', 120, 0],
      ['Samen durchsehen und bestellen, Beete aufzeichnen', 45, 2],
    ],
    3: [
      ['Stauden und Gräser zurückschneiden, bevor sie austreiben', 90, 0],
      ['Reifen Kompost auf die Beete geben, Hochbeet auffüllen', 90, 0, 1, 31, 1],
      ['Bäume und Sträucher ohne Topf pflanzen, bis Ende März', 60, 1, 1, 31, 1],
      ['Tomaten auf der Fensterbank aussäen', 20, 2],
    ],
    4: [
      ['Rasen das erste Mal mähen, dann vertikutieren', 90, 0],
      ['Möhren, Radieschen und Salat säen, Vlies bereitlegen', 60, 1, 1, 30, 1],
      ['Pumpe, Leitungen und Regentonne wieder in Betrieb nehmen', 60, 1],
      ['Obstblüte: Bei angesagtem Nachtfrost ein Vlies über kleine Bäume', 20, 0],
    ],
    5: [
      ['Tomaten, Bohnen, Zucchini hinaussetzen', 60, 1, 15, 31, 1],
      ['Blumenwiese säen, solange der Boden feucht ist', 90, 0, 1, 15, 1],
      ['Rasen mähen, Ecken für Bienen stehen lassen', 60, 0],
      ['Beete mulchen, dann trocknen sie weniger aus', 60, 1],
    ],
    6: [
      ['Hecke in Form schneiden, ab Johanni (24. Juni), vorher nach Nestern sehen', 90, 0, 24, 30],
      ['Am Morgen gießen, selten und viel statt oft und wenig', 40, 0],
      ['Jäten, bevor es Samen gibt', 60, 0],
      ['Tomaten anbinden und ausgeizen', 25, 1],
    ],
    7: [
      ['Blumenwiese mähen, das Heu zwei Tage liegen lassen', 120, 0],
      ['Kirschbaum gleich nach der Ernte schneiden', 90, 0],
      ['Am Morgen gießen, auch die jungen Bäume: zehn Liter je Baum', 40, 0],
    ],
    8: [
      ['Erdbeeren pflanzen, für die Ernte im nächsten Jahr', 45, 1, 1, 31, 1],
      ['Beeren ernten und einkochen', 90, 1],
      ['Fallobst aufsammeln', 20, 1],
    ],
    9: [
      ['Blumenwiese das zweite Mal mähen und abräumen', 120, 0],
      ['Rasen nachsäen, jetzt keimt er am besten', 60, 1, 1, 25, 1],
      ['Äpfel ernten, Fallobst aufsammeln', 90, 1],
      ['Stauden teilen und versetzen', 60, 1, 1, 30, 1],
    ],
    10: [
      ['Bäume und Sträucher ohne Topf pflanzen, jetzt wachsen sie am besten an', 90, 1, 15, 31, 1],
      ['Laub vom Rasen auf Beete und unter Hecken, ein Haufen für den Igel', 60, 0],
      ['Zwiebeln für den Frühling stecken', 45, 1, 1, 31, 1],
      ['Empfindliche Kübel ins Haus oder ins Gewächshaus', 40, 1],
    ],
    11: [
      ['Vor dem ersten starken Frost Pumpe, Leitungen und Regentonne leeren', 60, 1],
      ['Rinnen und Fallrohre ausräumen, wenn das Laub gefallen ist', 60, 0],
      ['Bäume pflanzen, solange der Boden offen ist', 90, 1, 1, 30, 1],
      ['Stämme junger Obstbäume weißeln, gegen Risse im Frost', 40, 0],
    ],
    12: [
      ['Holz für das nächste Jahr einschneiden, auf Leisten stapeln und abdecken', 180, 1],
      ['Apfel- und Birnbäume schneiden, an frostfreien Tagen', 120, 0],
      ['Nistkästen und ein Futterhaus aus Resten bauen', 120, 2],
      ['Werkzeug putzen, Klingen schärfen, Stiele ölen', 60, 2],
    ],
  };
  // the tasks for these days and the warnings the forecast asks for; o: { kalender: GPKALENDER.monat(…) of the planned plants }
  function garten(tage, o = {}) {
    const a = tage[0],
      L = [],
      eilig = [],
      vorher = tage.filter(t => t.wetter && !t.wetter.ueblich),
      naechte = vorher.flatMap(t => [t.wetter.nacht, t.wetter.nacht2]),
      kalt = naechte.length ? min(...naechte) : null,
      heiss = vorher.length ? max(...vorher.map(t => t.wetter.tmax)) : null,
      regen = vorher.reduce((s, t) => s + t.wetter.regen, 0);
    if (kalt !== null && (a.m === 10 || a.m === 11) && kalt <= -2)
      eilig.push(`Nachtfrost bis ${de(kalt, 0).replace('-', '−')} °C: jetzt Pumpe, Leitungen und Regentonne leeren.`);
    if (kalt !== null && (a.m === 4 || a.m === 5) && kalt <= 1.5)
      eilig.push('Spätfrost in Sicht: Vlies über Blüten, Salat und Tomaten.');
    if (heiss !== null && heiss >= 28)
      eilig.push('Es wird heiß: Schweres vor elf Uhr, viel trinken, abends oder früh gießen.');
    if (vorher.some(t => t.wetter.boe >= 60)) eilig.push('Sturm: Planen, Stühle und Leitern festmachen.');
    const offen = !vorher.length
        ? !(a.m === 1 || a.m === 2)
        : vorher.some(t => t.wetter.nm.T > 1 && t.wetter.nacht > -4),
      trocken = !vorher.length || vorher.some(t => t.wetter.regen < 1);
    for (const [text, min_, wo, v = 1, b = 31, boden] of GARTEN[a.m] || []) {
      if (tage.every(t => t.m === a.m && (t.d < v || t.d > b))) continue;
      if (boden && !offen) continue;
      if (wo === 0 && !trocken) continue;
      if (/gießen/i.test(text) && regen >= 8) continue;
      L.push({
        text,
        min: min_,
        dach: wo === 2,
        regen: wo >= 1,
        laut: /mähen|vertikut|spalten|bauen$|einschneiden/i.test(text),
      });
    }
    const K = o.kalender;
    if (K) {
      for (const z of K.pflanzen.slice(0, 2))
        L.unshift({
          text: `${z.name}${z.n > 1 ? ' ×' + z.n : ''} pflanzen (${z.text})`,
          min: 45 * z.n,
          regen: true,
          eigen: true,
        });
      for (const z of K.ernten.slice(0, 2)) L.unshift({ text: `${z.name} ernten`, min: 40, regen: true, eigen: true });
    }
    return { eilig, liste: L };
  }
  // ---------------------------------------------------------------- things without a work plan ----------------------------------------------------------------
  // beds, hedges, fences, paths: a few steps of their usual kind over the hours of the project list. S: [title, share of the time, material, wait in hours],
  // wz: what one takes along, monate: when one does it
  const OHNE = [
    {
      re: /hecke/,
      S: [
        ['Flucht spannen, Graben ausheben', 0.35],
        ['Pflanzen in den Graben stellen, füllen, antreten', 0.4],
        ['Angießen, mulchen, um ein Drittel zurückschneiden', 0.25],
      ],
      wz: ['Schnur', 'Spaten', 'Schubkarre', 'Gießkanne', 'Astschere'],
      monate: [10, 11, 12, 1, 2, 3],
      wann: 'Hecken ohne Topf pflanzt man von Oktober bis März, solange der Boden offen ist.',
    },
    {
      re: /tor$/,
      S: [
        ['Torpfosten einbetonieren', 0.4, 'Zement', 72],
        ['Flügel bauen', 0.35],
        ['Flügel einhängen, Riegel anpassen', 0.25],
      ],
      wz: ['Spaten', 'Eimer', 'Wasserwaage', 'Akkuschrauber', 'Akku-Kreissäge', 'Schraubzwingen'],
    },
    {
      re: /zaun|sichtschutz|stabmatte|maschendraht/,
      S: [
        ['Flucht spannen, Pfosten setzen', 0.45],
        ['Riegel anschrauben', 0.2],
        ['Latten und Felder befestigen', 0.35],
      ],
      wz: ['Schnur', 'Erdbohrer', 'Wasserwaage', 'Akkuschrauber', 'Zollstock'],
    },
    {
      re: /mauer/,
      S: [
        ['Flucht spannen, Graben ausheben', 0.2],
        ['Schotter einstampfen', 0.15],
        ['Steine Schicht für Schicht setzen', 0.5],
        ['Fugen füllen und bepflanzen', 0.15],
      ],
      wz: ['Schnur', 'Spaten', 'Schubkarre', 'Handstampfer', 'Fäustel', 'Wasserwaage'],
    },
    {
      re: /rasen|wiese/,
      S: [
        ['Boden lockern, Steine absammeln, glatt harken', 0.5],
        ['Säen, einharken, walzen', 0.3],
        ['Angießen, drei Wochen feucht halten', 0.2],
      ],
      wz: ['Spaten', 'Rechen', 'Walze oder Trittbretter', 'Gießkanne'],
      monate: [4, 5, 9],
      wann: 'Rasen und Wiese sät man im April und Mai oder im September.',
    },
    {
      re: /beet|stauden|gemuese|ufer-(kraeuter|wild)/,
      S: [
        ['Umriss legen, Grasnarbe abstechen', 0.4],
        ['Boden lockern, Kompost einarbeiten', 0.25],
        ['Pflanzen auslegen und setzen', 0.25],
        ['Mulchen und angießen', 0.1],
      ],
      wz: ['Schnur', 'Spaten', 'Rechen', 'Schubkarre', 'Gießkanne', 'Pflanzkelle'],
      monate: [3, 4, 5, 6, 9, 10],
      wann: 'Stauden pflanzt man im Frühling oder im September und Oktober.',
    },
    {
      re: /ufer|bach|quell|stufe|steg|trittstein/,
      S: [
        ['Platz am Wasser herrichten', 0.3],
        ['Unterbau und Aufbau', 0.5],
        ['Rand schließen, bepflanzen', 0.2],
      ],
      wz: ['Spaten', 'Schubkarre', 'Wasserwaage', 'Gummihammer', 'Gummistiefel'],
    },
    {
      re: /weg|platz|kies|platten/,
      S: [
        ['Abstecken, 20 cm tief ausheben', 0.45],
        ['Vlies legen, Schotter einstampfen', 0.3],
        ['Belag einbringen, Rand schließen', 0.25],
      ],
      wz: ['Schnur', 'Spaten', 'Schubkarre', 'Handstampfer', 'Rechen', 'Wasserwaage'],
    },
    {
      re: /teich|huegel/,
      S: [
        ['Abstecken und ausheben', 0.45],
        ['Vlies, Folie oder Unterbau', 0.25],
        ['Rand, Steine, Pflanzen', 0.3],
      ],
      wz: ['Schnur', 'Spaten', 'Schubkarre', 'Wasserwaage', 'Rechen'],
    },
  ];
  // can one begin with it in that month (what is planted or sown has its time), and what comes last in every garden: the green that would be trodden down
  const jetzt = (typ, m) => (M => !M || M.includes(m))((OHNE.find(q => q.re.test(typ)) || {}).monate),
    amEnde = typ => /rasen|wiese/.test(typ);
  // B: the thing itself – its surface says how deep one digs, its area how much earth that is (aushub, m³)
  function ohnePlan(typ, name, std, B) {
    const e = OHNE.find(q => q.re.test(typ)) || {},
      belag = (B && B.o && B.o.belag) || '',
      tief = /^(weg|platz)/.test(typ)
        ? ({ mulch: 0.06, tritt: 0.02, gras: 0, bohlen: 0.1, holz: 0.1 }[belag] ?? 0.18)
        : /^teich/.test(typ)
          ? 0.6
          : 0,
      L = (e.S || [[`${name} bauen`, 1]]).map(q => q.slice());
    if (/^weg|^platz/.test(typ) && tief < 0.15) {
      L[0][0] = belag === 'gras' ? 'Abstecken, eben machen' : 'Abstecken, Grasnarbe abstechen';
      L[1][0] =
        belag === 'mulch' ? 'Vlies legen' : belag === 'gras' ? 'Kurz mähen' : 'Unterbau aus Splitt und Schotter';
    }
    return {
      typ,
      name,
      ohne: true,
      monate: e.monate,
      wann: e.wann,
      aushub: (B && B.extra && B.extra.aushub) || tief * ((B && B.facts && B.facts.grund) || 0), // (v65-dinge: paving says it itself)
      teile: [],
      annahmen: [],
      schritte: L.map(([titel, k, mat, warten], i) => ({
        nr: i + 1,
        titel,
        was: '',
        achten: '',
        fehler: '',
        sicher: '',
        phase: name,
        ph: 0,
        minuten: max(10, std * 60 * k),
        leute: 1,
        warten: warten || 0,
        werkzeug: i ? [] : e.wz || [],
        material: mat ? [mat] : [],
        setzt: [],
        nimmt: [],
        griffe: [],
      })),
    };
  }
  // where to begin: the hours that stand in the diary for this building, taken off its steps (std: hours of all people together)
  function abNach(W, std) {
    if (!(std > 0)) return 0;
    let m = std * 60;
    for (let i = 0; i < W.schritte.length; i++) {
      const a = GBTRUPP.schau(W, W.schritte[i]).arbeit;
      if (m < a * 0.75) return i;
      m -= a;
    }
    return W.schritte.length;
  }
  // ---------------------------------------------------------------- the whole sheet ----------------------------------------------------------------
  // o: { we: one of wochenenden(), H: the hours of the forecast | null, n, tempo, werkzeug, eigen, kalender, vor: [{ W, B, E (GBHEFT.einkauf), ab, name }] }
  // vor empty: a weekend for the garden alone
  function blatt(o) {
    const tage = o.we.tage.map(t => ({ ...t, wetter: wetter(o.H, t) || ueblich(t) })),
      G = garten(tage, { kalender: o.kalender }),
      D = {
        we: o.we,
        tage,
        n: o.n,
        eigen: !!o.eigen,
        vorhersage: tage.some(t => !t.wetter.ueblich),
        wetter: tage.map(t => ({ tag: t, text: wetterText(t.wetter), ueblich: !!t.wetter.ueblich })),
        eilig: G.eilig.slice(),
        garten: G.liste,
        P: null,
      },
      vor = (o.vor || []).filter(v => v.W);
    if (!vor.length) return D;
    const P = plane({ vor, n: o.n, tempo: o.tempo, werkzeug: o.werkzeug, tage, garten: G.liste }),
      c = GBTRUPP.wahl({ n: o.n, tempo: o.tempo, werkzeug: o.werkzeug }),
      dran = P.vor.map((q, i) => ({ P: q, B: vor[i].B, E: vor[i].E })).filter(q => q.P.nrn.length),
      EK = einkauf(
        // (what a step begun last time needs is there already)
        dran.map(q => ({
          E: q.E,
          nrn: q.P.nrn,
          W: q.P.W,
          erster: (q.P.W.schritte[q.P.ab] || {}).nr + (q.P.mitten ? 1 : 0),
          anfang: !q.P.ab && !q.P.mitten,
        })),
        { eigen: o.eigen }
      );
    D.P = P;
    // (what has its hour already does not stand a second time below)
    const schon = new Set(P.tage.flatMap(t => t.zeilen.flatMap(z => (z.garten || []).map(q => q.text))));
    D.garten = G.liste.filter(q => !schon.has(q.text));
    D.saetze = saetze(P);
    D.schritte = dran.flatMap(q => q.P.W.schritte.filter(s => q.P.nrn.includes(s.nr)));
    D.einkauf = EK;
    D.kaufTitel = kaufTitel(o.we, o.heute);
    D.werkzeug = GBHEFT.werkzeug({ schritte: D.schritte });
    D.daheim = [...new Set(dran.flatMap(q => daheim(q.E, q.P.nrn)))];
    D.strom = dran.map(q => strom(q.P.W, q.P.nrn)).reduce((a, b) => ({ wh: a.wh + b.wh }), { wh: 0 });
    D.strom.akkus = Math.ceil(D.strom.wh / 80 - 0.2);
    D.klaeren = klaeren(dran, EK, o.we, o);
    for (const q of dran) if (q.P.W.monate && !q.P.W.monate.includes(tage[0].m)) D.eilig.push(q.P.W.wann);
    // plan B: what of the steps to come fits under a roof, then the garden's own list for bad days
    const q0 = P.vor.find(q => !q.fertig || q.nrn.length) || P.vor[0],
      je = max(1, o.n * 0.8);
    D.planB = [
      ...unterDach(q0.W, q0.ab, c, { T: max(...tage.map(t => t.wetter.nm.T)) }, i =>
        P.tage.some(t => t.zeilen.some(z => z.vorab && z.i === i && P.vor[z.p] === q0))
      ),
      ...D.garten.filter(q => q.dach).map(q => ({ text: q.text, min: q.min / je })),
      ...D.garten
        .filter(q => !q.dach && q.regen)
        .slice(0, 1)
        .map(q => ({ text: q.text + ' (geht auch bei leichtem Regen)', min: q.min / je })),
    ].slice(0, 4);
    // (and not a second time below)
    D.garten = D.garten.filter(q => !D.planB.some(e => e.text.startsWith(q.text)));
    return D;
  }
  // ---------------------------------------------------------------- in words ----------------------------------------------------------------
  const RUHE = 'Sonntagsruhe: Säge und Hammer bleiben still.';
  // one line of a day → { zeit, titel, klein, art }
  function zeileText(z, t) {
    const zeit = `${uhr(z.von)}–${uhr(z.bis)}`,
      N = z.s && BR.get(z.s);
    if (z.art === 'schritt')
      return {
        art: 'schritt',
        zeit,
        trocken: !!N && !z.vorab && (N.dach || N.beton || (N.farbe && !N.drinnen)), // (only in dry weather)
        p: z.p,
        nr: z.nr,
        titel: z.titel + (z.weiter ? ' (weiter)' : z.offen ? ' (anfangen)' : ''),
        klein: z.vorab ? 'Vorgezogen, unter Dach.' : z.leise ? 'Heute leise: mit der Handsäge.' : '',
      };
    if (z.art === 'vor')
      return {
        art: 'vor',
        zeit,
        titel: 'Für morgen zuschneiden',
        klein: `Morgen bleibt die Säge still. Für ${z.fuer
          .slice(0, 2)
          .map(s => `„${s.titel}“`)
          .join(', ')}${z.fuer.length > 2 ? ' …' : ''}`,
      };
    const tun = [...(z.tun || []).map(q => q.text.replace(/\.$/, '')), ...(z.garten || []).map(q => q.text)],
      frei =
        t.wetter && nass(z.von < 13 ? t.wetter.vm : t.wetter.nm)
          ? 'Frei: die nächsten Schritte im Bauheft lesen'
          : 'Frei für den Garten',
      // (one thing for the whole of the time, or several below each other)
      eins = tun.length === 1 && (z.bis - z.von) * 60 < 2 * ((z.tun || [])[0] || (z.garten || [])[0]).min,
      kopf = !tun.length ? frei : eins ? tun[0] : (z.tun || []).length ? 'Unter dem Dach' : 'Im Garten';
    if (eins) tun.length = 0;
    if (z.art === 'warten') {
      const w = z.auf ? z.auf.warten : 0;
      return {
        art: 'warten',
        zeit,
        titel: kopf,
        klein: z.auf
          ? `„${z.auf.titel}“ braucht ${w >= 48 ? de(w / 24, 0) + ' Tage' : w >= 24 ? 'einen Tag' : w + ' Stunden'} Ruhe.`
          : '',
        tun,
      };
    }
    if (z.art === 'anders') {
      const g = z.grund === 'ruhe' ? (t.feiertag && t.w ? RUHE.replace('Sonntagsruhe', 'Feiertag') : RUHE) : z.grund;
      return { art: 'anders', zeit, titel: kopf, klein: `Schritt ${z.nr}, „${z.titel}“, muss warten. ${g}`, tun };
    }
    return {
      art: 'ende',
      zeit,
      titel: z.letzter ? 'Abdecken, Werkzeug zählen, ein Foto fürs Tagebuch' : 'Abdecken, aufräumen, Akkus laden',
      klein: '',
    };
  }
  function text(D) {
    const L = [`${D.we.name}: ${D.we.text} ${D.tage[0].y}${D.we.fest ? ' (' + D.we.fest + ')' : ''}`, ''];
    for (const w of D.wetter)
      L.push(`${w.tag.name}: ${w.text}${D.vorhersage ? '' : ' (üblich, noch keine Vorhersage)'}`);
    L.push('');
    if (D.P) {
      L.push(`${GBTRUPP.ZU[D.n]}: ${D.saetze.join(' ')}`, '');
      for (const t of D.P.tage) {
        L.push(`${t.tag.name}, ${t.tag.d}. ${MO[t.tag.m - 1]}${t.tag.feiertag ? ' (' + t.tag.feiertag + ')' : ''}`);
        let p = -1;
        for (const z of t.zeilen) {
          const q = zeileText(z, t.tag);
          if (z.art === 'schritt' && D.P.vor.length > 1 && z.p !== p) L.push(`  ${D.P.vor[(p = z.p)].name}`);
          L.push(`  ${q.zeit}  ${q.nr ? q.nr + '. ' : ''}${q.titel}${q.klein ? ' – ' + q.klein : ''}`);
          for (const w of q.tun || []) L.push(`               ${w}`);
        }
        if (t.frei > 1) L.push(`  ${dauer(t.frei * 60)} frei für den Garten`);
        L.push('');
      }
      if (D.klaeren.length) L.push('Vorher klären', ...D.klaeren.map(t => '  [ ] ' + t), '');
      if (D.einkauf.kaufen.length)
        L.push(
          `${D.kaufTitel}, etwa ${GBHEFT.eur(round(D.einkauf.eur / 5) * 5)}`,
          ...D.einkauf.kaufen.map(z => '  [ ] ' + kaufZeile(z)),
          ...(D.einkauf.fracht.text ? ['  ' + D.einkauf.fracht.text] : []),
          ''
        );
      if (D.einkauf.holz.length)
        L.push(
          'Holz von der eigenen Säge bereitlegen',
          ...D.einkauf.holz.map(z => `  [ ] ${`${z.menge} ${z.was}`.trim()}`),
          ''
        );
      L.push(
        'Einpacken',
        '  ' + [...D.werkzeug.gruppen.flatMap(g => g.liste.map(e => e.name)), ...D.werkzeug.schutz].join(', ')
      );
      if (D.strom.akkus > 0) L.push(`  Geladene Akkus: ${D.strom.akkus} (18 Volt, 5 Ah)`);
      if (D.daheim.length) L.push('  Aus dem Garten: ' + D.daheim.join(', '));
      L.push('');
      if (D.planB.length) L.push('Wenn es regnet', ...D.planB.map(q => `  ${q.text} (${dauer(q.min)})`), '');
    }
    if (D.eilig.length) L.push('Eilt', ...D.eilig.map(t => '  ' + t), '');
    L.push('Im Garten', ...D.garten.map(q => `  ${q.text} (${dauer(q.min)})`), '');
    L.push('Zeiten, Mengen und Preise sind geschätzt.');
    return L.join('\n');
  }
  // a message to those who come along: when, what, the weather, what to bring – short enough to be read on a phone
  function helfer(D) {
    if (!D.P) return '';
    const dran = D.P.vor.filter(v => v.nrn.length).map(v => `„${v.name}“`),
      T = D.P.tage
        .map((t, i) => {
          const S = t.zeilen.filter(z => z.art === 'schritt'),
            e = t.zeilen.find(z => z.art === 'ende');
          if (!S.length) return '';
          // (what goes on over noon or for a second time is named once)
          const N = [...new Set(S.map(z => z.titel))];
          return `${t.tag.name}, ${t.tag.d}. ${MO[t.tag.m - 1]}, ${uhr(S[0].von)} bis etwa ${uhr(e ? e.bis : S[S.length - 1].bis)} Uhr: ${N.join(', ')}. Wetter: ${D.wetter[i].text}.`;
        })
        .filter(Boolean),
      // what several can use at the same time: whoever has one brings it
      da = D.werkzeug.gruppen.flatMap(g => g.liste.map(q => q.name)),
      eigen = ['Akkuschrauber', 'Spaten', 'Schaufel', 'Hammer', 'Schraubzwingen', 'Leiter', 'Pinsel', 'Schubkarre']
        .filter(w => da.includes(w))
        .slice(0, 4);
    if (!T.length) return `Am Wochenende ${D.we.text} bauen wir nicht: Es passt nicht zum Wetter oder zur Jahreszeit.`;
    return [
      `Am Wochenende ${D.we.text} bauen wir: ${dran.length > 1 ? dran.slice(0, -1).join(', ') + ' und ' + dran[dran.length - 1] : dran[0]}.`,
      '',
      ...T,
      '',
      `Bitte mitbringen: feste Schuhe und Handschuhe${eigen.length ? `, wer hat: ${eigen.join(', ')}` : ''}.`,
      ...(D.planB.length ? ['Wenn es regnet, geht es unter Dach weiter.'] : []),
    ].join('\n');
  }
  return {
    reihe,
    helfer,
    wochenenden,
    feiertag,
    ostern,
    licht,
    sommerzeit,
    tagVon,
    zahl,
    wetter,
    ueblich,
    wetterText,
    wort,
    braucht,
    hindert,
    plane,
    marke,
    einkauf,
    kaufZeile,
    strom,
    klaeren,
    garten,
    GARTEN,
    ohnePlan,
    jetzt,
    amEnde,
    abNach,
    bisTag,
    kette,
    fertigAm,
    blatt,
    zeileText,
    text,
    uhr,
    dauer,
    de,
    MO,
  };
})();
if (typeof window !== 'undefined') window.GGWOREIN = GGWOREIN;
