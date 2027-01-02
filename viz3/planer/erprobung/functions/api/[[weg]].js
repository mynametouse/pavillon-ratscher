// Cloudflare Pages: everything below /api/ (viz3/planer/konto/dienst/weiche.js says who answers)
import { weiche } from '../../../konto/dienst/weiche.js';
// (spaeter: what may go on after the answer has gone out)
export const onRequest = c => weiche(c.request, { ...c.env, spaeter: p => c.waitUntil(p) });
