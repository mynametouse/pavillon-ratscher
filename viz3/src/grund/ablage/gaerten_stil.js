// planer: how „Meine Gärten“ and its windows look (gaerten_fenster.js puts it into the page once). The colours are those of today's planner (shell/css/layout.css, gestalten.css) unless the page
// around it says otherwise. Every garden is a sheet of a site plan with its name written below it, not a box with a picture in it.
export const GAERTENSTIL = `
.gp-gaerten{--p:var(--paper,#eceee8);--t:var(--ink,#23241f);--l:var(--muted,#5f635a);--r:var(--line,#c9cdc1);--f:var(--gg-feld,#f6f7f3);--a:var(--larch,#9b6a3a);--e:#fff;--et:#23241f;
 position:relative;box-sizing:border-box;max-width:1360px;margin:0 auto;padding:22px clamp(16px,3.6vw,48px) 18px;color:var(--t);font:400 14px/1.45 var(--f-body,"IBM Plex Sans",system-ui,"Segoe UI",sans-serif)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .gp-gaerten{--e:#2a2c27;--et:#e8e9e3}}
.gp-ueber{display:contents}
.gp-ueber .gp-meldung{z-index:2147483000;bottom:84px}
.gp-gaerten *{box-sizing:border-box}
.gp-gaerten h2,.gp-gaerten h3,.gp-gaerten p{margin:0;letter-spacing:normal;text-transform:none}
.gp-gaerten p{font-family:inherit;line-height:inherit}
.gp-gaerten button{font:inherit;color:inherit;cursor:pointer}
.gp-gaerten :is(button,input,a):focus-visible{outline:2px solid var(--a);outline-offset:2px}
.gp-kopf{display:flex;align-items:center;gap:10px;margin-bottom:16px}
.gp-gaerten h2{font:700 26px/1.15 var(--f-display,"Zen Kaku Gothic New",system-ui,"Segoe UI",sans-serif);letter-spacing:-.01em;text-wrap:balance}
.gp-kopf h2,.gp-marke{flex:1}
.gp-marke{font:700 18px/1.2 var(--f-display,"Zen Kaku Gothic New",system-ui,"Segoe UI",sans-serif);letter-spacing:-.01em}
.gp-schmaldatei{display:none}
/* a telephone: one row at the top, and the field for the address on the first screen (Falko, 2.1.2027: „berücksichtige auch die User Journey, insbesondere am Handy“) */
@media (max-width:560px){.gp-gaerten{padding-top:12px}.gp-kopf{flex-wrap:wrap;gap:8px;margin-bottom:12px}.gp-kopf h2{flex:1 1 auto}.gp-kopf .gp-knopf,.gp-kopf .gp-sprache.gp-sprache{height:38px;padding:0 12px;font-size:13.5px}.gp-kopf [data-tu=oeffne]{display:none}.gp-schmaldatei{display:inline-flex}}

/* the first visit: the garden fills the page, the panel lies on it as the panels do in the 3D garden */
.gp-held{position:relative;display:grid;align-items:center;min-height:clamp(306px,calc(100vh - 345px),640px);padding:18px;border-radius:14px;overflow:hidden;background:#8f9f78}
.gp-bild img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:70% 62%;opacity:0}
.gp-bild img.gp-da{opacity:1}
.gp-tafel{position:relative;width:min(392px,100%);padding:24px 24px 20px;border-radius:13px;background:var(--p);box-shadow:0 10px 34px rgb(20 26 14/.28)}
.gp-tafel p{margin:9px 0 16px;font-size:15px;line-height:1.5}
.gp-suche{display:flex;height:44px;border:1.5px solid var(--l);border-radius:10px;background:var(--e);overflow:hidden}
.gp-suche:focus-within{border-color:var(--t);box-shadow:0 0 0 3px color-mix(in srgb,var(--t) 14%,transparent)}
.gp-suche input{flex:1;min-width:0;padding:0 12px;border:0;outline:0!important;background:none;color:var(--et);font:400 16px/1 var(--f-body,"IBM Plex Sans",system-ui,"Segoe UI",sans-serif)}
.gp-suche input::placeholder{color:var(--l)}
.gp-suche button{padding:0 18px;border:0;background:var(--t);color:var(--p);font-weight:500}
.gp-suche button:hover{background:color-mix(in srgb,var(--t) 88%,var(--p))}
.gp-tafel .gp-neu{margin-top:13px;color:var(--l);font-size:14px}
.gp-tafel .gp-neu:hover{color:var(--t)}
.gp-zeit{position:absolute;right:16px;bottom:16px;display:flex;gap:3px;padding:4px;border-radius:11px;background:var(--p);box-shadow:0 4px 16px rgb(20 26 14/.24)}
.gp-zeit button{height:32px;padding:0 13px;border:0;border-radius:8px;background:none;font-weight:500}
.gp-zeit button:hover{background:color-mix(in srgb,var(--t) 7%,var(--p))}
.gp-zeit button[aria-pressed=true]{background:var(--t);color:var(--p)}
.gp-gaerten .gp-film{position:absolute;z-index:1;right:16px;top:16px;display:flex;align-items:center;gap:10px;height:44px;padding:0 17px 0 6px;border:0;border-radius:22px;background:var(--p);color:var(--t);font-weight:600;box-shadow:0 4px 16px rgb(20 26 14/.26)}
.gp-film i{display:grid;place-items:center;width:33px;height:33px;border-radius:50%;background:var(--t);color:var(--p)}
.gp-film small{color:var(--l);font-size:13px;font-weight:400;font-variant-numeric:tabular-nums}
.gp-gaerten .gp-film:hover{background:color-mix(in srgb,var(--t) 7%,var(--p))}
@media (prefers-reduced-motion:no-preference){.gp-bild img{transition:opacity .7s}}
@media (max-width:700px){
.gp-held{display:block;min-height:0;padding:0;overflow:visible;background:none}
.gp-bild{position:relative;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#8f9f78}
.gp-tafel{width:auto;margin:-30px 10px 0;padding:18px 18px 12px}
.gp-tafel h2{font-size:24px}
.gp-tafel p{margin:6px 0 14px}
.gp-tafel .gp-neu{margin-top:8px}
.gp-zeit{top:12px;right:12px;bottom:auto}
.gp-gaerten .gp-film{right:auto;left:12px;top:12px}
}
.gp-knopf{display:inline-flex;align-items:center;justify-content:center;height:34px;padding:0 14px;border:1px solid var(--r);border-radius:9px;background:var(--f);font-weight:500!important;white-space:nowrap}
.gp-knopf:hover{border-color:var(--l)}
.gp-knopf.pri{background:var(--t);border-color:var(--t);color:var(--p)!important}
.gp-text{padding:0;border:0;background:none;color:inherit;text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--r)}
.gp-text:hover{text-decoration-color:currentColor}
@media (pointer:coarse){.gp-text{display:inline-flex;align-items:center;min-height:32px}}

.gp-reihe{display:grid;grid-template-columns:repeat(auto-fill,minmax(236px,1fr));gap:18px 20px}
.gp-blatt,.gp-beispiel{position:relative;min-width:0}
.gp-auf{display:block;width:100%;padding:0;border:0;background:none;color:inherit;text-align:left;text-decoration:none}
.gp-daheim .gp-foto{background:#8f9f78}
.gp-plan{display:block;width:100%;aspect-ratio:320/214;border:1px solid var(--r);border-radius:8px;overflow:hidden;background:#e3e6d8}
.gp-plan img,.gp-plan svg{display:block;width:100%;height:100%}
.gp-auf:hover .gp-plan,.gp-neu:hover .gp-plan{border-color:var(--t)}
.gp-unter{display:grid;grid-template-columns:1fr auto;gap:0 6px;align-items:center;padding:7px 0 0 1px}
.gp-name{min-width:0;overflow:hidden;font:600 14.5px/1.3 var(--f-body,"IBM Plex Sans",system-ui,"Segoe UI",sans-serif);white-space:nowrap;text-overflow:ellipsis}
.gp-daten{display:flex;gap:12px;color:var(--l);font-size:13px;line-height:1.4;white-space:nowrap}
.gp-unter>:is(.gp-name,.gp-daten){grid-column:1}
.gp-mehr{grid-row:1/span 2;grid-column:2;display:grid;place-items:center;width:32px;height:32px;padding:0;border:1px solid transparent;border-radius:9px;background:none}
.gp-mehr:hover,.gp-mehr[aria-expanded=true]{border-color:var(--r);background:var(--f)}
.gp-mehr svg{fill:currentColor}
.gp-namefeld{grid-column:1/-1;width:100%;height:34px;padding:0 9px;border:1px solid var(--l);border-radius:8px;background:var(--e);color:var(--et);font:600 14.5px/1 var(--f-body,"IBM Plex Sans",system-ui,"Segoe UI",sans-serif)}
.gp-neu{display:block;align-self:start;width:100%;padding:0;border:0;background:none;text-align:left}
.gp-neu .gp-plan{border-style:dashed}
.gp-neu .gp-luft{stroke-dasharray:7 6}
.gp-neu:hover .gp-luft{stroke-dasharray:none}
@media (max-width:560px){.gp-reihe>.gp-neu{display:flex;align-items:center;gap:13px}.gp-reihe>.gp-neu .gp-plan{flex:none;width:112px;aspect-ratio:16/10}.gp-reihe>.gp-neu .gp-unter{padding:0}}

.gp-zwischen{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 18px;margin:16px 0 8px}
.gp-zwischen h3{margin:0;font:600 15px/1.3 var(--f-body,"IBM Plex Sans",system-ui,"Segoe UI",sans-serif)}
.gp-links{display:flex;flex-wrap:wrap;gap:4px 20px;margin-left:auto}
.gp-schmal{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px 20px}
.gp-schmal .gp-auf{display:flex;align-items:center;gap:13px}
.gp-schmal .gp-plan{flex:none;width:148px;aspect-ratio:16/10;border-radius:8px}
.gp-foto{border:0}
.gp-foto img{object-fit:cover}
.gp-auf:hover .gp-foto{box-shadow:0 0 0 2px var(--t)}
.gp-schmal :is(.gp-name,.gp-daten){white-space:normal}
.gp-schmal .gp-neben{min-width:0}

.gp-fuss{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:20px;color:var(--l);font-size:13px}
.gp-hinweis{display:flex;align-items:center;gap:14px;margin-bottom:16px;padding:10px 14px;border-radius:9px;background:var(--gg-warnbg,#f4e3c8);color:var(--gg-warnfg,#6b360c)}
.gp-hinweis p{flex:1}
.gp-ruhig{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:-4px 0 16px;color:var(--l)}
.gp-hinweis .gp-knopf{background:transparent;border-color:currentColor}

.gp-menue{position:absolute;z-index:5;right:0;top:calc(100% + 4px);min-width:176px;padding:5px;border:1px solid var(--r);border-radius:11px;background:var(--f);box-shadow:0 8px 26px rgb(35 36 31/.2)}
.gp-menue button{display:block;width:100%;padding:7px 11px;border:0;border-radius:7px;background:none;text-align:left}
.gp-menue button:is(:hover,:focus-visible){background:var(--p);outline-offset:-2px}
.gp-menue button.gp-schlimm{color:var(--gg-bad,#a3231b)}

.gp-gaerten dialog{width:min(520px,calc(100vw - 32px));max-height:calc(100vh - 40px);padding:20px 22px 18px;overflow:auto;border:1px solid var(--r);border-radius:13px;background:var(--f);color:var(--t);box-shadow:0 18px 60px rgb(35 36 31/.35)}
.gp-gaerten dialog::backdrop{background:rgb(35 36 31/.38)}
.gp-gaerten dialog h3{margin:0 40px 12px 0;font:700 18px/1.3 var(--f-display,"Zen Kaku Gothic New",system-ui,"Segoe UI",sans-serif);overflow-wrap:anywhere}
.gp-gaerten dialog.gp-filmfenster{width:min(1120px,calc(100vw - 32px),calc((100vh - 128px)*16/9 + 46px));padding-bottom:22px}
.gp-filmfenster video{display:block;width:100%;aspect-ratio:16/9;border-radius:9px;background:#15170f}
@media (max-width:560px){.gp-gaerten dialog.gp-filmfenster{padding:16px 12px 14px}}
.gp-zu{position:absolute;top:13px;right:13px;display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:9px;background:none}
.gp-zu:hover{background:var(--p)}
.gp-weg{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 16px;align-items:center;padding:12px 0;border-top:1px solid var(--r)}
.gp-weg p,.gp-klein{color:var(--l);font-size:13px}
.gp-weg .gp-knopf{grid-column:2;grid-row:1/span 2;min-width:150px}
.gp-weg .gp-namefeld{margin-top:6px;font-weight:400}
@media (max-width:560px){.gp-weg{grid-template-columns:minmax(0,1fr)}.gp-weg .gp-knopf{grid-area:auto;margin-top:7px;justify-content:center}}
.gp-knopf:disabled{opacity:.45;cursor:default}
.gp-gast .gp-plan{aspect-ratio:476/236;margin-bottom:12px}
.gp-tasten{display:flex;justify-content:flex-end;gap:10px;margin-top:16px}
@media (max-width:560px){.gp-tasten{flex-direction:column-reverse}.gp-tasten .gp-knopf{justify-content:center;min-height:42px}}
.gp-klein{padding-top:12px;border-top:1px solid var(--r)}
.gp-zeile{display:grid;grid-template-columns:96px minmax(0,1fr) auto;gap:2px 14px;align-items:center;padding:9px 0;border-top:1px solid var(--r)}
.gp-zeile .gp-plan{border-radius:4px}

.gp-meldung{position:fixed;z-index:20;left:50%;bottom:22px;display:flex;align-items:center;gap:16px;width:max-content;max-width:min(560px,calc(100vw - 32px));box-sizing:border-box;padding:11px 16px;transform:translateX(-50%);border-radius:11px;background:#23241f;color:#f1f2ec;outline:1px solid rgb(241 242 236/.14);font-size:14px;line-height:1.4;box-shadow:0 10px 30px rgb(0 0 0/.3)}
.gp-meldung button{flex:none;padding:0;border:0;background:none;color:#f4c542;font-weight:600}
.gp-gaerten.gp-zieht::after{content:attr(data-zieh);position:fixed;z-index:30;inset:14px;display:grid;place-items:center;border:2px dashed var(--a);border-radius:14px;background:color-mix(in srgb,var(--p) 90%,transparent);font:600 20px/1.3 var(--f-body,"IBM Plex Sans",system-ui,"Segoe UI",sans-serif)}
@media (prefers-reduced-motion:no-preference){.gp-meldung{animation:gp-hoch .18s ease-out}@keyframes gp-hoch{from{transform:translate(-50%,10px);opacity:0}}}
`;
