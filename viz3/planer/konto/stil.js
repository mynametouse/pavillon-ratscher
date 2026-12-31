// How the windows of the account look (konto.js): the windows of „Meine Gärten“ (src/grund/ablage/gaerten_stil.js) with fields for address and password
export const STIL = `
.gp-gaerten .ko-form{display:grid;gap:13px;margin:14px 0 0}
.gp-gaerten .ko-form label.ko-feld{display:grid;gap:5px;font-size:13.5px;font-weight:600}
.gp-gaerten .ko-form input:is([type=email],[type=password],[type=text]){width:100%;height:44px;padding:0 12px;border:1.5px solid var(--l);border-radius:10px;background:var(--e);color:var(--et);font:400 16px/1 var(--f-body,"IBM Plex Sans",system-ui,"Segoe UI",sans-serif)}
.gp-gaerten .ko-form input:focus{outline:0;border-color:var(--t);box-shadow:0 0 0 3px color-mix(in srgb,var(--t) 14%,transparent)}
.ko-wort{position:relative;display:block}
.gp-gaerten .ko-wort input:is([type=password],[type=text]){padding-right:88px}
.gp-gaerten .ko-wort button{position:absolute;right:4px;top:4px;height:36px;padding:0 10px;border:0;border-radius:7px;background:none;color:var(--l);font-size:13px;font-weight:500}
.gp-gaerten .ko-wort button:hover{color:var(--t)}
.ko-leise{color:var(--l);font-size:13px;font-weight:400}
.gp-gaerten .ko-haken{display:flex;align-items:flex-start;gap:9px;font-size:14px;cursor:pointer}
.ko-haken input{flex:none;width:18px;height:18px;margin:1px 0 0;accent-color:var(--t)}
.gp-gaerten .ko-fehler{padding:9px 12px;border-radius:9px;background:var(--gg-warnbg,#f4e3c8);color:var(--gg-warnfg,#6b360c)}
.gp-gaerten .ko-fehler:empty{display:none}
.gp-gaerten .ko-gross{width:100%;height:46px;font-size:15px}
.ko-links{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:14px;font-size:13.5px}
.ko-links .gp-text{color:var(--l)}
.ko-links .gp-text:hover{color:var(--t)}
.ko-wer{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px;margin-bottom:12px;overflow-wrap:anywhere}
.ko-wer b{font-size:15px}
.ko-code{display:grid;grid-template-columns:auto minmax(0,1fr);gap:18px;align-items:center;margin:14px 0 4px}
.ko-code svg{display:block;width:172px;height:172px;padding:10px;border-radius:10px;background:#fff}
.ko-code strong{display:block;margin:8px 0;font:600 22px/1.2 ui-monospace,Consolas,monospace;letter-spacing:.06em;overflow-wrap:anywhere}
@media (max-width:560px){.ko-code{grid-template-columns:minmax(0,1fr);justify-items:center;text-align:center}.gp-gaerten .gp-weg .gp-knopf{min-height:42px}}
`;
