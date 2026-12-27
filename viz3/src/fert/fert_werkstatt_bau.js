// ===================== V44: a ready-made workshop built stage by stage (FWBAU, pure) =====================
// Falko, 25.12.2026, 13:06: „Und natürlich wollen wir auch hier wieder zuschauen können, wie das Ganze aufgebaut wird. Also wie eine bis mehrere Personen die Werkstatt aufbauen und einrichten …
// Also auch die Zwischenschritte sollen gezeigt werden.“ The order in which it goes with little money: clear the ground, take down what is used again, floor, garage, hall, power, furnishing.
//   FWBAU.etappen(W, stage)   [{ id, name, text, tage: days, leute }]
//   FWBAU.kalender(W, stage)  { stage: [the first day, the last day] }
//   FWBAU.stand(id)           what stands there after this stage: { frei: the ground is cleared, unterstand: today's lean-to is gone, garage: it has moved, maschinen: the machines
//                             stand at their new places, teil(item): is this thing of the workshop there already }
import { FWERKST } from './fert_werkstatt.js';
export const FWBAU = (() => {
  const REIHE = ['platz', 'abbau', 'boden', 'garage', 'halle', 'strom', 'einrichten'];
  const PLATZ = 'Gras kurz mähen, Schnur spannen, Ecken mit Pflöcken abstecken. Lose Dinge wegtragen.',
    GARAGE = 'Leer räumen, Dach und Wände Blech für Blech abschrauben und nummerieren, hinten auf Gehwegplatten wieder aufstellen. Die Betonplatte im Garten ist danach frei.', // prettier-ignore
    OFEN = 'Ofen auf ein Blech, Rohr durch die Wand, vom Schornsteinfeger abnehmen lassen. Der Stromerzeuger bleibt draußen, drinnen hängt ein Verteiler. Zuletzt kommt über jeden Platz eine Leuchte.'; // prettier-ignore
  // [id, name, text, days, people]
  function umzug() {
    return [
      ['platz', 'Platz frei machen', 'Das Gerümpel neben dem Anbau kommt weg. Gras kurz mähen, Schnur spannen, die Ecken der Garage mit Pflöcken abstecken.', 0.5, 2], // prettier-ignore
      [
        'boden',
        'Boden für die Garage',
        'Splitt abziehen, Gehwegplatten darauf, zum Hof hin eine kleine Rampe für den Rollwagen.',
        1,
        2,
      ],
      ['garage', 'Garage umsetzen', GARAGE, 3, 4],
      ['strom', 'Ofen, Strom, Licht', OFEN, 0.5, 2],
      ['einrichten', 'Einrichten', 'Öltisch, Laser und Trockenregal in die Garage, Schleifbank und Packtisch dazu. Regale und Werkzeugwände zum Schluss.', 1, 2], // prettier-ignore
    ];
  }
  function neubau(W, st) {
    const g = W.bau.reduce((s, b) => s + b.o.w * b.o.d, 0),
      fraese = FWERKST.stufe(st).gruppe === 'b',
      zu = W.bau.some(b => b.o.sv === 'tor');
    return [
      ['platz', 'Platz frei machen', PLATZ, 0.5, 2],
      ['abbau', 'Unterstand abbauen', 'Dach, Wände, Pfosten, in dieser Reihenfolge. Gerade Hölzer und die Wellplatten beiseitelegen, sie kommen wieder dran. Die Maschinen stehen solange unter einer Plane.', 1.5, 2], // prettier-ignore
      ['boden', 'Boden und Fundamente', 'Löcher für die Pfosten, 80 cm tief. Splitt auf Vlies, darauf ein Weg aus Gehwegplatten für den Rollwagen.', Math.max(2, Math.round(g / 22)), 2], // prettier-ignore
      ['garage', 'Garage umsetzen', GARAGE, 3, 4],
      ['halle', W.bau[0].name + ' aufstellen', 'Pfosten einbetonieren, Pfetten und Sparren, dann das Dach. ' + (zu ? 'Zuletzt Wände, Fenster und Schiebetor.' : 'Zuletzt die Bretter an der Rückwand.'), Math.max(3, W.tage.bau - 6), 2], // prettier-ignore
      ['strom', 'Ofen, Strom, Licht', OFEN, 1, 2],
      ['einrichten', 'Einrichten', (fraese ? 'Säge und Tische an ihren Platz, dann die Fräse.' : 'Säge, Schleifer und Tische an ihren Platz. Der Platz für die Fräse bleibt frei.') + ' Regale und Werkzeugwände zum Schluss, damit alles nah an seiner Hand hängt.', 1.5, 2], // prettier-ignore
    ];
  }
  const etappen = (W, st) => (W.alt ? umzug() : neubau(W, st)).map(([id, name, text, tage, leute]) => ({ id, name, text, tage, leute })); // prettier-ignore
  // on which days: { stage: [first, last] }
  function kalender(W, st) {
    const K = {};
    let t = 0;
    for (const e of etappen(W, st)) {
      const ab = Math.floor(t + 1e-6) + 1;
      t += e.tage;
      K[e.id] = [ab, Math.max(ab, Math.ceil(t - 1e-6))];
    }
    return K;
  }
  function stand(id) {
    const n = REIHE.indexOf(id),
      nach = k => n >= REIHE.indexOf(k);
    return {
      frei: nach('platz'),
      unterstand: nach('abbau'),
      garage: nach('garage'),
      maschinen: nach('einrichten'),
      teil(it) {
        if (it.typ === 'platten') return nach('boden');
        if (it.typ === 'werkschuppen') return nach('halle');
        // (V53: … and the lamps: who furnishes it sees what he does)
        if (it.typ === 'ding' && (it.was === 'Licht' || /^(holzofen|holzkiste)$/.test(((it.o || {}).moebel || [{}])[0].d))) return nach('strom'); // prettier-ignore
        return nach('einrichten');
      },
    };
  }
  return { REIHE, etappen, kalender, stand };
})();
