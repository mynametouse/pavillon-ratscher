window.GPWALD = window.GPWALD || (() => {
  let A = new Map();
  const daten = d => { A = new Map(d.pflanzen.arten.map(p => [p.id, p])); return true; };
  const V = { baum: 'krone', kleinbaum: 'unterkrone', strauch: 'strauch', kraut: 'staude', boden: 'boden', wurzel: 'wurzel', kletter: 'kletter' };
  function essen(e, jahr) {
    const M = Array.from({ length: 12 }, () => ({ frisch: [], lager: [], anteil: 0 })); let kg = 0;
    for (const q of e.pflanzen) { const p = A.get(q.id); if (!p || !p.ernte) continue; const k = (p.schicht === 'baum' ? 22 : p.schicht === 'strauch' ? 3 : 1.4) * Math.min(1, jahr / (p.schicht === 'baum' ? 9 : 3)); kg += k;
      const [a, b] = p.ernte.monate; for (let m = a; m <= b; m++) M[m - 1].frisch.push({ id: q.id, name: p.name, kg: k / (b - a + 1) }); if (/apfel|kartoffel|zwiebel/.test(q.id)) for (const m of [10, 11, 0, 1]) M[m].lager.push({ id: q.id, name: p.name, kg: k / 6 }); }
    for (const m of M) m.anteil = Math.min(1, [...m.frisch, ...m.lager].reduce((s, q) => s + q.kg, 0) / 40);
    return { kg, anteil: { energie: kg / 1400, eiweiss: kg / 2600, vitc: Math.min(1, kg / 60) }, monate: M, verlauf: [], mehr: [{ satz: 'Zwei Reihen Kartoffeln: rund 30 Kilo mehr, fast die Hälfte der Energie.', id: 'kartoffel' }, { satz: 'Eine Hasel trägt nach sechs Jahren Nüsse, sie halten den ganzen Winter.', id: 'hasel' }] };
  }
  function rechne(e) {
    const alle = [...e.pflanzen, ...e.bestand, ...e.bauten], je = {}, paare = [];
    for (const q of alle) je[q.key] = { naehr: 'satt', licht: 'gut', stockwerk: V[(A.get(q.id) || {}).schicht], saetze: ['Sechs Stunden Sonne im Juni, das reicht.', 'Nährstoffe sind knapp.'] };
    for (const a of alle) for (const b of alle) { if (a === b) continue; const d = Math.hypot(a.x - b.x, a.y - b.y), p = A.get(a.id), q = A.get(b.id); if (d > 14 || !p || !q) continue;
      if (/goumi|erbsen|weissklee|erle/.test(p.id)) paare.push({ a: a.key, b: b.key, wirkung: 'hilft', wodurch: 'stickstoff', staerke: 0.8, satz: `${p.name} gibt ${q.name} Stickstoff.`, beleg: 'gut' });
      else if (/beinwell/.test(p.id)) paare.push({ a: a.key, b: b.key, wirkung: 'hilft', wodurch: 'mulch', staerke: 0.45, satz: `Mulch von ${p.name} nährt ${q.name}.`, beleg: 'erfahrung' });
      else if (/walnuss/.test(p.id)) paare.push({ a: a.key, b: b.key, wirkung: 'stoert', wodurch: 'hemmstoff', staerke: 0.9, satz: `Unter ${p.name} wächst ${q.name} schlecht.`, beleg: 'umstritten' }); }
    const S = ['krone', 'unterkrone', 'strauch', 'staude', 'boden', 'wurzel', 'kletter', 'pilz'], n = s => alle.filter(q => je[q.key].stockwerk === s).length;
    const luecken = [{ id: 'stockwerk-kletter', satz: 'An Zaun und Mauer rankt noch nichts.', fuellt: [{ id: 'wein-regent', warum: 'Verträgt den Frost im Tal.' }, { id: 'kiwibeere-weiki', warum: 'Braucht einen zweiten Stock zur Befruchtung.' }] }, { id: 'bluete-3', satz: 'Im März blüht nur die Hasel, für Hummeln fehlt etwas.', fuellt: [{ id: 'kornelkirsche', warum: 'Blüht ab Ende Februar.' }] }, { id: 'totholz', satz: 'Totholz fehlt, darin wohnen Käfer und Wildbienen.', fuellt: [{ id: 'bau:laubhaufen', warum: 'Aus dem eigenen Laub.' }] }];
    return { paare, je, schichten: S.map(id => ({ id, stand: n(id) > 1 ? 'da' : n(id) ? 'duenn' : 'fehlt' })), luecken, essen: essen(e, e.jahr),
      tiere: [{ id: 'igel', name: 'Igel', stand: 'kommt', satz: 'Er kommt nachts zum Fressen.', fehlt: [{ satz: 'Der Igel findet hier noch keinen Platz für den Winter.', id: 'bau:laubhaufen' }] }, { id: 'rotkehlchen', name: 'Rotkehlchen', stand: 'wohnt', satz: 'Brütet in der Hecke am Bach.', fehlt: [] }, { id: 'hummel', name: 'Hummeln', stand: 'wohnt', satz: '', fehlt: [] }, { id: 'zauneidechse', name: 'Zauneidechse', stand: 'fehlt', satz: '', fehlt: [{ satz: 'Der Zauneidechse fehlt ein warmer Steinhaufen.', id: 'bau:steinhaufen' }] }],
      boden: { satz: 'Unter den Bäumen ist der Boden offen.' }, arbeit: { std_jahr: 40, satz: 'Etwa vierzig Stunden im Jahr.' },
      saetze: { gut: paare.filter(p => p.wirkung === 'hilft').slice(0, 3).map(p => ({ satz: p.satz, keys: [p.a, p.b] })), fehlt: luecken.map(l => ({ satz: l.satz, keys: [], luecke: l.id })) } };
  }
  return { daten, rechne, essen, platz: () => null };
})(); 0
