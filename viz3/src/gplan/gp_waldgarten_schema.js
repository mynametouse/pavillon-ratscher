// ===================== v27-netz 2: the contract of waldgarten.json and its check (GPWALDSCHEMA, pure) =====================
// viz3/extra/waldgarten/dist/gartenplaner/waldgarten.json: what every plant gives and needs, who gets on with whom, which animals live here. Written by
// `wissen`, read by gp_waldgarten*.js. The fields as agreed (docs/plans/auftraege/v27-gemeinsam.md), and what was open there:
//   months are lists of all months, [9, 10, 11], never a range
//   isst.kg_reif   what one grown plant (an entry of the plan, as wide as pflanzen.json says) gives in a year as it is picked – with shell and stone;
//   isst.essbar    the share of it that ends on the plate (missing: all of it); kcal_100g, eiweiss_100g, vitc_mg: in 100 g of that share
//   isst.lagert_monate months it keeps as it is; whose wie says eingemacht or getrocknet keeps a year that way
//   name           for a kind that is not in pflanzen.json (a birch of today, mushrooms on a log)
//   gibt.stickstoff_g_m2   what it takes out of the air a year for each m² of its own crown, grown; gibt.mulch_kg: fresh cuttings a year, grown
//   hemmt, a, b    a plant of pflanzen.json · the beginning of its name („apfel“: all of them) · gattung:Malus · schicht:kraut · stockwerk:strauch ·
//                  stickstoff · obstbaum · rasen · *          a acts on b; beide: true – both ways
//   tiere.braucht  nahrung, wohnung: one of them is enough; what has to be there together stands in a list of its own: [['pollen', 'nektar'], 'beeren']
//   GPWALDSCHEMA.pruefe(json, pflanzen)   → { ok, errors, warnings } (pflanzen: pflanzen.json, to check the names against)
//   GPWALDSCHEMA.trifft(wen, p, w)        does „apfel“, „gattung:Malus“, „*“ … mean this plant (p of pflanzen.json, w its entry here)
export const GPWALDSCHEMA = (() => {
  const E = {
    STOCKWERK: ['krone', 'unterkrone', 'strauch', 'staude', 'boden', 'wurzel', 'kletter', 'pilz'],
    WURZEL: ['flach', 'herz', 'pfahl', 'auslaeufer'],
    LAUB: ['mild', 'sauer', 'hemmend'],
    WIND: ['schuetzt', 'empfindlich'],
    WIRKUNG: ['hilft', 'stoert', 'neutral'],
    WODURCH: [
      'stickstoff',
      'mulch',
      'schatten',
      'wind',
      'bestaeubung',
      'abwehr',
      'wurzelraum',
      'licht',
      'hemmstoff',
      'krankheit',
      'befruchter',
      'boden',
    ],
    BELEG: ['gut', 'erfahrung', 'umstritten'],
    NAHRUNG: [
      'pollen',
      'nektar',
      'beeren',
      'samen',
      'nuesse',
      'fallobst',
      'insekten',
      'raupen',
      'blattlaeuse',
      'schnecken',
      'wuermer',
      'muecken',
      'kleintiere',
      'laub',
      'totholz',
    ],
    WOHNUNG: [
      'hecke',
      'baum',
      'hoehle',
      'nistkasten',
      'totholz',
      'laub',
      'stein',
      'offene-erde',
      'stengel',
      'wiese',
      'wasser',
      'kompost',
      'igelhaus',
      'gebaeude',
    ],
    WIE: ['frisch', 'gekocht', 'getrocknet', 'eingemacht'],
  };
  const W_FELDER = new Set(
      'name art stockwerk wurzel zehrt gibt licht wasser wind frost_bluete hemmt grund bienen falter voegel isst arbeit_min_jahr bleibt_jahre sät_sich_selbst quellen satz'.split(
        ' '
      )
    ),
    ISST_FELDER = new Set(
      'teil kg_reif essbar ab_jahr monate kcal_100g eiweiss_100g vitc_mg lagert_monate wie satz'.split(' ')
    ),
    B_FELDER = new Set('a b wirkung wodurch radius_m satz beleg quellen beide grund'.split(' ')),
    T_FELDER = new Set('name braucht nuetzt monate satz quellen latein'.split(' '));
  const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v),
    num = v => typeof v === 'number' && Number.isFinite(v),
    txt = v => typeof v === 'string' && v.trim().length > 0;
  function trifft(wen, p, w) {
    if (!wen || !p) return false;
    if (wen === '*') return true;
    if (wen === p.id) return true;
    const [k, v] = wen.split(':');
    if (v) {
      if (k === 'gattung') return (p.art || '').split(/[ ×]/)[0] === v;
      if (k === 'schicht') return p.schicht === v;
      if (k === 'stockwerk') return !!w && w.stockwerk === v;
      return false;
    }
    if (wen === 'stickstoff')
      return !!((w && w.gibt && w.gibt.stickstoff_g_m2) || (p.funktionen || []).includes('stickstoff'));
    if (wen === 'obstbaum') return !!(p.darstellung && p.darstellung.typ === 'obstbaum');
    return (p.id || '').startsWith(wen + '-');
  }
  function pruefe(json, pflanzen) {
    const errors = [],
      warnings = [],
      err = (wo, t) => errors.push('waldgarten.json ' + wo + ': ' + t),
      warn = (wo, t) => warnings.push('waldgarten.json ' + wo + ': ' + t),
      fertig = () => ({ ok: !errors.length, errors, warnings });
    if (!obj(json)) return (err('', 'Objekt erwartet'), fertig());
    if (json.version !== 1) err('version', 'erwartet 1');
    if (!(typeof json.stand === 'string' && /^\d{4}-\d\d-\d\d$/.test(json.stand)))
      err('stand', 'Datum JJJJ-MM-TT erwartet');
    const Q = obj(json.quellen) ? json.quellen : (err('quellen', 'Objekt erwartet'), {});
    for (const [k, q] of Object.entries(Q)) {
      if (!obj(q) || !txt(q.titel)) err('quellen.' + k, 'titel fehlt');
      else if (q.url !== undefined && !/^https?:\/\/\S+$/.test(q.url)) err('quellen.' + k + '.url', 'Link erwartet');
    }
    const P = pflanzen && Array.isArray(pflanzen.arten) ? pflanzen.arten : null,
      IDS = P ? new Set(P.map(p => p.id)) : null;
    const bereich = (wo, v, lo, hi) => {
        if (!Array.isArray(v) || v.length !== 2 || !v.every(num)) return err(wo, '[von, bis] erwartet');
        if (v[0] > v[1]) err(wo, 'von > bis');
        if (v[0] < lo || v[1] > hi) err(wo, `außerhalb ${lo} … ${hi}`);
      },
      zahl = (wo, v, lo, hi) => {
        if (!num(v)) err(wo, 'Zahl erwartet');
        else if (v < lo || v > hi) err(wo, `${v} außerhalb ${lo} … ${hi}`);
      },
      eins = (wo, v, L) => L.includes(v) || err(wo, JSON.stringify(v) + ' ist keiner von ' + L.join(' | ')),
      monate = (wo, v) => {
        if (!Array.isArray(v) || !v.length || !v.every(m => Number.isInteger(m) && m >= 1 && m <= 12))
          return err(wo, 'Liste von Monaten 1 … 12 erwartet');
        if (new Set(v).size !== v.length) err(wo, 'ein Monat doppelt');
        if (v.length === 2 && (v[1] - v[0] + 12) % 12 > 1)
          warn(wo, `[${v}] sieht nach „von bis“ aus – erwartet sind alle Monate einzeln`);
      },
      quellen = (wo, v, muss) => {
        if (v === undefined) return muss && warn(wo, 'keine Quelle');
        if (!Array.isArray(v)) return err(wo, 'Liste erwartet');
        for (const k of v) if (!Q[k]) err(wo, 'unbekannte Quelle ' + JSON.stringify(k));
      },
      unbekannt = (wo, o, F) => {
        for (const k of Object.keys(o)) if (!F.has(k)) warn(wo + '.' + k, 'unbekanntes Feld');
      },
      wen = (wo, v) => {
        if (!txt(v)) return err(wo, 'Kennung oder Gruppe erwartet');
        const [k, x] = v.split(':');
        if (x !== undefined) {
          if (!['gattung', 'schicht', 'stockwerk'].includes(k)) err(wo, 'unbekannte Gruppe ' + v);
          else if (k === 'stockwerk' && !E.STOCKWERK.includes(x)) err(wo, 'unbekanntes Stockwerk ' + x);
          else if (k === 'gattung' && P && !P.some(p => trifft(v, p))) warn(wo, `keine Pflanze der Gattung ${x}`);
          return;
        }
        if (['*', 'stickstoff', 'obstbaum', 'rasen'].includes(v)) return;
        if (P && !IDS.has(v) && !P.some(p => trifft(v, p))) warn(wo, 'keine Pflanze zu ' + JSON.stringify(v));
      };
    // ---------------- the plants ----------------
    if (!obj(json.arten)) err('arten', 'Objekt { Kennung: … } erwartet');
    for (const [id, w] of Object.entries(obj(json.arten) ? json.arten : {})) {
      const at = 'arten.' + id;
      if (!obj(w)) {
        err(at, 'Objekt erwartet');
        continue;
      }
      if (IDS && !w.name && !IDS.has(id) && !P.some(p => p.id.startsWith(id + '-')))
        warn(at, 'nicht in pflanzen.json (Bestandsart? sonst Tippfehler)');
      unbekannt(at, w, W_FELDER);
      eins(at + '.stockwerk', w.stockwerk, E.STOCKWERK);
      if (w.wurzel !== undefined) {
        if (!obj(w.wurzel)) err(at + '.wurzel', 'Objekt erwartet');
        else {
          if (w.wurzel.tiefe_m !== undefined) zahl(at + '.wurzel.tiefe_m', w.wurzel.tiefe_m, 0, 12);
          if (w.wurzel.form !== undefined) eins(at + '.wurzel.form', w.wurzel.form, E.WURZEL);
        }
      }
      if (w.zehrt !== undefined) {
        zahl(at + '.zehrt', w.zehrt, 0, 3);
        if (num(w.zehrt) && !Number.isInteger(w.zehrt)) err(at + '.zehrt', '0, 1, 2 oder 3 erwartet');
      }
      if (w.gibt !== undefined) {
        const g = w.gibt;
        if (!obj(g)) err(at + '.gibt', 'Objekt erwartet');
        else {
          if (g.stickstoff_g_m2 !== undefined) zahl(at + '.gibt.stickstoff_g_m2', g.stickstoff_g_m2, 0, 40);
          if (g.mulch_kg !== undefined) zahl(at + '.gibt.mulch_kg', g.mulch_kg, 0, 500);
          if (g.laub !== undefined) eins(at + '.gibt.laub', g.laub, E.LAUB);
          unbekannt(at + '.gibt', g, new Set(['stickstoff_g_m2', 'mulch_kg', 'tiefwurzler', 'laub', 'humus', 'satz']));
        }
      }
      if (w.licht !== undefined) {
        const l = w.licht;
        if (!obj(l)) err(at + '.licht', 'Objekt erwartet');
        else {
          if (l.braucht_h !== undefined) bereich(at + '.licht.braucht_h', l.braucht_h, 0, 17);
          if (l.vertraegt_schatten !== undefined) zahl(at + '.licht.vertraegt_schatten', l.vertraegt_schatten, 0, 3);
          if (l.wirft !== undefined) zahl(at + '.licht.wirft', l.wirft, 0, 1);
        }
      }
      if (w.wasser !== undefined) zahl(at + '.wasser', w.wasser, 1, 5);
      if (w.wind !== undefined) eins(at + '.wind', w.wind, E.WIND);
      if (w.hemmt !== undefined) {
        if (!Array.isArray(w.hemmt)) err(at + '.hemmt', 'Liste erwartet');
        else w.hemmt.forEach((x, i) => wen(`${at}.hemmt[${i}]`, x));
        if (Array.isArray(w.hemmt) && w.hemmt.length && !txt(w.grund))
          err(at + '.grund', 'wer andere hemmt, braucht einen Grund');
      }
      if (w.bienen !== undefined) {
        if (!obj(w.bienen)) err(at + '.bienen', 'Objekt erwartet');
        else
          for (const k of ['pollen', 'nektar'])
            if (w.bienen[k] !== undefined) zahl(`${at}.bienen.${k}`, w.bienen[k], 0, 4);
      }
      if (w.voegel !== undefined && w.voegel !== null) {
        if (!obj(w.voegel)) err(at + '.voegel', 'Objekt erwartet');
        else if (w.voegel.futter !== undefined && (!Array.isArray(w.voegel.futter) || w.voegel.futter.length))
          monate(at + '.voegel.futter', w.voegel.futter);
      }
      for (const [i, s] of (Array.isArray(w.isst) ? w.isst : []).entries()) {
        const q = `${at}.isst[${i}]`;
        if (!obj(s)) {
          err(q, 'Objekt erwartet');
          continue;
        }
        unbekannt(q, s, ISST_FELDER);
        if (!txt(s.teil)) err(q + '.teil', 'Text erwartet (was man isst: Nüsse, Blätter …)');
        if (s.kg_reif === undefined) warn(q + '.kg_reif', 'fehlt – zählt nicht als Essen');
        else bereich(q + '.kg_reif', s.kg_reif, 0, 500);
        if (s.essbar !== undefined) zahl(q + '.essbar', s.essbar, 0.02, 1);
        if (s.ab_jahr !== undefined) zahl(q + '.ab_jahr', s.ab_jahr, 0, 40);
        monate(q + '.monate', s.monate);
        if (s.kcal_100g === undefined) warn(q + '.kcal_100g', 'fehlt');
        else zahl(q + '.kcal_100g', s.kcal_100g, 5, 900);
        if (s.eiweiss_100g !== undefined) zahl(q + '.eiweiss_100g', s.eiweiss_100g, 0, 45);
        if (s.vitc_mg !== undefined) zahl(q + '.vitc_mg', s.vitc_mg, 0, 2500);
        // grams of protein hold four kcal each: more of it than the whole has cannot be
        if (num(s.eiweiss_100g) && num(s.kcal_100g) && s.eiweiss_100g * 4 > s.kcal_100g * 1.3)
          err(q, `${s.eiweiss_100g} g Eiweiß passen nicht zu ${s.kcal_100g} kcal`);
        if (s.lagert_monate !== undefined) zahl(q + '.lagert_monate', s.lagert_monate, 0, 36);
        if (
          s.wie !== undefined &&
          !String(s.wie)
            .split(/[ ,|/]+/)
            .every(x => E.WIE.includes(x))
        )
          err(q + '.wie', `${JSON.stringify(s.wie)}: erwartet ${E.WIE.join(' | ')}`);
        if (s.kcal_100g > 450 && s.essbar === undefined && /nuss|nüsse|kern/i.test(s.teil || ''))
          warn(q + '.essbar', 'Nüsse mit oder ohne Schale? Ohne „essbar“ zählt das ganze Gewicht');
      }
      if (w.isst !== undefined && !Array.isArray(w.isst)) err(at + '.isst', 'Liste erwartet');
      if (w.arbeit_min_jahr !== undefined) {
        const a = w.arbeit_min_jahr;
        if (!Array.isArray(a) || a.length !== 2 || !a.every(num) || a.some(v => v < 0 || v > 3000))
          err(at + '.arbeit_min_jahr', '[jung, reif] in Minuten erwartet');
      }
      if (w.bleibt_jahre !== undefined) zahl(at + '.bleibt_jahre', w.bleibt_jahre, 0, 1000);
      quellen(at + '.quellen', w.quellen, true);
    }
    // ---------------- who acts on whom ----------------
    if (json.beziehungen !== undefined && !Array.isArray(json.beziehungen)) err('beziehungen', 'Liste erwartet');
    (Array.isArray(json.beziehungen) ? json.beziehungen : []).forEach((b, i) => {
      const at = `beziehungen[${i}${obj(b) ? ' ' + b.a + ' → ' + b.b : ''}]`;
      if (!obj(b)) return err(at, 'Objekt erwartet');
      unbekannt(at, b, B_FELDER);
      wen(at + '.a', b.a);
      wen(at + '.b', b.b);
      eins(at + '.wirkung', b.wirkung, E.WIRKUNG);
      eins(at + '.wodurch', b.wodurch, E.WODURCH);
      eins(at + '.beleg', b.beleg, E.BELEG);
      if (b.radius_m !== undefined && b.radius_m !== null) zahl(at + '.radius_m', b.radius_m, 0, 500);
      if (!txt(b.satz) || !/[.!]$/.test(b.satz.trim())) err(at + '.satz', 'ein ganzer Satz mit Punkt erwartet');
      quellen(at + '.quellen', b.quellen, b.beleg === 'gut');
    });
    // ---------------- the animals ----------------
    if (json.tiere !== undefined && !obj(json.tiere)) err('tiere', 'Objekt erwartet');
    for (const [id, t] of Object.entries(obj(json.tiere) ? json.tiere : {})) {
      const at = 'tiere.' + id;
      if (!obj(t)) {
        err(at, 'Objekt erwartet');
        continue;
      }
      unbekannt(at, t, T_FELDER);
      if (!txt(t.name)) err(at + '.name', 'Text erwartet');
      if (!obj(t.braucht)) err(at + '.braucht', 'Objekt erwartet');
      else
        for (const [k, L] of [
          ['nahrung', E.NAHRUNG],
          ['wohnung', E.WOHNUNG],
        ]) {
          const v = t.braucht[k];
          if (v === undefined) continue;
          if (!Array.isArray(v)) {
            err(`${at}.braucht.${k}`, 'Liste erwartet');
            continue;
          }
          for (const x of v.flat())
            if (typeof x === 'string' && x.startsWith('pflanze:')) wen(`${at}.braucht.${k}`, x.slice(8));
            else if (!L.includes(x)) err(`${at}.braucht.${k}`, JSON.stringify(x) + ' ist keiner von ' + L.join(' | '));
        }
      if (t.monate !== undefined) monate(at + '.monate', t.monate);
    }
    if (json.boden !== undefined && obj(json.boden) && json.boden.stickstoff_g_m2 !== undefined)
      zahl('boden.stickstoff_g_m2', json.boden.stickstoff_g_m2, 0, 40);
    for (const k of Object.keys(json))
      if (
        !['version', 'stand', '_hinweis', 'quellen', 'arten', 'beziehungen', 'tiere', 'boden', 'warnungen'].includes(k)
      )
        warn(k, 'unbekanntes Feld');
    return fertig();
  }
  return { ENUM: E, pruefe, trifft };
})();
