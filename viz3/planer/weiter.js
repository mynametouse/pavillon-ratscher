// planer: the steps after the border. start.js calls them with the panel, the map and the packet; whoever builds one of them puts it in here (the main thread joins the parts).
//   funde(el, karte, paket, { fertig(paket), zurueck() }) → { weg() }        step 3, „Das habe ich gefunden“ (docs/planer/AUFTRAEGE.md, package C with the data of B)
//   hinein(el, karte, paket, { zurueck() }) → { weg() }                      step 4, „Hineingehen“
// null: the step is not there yet, and the page says so.
export const WEITER = { funde: null, hinein: null };
