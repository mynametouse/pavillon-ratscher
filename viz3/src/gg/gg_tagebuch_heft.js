// ===================== natur-tagebuch: the diary as a booklet to print – pure (GGTBHEFT) =====================
// A4 sheets, each with everything in its place: a cover, a sheet per day with its photo, days without a photo where there is room, a sheet per standpoint with
// all photos through the months and „so soll es werden“, hours and costs per building beside the plan. Every sheet has a fixed height and nothing may
// run over it: long texts are measured in lines and go on to the next sheet at the end of a word.
//   GGTBHEFT.plane({ eintraege, standpunkte: [{ id, name, R }], plan, heute }) → { blaetter: [{ art, … }], bilder: [ids] }
//   GGTBHEFT.html(H, id => url, { soll: Map(standpoint → url) })              → the whole page
//   GGTBHEFT.umbrich(text, breit, hoch0, hoch) → pieces of the text, the first hoch0 lines high, the others hoch
import { GGTBREIN as R } from './gg_tagebuch_rein.js';
export const GGTBHEFT = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ZEICHEN = 80, // letters in a line of the text (178 mm, 11.5 pt) – reckoned a little short, so that nothing runs over
    ZEILEN = 41; // lines on a sheet of text alone
  const zeilen = (t, n = ZEICHEN) => t.split('\n').reduce((s, z) => s + Math.max(1, Math.ceil(z.length / n)), 0);
  function umbrich(t, n, h0, h) {
    const out = [];
    let rest = String(t || '').trim(),
      platz = h0;
    while (rest) {
      if (zeilen(rest, n) <= platz) {
        out.push(rest);
        break;
      }
      // as many lines as fit; the last paragraph is cut after a sentence if one ends near, else after a word
      let da = '',
        frei = platz;
      const Z = rest.split('\n');
      while (Z.length && zeilen(Z[0], n) <= frei) {
        frei -= zeilen(Z[0], n);
        da += (da ? '\n' : '') + Z.shift();
      }
      if (Z.length && frei >= 2) {
        const z = Z[0],
          max = frei * n;
        let k = z.lastIndexOf('. ', max - 1) + 1;
        if (k < max * 0.6) k = z.lastIndexOf(' ', max);
        if (k <= 0) k = max;
        da += (da ? '\n' : '') + z.slice(0, k).trim();
        Z[0] = z.slice(k).trim();
      }
      if (!da) {
        // not even one line here: the next sheet has room
        if (platz === h) {
          da = rest.slice(0, n * h);
          Z.splice(0, Z.length, rest.slice(n * h));
        } else da = '';
      }
      out.push(da);
      rest = Z.join('\n').trim();
      platz = h;
    }
    return out;
  }
  const werte = (e, plan) => {
    const p = R.finde(e.bau, plan);
    return [
      e.bau ? (p ? p.name : e.bau.name) : '',
      [e.wetter ? R.WETTER[e.wetter] : '', e.grad !== null ? e.grad + ' °C' : ''].filter(Boolean).join(', '),
      e.stunden ? R.std(e.stunden) : '',
      e.kosten ? R.eur(e.kosten) : '',
    ].filter(Boolean);
  };
  function plane(T) {
    const E = R.ordne(T.eintraege),
      B = [],
      bilder = new Set(),
      nimm = id => (bilder.add(id), id),
      S = R.summen(E, T.plan);
    if (!E.length) return { blaetter: [], bilder: [] };
    const letzte =
      [...E].reverse().find(e => e.fotos.length && e.fotos[0].w >= e.fotos[0].h) ||
      [...E].reverse().find(e => e.fotos.length);
    B.push({
      art: 'titel',
      bild: letzte ? { id: nimm(letzte.fotos[0].id), f: letzte.fotos[0] } : null,
      von: E[0].tag,
      bis: E[E.length - 1].tag,
      ges: S.ges,
    });
    // the last sheet and the lines still free on it: a day without a photo goes there if it fits, else it begins a sheet
    let offen = null;
    const blatt = (b, rest) => {
      B.push(b);
      offen = { b, rest };
    };
    for (const e of E) {
      if (!e.fotos.length) {
        const n = zeilen(e.text || '') + 6;
        if (n <= ZEILEN) {
          if (!offen || n > offen.rest) blatt({ art: 'worte', L: [] }, ZEILEN);
          (offen.b.L = offen.b.L || []).push({ e, text: e.text, werte: werte(e, T.plan) });
          offen.rest -= n;
          continue;
        }
      }
      const f = e.fotos[0],
        // how high the photo stands on the sheet (mm): as broad as the text when the words are few
        nT = zeilen(e.text || ''),
        breit = f ? f.w / f.h : 1,
        max = breit < 1 ? 122 : nT > 14 ? 96 : 134,
        hoch = f ? Math.min(max, 178 / breit) : 0,
        // an upright one has its words beside it when they fit there
        neben = !!f && breit < 1 && zeilen(e.text || '', 34) <= 17,
        weitere = e.fotos.slice(1), // small, four in a row
        reihen = Math.ceil(weitere.length / 4),
        frei = Math.max(3, ZEILEN - Math.ceil((hoch + (f ? 9 : 0) + (reihen ? reihen * 34 + 2 : 0)) / 5.35)),
        teile = neben ? [e.text || ''] : umbrich(e.text, ZEICHEN, frei, ZEILEN);
      blatt(
        {
          art: 'tag',
          e,
          bild: f ? { id: nimm(f.id), f, hoch: Math.round(hoch * 10) / 10 } : null,
          neben,
          weitere: weitere.map(q => ({ id: nimm(q.id), f: q })),
          text: teile[0] || '',
          werte: werte(e, T.plan),
        },
        frei - (neben ? 0 : zeilen(teile[0] || ''))
      );
      for (const t of teile.slice(1)) blatt({ art: 'weiter', e, text: t }, ZEILEN - zeilen(t));
    }
    for (const s of T.standpunkte || []) {
      if (s.R.length < 2) continue;
      const W = R.reihenWorte(s.R);
      // six to a sheet, the plan's picture after the last
      const K = s.R.map((r, i) => ({ id: nimm(r.f.id), f: r.f, wort: W[i], tag: r.e.tag }));
      K.push({ soll: s.id, f: s.R[0].f, wort: 'So soll es werden' });
      for (let i = 0; i < K.length; i += 6)
        B.push({ art: 'reihe', s: { id: s.id, name: s.name }, L: K.slice(i, i + 6), weiter: i > 0 });
    }
    if (S.ges.stunden || S.ges.kosten)
      for (let i = 0; i < S.je.length; i += 16)
        B.push({ art: 'summe', je: S.je.slice(i, i + 16), ges: S.ges, letzte: i + 16 >= S.je.length });
    return { blaetter: B, bilder: [...bilder] };
  }
  const CSS = `@page{size:A4;margin:0}*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;background:#d9d5ca;color:#2d2b26;font:400 11.5pt/5.35mm "Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif}
.b{position:relative;width:210mm;height:297mm;margin:8mm auto;padding:18mm 16mm 20mm;background:#fff;overflow:hidden;box-shadow:0 2px 14px rgba(0,0,0,.25);break-after:page;break-inside:avoid}
.b:last-child{break-after:auto}.nr{position:absolute;left:0;right:0;bottom:10mm;text-align:center;font-size:10pt;color:#8a8372}
.d{font:500 8.6pt/1.2 "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.07em;text-transform:uppercase;color:#8a5a2b}
h1{margin:0;font-weight:600;font-size:38pt;line-height:1.08;letter-spacing:-.01em}h2{margin:2mm 0 3mm;font-weight:600;font-size:21pt;line-height:1.16;overflow-wrap:anywhere}h3{margin:0;font-weight:600;font-size:13.5pt;line-height:1.2}
p{margin:0;overflow-wrap:anywhere}.t p:empty::after{content:"\\00a0"}
figure{margin:0}figure img{display:block;width:100%;height:100%;object-fit:cover;background:#eee8da}
.foto{margin:0 0 5mm}.neben{display:flex;gap:8mm;align-items:flex-start}.neben .foto{flex:none;margin:0}.neben>div{flex:1;min-width:0}.neben .w{flex-direction:column;gap:.4mm}.danach{margin-top:9mm;padding-top:7mm;border-top:.3mm solid #ddd4c0}.w{display:flex;flex-wrap:wrap;gap:1mm 6mm;margin:0 0 4mm;color:#6e6757;font-size:11pt}
.wt{display:flex;flex-wrap:wrap;gap:4mm;margin:5mm 0 0}.wt figure{flex:none}
.titel{display:flex;flex-direction:column}.titel .foto{width:178mm;height:133mm;margin:16mm 0 12mm}.titel .u{margin-top:3mm;font-size:16pt;line-height:1.3;color:#6e6757}
.z{display:flex;gap:14mm;margin-top:auto}.z b{display:block;font-weight:600;font-size:24pt;line-height:1.1}.z span{color:#6e6757;font-size:10.5pt}
.k{padding:0 0 6mm;margin:0 0 6mm;border-bottom:.3mm solid #ddd4c0}.k:last-of-type{border:0}.k h3{margin:1mm 0 1.4mm;font-size:15pt}.k .w{margin-bottom:1.6mm}
.g{display:grid;grid-template-columns:1fr 1fr;gap:6mm 6mm;margin-top:6mm}.g figure img{height:auto;aspect-ratio:4/3}.g figcaption{margin-top:1.4mm;font-size:12pt}.g figcaption small{float:right;color:#8a8372;font-size:10pt}
.g .leer{aspect-ratio:4/3;display:grid;place-content:center;border:.3mm dashed #c9bda1;color:#8a8372}
table{width:100%;border-collapse:collapse;margin-top:6mm;font-size:11pt}th{font:500 8.4pt/1.3 "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.05em;text-transform:uppercase;text-align:left;color:#8a8372;padding:0 2mm 2mm 0;border-bottom:.3mm solid #2d2b26}
td{padding:2.6mm 2mm 2.6mm 0;border-bottom:.2mm solid #ddd4c0;vertical-align:top}td small{display:block;color:#8a8372;font-size:9.6pt;line-height:1.35}td.r,th.r{text-align:right;white-space:nowrap}tr.s td{border:0;font-weight:600;padding-top:4mm}
.fein{margin-top:6mm;font-size:9.6pt;line-height:1.4;color:#8a8372}
.leiste{position:sticky;top:0;z-index:2;display:flex;justify-content:center;align-items:center;gap:14px;padding:10px;background:#2b2822;color:#efe9da;font:400 14px/1.4 system-ui,sans-serif}.leiste button{height:36px;padding:0 18px;border:0;border-radius:9px;background:#8a5a2b;color:#fff;font:600 14px system-ui,sans-serif;cursor:pointer}
.leiste :is(.weg,.kurz){display:none}
@media screen{.b{zoom:var(--gp-z,1)}}
@media screen and (max-width:700px){body{padding-bottom:calc(80px + env(safe-area-inset-bottom))}.leiste{position:fixed;top:auto;right:0;bottom:0;left:0;justify-content:space-between;padding:10px 10px calc(10px + env(safe-area-inset-bottom))}.leiste :is(.wie,.lang){display:none}.leiste :is(.weg,.kurz){display:inline}.leiste button{height:48px;white-space:nowrap}.leiste .weg{background:#efe9da;color:#2b2822}}
@media print{body{background:#fff}.b{margin:0;box-shadow:none}.leiste{display:none}}`;
  const absatz = t =>
    `<div class="t">${String(t || '')
      .split('\n')
      .map(z => `<p>${esc(z)}</p>`)
      .join('')}</div>`;
  function zeitspanne(a, b) {
    if (a.slice(0, 7) === b.slice(0, 7)) return R.monat(a) + ' ' + a.slice(0, 4);
    return a.slice(0, 4) === b.slice(0, 4)
      ? `${R.monat(a)} bis ${R.monat(b)} ${b.slice(0, 4)}`
      : `${R.monat(a)} ${a.slice(0, 4)} bis ${R.monat(b)} ${b.slice(0, 4)}`;
  }
  function html(H, url, o = {}) {
    const bild = id => {
      const u = url(id);
      return u ? `<img src="${esc(u)}" alt="">` : '';
    };
    const kopf = e => `<div class="d">${esc(R.lang(e.tag))}${e.zeit ? ' · ' + e.zeit + ' Uhr' : ''}</div>`,
      w = L => (L.length ? `<div class="w">${L.map(q => `<span>${esc(q)}</span>`).join('')}</div>` : ''),
      // days without a photo, one below the other
      kurze = L =>
        L.map(
          q =>
            `<section class="k">${kopf(q.e)}<h3>${esc(q.e.titel || R.datum(q.e.tag))}</h3>${w(q.werte)}${absatz(q.text)}</section>`
        ).join(''),
      danach = b => (b.L && b.L.length ? `<div class="danach">${kurze(b.L)}</div>` : '');
    const A = {
      titel: b =>
        `<div class="d">Garten bei Ratscher</div><h1>Bautagebuch</h1><div class="u">${zeitspanne(b.von, b.bis)}</div>${b.bild ? `<figure class="foto">${bild(b.bild.id)}</figure>` : ''}<div class="z"><div><b>${b.ges.tage}</b><span>${b.ges.tage === 1 ? 'Tag' : 'Tage'}</span></div><div><b>${b.ges.fotos}</b><span>${b.ges.fotos === 1 ? 'Foto' : 'Fotos'}</span></div>${b.ges.stunden ? `<div><b>${R.de(b.ges.stunden)}</b><span>Stunden</span></div>` : ''}${b.ges.kosten ? `<div><b>${R.eur(b.ges.kosten)}</b><span>ausgegeben</span></div>` : ''}</div>`,
      tag: b => {
        const f = b.bild && b.bild.f,
          br = f ? Math.min(178, b.bild.hoch * (f.w / f.h)) : 0,
          foto = f
            ? `<figure class="foto" style="width:${br.toFixed(1)}mm;height:${b.bild.hoch}mm">${bild(b.bild.id)}</figure>`
            : '',
          text = w(b.werte) + absatz(b.text);
        return (
          kopf(b.e) +
          `<h2>${esc(b.e.titel || R.datum(b.e.tag))}</h2>` +
          (b.neben ? `<div class="neben">${foto}<div>${text}</div></div>` : foto + text) +
          (b.weitere.length
            ? `<div class="wt">${b.weitere
                .map(q => {
                  const r = q.f.w / q.f.h,
                    k = Math.min(41, 30 * r);
                  return `<figure style="width:${k.toFixed(1)}mm;height:${(k / r).toFixed(1)}mm">${bild(q.id)}</figure>`;
                })
                .join('')}</div>`
            : '') +
          danach(b)
        );
      },
      weiter: b => kopf(b.e) + `<h2>${esc(b.e.titel || R.datum(b.e.tag))}</h2>` + absatz(b.text) + danach(b),
      worte: b => kurze(b.L),
      reihe: b =>
        `<div class="d">Von derselben Stelle</div><h2>${esc(b.s.name)}</h2><div class="g">${b.L.map(q => {
          const m = q.soll
            ? o.soll && o.soll.get(q.soll)
              ? `<img src="${esc(o.soll.get(q.soll))}" alt="">`
              : ''
            : bild(q.id);
          return q.soll && !m
            ? ''
            : `<figure>${m}<figcaption>${esc(q.wort)}${q.tag ? `<small>${esc(R.datum(q.tag))}</small>` : ''}</figcaption></figure>`;
        }).join('')}</div>`,
      summe: b =>
        `<h2>Stunden und Kosten</h2><table><tr><th>Bau</th><th class="r">Stunden</th><th class="r">geschätzt</th><th class="r">Kosten</th><th class="r">geschätzt</th></tr>${b.je
          .map(
            q =>
              `<tr><td>${esc(q.name)}<small>${q.n} ${q.n === 1 ? 'Seite' : 'Seiten'}</small></td><td class="r">${q.stunden ? R.de(q.stunden) : '–'}</td><td class="r">${q.plan ? R.de(q.plan.std) : ''}</td><td class="r">${q.kosten ? R.eur(q.kosten) : '–'}</td><td class="r">${q.plan ? R.eur(q.plan.eigen) + (q.plan.alles > q.plan.eigen ? `<small>bis ${R.eur(q.plan.alles)}</small>` : '') : ''}</td></tr>`
          )
          .join(
            ''
          )}${b.letzte ? `<tr class="s"><td>Zusammen</td><td class="r">${R.de(b.ges.stunden)}</td><td></td><td class="r">${R.eur(b.ges.kosten)}</td><td></td></tr>` : ''}</table><p class="fein">${b.je.some(q => q.plan && q.plan.alles > q.plan.eigen) ? 'Geschätzt nach dem Plan: Material von „mit eigenem Holz“ bis „alles gekauft“, Stunden als Faustwert für den Selbstbau.' : 'Geschätzt nach dem Plan: Material gekauft, Stunden als Faustwert für den Selbstbau.'}</p>`,
    };
    return (
      `<!doctype html><html lang="de" style="--gp-z:${o.zoom || 1}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Bautagebuch</title><style>${CSS}</style></head><body>` +
      (o.leiste
        ? `<div class="leiste"><button type="button" class="weg" data-heft="weg">Zurück</button><button type="button" data-heft="druck"><span class="lang">Drucken oder als PDF sichern</span><span class="kurz">Drucken, PDF</span></button><span class="wie">${H.blaetter.length} Seiten A4</span></div>`
        : '') +
      H.blaetter
        .map(
          (b, i) => `<section class="b ${b.art}">${A[b.art](b)}${i ? `<div class="nr">${i + 1}</div>` : ''}</section>`
        )
        .join('') +
      '</body></html>'
    );
  }
  return { plane, html, umbrich, zeilen, ZEICHEN, ZEILEN };
})();
if (typeof window !== 'undefined') window.GGTBHEFT = GGTBHEFT;
