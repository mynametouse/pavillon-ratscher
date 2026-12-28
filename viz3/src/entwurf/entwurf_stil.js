// ===================== entwurf 24: how „Vorschläge für dein Grundstück“ looks (ENTSTIL) =====================
// In the letters and colours of the program (viz3/shell/css/layout.css; docs/planer/schoenheit.md): paper, ink, one dark button in each view, light and dark. On a page without them the values
// behind the commas hold. The photos and the plan are the colour in here, everything round them is quiet.
export const ENTSTIL = `
.entw.ew{--ep:var(--paper,#eceee8);--et:var(--ink,#23241f);--em:var(--muted,#666a61);--el:var(--line,#cfd3c8);--ef:var(--gg-feld,#f6f7f3);--es:var(--gg-sel,#f4c542);--eh:var(--larch,#9b6a3a);--en:var(--gg-warnfg,#8a3b1c);--ej:var(--gg-okfg,#2f5a2c);
grid-template:54px minmax(0,1fr)/minmax(0,1fr) min(456px,40vw);background:var(--ef);color:var(--et);font-size:14px;line-height:1.42}
.entw.ew.garten{grid-template-columns:326px minmax(0,1fr)}
.entw.ew button{border-radius:9px}.entw.ew :focus-visible{outline:2px solid var(--eh);outline-offset:2px}
.entw.ew .entw-kopf{background:var(--ep);border-color:var(--el);gap:10px;padding:0 14px 0 18px}
.entw.ew .entw-lauf{min-width:0;color:var(--em);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.entw.ew .entw-x{width:32px;height:32px;line-height:1;border:1px solid var(--el)}
.ew :where(h3,h4,p,ul){margin:0;padding:0}.ew :where(ul){list-style:none}
.ew h3{font:600 20px/1.2 var(--f-display,inherit)}.ew h4{font:600 13.5px/1.3 var(--f-body,inherit)}
.ew-leise{color:var(--em)}
.entw.ew .ew-b{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:34px;padding:6px 13px;box-shadow:inset 0 0 0 1px var(--el);font-weight:500;white-space:nowrap}
.entw.ew .ew-b:hover:not(:disabled){box-shadow:inset 0 0 0 1px var(--em)}.entw.ew .ew-b:disabled{opacity:.38;cursor:default}
.entw.ew .ew-haupt{background:var(--et);color:var(--ep);box-shadow:none;font-weight:600}.entw.ew .ew-haupt:hover:not(:disabled){box-shadow:none;opacity:.87}
.entw.ew .ew-rund{width:34px;padding:0;font-size:17px}
.entw.ew .ew-text{padding:4px 0;color:var(--em);text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--el)}.entw.ew .ew-text:hover{color:var(--et)}
/* the two ways to look at it */
.ew-schalter{display:flex;padding:3px;border-radius:11px;background:var(--ef);box-shadow:inset 0 0 0 1px var(--el);margin-left:10px}
.entw.ew .ew-schalter button{padding:4px 14px;border-radius:8px;color:var(--em);font-weight:500}.entw.ew .ew-schalter button[aria-selected=true]{background:var(--ep);color:var(--et);box-shadow:0 0 0 1px var(--el);font-weight:600}
.ew-links{overflow:auto;min-height:0;overscroll-behavior:contain;scrollbar-width:thin}
.ew-rechts{display:flex;flex-direction:column;min-width:0;min-height:0;border-left:1px solid var(--el);background:var(--ep)}
.garten .ew-links{background:var(--ep)}
.ew-tisch{position:relative;flex:1;min-height:120px;overflow:hidden;background:#eef0e8}
.ew-unten{flex:none;border-top:1px solid var(--el);background:var(--ep)}
/* what somebody would like to do: photos to click */
.ew-w{padding:20px 22px 34px;max-width:1080px}
.ew-w>p{margin:5px 0 13px;color:var(--em);max-width:68ch}
.ew-start{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 17px}
.ew-start span{color:var(--em);margin-right:4px}
.entw.ew .ew-chip{min-height:32px;padding:4px 13px;border-radius:99px;box-shadow:inset 0 0 0 1px var(--el);background:var(--ep)}
.entw.ew .ew-chip:hover{box-shadow:inset 0 0 0 1px var(--em)}.entw.ew .ew-chip[aria-pressed=true]{background:var(--et);color:var(--ep);box-shadow:none}
.entw.ew .ew-chip.zeig[aria-pressed=true]{background:var(--eh)}
.ew-kacheln{display:grid;grid-template-columns:repeat(auto-fill,minmax(142px,1fr));gap:15px 12px;align-items:start}
.entw.ew .ew-k{position:relative;display:block;padding:0;text-align:left;border-radius:11px;min-width:0}
.ew-foto{position:relative;display:block;aspect-ratio:3/2;border-radius:11px;overflow:hidden;background:var(--ep);box-shadow:inset 0 0 0 1px var(--el)}
.ew-foto img,.ew-foto svg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.ew-foto img.abend{opacity:0}
.ew-k:is(:hover,:focus-visible) .ew-foto img.abend{opacity:1}
.ew-k .n{display:block;margin:6px 2px 0;line-height:1.28;overflow-wrap:anywhere}.ew-k .s{display:block;margin:1px 2px 0;font-size:12.5px;color:var(--em)}
.ew-k[aria-pressed=true] .ew-foto::after{content:'';position:absolute;inset:0;border-radius:inherit;border:3px solid var(--et)}.ew-k[aria-pressed=true] .n{font-weight:600}
.ew-haken{position:absolute;right:7px;top:7px;display:none;width:24px;height:24px;border-radius:50%;background:var(--et);color:var(--ep);font:600 14px/24px var(--f-body,sans-serif);text-align:center}
.ew-k[aria-pressed=true] .ew-haken{display:block}
.ew-k .nein{color:var(--en)}
.ew-frage{display:grid;grid-template-columns:210px 1fr;gap:4px 16px;padding:13px 0;border-top:1px solid var(--el);align-items:start}.ew-frage:first-of-type{margin-top:26px}
.ew-frage h4{padding-top:6px}.ew-frage>div{display:flex;flex-wrap:wrap;gap:6px}.ew-frage p{grid-column:2;color:var(--em);font-size:13px}
.ew-befund{columns:2 300px;column-gap:26px;margin-top:9px!important}.ew-befund li{break-inside:avoid;padding:0 0 10px;font-size:13px}.ew-befund b{display:block;font-weight:600}.ew-befund span{color:var(--em)}
.ew-abs{margin-top:26px}
/* under the small plan: which garden it is */
.ew-idee{padding:13px 16px 15px}.ew-idee h3{display:flex;align-items:center;gap:4px;font-size:18px}.ew-idee h3 span{flex:1;min-width:0}
.ew-idee p{margin:3px 0 0;font-size:13.5px}.ew-idee .zahl{color:var(--em);margin-top:5px}.ew-idee .nein{color:var(--en)}
.ew-tat{display:flex;gap:8px;margin-top:12px}.ew-tat .ew-haupt{flex:1}
/* the garden and what is in it */
.ew-g{padding:16px 16px 28px}.ew-g>p{margin-top:5px}
.ew-zahlen{display:flex;gap:18px;margin:12px 0 4px!important}.ew-zahlen li b{display:block;font:600 17px/1.2 var(--f-display,inherit);font-variant-numeric:tabular-nums}.ew-zahlen li span{color:var(--em);font-size:12.5px}
.ew-g h4{margin:17px 0 5px}
.entw.ew .ew-platz{display:flex;width:100%;gap:10px;padding:6px 9px;margin:0 -9px;width:calc(100% + 18px);text-align:left;align-items:baseline}.ew-platz span{flex:1;min-width:0}.ew-platz small{color:var(--em);font-size:12.5px;font-variant-numeric:tabular-nums}
.entw.ew .ew-platz:is(:hover,.ueber){background:var(--ef)}.ew-platz.in{padding-left:23px}.ew-platz.teil span{font-weight:600}
.ew-voll{width:100%;margin-top:10px}
.ew-warum li{padding:8px 0;border-top:1px solid var(--el);font-size:13.5px}.ew-warum b{font-weight:600}.ew-warum small{color:var(--em);font-size:12.5px}
.ew details{margin-top:16px;border-top:1px solid var(--el);padding-top:11px}.ew summary{cursor:pointer;font-weight:600;font-size:13.5px}.ew summary:hover{color:var(--eh)}
.ew-gross{margin:10px 0 11px}.ew-gross .ew-foto{aspect-ratio:16/9}
.ew-zwei{display:grid;align-items:start;grid-template-columns:1fr 1fr;gap:12px 10px;margin-top:8px}.ew-zwei .n{font-size:13.5px}
.entw.ew .ew-k:disabled{cursor:default}.ew-k:disabled .ew-foto{opacity:.42}.ew-k:disabled .n{color:var(--em)}
.ew-zug .ew-k:not(:disabled){cursor:grab;touch-action:none}
/* the gardens one can change to */
.ew-reihe{display:flex;gap:10px;overflow-x:auto;padding:10px 14px 9px;scrollbar-width:thin;overscroll-behavior:contain}
.entw.ew .ew-reihe .ew-k{flex:0 0 122px}.ew-reihe .n{font-size:12.5px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ew-reihe .ew-foto{border-radius:9px}.ew-foto .plan{position:absolute;right:4px;bottom:4px;left:auto;top:auto;width:36%;height:auto;aspect-ratio:4/3;border:1.5px solid #fff;border-radius:5px;object-fit:cover;background:#eef0e8}
.ew-k:is(:hover,:focus-visible) .ew-foto .plan{width:100%;right:0;bottom:0;border-width:0;border-radius:0}
.ew-reihe .eigen .ew-foto{background:#eef0e8}.ew-reihe .eigen .ew-foto img{object-fit:contain}
/* the plan */
.et{position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:default}
.et-tuch{position:absolute;inset:0;transform-origin:0 0}.et-bilder img{position:absolute;max-width:none}.et svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.et-namen text{font-family:var(--f-body,system-ui,sans-serif);font-weight:600;fill:#23301d;stroke:#fff;stroke-width:2.6px;stroke-opacity:.86;paint-order:stroke;text-anchor:middle}
.et-namen .et-mass path,.et-namen .et-nord path{fill:none;stroke:#23301d;stroke-width:1.5}.et-namen .et-mass text,.et-namen .et-n{font-size:11px}.et-mal{fill:#c4562f;stroke:#fff;stroke-width:2}
.et.kann{cursor:pointer}.et.zieht,.et.nimmt{cursor:grabbing}.et.zeigt{cursor:crosshair;box-shadow:inset 0 0 0 3px var(--eh)}.et.wartet{cursor:progress}
.et-ueber{fill:#fff;fill-opacity:.16;stroke:#fff;stroke-width:2.5}.et-wahl{fill:#fff;fill-opacity:.1;stroke:#23241f;stroke-width:2.5}
.et-neu{fill:#f4c542;fill-opacity:.2;stroke:#f4c542;stroke-width:4;animation:et-neu 2.6s ease-out both}
.et-schatten{fill:#5f8f45;fill-opacity:.34;stroke:#2f5a2c;stroke-width:2;stroke-dasharray:6 4}.et-schatten.nein{fill:#b4451f;fill-opacity:.28;stroke:#8a3b1c}
.et-griff{pointer-events:auto;cursor:grab}.et-griff circle{fill:#fff;stroke:#23241f;stroke-width:1.5}.et-griff path{fill:none;stroke:#23241f;stroke-width:1.6}
.et-leiste{position:absolute;display:flex;padding:3px;border-radius:11px;background:#23241f;color:#f6f7f3;box-shadow:0 3px 14px #0004;font-size:13.5px}.et-leiste[hidden]{display:none}
.entw.ew .et-leiste button{padding:5px 11px;border-radius:8px;white-space:nowrap}.entw.ew .et-leiste button:hover:not(:disabled){background:#ffffff26}.et-leiste button:disabled{opacity:.38;cursor:default}
.et-satz{position:absolute;left:50%;top:12px;transform:translateX(-50%);max-width:min(560px,86%);padding:6px 13px;border-radius:9px;background:#23241f;color:#f6f7f3;font-size:13.5px;pointer-events:none;text-align:center}.et-satz[hidden]{display:none}.et-satz.nein{background:#8a3b1c}
.et-lupe{position:absolute;right:10px;bottom:10px;display:flex;gap:4px}.entw.ew .et-lupe button{min-width:30px;height:30px;padding:0 8px;background:#fffffff0;color:#23241f;box-shadow:0 0 0 1px #23241f26;font-size:13px}
.ew-hinweis{position:absolute;left:12px;bottom:42px;display:flex;gap:12px;align-items:center;max-width:min(620px,76%);padding:8px 8px 8px 14px;border-radius:10px;background:var(--ep);color:var(--et);box-shadow:0 0 0 1px var(--el),0 4px 18px #0002}.ew-hinweis[hidden]{display:none}
.ew:not(.garten) .et-leiste,.ew:not(.garten) .et-lupe,.ew:not(.garten) .ew-hinweis{display:none}
@keyframes et-neu{0%{fill-opacity:.62}55%{fill-opacity:.3}100%{fill-opacity:0;stroke-opacity:0}}
@media (prefers-reduced-motion:no-preference){
.ew-foto img.abend{transition:opacity .4s}.ew-foto .plan{transition:width .2s ease-out}
.et-kommt{animation:et-kommt .38s ease-out both}@keyframes et-kommt{from{opacity:0}}
.et-wahl.wartet{animation:et-wartet 1.1s ease-in-out infinite alternate}@keyframes et-wartet{to{stroke-opacity:.25}}}
@media (prefers-reduced-motion:reduce){.et-neu{animation:none}}
@media (max-width:1060px){.entw.ew.garten{grid-template-columns:284px minmax(0,1fr)}.ew-frage{grid-template-columns:1fr}.ew-frage p{grid-column:1}}
@media (max-width:820px){
.entw.ew,.entw.ew.garten{display:grid;grid-template:auto minmax(0,1fr) auto/minmax(0,1fr);overflow:hidden}
.entw.ew .entw-kopf{grid-column:1;flex-wrap:wrap;gap:6px 8px;padding:8px 12px}.entw.ew .entw-kopf h2{flex:1 1 100%;font-size:16px}.ew-schalter{margin-left:0}
.ew-rechts{grid-row:2;border-left:0;min-height:0}.ew-links{grid-row:3;max-height:46vh;border-top:1px solid var(--el)}.ew:not(.garten) .ew-rechts{max-height:42vh}.ew:not(.garten) .ew-links{max-height:none}
.entw.ew:not(.garten){grid-template-rows:auto auto minmax(0,1fr)}.ew-kacheln{grid-template-columns:1fr 1fr}.ew-idee p:not(.nein){display:none}.ew-tat{margin-top:8px}.ew:not(.garten) .ew-tisch{height:24vh;flex:none}}
`;
