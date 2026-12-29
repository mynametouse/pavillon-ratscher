// planer: how the additions for one's own photos look; they are in the page as soon as this module is. The stage and its colours are those of the diary
// (shell/css/gg_tagebuch.css), the window „Eigenes Foto“ those of all windows (gg_menue.css).
const TEXT = `
.gp-fo-ring{position:absolute;z-index:3;left:0;top:0;width:0;height:0;pointer-events:none}
.gp-fo-ring[hidden]{display:none}
.gp-fo-ring i{position:absolute;left:-17px;top:-17px;box-sizing:border-box;width:34px;height:34px;border:3.5px solid #ffb52e;border-radius:50%;box-shadow:0 0 0 2px rgba(20,18,14,.7),inset 0 0 0 1.5px rgba(20,18,14,.55);animation:gp-fo-da .35s ease-out}
.gp-fo-ring i::after{content:"";position:absolute;left:50%;top:50%;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#ffb52e;box-shadow:0 0 0 1.5px rgba(20,18,14,.75)}
.gp-fo-ring b{position:absolute;left:0;top:22px;transform:translateX(-50%);padding:3px 9px 4px;border-radius:999px;background:#ffb52e;color:#231d10;font:600 13px/1.15 var(--f-body);white-space:nowrap;box-shadow:0 1px 5px rgba(0,0,0,.45)}
@keyframes gp-fo-da{from{transform:scale(2.2);opacity:0}}
@media (prefers-reduced-motion:reduce){.gp-fo-ring i{animation:none}}
/* over a ring the photo steps back, in the hand it comes forward */
.gp-fo .gg-tbk-a{transition:opacity .16s}
.gp-fo-zeig .gg-tbk-a{opacity:.05!important}
.gp-fo-zeig .gg-tbk-lupe{display:none}
.gp-fo-zeig .gg-tbk-feld{cursor:grab!important}
.gp-fo-hand .gg-tbk-a{opacity:.86!important}
.gp-fo-hand .gg-tbk-feld{cursor:grabbing!important}
.gp-fo-hand .gp-fo-ring i::after{display:none}
.gp-fo .gg-tbk-l .ok span::after{content:" ✓";color:#3c7a45;font-weight:600}
.gp-fo-ringe .gg-tbk-wort,.gp-fo-ringe [data-tbk-paare]>p{display:none}
.gp-fo-tu{overflow:hidden;color:#f0c98d;font:600 16px/1.2 var(--f-body);text-overflow:ellipsis}
.gp-fo .gg-tbk-kopf b{flex:none}
.gp-fo-l:empty{display:none}
.gg-tbk-l:not(:empty)+.gp-fo-l{margin-top:0}
.gp-fo-l .gp-fo-r{box-sizing:border-box;flex:none;width:16px;height:16px;border:2.5px solid #f0a31c;border-radius:50%}
.gp-fo-l .gp-fo-andere{flex:none;padding:4px 0 4px 8px;border:0;background:none;color:var(--ti2);font:400 12.5px/1.3 var(--f-body);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.gp-fo-l .gp-fo-andere:hover{color:var(--ti)}
.gp-fo-genau{fill:rgba(47,111,179,.16);stroke:#2f6fb3;stroke-width:1.2;pointer-events:none}
/* before and after as one picture: the button in the head, three small sheets under it */
.gg-tbk .gg-tbk-kopf .gp-fo-bild{flex:none;background:#f0c98d;color:#2d2b26;font-weight:600}
.gg-tbk .gg-tbk-kopf .gp-fo-bild:is(:hover,.on){background:#fff}
.gp-fo-schale{position:absolute;z-index:6;top:58px;right:14px;display:flex;align-items:flex-end;gap:6px;padding:14px;border-radius:14px;background:rgba(43,40,34,.97);color:#f3efe4;box-shadow:0 10px 34px rgba(0,0,0,.45);font:400 14px/1.3 var(--f-body)}
.gp-fo-schale button{display:flex;flex-direction:column;align-items:center;gap:9px;padding:8px;border:0;border-radius:10px;background:none;color:inherit;font:500 13.5px/1.2 var(--f-body);cursor:pointer}
.gp-fo-schale button:is(:hover,:focus-visible){outline:0;background:rgba(255,255,255,.14)}
.gp-fo-schale canvas{display:block;box-shadow:0 2px 10px rgba(0,0,0,.4)}
/* the garden while a photo is held over it, the window with the photos */
.gp-fo-ziel{position:absolute;z-index:40;inset:14px;display:grid;place-content:center;border:3px dashed #ffb52e;border-radius:18px;background:rgba(24,22,17,.34);pointer-events:none}
.gp-fo-ziel[hidden]{display:none}
.gp-fo-ziel b{padding:12px 24px;border-radius:999px;background:#ffb52e;color:#231d10;font:700 20px/1.2 var(--f-display)}
/* four tabs beside a long name: rather a shorter word than a × outside the window */
.gg-kopf .gg-reiter:has([data-reiter="foto"]){flex:0 1 auto;min-width:0}
.gg-reiter:has([data-reiter="foto"]) button{min-width:0;padding:0 7px;overflow:hidden;text-overflow:ellipsis}
#p-3d>#gpfotos{width:392px}
#gpfotos p{margin:12px 0 0}
#gpfotos .gp-fo-leise{color:var(--muted);font-size:12.5px}
.gp-fo-ab{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;width:100%;min-height:68px;border:2px dashed var(--line);border-radius:12px;background:none;color:var(--ink);cursor:pointer}
.gp-fo-ab.gross{min-height:128px}
.gp-fo-ab:hover{border-color:var(--larch)}
.gp-fo-ab b{font:600 15px/1.3 var(--f-body)}
.gp-fo-ab span{color:var(--muted);font:400 13px/1.3 var(--f-body)}
.gp-fo-g{display:grid;grid-template-columns:1fr 1fr;gap:14px 12px;margin:14px 0 0;padding:0;list-style:none}
.gp-fo-g li{position:relative;min-width:0}
.gp-fo-g li>button:first-child{display:block;width:100%;padding:0;border:0;border-radius:8px;overflow:hidden;background:var(--plate);cursor:pointer}
.gp-fo-g li>button:first-child:hover{outline:2px solid var(--larch)}
.gp-fo-g img{display:block;width:100%;height:112px;object-fit:cover}
.gp-fo-g b,.gp-fo-g small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gp-fo-g b{margin-top:5px;font:600 13px/1.3 var(--f-body)}
.gp-fo-g small{color:var(--muted);font:400 12px/1.35 var(--f-body)}
.gp-fo-weg{position:absolute;top:6px;right:6px;min-width:26px;height:26px;padding:0 7px;border:0;border-radius:999px;background:rgba(24,22,17,.62);color:#fff;font:500 15px/1 var(--f-body);cursor:pointer;opacity:0}
.gp-fo-g li:hover .gp-fo-weg,.gp-fo-weg:focus-visible,.gp-fo-weg.ja{opacity:1}
.gp-fo-weg.ja{background:#9c3a2a;font-size:12.5px}
.gp-fo-erstes .gg-tbk-name,.gp-fo-erstes [data-tbk-name]{display:none}
@media (hover:none){.gp-fo-g .gp-fo-weg{opacity:1}}
@media (max-width:700px){.gp-fo .gg-tbk-kopf b,.gp-fo:has(.gp-fo-tu:not(:empty)) .gg-tbk-wort{display:none}.gp-fo-tu{flex:1;font-size:14.5px;white-space:normal}.gp-fo-schale{right:8px;left:8px;justify-content:center;flex-wrap:wrap}}
`;
export const FOTOSTIL = document.createElement('style');
FOTOSTIL.id = 'gp-fo-stil';
FOTOSTIL.textContent = TEXT;
document.head.append(FOTOSTIL);
