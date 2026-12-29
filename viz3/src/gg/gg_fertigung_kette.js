// ===================== natur-fertigung 13: the sheet's first page – minutes per board, where it jams, the five stages (GGFKETTE) =====================
// Falko, 23.12.2026: „… wie können Stirnholzbretter möglichst automatisiert hergestellt werden“. One number first: how much work a board still is. Under it one
// sentence where it jams, a row of bars (how many boards a day every part of the chain lets through; the line is what comes out at the end), then the
// things one can do: watch, set up – and, step by step, what makes it better with the machines that are there, then with new ones (gg/gg_fertigung_treppe.js). Everything
// else is folded away.
//   GGFKETTE.Z                what is chosen, kept in this browser: { stufe, wege, hat, stunden, satz, liter, laden, zahlen, plan, B }
//   GGFKETTE.html()           the page        .klick(e) .eingabe(e)   → true when the page has to be drawn anew        .rechnung()   the reckoning (FABLAUF)
import { SAVE } from '../core/save.js';
import { FBRETT } from '../fert/fert_brett.js';
import { FABLAUF as A } from '../fert/fert_ablauf.js';
import { FBLOCK } from '../fert/fert_block.js';
import { FPRESSE } from '../fert/fert_presse.js';
import { FPLATTE } from '../fert/fert_platten.js';
import { GGFDRUCK } from './gg_fertigung_druck.js';
import { GGFSTROM } from './gg_fertigung_strom.js'; // feat/natur-werkstrom
import { FSTROM } from '../fert/fert_strom.js';
import { GGFTREPPE } from './gg_fertigung_treppe.js';
import { FMESSEN } from '../fert/fert_messen.js';
export const GGFKETTE = (() => {
  const { max, min, round, floor, ceil, abs } = Math;
  const KEY = 'pav-fertigung-v1',
    obj = v => !!v && typeof v === 'object' && !Array.isArray(v),
    safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        console.warn('fertigung', e);
        return d;
      }
    };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const de = (v, n = 0) => v.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: n });
  const eur = ([a, b]) => (round(a) === round(b) ? `${de(round(a))} €` : `${de(rund(a))}–${de(rund(b))} €`);
  const rund = v => (v >= 2000 ? round(v / 100) * 100 : v >= 100 ? round(v / 10) * 10 : round(v));
  // ---------------------------------------------------------------- what is kept ----------------------------------------------------------------
  const STD = {
    v: 1,
    seit: 2, // (since V29b the sheet opens with the way they really work; „mit Fräse“ was only the first thing one saw)
    stufe: 'heute',
    wege: null,
    hat: [], // what they have by now: [{ id, am }] – today is reckoned with it (gg/gg_fertigung_treppe.js)
    stunden: A.VOR.stunden,
    satz: A.VOR.satz,
    liter: A.VOR.liter, // € for a litre of petrol: the machines run on a generator
    platte: 'heute', // V58: 'ganz': the block is glued of whole panels, whatever stage is chosen
    laden: FPLATTE.LADEN[0].id, // where the panels come from
    zahlen: {},
    plan: null, // so many times as long as reckoned it takes them to grind the blanks of a block level
    tempo: {}, // the same for every other step they have timed: { saegen: 1.2 }
    gut: null, // the share of a block's boards that are good in the end, as they have counted them
    reicht: {}, // how long glue, oil, belts, discs, the saw's band and petrol last them: { leim: 2 }, for the middle board (fert/fert_messen.js)
    bloecke: [], // the blocks they have timed: { am, l, b, h, n boards, m minutes a board }
    B: null,
    bedarf: { klein: 0, mittel: 20, gross: 0 }, // so many boards one wants to make: the shopping list of the block
    messen: 'tippen', // how the router learns the size of a blank: typed in at the stop, or 'taster': the radio probe
    steht: null,
  };
  // (a way that has another name since: with one place on the router's table there is no „two places“ any more)
  const NEU = {
    platten: { lang: 'einzeln' },
    wenden: { zwei: 'anschlag' },
    format: { doppel: 'cnc' },
    leimen: { drei: 'zwingen', neun: 'geraet' },
  };
  function sauber(v) {
    const Z = Object.assign({}, STD, { zahlen: {}, hat: [], tempo: {}, reicht: {}, bloecke: [] });
    if (!obj(v) || v.v !== 1) return Z;
    if ((v.seit >= 2 || v.stufe !== 'halb') && (A.stufeVon(v.stufe) || v.stufe === 'eigen')) Z.stufe = v.stufe;
    if (obj(v.wege)) {
      Z.wege = {};
      for (const s of A.SCHRITTE) {
        const k = (NEU[s.id] || {})[v.wege[s.id]] || v.wege[s.id];
        if (s.wege.some(w => w.k === k)) Z.wege[s.id] = k;
      }
      Z.wege.zugabe = [1.5, 2].includes(v.wege.zugabe) ? v.wege.zugabe : 3;
      Z.wege.platte = v.wege.platte === 'ganz' ? 'ganz' : 'heute';
    }
    Z.platte = v.platte === 'ganz' ? 'ganz' : 'heute';
    if (Z.stufe === 'eigen') Z.platte = (Z.wege && Z.wege.platte) || 'heute';
    if (Z.stufe === 'ganz') Object.assign(Z, { stufe: 'heute', platte: 'ganz' });
    if (Z.stufe === 'eigen' && !Z.wege) Z.stufe = 'halb';
    if (obj(v.dazu)) {
      const zahlOk = x => Number.isFinite(x) && x >= -30 && x <= 600,
        q = v.dazu;
      Z.dazu = {
        mehr: obj(q.mehr) ? Object.fromEntries(Object.entries(q.mehr).filter(([, x]) => zahlOk(x))) : {},
        klein: obj(q.klein) && zahlOk(q.klein.mal) && q.klein.mal >= 1 && zahlOk(q.klein.hand) ? { mal: q.klein.mal, hand: q.klein.hand } : null, // prettier-ignore
        zusehen: !!q.zusehen,
      };
    }
    const zahl = (x, a, b, d) => (Number.isFinite(+x) ? max(a, min(b, +x)) : d);
    Z.stunden = zahl(v.stunden, 1, 12, STD.stunden);
    Z.satz = zahl(v.satz, 0, 200, STD.satz);
    Z.liter = zahl(v.liter, 0.5, 4, STD.liter);
    Z.laden = FPLATTE.laden(v.laden).id;
    Z.hat = GGFTREPPE.sauber(v.hat);
    if (obj(v.zahlen))
      for (const [k, x] of Object.entries(v.zahlen).slice(0, 80))
        if (/^[a-z-]+\.[a-z]+\.[mawp]$/.test(k) && Number.isFinite(+x)) Z.zahlen[k] = max(0, min(20000, +x));
    Z.plan = v.plan > 0 ? zahl(v.plan, 0.05, 10, null) : null;
    if (obj(v.tempo))
      for (const s of A.SCHRITTE) if (v.tempo[s.id] > 0) Z.tempo[s.id] = zahl(v.tempo[s.id], 0.05, 20, 1);
    Z.gut = v.gut > 0 && v.gut < 1 ? zahl(v.gut, 0.2, 1, null) : null;
    Z.reicht = FMESSEN.reicht(v.reicht);
    if (Array.isArray(v.bloecke))
      Z.bloecke = v.bloecke
        .slice(-40)
        .filter(e => obj(e) && /^\d{4}-\d\d-\d\d$/.test(e.am) && [e.l, e.b, e.h, e.n, e.m].every(x => x > 0 && x < 1e4))
        .map(({ am, l, b, h, n, m }) => ({ am, l, b, h, n, m }));
    if (obj(v.B)) Z.B = FBRETT.ok(v.B);
    Z.bedarf = Object.assign({}, STD.bedarf);
    if (obj(v.bedarf)) for (const g of FBLOCK.GROESSEN) Z.bedarf[g.id] = round(zahl(v.bedarf[g.id], 0, 999, 0));
    if (v.messen === 'taster') Z.messen = 'taster';
    // what „Einrichten“ has set (gg_fertigung_platz.js looks whether it still stands)
    if (obj(v.steht) && Array.isArray(v.steht.keys))
      Z.steht = { stufe: String(v.steht.stufe), keys: v.steht.keys.slice(0, 30) };
    return Z;
  }
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, {
      owner: 'Fertigung: gewählte Stufe, eigene Zahlen, das Brett',
      kind: 'json',
      def: null,
      check: v => v === null || (obj(v) && v.v === 1),
    });
  const Z = sauber(safe(() => SAVE.get(KEY), null));
  if (!Z.B) Z.B = FBRETT.ok({});
  GGFTREPPE.setze({ Z });
  let spT = 0;
  function merke() {
    clearTimeout(spT);
    spT = setTimeout(() => safe(() => SAVE.set(KEY, Object.assign({}, Z)), 0), 250);
    alt = null;
  }
  // ---------------------------------------------------------------- the reckoning ----------------------------------------------------------------
  // (V47: the ideas are a stage of their own between the quicker one and the router, V50: so is the routing place one works by hand)
  const ALLE = () => [...A.STUFEN.slice(0, 2), ...A.NEBEN.filter(s => s !== A.GANZ), ...A.STUFEN.slice(2)];
  // V58 (Falko, 29.12.2026, 20:25: „… diese Vorgehensweise in allen Varianten … aber auch für große, kleine, mittlere Bretter“): the block of whole panels is a switch beside the stages,
  // it goes with each of them. JETZT: the stage by its name for the plans and tables – today with whole panels is the stage 'ganz'
  const mit = w => (Z.platte === 'ganz' ? A.mitPlatte(w, 'ganz') : w),
    jetzt = () => (Z.stufe === 'heute' && Z.platte === 'ganz' ? 'ganz' : Z.stufe),
    wege = () => A.passend(Z.stufe === 'eigen' ? Z.wege : mit(A.stufeVon(Z.stufe).wege));
  const E = w => ({
    // (V52: the makes chosen in the area „Werkstatt“ belong to one's own ways: gg/gg_werkbereich.js inKette)
    ...(Z.stufe === 'eigen' && (!w || w === Z.wege) ? Z.dazu : null),
    B: Z.B,
    mass: Z.messen,
    wege: w || wege(),
    stunden: Z.stunden,
    satz: Z.satz,
    liter: Z.liter,
    laden: Z.laden,
    zahlen: Z.zahlen,
    plan: Z.plan || 1,
    tempo: Z.tempo,
    gut: Z.gut || 1,
    reicht: Z.reicht,
  });
  // (the same board the same way is reckoned once: the tables ask for it again and again)
  const GERECHNET = new Map();
  function rech(e) {
    const k = JSON.stringify(e);
    if (!GERECHNET.has(k)) {
      if (GERECHNET.size > 80) GERECHNET.clear();
      GERECHNET.set(k, A.rechne(e));
    }
    return GERECHNET.get(k);
  }
  let alt = null;
  function rechnung() {
    if (alt) return alt;
    const J = A.rechne(E()),
      H = A.rechne(E(A.STUFEN[0].wege)),
      i = A.STUFEN.findIndex(s => s.id === Z.stufe),
      vor = A.NEBEN.some(s => s.id === Z.stufe) ? A.STUFEN[1] : i > 1 ? A.STUFEN[i - 1] : null,
      davor = vor ? A.rechne(E(mit(vor.wege))) : null;
    return (alt = {
      J,
      H,
      gegen: jetzt() === 'heute' ? null : A.lohnt(H, J, E()),
      davor: davor ? { name: vor.name, L: A.lohnt(davor, J, E()) } : null,
      allein: J.cnc ? A.allein(E()) : null,
    });
  }
  // ---------------------------------------------------------------- sentences ----------------------------------------------------------------
  const tagText = w =>
    w >= 1440
      ? `${de(w / 1440, 1)} ${w >= 2160 ? 'Tage' : 'Tag'}`
      : w >= 60
        ? `${de(w / 60, 1)} ${w >= 90 ? 'Stunden' : 'Stunde'}`
        : `${de(w)} Minuten`;
  const amTag = v => (v < 3 ? de(v, 1) : de(floor(v + 1e-9)));
  function klemmtSatz(J) {
    const k = J.klemmt,
      s = J.S[k.id];
    if (k.art === 'mensch') {
      const g = J.gruppen.slice().sort((a, b) => b.m - a.m);
      return [
        'Es klemmt an euren Händen.',
        `Die meiste Zeit kosten ${g[0].kurz} (${de(g[0].m)} Minuten) und ${g[1].kurz} (${de(g[1].m)}).`,
      ];
    }
    if (k.cnc) return ['Jetzt bremst die Fräse.', `Sie braucht ${de(J.cnc.min)} Minuten für ein Brett.`];
    if (k.art === 'platz') {
      const platz = k.p === 1 ? 'und es gibt nur einen Platz' : `Platz ist für ${de(k.p)}`,
        worte = {
          leimen: `Ein Block bleibt ${tagText(s.w)} unter Druck, daraus werden ${de(J.block.n)} Bretter.`,
          raeuchern: `Jedes Brett liegt ${tagText(s.w)} in der Kiste, ${platz}.`,
          oelen: `Jedes Brett steht ${tagText(s.w)} zum Trocknen, ${platz}.`,
          waessern: `Jedes Brett trocknet ${tagText(s.w)}, ${platz}.`,
        };
      return [`Es klemmt ${A.BEI[k.id]}.`, worte[k.id] || ''];
    }
    return [`Es klemmt ${A.BEI[k.id]}.`, `${k.name} läuft den ganzen Tag.`];
  }
  // how the router spends the day meanwhile
  function fraeseSatz(J) {
    if (!J.cnc || J.klemmt.cnc) return '';
    const frei = 1 - (J.proTag * J.cnc.min) / (J.cnc.arm ? J.cnc.kap * J.cnc.min : J.T);
    if (frei < 0.12) return '';
    return `Die Fräse bremst nicht: Sie könnte ${amTag(J.cnc.kap)} am Tag${J.cnc.arm ? ', bis zehn Uhr abends mitgezählt' : ''}.`;
  }
  // … and why it does not lay in this board
  const NEIN = {
    schwer: 'Dieses Brett ist dem Greifarm zu schwer: Mit dem Greifer trägt er 7 kg.',
    lang: 'Dieses Brett ist zu lang für das Magazin, 53 cm sind das Meiste.',
    duenn: 'Dieses Brett ist dem Greifarm zu dünn: Seine Backen kämen an den Anschlag.',
  };
  const armSatz = J => (J.nein ? `${NEIN[J.nein]} Ihr legt es selbst ein.` : '');
  // ---------------------------------------------------------------- the page ----------------------------------------------------------------
  const F = { gruppe: null, schritt: null, tipp: null, kosten: 'groesse' };
  const ZEI = {
    warn: '<svg class="ff-ic" width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8 15 14H1z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 6.2v3.6M8 11.6v.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    winkel: '<i class="ff-wi" aria-hidden="true"></i>',
  };
  const ART = { hand: 'von Hand', hilfe: 'mit Vorrichtung', maschine: 'Maschine', auto: 'von selbst' };
  function kette(J) {
    const oben = max(12, min(30, J.proTag * 2.6, max(...J.gruppen.map(g => min(g.kap, 60))))),
      pos = v => min(100, (v / oben) * 100),
      eng = J.klemmt.art === 'mensch' ? 'hand' : (J.gruppen.find(g => g.ids.includes(J.klemmt.id)) || {}).id,
      zeile = (id, name, kap, m, titel) => {
        const e = id === eng,
          zu = kap > oben * 1.005;
        return `<${id === 'hand' ? 'div' : 'button type="button" aria-expanded="' + (F.gruppe === id) + '"'} class="ff-z${e ? ' eng' : ''}${F.gruppe === id ? ' auf' : ''}" data-gr="${id}" title="${esc(titel)}">
<span class="ff-n">${esc(name)}</span><span class="ff-bahn"><i style="width:${max(1.5, pos(kap)).toFixed(1)}%"${zu ? ' class="mehr"' : ''}></i></span><span class="ff-k">${amTag(kap)}</span><span class="ff-m">${m == null ? '' : m < 0.95 ? '–' : de(m)}</span></${id === 'hand' ? 'div' : 'button'}>`;
      };
    let h = `<div class="ff-kette" style="--ff-t:${pos(J.proTag).toFixed(1)}%"><div class="ff-kopf"><span></span><span>Bretter am Tag</span><span class="ff-m">Minuten Arbeit</span></div>`;
    h += zeile(
      'hand',
      'Eure Hände',
      J.grenzen.find(g => g.art === 'mensch').kap,
      J.m,
      'Alle Handgriffe zusammen, mit dem Einrichten der Maschinen'
    );
    for (const g of J.gruppen) {
      h += zeile(g.id, g.name, g.kap, g.m, `${g.name}: am engsten ist ${g.von.name}, ${amTag(g.kap)} am Tag`);
      if (F.gruppe === g.id) h += schritte(J, g);
    }
    return h + '</div>';
  }
  const wort = z => {
    const t = [];
    const m = z.m + (z.e || 0); // (with its share of setting up)
    if (m >= 0.05) t.push(`${de(m, m < 10 ? 1 : 0)} min Arbeit`);
    if (z.a >= 0.05) t.push(`${de(z.a, z.a < 10 ? 1 : 0)} min Maschine`);
    if (z.w) t.push(`${tagText(z.w)} warten${z.p ? `, ${de(z.p)} ${z.p === 1 ? 'Platz' : 'Plätze'}` : ''}`);
    return t.join(' · ') || 'läuft mit';
  };
  function schritte(J, g) {
    return `<div class="ff-schritte">${g.ids
      .map(id => {
        const z = J.S[id],
          s = A.SCHRITTE.find(q => q.id === id),
          auf = F.schritt === id;
        return `<div class="ff-s${auf ? ' auf' : ''}"><button type="button" class="ff-sk" data-schritt="${id}" aria-expanded="${auf}"><b>${esc(z.name)}</b><span>${esc(z.W.n)}</span><small>${wort(z)}</small></button>${
          auf ? wegeHtml(J, s, z) : ''
        }</div>`;
      })
      .join('')}</div>`;
  }
  function wegeHtml(J, s, z) {
    const zeile = w => {
      const an = w.k === z.weg,
        L = w.mit.map(([typ, o]) => A.masch(typ).technik(o).preis),
        p = L.reduce((q, e) => [q[0] + e[0], q[1] + e[1]], w.eur.slice()),
        t = an
          ? wort(z)
          : wort(
              A.je(
                s,
                w,
                Object.assign({}, J.B, { mehr: J.block.mehr, plan: Z.plan || 1, tempo: Z.tempo, laden: Z.laden })
              )
            );
      return `<label class="ff-w${an ? ' an' : ''}"><input type="radio" name="ff-${s.id}" value="${w.k}" data-weg="${s.id}"${an ? ' checked' : ''}><span><b>${esc(w.n)}</b>${w.neu ? `<em>${w.neu}</em>` : ''}<small>${ART[w.art]} · ${w.cnc ? 'im Programm der Fräse' : t}${p[1] ? ` · ${eur(p)}` : ''}</small>${an ? `<small class="ff-f">Aufpassen: ${esc(w.f)}</small>` : ''}</span></label>`;
    };
    const W = z.W,
      feld = (f, name, v, eh, teil = 1) =>
        `<label>${name}<input type="number" min="0" step="any" inputmode="decimal" value="${String(round((v / teil) * 10) / 10)}" data-zahl="${A.schluessel(s.id, W.k, f)}" data-teil="${teil}"><span>${eh}</span></label>`;
    const eigen = Object.keys(Z.zahlen).some(k => k.startsWith(`${s.id}.${W.k}.`));
    return `<div class="ff-wege"><p class="gg-leise">${esc(s.satz.replace(/^./, c => c.toUpperCase()))}.</p>${s.wege.map(zeile).join('')}${
      W.cnc
        ? ''
        : `<div class="ff-eigen"><span>Bei euch:</span>${feld('m', 'Arbeit', z.m + z.e, 'min')}${W.a ? feld('a', 'Maschine', z.a, 'min') : ''}${W.w ? feld('w', 'Warten', z.w, 'Std.', 60) + feld('p', 'Plätze', z.p, '') : ''}${eigen ? `<button type="button" class="ff-link" data-akt="zahl-weg" data-id="${s.id}.${W.k}.">zurücksetzen</button>` : ''}</div>`
    }</div>`;
  }
  // V28: the block the board comes from, and what one has to buy for so many of every size; V33: whole panels of a real shop, with their delivery (Falko, 24.12.2026, 16:22: „Die
  // solltest du sozusagen bei der Kostenkalkulation mit berücksichtigen“)
  // (nothing to choose once whole panels are what they do every day)
  function platten(J) {
    if (A.STUFEN[0].wege.platte === 'ganz') return '';
    const P = J.block,
      T = P.teil,
      cm = v => de(v / 10, 1),
      satz = !T
        ? 'Geteilt wird nichts.'
        : T.k > 1
          ? 'Jede Scheibe gibt zwei Bretter.'
          : `Jede Scheibe wird bei ${cm(T.saege)} cm durchgesägt, aus je ${ZAHL[T.je]} Streifen wird noch ein Brett.`;
    return `<div class="ff-platte"><span>Der Block</span><div class="ff-laden" role="group" aria-label="Woraus der Block wird">${[
      ['heute', 'Wie heute'],
      ['ganz', 'Ganze Platten'],
    ]
      .map(([k, n]) => `<button type="button" data-platte="${k}" aria-pressed="${k === Z.platte}">${n}</button>`)
      .join('')}</div></div>${Z.platte === 'ganz' ? `<p class="gg-leise">${P.platten} Platten ${cm(P.l)} × ${cm(P.w)} cm, wie sie im Laden stehen: vorher wird nichts gesägt. ${satz} ${P.n} Bretter aus einem Block. Gerechnet, noch nicht ausprobiert.</p>` : ''}`; // prettier-ignore
  }
  const ZAHL = ['', 'einem', 'zwei', 'drei', 'vier', 'fünf', 'sechs'];
  const geldst = v => v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // … and what becomes of a slice that is longer than the board
  function teile(P, zeile, cm) {
    const T = P.teil,
      halb = P.haelften && /^(zwingen|rahmen)$/.test(wege().leimen) ? zeile('Verleimt', `erst ${P.haelften} Lagen, eine Stunde Pause, dann ${P.platten - P.haelften} darauf`) : ''; // prettier-ignore
    if (!T) return halb;
    if (T.k > 1) return halb + zeile(`${P.scheiben} Scheiben`, `jede gibt ${T.k === 2 ? 'zwei' : T.k} Bretter von ${cm(T.saege)} cm`); // prettier-ignore
    return `${halb}${zeile(`${P.scheiben} Scheiben`, `bei ${cm(T.saege)} cm durchgesägt`)}${zeile(`${P.scheiben} Streifen`, `${cm(T.streif)} cm breit, je ${ZAHL[T.je]} geben ein Brett`)}${T.rest > 1 ? zeile('Bleibt übrig', `${T.rest} Streifen, zusammengeleimt rund ${cm(T.brett)} × ${cm(P.t)} cm`) : ''}`; // prettier-ignore
  }
  function block(J) {
    const P = J.block,
      K = P.kauf,
      cm = v => de(v / 10, 1),
      m = q => (q.l >= 1000 ? `${geldst(q.l / 1000)} m` : cm(q.l)) + ` × ${cm(q.b)} cm`, // a panel's length and breadth
      L = FBLOCK.GROESSEN.map(g => ({ B: FBLOCK.brett(g, wege()), n: Z.bedarf[g.id] || 0 })),
      o = laden => ({ klotz: P.klotz, mehr: P.mehr, laden }),
      Q = FBLOCK.bedarf(L, o(Z.laden)),
      S = FPLATTE.laden(Z.laden),
      zeile = (n, t) => `<tr><td>${n}</td><td>${t}</td></tr>`,
      lang = Math.ceil(P.platten / K.stueck),
      wahl = FBLOCK.GROESSEN.map(
        g =>
          `<label>${g.name}<input type="number" min="0" max="999" step="1" inputmode="numeric" value="${Z.bedarf[g.id] || 0}" data-bedarf="${g.id}"><span>${g.nenn}</span></label>`
      ).join('');
    let kauf = '';
    if (Q.zeilen.length) {
      const X = Q.kauf,
        eimer = max(1, ceil(Q.fuge / A.MITTE.fuge / J.reicht.leim - 0.05)), // whole buckets, as long as they last
        leim = eimer * A.EIMER,
        gibt = Q.zeilen.reduce((n, z) => n + z.gibt, 0),
        alles = X.eur + leim,
        bloecke = Q.zeilen.reduce((n, z) => n + z.bloecke, 0),
        andere = FPLATTE.LADEN.filter(q => q.id !== S.id).map(q => {
          const V = FBLOCK.bedarf(L, o(q.id)),
            n = V.zeilen.reduce((k, z) => k + z.gibt, 0);
          return `Bei ${q.name} kostet das Holz ${de(V.kauf.eur)} € für ${n} Bretter, je Brett ${geldst(V.kauf.eur / n)} statt ${geldst(X.eur / gibt)} €.`;
        });
      kauf = `<table class="ff-tab"><tbody>${Q.zeilen.map(z => zeile(`${z.bloecke} ${z.bloecke === 1 ? 'Block' : 'Blöcke'} ${z.B.name}`, `gibt ${z.gibt}${z.uebrig ? `, ${z.uebrig} auf Vorrat` : ''}`)).join('')}${X.zeilen
        .map(z =>
          zeile(
            `${z.n} Platten ${m(z.P)}${z.W.stueck > 1 ? `<small>je ${z.W.stueck} Stücke${z.uebrig ? `, ${z.uebrig} ${z.uebrig === 1 ? 'bleibt' : 'bleiben'} übrig` : ''}</small>` : ''}`,
            `${geldst(z.eur)} €`
          )
        )
        .join(
          ''
        )}${zeile('Lieferung', X.lieferung ? `${geldst(X.lieferung)} €` : S.zuschnitt ? 'selbst holen' : 'frei')}${zeile(`${eimer} Eimer Leim zu 5 kg`, `${geldst(leim)} €`)}<tr class="sum"><td>Zusammen</td><td>${geldst(alles)} €</td></tr><tr><td>Je Brett</td><td>${geldst(alles / gibt)} €</td></tr></tbody></table>
<p>${andere.join(' ')}${X.lieferung && bloecke < 3 ? ` Die Lieferung kostet immer gleich viel: Auf ${gibt} Bretter verteilt sind es ${geldst(X.lieferung / gibt)} € je Brett, auf drei Blöcke nur noch ${geldst((X.lieferung * bloecke) / 3 / gibt)} €.` : ''}</p>`;
    }
    return `<div class="ff-laden" role="group" aria-label="Wo ihr die Platten kauft">${FPLATTE.LADEN.map(q => `<button type="button" data-laden="${q.id}" aria-pressed="${q.id === S.id}">${esc(q.name)}</button>`).join('')}</div>
<p class="gg-leise">${esc(S.wie)}</p>
<table class="ff-tab"><tbody>${zeile(`${P.platten} Platten`, `${cm(P.w)} × ${cm(P.l)} × 1,8 cm`)}${K.stueck > 1 ? zeile(`aus ${lang} großen`, `${m(K.P)}, je ${K.stueck} Stücke`) : ''}${zeile('Block', `${cm(P.w)} × ${cm(P.t)} cm, ${cm(P.l)} hoch, ${de(P.kilo)} kg`)}${zeile('Leim', `${de(P.leim)} g in ${P.fugen} Fugen, 4 Stunden pressen`)}${zeile('Sägen', `oben 1 cm weg, dann alle ${cm(P.hub)} cm`)}${teile(P, zeile, cm)}${zeile(`${P.n} Rohlinge`, `${cm(P.dicke)} cm dick, ${cm(P.rest)} cm bleiben übrig`)}${zeile('Eiche je Brett', `${geldst(P.preis / P.n)} €`)}</tbody></table>
${K.teile > 1 ? `<p>${cm(P.w)} cm breit gibt es sie nur lang, also in ${K.teile === 3 ? 'drei' : 'zwei'} Stücken. Der Block wird ${cm(P.l)} cm hoch statt 80 und gibt ${P.n} Bretter.${S.zuschnitt ? '' : ` Das Teilen dauert rund ${round((lang * K.schnitte * 2 + 5) / 5) * 5} Minuten.`}</p>` : ''}
<p class="gg-leise">So breit wie die Platte bleibt das Brett nicht: Besäumen kostet rundum mindestens 1 mm. ${J.B.holz === 'raeucher' ? ` Durch und durch dunkel ist es nach etwa ${de(FBLOCK.durch(J.B.h))} Stunden in der Kiste (angenommen).` : ''}</p>
<h5>So viele Bretter brauche ich</h5><div class="ff-eigen ff-bedarf">${wahl}</div>
${kauf}`;
  }
  // how the block is pressed so that every joint holds (Falko, 24.12.2026, 11:30 and 12:15: „Wir nutzen nur Schraubzwingen bisher und eben sowas wie seitliche kleine
  // Mini-Balken … wenn dir was anderes einfällt, was sehr kostengünstig und einfach ist und praktisch, dann gib das gerne als Option mit“)
  function presse(J) {
    const P = J.block,
      Q = P.presse,
      a = FPRESSE.spanne(P.w, P.t, 'rahmen', P.l),
      v = FPRESSE.spanne(P.w, P.t, 'laengs', P.l),
      z = FPRESSE.spanne(P.w, P.t, 'heute', P.l),
      n = FPRESSE.zwingen(P.w, P.l),
      H = FPRESSE.LAENGS,
      je = { 2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs' }[round(P.w / H.breit)],
      zu = q => `${de(q.min, 1)} bis ${de(q.max, 1)}`,
      bild = (art, name, satz) =>
        `<figure>${GGFDRUCK.bild(P.w, P.t, art, P.l)}<figcaption><b>${name}</b>${satz}</figcaption></figure>`;
    return `<p>Der Leim hält, wenn jede Fuge überall gedrückt wird: 0,3 bis 0,5 N/mm² bei Hartholz. So kommt es in der äußersten Fuge an:</p>
<div class="ff-druck">${bild('heute', 'Kleine Balken', zu(z))}${bild('laengs', 'Hölzer längs', zu(v))}${bild('rahmen', 'Pressrahmen', zu(a))}</div>
<p>Kleine Balken biegen sich unter den Zwingen: Am Rand drückt es, in der Mitte und zwischen den Balken kommt nichts an. Das hilft:</p>
<ol class="ff-folge"><li><b>Hölzer längs, rund ${de(H.eur)} €:</b> Kanthölzer 10 × 8 cm, 80 cm lang, dicht an dicht auf den Stapel und darunter, hier je ${je}. Eure kleinen Balken quer darüber, die Zwingen ${de(FPRESSE.hinein(P.w) / 10)} cm weit hineingeschoben, an ein Viertel der Breite.</li><li><b>Genug Zwingen:</b> ${n <= 10 ? 'Für dieses Brett reichen zehn.' : `Für diesen Block ${n}, jede drückt mit rund 6.000 Newton. Mit zehn kommt nur die Hälfte an.`}</li><li><b>Pressrahmen, rund ${de(FPRESSE.eur)} €:</b> Gewindestangen statt Zwingen, eine zieht so stark wie zwei bis drei Zwingen. Er passt für alle drei Bretter.</li></ol>
<h5>So geht der Rahmen</h5>
<ol class="ff-folge"><li>Druckplatten mit Paketband abkleben, sonst leimen sie mit fest. Den Anschlag hinten und an der Stirnseite anschrauben.</li><li>Zu zweit leimen, einer rollt, einer legt. Der Leim bleibt höchstens zehn Minuten offen.</li><li>Platte, Längshölzer und Balken auflegen: die Längshölzer mit ihrer Mitte ${de((P.w * (0.5 - FPRESSE.M.q)) / 10)} cm vom Rand, die Balken alle 15,5 cm. Stangen von der Seite in die Schlitze, Muttern von Hand.</li><li>Vorn zwei Leisten mit Keilen gegen die Stangen.</li><li>Von der Mitte nach außen anziehen, in drei Runden, zuletzt mit <b>${Q.nm} Newtonmetern</b>: so viele, wie die Platte Zentimeter breit ist. Gewinde vorher fetten, sonst kommt weniger an.</li><li>Nach fünf Minuten nachziehen.</li></ol>
<table class="ff-tab ff-teile"><tbody>${FPRESSE.TEILE.map(t => `<tr><td>${t.n} ${t.was}<small>${t.mass}</small></td><td>${de(t.eur)} €</td></tr>`).join('')}<tr class="sum"><td>Zusammen</td><td>rund ${de(FPRESSE.eur)} €</td></tr></tbody></table>
<p class="gg-leise">Dazu ein Drehmomentschlüssel bis 60 Newtonmeter mit 24er Nuss. Preise aus Baumärkten vom 24.12.2026, Längshölzer und Muttern geschätzt. Der Druck ist gerechnet (Eiche quer zur Faser mit 1000 N/mm² angenommen), nicht gemessen.</p>`;
  }
  // ---- what would make it quicker: a switch for each, what it brings, one sentence how ----
  // the numbers of this block, put into the words of a step: {n} its boards, {s} its cuts on the table saw, {r} centimetres left over, {q} how many side by side under the drum
  function fuelle(s) {
    const B = Z.B,
      P = (s.J || rechnung().J).block,
      m = s.J && s.wege.zugabe ? P.n - A.rechne(E(Object.assign({}, s.alle, { zugabe: 3 }))).block.n : 0;
    return s.wie
      .replace('{mehr}', m > 0 ? ` Dazu gibt der Block ${m === 1 ? 'ein Brett' : `${m} Bretter`} mehr.` : '')
      .replace('{n}', P.n)
      .replace('{s}', P.n * 4)
      .replace('{r}', de(P.uebrig / 10))
      .replace('{q}', { 2: 'zwei', 3: 'drei', 4: 'vier' }[floor(640 / min(B.b, B.l))] || 'eins');
  }
  // (so many boards lie somewhere to dry at once, the way they do it today)
  const trocken = () => ['oelen', 'waessern'].map(id => A.schluessel(id, A.STUFEN[0].wege[id], 'p'));
  const gemessen = () => {
    const L = FMESSEN.zeilen(E()),
      n = L.filter(z => z.eigen != null).length;
    if (n) return `${n} von ${L.length} Schritten`;
    return Object.keys(Z.reicht).length ? 'mit euren Mengen' : 'noch alles geschätzt';
  };
  // V35: how long it really takes them, step by step for a whole block (fert/fert_messen.js); empty is as estimated
  function messen({ block }) {
    const L = FMESSEN.zeilen(E()),
      platz = Z.zahlen[trocken()[0]],
      gut = Z.gut ? round(Z.gut * block.n) : '',
      eigen = L.some(z => z.eigen != null),
      selbst = Object.keys(Z.reicht).length > 0,
      { std } = FMESSEN;
    return `<p>Stoppt beim nächsten Block mit und tragt ein, was ihr wirklich braucht: alle Minuten zusammen, für den ganzen Block. Alles hier rechnet dann damit.</p>
<table class="ff-tab ff-mess"><thead><tr><th>${block.n} Bretter</th><th>geschätzt</th><th>bei euch</th></tr></thead><tbody>${L.map(
      z =>
        `<tr><td>${esc(z.name)}</td><td>${de(z.min)} min</td><td><input type="number" min="0" step="any" inputmode="decimal" aria-label="${esc(z.name)}, Minuten für den Block" value="${z.eigen == null ? '' : round(z.eigen)}" data-mess="${z.id}"> min</td></tr>`
    ).join(
      ''
    )}<tr class="sum"><td>Zusammen</td><td>${std(L.reduce((n, z) => n + z.min, 0))}</td><td>${std(FMESSEN.summe(L))}</td></tr></tbody></table>
<div class="ff-eigen"><label>Gute Bretter aus einem Block<input type="number" min="1" max="${block.n}" step="1" inputmode="numeric" value="${gut}" placeholder="${block.n}" data-gut="1"><span>von ${block.n}</span></label></div>
<div class="ff-eigen"><label>Nach dem Ölen trocknen zugleich<input type="number" min="1" step="1" inputmode="numeric" value="${platz == null ? '' : platz}" placeholder="${block.n}" data-platz="1"><span>Bretter</span></label></div>
${verbrauch(block)}
<div class="ff-knoepfe"><button type="button" class="gg-btn sm" data-akt="messblatt">Blatt zum Mitnehmen drucken</button>${eigen ? '<button type="button" class="gg-btn sm" data-akt="block-merken">Diesen Block merken</button>' : ''}${platz != null || eigen || Z.gut || selbst ? '<button type="button" class="gg-btn sm" data-akt="messen-weg">Wieder schätzen</button>' : ''}</div>${bloecke()}`;
  }
  // V38 (Falko, 24.12.2026, 21:02: „… ist realistisch inkl. Kosten?“): what is used up on the way, in the numbers one sees in the shop – how long a bucket, a band, a pair of
  // belts lasts. An empty field takes the estimate that stands in it
  function verbrauch(block) {
    const L = FMESSEN.mengen(E()),
      leim = L[0],
      rein = (block.leim / 5000) * leim.wert, // so much of a bucket goes into the joints of all the blocks it lasts for
      zuviel = leim.eur * (1 - rein);
    return `<h5>Was ihr dabei verbraucht</h5><table class="ff-tab ff-mess ff-menge"><thead><tr><th></th><th>bei euch</th><th>je Brett</th></tr></thead><tbody>${L.map(
      z =>
        `<tr><td>${z.name}</td><td>${z.vor} <input type="number" min="0" step="any" inputmode="decimal" aria-label="${z.name} ${z.vor}, ${z.eh}" value="${z.eigen ? round(z.wert * 10 ** z.nk) / 10 ** z.nk : ''}" placeholder="${z.nk === 2 ? geldst(z.wert) : de(z.wert, z.nk)}" data-menge="${z.id}"> <span>${z.eh}</span></td><td>${geldst(z.eur)} €</td></tr>`
    ).join('')}</tbody></table>
<p class="gg-leise">Graue Zahlen sind geschätzt, Benzin nach einem Datenblatt, das meiste andere nach euren Einkäufen.${zuviel > 0.1 ? ` In die Fugen dieses Blocks passen nur ${de(block.leim)} g Leim: Der Eimer reichte für ${de(5000 / block.leim)} Blöcke, wenn nichts eintrocknet. Luftdicht und frostfrei gelagert spart das bis zu ${geldst(zuviel)} € je Brett.` : ''}</p>`;
  }
  // the blocks they have made so far, each with what it took a board: whether it really gets better, step by step
  function bloecke() {
    const L = Z.bloecke,
      cm = v => de(v / 10, 1);
    if (!L.length) return '';
    const q = L[L.length - 1],
      a = L.find(e => e !== q && e.l === q.l && e.b === q.b && e.h === q.h),
      d = a ? a.m - q.m : 0;
    return `<div class="ff-hat"><b>Eure Blöcke</b>${L.map(
      (e, i) =>
        `<span>${GGFTREPPE.tag(e.am)} ${e.n} Bretter ${cm(e.l)} × ${cm(e.b)}<small>${de(e.m)} min je Brett</small><button type="button" class="ff-link" data-akt="block-weg" data-nr="${i}">weg</button></span>`
    ).join(
      ''
    )}${a && abs(d) >= 0.5 ? `<span>${d > 0 ? `${de(d)} Minuten weniger je Brett als am Anfang.` : `${de(-d)} Minuten mehr je Brett als am Anfang.`}</span>` : ''}</div>`;
  }
  // V33: what one board costs, today and tomorrow side by side
  function spalten(J) {
    const L = ['heute', 'schnell', 'halb'].map(id => {
      const st = A.stufeVon(id);
      return { id, name: st.name, J: id === jetzt() ? J : rech(E(id === 'heute' ? st.wege : mit(st.wege))) };
    });
    // (a mixture of one's own, or a stage of the future: it takes the place of the quicker one, or of the router's)
    if (!L.some(q => q.id === jetzt())) {
      const st = A.stufeVon(jetzt());
      // (V50: the routing place worked by hand stands beside the big router it could save them)
      L[st && st !== A.PLATZ ? 2 : 1] = { id: jetzt(), name: st ? st.name : 'Eure Mischung', J };
    }
    for (const q of L) q.K = preis(q.id, q.J);
    return L;
  }
  // V37 (Falko, 24.12.2026, 20:04: „Rechne akkurat“): every item to the cent, and the sum is the sum of what one reads → { m, L: [{ id, name, eur, wie }], bar, arbeit, alles }.
  // Today it is the generator, or the battery they have by now; tomorrow what is chosen in the fold „Strom“ – a battery leaves to the petrol only what it is too weak for
  const cent = v => round(v * 100) / 100;
  function preis(id, J) {
    const L = A.posten(J),
      akku = GGFTREPPE.akku({ Z }),
      wahl = id !== 'heute' && GGFSTROM.Z.q !== 'benzin';
    if (wahl || akku) {
      const { eur, liter } = (wahl ? GGFSTROM.rechne(J) : FSTROM.rechne(J, akku)).rest;
      Object.assign(
        L.find(q => q.id === 'strom'),
        {
          eur,
          wie: liter < 0.005 ? 'Akku und Sonne, kein Benzin' : `${de(liter, 2)} Liter, der Rest kommt aus dem Akku`,
        }
      );
    }
    for (const q of L) q.eur = cent(q.eur);
    const bar = cent(L.reduce((n, q) => n + q.eur, 0)),
      arbeit = cent(J.kosten.arbeit);
    return { m: J.m, L, bar, arbeit, alles: cent(bar + arbeit) };
  }
  // V36 (Falko, 24.12.2026, 19:17: „Je Größe ist doch entscheidend“): the three sizes one under the other – and the one they have made up themselves, if it is none of them –,
  // each with what it costs in the same columns
  const anders = (q, x) => rech(Object.assign(E(q.J.wege), { B: Object.assign({}, Z.B, x) }));
  function groessen(S) {
    const B = Z.B,
      L = FBLOCK.GROESSEN.map(({ name, nenn, l, b, h }) => ({
        name,
        nenn,
        l,
        b,
        h,
        an: B.l === l && B.b === b && B.h === h,
      }));
    if (!L.some(g => g.an))
      L.push({ name: 'Eures', nenn: `${de(B.l / 10, 1)} × ${de(B.b / 10, 1)}`, l: B.l, b: B.b, h: B.h, an: true });
    for (const g of L) g.K = S.map(q => (g.an ? q.K : preis(q.id, anders(q, { l: g.l, b: g.b, h: g.h }))));
    return L;
  }
  // in front: what every size costs, today and tomorrow. A row is chosen with a click: everything else on the page is about that board
  function preise(J) {
    const S = spalten(J),
      an = i => (S[i].id === jetzt() ? ' class="an"' : '');
    return `<table class="ff-preise"><thead><tr><th><button type="button" class="ff-link" data-akt="kosten" title="Alle Posten einzeln">Kosten je Brett</button></th>${S.map((q, i) => `<th${an(i)}>${esc(q.name)}</th>`).join('')}</tr></thead><tbody>${groessen(
      S
    )
      .map(
        g =>
          `<tr${g.an ? ' class="an"' : ''}><th scope="row"><button type="button" data-br="nimm:${g.l}x${g.b}x${g.h}" aria-pressed="${g.an}"><b>${g.name}</b> ${g.nenn}</button></th>${g.K.map((k, i) => `<td${an(i)}>${geldst(k.alles)} €</td>`).join('')}</tr>`
      )
      .join(
        ''
      )}</tbody><tfoot><tr><td colspan="4">Mit eurer Zeit, ${de(Z.satz)} € die Stunde. <button type="button" class="ff-link" data-akt="satz">Ändern</button></td></tr></tfoot></table>`;
  }
  // what one can order on top of the plain board; the sheet of the shop has them apart as well
  const EXTRA = [
    ['Saftrille', { rille: true }, { rille: false }],
    ['Schweizer Kante', { unten: 'schweizer' }, { unten: 'fase' }],
    ['Räuchern', { holz: 'raeucher' }, { holz: 'eiche' }],
    ['Gravur, nur das Lasern', { gravur: 'x' }, { gravur: '' }],
  ];
  const POSTEN = ['eiche', 'lieferung', 'leim', 'schleif', 'schnitt', 'karton', 'set', 'strom'];
  // every item by itself: the three sizes the way chosen above, or the board chosen above on its way from today to the router. Under each name the sum behind the bold column
  function kostenTafel(J) {
    const S = spalten(J),
      nachStufe = F.kosten === 'stufe',
      i = max(
        0,
        S.findIndex(q => q.id === jetzt())
      ),
      gross = groessen(S),
      L = nachStufe
        ? S.map(q => ({ name: q.name, an: q.id === jetzt(), K: q.K, q, x: {} }))
        : gross.map(g => ({ name: g.name, an: g.an, K: g.K[i], q: S[i], x: { l: g.l, b: g.b, h: g.h } })),
      e = v => `${geldst(v)} €`,
      zeile = (name, fn, k = '') =>
        `<tr${k ? ` class="${k}"` : ''}><td>${name}</td>${L.map(q => `<td${q.an ? ' class="an"' : ''}>${fn(q.K, q)}</td>`).join('')}</tr>`,
      knopf = (k, t) =>
        `<button type="button" data-kosten="${k}" aria-pressed="${(k === 'stufe') === nachStufe}">${t}</button>`,
      kopf = t =>
        `<thead><tr><th>${t}</th>${L.map(q => `<th${q.an ? ' class="an"' : ''}>${esc(q.name)}</th>`).join('')}</tr></thead>`,
      an = (L.find(q => q.an) || L[0]).K,
      von = (K, id) => K.L.find(p => p.id === id),
      posten = POSTEN.filter(id => L.some(q => von(q.K, id))).map(id => {
        const p = von(an, id),
          name = (p || von(L.find(q => von(q.K, id)).K, id)).name;
        return zeile(`${name}<small>${esc(p ? p.wie : 'kurze Platten kommen frei Haus')}</small>`, K =>
          e((von(K, id) || { eur: 0 }).eur)
        );
      }),
      extra = EXTRA.filter(([, x]) => !(x.holz && !/^(eiche|raeucher)$/.test(Z.B.holz))).map(([name, mit, ohne]) =>
        zeile(name, (K, { q, x }) => {
          const [a, b] = [mit, ohne].map(v => preis(q.id, anders(q, Object.assign({}, x, v))).alles);
          return `${a - b < 0.005 ? '' : '+ '}${e(max(0, a - b))}`;
        })
      );
    return `<div class="ff-laden" role="group" aria-label="Kosten vergleichen">${knopf('groesse', 'Nach Größe')}${knopf('stufe', 'Heute und morgen')}</div>
<table class="ff-tab ff-kosten">${kopf(`${esc(nachStufe ? (gross.find(g => g.an) || {}).name : S[i].name)}, je Brett`)}<tbody>${posten.join('')}${zeile('Material und Benzin', K => e(K.bar), 'sum')}${zeile(
      `Eure Zeit<small>${de(an.m)} Minuten, ${de(Z.satz)} € die Stunde</small>`,
      K => e(K.arbeit)
    )}${zeile('Zusammen', K => e(K.alles), 'sum')}</tbody></table>
<table class="ff-tab ff-kosten">${kopf('Auf Wunsch dazu')}<tbody>${extra.join('')}</tbody></table>`;
  }
  function geld(R) {
    const { J, gegen, davor, allein } = R,
      oben = `${kostenTafel(J)}<p class="gg-leise">Die Preise sind von euren Bestellungen und aus dem Baumarkt (Dezember 2026). Geschätzt sind die Minuten und wie lange Leim, Öl, Bänder, Scheiben und Benzin reichen: <button type="button" class="ff-link" data-akt="zeiten">eure Zahlen eintragen</button>. Nicht dabei sind Versand und Gebühren, ${Z.gut ? '' : 'Ausschuss, '}Steuern und die Maschinen selbst. ${GGFSTROM.Z.q === 'benzin' ? '' : `Die Spalten rechts rechnen mit Akku und Sonne (${esc(GGFSTROM.rechne(J).Q.kurz)}), wie unter „Strom“ gewählt. `}${GGFTREPPE.akku({ Z }) ? '' : `Heute läuft der Stromerzeuger je Brett ${de(R.H.kraft.std * 60)} Minuten und braucht ${de(R.H.kraft.liter, 1)} Liter (angenommen).`}</p>`;
    if (!gegen) return oben;
    const nach = gegen.L.slice().sort((a, b) => b.eur[1] - a.eur[1]);
    return `${oben}<table class="ff-tab"><tbody>${nach
      .map(q => `<tr><td>${esc(q.name)}${q.n > 1 ? ` × ${q.n}` : ''}</td><td>${eur(q.eur)}</td></tr>`)
      .join('')}<tr class="sum"><td>Dazu zu kaufen</td><td>${eur(gegen.eur)}</td></tr></tbody></table>
<p>${gegen.ab ? `Je Brett bleiben ${de(gegen.minuten)} Minuten und bei ${de(Z.satz)} € die Stunde rund ${de(gegen.jeBrett)} € übrig. Bezahlt hat es sich nach <b>${de(rund(gegen.ab[0]))} bis ${de(rund(gegen.ab[1]))} Brettern</b>.` : 'Bei diesem Stundensatz rechnet es sich nicht.'}</p>${
      allein
        ? `<p>Davon die Fräse allein: ${eur(allein.eur)} mit Kompressor, Sauger, Funk-Taster und Fräsern. Sie spart ${de(allein.minuten)} Minuten je Brett${allein.ab ? ` und ist nach rund <b>${de(rund((allein.ab[0] + allein.ab[1]) / 2))} Brettern</b> bezahlt` : ', bei diesem Stundensatz bezahlt sie sich nicht'}.</p>`
        : ''
    }${
      davor && davor.L.ab
        ? `<p>Gegen „${esc(davor.name)}“ gerechnet: ${eur(davor.L.eur)} mehr für ${de(davor.L.minuten)} Minuten weniger je Brett, das braucht <b>${de(rund(davor.L.ab[0]))} bis ${de(rund(davor.L.ab[1]))} Bretter</b>.</p>`
        : ''
    }<p class="gg-leise">Standfläche der Maschinen ${de(J.platz)} m², dazu der Platz zum Arbeiten.</p>`;
  }
  const falten = {};
  const auf = (id, name, wert, inhalt) => {
    const o = window.GG && GG.falt ? GG.falt.offen('fert:' + id) : !!falten[id];
    return `<section class="ff-falt${o ? ' auf' : ''}"><button type="button" data-falt="${id}" aria-expanded="${o}"><b>${name}</b><span>${wert}</span>${ZEI.winkel}</button>${o ? `<div class="ff-fi">${inhalt()}</div>` : ''}</section>`;
  };
  function html(teile = {}) {
    const R = rechnung(),
      { J } = R,
      st = A.stufeVon(Z.stufe),
      [wo, warum] = klemmtSatz(J),
      fs = fraeseSatz(J);
    const B = Z.B;
    return `<div class="ff-stufen ff-zwei" role="group" aria-label="Stufe">${ALLE()
      .map(
        s =>
          `<button type="button" data-stufe="${s.id}" aria-pressed="${s.id === Z.stufe}">${esc(s.kurz || s.name)}</button>`
      )
      .join('')}</div>
<p class="ff-satz">${st ? (st.id === 'heute' && Z.hat.length ? `So arbeitet ihr jetzt, mit ${Z.hat.length === 1 ? 'einer Neuerung' : `${Z.hat.length} Neuerungen`} seit dem Anfang.` : esc(st.satz)) : 'Eigene Mischung.'}</p>
<div class="ff-gross"><div><b>${de(J.m)}</b><span>Minuten Arbeit<br>je Brett</span></div><div><b>${amTag(J.proTag)}</b><span>Bretter<br>am Tag</span></div><div><b>${de(J.tage)}</b><span>Tage bis<br>zum Paket</span></div></div>
${teile.wahl || ''}${platten(J)}${preise(J)}
<p class="ff-klemmt">${ZEI.warn}<span><b>${esc(wo)}</b> ${esc(warum)} ${esc(fs)}</span></p>
${J.nein ? `<p class="gg-leise">${esc(armSatz(J))}</p>` : ''}
<div class="ff-knoepfe">${teile.block ? '<button type="button" class="gg-btn acc" data-akt="block">Vom Block zum Brett</button>' : ''}<button type="button" class="gg-btn${teile.block ? '' : ' acc'}" data-akt="${teile.fraese ? 'fraese">Der Fräse zusehen' : 'stelle" title="Sie steht noch nicht im Garten">Fräse aufstellen'}</button><button type="button" class="gg-btn" data-akt="werkstatt" title="Halle, Maschinen und Kniffe, in der Werkstatt von oben">Von oben einrichten</button></div>
${teile.steht || ''}
${kette(J)}
${GGFTREPPE.html(KK, R)}
${auf('messen', 'Eure Zeiten, euer Verbrauch', gemessen(), () => messen(R.H))}
${auf('brett', 'Das Brett', `${de(B.l / 10, 1)} × ${de(B.b / 10, 1)} × ${de(B.h / 10, 1)} cm`, teile.brett || (() => ''))}
${auf('block', 'Der Block', `${J.block.platten} Platten, ${J.block.n} Bretter`, () => block(J))}
${auf('presse', 'Pressen', wege().leimen === 'zwingen' ? 'heute mit Zwingen' : 'mit Pressrahmen', () => presse(J))}
${auf('geld', 'Kosten', `Material ${geldst(preis(jetzt(), J).bar)} €, Zeit ${geldst(J.kosten.arbeit)} €`, () => geld(R))}
${auf('strom', 'Strom', GGFSTROM.wert(J), () => GGFSTROM.html(J))}
${teile.lauf ? teile.lauf(auf, R) : '' /* feat/natur-aufbau: gg/gg_fertigung_lauf.js */}
${auf(
  'zahlen',
  'Meine Zahlen',
  `${de(Z.stunden, 1)} Stunden, ${de(Z.satz)} €`,
  () => `<div class="ff-regler"><label for="ff-std">Arbeitstag</label><input id="ff-std" type="range" min="1" max="12" step="0.5" value="${Z.stunden}" data-regler="stunden"><output>${de(Z.stunden, 1)} Std.</output>
<label for="ff-satz">Eine Stunde ist wert</label><input id="ff-satz" type="range" min="0" max="80" step="1" value="${Z.satz}" data-regler="satz"><output>${de(Z.satz)} €</output>
<label for="ff-liter">Benzin je Liter</label><input id="ff-liter" type="range" min="1.2" max="2.8" step="0.01" value="${Z.liter}" data-regler="liter"><output>${geldst(Z.liter)} €</output></div>
<p class="gg-leise">Minuten, Wartezeiten und Plätze änderst du bei jedem Schritt oben. ${Object.keys(Z.zahlen).length ? `${Object.keys(Z.zahlen).length} eigene Zahlen. <button type="button" class="ff-link" data-akt="zahlen-weg">Alle zurücksetzen</button>` : 'Alles bleibt in diesem Browser.'}</p>`
)}
${auf('quelle', 'Woher die Zahlen sind', '', () => `<p>Gerechnet ist die Fräszeit: jede Bahn mit ihrem Vorschub, jeder Werkzeugwechsel, leere Wege mit 5 Metern in der Minute.</p><p>Die Fräse kostet mit Kompressor, Sauger, Funk-Taster und Fräsern rund 7.300 € (angenommen aus Listenpreisen, Dezember 2026).</p><p>Von euch sind der Ablauf, die vier Stunden in den Zwingen und die Nacht in der Räucherkiste. Alle anderen Minuten und Wartezeiten sind angenommen, für Leute mit Übung. Wo zwei gebraucht werden, zählen beide. Handgriffe wie Anlegen oder Scheibe wechseln dauern bei jeder Größe gleich lang, nur der Rest wächst mit Fläche, Umfang oder Schnitt (Stand 24.12.2026). Stoppt einmal mit und tragt eure Zahlen ein, dann stimmt die Rechnung für euch.</p><p>Leimholz Eiche, 1,8 cm: ${FPLATTE.LADEN.map(q => `<a href="${q.url}" target="_blank" rel="noopener">${esc(q.name)}</a>`).join(' und ')}, Preise im Netz vom ${FPLATTE.STAND}. Ob im Markt genug liegt, steht dort nicht. In die Fugen gehören 150 g Leim je Quadratmeter (Merkblatt eines üblichen D3-Leims), der 5-Kilo-Eimer kostet 29,99 €. Leinölfirnis: 2,5 Liter für 29,95 €. 80 Schleifscheiben 16,99 €, ein Band für den Trommelschleifer 15 €, das Sägeband 56 €. Wie lange davon etwas reicht, ist an euren Einkäufen für das gekaufte Holz abgelesen und bleibt eine Schätzung: ein Eimer Leim für ${de(A.REICHT.leim, 1)} Blöcke, ${de(A.REICHT.oel, 2)} Liter Öl je Quadratmeter, ein Sägeband für ${de(A.REICHT.saegeband)} Blöcke (jeweils das mittlere Brett). Weiter: ein Blatt für die Kreissäge 42,71 €. 25 Kartons kosten je nach Größe 24,97 bis 29,88 €, 24 Flaschen für das Pflegeset 19,97 €. Angenommen: ${geldst(A.REICHT.tuch)} € für Schwamm und Tuch, 0,49 € für Papier und Klebeband.</p><p>Der Stromerzeuger: 1,2 Liter in der Stunde, nur damit er läuft, dazu ein halber je Kilowattstunde. Das steht so im Datenblatt eines ähnlichen Geräts. Super E10 kostete am 23.12.2026 im Mittel 1,82 € je Liter (ADAC).</p><p>Öl braucht Luft, das Räuchern eine Nacht. Diese Tage macht keine Maschine kürzer, sie lassen sich nur mit mehr Plätzen überbrücken.</p>`)}`;
  }
  // ---------------------------------------------------------------- what is done with it ----------------------------------------------------------------
  function setzeWege(w) {
    Z.platte = w.platte === 'ganz' ? 'ganz' : 'heute';
    const gleich = v => A.SCHRITTE.every(q => v[q.id] === w[q.id]) && v.zugabe === (w.zugabe || 3) && v.platte === (w.platte || 'heute'), // prettier-ignore
      gl = ALLE().find(s => gleich(mit(s.wege)));
    if (gl) Z.stufe = gl.id;
    else {
      Z.stufe = 'eigen';
      Z.wege = w;
      Z.dazu = null;
    }
    merke();
  }
  // a fold opened from elsewhere: the page is drawn anew first, then one goes down to it
  function hin(id) {
    if (window.GG && GG.falt) GG.falt.setze('fert:' + id, true);
    else falten[id] = true;
    setTimeout(() => {
      const q = document.querySelector(`#ggfertigung .ff-falt [data-falt="${id}"]`);
      if (q) q.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 60);
    return true;
  }
  function klick(e) {
    const b = e.target.closest('button,[data-gr]');
    if (!b) return false;
    const d = b.dataset;
    if (d.stufe) {
      Z.stufe = d.stufe;
      F.schritt = null;
      merke();
      return true;
    }
    if (d.kosten) {
      F.kosten = d.kosten;
      return true;
    }
    if (d.platte) {
      setzeWege(A.mitPlatte(wege(), d.platte));
      return true;
    }
    if (d.laden) {
      Z.laden = FPLATTE.laden(d.laden).id;
      merke();
      return true;
    }
    if (d.gr && d.gr !== 'hand') {
      F.gruppe = F.gruppe === d.gr ? null : d.gr;
      F.schritt = null;
      return true;
    }
    if (d.schritt) {
      F.schritt = F.schritt === d.schritt ? null : d.schritt;
      return true;
    }
    if (d.habe || d.nicht) return GGFTREPPE.klick(d, KK);
    if (d.kraft) {
      const neu = GGFSTROM.klick(d, rechnung().J); // feat/natur-werkstrom
      alt = null;
      return d.akt === 'strom' ? hin('strom') : neu;
    }
    if (d.falt) {
      if (window.GG && GG.falt) GG.falt.setze('fert:' + d.falt, !GG.falt.offen('fert:' + d.falt));
      else falten[d.falt] = !falten[d.falt];
      return true;
    }
    if (d.tippauf) {
      F.tipp = F.tipp === d.tippauf ? null : d.tippauf;
      return true;
    }
    if (d.akt === 'kosten') return hin('geld');
    if (d.akt === 'satz') return hin('zahlen');
    if (d.akt === 'zeiten') return hin('messen');
    if (d.akt === 'zahl-weg') {
      for (const k of Object.keys(Z.zahlen)) if (k.startsWith(d.id)) delete Z.zahlen[k];
      merke();
      return true;
    }
    if (d.akt === 'block-merken') {
      const { H } = rechnung(),
        { l, b: br, h } = H.B;
      const gut = max(1, round(H.block.n * (Z.gut || 1)));
      Z.bloecke = [...Z.bloecke, { am: GGFTREPPE.heute(), l, b: br, h, n: gut, m: FMESSEN.summe(FMESSEN.zeilen(E())) / gut }].slice(-40); // prettier-ignore
      merke();
      return true;
    }
    if (d.akt === 'block-weg') {
      Z.bloecke = Z.bloecke.filter((e, i) => i !== +d.nr);
      merke();
      return true;
    }
    if (d.akt === 'messen-weg') {
      for (const s of A.SCHRITTE) for (const w of s.wege) delete Z.zahlen[A.schluessel(s.id, w.k, 'm')];
      for (const k of trocken()) delete Z.zahlen[k];
      Object.assign(Z, { plan: null, tempo: {}, gut: null, reicht: {} });
      merke();
      return true;
    }
    if (d.akt === 'zahlen-weg') {
      Z.zahlen = {};
      merke();
      return true;
    }
    return false;
  }
  function eingabe(e) {
    const t = e.target,
      d = t.dataset || {};
    if (d.weg && e.type === 'change') {
      const w = Object.assign({}, wege(), { [d.weg]: t.value }),
        W = A.weg(
          A.SCHRITTE.find(s => s.id === d.weg),
          t.value
        );
      // the router needs somebody or something that puts the board in; without it nothing is left for an arm
      if (W.cnc && w.wenden === 'hand') w.wenden = 'anschlag';
      setzeWege(w);
      return true;
    }
    if (d.tipp && e.type === 'change') {
      setzeWege(GGFTREPPE.schalte(d.tipp, KK));
      return true;
    }
    if (d.regler) {
      Z[d.regler] = +t.value;
      merke();
      if (e.type === 'change') return true;
      const o = t.nextElementSibling;
      if (o)
        o.textContent =
          d.regler === 'stunden'
            ? `${de(Z.stunden, 1)} Std.`
            : d.regler === 'satz'
              ? `${de(Z.satz)} €`
              : `${geldst(Z.liter)} €`;
      return false;
    }
    if (d.bedarf && e.type === 'change') {
      Z.bedarf[d.bedarf] = max(0, min(999, round(+t.value || 0)));
      merke();
      return true;
    }
    // (their own minutes for a whole block; the drum sander keeps its factor in `plan`: all ways with it go along)
    if (d.mess && e.type === 'change') {
      const f = FMESSEN.faktor(E(), d.mess, parseFloat(String(t.value).replace(',', '.')));
      for (const id of d.mess === 'planen-o' ? ['planen-o', 'planen-u'] : [d.mess])
        for (const w of A.SCHRITTE.find(s => s.id === id).wege) delete Z.zahlen[A.schluessel(id, w.k, 'm')];
      if (d.mess === 'planen-o') Z.plan = f;
      else if (f) Z.tempo[d.mess] = f;
      else delete Z.tempo[d.mess];
      merke();
      return true;
    }
    if (d.menge && e.type === 'change') {
      const v = FMESSEN.menge(E(), d.menge, parseFloat(String(t.value).replace(',', '.')));
      if (v) Z.reicht[d.menge] = v;
      else delete Z.reicht[d.menge];
      merke();
      return true;
    }
    if (d.gut && e.type === 'change') {
      const { n } = rechnung().H.block,
        v = round(+t.value);
      Z.gut = v > 0 && v < n ? max(0.2, v / n) : null;
      merke();
      return true;
    }
    if (d.platz && e.type === 'change') {
      const v = round(+t.value);
      for (const k of trocken())
        if (v > 0) Z.zahlen[k] = min(200, v);
        else delete Z.zahlen[k];
      merke();
      return true;
    }
    if (d.zahl && e.type === 'change') {
      const v = parseFloat(String(t.value).replace(',', '.'));
      if (Number.isFinite(v)) Z.zahlen[d.zahl] = max(0, v) * (+d.teil || 1);
      else delete Z.zahlen[d.zahl];
      merke();
      return true;
    }
    return false;
  }
  // one step done another way, from outside (the story lets one choose how to press) → the ways now
  function waehle(id, k) {
    setzeWege(Object.assign({}, wege(), { [id]: k }));
    return wege();
  }
  // „Zusehen“: the ways up to this step of the staircase, and where the story begins
  function seh(id) {
    const q = GGFTREPPE.seh(id, KK);
    setzeWege(q.wege);
    return q.ab ? { ab: q.ab } : {};
  }
  const KK = { Z, F, E, wege, mit, setzeWege, merke, fuelle, de, eur, esc };
  // V52: „Haben wir“ from the area „Werkstatt“: from now on it is part of today, or not any more
  const habe = (id, ja = true) => GGFTREPPE.klick(ja ? { habe: id } : { nicht: id }, KK);
  return {
    habe,
    waehle,
    seh,
    Z,
    F,
    E,
    ZEI,
    html,
    klick,
    eingabe,
    rechnung,
    merke,
    wege,
    jetzt,
    mit,
    sauber,
    de,
    eur,
    esc,
    amTag,
    klemmtSatz,
    abs,
  };
})();
window.GGFKETTE = GGFKETTE;
