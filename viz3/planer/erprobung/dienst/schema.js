// The database of the product test (docs/planer/erprobung.md), made by the service itself on the first question. No names, no addresses, no IP: who takes part is a random number made in the
// browser. leute: who (von: by which invitation; n: how many entries) · post: what came from them, counted up in the browser (nr): what is sent twice is kept once · bild: pictures by
// themselves · zaehler: small counters (the next free second of the address search, wrong passwords of this hour, how much came today) · thema, thema_post: what Claude has put together from
// the messages, and what Falko says to it · einstellung: password (salted), imprint, open or closed, what may be improved without a click · marke: who is logged in to the evaluation ·
// suche: what Pixabay and Pexels answered to some words today, for whoever asks the same (bildsuche.js); not who asked
// ENDE: the last day of the answers. The pages promise it (bauen.py writes the date into them), and the service keeps the promise by itself: the first question of anybody after that day
// deletes everything (dienst.js)
export const ENDE = '2027-03-31';
export const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS leute ( id TEXT PRIMARY KEY, von TEXT NOT NULL, seit INTEGER NOT NULL, zuletzt INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0 )',
  'CREATE TABLE IF NOT EXISTS post ( id TEXT NOT NULL, nr INTEGER NOT NULL, art TEXT NOT NULL, t INTEGER NOT NULL, da INTEGER NOT NULL, daten TEXT NOT NULL, PRIMARY KEY (id, nr) )',
  'CREATE INDEX IF NOT EXISTS post_da ON post (da)',
  'CREATE TABLE IF NOT EXISTS bild (id TEXT NOT NULL, nr INTEGER NOT NULL, da INTEGER NOT NULL, daten TEXT NOT NULL, PRIMARY KEY (id, nr))',
  'CREATE TABLE IF NOT EXISTS zaehler (name TEXT PRIMARY KEY, wert INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS thema ( id INTEGER PRIMARY KEY AUTOINCREMENT, titel TEXT NOT NULL, was TEXT NOT NULL DEFAULT \'\', art TEXT NOT NULL DEFAULT \'bedienung\', schwere INTEGER NOT NULL DEFAULT 2, stand TEXT NOT NULL DEFAULT \'neu\', notiz TEXT NOT NULL DEFAULT \'\', wer TEXT NOT NULL DEFAULT \'\', seit INTEGER NOT NULL, zuletzt INTEGER NOT NULL )',
  'CREATE TABLE IF NOT EXISTS thema_post (id TEXT NOT NULL, nr INTEGER NOT NULL, thema INTEGER NOT NULL, PRIMARY KEY (id, nr))',
  'CREATE TABLE IF NOT EXISTS einstellung (name TEXT PRIMARY KEY, wert TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS marke (hash TEXT PRIMARY KEY, bis INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS suche (wort TEXT PRIMARY KEY, t INTEGER NOT NULL, daten TEXT NOT NULL)',
];
