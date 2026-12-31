// Tramos del vídeo oficial, a velocidad real: la fuente va a 25 imágenes por segundo, igual que el montaje, así que cada fotograma suyo ocupa uno nuestro.
// Cada hueco se llena con sus tomas en orden; la última dura lo que falte hasta el plano siguiente, de modo que nunca sobra ni falta un fotograma aunque cambie la voz.
// f: primer fotograma, n: cuántos (0 = el resto; un texto = hasta que la voz lo dice), r: encuadre [centro x, centro y, ancho] en fracciones de la imagen, g: retoque [brillo, contraste, saturación, gamma]
import { P, PAUSAS, FPS } from './linea.js';
import { ARR, DES, DEB, HON, ANA, EVO, SAL, TER, FAT, TOD, AER } from './planos/p1.js'; import { PAP, POL } from './planos/p2.js'; import { OPT, RIE } from './planos/p3.js'; import { ABR, EPO, OCH, DUN, LIN, MOD, INS, DOS, MUS, AGU } from './planos/p4.js'; import { CUA, FIA, TRI, TRB, DIS, EVF, PIE, COM } from './planos/p5.js'; import { APO, DIS1, PAR, ALI, TAN, MAS, LNZ, FAD0, FAD, SUC } from './planos/p6.js'; import { HAB, SZ1, CLV, MUN, AFI, ESC, REG, CNJ, DEF, NOC, REA } from './planos/p7.js';
const TODO = [0.5, 0.5, 1], NOR = [0.0, 1.03, 0.96, 1.0], OSC = [0.012, 1.03, 0.96, 1.05], CLA = [-0.02, 1.05, 0.95, 0.96];
export const TRAMOS = {}, HUECOS = {}; const COLA = 22, JUSTA = { 2745: 16, 6998: 17, 7085: 17 }; // fotogramas de más que se guardan por si el plano siguiente entra con transición; esas tres tomas se cortan antes en el original
const hueco = (nom, t0, t1, L) => { let x = Math.round(t0 * FPS); const f1 = Math.round(t1 * FPS), ids = []; L.forEach(([f, n, r = TODO, g = NOR], i) => { const m = i === L.length - 1 ? f1 - x : typeof n === 'string' ? Math.round((P(n) - 0.08) * FPS) - x : n; if (!(m > 8)) throw new Error('hueco ' + nom + ': la toma ' + f + ' se queda en ' + m); const id = 'v' + f; if (TRAMOS[id]) throw new Error('toma repetida ' + f); TRAMOS[id] = { f, n: m, cola: JUSTA[f] ?? COLA, r, g }; ids.push(id); x += m; }); HUECOS[nom] = { t0, t1, ids }; };
const PF = PAUSAS;
// Momentos que marcan los cambios de fotografía dentro de un hueco
export const MT = { evo: PF[3].t1 - 0.12, motor: PF[6].t0 + 4.08, campo: P('el verdadero campo') - 0.10, salto: DIS - 2.36, foco: PIE - 4.44, juntos: AFI - 2.20, nasser: P('con nombres como') - 0.06, mattias: P('Mattias Ekström') - 0.22, nani: P('y Nani Roma') - 0.10 };
const TXT = [0.5, 0.43, 0.86]; // deja fuera el aviso legal que esas tomas llevan abajo
hueco('entrada', PF[0].t0, ARR, [[457, 0]]);
hueco('desafio', DES, DEB, [[2945, 70], [335, 25], [3942, 62], [2155, 0]]);
hueco('honesta', HON, ANA, [[6029, 30], [6558, 38], [8686, 60], [8581, 'kilómetros, arena y'], [3473, 'arena y fallos'], [1661, 19], [917, 28], [3169, 0]]);
hueco('evolucion', EVO, SAL, [[10033, 82], [9923, 0]]);
hueco('tercero', TER, FAT, [[5786, 52], [5839, 37], [1177, 57], [4909, 0]]);
hueco('aprendio', TOD, AER, [[6380, 58], [9315, 21], [1105, 0]]);
hueco('pausa2', PF[2].t0, PF[2].t1, [[7322, 0]]);
hueco('primeros', PF[3].t0, MT.evo, [[3535, 0]]);
hueco('arbustos', RIE, ABR, [[2049, 39], [5084, 47], [2745, 0]]);
hueco('epoca', EPO, OCH, [[1236, 28], [1265, 35], [573, 0]]);
hueco('lentas', DUN, LIN, [[626, 32], [1301, 0, TODO, OSC]]);
hueco('cresta', MOD, INS, [[2419, 45], [3765, 48], [2367, 0]]);
hueco('plena', AGU, PF[5].t0, [[4439, 0]]);
hueco('polvo', FIA, PF[6].t0, [[3497, 37], [3855, 30], [3814, 40], [2089, 0]]);
hueco('pausa6', PF[6].t0, MT.motor, [[9126, 0]]);
hueco('vuelo', MT.salto, DIS, [[1363, 0]]);
hueco('puesta', MT.foco, PIE, [[9337, 31], [9247, 29], [5657, 19], [6662, 0]]);
hueco('apoyos', COM, APO, [[7422, 26], [123, 22, TXT], [1616, 18], [5132, 34], [6998, 0]]);
hueco('geometria', DIS1, PAR, [[607, 18], [2489, 42], [1635, 0]]);
hueco('maraton', ALI, TAN, [[3623, 73], [1687, 26], [536, 0]]);
hueco('lanzada', LNZ, MAS, [[87, 35, TXT], [146, 35, TXT, OSC], [9023, 0]]);
hueco('exige', FAD0, FAD, [[3312, 27], [1579, 16], [6537, 17], [6620, 0]]);
hueco('barro', SUC, HAB, [[659, 46], [6695, 18], [6641, 20], [7774, 85], [9045, 0]]);
hueco('carlos', SZ1, CLV, [[946, 25, [0.65, 0.35, 0.70]], [977, 0]]);
hueco('mundial', MT.juntos, AFI, [[3886, 0, TODO, OSC]]);
hueco('escuadron', ESC, MT.nasser, [[6129, 55], [6003, 25], [6060, 30], [9489, 0]]);
hueco('mattias', MT.mattias, MT.nani, [[1050, 0, [0.64, 0.38, 0.72]]]); hueco('nani', MT.nani, REG, [[789, 0, [0.64, 0.36, 0.72]]]);
hueco('pausa10', PF[10].t0, CNJ, [[7886, 32], [7085, 0]]);
hueco('compleja', DEF, NOC, [[234, 0, TODO, OSC]]);
hueco('pausa11', PF[11].t0, REA, [[6714, 24], [5633, 23], [5580, 0]]);
