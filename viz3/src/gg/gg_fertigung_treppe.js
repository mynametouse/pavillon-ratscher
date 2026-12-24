// ===================== V35: „Stück für Stück besser“ in the sheet of the production (GGFTREPPE) =====================
// Falko, 24.12.2026, 17:17: „… erstmal digital beobachten möchten, wie wir heute herstellen und dann Stück für Stück uns verbessern mit neuen Geräten, Maschinen und so weiter“.
// A staircase: one bar for what they have done, one for today, one for every step to come, as high as a board still takes minutes. Under it the steps one by one, each with a
// switch (the sheet and the story then reckon with it), its price, after how many boards it is paid – and opened: how it is done, „Zusehen“ (the story, right where one sees it)
// and „Haben wir jetzt“: it becomes part of today, and everything reckons on from there. The reckoning: fert/fert_treppe.js.
//   GGFTREPPE.html(K, R)      K = GGFKETTE's side of it (its Z, E, wege …), R its rechnung()            .klick(d, K)  a button of it → true: draw anew
//   GGFTREPPE.setze(K)        tells the reckoning what they have by now (Z.hat)       .sauber(v)  what is kept, made clean
//   GGFTREPPE.schalte(id, K)  → the ways with this step put in, or taken out again      .seh(id, K)  → { wege, ab }: the ways up to this step and where the story starts
//   GGFTREPPE.akku(K)         { q, n } the battery they have, or null
import { FABLAUF as A } from '../fert/fert_ablauf.js';
import { FTREPPE } from '../fert/fert_treppe.js';
import { FSTROM } from '../fert/fert_strom.js';
export const GGFTREPPE = (() => {
  const { round, max } = Math;
  // where in „Vom Block zum Brett“ one sees it at work (ids of FBLOCK.ablauf and FHANDW.schritte)
  const BILD = { serie: 'trommel-o', grob: 'trommel-o', zugabe: 'scheibe-1', gang: 'g120', block: 'hobeln', rahmen: 'rille', fein: 'k240', schraeg: 'schweizer', spitzen: 'wasser', klotz: 'klotz', presse: 'auflegen' }; // prettier-ignore
  const ALLE = [...A.TIPPS, ...A.NEU],
    tipp = id => ALLE.find(t => t.id === id);
  const heute = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const tag = am => am.split('-').reverse().map(Number).slice(0, 2).join('.') + '.';
  // [{ id, am: 'JJJJ-MM-TT', q?, n? }] – each once, in the order they came
  function sauber(v) {
    const da = new Set();
    return (Array.isArray(v) ? v : [])
      .slice(0, 30)
      .filter(e => {
        if (!e || typeof e !== 'object' || da.has(e.id) || !/^\d{4}-\d\d-\d\d$/.test(e.am)) return false;
        if (e.id === 'sonne' ? !FSTROM.QUELLEN.some(q => q.wh && q.id === e.q) : !tipp(e.id)) return false;
        return da.add(e.id);
      })
      .map(e =>
        e.id === 'sonne' ? { id: e.id, am: e.am, q: e.q, n: max(1, round(+e.n) || 1) } : { id: e.id, am: e.am }
      );
  }
  const ids = K => K.Z.hat.map(e => e.id).filter(id => id !== 'sonne');
  const akku = K => K.Z.hat.find(e => e.id === 'sonne') || null;
  const setze = K => A.stand(ids(K));
  // ---- the staircase, kept until something it is reckoned with changes
  let alt = { k: '', T: null };
  function treppe(K) {
    const e = Object.assign(K.E(), { wege: null }),
      k = JSON.stringify([e, ids(K)]);
    if (alt.k !== k) alt = { k, T: FTREPPE.bau(e, ids(K)) };
    return alt.T;
  }
  // is it in the ways w (a way can take in another one: board after board, and a coarser belt on top)
  const drin = (t, w) =>
    Object.entries(t.wege).every(([k, v]) => {
      const s = A.SCHRITTE.find(q => q.id === k);
      return w[k] === v || (!!s && (A.weg(s, w[k]).auch || []).includes(v));
    });
  function schalte(id, K) {
    const t = tipp(id),
      w = K.wege(),
      h = A.STUFEN[0].wege;
    if (!t) return w;
    if (!drin(t, w)) return Object.assign({}, w, t.wege);
    return Object.assign(
      {},
      w,
      Object.fromEntries(Object.keys(t.wege).map(k => [k, h[k]])),
      drin({ wege: t.ohne || {} }, h) ? null : t.ohne
    );
  }
  function seh(id, K) {
    const T = treppe(K),
      s = [...T.L, ...T.anders].find(q => q.id === id),
      t = tipp(id);
    return { wege: s ? s.alle : Object.assign({}, K.wege(), t.wege), ab: BILD[id] || null };
  }
  const zahl = s => K0.de(s);
  let K0 = null;
  function html(K, R) {
    K0 = K;
    const { esc, de, eur } = K,
      T = treppe(K),
      w = K.wege(),
      hat = K.Z.hat,
      da = T.L.filter(s => !s.neu),
      neu = T.L.filter(s => s.neu),
      cnc = !!R.J.cnc,
      hoch = Math.max(T.heute.m, ...T.davor.map(d => d.m));
    const saeule = (m, k, oben, unten, name, id = '') =>
      `<${id ? `button type="button" data-tippauf="${id}"` : 'span'} class="${k}" title="${esc(name)}: ${de(m)} Minuten je Brett"><em>${oben}</em><i style="height:${((m / hoch) * 100).toFixed(1)}%"></i><small>${unten}</small></${id ? 'button' : 'span'}>`;
    const bild = `<div class="ff-treppe" style="--n:${T.davor.length + 1 + T.L.length}">${T.davor
      .map(d => saeule(d.m, 'war', zahl(d.m), '', d.id ? `Damals mit „${d.name}“` : 'Am Anfang'))
      .join(
        ''
      )}${saeule(T.heute.m, 'jetzt', zahl(T.heute.m), 'Heute', 'Heute')}${T.L.map((s, i) => saeule(s.J.m, `${s.neu ? 'neu' : 'da'}${drin(s, w) ? ' an' : ''}`, zahl(s.J.m), i + 1, s.name, s.id)).join('')}</div>`;
    // (what the steps before it have spared already it cannot spare again)
    const zuerst = K => {
      const q = A.allein(K.E());
      return q.ab
        ? `<p>Gerechnet auf alles davor. Käme sie zuerst, wären es ${de(q.minuten)} Minuten weniger je Brett, bezahlt nach etwa ${de(round((q.ab[0] + q.ab[1]) / 20) * 10)} Brettern.</p>`
        : '';
    };
    const zeile = (s, n) => {
      const auf = K.F.tipp === s.id,
        an = drin(s, w),
        // (what the router does nobody does by hand any more)
        zu = !an && cnc && s.id !== 'fraese' && Object.keys(s.wege).some(k => w[k] === 'cnc'),
        preis =
          s.je || (s.eur[1] < 1 ? 'nichts zu kaufen' : s.eur[0] < 1 ? `bis ${eur([s.eur[1], s.eur[1]])}` : eur(s.eur)),
        ab = s.ab > 0 && !s.je ? `, bezahlt nach etwa ${de(s.ab >= 100 ? round(s.ab / 10) * 10 : s.ab)} Brettern` : '',
        bringt = s.J ? (s.minuten >= 0.95 ? `−${de(s.minuten)} min` : `−${de(s.jeBrett, 1)} €`) : s.gut;
      return `<div class="ff-tipp${an ? ' an' : ''}"><input type="checkbox" id="fft-${s.id}" data-tipp="${s.id}"${s.neu ? ' data-neu="1"' : ''}${an ? ' checked' : ''}${zu ? ' disabled title="Das macht die Fräse"' : ''}><label for="fft-${s.id}"><b>${n ? `${n}. ` : ''}${esc(s.name)}</b><small>${preis}${ab}</small></label><span class="ff-br">${bringt}</span><button type="button" class="ff-link" data-tippauf="${s.id}" aria-expanded="${auf}">${auf ? 'zu' : 'Wie?'}</button>${
        auf
          ? `<div class="ff-wie">${s.wie ? `<p>${esc(K.fuelle(s))}</p>` : ''}${s.spaeter ? '<p>Kommt bald die Portalfräse, spart euch das: Sie macht es mit.</p>' : ''}${s.id === 'fraese' && T.L[0] !== s ? zuerst(K) : ''}<div class="ff-knoepfe">${BILD[s.id] ? `<button type="button" class="gg-btn sm" data-akt="seh" data-seh="${s.id}">Zusehen</button>` : ''}<button type="button" class="gg-btn sm" data-habe="${s.id}">Haben wir jetzt</button></div></div>`
          : ''
      }</div>`;
    };
    // the frame for the press spares next to no minutes: it holds better
    const G = A.TIPPS.filter(t => t.gut && T.ohne.includes(t.id));
    // sun instead of petrol: the smallest battery that is enough for these machines
    const V = akku(K) ? null : FSTROM.vorschlag(da.length ? da[da.length - 1].J : T.heute),
      sonne = V
        ? `<div class="ff-tipp"><span></span><label><b>Powerstation und Sonne statt Benzin</b><small>${esc(V.Q.kurz)} mit ${V.n === 1 ? 'einem Modul' : `${V.n} Modulen`}, rund ${de(round(V.eur / 50) * 50)} €, bezahlt nach etwa ${de(round(V.ab / 10) * 10)} Brettern</small></label><span class="ff-br">−${de(V.spart, 1)} €</span><button type="button" class="ff-link" data-tippauf="sonne" aria-expanded="${K.F.tipp === 'sonne'}">${K.F.tipp === 'sonne' ? 'zu' : 'Wie?'}</button>${
            K.F.tipp === 'sonne'
              ? `<div class="ff-wie"><p>Reicht für jede eurer Maschinen, eine nach der anderen${V.masch.some(m => m.id === 'fraese' && m.lv > 1) ? ', aber nicht für die Portalfräse' : ''}. Unter „Strom“ stehen auch die kleineren und größeren.</p><div class="ff-knoepfe"><button type="button" class="gg-btn sm" data-akt="strom" data-kraft="nimm:${V.Q.id}:${V.n}">Ansehen</button><button type="button" class="gg-btn sm" data-habe="sonne:${V.Q.id}:${V.n}">Haben wir jetzt</button></div></div>`
              : ''
          }</div>`
        : '';
    // instead of one of the steps: each for itself against today
    const offen = K.F.tipp === 'anders' || T.anders.some(s => s.id === K.F.tipp),
      anders = T.anders.length
        ? `<h5>Andere Wege</h5>${offen ? `<p>Statt einer der Stufen, jeder für sich gegen heute gerechnet.</p>${T.anders.map(s => zeile(s, 0)).join('')}` : `<p>${esc(T.anders.map(s => s.name).join(', '))}. <button type="button" class="ff-link" data-tippauf="anders">Zeigen</button></p>`}`
        : '';
    const letzte = (L, i) => (L.length ? L[L.length - 1].summe[i] - (L[0].summe[i] - L[0].eur[i]) : 0);
    const habt = hat.length
      ? `<div class="ff-hat"><b>Das habt ihr schon</b>${hat
          .map(
            e =>
              `<span>${esc(e.id === 'sonne' ? `Powerstation ${FSTROM.quelle(e.q).kurz}` : tipp(e.id).name)}<small>seit ${tag(e.am)}</small><button type="button" class="ff-link" data-nicht="${e.id}">doch nicht</button></span>`
          )
          .join('')}</div>`
      : '';
    const ziel = da.length ? da[da.length - 1].J.m : T.heute.m;
    return `<section class="ff-tipps"><h4>Stück für Stück besser</h4><p>${
      da.length
        ? `Heute ${de(T.heute.m)} Minuten je Brett. Mit euren Maschinen kommt ihr auf ${de(ziel)}, für zusammen ${eur([letzte(da, 0), letzte(da, 1)])}.`
        : `Heute ${de(T.heute.m)} Minuten je Brett. Aus euren Maschinen holt ihr damit schon fast alles heraus.`
    } Jede Stufe baut auf der davor auf, die lohnendste zuerst.</p>${bild}${habt}${
      da.length || G.length
        ? `<h5>Mit euren Maschinen</h5>${da.map((s, i) => zeile(s, i + 1)).join('')}${G.map(t => zeile(t, 0)).join('')}`
        : ''
    }${neu.length || sonne ? `<h5>Mit neuen Geräten</h5>${neu.map((s, i) => zeile(s, da.length + i + 1)).join('')}${sonne}` : ''}${anders}<p class="gg-leise">Der Haken rechnet es oben mit. „Haben wir jetzt“ macht es zu eurem Heute. Die Minuten sind geschätzt: Stoppt einmal mit und tragt eure Zahlen oben beim Schritt ein.</p></section>`;
  }
  function klick(d, K) {
    if (d.habe) {
      const [id, q, n] = d.habe.split(':');
      if (!K.Z.hat.some(e => e.id === id)) {
        const w = K.wege();
        K.Z.hat = sauber([...K.Z.hat, { id, am: heute(), q, n: +n }]);
        setze(K);
        // (what was switched on besides stays switched on)
        if (id !== 'sonne')
          K.setzeWege(
            K.Z.stufe === 'eigen' ? Object.assign({}, w, tipp(id).wege) : A.STUFEN.find(s => s.id === K.Z.stufe).wege
          );
      }
      K.F.tipp = null;
      K.merke();
      return true;
    }
    if (d.nicht) {
      const w = K.Z.stufe === 'eigen' ? K.wege() : null;
      K.Z.hat = K.Z.hat.filter(e => e.id !== d.nicht);
      setze(K);
      if (w) K.setzeWege(w);
      K.merke();
      return true;
    }
    return false;
  }
  return { BILD, html, klick, sauber, setze, schalte, seh, akku, treppe };
})();
window.GGFTREPPE = GGFTREPPE;
