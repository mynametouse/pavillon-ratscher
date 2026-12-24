// ===================== garten-laden (V20y): what the saved plan keeps when it is read back (GBLADE, pure – imports nothing) =====================
// The plan is stored with its items and read back as items (load in gbau/gb_modus.js). An item is what it is (id, typ), where it stands
// (x, y, az) and how it is made (o): only these keys survive the reload. Everything else on the item is a trace of this visit – a flag set
// and cleared within one move, a memo for the adviser. Such a trace must not outlive the reload: the plan after a reload is compared as
// text with the plan before it (the random test, garden mode: „Plan nach Neuladen nicht identisch“), and one leftover key on one item
// makes the two differ although the plan shows exactly the same.
export const GBLADE = (() => {
  const ITEM = it => ({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, o: Object.assign({}, it.o) });
  return {
    KEYS: ['id', 'typ', 'x', 'y', 'az', 'o'],
    item: ITEM,
    items: L => L.map(ITEM),
  };
})();
