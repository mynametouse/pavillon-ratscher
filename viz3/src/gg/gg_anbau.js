// ===================== garten-anbau (V20x): a lean-to in the workplace's properties (GGANBAU) =====================
// A canopy or veranda of the catalogue (gbau/gb_katalog.js, `anbau`) chosen in the workplace says where it leans and how it was fitted:
// the house, the roof's height at the wall, the headroom under the front plate, whether it sits under the eaves or on the roof
// (gbau/gb_bau.js anbau, gbau/gb_anbau.js). The veranda's railings are switched here. V20y: the rooms built on to a house too.
// garten-oeffnung: a room at a planned house has „Durchgang zum Haus“ – none, open, with a door (gbau/gb_oeffnung.js durchgang).
// echt-bauen passung: one sentence says what was fitted and why; „Bauweise“ switches how it meets the house (under the eaves, a saddle roof
// under the first, on the roof, free before it – gbau/gb_passung_rein.js), what does not work there is grey with its reason; the winter
// garden at a gable has its variants (roof, walls, parapet, floor – GBKAT.WG, built by gbau/gb_wg.js).
import { GBANBAU } from '../gbau/gb_anbau.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GPLAN } from '../gplan/gplan.js';
export const GGANBAU = (() => {
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let GGr = null;
  const S = { voll: 0 }; // garten-oeffnung: the room whose last wish for a passage found no place in the wall
  const ding = s => (s && s.art === 'bau' ? GBAU.state.items.find(q => q.id === s.id) || null : null);
  const istAnbau = s => {
    const it = ding(s),
      T = it && GBKAT.typ(it.typ);
    return !!(T && T.anbau);
  };
  // the house it leans on: { name, gen: „des Bungalows“ | „von …“, vor: „dem Bungalow“ }
  function haus(an) {
    if (!an) return null;
    if (an.startsWith('p:')) {
      const it = GBAU.state.items.find(q => 'p:' + q.id === an);
      if (!it) return null;
      const n = GBAU.built(it).facts.name;
      return { name: n, gen: `von „${n}“`, vor: `„${n}“` };
    }
    const S = GPLAN.site ? GPLAN.site() : null,
      b = ((S && S.buildings) || []).find(q => q.key === an);
    return b ? { name: b.name, gen: b.gen, vor: (b.g === 'f' ? 'der ' : 'dem ') + b.name } : null;
  }
  const wirt = an => (haus(an) || { name: '' }).name;
  // what was fitted, and why
  const WARUM = {
    hoehe: r => `Unter ${r} wäre es zu niedrig.`,
    weg: () => 'Direkt an der Wand steht etwas im Weg.',
    schmal: () => 'Die Wand ist zu schmal dafür.',
    glas: () => 'An Glas und dünnen Profilen hält nichts.',
    blech: () => 'Eine Blechwand trägt keinen Anbau.',
    offen: () => 'Dort ist keine Wand, an der er lehnen kann.',
  };
  function satz(a, o) {
    const h = haus(a.an) || { name: 'Haus', gen: 'des Hauses', vor: 'dem Haus' },
      raum = a.art === 'raum',
      traufe = !!o.wirt && o.wirt.art === 'traufe',
      breite = a.schmaler && o.wn ? ` ${de(o.w)} statt ${de(o.wn)} m breit: breiter passt es hier nicht.` : '',
      hoch = raum ? `Wandhöhe vorn ${de(a.licht, 2)} m` : `Durchgangshöhe ${de(a.licht, 2)} m`;
    if (!a.an)
      return raum
        ? 'Steht frei. An eine Hauswand gezogen, stellt er sich passend ans Haus (Alt beim Ziehen: frei lassen).'
        : 'Steht frei. An eine Hauswand gezogen, lehnt es sich an: ein Balken an der Wand trägt dann die hohe Seite (Alt beim Ziehen: frei lassen).';
    if (a.form === 'giebel')
      return `Am Giebel ${h.gen}, First unter First: bleibt 8 cm unter dem Dachüberstand, am Haus wird nichts abgeschnitten. ${a.mitte ? `In der Mitte ${de(a.mitte, 2)} m hoch, an den Seiten ${de(a.licht, 2)} m.` : hoch + '.'}${breite}`;
    if (a.form === 'frei')
      return `Steht ${de(a.fuge, 2)} m vor ${h.vor}. ${o.formw === 'frei' || !WARUM[o.warum] ? '' : WARUM[o.warum](traufe ? 'der Traufe' : 'dem Dachüberstand') + ' '}Die Fuge lässt Platz für Wand und Dachrinne. ${hoch}, Neigung ${de(a.neig, 0)}°.`;
    if (a.auf)
      return `Sitzt auf dem Dach ${h.gen}, über der Traufe: darunter wäre es zu niedrig. ${hoch}, Neigung ${de(a.neig, 0)}°.${breite}`;
    return `${raum ? 'Steht' : 'Lehnt'} ${('an ' + h.vor).replace(/^an dem /, 'am ')} und endet unter ${traufe ? 'der Traufe' : 'dem Dachüberstand'}: Dach an der Wand ${de(a.wand, 2)} m hoch, ${hoch}, Neigung ${de(a.neig, 0)}°.${a.flacher || a.tiefer ? ' Dafür ist es flacher als eingestellt.' : ''}${breite}`;
  }
  // a row of buttons: [[value, name, title, pressed, disabled] …]
  const reihe = (label, was, L) =>
    `<div class="gb-row"><label>${label}</label><div class="gb-chips">${L.map(
      ([v, n, ti, an, zu]) =>
        `<button type="button" data-anbau="${was}" data-v="${v}" aria-pressed="${an ? 'true' : 'false'}"${zu ? ' disabled' : ''} title="${esc(ti)}">${esc(n)}</button>`
    ).join('')}</div></div>`;
  // „Bauweise“: every way of building at this wall; the grey ones say why underneath (a finger sees no tooltip)
  const KANN = {
    pult: 'Das Dach endet an der Hauswand, unter allem, was vom Haus auskragt',
    giebel: 'Satteldach in der Neigung des Hausdachs, First unter First',
    auf: 'Auf Haltern über der Außenwand, das Dach beginnt über der Traufe',
    frei: 'Eigene Wände und eigenes Dach vor dem Überstand, nichts berührt das Haus',
  };
  function bauweise(it, a) {
    const L = GBANBAU.formen(it, GBAU.state.items, GBAU.built);
    if (!L || L.length < 2) return '';
    const zu = L.filter(q => !q.geht);
    return (
      reihe(
        'Bauweise',
        'form',
        L.map(q => [q.form, q.name, q.geht ? KANN[q.form] : q.grund, q.form === a.form, !q.geht])
      ) + (zu.length ? `<p class="gb-hint">${zu.map(q => `${esc(q.name)}: ${esc(q.grund)}.`).join(' ')}</p>` : '')
    );
  }
  // the winter garden's variants (a parapet of brick is not built yet)
  const WGR = [
    ['wgdach', 'Dach', 'steg'],
    ['wgwand', 'Wände', 'fluegel'],
    ['wgbruest', 'Brüstung', 'holz'],
    ['wgboden', 'Boden', 'platten'],
  ];
  const varianten = o =>
    WGR.map(([k, name, def]) =>
      reihe(
        name,
        k,
        GBKAT.WG[k]
          .filter(e => !(k === 'wgbruest' && e.id === 'stein'))
          .map(e => [e.id, e.name, e.text, (o[k] || def) === e.id, false])
      )
    ).join('');
  function html(s) {
    const it = ding(s),
      B = it && GBAU.built(it),
      a = B && B.facts.anbau;
    if (!a || !GGr) return '';
    const { ic } = GGr,
      name = wirt(a.an);
    let h = `<h4>Anbau</h4><p class="gg-note">${ic('haus', 14)}<span>${esc(satz(a, B.o))}</span></p>`;
    if (a.an) h += bauweise(it, a);
    if (a.form === 'giebel' && it.typ === 'anbau-wintergarten') h += varianten(B.o);
    // garten-oeffnung: the passage of a room into its house – one opening through both walls (a planned house; a building of today
    // cannot be opened in the model)
    const O = window.GBOEFF,
      D = a.art === 'raum' && a.an && O && O.durchLage ? O.durchLage(it.id) : null;
    if (D && D.kann && a.form !== 'frei')
      h += `<div class="gb-row"><label>Durchgang</label><div class="gb-chips">${[
        ['', 'keiner', 'Die Wand zwischen Raum und Haus bleibt geschlossen'],
        ['offen', 'offen', 'Eine Öffnung durch beide Wände, mit Futter und Sturz'],
        ['tuer', 'mit Tür', 'Dieselbe Öffnung mit einer Tür in der Hauswand, die in den Raum aufgeht'],
      ]
        .map(
          ([v, n, ti]) =>
            `<button type="button" data-anbau="durch" data-v="${v}" aria-pressed="${D.jetzt === v ? 'true' : 'false'}" title="${esc(ti)}">${n}</button>`
        )
        .join(
          ''
        )}</div></div>${S.voll === it.id ? '<p class="gb-hint">An dieser Wand ist für einen Durchgang kein Platz mehr.</p>' : ''}`;
    // echt-bauen umbau: a building of today whose walls are data (gg/gg_huelle.js)
    else if (D && D.grund === 'heute' && a.form !== 'frei' && window.GGHUELLE && window.GGHUELLE.durchHtml(it.id))
      h += window.GGHUELLE.durchHtml(it.id);
    // (passung: a door the building of today has there leads into the room)
    else if (D && D.grund === 'heute' && (B.o.durch || a.form === 'giebel'))
      h += `<p class="gb-hint">Die Tür ${esc((haus(a.an) || { gen: 'des Hauses' }).gen)} führt direkt hinein.</p>`;
    else if (D && D.grund === 'heute' && a.form !== 'frei')
      h += `<p class="gb-hint">Kein Durchgang ins Haus: die Wand ${name ? 'von ' + esc(name) : 'eines Gebäudes von heute'} lässt sich im Modell noch nicht öffnen. Der Raum hat seine eigene Tür.</p>`;
    else if (D && D.grund === 'fest')
      h += '<p class="gb-hint">Kein Durchgang: dieses Haus behält seine Wände geschlossen.</p>';
    if (a.art === 'veranda')
      h += `<div class="gg-akt"><button type="button" class="gg-btn sm${B.o.gelaender ? ' on' : ''}" data-anbau="gelaender" aria-pressed="${B.o.gelaender ? 'true' : 'false'}" title="Geländer zwischen den Pfosten, der Zugang in der Mitte bleibt offen">Geländer</button></div>`;
    return h;
  }
  function klick(t, s) {
    const b = t.closest('[data-anbau]'),
      it = ding(s);
    if (!b || !it) return;
    if (b.dataset.anbau.startsWith('haus'))
      window.GGHUELLE.durchKlick(it.id, b.dataset); // echt-bauen umbau
    // echt-bauen passung: another way of building (the best one again: chosen by itself, as before)
    else if (b.dataset.anbau === 'form') {
      const L = GBANBAU.formen(it, GBAU.state.items, GBAU.built) || [],
        best = L.find(q => q.geht);
      GBAU.setze(it.id, { formw: best && best.form === b.dataset.v ? null : b.dataset.v });
    } else if (GBKAT.WG[b.dataset.anbau]) GBAU.setze(it.id, { [b.dataset.anbau]: b.dataset.v });
    else if (b.dataset.anbau === 'gelaender') GBAU.setze(it.id, { gelaender: !GBAU.built(it).o.gelaender });
    // garten-oeffnung
    else if (b.dataset.anbau === 'durch' && window.GBOEFF) {
      const war = window.GBOEFF.durchLage(it.id),
        ok = window.GBOEFF.durchgang(it.id, b.dataset.v || null);
      S.voll = !ok && !!b.dataset.v && !!war && war.jetzt !== b.dataset.v ? it.id : 0;
      if (!ok && GGr) GGr.neu();
    }
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GGr = GG;
    GG.eigenschaften.teil({ id: 'anbau', order: 12, fuer: istAnbau, html, klick });
  });
  return { wirt };
})();
window.GGANBAU = GGANBAU;
