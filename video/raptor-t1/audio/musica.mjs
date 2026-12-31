// Música del documental «El nuevo arma de Carlos Sainz para el Dakar 2027: el Ford Raptor T1+»: tranquila, en La dórico, a unos 55 pulsos por minuto, y al final en Re mayor.
// Distinta de las anteriores de la serie (206: piano de varillas en Sol menor; Impreza: vibráfonos en Si menor; Polo R: marimba en Fa sostenido menor; Xsara: arpa en Re dórico; Focus: Do menor; Delta S4: cuerdas en Mi menor).
// La idea sale del propio motor: ocho notas en el orden de encendido del V8, 1-5-4-8-6-3-7-2. Los cilindros 1 a 4 suenan a un lado y los 5 a 8 al otro, una octava más arriba, como las dos bancadas. La toca una guitarra barítona.
// Cada capítulo mueve esa idea como la pieza que se explica:
//   estructura: notas que se van uniendo, tubo a tubo · peso, geometría y arena: ondas largas de cuerda y vidrio · turbos ajenos: contratiempo · transmisión: seis notas que suben, seis marchas ·
//   diferenciales: tres voces a tres velocidades · suspensión: un golpe que se amortigua · frenos: un compás que se frena · equipo: cinco notas, cinco coches · cierre: todo junto.
// Escrita sobre la imagen: cada tramo empieza en un corte y el tempo se ajusta unas décimas para que quepan compases enteros. Sin percusión.
import path from 'node:path'; import { createStudio } from '../../musica/synth.mjs'; import { instrumentos } from './instrumentos.mjs'; import { DURACION, PAUSAS, FPS, P } from '../src/linea.js'; import { CORTES } from '../src/montaje.js'; import { MUS } from '../src/planos/p4.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), FIN = +(process.env.HASTA ?? DURACION), S = createStudio(FIN, { pump: 0, room: 0.91, gains: { verb: 0.62 } }), J = instrumentos(S);
const G = { baritona: 1.30, vidrio: 1.0, fieltro: 1.55, cuerda: 0.58, bajo: 0.32, aire: 0.50 }, I = Object.fromEntries(['baritona', 'fieltro'].map((n) => [n, (t, m, o) => J[n](t, m, { ...o, vel: o.vel * G[n] })])); I.vidrio = (a, b, m, o) => J.vidrio(a, b, m, { ...o, vel: o.vel * G.vidrio }); I.cuerda = (a, b, n, o) => J.cuerda(a, b, n, { ...o, vel: o.vel * G.cuerda }); I.bajo = (t, d, m, o) => J.bajo(t, d, m, { ...o, vel: o.vel * G.bajo }); I.aire = (a, b, n, o) => J.aire(a, b, n, { ...o, vel: o.vel * G.aire });
const ini = {}; for (const c of CORTES) ini[c.tipo === 'foto' ? 'foto_' + c.id : c.id ?? c.fn.name] ??= c.f0 / FPS; const p = PAUSAS, de = (f) => P(f); // de(): el tramo de vídeo que empieza con esas palabras

