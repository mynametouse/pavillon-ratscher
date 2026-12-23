// ===================== natur-wasser: what a water device does, in numbers and short sentences (VSWTEXT, pure) =====================
// VSWTEXT.fakten(typ, o, w, labor) → { zeilen: [[what, value] …], satz: [sentence …], tafel: null | [{ name, lv, wort }] , kette: null | [{ name, kurz, tut, wechsel }],
//                                     hinweise: [{ lv, text, warum }] }
//   o: the item's options (GBKAT.opts), w: its values (vs.w), labor: the laboratory's numbers { eisen, mangan, nitrat, bakterien, ph } or null
// VSWTEXT.LABOR: the numbers one can type in from a laboratory's sheet; .laborOk(v) → what of it is usable, or null
import { VSWR } from './vs_wasser_regeln.js';
export const VSWTEXT = (() => {
  const de = VSWR.de,
    n0 = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ' ');
  const LABOR = [
    { id: 'eisen', name: 'Eisen', einheit: 'mg/l', max: 50 },
    { id: 'mangan', name: 'Mangan', einheit: 'mg/l', max: 10 },
    { id: 'nitrat', name: 'Nitrat', einheit: 'mg/l', max: 500 },
    { id: 'bakterien', name: 'Keime', einheit: '/100 ml', max: 100000 },
    { id: 'pestizid', name: 'Spritzmittel', einheit: 'µg/l', max: 100 },
    { id: 'uran', name: 'Uran', einheit: 'µg/l', max: 1000 },
    { id: 'arsen', name: 'Arsen', einheit: 'µg/l', max: 1000 },
    { id: 'blei', name: 'Blei', einheit: 'µg/l', max: 1000 },
    { id: 'ph', name: 'pH-Wert', einheit: '', max: 14 },
  ];
  // µg/l, TrinkwV 2023, annex 2 (read 23.12.2026). From 12 January 2028 lead may be 5, arsenic in new plants 4
  const METALL = { uran: 10, arsen: 10, blei: 10 };
  // without these numbers nobody can call a well's water drinkable
  const PFLICHT = ['bakterien', 'nitrat', 'uran', 'arsen', 'blei'];
  function laborOk(v) {
    const r = {};
    for (const q of LABOR) {
      const z = v && v[q.id];
      if (typeof z === 'number' && Number.isFinite(z) && z >= 0 && z <= q.max) r[q.id] = z;
    }
    return Object.keys(r).length ? r : null;
  }
  const WORT = ['fast ganz weg', 'zum Teil weg', 'bleibt drin'];
  const strom = kWh => `${de(kWh)} kWh`;
  function fakten(typ, o, w, labor = null) {
    const R = { zeilen: [], satz: [], tafel: null, kette: null, hinweise: [] },
      z = (a, b) => R.zeilen.push([a, b]),
      s = t => R.satz.push(t);
    w = w || {};
    if (typ === 'vs-brunnen') {
      const lmin = (w.lh || 0) / 60;
      z('Fördert', lmin ? `${Math.round(lmin)} Liter in der Minute` : 'nichts, das Wasser steht zu tief');
      if (!w.hand) {
        if (w.W) z('Strom', `${n0(w.W)} Watt, solange sie läuft`);
        if (lmin && w.W) z('1000 Liter kosten', strom(((1000 / w.lh) * w.W) / 1000));
        // what a longer way takes, in the pipe of the ground
        for (const m of [30, 60]) {
          const v = VSWR.verlust(lmin, 26, m, 4);
          z(`Verlust auf ${m} m Rohr`, `${de(v)} bar (32 mm außen)`);
        }
        s('Jeder Meter Höhe kostet 0,1 bar. An einer Dusche sollen 1,5 bar ankommen.');
      } else
        s(
          'Sie saugt höchstens ' +
            de(VSWR.saughoehe()) +
            ' Meter hoch. Danach hilft nur eine Pumpe, die im Wasser hängt.'
        );
    } else if (typ === 'vs-druck') {
      z('Vorrat bei Druck', `${de(w.l)} Liter`);
      z('Schaltet', 'ein bei 1,5 bar, aus bei 2 bar');
      s('Ist der Vorrat zu klein, springt die Pumpe bei jedem Glas Wasser an und wird nicht alt.');
    } else if (typ === 'vs-filter') {
      const lab = laborOk(labor),
        K = VSWR.kette(w.stufen || [], lab),
        metall = lab && K.rest.metalle > 0 ? Object.keys(METALL).filter(k => lab[k] > METALL[k]) : [],
        name = k => LABOR.find(q => q.id === k).name,
        fehlt = lab ? PFLICHT.filter(k => lab[k] == null).map(name) : [];
      R.kette = K.stufen.map(q => ({ name: q.name, kurz: q.kurz, tut: q.tut, wechsel: q.wechsel }));
      R.tafel = VSWR.STOFFE.map(q => ({ name: q.name, lv: K.rest[q.id], wort: WORT[K.rest[q.id]] }));
      R.hinweise = K.hinweise.slice();
      for (const k of metall)
        R.hinweise.push({ lv: 1, text: `${name(k)}: ${de(lab[k])} µg/l, erlaubt sind ${METALL[k]}.`, warum: 'Das hält nur eine Umkehrosmose sicher zurück.' }); // prettier-ignore
      if (fehlt.length && K.sperre) R.hinweise.push({ lv: 2, text: `Noch kein Trinkwasser: Es fehlt ${fehlt.join(', ')}.`, warum: 'Bitte das Labor auch danach suchen lassen und die Werte hier eintragen.' }); // prettier-ignore
      z('Druckverlust', `${de(K.bar)} bar bei 10 Litern in der Minute`);
      if (K.trinkbar && !metall.length && !fehlt.length)
        s('Mit diesen Laborwerten hält die Reihe alle eingetragenen Grenzwerte ein. Einmal im Jahr nachmessen.');
    } else if (typ === 'vs-tischfilter') {
      z('Schafft', `etwa ${w.lTag} Liter am Tag`);
      s('Das Wasser sickert nur mit seinem eigenen Gewicht hindurch. Oben voll, geht es am schnellsten.');
    } else if (typ === 'vs-wassertank' || typ === 'vs-erdtank') {
      z('Reicht zu zweit', `${Math.floor(w.l / 130)} Tage mit Dusche und Küche`);
      z('Wiegt voll', `${n0(w.l + (typ === 'vs-erdtank' ? 0.07 * w.l : 15))} kg`);
      if (typ === 'vs-erdtank')
        s(
          '80 Zentimeter Erde halten hier den Frost eines strengen Winters ab. Unter einem geräumten Weg dringt er tiefer.'
        );
      else s('Er ist so schwer wie vier Erwachsene. Der Boden darunter braucht Balken auf ganzer Länge.');
    } else if (typ === 'vs-regentank') {
      // half the roof of a 24 m² summer house, 85 mm in July
      z('10 mm Regen', `${n0(VSWR.regen(12, 10))} Liter von 12 m² Dach`);
      z('Voll nach', `${de(Math.round((w.l / VSWR.regen(12, 10)) * 10))} mm Regen`);
      s('Vor dem Frost ablassen. Wasser dehnt sich beim Gefrieren um ein Zehntel und drückt den Tank auf.');
    } else if (typ === 'vs-warmwasser') {
      const e = VSWR.warm(35, 10, 40);
      z('Eine Dusche', `35 Liter mit 40 °C, ${strom(e)} Wärme`);
      if (w.heizung === 'ofen') {
        z('Eine Füllung heizen', `${n0(w.l)} Liter auf 60 °C mit ${de(VSWR.holz(VSWR.warm(w.l, 10, 60)))} kg Holz`);
        z('Reicht für', `${Math.floor(VSWR.mischen(w.l, 60) / 35)} Duschen`);
      } else if (w.heizung === 'elektro') z('Strom für vier Duschen', strom(4 * e));
      else z('Reicht für', `${Math.floor(VSWR.mischen(w.l, 60) / 35)} Duschen, voll geladen`);
    } else if (typ === 'vs-dusche') {
      z('Fünf Minuten', '35 Liter');
      if (w.sack) {
        z('Im Sack', '20 Liter, gut drei Minuten');
        s('Nach drei bis vier Stunden Sonne ist er warm. An trüben Tagen die Hälfte mit Wasser vom Herd mischen.');
      } else if (w.sonne) {
        z('Nach einem Sommertag', 'gut 40 °C in der Säule, an heißen Tagen über 50');
        s('Im Oktober ist das Wasser nur noch lau. Vor dem ersten Frost ganz leeren.');
      } else z('Wärme dafür', `${strom(VSWR.warm(35, 10, 40))} oder ${de(VSWR.holz(VSWR.warm(35, 10, 40)))} kg Holz`);
    } else if (typ === 'vs-toilette') {
      const k = VSWR.kanister(w.kanister || 10, 2);
      if (w.selbst) s('Ohne Lüfter: Nach jedem Mal eine Schaufel Sägespäne, dann riecht es nach Holz.');
      z('Spart zu zweit', 'rund 60 Liter Wasser am Tag');
      if (k > 0) z('Kanister voll nach', `${k} Tagen zu zweit`);
      s('Flüssiges mit der achtfachen Menge Wasser verdünnt düngt Hecken und Obstbäume.');
    } else if (typ === 'vs-schilfbeet') {
      z('Reicht für', `${Math.max(1, Math.floor(w.leute))} Personen`);
      s('Was hineinläuft, muss biologisch abbaubar sein. Farbe, Chlor und Öl töten das Beet.');
    } else if (typ === 'vs-zapfstelle') {
      const q = VSWR.einfrieren({ da: 18, di: 15, ta: -10 }),
        d = VSWR.einfrieren({ da: 18, di: 15, daemm: 20, ta: -10 }),
        h = VSWR.heizkabel(5, 10, 98);
      if (w.frost) s('Das Ventil sitzt 80 Zentimeter tief. Über der Erde steht nach dem Schließen kein Wasser mehr.');
      else {
        z('Bei −10 °C zugefroren', `nach ${de(q.zu)} Stunden, mit 2 cm Dämmung nach ${de(d.zu)}`);
        z('Heizkabel auf 5 m', `${strom(h.tag)} am Tag, ${n0(h.jahr)} kWh im Winter`);
        s(
          'Dämmen verzögert den Frost nur. Leeren kostet nichts, ein Heizkabel frisst im Winter mehr Strom, als das Dach dann erntet.'
        );
      }
    } else if (typ === 'vs-kanister') {
      z('Vorrat', `${n0(w.l)} Liter`);
      z('Reicht zu zweit', `${Math.floor(w.l / 8)} Tage zum Trinken und Kochen`);
      s('Nach drei Tagen frisch füllen. Was übrig ist, bekommen die Blumen.');
    } else if (typ === 'vs-regner') {
      const mm = w.lh / (Math.PI * w.r * w.r);
      z('Verteilt', `${de(mm)} mm in der Stunde auf ${n0(Math.PI * w.r * w.r)} m²`);
      z('10 mm für eine Woche', `${de(Math.round((10 / mm) * 10) / 10)} Stunden, ${n0((10 / mm) * w.lh)} Liter`);
      z('Druck', `mindestens ${de(w.bar)} bar`);
    } else if (typ === 'pf-ventile') {
      // v25-roboter
      z('Kreise', `${(o && o.kreise) === '4' ? 'vier' : 'sechs'}, immer nur einer offen`);
      z('Ventile', '24 Volt, auch bei Nässe ungefährlich');
      s('Hinter dem Druckminderer stehen gut zwei bar. Mehr mögen Tropfrohr und Sprüher nicht.');
    } else if (typ === 'pf-mikro') {
      z('Verbrauch', `${n0(w.lh || 0)} Liter in der Stunde`);
      s('Eine Viertelstunde am frühen Morgen reicht. Mittags verdunstet die Hälfte.');
    } else if (typ === 'vs-tropf') {
      const l = VSWR.tropf(w.m);
      z('Gibt', `${n0(l.lh)} Liter in der Stunde aus ${Math.round(w.m / 0.3)} Tropfern`);
      z('Für 20 mm je Woche', `zweimal ${de(Math.round(((o.w * o.d * 20) / 2 / l.lh) * 10) / 10)} Stunden`);
      z('Druck', '1 bis 1,5 bar nach dem Druckminderer');
      s('Mit Mulch darüber verdunstet noch einmal etwa ein Drittel weniger.');
    }
    return R;
  }
  return { fakten, LABOR, laborOk };
})();
