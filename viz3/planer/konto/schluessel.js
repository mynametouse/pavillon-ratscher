// The key to an account (docs/planer/konten.md): the browser makes it out of address and password, slowly (600 000 rounds: who has stolen the database has to go through them for every single
// guess), and only the key travels. The password itself never leaves the device. Used by the pages (konto.js), by the service (the same idea of an address) and by the tests.
export const RUNDEN = 600000;
const bytes = s => new TextEncoder().encode(s);
// an address as it is kept: '' when it is none
export const adresse = m => {
  const a = String(m || '').normalize('NFC').trim().toLowerCase(); // prettier-ignore
  return /^[^\s@"<>]{1,64}@[^\s@"<>]+\.[^\s@"<>.]{2,}$/.test(a) && a.length <= 120 ? a : '';
};
export async function schluessel(mail, wort, runden = RUNDEN) {
  const k = await crypto.subtle.importKey('raw', bytes(String(wort).normalize('NFKC').trim()), 'PBKDF2', false, ['deriveBits']),
    b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes('gartenplaner-konto-1 ' + adresse(mail)), iterations: runden }, k, 256);
  return [...new Uint8Array(b)].map(z => z.toString(16).padStart(2, '0')).join('');
}
// what is wrong with a new password: a sentence, '' when it will do. Long beats strange: no rules about signs and numbers
const OFT = /^(passwor[td]\d*|kennwort\d*|(\d)\2+|(0?1?2?3?4?5?6?7?8?9?0?)|1234567\d*|0?987654321|qwert[zy].*|asdf.*|(hallo|garten|schatz|sommer|winter|berlin|internet|geheim)\d{0,4}!?)$/i;
export function zuEinfach(wort, mail) {
  const w = String(wort).trim(),
    vorn = adresse(mail).split('@')[0];
  if (w.length < 8) return 'Das Passwort braucht mindestens 8 Zeichen.';
  if (w.length > 200) return 'Das Passwort ist zu lang.';
  if (OFT.test(w) || (vorn.length > 3 && w.toLowerCase().includes(vorn))) return 'Dieses Passwort errät man leicht. Nimm lieber drei Wörter hintereinander.';
  return '';
}
