// The database of the accounts (docs/planer/konten.md), one for both websites, made by the service itself on the first question. It knows nothing of the answers of the product test, and
// those know nothing of it: they lie in another database (erprobung/dienst/schema.js), without a name.
// konto: who (mail: the name one logs in with; hash: of a key the browser has made out of the password, which itself never leaves the browser; test: came by the test site) · sitzung: who is
// logged in where · garten: each garden as packed text the service does not open; v counts its versions · garten_alt: how the last seven days of work on it ended · recht: who has which
// function, from whom, until when · funktion: how Falko has switched it · einmal: links that work once (another device, a new password) · einstellung · zaehler: wrong passwords of this
// quarter of an hour, new accounts of today, the next free second of the address search · buch: who has switched what
// liste: who wants to test, until the day after the test (liste.js) · RUHE: accounts nobody has used for so long are deleted (the privacy page says so)
export const RUHE = 730; // days
export const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS konto (id TEXT PRIMARY KEY, mail TEXT NOT NULL UNIQUE, salz TEXT NOT NULL, hash TEXT NOT NULL, seit INTEGER NOT NULL, zuletzt INTEGER NOT NULL, test INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS sitzung (hash TEXT PRIMARY KEY, konto TEXT NOT NULL, bis INTEGER NOT NULL, lang INTEGER NOT NULL DEFAULT 1)",
  'CREATE INDEX IF NOT EXISTS sitzung_konto ON sitzung (konto)',
  'CREATE TABLE IF NOT EXISTS garten (konto TEXT NOT NULL, id TEXT NOT NULL, v INTEGER NOT NULL, t INTEGER NOT NULL, da INTEGER NOT NULL, weg INTEGER NOT NULL DEFAULT 0, daten TEXT NOT NULL, PRIMARY KEY (konto, id))',
  'CREATE TABLE IF NOT EXISTS garten_alt (konto TEXT NOT NULL, id TEXT NOT NULL, v INTEGER NOT NULL, da INTEGER NOT NULL, daten TEXT NOT NULL, PRIMARY KEY (konto, id, v))',
  "CREATE TABLE IF NOT EXISTS recht (konto TEXT NOT NULL, funktion TEXT NOT NULL, woher TEXT NOT NULL DEFAULT 'geschenkt', seit INTEGER NOT NULL, bis INTEGER, PRIMARY KEY (konto, funktion)) WITHOUT ROWID",
  "CREATE TABLE IF NOT EXISTS funktion (id TEXT PRIMARY KEY, stand TEXT NOT NULL, probe TEXT NOT NULL DEFAULT 'alle', seit INTEGER NOT NULL)",
  'CREATE TABLE IF NOT EXISTS einmal (hash TEXT PRIMARY KEY, art TEXT NOT NULL, konto TEXT NOT NULL, bis INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS einstellung (name TEXT PRIMARY KEY, wert TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS zaehler (name TEXT PRIMARY KEY, wert INTEGER NOT NULL, bis INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS buch (t INTEGER NOT NULL, wer TEXT NOT NULL, was TEXT NOT NULL)',
  "CREATE TABLE IF NOT EXISTS liste (id TEXT PRIMARY KEY, mail TEXT NOT NULL UNIQUE, seit INTEGER NOT NULL, von TEXT NOT NULL DEFAULT '', garten TEXT NOT NULL DEFAULT '', geraet TEXT NOT NULL DEFAULT '', vor TEXT NOT NULL DEFAULT '', geladen INTEGER NOT NULL DEFAULT 0, hash TEXT NOT NULL DEFAULT '')",
];