// Acordes: [bajo, voz 1, 2, 3, 4] de grave a agudo. La dórico: el Fa sostenido es el que abre el paisaje
const A = { Lam: [45, 57, 60, 64, 69], Lam9: [45, 60, 64, 67, 71], LaS: [45, 57, 62, 64, 69], Re: [38, 57, 62, 66, 69], Re9: [38, 57, 62, 64, 66], ReFs: [42, 57, 62, 66, 69], Sol: [43, 59, 62, 67, 71], SolSi: [47, 59, 62, 67, 71], Mim7: [40, 59, 62, 64, 67], Do7: [36, 55, 60, 64, 71], DoL: [36, 55, 62, 66, 71], Sim7: [35, 57, 62, 66, 69], Mi7s: [40, 57, 59, 64, 69] };
// Tema: una frase corta que cabe en cualquier vuelta [tiempo, nota, duración en tiempos]. Casi siempre por grados conjuntos
const FRASE = { Lam: [[0, 76, 1.5], [1.5, 74, 0.5], [2, 71, 2]], Lam9: [[0, 71, 1], [1, 72, 3]], LaS: [[0, 76, 2], [2, 74, 2]], Re: [[0, 69, 1], [1, 74, 3]], Re9: [[0, 78, 2], [2, 76, 2]], ReFs: [[0, 69, 1], [1, 78, 3]], Sol: [[0, 74, 2], [2, 71, 2]], SolSi: [[0, 67, 1], [1, 74, 3]], Mim7: [[0, 71, 1.5], [1.5, 74, 2.5]], Do7: [[0, 76, 3], [3, 74, 1]], DoL: [[0, 74, 2], [2, 78, 2]], Sim7: [[0, 74, 2], [2, 69, 2]], Mi7s: [[0, 69, 2], [2, 71, 2]] };
const ORDEN = [1, 5, 4, 8, 6, 3, 7, 2]; // el del Coyote
const rn = S.rng(20270103), hum = (x) => (rn() - 0.5) * x; // dedos humanos: unas milésimas y un poco de peso

