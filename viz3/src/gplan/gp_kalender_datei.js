// ===================== the garden year as a file for one's own calendar (GPKALDATEI, pure) =====================
// „Gartenjahr: Arbeiten“ knows what there is to do in which month, but nobody opens a planner in March to ask. As a calendar file (.ics, RFC 5545) it reminds by itself: on the first
// Saturday of every month in which something is to do an entry for the whole day, with a reminder at nine, every year again. What is planted once has its own entry, once.
//   GPKALDATEI.ics({ monat(m) → { garten: [[what, minutes] …], pflanzen, pflegen, ernten, schuetzen } as GPKALENDER.monat gives them, dauer(min) → '1½ Std.', name: the garden's,
//                    id: something that stays the same for this garden, heute: Date, sage(text) → the same in the language of the page })  → the file as text
//   GPKALDATEI.samstag(year, month) → day of the first Saturday
import { GPMODEL as M } from './gplan_model.js';
export const GPKALDATEI = (() => {
  const zwei = n => String(n).padStart(2, '0'),
    samstag = (j, m) => 1 + ((6 - new Date(Date.UTC(j, m - 1, 1)).getUTCDay() + 7) % 7);
  const schutz = t =>
    String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  // no line longer than 75 bytes; a long one goes on in the next, which begins with a space
  function falte(z) {
    const E = new TextEncoder();
    let aus = '',
      n = 0;
    for (const c of z) {
      const b = E.encode(c).length;
      if (n + b > 74) ((aus += '\r\n '), (n = 1));
      aus += c;
      n += b;
    }
    return aus;
  }
  // the next first Saturday of a month, today counts
  function naechster(m, heute) {
    const j = heute.getFullYear(),
      tag = q => [q, m, samstag(q, m)],
      spaet = ([a, b, c]) => a * 1e4 + b * 100 + c >= j * 1e4 + (heute.getMonth() + 1) * 100 + heute.getDate();
    return spaet(tag(j)) ? tag(j) : tag(j + 1);
  }
  const datum = ([j, m, t], mehr = 0) => {
    const d = new Date(Date.UTC(j, m - 1, t + mehr));
    return `${d.getUTCFullYear()}${zwei(d.getUTCMonth() + 1)}${zwei(d.getUTCDate())}`;
  };
  function ics({
    monat,
    dauer = min => `${min} Min.`,
    name = 'Mein Garten',
    id = 'garten',
    heute = new Date(),
    sage = t => t,
  }) {
    const jetzt = heute.toISOString().replace(/[-:]|\.\d+/g, ''),
      Z = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gartenplaner//Gartenjahr//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${schutz(name)}`]; // prettier-ignore
    const zeile = q => `${q.name}${q.n > 1 ? ' ×' + q.n : ''}${q.text ? ': ' + sage(q.text) : ''}`,
      block = (titel, L) => (L.length ? [sage(titel), ...L.map(t => '– ' + t), ''] : []);
    function eintrag(uid, tag, titel, text, jedes) {
      Z.push(
        'BEGIN:VEVENT',
        `UID:${uid}@gartenplaner`,
        `DTSTAMP:${jetzt}`,
        `DTSTART;VALUE=DATE:${datum(tag)}`,
        `DTEND;VALUE=DATE:${datum(tag, 1)}`
      );
      if (jedes) Z.push(`RRULE:FREQ=YEARLY;BYMONTH=${tag[1]};BYDAY=1SA`);
      Z.push(`SUMMARY:${schutz(titel)}`, `DESCRIPTION:${schutz(text.join('\n').trim())}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT9H', `DESCRIPTION:${schutz(titel)}`, 'END:VALARM', 'END:VEVENT'); // prettier-ignore
    }
    let n = 0;
    for (let m = 1; m <= 12; m++) {
      const q = monat(m),
        tag = naechster(m, heute),
        wann = sage(M.monthName(m)),
        text = [
          ...block(
            'Rund um den Garten',
            q.garten.map(([was, min]) => `${sage(was)} (${dauer(min)})`)
          ),
          ...block('Pflegen', q.pflegen.map(zeile)),
          ...block('Ernten', q.ernten.map(zeile)),
          ...block('Vor Frost schützen', q.schuetzen.map(zeile)),
        ];
      if (text.length) (n++, eintrag(`${id}-${m}`, tag, `${sage('Garten im')} ${wann}`, text, true));
      if (q.pflanzen.length) (n++, eintrag(`${id}-pflanzzeit-${m}`, tag, `${sage('Pflanzzeit im')} ${wann}`, q.pflanzen.map(zeile), false)); // prettier-ignore
    }
    Z.push('END:VCALENDAR');
    return n ? Z.map(falte).join('\r\n') + '\r\n' : '';
  }
  return { ics, samstag };
})();
