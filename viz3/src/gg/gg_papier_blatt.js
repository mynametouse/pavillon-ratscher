// ===================== planer: the garden on paper – its sheets (GGPAPIERBLATT, pure) =====================
// Sheets of A4 with a fixed size: what one sees in the window is what comes out of the printer, and the scale is right. Drawings and pictures have sheets of their own;
// tables and words are one long strip (.fluss), which gg_papier.js cuts into sheets where they end (umbruch: only a browser knows how high a line is).
//   GGPAPIERBLATT.entwurf(D)         what goes on which sheet and at which scale, and which pictures that takes: { Z, K, plan, werk, bilder: [{ id, art, … px: [w, h] }], blicke(n): the frames of n views }
//   GGPAPIERBLATT.heft(D, E, bilder, o)   the document; bilder: { id: address }; o: { schrift: address of the style sheet with the typefaces, tag: the date as text }
//   GGPAPIERBLATT.warten(o)          the page that stands there until the pictures are taken
//   GGPAPIERBLATT.umbruch(doc)       cuts the strips into sheets and numbers them all → how many there are
import { GGPAPIERREIN as R } from './gg_papier_rein.js';
import { GGPAPIERPLAN as P } from './gg_papier_plan.js';
export const GGPAPIERBLATT = (() => {
  const { min, max, ceil, round } = Math,
    esc = P.esc,
    // the space inside a sheet's margins, below its heading and above its foot
    W = 186,
    H = 246,
    NEBEN = 52; // the legend beside the plan
  const PX = 8.5; // points of a picture to a millimetre of paper
  // ---------------- what goes where ----------------
  function entwurf(D, o = {}) {
    const Z = R.sorten(D),
      K = R.kasten(D),
      b = K[2] - K[0],
      h = K[3] - K[1],
      cx = (K[0] + K[2]) / 2,
      cy = (K[1] + K[3]) / 2,
      um = (m, w, q) => ({ m, x0: cx - (w * m) / 2000, x1: cx + (w * m) / 2000, y0: cy - (q * m) / 2000, y1: cy + (q * m) / 2000 });
    // the plan in colour: its legend beside it or below, whichever lets the plan be larger
    const G = R.gruppen(D, { dinge: Z.dinge, gehoelze: [] }),
      zeilen = G.reduce((s, g) => s + 1.5 + g.Z.filter(z => z.nr).length + (g.Z.some(z => !z.nr) ? 1.6 : 0), 0),
      unten = ceil(zeilen / 3 + 1.6) * 4.7 + 6,
      rand = 4,
      wN = W - NEBEN - 5,
      hU = max(120, H - unten),
      mN = zeilen * 4.7 < H ? R.massstab(b, h, wN - rand, H - rand, R.BILD) : 1e9,
      mU = R.massstab(b, h, W - rand, hU - rand, R.BILD),
      neben = mN < mU || (mN === mU && h > b * 1.25),
      m = neben ? mN : mU,
      w = neben ? wN : W,
      hoch = min(neben ? H : hU, (h * 1000) / m + 26),
      plan = { neben, m, w, h: hoch, B: um(m, w, hoch), weg: !neben && unten > 118 };
    // the drawing to build by: on one sheet up to 1:200, a larger garden on several at 1:200 – as long as that stays a handful
    const wW = W - 4,
      wH = H - 13;
    let mW = R.massstab(b, h, wW - 8, wH - 8),
      L;
    if (mW > 200) {
      for (const q of [200, 500, 1000]) {
        L = R.blaetter([K[0] - (4 * q) / 1000, K[1] - (4 * q) / 1000, K[2] + (4 * q) / 1000, K[3] + (4 * q) / 1000], q, wW, wH, D.grenze);
        mW = q;
        if (L.length <= 9) break;
      }
      L = L.map(q => ({ ...q, m: mW }));
    } else L = [um(mW, wW, min(wH, (h * 1000) / mW + 18))];
    const px = (w, h) => [round(w * PX), round(h * PX)],
      bilder = o.ohne ? [] : [{ id: 'titel', art: 'vogel', px: px(210, 172) }, { id: 'plan', art: 'oben', kasten: [plan.B.x0, plan.B.y0, plan.B.x1, plan.B.y1], px: px(plan.w, plan.h) }]; // prettier-ignore
    // the views on foot: a wide one, two beside each other, a wide one – as many as there are
    const breit = { breit: true, px: px(W, 94), nah: 0.86 },
      halb = { px: px((W - 5) / 2, 54), nah: 1 },
      flach = { breit: true, px: px(W, 72), nah: 0.72 },
      blicke = n => [[], [breit], [breit, breit], [breit, halb, halb], [breit, halb, halb, flach]][min(4, n)];
    return { Z, K, plan, werk: { m: mW, L, raster: R.raster(K, mW) }, bilder, blicke };
  }
  // ---------------- pieces ----------------
  const nr = n => (n ? `<i class="nr">${n}</i>` : ''),
    datum = s => s.split('-').reverse().map(Number).join('.'),
    liste = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1] : L[0] || '');
  const mal = z => (z.n > 1 ? z.n + ' × ' : '') + z.name;
  // „186 m² Beete, 90 m² Rasen und 257 m² Blumenwiese“
  function kurz(g) {
    if (g.gruen) {
      const b = g.Z.filter(z => z.baum).reduce((s, z) => s + z.n, 0),
        s = g.Z.reduce((s, z) => s + z.n, 0) - b;
      return liste([b ? `${b} ${b === 1 ? 'Baum' : 'Bäume'}` : '', s ? `${s} ${s === 1 ? 'Strauch' : 'Sträucher'}` : ''].filter(Boolean));
    }
    const beet = g.Z.filter(z => z.art === 'beet' && z.L[0].flaeche),
      L = beet.length ? [`${R.knapp(beet.reduce((s, z) => s + z.m2, 0))} m² Beete`] : [],
      rest = g.Z.filter(z => !beet.includes(z)),
      viel = rest.length > 6;
    for (const z of viel ? rest.slice(0, 5) : rest) L.push(z.L[0].flaeche || /^(hecke|mauer|zaun)$/.test(z.art) ? `${R.menge(z)} ${z.name}` : mal(z));
    if (viel) L.push(`${rest.length - 5} weitere`);
    return liste(L);
  }
  const FUSS = (D, o) => `<footer><span>${esc(D.name)}</span><span>${esc(entwurfName(D))}</span><span>${esc(o.tag || datum(D.tag))}</span><span class="z"></span></footer>`;
  const entwurfName = D => `Entwurf ${D.entwurf}${D.titel ? ' „' + D.titel + '“' : ''}`;
  const masstext = m => `1 cm auf dem Papier ${m === 100 ? 'ist 1 m' : m < 100 ? `sind ${m} cm` : `sind ${R.knapp(m / 100)} m`} im Garten`;
  const blatt = (D, o, titel, inhalt, klasse = '', rechts = '') =>
    `<section class="blatt ${klasse}" data-titel="${esc(titel)}">${titel && klasse !== 'titel' ? `<header><h2>${esc(titel)}</h2>${rechts}</header>` : ''}<div class="inhalt">${inhalt}</div>${FUSS(D, o)}</section>`; // prettier-ignore
  const massstabKopf = m => `<div class="gp-ms"><div><b>Maßstab 1:${R.de(m, 0)}</b><small>${masstext(m)}</small></div>${P.balken(m)}</div>`;
  // the widths of a table's columns in millimetres, 0: what is left
  const spalten = (...L) => `<colgroup>${L.map(w => `<col${w ? ` style="width:${w}mm"` : ''}>`).join('')}</colgroup>`;
  // ---------------- the sheets ----------------
  function titelblatt(D, E, bilder, o) {
    const G = R.gruppen(D, E.Z),
      leer = !G.length,
      zeile = g => `<tr><th>${esc(g.titel)}</th><td>${esc(kurz(g))}</td><td class="z">${g.eur ? R.grob(g.eur) : ''}</td></tr>`,
      qm = R.flaeche(D.grenze);
    return `<section class="blatt titel" data-titel="">${bilder.titel ? `<img class="gross" src="${bilder.titel}" alt="">` : '<div class="gross"></div>'}<div class="inhalt">
<h1>${esc(D.name)}</h1><p class="unter">Gartenplan, ${esc(entwurfName(D))}<span>${qm > 1 ? R.de(round(qm), 0) + ' m² Grundstück' : ''}</span></p>
${leer ? '<p>In diesem Entwurf ist noch nichts geplant.</p>' : `<table class="was">${G.map(zeile).join('')}<tr class="summe"><th>Zusammen</th><td>Material und Pflanzen, geschätzt${D.summe.std >= 1 ? `; dazu etwa ${R.de(D.summe.std >= 100 ? round(D.summe.std / 10) * 10 : round(D.summe.std), 0)} Stunden eigene Arbeit` : ''}</td><td class="z">${R.grob(D.summe.eur)}</td></tr></table>`}
</div>${FUSS(D, o)}</section>`; // prettier-ignore
  }
  function legende(D, E) {
    return R.gruppen(D, { dinge: E.Z.dinge, gehoelze: [] })
      .map(g => {
        const mit = g.Z.filter(z => z.nr),
          ohne = g.Z.filter(z => !z.nr);
        return `<div class="gr"><h3>${esc(g.titel)}</h3>${mit.map(z => `<p>${nr(z.nr)}<span>${esc(z.name)}</span><em>${R.menge(z)}</em></p>`).join('')}${ohne.length ? `<p class="dazu">${esc(liste(ohne.map(mal)))}</p>` : ''}</div>`; // prettier-ignore
      })
      .join('');
  }
  function planblatt(D, E, bilder, o) {
    const p = E.plan,
      L = legende(D, E),
      bild = `<div class="gp-bild">${P.farbe(D, E.Z, p.B, bilder.plan)}</div>`;
    return blatt(D, o, 'Der Plan', bild + (p.weg ? '' : `<div class="gp-leg">${L}</div>`), p.neben ? 'neben' : 'unter', massstabKopf(p.m)) + (p.weg ? `<section class="fluss"><h2>Was im Plan steht</h2><div class="gp-leg">${L}</div></section>` : ''); // prettier-ignore
  }
  function werkblaetter(D, E, o) {
    const { L, m, raster } = E.werk,
      zeichen = [
        ['<path d="M.4 1.8H8.6" stroke="#23241f" stroke-width=".42" stroke-dasharray="3 .8 .6 .8"/>', 'Grenze'],
        ['<rect x=".5" y=".3" width="8" height="3" fill="url(#gp-haus)" stroke="#23241f" stroke-width=".3"/>', 'steht schon'],
        E.Z.gehoelze.length ? ['<circle cx="4.5" cy="1.8" r="1.6" fill="#6f9447" fill-opacity=".16" stroke="#4c6b2c" stroke-width=".2"/><circle cx="4.5" cy="1.8" r=".34" fill="#2f4a17"/>', 'neues Gehölz, so breit wird es'] : null, // prettier-ignore
        D.baeume.length ? ['<circle cx="4.5" cy="1.8" r="1.6" fill="#8a8e83" fill-opacity=".08" stroke="#8a8e83" stroke-width=".18" stroke-dasharray="1 .6"/>', 'Baum von heute'] : null, // prettier-ignore
        (D.hoehen || []).length ? ['<path d="M.4 2.6Q3 .4 5 1.8T8.6 1.2" fill="none" stroke="#a9845a" stroke-width=".24"/>', 'Höhenlinie, Meter über dem Haus'] : null, // prettier-ignore
      ].filter(Boolean),
      fuss = `<div class="gp-zl">${zeichen.map(([s, t]) => `<span><svg viewBox="0 0 9 3.6">${s}</svg>${t}</span>`).join('')}<span>Ein Feld ist ${raster.s} × ${raster.s} m</span></div>`;
    return L.map((B, i) =>
      blatt(D, o, L.length > 1 ? `Bauen und pflanzen, Teil ${i + 1} von ${L.length}` : 'Bauen und pflanzen', `<div class="gp-zeichnung">${P.werk(D, E.Z, B, { raster, id: i })}</div>${fuss}`, 'werk', (L.length > 1 ? P.teile(D, L, i) : '') + massstabKopf(m)) // prettier-ignore
    ).join('');
  }
  function ansichten(D, bilder, o) {
    const L = (bilder.blicke || []).filter(b => b.url);
    if (!L.length) return '';
    return blatt(D, o, 'So wird es aussehen', L.map((b, i) => `<figure class="${b.breit ? 'breit' : ''}"><img src="${b.url}" alt=""><figcaption>${esc(b.titel)}</figcaption></figure>`).join(''), 'blicke'); // prettier-ignore
  }
  // ---------------- plants ----------------
  const spanne = m => (m >= 1 ? R.de(m, 1).replace(/,0$/, '') + ' m' : round(m * 20) * 5 + ' cm');
  function gehoelze(D, E) {
    const Z = E.Z.gehoelze;
    if (!Z.length) return '';
    const feld = z => {
      const M = new Map();
      for (const g of z.L) ((k) => M.set(k, (M.get(k) || 0) + 1))(E.werk.raster.feld(g.x, g.y)); // prettier-ignore
      const L = [...M].map(([k, n]) => (n > 1 ? `${k} (${n})` : k));
      return L.length > 3 ? L.slice(0, 3).join(', ') + ' …' : L.join(', ');
    };
    const grenze = z => {
      if (D.grenze.length < 3) return '';
      const d = min(...z.L.map(g => P.zurGrenze([[g.x, g.y]], D.grenze).d));
      return R.de(d, 1) + ' m';
    };
    const z0 = Z.find(z => z.pflanz);
    return `<h2>Bäume und Sträucher</h2><p>Die Nummern und Felder stehen auf der Zeichnung „Bauen und pflanzen“.${z0 && Z.every(z => !z.pflanz || String(z.pflanz) === String(z0.pflanz)) ? ` Gepflanzt wird von ${MONAT[z0.pflanz[0] - 1]} bis ${MONAT[z0.pflanz[1] - 1]}, solange der Boden offen ist.` : ''} Farbiger Balken: Blüte, gepunktete Linie: Ernte.</p>
<table class="pfl">${spalten(8, 0, 9, 15, 14, 58, 25, 15)}<thead><tr><th></th><th>Pflanze</th><th class="z">Stück</th><th class="z">wird hoch</th><th class="z">breit</th><th>${P.jahrKopf()}</th><th>Feld</th><th class="z">zur Grenze</th></tr></thead><tbody>${Z.map(z => `<tr><td>${nr(z.nr)}</td><td><b>${esc(z.name)}</b>${z.latein ? ` <i class="lat">${esc(z.latein)}</i>` : ''}</td><td class="z">${z.n}</td><td class="z">${spanne(z.h)}</td><td class="z">${spanne(z.w)}</td><td>${P.jahr({ bl: z.bl && z.bl.monate ? P.monate(z.bl.monate) : [], farbe: z.bl && z.bl.farbe, ernte: z.ernte })}</td><td>${feld(z)}</td><td class="z">${grenze(z)}</td></tr>`).join('')}</tbody></table>`; // prettier-ignore
  }
  const MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  function stauden(D, E) {
    const S = R.stauden(D, E.Z);
    if (!S.arten.length) return '';
    const n = S.arten.reduce((s, a) => s + a.n, 0);
    return `<h2>Stauden, Gräser und Kräuter</h2><p>${R.de(n, 0)} Pflanzen in ${S.arten.length} Arten, geordnet danach, wann sie blühen. Die letzte Spalte nennt die Beete.</p>
<table class="pfl">${spalten(0, 13, 15, 58, 32)}<thead><tr><th>Pflanze</th><th class="z">Stück</th><th class="z">Höhe</th><th>${P.jahrKopf()}</th><th>Beet</th></tr></thead><tbody>${S.arten.map(a => `<tr><td><b>${esc(a.name)}</b>${a.latein ? ` <i class="lat">${esc(a.latein)}</i>` : ''}</td><td class="z">${R.de(a.n, 0)}</td><td class="z">${a.h ? spanne(a.h) : ''}</td><td>${P.jahr({ bl: a.bl, farbe: a.farbe })}</td><td class="nrs">${a.in.map(nr).join('')}</td></tr>`).join('')}</tbody></table>
<h2>So wird jedes Beet bepflanzt</h2><p>Die Stückzahlen gelten für alle Beete einer Sorte zusammen. Für ein einzelnes Beet nimmst du seine Fläche mal die Pflanzen je Quadratmeter.</p>
<table class="beete">${spalten(8, 38, 16, 12, 0)}<thead><tr><th></th><th>Beet</th><th class="z">Fläche</th><th class="z">je m²</th><th>Pflanzen</th></tr></thead><tbody>${S.beete.map(b => `<tr><td>${nr(b.nr)}</td><td><b>${esc(b.name)}</b>${b.n > 1 ? `<br><span class="leise">${b.n} Stück</span>` : ''}</td><td class="z">${R.knapp(b.m2)} m²</td><td class="z">${R.knapp(b.je)}</td><td>${b.arten.map(a => `${a.n}&nbsp;${esc(a.name)}`).join(', ')}</td></tr>`).join('')}</tbody></table>`; // prettier-ignore
  }
  // ---------------- material ----------------
  const wofuer = L => esc(L.length > 4 ? L.slice(0, 3).join(', ') + ` und ${L.length - 3} weitere` : liste(L));
  function material(D) {
    const M = R.material(D);
    if (!M.orte.length && !M.holz.length) return '';
    let h = `<h2>Material zum Bestellen</h2><p>Für den ganzen Garten zusammengezählt und danach geordnet, wo man es kauft. Preise sind grobe Richtwerte, Mengen auf volle Einheiten gerundet; etwa ein Zehntel mehr nehmen.</p>`;
    const holz = M.holz.length
      ? `<table class="mat">${spalten(52, 0, 26, 20)}<thead><tr><th>Kantholz und Bretter</th><th>Längen</th><th class="z">zusammen</th><th class="z">etwa</th></tr></thead><tbody>${M.holz.map(z => `<tr><td><b>${esc(z.name)}</b><br><span class="leise">${wofuer(z.fuer)}</span></td><td>${z.L.slice(0, 7).map(q => `${q.n} × ${R.de(q.l, 2)} m`).join(', ')}${z.L.length > 7 ? ` und ${z.L.length - 7} weitere Längen` : ''}</td><td class="z">${R.knapp(z.lfm)} m</td><td class="z">${R.grob(z.eur)}</td></tr>`).join('')}<tr class="summe"><td>${R.de(M.m3, 1)} m³ Holz</td><td></td><td></td><td class="z">${R.grob(M.eur)}</td></tr></tbody></table>` // prettier-ignore
      : '';
    let da = false;
    for (const o of M.orte) {
      const nurHolz = o.ort === 'Holzhandel';
      h += `<h3>${esc(o.ort)}</h3>${nurHolz ? holz : ''}<table class="mat">${spalten(0, 26, 20)}<tbody>${o.zeilen.map(z => `<tr><td><b>${esc(z.name)}</b><br><span class="leise">${wofuer(z.fuer)}</span></td><td class="z">${esc(z.menge)}</td><td class="z">${z.eur >= 0.5 ? R.grob(z.eur) : ''}</td></tr>`).join('')}</tbody></table>`; // prettier-ignore
      if (nurHolz) da = true;
    }
    if (holz && !da) h += `<h3>Holzhandel</h3>${holz}`;
    return h;
  }
  // ---------------- years, hints, what has to be said ----------------
  function jahre(D, E) {
    const J = new Map(),
      fach = j => J.get(j) || J.set(j, { jahr: j, M: new Map(), eur: 0, std: 0 }).get(j);
    for (const z of E.Z.dinge) for (const d of z.L) ((F) => { F.eur += d.eur; F.std += d.std; const k = z.name; F.M.set(k, (F.M.get(k) || 0) + 1); })(fach(d.jahr)); // prettier-ignore
    for (const z of E.Z.gehoelze) for (const g of z.L) ((F) => { F.eur += g.eur; F.M.set(z.name, (F.M.get(z.name) || 0) + 1); })(fach(g.jahr)); // prettier-ignore
    for (const F of D.jahre) for (const u of F.umbau || []) ((G) => { G.eur += u.eur; G.std += u.std; G.M.set(u.name, 1); })(fach(F.jahr)); // prettier-ignore
    if (J.size < 2) return '';
    return `<h2>Jahr für Jahr</h2><table class="mat">${spalten(16, 0, 26, 20)}<thead><tr><th>Jahr</th><th>Was dazukommt</th><th class="z">Arbeit</th><th class="z">etwa</th></tr></thead><tbody>${[...J.values()].sort((a, b) => a.jahr - b.jahr).map(F => `<tr><td><b>${F.jahr}</b></td><td>${esc(liste([...F.M].map(([k, n]) => (n > 1 ? n + ' × ' : '') + k)))}</td><td class="z">${F.std >= 1 ? round(F.std) + ' Std.' : ''}</td><td class="z">${R.grob(F.eur)}</td></tr>`).join('')}</tbody></table>`; // prettier-ignore
  }
  function wissen(D) {
    const H = D.hinweise;
    let h = '<h2>Gut zu wissen</h2>';
    h += H.length
      ? `<ul class="hin">${H.map(w => `<li${w.lv === 'warn' ? ' class="warn"' : ''}><b>${esc(w.kopf)}</b>${w.wo.length ? ` <span class="leise">${esc(liste(w.wo.slice(0, 8)))}${w.wo.length > 8 ? ' …' : ''}</span>` : ''}${w.grund ? `<small>${esc(w.grund)}</small>` : ''}</li>`).join('')}</ul>` // prettier-ignore
      : '<p>Nichts einzuwenden: Grenzabstand, Nachbarbauten, Dach, Sonne, Feuerstätte und Pflanzabstände passen.</p>';
    h += `<p class="recht">Eine Skizze aus dem Modell, kein Lageplan eines Vermessers und keine Rechtsberatung. Verbindliche Auskunft gibt ${esc(D.amt || 'das Bauamt')}. Vor dem Graben nach Leitungen fragen.</p>`; // prettier-ignore
    if (D.quellen.length) h += `<p class="recht">${D.quellen.map(esc).join('; ')}</p>`;
    return h;
  }
  // ---------------- the document ----------------
  const CSS = `@page{size:A4;margin:0}
*{box-sizing:border-box}html{background:#eceee8;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;padding:64px 0 40px;font:8.8pt/1.42 'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',sans-serif;color:#23241f;font-variant-numeric:lining-nums tabular-nums}
h1,h2,h3{font-family:'Zen Kaku Gothic New','IBM Plex Sans',system-ui,sans-serif;font-weight:700;margin:0;letter-spacing:-.005em}
h1{font-size:30pt;line-height:1.08;text-wrap:balance}h2{font-size:17pt;line-height:1.15}h3{font-size:10.5pt;line-height:1.2}
p{margin:0}svg{display:block}.leise{color:#5f635a}
.blatt,.fluss{position:relative;width:210mm;margin:0 auto 8mm;background:#fff;box-shadow:0 1px 2px rgba(35,36,31,.12),0 10px 30px rgba(35,36,31,.1)}
.blatt{height:297mm;padding:12mm 12mm 0;overflow:hidden}.fluss{padding:12mm}
.blatt>header{display:flex;justify-content:space-between;align-items:flex-end;gap:8mm;height:16mm;padding-bottom:4.6mm}
.blatt>.inhalt{height:250mm}.blatt.folge>.inhalt{height:266mm}
.blatt>footer{position:absolute;left:12mm;right:12mm;bottom:7mm;display:flex;gap:7mm;padding-top:1.6mm;border-top:.25mm solid #23241f;font-size:7.4pt;color:#5f635a;white-space:nowrap}
.blatt>footer span:first-child{color:#23241f;font-weight:600}.blatt>footer .z{margin-left:auto;color:#23241f}
.titel{display:flex;flex-direction:column}.titel .gross{display:block;flex:1;width:210mm;min-height:110mm;margin:-12mm -12mm 0;object-fit:cover;background:#dfe3d8}.titel>.inhalt{flex:none;height:auto;padding:9mm 0 24mm}
.unter{display:flex;justify-content:space-between;margin:2mm 0 6mm;font-size:11pt;color:#5f635a}
table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{padding:1.1mm 2.4mm 1.1mm 0;text-align:left;vertical-align:top;font-weight:400;border-bottom:.18mm solid #dcdfd5}
td:last-child,th:last-child{padding-right:0}td.z,th.z{text-align:right;white-space:nowrap}thead th{color:#5f635a;font-size:7.8pt;vertical-align:bottom;border-bottom:.25mm solid #23241f}
b,th b{font-weight:600}tr{break-inside:avoid}.summe td,.summe th{font-weight:600;border-top:.25mm solid #23241f;border-bottom:0}
.was th{width:46mm;font-weight:600}.was .z{width:20mm}.was td,.was th{padding-top:1.35mm;padding-bottom:1.35mm}.was .summe td{font-weight:400}.was .summe .z{font-weight:600}
.gp-ms{display:flex;align-items:flex-end;gap:5mm;text-align:right}.gp-ms b{display:block;font-size:9pt}.gp-ms small{display:block;font-size:7.6pt;color:#5f635a;white-space:nowrap}
.gp-ms>svg{flex:none}header .gp-teile{margin:-6mm 0 0 auto}
.nr{display:inline-flex;align-items:center;justify-content:center;min-width:4.4mm;height:4.4mm;padding:0 .7mm;border:.22mm solid #23241f;border-radius:2.2mm;font:600 7pt/1 'IBM Plex Sans',system-ui,sans-serif;background:#fff}
.neben .inhalt{display:flex;gap:5mm}.neben .gp-leg{flex:1;min-width:0}.unter .gp-leg,.fluss .gp-leg{columns:3;column-gap:7mm;margin-top:5mm}
.gp-leg .gr{margin-bottom:3.4mm}.gp-leg h3{margin-bottom:1mm;padding-bottom:.8mm;border-bottom:.25mm solid #23241f;break-after:avoid}.gp-leg p{display:flex;align-items:baseline;gap:1.6mm;padding:.35mm 0;font-size:8.4pt;line-height:1.3;break-inside:avoid}
.gp-leg p .nr{flex:none;align-self:flex-start}.gp-leg p span{flex:1;min-width:0}.gp-leg em{font-style:normal;color:#5f635a;white-space:nowrap}.gp-leg .dazu{color:#5f635a;padding-top:.8mm}
.gp-zeichnung{padding:2mm 0 0 4mm}.gp-zeichnung svg{overflow:visible}.gp-zl{display:flex;flex-wrap:wrap;gap:1mm 6mm;margin:2.4mm 0 0 4mm;font-size:7.8pt;color:#5f635a}.gp-zl span{display:flex;align-items:center;gap:1.4mm}.gp-zl svg{width:9mm;height:3.6mm}
.gp-jahr{width:54mm;height:4.4mm}.pfl td{vertical-align:middle;padding-top:.65mm;padding-bottom:.65mm}.pfl th{padding-bottom:.4mm}.lat{color:#5f635a}.nrs{white-space:nowrap;overflow:hidden}.nrs .nr{margin-right:.8mm}
.fluss h2,.folge h2{margin:0 0 2mm}.fluss p,.folge .inhalt>p{max-width:150mm;margin-bottom:3mm;color:#3c3e37}.fluss table,.folge table{margin-bottom:9mm}.fluss h3,.folge h3{margin:0 0 1.2mm}.mat td:first-child{width:auto}
.mat td.z{padding-left:3mm}.hin{list-style:none;margin:0 0 6mm;padding:0}.hin li{padding:1.8mm 0;border-bottom:.18mm solid #dcdfd5}.hin small{display:block;font-size:8.2pt;color:#5f635a;max-width:160mm}.hin .warn b{color:#8c2f16}
.recht{font-size:8pt;color:#5f635a!important}
.blicke .inhalt{display:grid;grid-template-columns:1fr 1fr;gap:5mm;align-content:start}.blicke figure{margin:0}.blicke figure.breit{grid-column:1/-1}.blicke img{display:block;width:100%;height:auto}figcaption{margin-top:1.4mm;font-size:8.4pt;color:#5f635a}
.gp-leiste{position:fixed;z-index:9;top:0;left:0;right:0;display:flex;align-items:center;gap:16px;height:48px;padding:0 20px;background:#fff;border-bottom:1px solid #cfd3c8;font:400 14px/1.3 'IBM Plex Sans',system-ui,sans-serif}
.gp-leiste span{color:#5f635a}.gp-leiste button{margin-left:auto;height:34px;padding:0 16px;border:0;border-radius:4px;background:#23241f;color:#fff;font:600 14px 'IBM Plex Sans',system-ui,sans-serif;cursor:pointer}.gp-leiste button:focus-visible{outline:3px solid #8fa76a;outline-offset:2px}
@media print{html{background:#fff}body{padding:0}.gp-leiste{display:none}.blatt{margin:0;box-shadow:none;break-after:page}.blatt:last-of-type{break-after:auto}}`;
  function heft(D, E, bilder = {}, o = {}) {
    const fluss = [gehoelze(D, E), stauden(D, E), material(D), jahre(D, E), wissen(D)].filter(Boolean).map(h => `<section class="fluss">${h}</section>`);
    return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${esc(D.name)} – Gartenplan</title>${o.schrift ? `<link rel="stylesheet" href="${esc(o.schrift)}">` : ''}<style>${CSS}</style></head><body>${P.muster()}
<div class="gp-leiste"><b>${esc(D.name)}</b><span class="gp-zahl"></span><button type="button" class="gp-druck">Drucken / als PDF sichern</button></div>
${titelblatt(D, E, bilder, o)}${planblatt(D, E, bilder, o)}${ansichten(D, bilder, o)}${werkblaetter(D, E, o)}${fluss.join('')}
<template class="gp-folge"><section class="blatt folge"><div class="inhalt"></div>${FUSS(D, o)}</section></template></body></html>`; // prettier-ignore
  }
  // what stands in the window while the pictures are taken
  const warten = (o = {}) => `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Gartenplan</title>${o.schrift ? `<link rel="stylesheet" href="${esc(o.schrift)}">` : ''}<style>html{background:#eceee8}body{margin:0;min-height:100vh;display:grid;place-content:center;font:16px/1.5 'IBM Plex Sans',system-ui,sans-serif;color:#23241f}h1{margin:0 0 6px;font:700 28px/1.2 'Zen Kaku Gothic New','IBM Plex Sans',system-ui,sans-serif}p{margin:0;color:#5f635a}.gp-balken{width:320px;height:4px;margin:22px 0 10px;background:#cfd3c8;border-radius:2px;overflow:hidden}.gp-balken i{display:block;width:0;height:100%;background:#23241f}</style></head><body><main><h1>Dein Gartenplan entsteht</h1><p>Der Garten wird von oben und von den schönsten Plätzen aus aufgenommen.</p><div class="gp-balken"><i></i></div><p class="gp-weit">Der Garten wird gelesen</p></main></body></html>`; // prettier-ignore
  // ---------------- cutting the strips into sheets ----------------
  function umbruch(doc) {
    const muster = doc.querySelector('.gp-folge').content.firstElementChild;
    let ziel = null;
    const neu = vor => {
        const b = doc.importNode(muster, true);
        vor.parentNode.insertBefore(b, vor);
        return (ziel = b.querySelector('.inhalt'));
      },
      voll = () => ziel.scrollHeight > ziel.clientHeight + 1,
      // how much room is left, as a share of the sheet
      frei = () => 1 - (ziel.lastElementChild ? (ziel.lastElementChild.getBoundingClientRect().bottom - ziel.getBoundingClientRect().top) / ziel.clientHeight : 0);
    const strips = [...doc.querySelectorAll('.fluss')];
    const folgt = strips.map((s, i) => i > 0 && strips[i - 1].nextElementSibling === s);
    strips.forEach((s, i) => {
      // a strip goes on where the one before it ended, unless little is left there
      const an = folgt[i] && ziel && frei() > 0.3;
      if (!an) neu(s);
      for (const k of [...s.children]) {
        ziel.appendChild(k);
        if (!voll()) continue;
        const zeilen = k.tagName === 'TABLE' ? k.tBodies[0] : k.tagName === 'UL' ? k : null;
        if (!zeilen || zeilen.children.length < 2) {
          // (a heading stays with what follows it)
          const mit = [k];
          while (ziel.children.length > mit.length + 1 && /^H[23]$|^P$/.test(ziel.children[ziel.children.length - mit.length - 1].tagName)) mit.unshift(ziel.children[ziel.children.length - mit.length - 1]); // prettier-ignore
          neu(s);
          mit.forEach(e => ziel.appendChild(e));
          continue;
        }
        teile(s, k);
      }
      s.remove();
    });
    // a table (or list) row by row, its head again on every sheet
    function teile(s, t) {
      const kopie = () => {
          const c = t.cloneNode(false);
          for (const q of t.children) if (/^(COLGROUP|THEAD)$/.test(q.tagName)) c.appendChild(q.cloneNode(true));
          if (t.tagName === 'TABLE') c.appendChild(doc.createElement('tbody'));
          return c;
        },
        korb = c => (c.tagName === 'TABLE' ? c.tBodies[0] : c),
        Z = [...korb(t).children],
        davor = [];
      let c = kopie();
      t.replaceWith(c);
      Z.forEach((z, i) => {
        korb(c).appendChild(z);
        if (!voll()) return;
        z.remove();
        // fewer than three rows below a heading: the whole piece begins on the next sheet
        if (korb(c).children.length < 3 && i < 3) {
          let v = c.previousElementSibling;
          while (v && /^H[23]$|^P$/.test(v.tagName)) {
            davor.unshift(v);
            v = v.previousElementSibling;
          }
          const da = [...korb(c).children];
          c.remove();
          neu(s);
          davor.splice(0).forEach(e => ziel.appendChild(e));
          c = kopie();
          ziel.appendChild(c);
          da.forEach(e => korb(c).appendChild(e));
        } else {
          neu(s);
          c = kopie();
          ziel.appendChild(c);
        }
        korb(c).appendChild(z);
      });
    }
    const B = [...doc.querySelectorAll('.blatt')];
    B.forEach((b, i) => (b.querySelector('footer .z').textContent = `${i + 1} von ${B.length}`));
    const z = doc.querySelector('.gp-zahl');
    if (z) z.textContent = `${B.length} Blätter A4`;
    return B.length;
  }
  return { entwurf, heft, warten, umbruch, kurz, masstext, W, H };
})();
window.GGPAPIERBLATT = GGPAPIERBLATT;
