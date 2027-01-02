// How the part of the product test looks that lies on the planner's pages (mitmachen.js). The colours are those of the page it lies on (shell/css/layout.css, planer/stil.css,
// grund/ablage/gaerten_stil.js), by the names all three share; the values behind the comma are for a page that has none.
export const STIL = `
#mitmachen{--p:var(--paper,#eceee8);--t:var(--ink,#23241f);--l:var(--muted,#5f635a);--r:var(--line,#c9cdc1);--f:var(--gg-feld,#f6f7f3);--a:var(--larch,#9b6a3a);--e:#fff;--et:#23241f;display:contents;color:var(--t);font:400 15px/1.45 var(--f-body,"IBM Plex Sans",system-ui,"Segoe UI",sans-serif)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) #mitmachen{--e:#2a2c27;--et:#e8e9e3}}
#mitmachen *{box-sizing:border-box}
#mitmachen :is(h3,p,ol,ul,fieldset){margin:0;padding:0;border:0;letter-spacing:normal;text-transform:none;font-family:inherit}
#mitmachen :is(button,input,textarea){font:inherit;color:inherit;letter-spacing:normal;text-transform:none}
#mitmachen button{cursor:pointer}
#mitmachen :is(button,input,textarea,a):focus-visible{outline:2px solid var(--a);outline-offset:2px}
#mitmachen a{color:inherit;text-underline-offset:3px}

.mm-knopf{position:fixed;z-index:2147482000;display:flex;align-items:center;gap:8px;height:44px;padding:0 15px 0 12px;border:1px solid color-mix(in srgb,var(--p) 60%,transparent);border-radius:22px;background:var(--t);color:var(--p)!important;font-weight:500!important;white-space:nowrap;box-shadow:0 4px 18px rgb(20 26 14/.3)}
.mm-knopf svg{flex:none}
.mm-knopf b{font-weight:600}
.mm-knopf.mm-neu{background:var(--a);color:#fff!important}
.mm-knopf.mm-klein{width:52px;height:44px;padding:0;justify-content:center;gap:3px;border-radius:14px;font-size:13px!important}
.mm-knopf.mm-klein svg{width:16px;height:16px}
@media (prefers-reduced-motion:no-preference){.mm-knopf.mm-neu{animation:mm-ruf 1.6s ease-in-out 3}@keyframes mm-ruf{50%{box-shadow:0 0 0 9px color-mix(in srgb,var(--a) 34%,transparent),0 4px 18px rgb(20 26 14/.3)}}}

.mm-karte{position:fixed;z-index:2147482001;width:336px;max-width:calc(100vw - 24px);max-height:calc(100vh - 90px);overflow:auto;overscroll-behavior:contain;padding:16px 18px 14px;border:1px solid var(--r);border-radius:14px;background:var(--p);box-shadow:0 12px 40px rgb(20 26 14/.34)}
.mm-karte[hidden],.mm-knopf[hidden]{display:none!important}
.mm-karte.mm-band{position:relative;z-index:1;width:auto;max-width:1264px;max-height:none;margin:14px clamp(16px,3.6vw,48px) 0;padding:15px 20px 14px;box-shadow:none;background:var(--f)}
@media (min-width:1360px){.mm-karte.mm-band{margin-inline:auto}}
.mm-band .mm-zeile{margin-bottom:3px}
.mm-band .mm-punkte{max-width:300px}
@media (max-width:560px){.mm-karte.mm-band{display:grid;grid-template-columns:auto 1fr;align-items:center;margin-top:12px;padding:12px 15px 9px}.mm-band>*{grid-column:1/-1}.mm-band>.mm-zeile{grid-column:1;margin:0}.mm-band>.mm-punkte{grid-area:1/2;justify-self:end;width:128px;margin:0}.mm-band .mm-fuss.mm-fuss{margin-top:5px}}
.mm-band .mm-fuss{margin-top:11px;padding-top:0;border:0}
.mm-karte.mm-unten{left:0!important;right:0!important;top:auto!important;bottom:0!important;width:auto;max-width:none;max-height:78vh;padding-bottom:calc(16px + env(safe-area-inset-bottom,0px));border-radius:18px 18px 0 0;border-width:1px 0 0}
.mm-zeile{display:flex;align-items:center;gap:6px;margin-bottom:8px;color:var(--l);font-size:13px}
.mm-zeile span{flex:1}
.mm-zu{display:grid;place-items:center;flex:none;width:32px;height:32px;margin:-6px -8px -6px 0;padding:0;border:0;border-radius:9px;background:none}
.mm-zu:hover{background:var(--f)}
#mitmachen h3{font:700 19px/1.25 var(--f-display,"Zen Kaku Gothic New",system-ui,"Segoe UI",sans-serif);text-wrap:balance}
.mm-karte p{margin-top:6px!important}
.mm-leise{color:var(--l);font-size:13.5px}
.mm-tasten{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.mm-taste{height:40px;padding:0 15px;border:1px solid var(--r);border-radius:10px;background:var(--f);font-weight:500!important;white-space:nowrap}
.mm-taste:hover{border-color:var(--l)}
.mm-taste.pri{border-color:var(--t);background:var(--t);color:var(--p)!important}
.mm-taste:disabled{opacity:.45;cursor:default}
.mm-taste.weit{flex:1}
.mm-fuss{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:14px;padding-top:11px;border-top:1px solid var(--r);color:var(--l);font-size:13px}
.mm-link{padding:4px 0;border:0;background:none;color:inherit;text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--r)}
.mm-link:hover{color:var(--t)}
.mm-punkte{display:flex;gap:5px;margin-top:13px}
.mm-punkte i{flex:1;height:5px;border-radius:3px;background:var(--r)}
.mm-punkte i.da{background:var(--t)}
.mm-punkte i.jetzt{background:var(--a)}

.mm-frage{margin-top:14px!important}
.mm-frage>:is(legend,label,span.mm-satz){display:block;width:100%;margin-bottom:8px;padding:0;font-weight:500}
.mm-skala{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
.mm-skala label,.mm-wahl label{position:relative;display:block;cursor:pointer}
.mm-skala input,.mm-wahl input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.mm-skala span,.mm-wahl span{display:grid;place-items:center;height:42px;border:1px solid var(--r);border-radius:9px;background:var(--e);color:var(--et);font-variant-numeric:tabular-nums}
.mm-wahl{display:flex;flex-wrap:wrap;gap:7px}
.mm-wahl span{padding:0 14px;font-size:14.5px;white-space:nowrap}
:is(.mm-skala,.mm-wahl) input:hover+span{border-color:var(--l)}
:is(.mm-skala,.mm-wahl) input:checked+span{border-color:var(--t);background:var(--t);color:var(--p);font-weight:600}
:is(.mm-skala,.mm-wahl) input:focus-visible+span{outline:2px solid var(--a);outline-offset:2px}
.mm-enden{display:flex;justify-content:space-between;margin-top:5px;color:var(--l);font-size:13px}
#mitmachen :is(textarea,input[type=email]){display:block;width:100%;padding:9px 11px;border:1px solid var(--l);border-radius:9px;background:var(--e);color:var(--et);font-size:16px}
#mitmachen textarea{min-height:66px;resize:vertical}
.mm-haken{display:flex;gap:10px;align-items:flex-start;margin-top:11px;font-size:14px;cursor:pointer}
.mm-haken input{flex:none;width:20px;height:20px;margin:1px 0 0;accent-color:var(--t)}
.mm-haken small{display:block;color:var(--l);font-size:13px}
.mm-haken img{display:block;width:132px;margin-top:6px;border:1px solid var(--r);border-radius:7px}

#mitmachen dialog{position:fixed;inset:0;width:min(540px,calc(100vw - 24px));height:fit-content;max-width:none;max-height:calc(100vh - 32px);margin:auto;padding:20px 22px 20px;overflow:auto;overscroll-behavior:contain;border:1px solid var(--r);border-radius:15px;background:var(--p);color:var(--t);box-shadow:0 18px 60px rgb(35 36 31/.4)}
#mitmachen dialog::backdrop{background:rgb(35 36 31/.45)}
#mitmachen dialog h3{margin-right:38px;font-size:21px}
#mitmachen dialog>p{margin-top:7px}
#mitmachen dialog .mm-zu{position:absolute;top:15px;right:14px;margin:0}
#mitmachen dialog .mm-frage{margin-top:20px!important}
@media (max-width:560px){#mitmachen dialog{width:100vw;max-height:92vh;margin:auto 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom,0px));border-radius:18px 18px 0 0;border-width:1px 0 0}.mm-skala{gap:4px}}
.mm-liste{display:grid;gap:7px;margin-top:12px!important;padding-left:18px!important}
.mm-dank{display:grid;justify-items:center;gap:4px;padding:18px 0 6px;text-align:center}
.mm-dank svg{color:var(--a)}
`;
