// What the mails to the testers say (Falko, 2.1.2027, 0:33: „Kannst du auch automatisch einldungsmails schicken?“; docs/planer/landingpage.md „Die E-Mails“), as text and as a simple page with
// one button. konto/dienst/briefe.js sends them through Brevo; from his own mail program Falko sends the same words (erprobung/anmeldungen.js). Nothing in them is fetched from anywhere: no picture, no typeface.
// (A first try with text alone: Brevo makes a page of it all the same, with an invisible picture in it that counts who opens it, and some mail programs make no link of a bare address. On the plan
// that costs nothing the counting cannot be switched off, only made anonymous; the privacy page says so, erprobung/bauen.py.)
//   brief('eintrag', { ab })   → { betreff, text, html }     you are on the list          ab: when the test begins (ms), if that is still to come
//   brief('link', { von, link })   → …                       here is your link            von: where he had the address of the landing page from          link: another address than our short one
//   persoenlich: the text without „this mail came by itself“, for his own mail program
import MARKE from '../erprobung/startseite/marke.json' with { type: 'json' };
export const NAME = MARKE.name,
  ADR = MARKE.adresse,
  HAUS = ADR ? new URL(ADR).host : '',
  ABSENDER = HAUS && 'hallo@' + HAUS;
const tag = t =>
  new Date(t).toLocaleDateString('de-DE', {
    timeZone: 'Europe/Berlin',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
// (a string is a paragraph; { satz, taste, weg } a paragraph with a button under it: what the button says, and where it leads on our site)
const INHALT = {
  eintrag: ({ ab }) => [
    `${NAME}: Du stehst auf der Liste`,
    'Hallo,',
    `schön, dass du ${NAME} ausprobieren möchtest. Du stehst auf der Liste.`,
    ab
      ? `Am ${tag(ab)} geht es los. Dann kommt dein Link mit der nächsten E-Mail.`
      : 'Sobald ein Platz frei ist, kommt dein Link mit der nächsten E-Mail.',
    {
      satz: 'Bis dahin zeigt dir ein Film in gut zwei Minuten, was dich erwartet:',
      taste: 'Film ansehen',
      weg: '/video',
    },
    'Du hast dich gar nicht eingetragen oder es dir anders überlegt? Antworte einfach auf diese E-Mail, dann streiche ich dich von der Liste.',
    'Herzliche Grüße\nFalko',
  ],
  link: ({ von }) => [
    `${NAME}: dein Link zum Testen`,
    'Hallo,',
    {
      satz: `dein Platz bei ${NAME} ist da. Mit diesem Link öffnest du deinen Garten:`,
      taste: 'Meinen Garten öffnen',
      weg: '/los' + (von ? '/' + von : ''),
    },
    'Sieben kleine Aufgaben führen dich durch den Planer. Das dauert rund 30 Minuten und geht am besten am Laptop. Ein neueres Handy reicht auch.',
    'An jeder Stelle kannst du sagen, was hakt und was dir fehlt. Genau das hilft am meisten. Klappt etwas gar nicht, antworte einfach auf diese E-Mail.',
    'Danke, dass du dabei bist, und viel Freude in deinem Garten!\nFalko',
  ],
};
const WARUM = `Diese E-Mail kam automatisch, weil deine Adresse auf ${HAUS} zum Testen eingetragen wurde.`,
  kurz = weg => 'www.' + HAUS + weg,
  sicher = t =>
    t.replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[z]).replace(/\n/g, '<br>');
function seite(betreff, L) {
  const p = (t, s = '') => `<p style="margin:0 0 16px;${s}">${t}</p>`,
    a = (t, weg, s) => `<a href="${ADR + weg}" style="${s}">${sicher(t)}</a>`,
    tisch = (s, t) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${s}"><tr>${t}</tr></table>`,
    grau = 'color:#5a5e55;',
    Z = L.map(z => (typeof z === 'string' ? p(sicher(z)) : p(sicher(z.satz)) + p(a(z.taste, z.weg, 'display:inline-block;padding:13px 24px;background:#ffd25e;color:#23241f;border-radius:10px;font-weight:600;text-decoration:none;'), 'margin:0 0 8px;') + p(a(kurz(z.weg), z.weg, grau + 'text-decoration:none;'), 'font-size:14px;'))); // prettier-ignore
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${sicher(betreff)}</title></head><body style="margin:0;padding:0;background:#eceee8;">${tisch('background:#eceee8;', `<td align="center" style="padding:24px 12px;">${tisch('max-width:560px;background:#ffffff;border-radius:14px;', `<td align="left" style="padding:26px 28px 12px;color:#23241f;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;">${p(sicher(NAME), 'font-size:21px;font-weight:700;')}${Z.join('')}<div style="margin-top:24px;padding-top:14px;border-top:1px solid #d9dcd2;">${p(`${sicher(WARUM)}<br>${a('Impressum', '/impressum', grau)} · ${a('Datenschutz', '/datenschutz', grau)}`, grau + 'font-size:13px;line-height:1.5;')}</div></td>`)}</td>`)}</body></html>`; // prettier-ignore
}
export function brief(art, d = {}) {
  const [betreff, ...L] = INHALT[art](d),
    T = L.map(z => (typeof z === 'string' ? z : `${z.satz}\n${d.link || kurz(z.weg)}`));
  return { betreff, text: [...T, `--\n${WARUM}\nImpressum: ${kurz('/impressum')}\nDatenschutz: ${kurz('/datenschutz')}`].join('\n\n') + '\n', html: seite(betreff, L), persoenlich: T.join('\n\n') + '\n' }; // prettier-ignore
}
