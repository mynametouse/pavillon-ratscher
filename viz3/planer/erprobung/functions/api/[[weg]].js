// Cloudflare Pages: everything below /api/ (viz3/planer/erprobung/dienst/dienst.js says what there is)
import { dienst } from '../../dienst/dienst.js';
export const onRequest = ({ request, env }) => dienst(request, env);
