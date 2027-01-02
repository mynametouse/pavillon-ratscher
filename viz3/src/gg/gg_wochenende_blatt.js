// ===================== v25-praxis: the sheet „Dieses Wochenende“ in HTML – for the window beside the garden and for one page of paper (GGWOBLATT, pure) =====================
// What stands on it comes from gg/gg_wochenende_rein.js (GGWOREIN.blatt). The window and the paper show the same things: the two days on the left, what has to be asked, bought
// and packed on the right. One page A4, always: gg/gg_wochenende.js makes the letters smaller until it fits (passe).
//   GGWOBLATT.tage(D)      the days as a list (HTML)            GGWOBLATT.kaesten(D)   [{ id, titel, wert, zeilen: [{ text, wert, haken }], fuss }]
//   GGWOBLATT.kasten(k)    one of them as a list (HTML)         GGWOBLATT.seite(D, { stand, namen, fertig })   the page to print, a whole document
import { GBTRUPP } from '../gbau/gb_trupp.js';
import { GBHEFT } from '../gbau/gb_heft.js';
import { GGWOREIN } from './gg_wochenende_rein.js';
export const GGWOBLATT = (() => {
  const R = GGWOREIN;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // „Am Sonntagnachmittag liegt der Boden.“ | „Schritt 1 bis 10 von 39 sind getan.“
  const teile = s => {
    const m = /^(.*?[.])\s+(Schritt \d.*)$/.exec(s || '');
    return m ? [m[1], m[2]] : [s || '', ''];
  };
  const fuenf = e => GBHEFT.eur(Math.max(5, Math.round(e / 5) * 5));
  // ---------------- the days ----------------
  function zeile(z, t, D, vorher) {
    const q = R.zeileText(z, t),
      ab = q.zeit.split('–')[0],
      viele = D.P.vor.length > 1 && z.art === 'schritt' && z.p !== vorher,
      klein = [viele ? D.P.vor[z.p].name : '', q.klein, q.trocken ? 'Nur bei trockenem Wetter.' : ''].filter(Boolean);
    return (
      `<li class="${q.art}"><time title="${esc(q.zeit)}">${ab}</time><div>` +
      `<span>${q.nr ? `<b>${q.nr}</b>` : ''}${esc(q.titel)}</span>` +
      (q.tun && q.tun.length ? `<ul>${q.tun.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : '') +
      (klein.length ? `<small>${klein.map(esc).join(' · ')}</small>` : '') +
      '</div></li>'
    );
  }
  function tage(D) {
    return D.tage
      .map((t, i) => {
        const P = D.P && D.P.tage[i],
          kopf = `<header><b>${t.name}</b><span>${t.d}. ${R.MO[t.m - 1]}${t.feiertag ? ' · ' + esc(t.feiertag) : ''}</span><em>${esc(D.wetter[i].text)}</em></header>`;
        if (!P) return `<section class="gg-wo-tag">${kopf}</section>`;
        let vorher = -1;
        const Z = P.zeilen.map(z => {
          const h = zeile(z, t, D, vorher);
          if (z.art === 'schritt') vorher = z.p;
          return h;
        });
        if (P.frei > 1 && Z.length)
          Z.push(`<li class="frei"><time>${R.uhr(P.bis - P.frei)}</time><div><span>Frei</span></div></li>`);
        return `<section class="gg-wo-tag">${kopf}<ol>${Z.join('') || '<li class="frei"><time></time><div><span>Frei</span></div></li>'}</ol></section>`;
      })
      .join('');
  }
  // ---------------- what else has to be thought of ----------------
  function kaesten(D) {
    const L = [];
    if (D.P) {
      if (D.klaeren.length)
        L.push({
          id: 'klaeren',
          titel: 'Vorher klären',
          wert: D.klaeren.length === 1 ? 'eine Sache' : D.klaeren.length + ' Sachen',
          zeilen: D.klaeren.map(text => ({ text, haken: true })),
        });
      const E = D.einkauf;
      if (E.kaufen.length || E.nochDa.length)
        L.push({
          id: 'kaufen',
          titel: D.kaufTitel,
          wert: E.eur ? 'etwa ' + fuenf(E.eur) : '',
          zeilen: E.kaufen.map(z => ({
            text: R.kaufZeile(z),
            wert: z.eur ? GBHEFT.eur(Math.max(1, Math.round(z.eur))) : '',
            haken: true,
          })),
          fuss: [E.fracht.text, E.nochDa.length ? `Vom letzten Mal noch da? ${E.nochDa.join(', ')}.` : '']
            .filter(Boolean)
            .join(' '),
        });
      if (E.holz.length)
        L.push({
          id: 'holz',
          titel: 'Eigenes Holz bereitlegen',
          wert: E.holz.length === 1 ? 'ein Maß' : E.holz.length + ' Maße',
          zeilen: E.holz.map(z => ({ text: `${z.menge} ${z.was}`, haken: true })),
        });
      const W = D.werkzeug.gruppen.map(g => ({ text: g.liste.map(e => e.name).join(', '), kopf: g.name })),
        n = D.werkzeug.gruppen.reduce((s, g) => s + g.liste.length, 0) + D.werkzeug.schutz.length;
      if (D.werkzeug.schutz.length) W.push({ kopf: 'Schutz', text: D.werkzeug.schutz.join(', ') });
      if (D.strom.akkus > 0)
        W.push({
          kopf: 'Strom',
          text: `${D.strom.akkus === 1 ? 'eine Akkuladung' : D.strom.akkus + ' Akkuladungen'} (18 Volt, 5 Ah)`,
        });
      if (D.daheim.length) W.push({ kopf: 'Aus dem Garten', text: D.daheim.join(', ') });
      L.push({ id: 'packen', titel: 'Einpacken', wert: n + ' Dinge', zeilen: W });
      if (D.planB.length)
        L.push({
          id: 'regen',
          titel: 'Wenn es regnet',
          wert: '',
          zeilen: D.planB.map(q => ({ text: q.text.replace(/\.$/, ''), wert: R.dauer(q.min) })),
        });
    }
    if (D.garten.length)
      L.push({
        id: 'garten',
        titel: D.P ? 'Im Garten, wenn Zeit bleibt' : `Im Garten, ${R.MO[D.tage[0].m - 1]}`,
        wert: '',
        zeilen: D.garten.map(q => ({ text: q.text, wert: R.dauer(q.min) })),
      });
    return L;
  }
  const kasten = k =>
    `<ul class="gg-wo-liste">${k.zeilen
      .map(
        z =>
          `<li class="${z.haken ? 'haken' : ''}"><span>${z.kopf ? `<b>${esc(z.kopf)}:</b> ` : ''}${esc(z.text)}</span>${z.wert ? `<i>${esc(z.wert)}</i>` : ''}</li>`
      )
      .join('')}</ul>${k.fuss ? `<p>${esc(k.fuss)}</p>` : ''}`;
  // ---------------- the page to print ----------------
  const CSS = `
@page{size:A4 portrait;margin:11mm 12mm}
*{box-sizing:border-box}
html{background:#d9d6cf}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#1d1b18;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.leiste{position:sticky;top:0;display:flex;gap:12px;align-items:center;justify-content:center;padding:10px;background:#2b2823;color:#f3efe6;font-size:14px}
.leiste button{font:600 14px/1 inherit;font-family:inherit;padding:10px 16px;border:0;border-radius:9px;background:#b5632a;color:#fff;cursor:pointer}
.rahmen{width:210mm;min-height:297mm;margin:16px auto;padding:11mm 12mm;background:#fff;box-shadow:0 2px 18px rgba(0,0,0,.25)}
.blatt{width:186mm;font-size:var(--f,10pt);line-height:1.34}
h1{margin:0;font-size:2.1em;line-height:1.1;letter-spacing:-.01em}
.unter{display:flex;justify-content:space-between;gap:1em;margin:.25em 0 .7em;padding-bottom:.55em;border-bottom:1.5pt solid #1d1b18;font-size:1.06em}
.ziel{margin:0 0 .15em;font-size:1.42em;line-height:1.22;font-weight:700}
.dazu{margin:0 0 .6em;color:#4b463e}
.eilt{margin:0 0 .7em;padding:.45em .7em;border-left:3pt solid #b5632a;background:#f7ead9}
.spalten{display:grid;grid-template-columns:56fr 44fr;gap:0 7mm;align-items:start}
.gg-wo-tag{margin:0 0 .8em;break-inside:avoid}
.gg-wo-tag header{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 .6em;margin:0 0 .3em;padding:.25em .5em;background:#eceae3;border-radius:3pt}
.gg-wo-tag header b{font-size:1.15em}
.gg-wo-tag header em{margin-left:auto;font-style:normal;color:#4b463e}
ol,ul{list-style:none;margin:0;padding:0}
.gg-wo-tag ol>li{display:grid;grid-template-columns:3.1em 1fr;gap:.5em;padding:.24em 0;border-bottom:.4pt solid #cfcabf}
.gg-wo-tag time{font-variant-numeric:tabular-nums;color:#4b463e;text-align:right}
.gg-wo-tag .schritt span::before{content:"";display:inline-block;width:.78em;height:.78em;margin-right:.45em;border:.8pt solid #1d1b18;border-radius:1.5pt;vertical-align:-.06em}
.gg-wo-tag .schritt span b{margin-right:.4em}
.gg-wo-tag .schritt span b::after{content:"."}
.gg-wo-tag small{display:block;font-size:.88em;color:#4b463e}
.gg-wo-tag ol ul li{padding-left:.9em;position:relative}
.gg-wo-tag ol ul li::before{content:"";position:absolute;left:.15em;top:.55em;width:.3em;height:.3em;border-radius:50%;background:#4b463e}
.gg-wo-tag .anders,.gg-wo-tag .warten{background:#f6f4ee}
.gg-wo-tag .ende,.gg-wo-tag .frei{color:#4b463e}
.kasten{margin:0 0 .8em}
.kasten h2{display:flex;justify-content:space-between;gap:.6em;margin:0 0 .2em;padding-bottom:.15em;border-bottom:.8pt solid #1d1b18;font-size:1.05em}
.kasten h2 i{font-style:normal;font-weight:400;white-space:nowrap}
.kasten li{display:flex;justify-content:space-between;gap:.6em;padding:.1em 0}
.kasten li.haken span{padding-left:1.25em;text-indent:-1.25em}
.kasten li.haken span::before{content:"";display:inline-block;width:.72em;height:.72em;margin-right:.53em;border:.7pt solid #1d1b18;border-radius:1.5pt;vertical-align:-.04em}
.kasten li i{font-style:normal;color:#4b463e;white-space:nowrap}
.kasten p{margin:.25em 0 0;color:#4b463e}
.fuss{margin:.5em 0 0;padding-top:.4em;border-top:.5pt solid #cfcabf;font-size:.86em;color:#4b463e}
@media print{html{background:none}.leiste{display:none}.rahmen{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}}
.leiste .zu{display:none;background:#fff;color:#1d1b18}
@media screen and (max-width:700px){html:not(.mass){background:#fff}:not(.mass)>body{font-family:"IBM Plex Sans",system-ui,sans-serif}:not(.mass)>body .rahmen{width:auto;min-height:0;margin:0;padding:20px 16px calc(96px + env(safe-area-inset-bottom));box-shadow:none}:not(.mass)>body .blatt{width:auto;font-size:15px;line-height:1.45}
:not(.mass)>body .spalten{display:block}:not(.mass)>body .unter{display:block}:not(.mass)>body .unter span{display:block}:not(.mass)>body .gg-wo-tag{margin-bottom:18px}:not(.mass)>body .kasten{margin-bottom:18px}:not(.mass)>body .gg-wo-tag ol>li{padding:7px 0}:not(.mass)>body .kasten li{padding:4px 0}
.leiste{position:fixed;top:auto;right:0;bottom:0;left:0;z-index:2;justify-content:space-between;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:none}.leiste button{height:50px;padding:0 16px;border-radius:12px;font-size:15px;white-space:nowrap;box-shadow:0 6px 20px #0003}.leiste .zu{display:block}.leiste span{display:none}}`;
  function seite(D, o = {}) {
    const a = D.tage[0],
      name = D.we.name === 'Dieses Wochenende' ? D.we.name : `Wochenende ab ${a.d}. ${R.MO[a.m - 1]}`,
      K = kaesten(D),
      links = K.filter(k => k.id === 'regen' || k.id === 'garten'),
      rechts = K.filter(k => !links.includes(k)),
      box = k =>
        `<section class="kasten ${k.id}"><h2>${esc(k.titel)}${k.wert ? `<i>${esc(k.wert)}</i>` : ''}</h2>${kasten(k)}</section>`;
    return (
      `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(name)}: ${esc(D.we.text)} ${a.y}</title><style>${CSS}</style></head><body>` +
      `<div class="leiste"><button type="button" class="zu" onclick="close()">Zurück</button><button type="button" data-wo="druck">Drucken oder als PDF sichern</button><span>Eine Seite A4</span></div>` +
      `<div class="rahmen"><main class="blatt"><h1>${esc(name)}</h1><div class="unter"><span>${esc(D.we.text)} ${a.y}${D.we.fest ? ' · ' + esc(D.we.fest) : ''}</span><span>${esc(
        [GBTRUPP.ZU[D.n], ...(o.namen || [])].join(' · ')
      )}</span></div>` +
      (D.P
        ? `<p class="ziel">${esc(teile(D.saetze[0])[0])}</p><p class="dazu">${esc([teile(D.saetze[0])[1], ...D.saetze.slice(1), o.fertig || ''].filter(Boolean).join(' '))}</p>`
        : '<p class="ziel">Zwei Tage für den Garten.</p>') +
      (D.eilig.length ? `<p class="eilt">${D.eilig.map(esc).join('<br>')}</p>` : '') +
      `<div class="spalten"><div>${tage(D)}${links.map(box).join('')}</div><div>${rechts.map(box).join('')}</div></div>` +
      `<p class="fuss">Zeiten, Mengen und Preise sind geschätzt. ${esc(o.stand || '')} Wie jeder Schritt geht, steht im Bauheft.</p></main></div></body></html>`
    );
  }
  // the largest letters with which the page is no longer than the paper (a window of its own: w); → the size in points
  function passe(w) {
    const b = w && w.document && w.document.querySelector('.blatt');
    if (!b) return 0;
    const hoch = ((297 - 22 - 3) / 25.4) * 96,
      R = w.document.documentElement;
    let f = 11;
    // (a phone shows it as a page to read; measured is the paper)
    R.classList.add('mass');
    for (; f > 6.6; f -= 0.2) {
      b.style.setProperty('--f', f.toFixed(1) + 'pt');
      if (b.offsetHeight <= hoch) break;
    }
    R.classList.remove('mass');
    return f;
  }
  return { tage, kaesten, kasten, seite, passe, teile, esc };
})();
if (typeof window !== 'undefined') window.GGWOBLATT = GGWOBLATT;
