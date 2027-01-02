// ===================== planer: the aerial photo under the plan of any property (LUFTWELT) =====================
// „Vergleichen: Luftbild“ (gg/gg_luftbild.js) lays the photo of the other garden under the plan; here it is the photo of this property, from its state's service (grund/karte/luftbild.js) –
// asked for when somebody wants to see it, never before. When none comes a sentence says so, and what stands can be put right on the plan all the same. (planer/naht_karte.py: where it is asked)
//   LUFTWELT.kasten   { x0, x1, y0, y1 } the piece of the ground, metres        .linien   what of the packet is drawn over it (luftbild_rein.js)        .haeuser()   the outlines of
//                     its houses where they stand now
//   LUFTWELT.lade(img, fertig)   the photo into an <img>; fertig(true | false) when it is there or none comes, false once at the beginning
//   .url   '' until it is there      .nr   grows with every news      .regler(mix)  .quellzeile()   words for the tool's bar      .grund()   what lies under a card's lines (svg, metres from x0, y1)
//   .umriss(id)   the outline of one house of today for its card on the shelf „Heute“
import { BUILD } from '../../core/geo.js';
import { T } from '../grund_text.js';
import { RISS } from '../ablage/ablage_riss.js';
import { KACHELFOTO } from '../karte/kachelfoto.js';
import { LAND } from '../karte/laender.js';
import { LUFTBILD } from '../karte/luftbild.js';
import { LUFTREIN } from './luftbild_rein.js';
export const LUFTWELT = (() => {
  const P = window.GRUNDSTUECK,
    K = LUFTREIN.kasten(P.grenze),
    Z = LUFTREIN.linien(P, K),
    // (an invented garden lies in a public park: the photo there has nothing to do with it)
    erfunden = (P.quellen || []).some(q => /^erfunden/.test(q.von || '')),
    U = { url: '', land: '', satz: '', nochmal: false, nr: 0, lauf: 0 },
    esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const GEDULD = 25000;
  // a picture shown in an <img> → true when it is there
  const zeigt = (el, url) =>
    new Promise(ok => {
      const uhr = setTimeout(() => ok(false), GEDULD),
        ende = da => () => (clearTimeout(uhr), ok(da));
      el.onload = ende(true);
      el.onerror = ende(false);
      el.src = url;
    });
  // nothing but one colour: this state has no photo here
  function leer(el) {
    const g = new OffscreenCanvas(64, 64).getContext('2d', { willReadFrequently: true });
    g.drawImage(el, 0, 0, 64, 64);
    return LUFTBILD.leer(g.getImageData(0, 0, 64, 64).data);
  }
  async function versuch(el, q) {
    let url = q.url;
    try {
      const r = await KACHELFOTO.holen(q.url, { signal: AbortSignal.timeout(GEDULD) }),
        b = await r.blob();
      if (!r.ok || !/^image\//.test(b.type)) return false;
      url = URL.createObjectURL(b); // (once over the net, then for the plan and every card)
    } catch (e) {
      // (a service that does not let itself be read: its picture can still be shown)
      if (e && e.name === 'TimeoutError') return false;
    }
    if (!(await zeigt(el, url))) return false;
    if (url !== q.url && leer(el)) return null; // (nothing of this state lies here)
    Object.assign(U, { url, land: q.land });
    return true;
  }
  async function lade(el, fertig) {
    const nr = ++U.lauf,
      neu = (da, satz, nochmal = false) => {
        if (nr !== U.lauf) return;
        Object.assign(U, { satz, nochmal, nr: U.nr + 1 });
        fertig(da);
      };
    if (U.url) return void neu(await zeigt(el, U.url), '');
    const wo = { ort: P.ort, kasten: [K.x0, K.y0, K.x1, K.y1], mProPx: K.mProPx },
      A = erfunden ? [] : LUFTBILD.ausschnitt(wo);
    if (!A.length)
      return neu(false, erfunden ? T('Dieser Garten ist erfunden, darum gibt es kein Luftbild von ihm.') : T('Luftbilder gibt es bisher nur für Deutschland und Sizilien.')); // prettier-ignore
    neu(false, T('Das Luftbild wird geholt …'));
    if (await LUFTBILD.reihum(wo, {}, q => versuch(el, q))) {
      neu(true, '');
      if (await LUFTBILD.tag(U.land, P.ort)) neu(true, ''); // (the bar says when it was taken)
      return;
    }
    neu(false, T('Das Luftbild {in} antwortet gerade nicht.', { in: LAND.IN[A[0].land] }), true);
  }
  // (BUILD: grund/welt/haeuser.js – a house may have been put right, moved or taken away)
  const haeuser = () =>
    Z.haus.flatMap(({ id, foot }) => {
      const b = BUILD[id];
      return !b ? [foot] : b.weg ? [] : [foot.map(q => b.tf(q[0], q[1]))];
    });
  const regler = mix =>
    U.satz
      ? `<p class="gg-luft-satz">${esc(U.satz)}</p>` +
        (U.nochmal ? `<button type="button" class="gg-btn sm" data-luft="nochmal">${T('Noch einmal')}</button>` : '')
      : `<label class="gg-luft-regler"><span>${T('Modell')}</span><input type="range" min="0" max="100" step="5" value="${mix}" data-luft-mix aria-label="${T('Wie stark das Luftbild zu sehen ist')}"><span>${T('Foto')}</span></label>`; // prettier-ignore
  function quellzeile() {
    const q = U.url && LUFTBILD.quelle(U.land, P.ort);
    return q ? `<small><a href="${esc(q.link)}" target="_blank" rel="noopener" style="color:inherit">${esc(LUFTBILD.name(q))}</a></small>` : ''; // prettier-ignore
  }
  // without a photo: the plan of the garden as its card on the first page draws it, this piece of the ground, the houses where they stand now
  let plan = { was: '', url: '' };
  function gezeichnet() {
    const bestand = P.bestand.flatMap(d => {
        const b = d.typ === 'haus' && BUILD[d.id];
        return !b ? [d] : b.weg ? [] : [{ ...d, grundriss: d.grundriss.map(q => b.tf(q[0], q[1])), flaechen: d.flaechen && d.flaechen.map(F => F.map(q => [...b.tf(q[0], q[1]), q[2]])) }]; // prettier-ignore
      }),
      was = JSON.stringify(bestand.filter(d => d.typ === 'haus').map(d => d.grundriss));
    if (was !== plan.was) plan = { was, url: RISS.bild(RISS.svg({ ...P, bestand }, { b: 1200, h: 1200, stueck: [K.x0, K.x1, K.y0, K.y1] })) }; // prettier-ignore
    return plan.url;
  }
  function grund() {
    const b = K.x1 - K.x0;
    // (a long and narrow property is seen with more beside it than the picture has)
    return `<rect x="${-b}" y="${-b}" width="${3 * b}" height="${3 * b}" fill="${U.url ? '#79836a' : '#e3e6d8'}"/><image href="${esc(U.url || gezeichnet())}" width="${b}" height="${b}" preserveAspectRatio="none"/>`; // prettier-ignore
  }
  // one house of today as its card shows it: its real outline – white on the photo, dark on the drawn plan. '' for anything else
  function umriss(id) {
    const h = Z.haus.find(q => q.id === id),
      b = h && BUILD[id];
    if (!h || (b && b.weg)) return '';
    const P = h.foot.map(q => (b ? b.tf(q[0], q[1]) : q));
    return `<polygon points="${P.map(p => (p[0] - K.x0).toFixed(2) + ',' + (K.y1 - p[1]).toFixed(2)).join(' ')}" fill="none" stroke="${U.url ? '#fff' : '#23241f'}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`; // prettier-ignore
  }
  return {
    kasten: K,
    linien: Z,
    haeuser,
    lade,
    regler,
    quellzeile,
    grund,
    umriss,
    get url() {
      return U.url;
    },
    get nr() {
      return U.nr;
    },
  };
})();
window.LUFTWELT = LUFTWELT;
