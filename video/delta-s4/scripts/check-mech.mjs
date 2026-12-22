// Comprobación mecánica del modelo 3D: rotores Roots sin interferencia, compresión pistón-válvula, distribución y correa.
import { rootsShape, camLift, CAM, VX, CRANK_Y, CRANK_R, ROD_L, FIRE, PHASE, IN_MAX, EX_MAX, RATIO } from '../src/scenes.js';
const pts = rootsShape(VX.R0).getPoints().map((p) => [p.x, p.y]);
const inside = (q, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if (yi > q[1] !== yj > q[1] && q[0] < ((xj - xi) * (q[1] - yi)) / (yj - yi) + xi) c = !c; } return c; };
const place = (a, y) => pts.map(([x, z]) => [x * Math.cos(a) - z * Math.sin(a), y + x * Math.sin(a) + z * Math.cos(a)]);
let hits = 0, gapMin = 9, gapMax = 0;
for (let k = 0; k < 360; k += 5) { const a = (k * Math.PI) / 180, U = place(-a, VX.R0), D = place(a + Math.PI / 2, -VX.R0); hits += U.filter((q) => inside(q, D)).length; let g = 9; for (const p of U) for (const q of D) g = Math.min(g, Math.hypot(p[0] - q[0], p[1] - q[1])); gapMin = Math.min(gapMin, g); gapMax = Math.max(gapMax, g); }
console.log(`Rotores: ${hits} puntos en interferencia · holgura entre ${gapMin.toFixed(3)} y ${gapMax.toFixed(3)} cm`);
let clear = 9, both = 0, order = [];
for (let d = 0; d < 720; d += 1) { const th = (d * Math.PI) / 180; [0, 1, 2, 3].forEach((i) => { const a = th + PHASE[i], top = CRANK_Y + CRANK_R * Math.cos(a) + Math.sqrt(ROD_L ** 2 - (CRANK_R * Math.sin(a)) ** 2) + 1.6 + 3.1; const c = th - FIRE[i] * Math.PI; const li = camLift((c - IN_MAX) / 2), le = camLift((c - EX_MAX) / 2); clear = Math.min(clear, 9.9 - Math.max(li, le) - 0.25 - top); if (li > 0.05 && le > 0.05) both++; }); }
[0, 180, 360, 540].forEach((d) => [0, 1, 2, 3].forEach((i) => { if ((d / 180 - FIRE[i] + 4) % 4 === 0) { const a = (d * Math.PI) / 180 + PHASE[i]; order.push(`cil. ${i + 1} (${Math.cos(a) > 0.999 ? 'PMS' : '¡NO PMS!'})`); } }));
console.log(`Encendido: ${order.join(' → ')} · distancia mínima pistón-válvula ${clear.toFixed(2)} cm · cruce de válvulas ${(both / 4).toFixed(0)}° de cigüeñal`);
console.log(`Correa: el rotor gira ${RATIO.toFixed(2)} vueltas por vuelta de cigüeñal · alzado de leva ${CAM.lift} cm`);
