// Motor EJ20 con su cinemática. Metros; x hacia atrás a lo largo del cigüeñal, y a la derecha del coche, z arriba; origen en el centro del cigüeñal.
// θ: grados de cigüeñal; θ = 0 es el PMS de encendido del cilindro 1. Encendido 1-3-2-4: cada pareja enfrentada (1-2 y 3-4) llega a la vez a su extremo.
import './propulsor.js'; import { defMat, mm, T, RX, RY, RZ, S, I, V, ap, entre } from './motor3.js';
defMat('fundEJ', { type: 1, col: '#c9c6bf', rough: 0.50, metal: 0.95, bump: 0.30, scale: 900 });
defMat('fundEJ2', { type: 1, col: '#bcb9b2', rough: 0.52, metal: 0.95, bump: 0.32, scale: 900 });
defMat('tapaEJ', { type: 1, col: '#74777a', rough: 0.40, metal: 0.55, bump: 0.10, scale: 700, coat: 0.35, coatR: 0.25 });
defMat('plasDist', { type: 1, col: '#17181b', rough: 0.44, bump: 0.10, scale: 1200 });
defMat('poleaBl', { type: 2, col: '#d9d8d1', rough: 0.34, metal: 0.2, axis: [1, 0, 0] });
defMat('orito', { type: 0, col: '#c79a45', rough: 0.28, metal: 1 });
defMat('bobinaNeg', { type: 1, col: '#1b1c1f', rough: 0.36, bump: 0.05, scale: 900 });
defMat('manguitoAz', { type: 0, col: '#1238a8', rough: 0.42, coat: 0.5, coatR: 0.2 });
defMat('juntaAcero', { type: 0, col: '#8d9298', rough: 0.35, metal: 1 });
defMat('aluPul', { type: 3, col: '#cfd1d2', rough: 0.20, metal: 1, bump: 0.05, axis: [0, 1, 0] });
defMat('negroCarter', { type: 1, col: '#121315', rough: 0.34, bump: 0.10, scale: 700, coat: 0.5, coatR: 0.22 }); defMat('negroBrillo2', { type: 0, col: '#0e0f11', rough: 0.25, coat: 1, coatR: 0.08 });
defMat('fundaNar', { type: 1, col: '#c2471b', rough: 0.52, bump: 0.22, scale: 420 }); defMat('cintaTer', { type: 7, col: '#8a7450', rough: 0.72, scale: 1100 }); defMat('blancoTer', { type: 1, col: '#e6e5e0', rough: 0.62, bump: 0.05, scale: 500 });
defMat('gomaNeg', { type: 0, col: '#15161a', rough: 0.62 }); defMat('hierroTurb', { type: 1, col: '#6d5f52', rough: 0.58, metal: 0.8, bump: 0.34, scale: 800 });
const D = Math.PI / 180; export const RC = 0.0375, LB = 0.1305, DK = 0.201, ZL = 0.066, YL = 0.338, IV = 20.07;
export const XQ = [-0.08475, -0.02825, 0.02825, 0.08475], LADO = [1, -1, 1, -1], ENC = [0, 360, 180, 540], BASE = [0, 180, 180, 0];
const mod = (a, n) => ((a % n) + n) % n; const dif = (a) => mod(a + 180, 360) - 180;
export const fase = (i, th) => mod(th - ENC[i], 720);
export const alza = (g) => (Math.abs(g) < 86 ? 0.00475 * (1 + Math.cos((Math.PI * g) / 86)) : 0);
export const lvA = (i, th) => alza(dif((fase(i, th) - 470) / 2)), lvE = (i, th) => alza(dif((fase(i, th) - 250) / 2));
// Distancia del bulón al eje del cigüeñal y posición de la muñequilla del cilindro i
export const cinem = (i, th) => { const a = (BASE[i] + th) * D, py = RC * Math.cos(a), pz = RC * Math.sin(a), s = LADO[i]; const y = py * s + Math.sqrt(LB * LB - pz * pz); return { py, pz, yb: y * s, ang: Math.atan2(pz, y - py * s) / D, d: y }; };
export const carrera = (i, th) => RC + LB - cinem(i, th).d; // 0 en el PMS
// Motor en la escena. o.m: matriz; o.solo / o.sin: grupos; o.off(g, i): despiece; o.corte / o.corta(g); o.mat(g, n, mat); o.op(g, n); o.cil: cilindros visibles; o.turbo: giro del turbo
export const GRUPOS = ['bloqueD', 'bloqueI', 'camisas', 'ciguenal', 'pistones', 'culataD', 'culataI', 'arbolesD', 'arbolesI', 'valvulas', 'tapaD', 'tapaI', 'bobinasD', 'bobinasI', 'dist', 'poleas', 'polea', 'alternador', 'carter', 'filtro', 'admision', 'mariposa', 'conducto', 'inyeccion', 'bujias', 'agua', 'colector', 'pantalla', 'subida', 'turbo', 'volante', 'cables'];
export function boxer(e, th, o = {}) {
  const M0 = o.m ?? I, sin = new Set(o.sin ?? []), solo = o.solo ? new Set(o.solo) : null, off = o.off ?? (() => [0, 0, 0]); const ve = (g) => (solo ? solo.has(g) : !sin.has(g));
  const pon = (g, n, mat, m = I, ex = {}, i = 0) => { if (!ve(g)) return; const d = off(g, i) ?? [0, 0, 0]; e.pon(n, o.mat?.(g, n, mat) ?? mat, mm(M0, T(d[0], d[1], d[2]), m), { ...(o.op?.(g, n) ?? {}), ...ex }); };
  const co = (g) => (o.corte && (o.corta ? o.corta(g) : true) ? { corte: o.corte } : {});
  pon('bloqueD', 'b_bloqueD', 'fundEJ', I, co('bloqueD')); pon('bloqueI', 'b_bloqueI', 'fundEJ2', I, co('bloqueI')); pon('camisas', 'b_camisas', 'acero', I, co('camisas')); if (o.juntas) pon('camisas', 'b_juntas', 'juntaAcero');
  // Cigüeñal, bielas y pistones
  pon('ciguenal', 'b_ciguenal', 'acero', RX(th)); pon('poleas', 'b_polCig', 'aceroOsc', mm(T(-0.176, 0, 0), RX(th))); if (ve('ciguenal') && o.cojinetes !== false) pon('ciguenal', 'b_cojinetes', 'aceroPul');
  if (ve('volante')) { pon('volante', 'e_volante', 'acero', mm(T(0.168, 0, 0), RX(th), RZ(90))); pon('volante', 'e_volanteTor', 'aceroOsc', mm(T(0.168, 0, 0), RX(th), RZ(-90))); }
  if (ve('pistones')) for (let i = 0; i < 4; i++) { if (o.cil && !o.cil.includes(i)) continue; const k = cinem(i, th), s = LADO[i], d = off('pistones', i) ?? [0, 0, 0], md = mm(M0, T(d[0], d[1], d[2])); const ex = { ...(o.op?.('pistones', i) ?? {}) }, cc = o.cortaPiston ? { corte: o.corte } : {}; const P = (n, mat, m, q = {}) => e.pon(n, o.mat?.('pistones', n, mat, i) ?? mat, mm(md, m), { ...ex, ...q });
    const mp = mm(T(XQ[i], k.yb, 0), RZ(s > 0 ? 0 : 180)); P('b_piston', 'aluMec', mp, cc); P('b_segmentos', 'aceroOsc', mp, cc); P('b_bulon', 'aceroPul', mp, cc);
    const mb = mm(T(XQ[i], k.py, k.pz), s > 0 ? RX(-k.ang) : mm(RZ(180), RX(-k.ang))); P('b_biela', 'acero', mb); P('b_bielaTor', 'aceroOsc', mb); P('b_casquillos', 'laton', mb); }
  for (const s of [1, -1]) { const L = s > 0 ? 'D' : 'I', xb = -0.02825 * s, mc = mm(T(xb, 0, 0), s > 0 ? I : RZ(180)); // la culata izquierda es la derecha girada media vuelta
    const mz = s > 0 ? mc : mm(T(xb, 0, 0), RZ(180)); // girar en z conserva arriba la admisión
    pon('culata' + L, 'b_culata', s > 0 ? 'fundEJ' : 'fundEJ2', mz, co('culata' + L)); pon('culata' + L, 'b_sombreretes', 'fundEJ', mz, co('culata' + L));
    pon('tapa' + L, 'b_tapa', 'tapaEJ', mz, co('tapa' + L)); pon('tapa' + L, 'b_tapaTor', 'aceroOsc', mz, co('tapa' + L)); pon('tapa' + L, 'b_tapaAran', 'negroMate', mz, co('tapa' + L));
    pon('arboles' + L, `b_leva${L}A`, 'acero', mm(T(0, YL * s, ZL), RX(th / 2))); pon('arboles' + L, `b_leva${L}E`, 'acero', mm(T(0, YL * s, -ZL), RX(th / 2)));
    for (const z of [ZL, -ZL]) pon('poleas', 'b_polLeva', 'aluCep', mm(T(-0.186, YL * s, z), RX(th / 2 + (z > 0 ? 9 : 31))));
    for (const i of s > 0 ? [0, 2] : [1, 3]) { if (o.cil && !o.cil.includes(i)) continue; pon('bobinas' + L, 'b_bobina', 'bobinaNeg', mm(T(XQ[i], 0, 0), s > 0 ? I : RZ(180)), {}, i); pon('bobinas' + L, 'b_bobinaTor', 'orito', mm(T(XQ[i], 0, 0), s > 0 ? I : RZ(180)), {}, i); pon('bobinas' + L, `b_num${i + 1}`, 'blanco', s > 0 ? mm(T(XQ[i], 0.3922, -0.0085), RZ(180), RX(90)) : mm(T(XQ[i], -0.3922, -0.0085), RX(90)), {}, i); } }
  if (ve('valvulas')) for (let i = 0; i < 4; i++) { if (o.cil && !o.cil.includes(i)) continue; const s = LADO[i]; for (const [z, k] of [[1, 'A'], [-1, 'E']]) for (const t of [-1, 1]) { const lv = k === 'A' ? lvA(i, th) : lvE(i, th), d = off('valv' + k, i) ?? [0, 0, 0]; const b = mm(M0, T(d[0], d[1], d[2]), T(XQ[i] + t * 0.019, 0.208 * s, 0.0185 * z), RX(s > 0 ? -90 + IV * z : 90 - IV * z)); const P = (n, mat, dz, sz = 1) => e.pon(n, o.mat?.('valvulas', n, mat, i) ?? mat, mm(b, T(0, 0, dz), sz === 1 ? I : S(1, 1, sz)), o.op?.('valvulas', n) ?? {});
    P(k === 'A' ? 'b_valvA' : 'b_valvE', k === 'A' ? 'aceroPul' : 'aceroOsc', -lv); P('b_guia', 'laton', 0); const Lm = 0.0424; P('b_muelleV', 'aceroOsc', 0.0622, (Lm - lv) / 0.042); P('b_platillo', 'aceroPul', 0.0622 + Lm - lv); if (o.taques !== false) P('b_taque', 'aceroPul', -lv); } }
  pon('dist', 'b_distD', 'plasDist'); pon('dist', 'b_distI', 'plasDist'); pon('dist', 'b_distC', 'plasDist'); pon('dist', 'b_distTor', 'orito');
  pon('polea', 'b_polea', 'poleaBl', RX(th)); pon('polea', 'b_poleaTor', 'orito', RX(th));
  pon('alternador', 'b_alternador', 'aluFund'); pon('alternador', 'b_polAlt', 'aceroOsc', mm(T(0, -0.178, 0.178), RX(th * 2.2), T(0, 0.178, -0.178))); pon('alternador', 'b_correa', 'gomaNeg');
  pon('carter', 'b_carter', 'negroCarter', I, co('carter')); pon('carter', 'b_carterTor', 'aceroOsc'); pon('filtro', 'b_filtro', 'negroBrillo2'); pon('filtro', 'b_filtroBase', 'fundEJ2');
  // Admisión
  pon('admision', 'b_ramalesA', 'aluPul', I, co('admision')); pon('admision', 'b_ramalesS', 'aluCep'); pon('admision', 'b_plenum', 'aluPul', I, co('admision')); pon('admision', 'b_bridaA', 'aluMec', I, co('admision'));
  { const mk = o.mMar ?? I; pon('mariposa', 'b_mariposa', 'aluMec', mk); pon('mariposa', 'b_mariposaPol', 'aceroPul', mk); pon('mariposa', 'b_clapeta', 'laton', mm(mk, T(-0.170, 0, 0.224), RY((o.gas ?? 8) * 0.9))); }
  pon('conducto', 'b_tuboP', 'aluPul'); pon('conducto', 'b_mangP', 'manguitoAz'); pon('conducto', 'b_abraP', 'aceroPul');
  if (ve('inyeccion')) { pon('inyeccion', 'b_rail', 'anodAzul'); for (let i = 0; i < 4; i++) { const s = LADO[i]; if (o.cil && !o.cil.includes(i)) continue; pon('inyeccion', 'e_inyector', 'acero', mm(T(XQ[i], 0.2587 * s, 0.1162), RX(-s * 38.3), S(1, 1, 0.92))); } }
  if (o.bujias !== false && ve('bujias')) for (let i = 0; i < 4; i++) { if (o.cil && !o.cil.includes(i)) continue; const s = LADO[i], m = mm(T(XQ[i], 0.2165 * s, 0), RX(-s * 90)); pon('bujias', 'e_bujia', 'aceroPul', m); pon('bujias', 'e_bujiaCer', 'blanco', m); }
  // Agua, combustible, cables
  pon('agua', 'b_agua', 'aluFund'); pon('agua', 'b_mangAzul', 'manguitoAz'); pon('cables', 'b_mangNar', 'fundaNar'); pon('cables', 'b_racRojo', 'anodRojo'); pon('cables', 'b_racAzul', 'anodAzul'); pon('cables', 'b_cablesM', 'negroMate'); pon('cables', 'b_soportes', 'negroMate');
  // Escape: cada ramal lleva su propio calor (0-1)
  const ca = (i) => ({ par: [typeof o.calor === 'function' ? o.calor(i) : o.calor ?? 0, 0, 0, 0] });
  for (let i = 0; i < 4; i++) pon('colector', `b_esc${i + 1}`, 'escape', I, { ...ca(i), ...co('colector') }); pon('colector', 'b_cruce', 'escape', I, { ...ca(4), ...co('colector') }); pon('colector', 'b_colD', 'escape', I, { ...ca(5), ...co('colector') }); pon('colector', 'b_colI', 'escape', I, { ...ca(4), ...co('colector') }); pon('colector', 'b_escS', 'aceroOsc'); pon('colector', 'b_bridaE', 'acero');
  pon('subida', 'b_subida', 'escape', I, ca(6)); pon('subida', 'b_subidaBrida', 'acero'); if (o.cinta !== false) pon('subida', 'b_subidaCinta', 'cintaTer');
  pon('pantalla', 'b_pantallaS', 'blancoTer'); pon('pantalla', 'b_pantallaI', 'blancoTer'); pon('pantalla', 'b_pantallaTor', 'aceroPul');
  if (ve('turbo')) { const d = off('turbo') ?? [0, 0, 0]; turboIHI(e, o.turbo ?? 0, { m: mm(M0, T(d[0], d[1], d[2]), TURBO), ve: o.veT, off: o.offT, corte: o.corteT, op: o.opT, brida: o.brida, tubo: o.tubo }); }
}
// Turbo IHI. Ejes propios: Z, eje de giro con el compresor hacia +Z. En el motor: el compresor mira a la derecha del coche, la salida va hacia delante y los gases entran por abajo.
export const TURBO = [0, 1, 0, 0.2052, 0, 0, 1, 0.255, 1, 0, 0, 0.150];
export function turboIHI(e, w, o = {}) { const M0 = o.m ?? I, ve = o.ve ?? (() => true), off = o.off ?? (() => 0); const pon = (g, n, mat, m = I, ex = {}) => { if (ve(g)) e.pon(n, o.mat?.(g, n, mat) ?? mat, mm(M0, T(0, 0, off(g) ?? 0), m), { ...(o.op?.(g, n) ?? {}), ...ex }); }; const c = o.corte ? { corte: o.corte } : {};
  pon('compresor', 'y_compresor', 'fundEJ', I, c); pon('compresor', 't_tor', 'aceroOsc', I, c); pon('compresor', 'b_ihi', 'fundEJ', I, c); pon('centro', 'y_centro', 'hierro', I, c); pon('turbina', 'y_turbina', 'hierroTurb', I, c); pon('turbina', 't_abrazadera', 'acero');
  pon('ruedaC', 'y_ruedaC', 'aluMec', RZ(w)); pon('ruedaT', 'y_ruedaT', 'aceroTem', RZ(w)); pon('eje', 't_eje', 'aceroPul', RZ(w)); if (o.brida !== false) pon('brida', 'b_brida', 'anodRojo', I, c); if (o.tubo) pon('tubo', 'b_tomaT', 'carbono'); }