const T = []; const tr = (t0, t1, papel, prog, o = {}) => { if (!(t1 > t0)) throw new Error('tramo vacío: ' + papel + ' ' + t0 + ' ' + t1); T.push({ t0, t1, papel, prog, ...o }); };
tr(ini.arranque, de('así es como el Ford'), 'orden', ['Lam', 'Re9', 'Lam9'], { m: 0.62 });
tr(de('así es como el Ford'), ini.turbos, 'duna', ['Sol', 'DoL'], { m: 0.62, cu: 0.8 });
tr(ini.turbos, de('Ford Racing y M-Sport apostaron'), 'contra', ['Mim7', 'Do7'], { m: 0.72 });
tr(de('Ford Racing y M-Sport apostaron'), ini.anatomia, 'tema', ['Lam', 'Re'], { m: 0.62 });
tr(ini.anatomia, p[1].t0, 'orden', ['Lam9', 'DoL', 'Re9'], { m: 0.78, cu: 1 });
tr(ini.salto, ini.fatiga, 'tema', ['Do7', 'Sol', 'Re9'], { m: 0.62 });
tr(ini.fatiga, ini.aero, 'orden', ['Lam', 'Mim7', 'Do7'], { m: 0.68 });
tr(ini.aero, p[2].t0, 'duna', ['DoL', 'Re9'], { m: 0.72, cu: 1 });
tr(ini.tubos, ini.paneles, 'tubos', ['Lam', 'Re', 'Sol', 'Do7', 'Mim7', 'LaS'], { m: 0.84 });
tr(ini.paneles, p[3].t0, 'tubos', ['Lam9', 'Re9', 'Mi7s'], { m: 0.86, cu: 1 });
tr(p[3].t1 + 0.4, ini.cura, 'tema', ['Do7', 'SolSi'], { m: 0.62 });
tr(ini.cura, ini.tornillo, 'duna', ['Lam9', 'Mim7', 'DoL', 'Re9'], { m: 0.74 });
tr(ini.tornillo, ini.camaras, 'tubos', ['Lam', 'Do7', 'Sol', 'Re'], { m: 0.80 });
tr(ini.camaras, p[4].t0, 'viento', ['DoL', 'Lam9'], { m: 0.55 });
tr(ini.abre, ini.ocho, 'orden', ['Lam', 'Re9', 'Do7'], { m: 0.92 });
tr(ini.ocho, ini.sobra + 6.6, 'orden', ['Lam9', 'ReFs', 'Sol'], { m: 0.92, cu: 1 });
tr(ini.sobra + 6.6, ini.lineal, 'duna', ['Mim7', 'DoL'], { m: 0.70 });
tr(ini.lineal, ini.tiempos, 'tema', ['Do7', 'Re', 'Lam'], { m: 0.66 });
tr(ini.tiempos, ini.parMotor, 'orden', ['Lam', 'SolSi', 'Do7'], { m: 0.92 });
tr(ini.parMotor, MUS, 'orden', ['Re9', 'Mim7'], { m: 0.90, cu: 1 });
tr(MUS, p[5].t0, 'orden', ['Lam9', 'DoL'], { m: 0.90, cu: 1 });
tr(ini.cuatro, ini.terrenos, 'marchas', ['Lam', 'Re', 'Mim7'], { m: 0.86 });
tr(ini.terrenos, ini.rampas, 'ruedas', ['Do7', 'Sol', 'Re9'], { m: 0.86 });
tr(ini.rampas, p[6].t0, 'ruedas', ['Lam9', 'DoL', 'Mi7s'], { m: 0.86, cu: 1 });
tr(p[6].t1 + 0.2, ini.dos, 'muelle', ['Lam', 'Re', 'Sol'], { m: 0.90 });
tr(ini.dos, ini.aceite, 'muelle', ['Do7', 'Mim7', 'Re9', 'LaS'], { m: 0.90, cu: 1 });
tr(ini.aceite, ini.piedras, 'duna', ['Lam9', 'DoL', 'SolSi', 'Re9'], { m: 0.72 });
tr(ini.piedras, p[7].t0, 'muelle', ['Mim7', 'Re'], { m: 0.86 });
tr(ini.neumatico, de('el Raptor T1+ está diseñado'), 'tema', ['Do7', 'Sol', 'Lam', 'Re', 'Mim7'], { m: 0.62 });
tr(de('el Raptor T1+ está diseñado'), ini.tanque, 'duna', ['DoL', 'Lam9', 'Re9'], { m: 0.74, cu: 1 });
tr(ini.tanque, p[8].t0, 'tubos', ['Lam', 'Sol', 'Do7'], { m: 0.80 });
tr(ini.frenazo, de('En un raid, la frenada'), 'frenada', ['Lam', 'Do7', 'SolSi'], { m: 0.90 });
tr(de('En un raid, la frenada'), p[9].t0, 'frenada', ['Mim7', 'Re9', 'Mi7s'], { m: 0.88, cu: 1 });
tr(ini.habita, de('tras una temporada completa'), 'cinco', ['Do7', 'Sol', 'Re9'], { m: 0.66 });
tr(de('tras una temporada completa'), ini.reglajes, 'cinco', ['Lam', 'DoL', 'Mim7', 'Re'], { m: 0.70, cu: 1 });
tr(ini.reglajes, p[10].t0, 'cinco', ['Lam9', 'Sol'], { m: 0.74, cu: 1 });
tr(ini.conjunto, ini.repaso, 'todo', ['Do7', 'Re9', 'Lam9'], { m: 0.72 });
tr(ini.repaso, de('Porque en el desierto'), 'todo', ['Sol', 'DoL', 'Re9'], { m: 0.86, cu: 1 });
tr(de('Porque en el desierto'), p[11].t0, 'duna', ['Lam9', 'DoL'], { m: 0.60 });
tr(ini.rearma, ini.fin, 'todo', ['Sol'], { m: 0.74, cu: 1 });
tr(ini.fin, DURACION - 1.9, 'todo', ['ReFs', 'Sol', 'Lam9'], { m: 0.66, cu: 0.8 });
// Compás: entre dos pausas el pulso es uno solo. Se busca la duración de compás con la que todos los tramos seguidos caben en compases enteros, medios o de tres tiempos sin que el tempo salte
for (let i = 0; i < T.length;) { let j = i + 1; while (j < T.length && Math.abs(T[j].t0 - T[j - 1].t1) < 0.1) j++; const g = T.slice(i, j); let me = null; for (let L = 3.95; L < 4.95; L += 0.01) { const N = g.map((s) => { const d = (s.t1 - s.t0) / L, k = Math.floor(d); return [k, k + 0.5, k + 0.75, k + 1].filter((n) => n >= 1).reduce((x, y) => (Math.abs(Math.log(y / d)) < Math.abs(Math.log(x / d)) ? y : x)); }), c = g.reduce((q, s, z) => q + Math.log((s.t1 - s.t0) / N[z] / L) ** 2 * (s.t1 - s.t0) + (N[z] % 1 ? 0.004 : 0), 0) + Math.log(L / 4.4) ** 2 * 1.5; if (!me || c < me.c) me = { c, N }; } g.forEach((s, z) => { s.n = me.N[z]; }); i = j; }
if (process.env.LISTA) { for (const s of T) console.log(s.t0.toFixed(2), s.t1.toFixed(2), s.n, ((60 * 4 * s.n) / (s.t1 - s.t0)).toFixed(1), s.papel); process.exit(0); }

