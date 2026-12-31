// Cloudflare Pages: everything below /api/ (viz3/planer/konto/dienst/weiche.js says who answers)
import { weiche } from '../../../konto/dienst/weiche.js';
export const onRequest = ({ request, env }) => weiche(request, env);
