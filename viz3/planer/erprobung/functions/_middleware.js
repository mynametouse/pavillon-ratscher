// The public site only (bauen.py): closed until Falko opens it
import { tor } from '../../konto/dienst/tor.js';
export const onRequest = c => tor({ request: c.request, env: c.env, next: () => c.next(), waitUntil: p => c.waitUntil(p) });
