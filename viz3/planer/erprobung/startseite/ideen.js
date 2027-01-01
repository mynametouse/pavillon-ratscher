// The entrance „Idee aus Pinterest, Instagram oder Foto“ on the public start page: the planner's own (src/grund/ideen/id_eingang.js), packed into start/ideen.js by setzen.py and fetched by
// start.js once the page has come to rest. From then on Ctrl + V and a picture dragged onto the page work here, too.
import { IDEINGANG } from '../../../src/grund/ideen/id_eingang.js';
export const auf = () => IDEINGANG.auf({ basis: 'planer/' });
