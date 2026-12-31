// The public site only (bauen.py): closed until Falko opens it
import { tor } from '../../konto/dienst/tor.js';
export const onRequest = tor;
