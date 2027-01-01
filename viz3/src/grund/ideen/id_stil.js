// planer: how the window „Ideen“ looks; in the page as soon as this module is. The window itself and its buttons are those of all windows (shell/css/gg_menue.css, gestalten.css),
// colours only by their names, so light and dark come by themselves.
const TEXT = `
#p-3d>#gpideen{width:372px}
#gpideen p{margin:0}
#gpideen .gg-inhalt{display:flex;flex-direction:column;gap:12px;padding-bottom:16px}
#gpideen .gg-inhalt>*{flex:none}
#gpideen .leise{color:var(--muted);font-size:12.5px;line-height:1.45}
#gpideen a{color:inherit;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}
#gpideen a:hover{text-decoration-color:currentColor}
#gpideen button:focus-visible,#gpideen a:focus-visible,#gpideen input:focus-visible,#ggbib .gp-id-tuer:focus-visible{outline:2px solid var(--larch);outline-offset:2px}
/* the line under the library's search */
#ggbib .gp-id-tuer{order:0;display:flex;align-items:center;gap:9px;flex:none;width:100%;height:36px;margin:0;padding:0 11px 0 9px;border:1px solid var(--line);border-radius:11px;background:var(--gg-feld);color:var(--ink);font:500 13px/1.2 var(--f-body);text-align:left;cursor:pointer}
#ggbib .gp-id-tuer:hover{border-color:var(--muted);background:var(--paper)}
#ggbib .gp-id-tuer svg{flex:none;color:var(--larch)}
#ggbib .gp-id-tuer span{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#ggbib .gp-id-tuer.kurz{width:auto;gap:6px;padding:0 10px 0 7px}
#ggbib.zu .gp-id-tuer{display:none}
/* where something is let fall, put in or written */
.gp-id-ein{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;width:100%;min-height:78px;padding:14px 16px;border:1.5px dashed color-mix(in srgb,var(--muted) 70%,transparent);border-radius:14px;background:var(--gg-feld);color:var(--ink);text-align:center;cursor:pointer}
.gp-id-ein:hover,.gp-id-ein.auf{border-color:var(--larch);background:var(--paper)}
.gp-id-ein b{font:600 15.5px/1.3 var(--f-body)}
.gp-id-ein span{color:var(--muted);font:400 13px/1.4 var(--f-body)}
#gpideen kbd{padding:1px 6px 2px;border:1px solid var(--line);border-bottom-width:2px;border-radius:5px;background:var(--paper);font:500 12px/1.3 var(--f-body);white-space:nowrap}
#gpideen .t{white-space:nowrap}
/* (a key that leads to another page) */
.gp-id-zu{display:flex;align-items:center;gap:9px;padding:0 12px;height:40px;border:1px solid var(--line);border-radius:12px;background:var(--gg-feld);color:var(--ink);font:500 13.5px/1.2 var(--f-body);text-align:left;cursor:pointer}
.gp-id-zu:hover{border-color:var(--larch);background:var(--paper)}
.gp-id-zu svg{flex:none;color:var(--larch)}
.gp-id-zu::after{content:"›";margin-left:auto;color:var(--muted);font-size:18px}
.gp-id-zeile{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.gp-id-zeile h3{min-width:0}
.gp-id-link{padding:0;border:0;background:none;color:inherit;font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.gp-id-pinnwaende{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0;padding:0;list-style:none}
.gp-id-pinnwaende button{display:flex;flex-direction:column;width:100%;padding:0;overflow:hidden;border:1px solid var(--line);border-radius:12px;background:var(--gg-feld);color:var(--ink);text-align:left;cursor:pointer}
.gp-id-pinnwaende button:hover{border-color:var(--larch)}
.gp-id-pinnwaende img{display:block;width:100%;height:84px;object-fit:cover;background:var(--plate)}
.gp-id-pinnwaende span{display:block;padding:7px 10px 8px}
.gp-id-pinnwaende b{display:block;overflow:hidden;font:600 12.5px/1.3 var(--f-body);text-overflow:ellipsis;white-space:nowrap}
.gp-id-pinnwaende small{color:var(--muted);font-size:11.5px}
.gp-id-wort{display:flex;gap:6px}
.gp-id-wort input{flex:1;min-width:0;box-sizing:border-box;height:36px;padding:0 12px;border:1px solid var(--line);border-radius:10px;background:var(--gg-feld);color:var(--ink);font:400 13.5px/1 var(--f-body)}
.gp-id-wort input::placeholder{color:var(--muted)}
.gp-id-wort .gg-btn{height:36px}
@media (pointer:coarse){.gp-id-wort :is(input,.gg-btn){height:44px}.gp-id-wort input{font-size:16px}}
.gp-id-hin{margin:0;padding:9px 12px 10px;border-radius:10px;background:var(--plate);font-size:13px;line-height:1.6}
.gp-id-hin a{font-weight:600}
/* a picture that can only be shown: the two movements that let the planner see it */
.gp-id-griffe{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;list-style:none;counter-reset:griff}
.gp-id-griffe li{counter-increment:griff;display:flex;align-items:center;gap:11px;padding:11px 13px;border-radius:12px;background:var(--plate);font:600 14.5px/1.4 var(--f-body)}
.gp-id-griffe li::before{content:counter(griff);flex:none;display:grid;place-content:center;width:26px;height:26px;border-radius:50%;background:var(--larch);color:#fff;font:700 14px/1 var(--f-body)}
/* the ways into the garden, one under the other: each begins with a click (the first has its look from id_ki.js) */
.gp-id-kiauf.leiser{border:1px solid var(--line);background:var(--gg-feld)}
.gp-id-kiauf.leiser:hover{border-color:var(--larch);background:var(--paper)}
.gp-id-kiauf.leiser span{color:var(--muted)}
/* … and above them what is meant */
.gp-id-gemeint{display:grid;grid-template-columns:96px minmax(0,1fr);gap:14px;align-items:center}
.gp-id-gemeint>button{display:grid;place-content:center;height:84px;padding:6px;border:0;border-radius:11px;background:var(--plate);cursor:zoom-in}
.gp-id-gemeint canvas{display:block;max-width:84px;max-height:72px}
/* one idea: its picture with the points in it */
.gp-id-bild{position:relative;overflow:hidden;border-radius:12px;background:var(--plate);line-height:0}
.gp-id-bild.leer{height:150px}
.gp-id-bild>:is(canvas.b,img){display:block;width:100%;height:auto;max-height:262px;object-fit:cover}
.gp-id-bild>canvas.k{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .18s;pointer-events:none}
.gp-id-bild.zeigt>canvas.k{opacity:1}
.gp-id-punkt{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;padding:0;border:0;background:none;cursor:pointer;line-height:1}
.gp-id-punkt i{position:absolute;inset:8px;border-radius:50%;background:#fff;box-shadow:0 0 0 5px rgba(255,255,255,.34),0 1px 7px rgba(0,0,0,.5);transition:transform .14s}
.gp-id-punkt.aus i{background:rgba(255,255,255,.55);box-shadow:0 1px 5px rgba(0,0,0,.45);transform:scale(.72)}
.gp-id-punkt:is(:hover,:focus-visible,.zeigt) i{transform:scale(1.18)}
.gp-id-punkt span{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);padding:5px 10px 6px;border-radius:999px;background:rgba(27,25,21,.92);color:#fff;font:500 12.5px/1.15 var(--f-body);white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .12s}
.gp-id-punkt.unten span{bottom:auto;top:28px}
.gp-id-punkt.links span{left:8px;transform:none}
.gp-id-punkt.rechts span{left:auto;right:8px;transform:none}
.gp-id-punkt:is(:hover,:focus-visible,.zeigt) span{opacity:1}
.gp-id-warte{position:absolute;left:10px;bottom:10px;display:flex;align-items:center;gap:8px;padding:6px 12px 7px;border-radius:999px;background:rgba(27,25,21,.8);color:#fff;font:500 12.5px/1.2 var(--f-body);pointer-events:none;transition:opacity .15s}
.gp-id-bild.zeigt .gp-id-warte:not(.laeuft){opacity:0}
.gp-id-warte.laeuft::before{content:"";width:9px;height:9px;border-radius:50%;background:#ffd28a;animation:gp-id-puls 1.1s ease-in-out infinite alternate}
@keyframes gp-id-puls{from{opacity:.25;transform:scale(.7)}}
@media (prefers-reduced-motion:reduce){.gp-id-warte.laeuft::before{animation:none}.gp-id-bild>canvas.k,.gp-id-punkt :is(i,span){transition:none}}
.gp-id-name{display:flex;flex-direction:column;gap:3px}
.gp-id-name h3{margin:0;font:700 17px/1.25 var(--f-display);text-wrap:balance}
.gp-id-marken{display:flex;flex-wrap:wrap;gap:6px}
.gp-id-marken .gg-chip{height:30px;padding:0 12px 0 10px;font-size:13px}
.gp-id-marken .gg-chip.on{border-color:color-mix(in srgb,var(--larch) 55%,transparent);background:color-mix(in srgb,var(--larch) 17%,var(--paper));color:var(--ink)}
.gp-id-marken button.gg-chip::before{content:"+";color:var(--muted);font-size:15px;line-height:1}
.gp-id-marken button.gg-chip.on::before{content:"✓";color:var(--larch);font-size:12px;font-weight:700}
.gp-id-marken .gg-chip:not(.on){color:var(--muted)}
.gp-id-marken .mehr{border-style:dashed}
.gp-id-marken .mehr::before{content:none!important}
.gp-id-farben{display:flex;align-items:center;gap:10px;padding:0;border:0;background:none;color:var(--ink);font:400 13px/1.3 var(--f-body);text-align:left;cursor:pointer}
.gp-id-farben span.f{display:flex;flex:none}
.gp-id-farben span.f i{width:24px;height:24px;margin-left:-7px;border:2px solid var(--paper);border-radius:50%;box-shadow:0 0 0 1px var(--line)}
.gp-id-farben span.f i:first-child{margin-left:0}
.gp-id-farben .s{flex:none;position:relative;width:34px;height:20px;margin-left:auto;border-radius:999px;background:var(--line);transition:background .15s}
.gp-id-farben .s::after{content:"";position:absolute;left:3px;top:3px;width:14px;height:14px;border-radius:50%;background:var(--paper);box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .15s}
.gp-id-farben[aria-pressed="true"] .s{background:var(--larch)}
.gp-id-farben[aria-pressed="true"] .s::after{transform:translateX(14px)}
.gp-id-farben[aria-pressed="false"] span.f{opacity:.4}
.gp-id-name input{box-sizing:border-box;width:calc(100% + 16px);margin:-4px -8px;padding:4px 8px 5px;border:1px solid transparent;border-radius:9px;background:none;color:var(--ink);font:700 17px/1.25 var(--f-display)}
.gp-id-name input:hover{border-color:var(--line)}
.gp-id-name input:focus{border-color:var(--muted);background:var(--gg-feld)}
.gp-id-name input::placeholder{color:var(--muted);font-weight:600}
/* (always in sight, however long the window) */
.gp-id-tu{position:sticky;z-index:2;bottom:-16px;display:flex;gap:8px;margin:0 -16px -16px;padding:10px 16px 16px;background:linear-gradient(transparent,var(--gp-id-grund,var(--paper)) 10px)}
.gp-id-tu .gg-btn{height:42px;border-radius:11px;font-size:14px}
.gp-id-tu .pri{flex:1;font-weight:600}
.gp-id-platz{display:flex;flex-direction:column;gap:9px;padding:11px 12px 12px;border:1px solid var(--line);border-radius:12px;background:var(--gg-feld)}
.gp-id-platz p{font-size:13px;line-height:1.35}
.gp-id-reihe{display:flex;gap:7px}
.gp-id-reihe .gg-btn{flex:1;height:32px;padding:0 6px;white-space:nowrap}
.gp-id-gr{flex:none;display:flex;border:1px solid var(--line);border-radius:9px;background:var(--paper);overflow:hidden}
.gp-id-gr button{height:30px;padding:0 10px;border:0;background:none;color:var(--muted);font:500 12.5px/1 var(--f-body);cursor:pointer}
.gp-id-gr button.on{background:color-mix(in srgb,var(--larch) 20%,var(--paper));color:var(--ink)}
/* what one has gathered */
.gp-id-l{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0;padding:0;list-style:none}
.gp-id-l li{position:relative;min-width:0}
.gp-id-l li>button:first-child{display:block;width:100%;padding:0;border:0;border-radius:10px;overflow:hidden;background:var(--plate);cursor:pointer}
.gp-id-l li>button:first-child:hover{box-shadow:0 0 0 2px var(--larch)}
.gp-id-l :is(img,canvas,.leer){display:block;width:100%;height:104px;object-fit:cover}
.gp-id-l .leer{display:grid;place-content:center;padding:0 12px;box-sizing:border-box;color:var(--muted);font:500 13px/1.35 var(--f-body)}
.gp-id-l b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin-top:6px;font:600 12.5px/1.3 var(--f-body)}
.gp-id-l small{display:block;overflow:hidden;color:var(--muted);font:400 12px/1.35 var(--f-body);text-overflow:ellipsis;white-space:nowrap}
.gp-id-weg{position:absolute;top:6px;right:6px;min-width:26px;height:26px;padding:0 7px;border:0;border-radius:999px;background:rgba(24,22,17,.62);color:#fff;font:500 15px/1 var(--f-body);cursor:pointer;opacity:0}
.gp-id-l li:hover .gp-id-weg,.gp-id-weg:is(:focus-visible,.ja){opacity:1}
.gp-id-weg.ja{background:#9c3a2a;font-size:12.5px}
:root[data-finger="an"] body[data-finger="1"] .gp-id-weg{opacity:1}
/* what was made out of pictures: cut out, on a plain ground */
#gpideen h4{margin:4px 0 -4px;font:600 13.5px/1.3 var(--f-body)}
.gp-id-stuecke{grid-template-columns:repeat(3,1fr);gap:10px}
.gp-id-stuecke :is(canvas,.leer){box-sizing:border-box;height:88px;padding:8px;object-fit:contain}
/* one thing out of the picture: this very one, or one of its kind */
.gp-id-wahl{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0;padding:0;list-style:none}
.gp-id-wahl button{display:flex;flex-direction:column;width:100%;height:100%;padding:0 0 6px;border:1.5px solid var(--line);border-radius:11px;overflow:hidden;background:var(--gg-feld);color:var(--ink);font:500 12px/1.25 var(--f-body);cursor:pointer}
.gp-id-wahl button:hover{border-color:var(--muted)}
.gp-id-wahl button.on{border-color:var(--larch);box-shadow:0 0 0 1.5px var(--larch)}
.gp-id-wahl :is(canvas,img,i){display:block;box-sizing:border-box;width:100%;height:74px;background:var(--plate)}
.gp-id-wahl canvas{padding:6px;object-fit:contain}
.gp-id-wahl img{object-fit:cover}
.gp-id-wahl i{display:grid;place-content:center;color:var(--muted);font:500 22px/1 var(--f-body)}
.gp-id-wahl span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin:5px 5px 0;overflow-wrap:anywhere;hyphens:auto}
.gp-id-form{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px}
.gp-id-form label{flex:1 1 200px;min-width:0;display:flex;align-items:center;gap:8px;font-size:13px}
.gp-id-form input{flex:1;min-width:0;accent-color:var(--larch)}
.gp-id-form output{flex:none;min-width:46px;font:500 13px/1 var(--f-body);text-align:right;font-variant-numeric:tabular-nums}
.gp-id-tu .on{border-color:var(--larch);background:color-mix(in srgb,var(--larch) 17%,var(--paper))}
.gp-id-bild>canvas.b{cursor:crosshair}
.gp-id-stueck{position:relative;display:grid;place-content:center;height:200px;border-radius:12px;background:var(--plate)}
.gp-id-stueck canvas{max-width:300px;max-height:180px}
/* the thing out of the picture in three dimensions: it turns, a finger turns it on */
.gp-id-stueck canvas.dreht{max-width:none;max-height:none;height:196px;cursor:grab;touch-action:none}
.gp-id-stueck.gebaut{display:block}
.gp-id-stueck.gebaut canvas{display:block;box-sizing:border-box;width:100%;height:200px;max-width:none;max-height:none;padding:0;object-fit:contain;border-radius:12px}
.gp-id-stueck canvas.dreht:active{cursor:grabbing}
.gp-id-stueck canvas.foto{position:absolute;inset:0;opacity:0;pointer-events:none;transition:opacity .35s}
.gp-id-stueck.zeigt canvas.foto{opacity:1}
.gp-id-stueck .gg-chip{position:absolute;right:8px;top:8px}
.gp-id-stueck.wird canvas{opacity:.55}
.gp-id-stueck.wird .gg-btn{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);white-space:nowrap}
.gp-id-stueck .leer{color:var(--muted)}
/* how it comes to be (bau_schau.js): a button under the stage, then the step, why, and what one can press */
.gp-id-mitbau{display:grid;gap:8px}
.gp-id-zusehen .gg-btn{gap:6px}
.gp-id-zusehen .zeile{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font:600 14px/1.3 var(--f-body)}
.gp-id-zusehen .zeile span{color:var(--muted);font:500 12.5px/1 var(--f-body);font-variant-numeric:tabular-nums}
.gp-id-zusehen p{min-height:38px;margin:3px 0 8px;color:var(--muted);font:400 13px/1.45 var(--f-body)}
.gp-id-zusehen .tasten{display:flex;align-items:center;gap:6px}
.gp-id-zusehen .balken{flex:1;display:flex;gap:3px;margin:0 6px}
.gp-id-zusehen .balken i{flex:1;height:4px;border-radius:2px;background:var(--line)}
.gp-id-zusehen .balken .da{background:var(--larch)}
.gp-id-zusehen .balken .on{background:color-mix(in srgb,var(--larch) 55%,var(--line))}
.gp-id-frage{display:grid;grid-template-columns:104px minmax(0,1fr);gap:3px 14px;align-items:center;padding:8px 12px 8px 8px;border:1.5px solid var(--line);border-radius:12px;background:var(--gg-feld)}
.gp-id-frage canvas{grid-row:1/4;box-sizing:border-box;width:104px;height:92px;padding:4px;object-fit:contain;border-radius:8px;background:var(--plate)}
.gp-id-frage b{align-self:end;font:600 14px/1.3 var(--f-body)}
.gp-id-frage span{color:var(--muted);font:400 12.5px/1.4 var(--f-body)}
.gp-id-frage .gg-btn{justify-self:start;margin-top:3px}
.gp-id-form>span{flex:none;font-size:13px}
#gpideen .gp-id-mehr,.gp-id-echter button{align-self:flex-start;margin:-4px 0 0;padding:0;border:0;background:none;color:var(--muted);font:400 12.5px/1.45 var(--f-body);text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px;cursor:pointer}
#gpideen .gp-id-mehr:hover,.gp-id-echter button:hover{color:var(--ink)}
.gp-id-echter{scroll-margin-bottom:78px;padding:11px 13px 12px;border:1px solid var(--line);border-radius:12px;background:var(--gg-feld);font-size:12.5px;line-height:1.5}
.gp-id-echter button{margin:0;color:inherit;font-weight:500;text-decoration-color:currentColor}
.gp-id-echter ol{margin:7px 0 0;padding-left:18px}
.gp-id-echter p{margin:0}
.gp-id-womit summary{width:fit-content;cursor:pointer;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}
.gp-id-womit[open] summary{margin-bottom:5px}
.gp-id-womit a{color:inherit}
.gp-id-echter p+p{margin-top:6px}
.gp-id-echter li{margin-top:3px}
/* the picture large over the garden */
#gpideengross{position:absolute;z-index:40;inset:0 392px 0 0;display:grid;place-content:center;justify-items:center;gap:12px;background:rgba(20,18,14,.55);line-height:0;animation:gp-id-auf .16s ease-out}
#gpideengross .f{position:relative;width:var(--b);height:var(--h);border-radius:14px;overflow:hidden;box-shadow:0 18px 60px rgba(0,0,0,.45);cursor:crosshair}
#gpideengross canvas{position:absolute;inset:0;width:100%;height:100%}
#gpideengross .k{pointer-events:none}
#gpideengross.fremd{place-content:stretch center;padding:16px 0;grid-template-columns:min(560px,calc(100% - 40px))}
#gpideengross iframe{width:100%;height:100%;border:0;border-radius:14px;background:#fff}
#gpideengross.sucht .f::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.26) 50%,transparent 65%);background-size:260% 100%;animation:gp-id-licht 1.1s linear infinite}
#gpideengross .zu{position:absolute;top:14px;right:14px;width:38px;height:38px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.94);color:#231d10;font:400 23px/1 var(--f-body);cursor:pointer}
#gpideengross .wink{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 8px;margin:0;padding:6px 8px 6px 18px;border-radius:22px;background:rgba(255,255,255,.94);color:#231d10;font:500 14px/1.3 var(--f-body)}
#gpideengross .wink span{margin:3px 6px 4px 0}
#gpideengross .wink:not(:has(button:not([hidden]))){padding-right:12px}
#gpideengross .wink button{flex:none;padding:6px 12px 7px;border:1px solid #231d10;border-radius:999px;background:none;color:#231d10;font:500 13px/1.2 var(--f-body);cursor:pointer}
#gpideengross .wink button:is(:hover,[aria-pressed=true]){background:#231d10;color:#fff}
#gpideengross .wink button[hidden]{display:none}
@keyframes gp-id-auf{from{opacity:0}}
@keyframes gp-id-licht{from{background-position:130% 0}to{background-position:-130% 0}}
@media (prefers-reduced-motion:reduce){#gpideengross,#gpideengross.sucht .f::after{animation:none}}
/* a whole board */
#gpideen .gp-id-ganze h4{margin:0 0 7px}
.gp-id-ganze>div{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gp-id-brett{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:0;padding:0;list-style:none}
.gp-id-brett button{position:relative;display:block;width:100%;padding:0;border:0;border-radius:8px;overflow:hidden;background:var(--plate);aspect-ratio:1;cursor:pointer}
.gp-id-brett :is(img,canvas){display:block;width:100%;height:100%;object-fit:cover;transition:opacity .2s}
.gp-id-brett button:hover{box-shadow:0 0 0 2px var(--larch)}
.gp-id-brett button.offen :is(img,canvas){opacity:.45}
.gp-id-brett button.aus :is(img,canvas){opacity:.28}
.gp-id-balken{height:4px;border-radius:9px;background:var(--line);overflow:hidden}
.gp-id-balken i{display:block;height:100%;background:var(--larch);transition:width .25s}
/* gathered pictures: out of each its thing. The photo round it goes, the thing stays where it is, then it stands there and turns with the pointer */
#gpideen .wie{color:var(--ink);font-size:13.5px;line-height:1.4}
.gp-id-samm{display:grid;grid-template-columns:1fr 1fr;gap:16px 12px;margin:0;padding:0;list-style:none}
.gp-id-samm li{display:flex;flex-direction:column;gap:7px;min-width:0}
.gp-id-samm .b{position:relative;display:block;width:100%;height:132px;padding:0;border:0;border-radius:12px;overflow:hidden;background:radial-gradient(ellipse 46% 9% at 50% 90%,rgba(20,18,14,.2),transparent),var(--plate);cursor:pointer;touch-action:pan-y}
.gp-id-samm .b:hover{box-shadow:0 0 0 2px var(--larch)}
.gp-id-samm .b>*{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;transition:opacity .5s}
.gp-id-samm .b .d{inset:8px 6px 10px;width:calc(100% - 12px);height:calc(100% - 18px);object-fit:contain;object-position:50% 100%;animation:gp-id-auf .5s ease-out}
.gp-id-samm :is(.gefunden,.baut,.rechnet) .f{opacity:.13}
.gp-id-samm :is(.da,.schnitt) .s{opacity:0}
/* (beside what was made of it: the photo it comes from) */
.gp-id-samm :is(.da,.schnitt) .f{inset:6px auto auto 6px;width:42px;height:42px;border:1.5px solid var(--paper);border-radius:8px;box-sizing:border-box;transition:none}
.gp-id-samm :is(.sucht,.baut,.rechnet) .b::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.3) 50%,transparent 65%);background-size:260% 100%;animation:gp-id-licht 1.3s linear infinite}
.gp-id-samm b{min-height:17px;font:500 12.5px/1.35 var(--f-body);color:var(--muted)}
.gp-id-samm :is(.da,.schnitt) b{overflow:hidden;color:var(--ink);font-weight:600;font-size:13px;text-overflow:ellipsis;white-space:nowrap}
.gp-id-samm small{font:400 12px/1.4 var(--f-body);color:var(--muted)}
.gp-id-samm .gg-btn{width:100%;height:34px;margin-top:auto;font-size:13px}
.gp-id-samm .steht .gg-btn{border-color:transparent;background:none;color:var(--muted)}
.gp-id-samm .steht .gg-btn::before{content:"✓";margin-right:6px;color:var(--larch);font-weight:700}
@media (prefers-reduced-motion:reduce){.gp-id-samm .b>*,.gp-id-samm .b .d{transition:none;animation:none}.gp-id-samm .b::after{animation:none!important}}
/* the garden while something is held over it: the idea, or a photo of one's own garden */
#gpideenziel{position:absolute;z-index:41;inset:14px;display:grid;grid-template-columns:1fr;gap:12px;pointer-events:none}
#gpideenziel[hidden]{display:none}
#gpideenziel.zwei{grid-template-columns:1fr 1fr}
#gpideenziel div{display:grid;place-content:center;justify-items:center;gap:10px;border:3px dashed rgba(255,255,255,.75);border-radius:18px;background:rgba(24,22,17,.42)}
#gpideenziel div.auf{border-color:#ffb52e;background:rgba(24,22,17,.24)}
#gpideenziel b{padding:12px 24px;border-radius:999px;background:rgba(255,255,255,.94);color:#231d10;font:700 20px/1.2 var(--f-display)}
#gpideenziel div.auf b{background:#ffb52e}
.gp-id-steht{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:14px}
@media (max-width:900px){#p-3d>#gpideen{width:auto;left:8px}#gpideengross{inset:0 0 52% 0}
/* (no room beside each other: the picture above, what there is to choose below it) */
#p-3d:has(>#gpideengross)>#gpideen{z-index:41;top:calc(48% + 8px)!important;bottom:8px!important;max-height:none!important}
/* (what was just put there is to be seen: the window is one line at the foot until somebody wants the pictures again) */
#p-3d>#gpideen[data-klein]{top:auto!important;bottom:72px!important;max-height:none!important}
#gpideen[data-klein] .gg-kopf{display:none}
/* (what is in the hand is to be seen: only what one does with it, at the foot) */
#p-3d>#gpideen[data-hand]{top:auto!important;bottom:140px!important;max-height:40%!important}
#gpideen[data-hand] :is(.gg-kopf,.gp-id-bild,.gp-id-wahl,.gp-id-stueck,.gp-id-marken,.gp-id-farben,.gp-id-ganze,.gp-id-form .gp-id-gr,.leise){display:none}}
`;
export const IDSTIL = document.createElement('style');
IDSTIL.id = 'gp-id-stil';
IDSTIL.textContent = TEXT;
document.head.append(IDSTIL);