let TOPE = 1e9; const toca = (f, t, m, o) => t < TOPE - 0.05 && f(t + hum(0.012), m, { ...o, vel: o.vel * (1 + hum(0.18)) });
T.forEach((s, q) => { if (s.t0 > FIN) return; const C = (s.t1 - s.t0) / s.n, B = C / 4, ant = T[q - 1], pega = ant && Math.abs(ant.t1 - s.t0) < 0.1; TOPE = s.t1; const pp = s.papel;
  for (let c = 0; c < s.n; c++) { const L = Math.min(1, s.n - c), t = s.t0 + c * C, ac = s.prog[c % s.prog.length], [b, ...v] = A[ac], res = 0.74 + 0.26 * Math.max(0, Math.sin((Math.PI * Math.min(s.n, c + 0.5)) / s.n)) ** 0.8, ul = c >= s.n - 1, m = s.m, cu = s.cu ?? 0.6, arr = c === 0 && !pega ? 1.6 : 1, desnudo = ['ruedas', 'muelle', 'frenada', 'tubos'].includes(pp) && !s.cu, ancho = pp === 'duna' || pp === 'viento';
    // cimiento: contrabajo largo, cuerda ligada y aire
    const lig = L * (ul ? C * 0.95 : C); if (c % 2 === 0 || (!ancho && !desnudo)) I.bajo(t, Math.min(s.t1 - t, lig * (ancho ? 1.9 : 0.94)), b, { vel: ancho ? 0.32 : 0.42, ataque: 0.30 * arr });
    I.cuerda(t - 0.05, t + lig, ancho ? [v[0], v[1], v[3]] : [v[0] - 12, v[1], v[2]], { vel: (ancho ? 0.72 : desnudo ? 0.36 : 0.54) * (0.6 + 0.4 * cu) * res, ataque: 1.8 * arr, suelta: 2.5, brillo: pp === 'todo' ? 2100 : ancho ? 1800 : 1400 });
    if (['viento', 'duna', 'tema', 'todo'].includes(pp)) I.aire(t - 0.2, t + lig, [v[0], v[2], v[3]], { vel: pp === 'viento' ? 1.0 : 0.5, soplo: pp === 'viento' ? 0.35 : 0.10 });
    // la idea: el orden de encendido, cada bancada a su lado
    const orden = (w, paso = B / 2, N = 8) => ORDEN.forEach((cil, k) => { if (k >= N || k * paso >= 4 * B * L) return; const iz = cil > 4, j = (cil - 1) % 4; toca(I.baritona, t + k * paso, v[j] - (iz ? 0 : 12), { vel: (iz ? 0.34 : 0.46) * m * w * (k ? 0.82 : 1), pan: iz ? -0.52 : 0.52, dur: 3.6, brillo: iz ? 0.34 : 0.42 }); });
    if (pp === 'orden') orden(1); if (pp === 'todo') orden(0.94);
    if (pp === 'tema') { toca(I.baritona, t, v[0] - 12, { vel: 0.44 * m, pan: 0.3, dur: 4.4, brillo: 0.34 }); toca(I.baritona, t + 0.05, v[2], { vel: 0.30 * m, pan: -0.3, dur: 4.2, brillo: 0.34 }); if (L > 0.5) toca(I.baritona, t + 2 * B, v[1], { vel: 0.28 * m, pan: 0, dur: 3.6, brillo: 0.32 }); }
    if (pp === 'tubos') { const E5 = [v[0] - 12, v[2] - 12, v[1], v[3], v[2]], van = Math.min(5, 2 + c); for (let k = 0; k < 8 * L; k++) { const z = k % (van + 1); if (z >= van) continue; toca(I.baritona, t + (k * B) / 2, E5[z], { vel: 0.44 * m * (z ? 0.72 : 1), pan: -0.5 + 0.25 * z, brillo: 0.42, dur: 3.0 }); } }
    if (pp === 'contra') { [[0.5, 0], [1.5, 2], [2.5, 1], [3.5, 3]].forEach(([d, z], k) => d < 4 * L && toca(I.baritona, t + d * B, v[z] - 12, { vel: 0.46 * m * (k % 2 ? 0.76 : 1), pan: k % 2 ? 0.40 : -0.40, brillo: 0.46, dur: 1.5 })); I.vidrio(t, t + lig * 0.8, v[2] + 12, { vel: 0.24 * m, pan: 0.1 }); }
    if (pp === 'marchas') { const E6 = [v[0] - 12, v[1] - 12, v[2] - 12, v[0], v[1], v[2]], or = c % 2 ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5]; for (let k = 0; k < 6 * L; k++) toca(I.baritona, t + (k * C) / 6, E6[or[k]], { vel: 0.44 * m * (k ? 0.74 : 1), pan: -0.4 + 0.16 * k, brillo: 0.42, dur: 2.8 }); }
    if (pp === 'ruedas') { for (let k = 0; k < 4 * L; k++) toca(I.baritona, t + k * B, v[[0, 2, 1, 2][k]] - 12, { vel: 0.44 * m * (k ? 0.75 : 1), pan: -0.55, brillo: 0.36, dur: 2.6 }); for (let k = 0; k < 3 * L; k++) toca(I.baritona, t + (k * C) / 3, v[[3, 1, 2][k]], { vel: 0.32 * m * (k ? 0.78 : 0.95), pan: 0.05, dur: 2.6, brillo: 0.34 }); for (let k = 0; k < 2 * L; k++) toca(I.fieltro, t + k * 2 * B, v[k ? 1 : 2] + 12, { vel: 0.17 * m, pan: 0.58, dur: 3 }); }
    if (pp === 'muelle') [0, 2].forEach((d0, j) => { if (d0 >= 4 * L) return; toca(I.baritona, t + d0 * B, v[j ? 1 : 0] - 12, { vel: 0.46 * m, pan: j ? 0.35 : -0.35, dur: 3.2, brillo: 0.42 }); [0.70, 1.18, 1.52, 1.76].forEach((d, k) => toca(I.baritona, t + (d0 + d) * B, v[[2, 3, 2, 3][k]], { vel: 0.36 * m * 0.62 ** k, pan: (j ? 0.35 : -0.35) * (1 - 0.3 * k), brillo: 0.38, dur: 2.2 })); });
    if (pp === 'frenada') [0, 0.55, 1.2, 2.0, 3.0].forEach((d, k) => { if (d >= 4 * L) return; toca(I.baritona, t + d * B, v[[3, 2, 1, 0, 0][k]] - (k === 4 ? 12 : 0), { vel: 0.42 * m * (1 - 0.10 * k), pan: [-0.45, 0.2, 0.45, -0.2, 0][k], brillo: 0.40, dur: 3 }); });
    if (pp === 'cinco') { const E5 = [v[0] - 12, v[1], v[3], v[2], v[1]]; for (let k = 0; k < 5; k++) if ((k * C) / 5 < 4 * B * L) toca(I.baritona, t + (k * C) / 5, E5[(k + (c % 2) * 2) % 5], { vel: 0.42 * m * (k ? 0.76 : 1), pan: -0.6 + 0.3 * k, brillo: 0.38, dur: 3 }); }
    if (ancho) { orden(0.62, B, 4); I.vidrio(t + (c % 2 ? 0.6 : 0.1), t + lig * 0.92, v[3] + 12, { vel: 0.46 * res, pan: c % 2 ? -0.3 : 0.3 }); I.vidrio(t + 1.6 * B, t + lig, v[c % 2 ? 1 : 2] + 12, { vel: 0.32 * res, pan: c % 2 ? 0.35 : -0.35 }); }
    if (pp === 'todo') { I.cuerda(t - 0.05, t + lig, [v[3], b + 12], { vel: 0.42, ataque: 1.6, suelta: 2.2, brillo: 2000 }); I.vidrio(t + 0.3, t + lig, v[2] + 12, { vel: 0.26, pan: 0.2 }); }
    // piano de fieltro: canta el tema; en los demás capítulos solo contesta de vez en cuando
    const canta = pp === 'tema' || pp === 'todo' || (['orden', 'marchas', 'ruedas', 'contra', 'cinco'].includes(pp) && c % 4 >= 2) || (['frenada', 'muelle', 'tubos', 'duna'].includes(pp) && c % 4 === 3);
    if (canta) for (const [d, n, l] of FRASE[ac]) if (d < 4 * L) I.fieltro(t + d * B + 0.015 + hum(0.01), n - (pp === 'frenada' ? 12 : 0), { vel: (pp === 'todo' ? 0.42 : pp === 'tema' ? 0.38 : 0.23) * res * (d ? 0.92 : 1) * (1 + hum(0.1)), dur: Math.min(5, l * B + 1.6), pan: 0.1 });
  }
  // al empezar cada capítulo crece la cuerda un instante, nada más
  if (q && (!ant || ant.papel !== pp || !pega) && pp !== 'tema') { const [b, ...v] = A[s.prog[0]]; I.cuerda(s.t0 - 0.1, s.t0 + 3.6, [b + 12, v[0], v[2]], { vel: 0.38, ataque: 0.9, suelta: 2.6, brillo: 1450 }); }
});
// Presentación: el logotipo aparece sobre un La con séptima y novena, y el orden de encendido suena entero una vez mientras se lee el título
I.cuerda(0.02, 7.0, [45, 57, 60, 67, 71], { vel: 0.58, ataque: 1.4, suelta: 2.6, brillo: 1500 }); I.aire(0, 7.2, [60, 64, 71], { vel: 0.7, ataque: 1.5 }); I.bajo(0.05, 6.6, 45, { vel: 0.44, ataque: 0.7 }); I.vidrio(0.4, 6.4, 83, { vel: 0.36, pan: 0.2, ataque: 1.8 });
ORDEN.forEach((cil, k) => { const iz = cil > 4, j = (cil - 1) % 4; I.baritona(0.14 + k * 0.62, [57, 60, 64, 71][j] - (iz ? 0 : 12), { vel: (iz ? 0.34 : 0.44) * (k ? 0.86 : 1), pan: iz ? -0.52 : 0.52, dur: 4.4, brillo: 0.36 }); }); [[0.10, 69, 0.22], [3.6, 76, 0.26], [4.6, 74, 0.22], [5.6, 71, 0.24]].forEach(([t, m, v]) => I.fieltro(t, m, { vel: v, dur: 4.5, pan: 0.05 }));
// Última nota: Re mayor abierto que se apaga con el coche a oscuras
{ const t = T.at(-1).t1; I.cuerda(t - 0.4, DURACION - 0.5, [38, 50, 57, 62, 66], { vel: 0.44, ataque: 0.9, suelta: 1.3, brillo: 1500 }); I.baritona(t + 0.03, 50, { vel: 0.34, pan: 0.4, dur: 3 }); I.baritona(t + 0.10, 57, { vel: 0.26, pan: -0.4, dur: 3 }); I.fieltro(t + 0.16, 74, { vel: 0.26, dur: 3, pan: 0.05 }); I.fieltro(t + 0.62, 78, { vel: 0.20, dur: 2.6, pan: 0.1 }); }
const res = S.render(path.join(root, 'out', process.env.HASTA ? 'tmp/musica-prueba.wav' : 'musica.wav')); console.log('música ->', res.file, `pico previo ${res.peakIn.toFixed(1)} dBFS`, Object.fromEntries(Object.entries(J.E).map(([k, e]) => [k, (10 * Math.log10(e / S.N)).toFixed(1)])));
