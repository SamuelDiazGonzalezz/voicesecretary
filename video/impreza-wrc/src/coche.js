// El Subaru Impreza WRC 2000 completo, montado pieza a pieza. Metros; x hacia atrás desde el eje delantero, y<0 lado izquierdo, z altura.
import { defMat, defTex, MAT, hex, mm, T, RX, RY, RZ, S, I } from './motor3.js';
for (const [n, f] of [['lizq', 'librea_izq'], ['lder', 'librea_der'], ['lsup', 'librea_sup'], ['lft', 'librea_ft'], ['matri', 'matricula']]) defTex(n, `assets/tex/${f}.png`);
export const AZUL = '#0b50ae', AZUL2 = hex('#05205e');
defMat('librea', { type: 6, col: AZUL, col2: AZUL2, tex: ['lizq', 'lder', 'lsup', 'lft'], rough: 0.42, coat: 1, coatR: 0.024, par: [-0.95, 4.5, 1.5, 1.5, 0, 1, 1, 0] });
defMat('tinaAzul', { type: 18, col: AZUL, col2: AZUL2, rough: 0.36, coat: 1, coatR: 0.045, par: [1, 0.725, 0.690, 0.550, 1, 0, 0, 0] }); // casco: azul por fuera, crema por dentro
defMat('pasosAzul', { type: 18, col: AZUL, col2: AZUL2, rough: 0.5, coat: 0.5, coatR: 0.12, par: [0.4, 0.725, 0.690, 0.550, 1, 0.30, 0, 0] }); // pasos de rueda: azules por fuera, crema dentro del habitáculo
defMat('azulCoche', { type: 18, col: AZUL, col2: AZUL2, rough: 0.36, coat: 1, coatR: 0.025, par: [1, 0, 0, 0, 0, 0, 0, 0] });
defMat('negroBrillo', { type: 0, col: '#0c0d0f', rough: 0.35, coat: 1, coatR: 0.03 });
defMat('chapaPase', { type: 18, col: '#0a4092', col2: AZUL2, rough: 0.48, coat: 0.45, coatR: 0.14, par: [0.6, 0, 0, 0, 0, 0, 0, 0] }); defMat('cromo', { type: 0, col: '#d5d8da', rough: 0.06, metal: 1 });
defMat('reflectorMate', { type: 0, col: '#c4c7c9', rough: 0.35, metal: 0.55 }); defMat('reflector', { type: 0, col: '#d3d5d6', rough: 0.10, metal: 1 }); defMat('platino', { type: 3, col: '#b9bcbf', rough: 0.28, metal: 1, bump: 0.08, scale: 4200, axis: [0, 1, 0] });
defMat('tulipa', { type: 8, col: [0.96, 0.97, 0.98], rough: 0.02 }); defMat('tulipaRoja', { type: 8, col: [0.90, 0.045, 0.05], rough: 0.03 }); defMat('tulipaBlanca', { type: 8, col: [0.93, 0.93, 0.93], rough: 0.05 }); defMat('ambar', { type: 8, col: [1.0, 0.36, 0.04], rough: 0.04 });
defMat('lunaTint', { type: 8, col: [0.50, 0.55, 0.57], rough: 0.015, par: [0, 0, 1, 0, 0, 0, 0, 0] }); defMat('gomaLuna', { type: 5, col: '#0d0e0f', rough: 0.55, bump: 0.04, scale: 1600 });
defMat('faldon', { type: 1, col: '#4a4e52', rough: 0.55, bump: 0.06, scale: 1500 });
defMat('rojoSti', { type: 0, col: '#a5101a', rough: 0.3, coat: 1, coatR: 0.05 });
defMat('llanta', { type: 0, col: '#a87b34', rough: 0.34, metal: 0.72, coat: 0.6, coatR: 0.12 }); defMat('llantaPlata', { type: 0, col: '#a3a6a9', rough: 0.32, metal: 0.85, coat: 0.5, coatR: 0.12 });
defMat('goma2', { type: 5, col: '#191a1c', rough: 0.74, bump: 0.10, scale: 1400 });
defMat('rotulo', { type: 0, col: '#eef0f0', rough: 0.45 }); defMat('rotAmarillo', { type: 0, col: '#d3e046', rough: 0.45 });
defMat('matri', { type: 15, col: '#e0a53a', rough: 0.4, coat: 0.6, coatR: 0.08, tex: ['matri', -1, -1, -1], axis: [0, 0, 1], col2: [1, 0, 0], par: [0.524, 0.112, 0, 0, 0, 0, 0, 0] });
export const PANELES = ['capo', 'puertaI', 'puertaD', 'malet', 'parF', 'parT', 'casco'];
export const EJE = { del: 0.004, tras: 2.52, via: 0.765, R: 0.325 };
defMat('cajaFaro', { type: 0, col: '#26282c', rough: 0.5, coat: 0.2, coatR: 0.3 });
export function rueda(e, x, y, z, o = {}) { const { giro = 0, vira = 0, caida = 0, tierra = false, m = I, op = {} } = o; const lado = y < 0 ? 90 : -90; const M = mm(m, T(x, y, z), RZ(vira), RX(y < 0 ? caida : -caida), RX(lado), RZ(y < 0 ? giro : 180 - giro)); const k = tierra ? '15' : '18'; e.pon('r_llanta' + k, o.mat ?? (tierra ? 'llantaPlata' : 'llanta'), M, op).pon('r_goma' + k, 'goma2', M, op).pon('r_tuercas', 'aceroOsc', M, op).pon('r_rotulo' + k, 'rotAmarillo', M, op); return M; }
// o.off(nombre) → desplazamiento [x,y,z] para el despiece; o.sin: grupos que no se pintan; o.alt: subida de la carrocería
export function carroceria(e, o = {}) {
  const off = o.off ?? (() => [0, 0, 0]), sin = new Set(o.sin ?? []), z = o.alt ?? 0, pint = o.pintura ?? 'librea'; const M0 = o.m ?? I; const pon = (g, n, mat, ex) => { if (sin.has(g) || o.sinPieza?.includes(n)) return; const d = off(g); e.pon(n, o.todo ?? mat, mm(M0, T(d[0], d[1], d[2] + z), o.gir?.(g) ?? I), { ...(o.op ?? {}), ...(ex ?? {}) }); };
  const vd = o.vidrio ?? 'lunaTint'; for (const p of PANELES) pon(p, 'c_' + p, pint); pon('casco', 'c_cascoF', pint); pon('casco', 'c_cascoA', pint); const bl = pint === 'librea' ? 'azulCoche' : pint;
  pon('casco', 'c_toma', bl); if (!o.todo) pon('casco', 'c_tomaForro', 'negroMate'); pon('capo', 'c_tomaCapo', bl); if (!o.todo) pon('capo', 'c_tomaDiv', 'negroMate'); pon('malet', 'c_aleron', pint); pon('parF', 'c_tapaAnt', pint); pon('parF', 'c_labio', 'faldon'); pon('parF', 'c_bocaMarco', 'negroMate'); pon('parF', 'c_bocaCanal', 'carbono'); pon('parF', 'c_malla', 'acero'); pon('parF', 'c_interCaja', 'reflectorMate'); pon('parF', 'c_tomaCaja', 'negroMate'); pon('parF', 'c_inter', 'ambar');
  pon('capo', 'c_parrilla', 'platino'); pon('capo', 'c_parrMarco', bl);
  pon('capo', 'c_rejCapo', 'negroMate'); pon('capo', 'c_pasadores', 'aceroPul'); pon('casco', 'c_antenas', 'negroMate', { soloVista: true }); pon('casco', 'c_pasos', o.matPasos ?? 'negroMate');
  for (const [p, l] of [['puertaI', 'I'], ['puertaD', 'D']]) { pon(p, 'c_tiradores' + l, bl); pon(p, 'c_espejos' + l, 'carbono'); pon(p, 'c_espejoLuna' + l, 'cromo'); if (!o.todo && pint !== 'piel') pon(p, 'c_forro' + l, 'carbono'); if (!sin.has('lunas')) pon(p, 'c_lunaP' + l, vd); }
  pon('casco', 'c_bajos', 'negroMate'); pon('casco', 'c_faroCaja', o.matFaro ?? 'reflectorMate'); pon('casco', 'c_faroMod', 'reflector'); pon('casco', 'c_faroLenteI', 'tulipa'); pon('casco', 'c_faroLenteE', 'tulipa');
  pon('casco', 'c_pilotoCaja', 'reflectorMate'); pon('casco', 'c_pilotoR', 'tulipaRoja'); pon('casco', 'c_pilotoB', 'tulipaBlanca'); if (!sin.has('parT')) { pon('cola', 'c_escape', 'titanio'); pon('cola', 'c_escapeT', 'negroMate'); } // en el despiece la cola sigue a su tubo, no al paragolpes
  pon('lunas', 'c_lunaDel', vd); pon('lunas', 'c_lunaCI', vd); pon('lunas', 'c_lunaCD', vd); pon('lunas', 'c_luneta', vd); pon('lunas', 'c_gomas', 'gomaLuna'); pon('casco', 'c_limpias', 'negroMate'); pon('casco', 'c_vierte', 'negroMate');
  if (o.pintura !== 'piel' && !o.todo) { pon('lunas', 'c_rotLunas', 'rotulo'); pon('capo', 'c_rotSti', 'rojoSti'); pon('parF', 'c_rotPar', 'rotAmarillo'); if (!sin.has('parT')) { const d = off('parT'); e.pon('c_matricula', 'matri', mm(M0, T(d[0], d[1], d[2] + z), T(3.474, 0, 0.402), RZ(90), RX(90)), o.op); } }
}
export function coche(e, o = {}) { carroceria(e, o); if (o.ruedas !== false) for (const x of [EJE.del, EJE.tras]) for (const s of [-1, 1]) rueda(e, x, s * EJE.via, EJE.R, { giro: o.giro ?? 0, vira: x === EJE.del ? o.vira ?? 0 : 0, tierra: o.tierra, m: o.m, op: o.op, caida: o.caida ?? 1.2 }); if (!(o.sin ?? []).includes('interior')) e.pon('c_tina', 'negroMate', mm(o.m ?? I, T(0, 0, o.alt ?? 0)), o.op); }
