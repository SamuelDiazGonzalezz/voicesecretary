// El Volkswagen Polo R WRC del documental anterior, para compararlo: usa sus propios módulos y mallas (../polo-r) dentro de las escenas del Impreza.
import { MAT, defMat } from './motor3.js'; import { MAT as MP } from '../../polo-r/src/motor3.js'; import { todo as todoP, transmision as transP } from '../../polo-r/src/conjunto.js'; import { estado as estadoP } from '../../polo-r/src/transmision.js';
const mat = (m) => { if (MAT[m]) return m; const n = 'pl_' + m; if (!MAT[n]) defMat(n, MP[m]); return n; }; for (const m of Object.keys(MP)) if (!MP[m].tex && !MP[m].tb) mat(m);
const envuelve = (e) => { const w = { pon: (n, m, M, x) => (e.pon('polo/' + n, mat(m), M, x), w), tubo: (p, r, m, M, x) => (e.tubo(p, r, mat(m), M, x), w), luz: [] }; return w; };
export const poloTodo = (e, o) => todoP(envuelve(e), o), poloTrans = (e, o) => transP(envuelve(e), o); export { estadoP };
