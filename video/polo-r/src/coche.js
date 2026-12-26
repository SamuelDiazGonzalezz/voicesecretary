// El Polo R WRC completo, montado pieza a pieza. Metros; x hacia atrás desde el eje delantero, y<0 lado izquierdo, z altura.
import { defMat, defTex, MAT, hex, mm, T, RX, RY, RZ, S, I } from './motor3.js';
for (const [n, f] of [['lizq', 'librea_izq'], ['lder', 'librea_der'], ['lsup', 'librea_sup'], ['lft', 'librea_ft'], ['matri', 'matricula'], ['michelin', 'michelin']]) defTex(n, `assets/tex/${f}.png`);
defMat('librea', { type: 6, col: '#e6e9eb', tex: ['lizq', 'lder', 'lsup', 'lft'], rough: 0.42, coat: 1, coatR: 0.028, par: [-0.95, 4.2, 1.5, 1.5, 0, 1, 0, 0] });
defMat('blancoCoche', { type: 0, col: '#e6e9eb', rough: 0.42, coat: 1, coatR: 0.03 });
defMat('negroBrillo', { type: 0, col: '#0c0d0f', rough: 0.35, coat: 1, coatR: 0.03 });
defMat('chapaPase', { type: 0, col: '#d9dbda', rough: 0.48, coat: 0.35, coatR: 0.16 }); defMat('cromo', { type: 0, col: '#d5d8da', rough: 0.06, metal: 1 });
defMat('reflector', { type: 0, col: '#c9ccd0', rough: 0.16, metal: 1 });
defMat('tulipa', { type: 8, col: [0.96, 0.97, 0.98], rough: 0.02 });
defMat('tulipaRoja', { type: 8, col: [0.78, 0.03, 0.03], rough: 0.03 });
defMat('lunaTint', { type: 8, col: [0.46, 0.50, 0.53], rough: 0.02 });
defMat('rojoLuz', { type: 0, col: '#8e0b0f', rough: 0.25, coat: 1, coatR: 0.05 });
defMat('llanta', { type: 0, col: '#2b2d31', rough: 0.36, metal: 0.55, coat: 0.55, coatR: 0.16 });
defMat('llantaPlata', { type: 0, col: '#8d9196', rough: 0.30, metal: 0.85, coat: 0.5, coatR: 0.10 });
defMat('goma2', { type: 5, col: '#191a1c', rough: 0.74, bump: 0.10, scale: 1400 });
defMat('rotGoma', { type: 15, col: '#191a1c', rough: 0.7, tex: ['michelin', -1, -1, -1], par: [1, 1, 1, 1.55, 0, 0, 0, 0] });
defMat('matri', { type: 15, col: '#f3f4f2', rough: 0.4, coat: 0.6, coatR: 0.08, tex: ['matri', -1, -1, -1], axis: [0, 0, 1], col2: [1, 0, 0], par: [0.52, 0.11, 0, 0, 0, 0, 0, 0] });
export const PANELES = ['capo', 'puertaI', 'puertaD', 'porton', 'parF', 'parT', 'casco'];
export const EJE = { del: 0, tras: 2.48, via: 0.79, R: 0.325 };
// Rueda completa. lado: -1 izquierda, 1 derecha
export function rueda(e, x, y, z, o = {}) { const { giro = 0, vira = 0, caida = 0, tierra = false, m = I, op = {} } = o; const lado = y < 0 ? 90 : -90; const M = mm(m, T(x, y, z), RZ(vira), RX(y < 0 ? caida : -caida), RX(lado), RZ(y < 0 ? giro : 180 - giro)); const k = tierra ? '15' : '18'; e.pon('r_llanta' + k, o.mat ?? 'llanta', M, op).pon('r_goma' + k, 'goma2', M, op).pon('r_tuercas', 'aceroOsc', M, op).pon('r_rotulo' + k, 'rotGoma', M, op); return M; }
// o.off(nombre) → desplazamiento [x,y,z] para el despiece; o.sin: piezas que no se pintan; o.alt: subida de la carrocería
export function carroceria(e, o = {}) {
  const off = o.off ?? (() => [0, 0, 0]), sin = new Set(o.sin ?? []), z = o.alt ?? 0, pint = o.pintura ?? 'librea'; const M0 = o.m ?? I; const pon = (g, n, mat, ex) => { if (sin.has(g) || o.sinPieza?.includes(n)) return; const d = off(g); e.pon(n, mat, mm(M0, T(d[0], d[1], d[2] + z), o.gir?.(g) ?? I), { ...(o.op ?? {}), ...(ex ?? {}) }); };
  const vd = o.vidrio ?? 'lunaTint'; for (const p of PANELES) pon(p, 'c_' + p, pint);
  pon('casco', 'c_toma', pint); pon('porton', 'c_aleta', pint); pon('porton', 'c_aleron', 'carbono'); pon('parF', 'c_labio', 'carbono'); pon('parF', 'c_bocaMarco', 'negroMate'); pon('parF', 'c_malla', 'negro'); pon('parF', 'c_parrilla', 'negroBrillo');
  pon('capo', 'c_rejCapo', 'negroMate'); pon('capo', 'c_pasadores', 'aceroPul'); pon('casco', 'c_antenas', 'negroMate'); pon('casco', 'c_pasos', 'negroMate');
  const bl = pint === 'librea' ? 'blancoCoche' : pint; pon('puertaI', 'c_tiradoresI', bl); pon('puertaD', 'c_tiradoresD', bl); pon('puertaI', 'c_espejosI', bl); pon('puertaD', 'c_espejosD', bl); pon('casco', 'c_bajos', 'negroMate'); pon('puertaI', 'c_espejoLunaI', 'cromo'); pon('puertaD', 'c_espejoLunaD', 'cromo');
  pon('casco', 'c_faroCaja', 'negroMate'); pon('casco', 'c_faroMod', 'reflector'); pon('casco', 'c_faroOptica', 'cromo'); pon('casco', 'c_faroLeds', 'emisor', { emis: o.luz ?? 3.2 }); pon('casco', 'c_faroLente', 'tulipa');
  pon('casco', 'c_pilotoCaja', 'reflector'); pon('casco', 'c_pilotoLente', 'tulipaRoja'); pon('parT', 'c_difusor', 'negroMate'); pon('parT', 'c_escape', 'titanio'); pon('parT', 'c_escapeT', 'negroMate'); pon('parT', 'c_reflect', 'rojoLuz');
  pon('lunas', 'c_lunaDel', vd); if (!sin.has('lunas')) { pon('puertaI', 'c_lunaPI', vd); pon('puertaD', 'c_lunaPD', vd); } pon('lunas', 'c_lunaCI', vd); pon('lunas', 'c_lunaCD', vd); pon('lunas', 'c_luneta', vd); pon('lunas', 'c_parasol', pint); pon('lunas', 'c_fritas', 'negroBrillo'); pon('casco', 'c_limpias', 'negroMate'); pon('casco', 'c_vierte', 'negroMate');
  const ins = (g, x, zz, inc, atras) => { if (sin.has(g)) return; const d = off(g); const m = mm(M0, T(d[0], d[1], d[2] + z), T(x, 0, zz), atras ? mm(RZ(90), RX(90 - inc)) : mm(RZ(-90), RX(90 - inc))); e.pon('insigniaBase', 'negroBrillo', m, o.op).pon('insignia', 'cromo', m, o.op); }; ins('parF', -0.782, 0.628, 24, false); ins('porton', 3.036, 0.800, 4, true);
  if (!sin.has('parT') && o.pintura !== 'piel') { const d = off('parT'); e.pon('c_matricula', 'matri', mm(M0, T(d[0], d[1], d[2] + z), T(3.102, 0, 0.420), RZ(90), RX(86)), o.op); }
}
export function coche(e, o = {}) { carroceria(e, o); if (o.ruedas !== false) for (const x of [EJE.del, EJE.tras]) for (const s of [-1, 1]) rueda(e, x, s * EJE.via, EJE.R, { giro: o.giro ?? 0, vira: x === 0 ? o.vira ?? 0 : 0, tierra: o.tierra, m: o.m, op: o.op, caida: o.caida ?? 1.5 }); if (!(o.sin ?? []).includes('interior')) e.pon('c_tina', 'negroMate', mm(o.m ?? I, T(0, 0, o.alt ?? 0)), o.op); }
