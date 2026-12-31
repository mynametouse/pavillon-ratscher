// the garden year as a calendar file (src/gplan/gp_kalender_datei.js): what every calendar program asks of one, and that it says what „Arbeiten“ says
//   node --test viz3/test/unit/gp_kalender_datei.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { GPKALDATEI as D } from '../../src/gplan/gp_kalender_datei.js';
const leer = { garten: [], pflanzen: [], pflegen: [], ernten: [], schuetzen: [] },
  heute = new Date(2027, 0, 9, 12), // a Saturday, but the second one of January
  mach = (was, mehr) => D.ics({ monat: m => ({ ...leer, ...was[m] }), heute, id: 'g-1', name: 'Garten, am Bach', ...mehr }),
  glatt = t => t.replace(/\r\n /g, ''),
  teile = t => glatt(t).split('BEGIN:VEVENT').slice(1);

test('the first Saturday of a month', () => {
  assert.deepEqual([[2027, 1], [2027, 5], [2027, 8], [2028, 2], [2026, 8]].map(q => D.samstag(...q)), [2, 1, 7, 5, 1]); // prettier-ignore
  for (let i = 0; i < 60; i++) assert.equal(new Date(2027, i, D.samstag(2027 + Math.floor(i / 12), (i % 12) + 1)).getDay(), 6);
});
test('one entry for each month with something to do, every year, from the next one on', () => {
  const t = mach({ 1: { garten: [['Nistkästen säubern', 60]] }, 3: { garten: [['Stauden schneiden', 90]], pflegen: [{ name: 'Rose', n: 3, text: 'Im März zurückschneiden.' }] } }), // prettier-ignore
    E = teile(t);
  assert.equal(E.length, 2);
  // (January's first Saturday is over: it begins next year)
  assert.match(E[0], /DTSTART;VALUE=DATE:20280101\r\nDTEND;VALUE=DATE:20280102\r\nRRULE:FREQ=YEARLY;BYMONTH=1;BYDAY=1SA/);
  assert.match(E[1], /DTSTART;VALUE=DATE:20270306/);
  assert.match(E[1], /SUMMARY:Garten im März\r\n/);
  assert.match(E[1], /DESCRIPTION:Rund um den Garten\\n– Stauden schneiden \(90 Min\.\)\\n\\nPflegen\\n– Rose ×3: Im März zurückschneiden\.\r\n/);
  assert.match(E[1], /BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:PT9H/);
});
test('what is planted is planted once', () => {
  const E = teile(mach({ 10: { pflanzen: [{ name: 'Apfel ‚Topaz‘', n: 2, text: 'Pflanzzeit Oktober bis März' }] } }));
  assert.equal(E.length, 1);
  assert.match(E[0], /SUMMARY:Pflanzzeit im Oktober/);
  assert.doesNotMatch(E[0], /RRULE/);
});
test('the file is one that programs take: line ends, lines of at most 75 bytes, signs that mean something written so that they do not', () => {
  const lang = 'Fällt der Schnitt aus, wächst sie über den Weg; ' + 'ü'.repeat(120) + ' – nur schwach schneiden, sonst blüht sie erst im übernächsten Jahr.',
    t = mach({ 6: { pflegen: [{ name: 'Hecke', n: 1, text: lang }] } });
  assert.ok(t.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n') && t.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n/.test(t));
  for (const z of t.split('\r\n')) assert.ok(new TextEncoder().encode(z).length <= 75, z);
  assert.ok(glatt(t).includes('X-WR-CALNAME:Garten\\, am Bach'));
  assert.ok(glatt(t).includes('aus\\, wächst sie über den Weg\\; ' + 'ü'.repeat(120)));
  assert.equal((t.match(/BEGIN:/g) || []).length, (t.match(/END:/g) || []).length);
});
test('the same garden gives the same entries again (a calendar replaces them), nothing to do gives no file', () => {
  const uid = t => [...glatt(t).matchAll(/UID:(\S+)/g)].map(m => m[1]),
    was = { 4: { garten: [['Beet jäten', 45]] } };
  assert.deepEqual(uid(mach(was)), uid(mach(was, { heute: new Date(2028, 5, 1) })));
  assert.equal(mach({}), '');
});
test('in the language of the page', () => {
  const t = glatt(mach({ 3: { garten: [['Beet jäten', 45]] } }, { sage: s => ({ 'Garten im': 'Garden in', März: 'March', 'Beet jäten': 'Weed the bed', 'Rund um den Garten': 'Around the garden' })[s] || s })); // prettier-ignore
  assert.match(t, /SUMMARY:Garden in March/);
  assert.match(t, /Around the garden\\n– Weed the bed/);
});
