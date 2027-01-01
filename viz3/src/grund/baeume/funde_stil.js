// planer: how the panel of „Das habe ich gefunden“ looks (funde.js puts it into the page once). Colours and shapes are those of today's garden planner
// (shell/css/layout.css: --paper, --ink, --plate …), with their values as a fallback for the small page.
export const FUNDESTIL = `
.gp-fu{--p:var(--paper,#eceee8);--i:var(--ink,#23241f);--m:var(--muted,#5d6158);--l:var(--line,#cfd3c8);--t:var(--plate,#e2e5dd);--gut:#3f6b3a;--weg:#9c3a2a;
  box-sizing:border-box;display:flex;flex-direction:column;gap:11px;width:100%;height:100%;min-height:0;padding:16px 16px 14px;overflow:hidden auto;
  background:var(--p);color:var(--i);font:400 13.5px/1.4 var(--f-body,"IBM Plex Sans",system-ui,-apple-system,"Segoe UI",sans-serif)}
.gp-fu *{box-sizing:border-box}
.gp-fu [hidden]{display:none!important}
.gp-fu>*{flex:none}
.gp-fu h2{margin:0;font:700 18px/1.25 var(--f-display,"Zen Kaku Gothic New",system-ui,sans-serif)}
.gp-fu p{margin:0}
.gp-fu-zahl{margin-top:3px!important;font-size:14px}
.gp-fu-boden{display:flex;align-items:baseline;gap:10px;margin-top:6px!important;font-size:12.5px;line-height:1.35;color:var(--m)}
.gp-fu-boden span{flex:1;min-width:0}
.gp-fu-boden i{margin-right:5px;color:var(--gut);font-style:normal;font-weight:700}
.gp-fu-boden .gp-fu-link{flex:none;padding:0;color:var(--i);font-size:12.5px}
.gp-fu button,.gp-fu select{font:500 13px/1.2 var(--f-body,"IBM Plex Sans",system-ui,-apple-system,"Segoe UI",sans-serif);color:inherit}
.gp-fu button{cursor:pointer}
.gp-fu button:disabled{opacity:.4;cursor:default}
.gp-fu button:focus-visible,.gp-fu select:focus-visible,.gp-fu input:focus-visible{outline:2px solid #2f6fb3;outline-offset:2px}
.gp-fu-k{min-height:34px;padding:7px 13px;border:1px solid var(--l);border-radius:999px;background:var(--p)}
.gp-fu-k:hover:not(:disabled){border-color:var(--m)}
.gp-fu-k.voll{border-color:var(--i);background:var(--i);color:var(--p)}
.gp-fu-k.voll:hover{background:#3b3d35}
.gp-fu-k.ja{border-color:var(--gut);background:var(--gut);color:#fff}
.gp-fu-k.ja:hover{background:#345a30}
.gp-fu-k.nein{color:var(--weg)}
.gp-fu-k.nein:hover{border-color:var(--weg)}
.gp-fu-k kbd{margin-left:7px;padding:1px 5px;border-radius:4px;background:rgba(127,127,127,.22);font:500 11.5px/1.3 var(--f-body,system-ui,sans-serif)}
.gp-fu-r{display:flex;align-items:center;gap:8px}
.gp-fu-r>.gp-fu-k{flex:1 1 0}
.gp-fu-link{padding:4px 0;border:0;background:none;text-decoration:underline;text-decoration-color:var(--l);text-underline-offset:3px}
.gp-fu-link:hover{text-decoration-color:currentColor}
@media (pointer:coarse){.gp-fu-link{min-height:32px}}
/* the one place that changes: what is uncertain, or the thing chosen */
.gp-fu-karte{display:flex;flex-direction:column;gap:9px;padding:12px;border-radius:12px;background:var(--t)}
.gp-fu-karte b{font-weight:600}
.gp-fu-titel{display:flex;align-items:baseline;gap:8px}
.gp-fu-titel b{flex:1;min-width:0;font:700 15px/1.25 var(--f-display,"Zen Kaku Gothic New",system-ui,sans-serif);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gp-fu-titel small{color:var(--m);font-size:12px;white-space:nowrap}
.gp-fu-herkunft{color:var(--m);font-size:12px;line-height:1.35}
.gp-fu-frage{display:flex;align-items:center;gap:8px}
.gp-fu-frage i{flex:none;width:18px;height:18px;border:1.6px dashed var(--i);border-radius:50%;text-align:center;font:700 12px/15px var(--f-body,system-ui,sans-serif)}
.gp-fu-zeile{display:grid;grid-template-columns:48px 1fr 52px;align-items:center;gap:8px;min-height:26px}
.gp-fu-zeile>span:last-child{text-align:right;font-variant-numeric:tabular-nums}
.gp-fu-zeile select{grid-column:2/4;width:100%;min-width:0;height:32px;padding:0 8px;border:1px solid var(--l);border-radius:8px;background:var(--p)}
.gp-fu-zeile input{width:100%;min-width:0;margin:0;accent-color:var(--i)}
.gp-fu-zwei{grid-template-columns:48px 1fr 1fr}
.gp-fu-zeile.gp-fu-zwei select{grid-column:auto;padding:0 6px}
.gp-fu-masse>span:last-child{grid-column:2/4;display:flex;align-items:center;gap:7px}
.gp-fu-masse input{flex:1;height:32px;padding:0 8px;border:1px solid var(--l);border-radius:8px;background:var(--p);text-align:right}
.gp-fu-such{display:flex;align-items:center;gap:10px}
.gp-fu-such i{flex:none;width:16px;height:16px;border:2px solid var(--l);border-top-color:var(--i);border-radius:50%;animation:gp-fu-dreh .9s linear infinite}
@keyframes gp-fu-dreh{to{transform:rotate(1turn)}}
@media (prefers-reduced-motion:reduce){.gp-fu-such i{animation-duration:3s}}
/* two questions the photo cannot answer (nachfrage.js) */
.gp-fu-fragen{display:flex;flex-direction:column;gap:11px}
.gp-fr{padding:10px 12px 12px;border-radius:12px;background:var(--t)}
.gp-fr b{font-weight:600}
.gp-fr p,.gp-fr-wort{font-size:12.5px;line-height:1.4}
.gp-fr-wort,.gp-fr-n{color:var(--m)}
.gp-fr-n{display:flex;justify-content:space-between;align-items:baseline;margin:-5px 2px 0;font-size:12.5px}
.gp-fr-n .gp-fu-link{color:var(--i);font-size:12.5px}
.gp-fr .gp-fu-wz{grid-template-columns:repeat(4,minmax(0,1fr));margin-top:8px}
.gp-fr .gp-fu-wz button{padding-inline:0;font-size:12px;letter-spacing:-.005em}
.gp-fr .gp-fu-wz .gp-fr-ja{grid-column:1/-1}
.gp-fr[data-frage=dach] .gp-fu-wz button{font-size:11.5px;letter-spacing:-.02em}
/* the shed's roof: drawings of this very shed (daten/kleindach.js) */
.gp-fr[data-frage=klein] .gp-fu-wz button{justify-content:flex-end;gap:2px;font-size:11.5px;letter-spacing:-.02em}
.gp-fr[data-frage=klein] .gp-fu-wz .gp-fr-bild{width:100%;max-width:56px;height:42px;stroke-width:1.3}
.gp-fr .gp-fr-bild .gp-fr-hof{stroke:var(--p);stroke-width:4.4}
.gp-fr .gp-fr-bild .gp-fr-pfeil{stroke:#2f6fb3;stroke-width:2.2}
.gp-fr[data-frage=klein] .gp-fr-weiss{justify-content:center!important}
.gp-fr[data-frage=klein] .gp-fr-weiss:nth-child(n+5){grid-column:1/-1;flex-direction:row;min-height:32px;padding-block:3px}
.gp-fr[data-frage=klein] .gp-fr-weiss:nth-child(n+5) svg{width:18px;height:18px}
.gp-fu-samt label{display:contents}
.gp-fu-samt select{grid-column:2}
.gp-fu-dreher{display:grid;place-items:center;min-height:32px;padding:0;border-radius:8px}
.gp-fu-dreher svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
/* what one can set */
.gp-fu-tipp{min-height:19px;margin-bottom:8px!important;font-weight:600}
.gp-fu-tipp.leise{color:var(--m);font-weight:400;font-size:12.5px;line-height:1.4}
.gp-fu-wz{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.gp-fu-wz button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:50px;padding:5px 4px 4px;border:1px solid var(--l);border-radius:10px;background:var(--p);font-size:12.5px}
.gp-fu-wz button:hover{border-color:var(--m)}
.gp-fu-wz button[aria-pressed="true"]{border-color:var(--i);background:var(--i);color:var(--p)}
.gp-fu-wz svg{display:block;width:24px;height:22px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
/* what stands where somebody has clicked on the photo (tippen.js) */
.gp-fu-was button{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:66px;padding:7px 8px 6px;border-radius:10px}
/* (the way on stays in sight, whatever else there is to say above it) */
.gp-fu-unten{position:sticky;bottom:-14px;z-index:2;margin:auto -16px -14px;padding:2px 16px 14px;display:flex;flex-direction:column;gap:8px;background:var(--p);box-shadow:0 -8px 8px var(--p)}
.gp-fu-unten .gp-fu-weiter{min-height:42px;font-size:14.5px}
.gp-fu-unten p{color:var(--m);font-size:12.5px;text-align:center}
.gp-fu-unten .gp-fu-link{align-self:center;color:var(--m);font-size:12.5px}
.gp-fu-unten .gp-fu-notiz{text-align:left;line-height:1.35}
.gp-fu-paar{display:flex;flex-wrap:wrap;justify-content:center;gap:0 18px}
.gp-fu-notiz.laeuft::before{content:"";display:inline-block;width:9px;height:9px;margin-right:7px;border:2px solid var(--l);border-top-color:var(--i);border-radius:50%;vertical-align:-1px;animation:gp-fu-dreh .9s linear infinite}
/* while the services are asked */
.gp-fu-balken{height:6px;border-radius:3px;background:var(--l);overflow:hidden}
.gp-fu-balken i{display:block;height:100%;width:0;border-radius:3px;background:var(--gut);transition:width .5s}
.gp-fu-schritt{display:flex;gap:8px}
.gp-fu-schritt .gp-fu-weiter{flex:1}
.gp-fu-rund{flex:none;display:grid;place-items:center;width:42px;height:42px;padding:0}
.gp-fu-rund svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
@media (hover:none) and (pointer:coarse){.gp-fu-k kbd{display:none}}
/* a low laptop window: a house with all it can be told, the tools and the way on, without a bar to scroll (that a wall takes a door, its plus says, too) */
@media (min-width:701px) and (max-height:700px){
.gp-fu-mehr,.gp-fu.gewaehlt .gp-fu-tipp:not(.leise){display:none}
.gp-fu{gap:9px;padding-top:13px}
.gp-fu-karte{gap:8px;padding:10px 12px}
.gp-fu-wz button{min-height:46px;padding:4px 4px 3px}
}
/* a phone: the seven tools one row, and the way on stays in sight while the rest slides beneath it */
@media (max-width:700px){
.gp-fu{padding-bottom:10px}
.gp-fu-dazu .gp-fu-wz{grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}
.gp-fu-wz button{padding:5px 0 4px;font-size:11px}
.gp-fu-dazu .gp-fu-wz button{font-size:10.5px;letter-spacing:-.01em}
.gp-fu-unten{display:contents}
.gp-fu-unten p{color:var(--m);font-size:12.5px;text-align:center}
.gp-fu-schritt{position:sticky;bottom:-10px;z-index:2;margin:auto -16px 0;padding:9px 16px 10px;border-top:1px solid var(--l);background:var(--p)}
}
`;
