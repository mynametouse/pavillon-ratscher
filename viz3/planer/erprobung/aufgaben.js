// What testers are asked (docs/planer/erprobung.md): the page and the evaluation read the same list. Changing a sentence is fine at any time, changing an id is not: answers hang on it.
export const AUFGABEN = [
  {
    id: 'garten',
    kurz: 'Garten finden',
    titel: 'Finde deinen Garten',
    text: 'Such deine Adresse, prüf die Grenze und öffne den Garten in 3D.',
    // (what he said he has, GAERTEN below)
    je: {
      schreber: 'Such deine Gartenanlage mit Namen und Ort, tipp deinen Garten an und öffne ihn in 3D.',
      hof: 'Such deine Adresse. Ist nur ein Teil davon deiner, zeichne ihn mit „Selbst zeichnen“ nach. Öffne ihn dann in 3D.',
      keiner: 'Nimm den Garten von Freunden oder eins der Beispiele weiter unten und öffne ihn in 3D.',
    },
  },
  {
    id: 'stimmt',
    kurz: 'Stimmt er?',
    titel: 'Schau, ob er stimmt',
    text: 'Steht alles da, wo es hingehört: Haus, Bäume, Hecken, Wege? Dreh und zoom ein bisschen.',
    frage: 'Wie gut erkennst du ihn wieder?',
    skala: ['gar nicht', 'sofort'],
    freitext: 'Was fehlt oder steht falsch?',
  },
  {
    id: 'vorlage',
    kurz: 'Fertiger Garten',
    titel: 'Nimm einen fertigen Garten',
    text: 'In der Bibliothek liegen unter „Gärten“ Vorschläge für dein Grundstück. Setz einen ein, der dir gefällt.',
  },
  {
    id: 'aendern',
    kurz: 'Umbauen',
    titel: 'Mach ihn zu deinem',
    text: 'Stell etwas dazu, das dir fehlt. Verschieb etwas. Und wirf etwas hinaus.',
  },
  {
    id: 'gehen',
    kurz: 'Hindurchgehen',
    titel: 'Geh hindurch',
    text: '„Zu Fuß“ bringt dich in den Garten. Schau ihn dir auch am Abend an.',
  },
  {
    id: 'mitnehmen',
    kurz: 'Mitnehmen',
    titel: 'Nimm ihn mit',
    text: 'Druck den Plan oder schick deinen Garten jemandem als Link.',
  },
  // funktion: the switch this task tries out (src/grund/funktionen.js); only who has it is asked, and the administration shows beside the switch how it went. A task for something that
  // comes later gets neu: '<day>', too: who has long finished the test is asked for this one only.
  // (Falko, 31.12.2026: whoever has taken the trouble keeps his garden. Nobody has to: „Ohne Konto weiter“ is an answer, not a failure)
  {
    id: 'konto',
    funktion: 'konto',
    kurz: 'Behalten',
    titel: 'Behalte ihn',
    text: 'Mit einem Konto bleibt der Garten deiner, auch nach dem Test. Du öffnest ihn auf jedem Gerät und planst weiter.',
    taste: 'Konto anlegen',
    lieber: 'Ohne Konto weiter',
  },
];
// what comes next for somebody who has answered A: { <id>: how }, and the last questions at the time `ende` → a task | null
export const naechste = (L, { A = {}, ende } = {}) => L.find(a => !A[a.id] && (!ende || !!a.neu)) || null;
// after a task: how easy was it (the „Single Ease Question“, seven steps; what others get on average: 5.5)
export const LEICHT = { frage: 'Wie leicht war das?', skala: ['sehr schwer', 'sehr leicht'], freitext: 'Was hat gehakt? (muss nicht sein)' };
// at the end. kann + leicht are the two questions of the UMUX-Lite: together 0 … 100, comparable with other programs (average about 68)
export const SCHLUSS = [
  { id: 'kann', art: 'skala', frage: 'Der Planer kann, was ich für meinen Garten brauche.', skala: ['stimmt gar nicht', 'stimmt genau'] },
  { id: 'leicht', art: 'skala', frage: 'Der Planer ist leicht zu bedienen.', skala: ['stimmt gar nicht', 'stimmt genau'] },
  {
    id: 'wirklich',
    art: 'wahl',
    frage: 'Würdest du damit wirklich deinen Garten planen?',
    wahl: [['ja', 'Ja'], ['eher', 'Eher ja'], ['kaum', 'Eher nein'], ['nein', 'Nein']],
  },
  { id: 'gut', art: 'text', frage: 'Was hat dir am besten gefallen?' },
  { id: 'schlecht', art: 'text', frage: 'Was hat dich am meisten gestört?' },
  { id: 'fehlt', art: 'text', frage: 'Was fehlt dir?' },
  {
    id: 'wert',
    art: 'wahl',
    frage: 'Was wäre dir so ein Planer wert, einmal bezahlt?',
    wahl: [['0', 'Nichts'], ['10', 'Bis 10 €'], ['30', 'Bis 30 €'], ['60', 'Bis 60 €'], ['mehr', 'Mehr'], ['weiss', 'Weiß nicht']],
  },
  // (Falko, 2.1.2027, 1:37: a platform for gardeners and planners who can be asked to build it – this is the number it stands on, docs/planer/plattform.md)
  {
    id: 'bauen',
    art: 'wahl',
    frage: 'Wer soll deinen Garten anlegen?',
    wahl: [['ich', 'Ich selbst'], ['betrieb', 'Ein Betrieb'], ['beides', 'Beides'], ['weiss', 'Weiß ich noch nicht']],
  },
  { id: 'mail', art: 'mail', frage: 'Darf ich nachfragen? Dann schreib hier deine E-Mail hin.', dazu: 'Muss nicht sein. Sie steht dann neben deinen Antworten und wird mit ihnen gelöscht.' },
];
export const GAERTEN = [['haus', 'Garten am Haus'], ['schreber', 'Schrebergarten'], ['hof', 'Hof oder Terrasse'], ['keiner', 'Ich habe keinen']];
export const MELDUNG = [['klemmt', 'Etwas klemmt'], ['idee', 'Idee'], ['lob', 'Gefällt mir']];
export const EINLADUNGEN = { probelauf: 'Probelauf', freunde: 'Freunde und Familie', verein: 'Kleingärtner und Vereine', offen: 'Offener Link' };
