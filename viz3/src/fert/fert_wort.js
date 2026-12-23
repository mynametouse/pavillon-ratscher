// ===================== V27c: what the router does just now, in plain words (FWORT, pure) =====================
// The strip under the picture and the screen of the machine say the same: the step, below it what happens this very moment or what one's own hands have to do.
//   FWORT.tut(w, B)       a short sentence for the moment w (FBAHN.stelle)        .technik(s, B)   with what a step works, for the small line        .wer(tool, B)   its name
import { FBRETT } from './fert_brett.js';
import { FBAHN } from './fert_bahn.js';
export const FWORT = (() => {
  const { min, max } = Math,
    NTE = ['', 'Erste', 'Zweite', 'Dritte', 'Vierte', 'Fünfte', 'Sechste', 'Siebte', 'Achte', 'Neunte', 'Zehnte'];
  const wer = (k, B) => (k === 'fase' && FBRETT.schraeg(B) !== 45 ? 'Winkelfräser' : FBAHN.WZ[k].name);
  function wechsel(w, s, B) {
    const P = s.P,
      an = m => P.findIndex(e => e[5] === m),
      i = w.k + 1,
      marke = P[min(i, P.length - 1)][5];
    if (marke === 'heb') return 'Druckluft hebt die Absaugung';
    if (marke === 'los') return 'Druckluft öffnet: Der Halter ist frei';
    if (marke === 'fest') return 'Druckluft weg: Der Halter sitzt fest';
    if (marke === 'senk') return 'Die Absaugung senkt sich';
    if (w.rpm > 200) return 'Der Motor läuft aus';
    if (s.alt && i < an('los')) return `${wer(s.alt, B)} zurück auf Platz ${FBAHN.WZ[s.alt].nr}`;
    if (i < an('fest')) return `Weiter zu Platz ${FBAHN.WZ[s.wz].nr}: ${wer(s.wz, B)}`;
    return s.wz === 'taster' ? 'Der Taster kommt mit' : 'Der Sensor misst, wie weit der Fräser herausschaut';
  }
  function bahn(w, s) {
    if (s.messen) {
      const n = s.P.slice(0, w.k + 2).filter(e => e[5] === 'tast' && e[3] > 100).length;
      return `Die Kugel tastet ${['', 'vorn', 'links', 'rechts', 'hinten', 'oben'][n] || 'vorn'} an`;
    }
    if (w.rpm < s.rpm * 0.97 && !w.cut) return 'Der Motor läuft hoch';
    const n = max(1, s.runden.filter(i => i <= w.k + 1).length),
      alle = s.runden.length;
    if (s.wz === 'plan') {
      const je = alle / s.zuege;
      return `${s.zuege > 1 ? (n <= je ? 'Grob, ' : 'Fein, ') : ''}Bahn ${((n - 1) % je) + 1} von ${je}`;
    }
    return alle > 1 ? `${NTE[n] || n + '.'} Runde von ${alle}` : 'Einmal rundum';
  }
  function tut(w, B) {
    const s = w.s;
    if (s.tun) return s.tun;
    if (s.art === 'start')
      return w.k < 4 ? 'Erst ganz nach oben' : w.k < 8 ? 'Dann ganz nach links' : 'Dann ganz nach hinten';
    if (s.art === 'heim') return w.rpm > 200 ? 'Der Motor läuft aus' : 'Gleich ist der Tisch frei';
    return s.art === 'wechsel' ? wechsel(w, s, B) : bahn(w, s);
  }
  function technik(s, B) {
    if (s.messen) return 'Dafür braucht es ein eigenes Messprogramm';
    if (s.art === 'start') return 'Einmal am Tag: Die Achsen suchen ihren Nullpunkt';
    if (s.art !== 'bahn') return '';
    const q = FBAHN.WZ[s.wz],
      mass = s.wz === 'kehl' ? 'R ' + B.rr : s.wz === 'fase' ? FBRETT.schraeg(B) + '°' : q.mass;
    return `${wer(s.wz, B)} ${mass}, ${q.rpm.toLocaleString('de-DE')} je min, ${(q.vf / 1000).toFixed(1).replace('.', ',')} m/min`;
  }
  return { tut, technik, wer };
})();
