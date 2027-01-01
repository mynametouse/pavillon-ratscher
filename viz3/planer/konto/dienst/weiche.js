// Which of the two services a question below /api/ is for: the accounts (konten.js, on both websites) or the product test (erprobung/dienst/dienst.js, on the test site only).
// What stands around them: env.KONTEN the database of the accounts · env.DB that of the test · env.DINGE the library of rebuilt things · env.SEITE 'test' | 'offen' · env.FASSUNG which version this is
import { FUNKTIONEN } from '../../../src/grund/funktionen.js';
import { darf, dienst } from '../../erprobung/dienst/dienst.js';
import { bildholer } from '../../erprobung/dienst/bildholer.js';
import { bildsuche } from '../../erprobung/dienst/bildsuche.js';
import { dinge } from '../../erprobung/dienst/dinge.js';
import { nachbau } from '../../erprobung/dienst/nachbau.js';
import { konten, merkeImpressum } from './konten.js';
import { dabei } from './liste.js';
import { antwort, nein } from './kleines.js';
export async function weiche(req, env, jetzt = Date.now()) {
  const weg = new URL(req.url).pathname,
    test = env.SEITE !== 'offen' && !!env.DB;
  // (/api/ich: who somebody is, here; with DELETE it is a tester who wants his answers gone)
  if (/^\/api\/(ich|konto|garten|verwaltung|platz)(\/|$)/.test(weg) && !(weg === '/api/ich' && req.method === 'DELETE')) {
    if (env.KONTEN) return konten(req, env, jetzt, test ? darf : null);
    // (no accounts here yet: everything else goes on as it did)
    if (weg === '/api/ich') return antwort({ seite: 'test', an: FUNKTIONEN.an({ seite: 'test' }).filter(f => f !== 'konto'), konto: null });
    if (weg !== '/api/platz') return nein(404, 'Das gibt es hier nicht.');
  }
  // (who wants to test puts himself on a list: docs/planer/landingpage.md)
  if (env.KONTEN && /^\/api\/dabei(\/|$)/.test(weg)) return dabei(req, env, jetzt);
  if (!test) return nein(404, 'Das gibt es hier nicht.');
  // (things out of pictures, built after Claude's plan: its answer is a stream and a picture comes in, so it goes its own way)
  if (weg === '/api/nachbau') return nachbau(req, env, jetzt);
  // (… and a picture of another website goes out. /api/bild is another thing: what a tester sent along with his answers)
  if (weg === '/api/holebild') return bildholer(req, env, jetzt);
  // (… and words go to Pixabay and Pexels, whose keys no page knows)
  if (weg === '/api/bildsuche') return bildsuche(req, env, jetzt);
  // (… and the things that were built, in a library for everybody)
  if (weg === '/api/ding' || weg === '/api/dinge') return dinge(req, env, jetzt);
  // the imprint is one for both sites: Falko writes it into the evaluation of the test, the public one shows the same
  const r = await dienst(req.clone(), env, jetzt);
  if (env.KONTEN && r.ok && /^\/api\/(auswertung|einstellung)$/.test(weg) && (req.headers.get('authorization') || '').startsWith('Bearer '))
    try {
      const w = await env.DB.prepare("SELECT wert FROM einstellung WHERE name = 'impressum'").first();
      if (w) await merkeImpressum(env, w.wert);
    } catch (e) {
      // (next time)
    }
  return r;
}
