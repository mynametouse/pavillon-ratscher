// ===================== v25-pflege 5: how much work this garden is (PFAUF, pure) =====================
// Falko, 23.12.2026: „Wie kann das Ganze gepflegt werden, auch mit wenig menschlichem Aufwand“. Hours a month from what stands today and what is planned,
// every work with its range and the things it comes from. The garden as it has settled in (the third summer): what the first summer takes on top is said apart.
// The rates: gplan/gp_jahre_daten.js („Jahre“) and pflege/pf_werte.js, readable behind „Woher?“. Devices of the draft take their share (pf_geraete.js).
//   PFAUF.rechne(ein) → { A: [work, largest first], h, von, bis, roh, mon: [12], woche, wocheVon, wocheBis (May … September), erst: hours more in the first
//                         summer, spart: { work: hours the devices take over }, ctx: what PFGERAET.spart reads }
//     work = { id, name, h, von, bis, mon: [12], teile: [{ id, was, h, heute }], woher: [sentence, source] }
//     ein  = { items: [{ id, typ, name, o, ab?, wand: m² painted boards, rinne: m, streicht }], plants: [{ p, seed, x, y, ab, alt }],
//              heute: { gras, kante, obst, hecke, laub, wand, rinne, glas (m² beds), glashaus, moebel, kies, stauden } or null,
//              geraete: PFPLAN.team(…), wer: how often one is there (VSNUTZ), gewohnt: [habits of pf_werte.js GEWOHNT], jahr: 2 }
//   PFAUF.haus(B) → { wand, rinne } of a planned building · PFAUF.wort(4.4) „4½ Stunden“
import { GPJDAT as D } from '../gplan/gp_jahre_daten.js';
import { GPJAHRE as J } from '../gplan/gp_jahre.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { VSNUTZ } from '../vs/vs_nutzung.js';
import { PFPLAN } from './pf_plan.js';
import { PFWERT as P } from './pf_werte.js';
export const PFAUF = (() => {
  const W = P.W,
    F = D.FLAECHEN,
    WOCHEN = 153 / 7, // May to September
    summe = L => L.reduce((s, v) => s + v, 0),
    mal = (r, k) => [r[0] * k, r[1] * k];
  const MOEBEL = new Set(
      'gartenbank schaukel sandkasten halbstammbank baumtisch bocktisch stirntisch schwebebank skulptursitz sitzplatz ufer-bank hirnkueche hirnkueche-ecke hirnkueche-bogen'.split(
        ' '
      )
    ),
    TOEPFE = new Set(
      'kraeuterkisten blumenampel wandampel blumenkasten blumenkarre stiefelblumen terrakotta-gruppe fasshortensie erdbeerturm'.split(
        ' '
      )
    ),
    GLAS = new Set(['gewaechshaus', 'orangerie']),
    // what must be emptied before the frost; what wants looking after
    LEEREN = new Set(
      'vs-brunnen vs-druck vs-regentank vs-zapfstelle vs-regner vs-tropf vs-dusche vs-spuele vs-filter wassertank dusche'.split(
        ' '
      )
    ),
    SEHEN = new Set(
      'vs-brunnen vs-druck vs-filter vs-zentrale vs-station vs-wind vs-wasserrad vs-regner vs-tropf vs-toilette vs-schilfbeet'.split(
        ' '
      )
    ),
    // gravel, slabs, boards: how much there is to weed (assumed)
    BELAG = {
      kies: 1,
      splitt: 1,
      mulch: 0.7,
      platten: 0.6,
      tritt: 0.3,
      bohlen: 0.3,
      hirnholz: 0.5,
      holz: 0.3,
      pflaster: 0.6,
      klinker: 0.6,
      rasengitter: 0.8,
    };
  // the days a month somebody is there, by the use of the garden
  const tageDa = (wer, m) => (VSNUTZ.tage(VSNUTZ.ok({ wie: wer }), m).tage * 30.4) / 30;

  // what is planted: the areas „Jahre“ knows, and the bed a device brings along (the bed's robot of pf_geraete.js, inside its rails)
  const EIGEN = { 'pf-beetroboter': o => Math.max(1, (+o.w || 3.4) - 0.3) * 1.1 },
    flaeche = it =>
      J.flaeche(it) ||
      (it && EIGEN[it.typ]
        ? { art: 'gemuese', saat: 'gemuese', m2: EIGEN[it.typ](it.o || {}), len: 3, hoch: 0.5 }
        : null);

  function rechne(ein) {
    const A = new Map(),
      H = ein.heute || {},
      jahr = ein.jahr ?? 2,
      m2 = {},
      n = {},
      wieviele = {};
    let erst = 0;
    // minutes a year: [at least, at most]
    function dazu(id, r, teil, mon) {
      if (!r || !(r[1] > 0)) return;
      const T = P.ARBEIT[id];
      let q = A.get(id);
      if (!q)
        A.set(
          id,
          (q = { id, name: T.name, h: 0, von: 0, bis: 0, mon: new Array(12).fill(0), teile: [], woher: T.woher })
        );
      const h = (r[0] + r[1]) / 120,
        V = mon || T.mon,
        s = summe(V) || 1;
      q.h += h;
      q.von += r[0] / 60;
      q.bis += r[1] / 60;
      V.forEach((v, i) => (q.mon[i] += (h * v) / s));
      if (teil) q.teile.push(Object.assign({ h }, teil));
    }
    const mehr = (k, v) => (m2[k] = (m2[k] || 0) + v),
      zahl = (k, v = 1) => (n[k] = (n[k] || 0) + v);
    // a large lawn takes less per m²: up to GROSS.m2 the full time, beyond it that of the mower that is out anyway
    const grossFl = (art, x) => {
      const R = F[art].min;
      return x <= D.GROSS.m2 ? x : D.GROSS.m2 + ((x - D.GROSS.m2) * D.GROSS[art]) / ((R[0] + R[1]) / 2);
    };

    // ---------------- what stands ----------------
    const gross = { rasen: [], wiese: [] };
    let kante = H.kante || 0;
    if (H.gras > 1) gross.rasen.push({ m: H.gras, k: 1, was: 'Rasen von heute', heute: true });
    if (H.wiese > 1) gross.wiese.push({ m: H.wiese, k: 1, was: 'Wiese von heute', heute: true });
    // (at the weekend house once a week, as „Jahre“ has it; who is there every day waters two or three times)
    const oft = { wochenende: 1, tag: 1.5, sommer: 2.5, jahr: 2.5 }[ein.wer] || 1,
      giess = (m, k, teil) => {
        mehr('giessen', m);
        dazu('giessen', mal([16 * oft, 28 * oft], m * k), teil);
      };
    for (const it of ein.items || []) {
      const o = it.o || {},
        name = it.name || it.typ,
        T = { id: it.id, was: name },
        g = flaeche(it);
      if (g) {
        let art = g.art,
          k = 1;
        if (it.typ === 'hecke-frei') {
          if (o.hecke === 'wild') art = 'wildhecke';
          else if (o.hecke === 'benjes') [art, k] = ['wildhecke', 0.3];
          else if (o.hecke === 'lavendel') art = 'wildhecke';
          else if (o.hecke === 'wolke' || o.hecke === 'buchs') k = 1.3;
        }
        if (art === 'kies') {
          if (o.belag === 'gras') art = 'rasen';
          else k = BELAG[o.belag] ?? (it.typ === 'platten' ? 0.6 : it.typ === 'mulchweg' ? 0.7 : 1);
        }
        if (art === 'stauden') k = P.DICHT[g.saat] ?? 1;
        mehr(art === 'gemuese' ? 'gemuese' : art === 'stauden' ? 'stauden' : art, g.m2);
        if (art === 'rasen' || art === 'wiese')
          gross[art].push(Object.assign({ m: g.m2, k: o.gras === 'kraeuter' ? 0.6 : 1 }, T, { was: name }));
        else if (art === 'ranke') dazu('ranke', mal(D.EINZELN.ranke.h, 60), T);
        else dazu(art, mal(F[art].min, g.m2 * k), T);
        if (art === 'gemuese') giess(g.m2, D.GIESSEN.gemuese, T);
        if (art === 'stauden') {
          dazu('mulchen', mal([0.7, 1.3], g.m2 * D.MULCHEN.beet), T);
          dazu('teilen', mal([0.7, 1.3], (g.m2 * k * D.TEILEN.min) / D.TEILEN.alle), T);
          erst += (g.m2 * D.GIESSEN.beet * 22) / 60;
        }
        if (art === 'hecke' || art === 'wildhecke') erst += (g.len * D.GIESSEN.hecke * 22) / 60;
        // its edge in the lawn; a flush edging of brick or stone lets the mower run over it
        if (art !== 'rasen' && art !== 'wiese') {
          const u = g.len > 0 && o.f && !o.f.zu ? 2 * g.len : 2 * Math.sqrt(Math.PI * g.m2) * 1.15;
          if (!(o.rand === 'klinker' || o.rand === 'stein')) kante += u * 0.6;
          else n.maehkante = (n.maehkante || 0) + u;
        }
      }
      if (it.wand > 0 && it.streicht !== false) dazu('holz', mal(W.wand, it.wand), T);
      if (it.typ === 'holzdeck') dazu('holz', mal(W.deck, (o.w || 1) * (o.d || 1)), T);
      if (it.typ === 'platz-frei' && o.belag === 'holz' && g) dazu('holz', mal(W.deck, g.m2), T);
      if (MOEBEL.has(it.typ)) dazu('holz', W.moebel, T);
      if (it.rinne > 0) dazu('rinne', mal(W.rinne, it.rinne), T);
      if (TOEPFE.has(it.typ)) (giess(0.3, D.GIESSEN.gemuese, null), dazu('giessen', mal(W.topf, 44), T));
      if (it.typ === 'kompost')
        (dazu('kompost', mal(W.kompost, Math.max(1, Math.round(o.w || 1))), T), zahl('kompost'));
      if (GLAS.has(it.typ)) {
        zahl('glashaus');
        dazu('winter', W.glas, T);
        glashaus(T);
      }
      // (several of a kind are one system: the next one takes a fifth)
      const k1 = wieviele[it.typ] ? 0.2 : 1;
      if (LEEREN.has(it.typ) && o.bauart !== 'frost') dazu('winter', mal(W.wintergeraet, k1), T);
      if (it.typ === 'vs-maeher') dazu('technik', W.maeher, T);
      else if (SEHEN.has(it.typ) || o.bauart === 'uhr') dazu('technik', mal(W.technik, k1), T);
      wieviele[it.typ] = (wieviele[it.typ] || 0) + 1;
    }
    function glashaus(T) {
      let t = 0;
      for (let m = 4; m <= 8; m++) t += tageDa(ein.wer || 'wochenende', m);
      dazu('lueften', mal(W.lueften, t), T);
    }
    // ---------------- today ----------------
    const heute = was => ({ was, heute: true });
    if (H.obst)
      (dazu('obstbaum', mal(D.EINZELN.obstbaum.h, 60 * H.obst), heute(`${H.obst} alte Obstbäume`)),
        zahl('obst', H.obst));
    if (H.hecke)
      (dazu('wildhecke', mal(F.wildhecke.min, H.hecke * 1.2), heute('Sträucher am Rand')),
        mehr('wildhecke', H.hecke * 1.2));
    if (H.laub)
      (dazu('laub', mal([0.6, 1.4], H.laub * D.LAUB.min), heute('unter den Bäumen von heute')), mehr('laub', H.laub));
    if (H.wand) dazu('holz', mal(W.wand, H.wand), heute('Häuser von heute'));
    if (H.moebel) dazu('holz', mal(W.moebel, H.moebel), heute('Bänke und Tische von heute'));
    if (H.rinne) dazu('rinne', mal(W.rinne, H.rinne), heute('Häuser von heute'));
    if (H.kies) (dazu('kies', mal(F.kies.min, H.kies), heute('Wege von heute')), mehr('kies', H.kies));
    if (H.glas) {
      mehr('gemuese', H.glas);
      dazu('gemuese', mal(F.gemuese.min, H.glas), heute('Beete im Gewächshaus'));
      giess(H.glas, D.GIESSEN.gemuese * 2, heute('im Gewächshaus, dort regnet es nie'));
      dazu(
        'ernten',
        mal([0.8, 1.2], ((H.glas * D.GEMUESE.glas) / D.PFLUECKEN.beet) * 60),
        heute('Gewächshaus'),
        [0, 0, 0, 0, 0, 1, 2, 2, 2, 1, 0, 0]
      );
    }
    for (let i = 0; i < (H.glashaus || 0); i++) {
      zahl('glashaus');
      dazu('winter', W.glas, heute('Gewächshaus putzen'));
      glashaus(heute('Gewächshaus'));
    }
    if (H.gras || H.wand) dazu('winter', W.winter, heute('der ganze Garten'));
    // ---------------- single plants ----------------
    const pl = J.plan(ein.items, ein.plants, {}),
      ab = { alter: e => J.alter(e, jahr + 0.5) };
    for (const e of pl.P) {
      const a = ab.alter(e);
      if (a === null) continue;
      const p = e.p,
        s = M.sizeAt(p, a, e.seed),
        baum = M.isTree(p),
        ranke = p.schicht === 'kletter',
        str = p.schicht === 'strauch' || ranke,
        einj = p.form === 'einjaehrig',
        T = { was: p.name, pflanze: true };
      if (p.darstellung && p.darstellung.typ === 'obstbaum')
        (dazu('obstbaum', mal(D.EINZELN.obstbaum.h, 60 * (0.4 + 0.6 * s.f)), T), zahl('obst'));
      else if (ranke) dazu('ranke', mal(D.EINZELN.ranke.h, 60 * (0.3 + 0.7 * s.f)), T);
      else if (p.schicht === 'strauch' && (p.funktionen || []).includes('ertrag'))
        (dazu('beere', mal(D.EINZELN.beere.h, 60 * (0.3 + 0.7 * s.f)), T), zahl('beere'));
      else if (!baum && !str) {
        const art = einj || p.schicht === 'wurzel' ? 'gemuese' : 'stauden',
          fl = Math.max(0.08, s.w * s.w);
        mehr(art, fl);
        dazu(art, mal(F[art].min, fl), T);
        if (einj) giess(fl, D.GIESSEN.staude / Math.max(0.08, fl), T);
      }
      if (!einj) erst += ((baum ? D.GIESSEN.baum : str ? D.GIESSEN.strauch : D.GIESSEN.staude) * 22) / 60;
      if (a < 5 && (baum || str)) dazu('mulchen', mal([0.7, 1.3], baum ? D.MULCHEN.baum : D.MULCHEN.strauch), T);
      if (baum && p.laub === 'sommergruen' && a > 2) {
        const m = (Math.PI * s.w * s.w) / 4;
        mehr('laub', m);
        dazu('laub', mal([0.6, 1.4], m * D.LAUB.min), T);
      }
    }
    for (const q of J.ernte(pl, jahr, 'normal')) {
      const mon = new Array(12).fill(0);
      for (let i = 1; i <= 12; i++) if (!q.mon || M.inMonths(i, q.mon)) mon[i - 1] = 1;
      dazu(
        'ernten',
        mal([0.8, 1.2], (q.kg / D.PFLUECKEN[q.gruppe]) * 60),
        { was: `${q.name}, ${Math.round(q.kg)} kg` },
        mon
      );
    }
    // ---------------- lawns and meadows, all in one go ----------------
    for (const art of ['rasen', 'wiese']) {
      const S = summe(gross[art].map(e => e.m));
      if (!S) continue;
      m2[art] = S;
      const v = grossFl(art, S) / S;
      for (const e of gross[art])
        dazu(art, mal(F[art].min, e.m * e.k * v), { id: e.id, was: e.was, m2: e.m, heute: !!e.heute });
    }
    if (m2.rasen > 20 && kante > 1) {
      m2.kante = kante;
      dazu('kanten', mal(W.kanten, kante), { was: `rund ${Math.round(kante / 5) * 5} m Rand` });
    }

    // ---------------- what one does differently (pf_werte.js GEWOHNT) ----------------
    const gewohnt = [...(ein.gewohnt || [])].filter(g => P.GEWOHNT[g]);
    for (const g of gewohnt) {
      const X = P.GEWOHNT[g];
      for (const [k, d] of Object.entries(X.dazu || {})) dazu(k, d({ m2, n }), { was: 'gehört dazu' });
      for (const [k, f] of Object.entries(X.f)) {
        const q = A.get(k);
        if (!q) continue;
        q.ohne = q.ohne || q.h;
        for (const e of ['h', 'von', 'bis']) q[e] *= f;
        q.mon = q.mon.map(x => x * f);
        for (const t of q.teile) t.h *= f;
      }
    }

    // ---------------- the devices of the draft take their share ----------------
    const roh = {};
    for (const q of A.values()) roh[q.id] = q.h;
    const team = ein.geraete || [],
      // (a box of valves opens the water by the clock, too)
      hat = k => team.some(e => e.key === k || (k === 'giessuhr' && PFPLAN.UHR.has(e.key))),
      // (the contract says „beet“ for the beds of flowers, here they are „stauden“)
      ctx = {
        h: Object.assign({ beet: roh.stauden || 0 }, roh),
        m2: Object.assign({ beet: m2.stauden || 0 }, m2),
        n,
        hat,
        wer: ein.wer || 'wochenende',
      },
      spart = {};
    for (const e of team) {
      const c = Object.assign({}, ctx, { o: e.o, fl: e.fl ?? null, zahl: team.filter(q => q.key === e.key).length }),
        S = Object.assign({}, (e.R.spart && e.R.spart(c)) || {});
      // (a glasshouse airs itself, not the one beside it)
      if (e.key === 'glashausluft' && S.lueften && n.glashaus > 1) S.lueften /= n.glashaus;
      for (const [k0, v] of Object.entries(S)) {
        const k = k0 === 'beet' ? 'stauden' : k0;
        if (Number.isFinite(v)) spart[k] = (spart[k] || 0) + v;
      }
    }
    for (const [k, v] of Object.entries(spart)) {
      const q = A.get(k);
      if (v > 0 && q) {
        const r = Math.max(0.05, 1 - v / q.h); // (a twentieth of any work stays with people)
        spart[k] = q.h * (1 - r);
        q.ohne = q.ohne || q.h;
        for (const f of ['h', 'von', 'bis']) q[f] *= r;
        q.mon = q.mon.map(x => x * r);
        for (const t of q.teile) t.h *= r;
      } else if (v < 0 && P.ARBEIT[k]) dazu(k, mal([-0.8, -1.2], v * 60), { was: 'durch die Helfer dazugekommen' });
      else spart[k] = 0;
    }

    const L = [...A.values()].filter(q => q.h > 0.02).sort((a, b) => b.h - a.h),
      mon = new Array(12).fill(0);
    for (const q of L) {
      q.teile.sort((a, b) => b.h - a.h);
      q.mon.forEach((v, i) => (mon[i] += v));
    }
    const h = summe(mon),
      von = summe(L.map(q => q.von)),
      bis = summe(L.map(q => q.bis)),
      woche = summe(mon.slice(4, 9)) / WOCHEN;
    return {
      A: L,
      h,
      von,
      bis,
      roh: summe(Object.values(roh)),
      mon,
      woche,
      wocheVon: h ? (woche * von) / h : 0,
      wocheBis: h ? (woche * bis) / h : 0,
      wochen: mon.map((v, i) => (v * 7) / [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i]),
      erst,
      spart,
      ctx: Object.assign(ctx, { h: Object.fromEntries(L.map(q => [q.id, q.h])), roh }),
    };
  }

  // what of a building wants care, read from its list of materials (GBBAU.build): m² of boards on its walls, metres of gutter
  function haus(B) {
    if (!B || !B.list) return {};
    const m = (kat, re) => summe(B.list.filter(r => r.kat === kat && re.test(r.bez)).map(r => r.m2 || 0));
    return { wand: m('Wände', /schalung|Block/i), rinne: m('Regen', /^Dachrinne/) };
  }
  // ---------------- in words ----------------
  // hours as one says them: „10 Minuten“, „eine Dreiviertelstunde“, „4½ Stunden“
  function wort(h) {
    if (h < 0.03) return 'keine Minute';
    if (h < 0.42) return `${Math.max(5, Math.round((h * 60) / 5) * 5)} Minuten`;
    if (h < 0.62) return 'eine halbe Stunde';
    if (h < 0.88) return 'eine Dreiviertelstunde';
    if (h < 1.25) return 'eine Stunde';
    if (h < 10) {
      const q = Math.round(h * 2) / 2,
        g = Math.floor(q);
      return `${g}${q > g ? '½' : ''} Stunden`;
    }
    return `${Math.round(h)} Stunden`;
  }
  // „1.280“, as it is written here
  const zahl = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
  return { flaeche, zahl, rechne, haus, wort, WOCHEN, tageDa };
})();
if (typeof window !== 'undefined') window.PFAUF = PFAUF;
