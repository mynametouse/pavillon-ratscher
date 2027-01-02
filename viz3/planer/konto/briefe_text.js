// What the mails to the testers say (Falko, 2.1.2027, 0:33: „Kannst du auch automatisch einldungsmails schicken?“; docs/planer/landingpage.md „Die E-Mails“). konto/dienst/briefe.js sends them
// through Brevo; from his own mail program Falko sends the same words (erprobung/anmeldungen.js).
// Text only, and the addresses without https://: Brevo puts an invisible picture into every mail with HTML in it and leads every link it finds over its own counting machine, and on the plan that
// costs nothing neither can be switched off. So there is nothing to count, and what somebody reads is where he gets to. Every mail program makes a link of www. by itself.
//   brief('eintrag', { ab })   → { betreff, text }     you are on the list          ab: when the test begins (ms), if that is still to come
//   brief('link', { von, link })   → …                 here is your link            von: where he had the address of the landing page from          link: another address than our short one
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
    }),
  kurz = weg => 'www.' + HAUS + weg;
const INHALT = {
  eintrag: ({ ab }) => [
    `${NAME}: Du stehst auf der Liste`,
    'Hallo,',
    `schön, dass du ${NAME} ausprobieren möchtest. Du stehst auf der Liste.`,
    ab
      ? `Am ${tag(ab)} geht es los. Dann kommt dein Link mit der nächsten E-Mail.`
      : 'Sobald ein Platz frei ist, kommt dein Link mit der nächsten E-Mail.',
    `Bis dahin zeigt dir ein Film in gut zwei Minuten, was dich erwartet:\n${kurz('/video')}`,
    'Du hast dich gar nicht eingetragen oder es dir anders überlegt? Antworte einfach auf diese E-Mail, dann streiche ich dich von der Liste.',
    'Herzliche Grüße\nFalko',
  ],
  link: ({ von, link }) => [
    `${NAME}: dein Link zum Testen`,
    'Hallo,',
    `dein Platz bei ${NAME} ist da. Mit diesem Link öffnest du deinen Garten:\n${link || kurz('/los' + (von ? '/' + von : ''))}`,
    'Sieben kleine Aufgaben führen dich durch den Planer. Das dauert rund 30 Minuten und geht am besten am Laptop. Ein neueres Handy reicht auch.',
    'An jeder Stelle kannst du sagen, was hakt und was dir fehlt. Genau das hilft am meisten. Klappt etwas gar nicht, antworte einfach auf diese E-Mail.',
    'Danke, dass du dabei bist, und viel Freude in deinem Garten!\nFalko',
  ],
};
export function brief(art, d = {}) {
  const [betreff, ...L] = INHALT[art](d);
  return {
    betreff,
    text:
      [
        ...L,
        `--\nDiese E-Mail kam automatisch, weil deine Adresse auf ${HAUS} zum Testen eingetragen wurde.\nImpressum: ${kurz('/impressum')}\nDatenschutz: ${kurz('/datenschutz')}`,
      ].join('\n\n') + '\n',
    persoenlich: L.join('\n\n') + '\n',
  };
}
