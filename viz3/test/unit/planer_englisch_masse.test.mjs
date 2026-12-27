// measures and money by the country of the plot (src/grund/sprache/masse.js): the finished English text is converted on its way to the screen
import test from 'node:test';
import assert from 'node:assert/strict';
import { MASSE } from '../../src/grund/sprache/masse.js';

const us = MASSE.baue('US'),
  gleich = (um, paare) => paare.forEach(([von, soll]) => assert.equal(um(von), soll));

test('where metres and euros are right nothing is converted', () => {
  assert.deepEqual(['DE', 'AT', 'IE', undefined].map(MASSE.baue), [null, null, null, null]);
});
test('lengths: feet and inches, whole feet from five metres on, inches below one metre', () => {
  gleich(us, [
    ['3.0 × 2.4 m, wall height 2.05 m', '9′10″ × 7′10″, wall height 6′9″'],
    ['4.5 to 10.9 m apart, 25 m long', '15 to 36 ft apart, 82 ft long'],
    ['0.50 m deep, 0.9 m wide', '20 in deep, 35 in wide'],
    ['60 × 173 cm, 7 cm, 27 mm', '24 × 68 in, 2.8 in, 1.1 in'],
    ['4 × post 7/7, 2.40 m (9.6 m in all)', '4 × post 7/7, 7′10″ (31 ft in all)'],
    ['at x -6.0 / y -8.0 m', 'at x -20 / y -26 ft'],
    ['from 2029, 3 m high; 1.2 km away', 'from 2029, 9′10″ high; 0.7 miles away'],
    ['at least 3 metres, 30 centimetres', 'at least 9.8 feet, 12 inches'],
    ['(cross-section in cm, length in m)', '(cross-section in cm, length in feet)'],
  ]);
});
test('areas, volumes, weights, warmth', () => {
  gleich(us, [
    ['7.2 m² · inside 6.3 m² · 20 m³', '78 sq ft · inside 68 sq ft · 26 cu yd'],
    ['about 102 m² of shade, 5000 m², 1 ha', 'about 1,100 sq ft of shade, 1.24 acres, 2.47 acres'],
    ['300 l, 7,500 litres, 20 l/min', '79 gal, 1,980 gallons, 5.3 gal/min'],
    ['9 kg of hazelnuts, 250 g, 2 t', '20 lb of hazelnuts, 8.8 oz, 2.2 tons'],
    ['-5 °C at night, 3 °C warmer', '23 °F at night, 5.4 °F warmer'],
    ['snow 0.85 kN/m², wind 25 m/s, 90 km/h', 'snow 18 lb/sq ft, wind 56 mph, 56 mph'],
  ]);
});
test('several numbers with one unit are all converted, or the sentence would be wrong', () => {
  gleich(us, [
    ['80 by 50 centimetres', '31 by 20 inches'],
    ['posts of 1.2, 1.8 and 2.4 m', 'posts of 3′11″, 5′11″ and 7′10″'],
    ['in 2027, 2028 and 2029', 'in 2027, 2028 and 2029'],
    ['between 30 and 50 cm', 'between 12 and 20 in'],
  ]);
});
test('a measure in front of a word has no plural, small amounts have small units', () => {
  gleich(us, [
    ['with 4 millimetre gaps', 'with 0.16 inch gaps'],
    ['1 metre apart', '3.3 feet apart'],
    ['0.5 l linseed oil, 2 l of water', '17 fl oz linseed oil, 2.1 qt of water'],
    ['0.25 litres, 3 litres', '8.5 fluid ounces, 3.2 quarts'],
  ]);
});
test('money: as many digits as before, two at least', () => {
  gleich(us, [
    ['€3,420 bought, €1,980 with your own timber', '$3,660 bought, $2,120 with your own timber'],
    ['about €80, €5, €0.35/kWh, €10–20', 'about $86, $5, $0.37/kWh, $11–21'],
    ['€1/m² · €10/m · €12 per m²', '$0.10/sq ft · $3.30/ft · $1.20 per sq ft'],
  ]);
  gleich(MASSE.baue('GB'), [['€3,420 · 2.4 m · €1/m²', '£2,860 · 2.4 m · £1/m²']]);
  assert.match(
    us('Prices roughly as of 2026.'),
    /^Prices roughly as of 2026\. Converted from euros: €1 = \$1\.07 \(ECB, 18 Dec 2026\)$/
  );
});
test('what is no measure stays', () => {
  for (const s of ['rootstock M 25', 'A 2 / M 25', '5 plants, 3 kinds', '18 Dec 2026', '7 m-shaped', 'Section 6(5) ThürBO', '30 min', '12 V, 40 kWh', '55%']) assert.equal(us(s), s); // prettier-ignore
});
