// Música del documental «La ingeniería detrás del Peugeot 206 WRC»: tranquila, en Sol menor, a unos 58 pulsos por minuto, y al final en Si bemol mayor.
// Distinta de las anteriores de la serie (Impreza: vibráfonos en Si menor; Polo R: marimba en Fa sostenido menor; Xsara: arpa en Re dórico; Focus: Do menor; Delta S4: cuerdas en Mi menor).
// La idea sale del propio coche, corto y ancho: un arpegio que empieza abierto y se va recogiendo hacia el centro, como las piezas que se empaquetan en poco sitio. La toca un piano eléctrico de varillas.
// Cada capítulo la mueve como la pieza que se explica:
//   chasis: notas que se cierran de fuera adentro · motor: cuatro notas en el orden de encendido, 1-3-4-2 · anti-lag: pulsos a contratiempo · calor: gotas con eco ·
//   transmisión: seis notas que suben, seis marchas · diferenciales: tres voces a tres velocidades · suspensión: un golpe que se amortigua · frenos: un compás que se frena ·
//   carrocería: aire y cuerda · pilotos y cierre: todo junto.
// Escrita sobre la imagen: cada tramo empieza en un corte y el tempo se ajusta unas décimas para que quepan compases enteros. Sin percusión.
import path from 'node:path'; import { createStudio } from '../../musica/synth.mjs'; import { instrumentos } from './instrumentos.mjs'; import { DURACION, PAUSAS, FPS } from '../src/linea.js'; import { CORTES } from '../src/montaje.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), FIN = +(process.env.HASTA ?? DURACION), S = createStudio(FIN, { pump: 0, room: 0.9, gains: { verb: 0.62 } }), J = instrumentos(S);
const G = { varillas: 1.35, acero: 0.92, fieltro: 1.6, cuerda: 0.58, bajo: 0.32, aire: 0.50 }, I = Object.fromEntries(['varillas', 'acero', 'fieltro'].map((n) => [n, (t, m, o) => J[n](t, m, { ...o, vel: o.vel * G[n] })])); I.cuerda = (a, b, n, o) => J.cuerda(a, b, n, { ...o, vel: o.vel * G.cuerda }); I.bajo = (t, d, m, o) => J.bajo(t, d, m, { ...o, vel: o.vel * G.bajo }); I.aire = (a, b, n, o) => J.aire(a, b, n, { ...o, vel: o.vel * G.aire });
const ini = {}; for (const c of CORTES) ini[c.tipo === 'foto' ? 'foto_' + c.id : c.id ?? c.fn.name] ??= c.f0 / FPS; const p = PAUSAS;

// Acordes: [bajo, voz 1, 2, 3, 4] de grave a agudo
const A = { Solm: [43, 55, 58, 62, 67], Solm9: [43, 58, 62, 65, 69], Mib: [39, 55, 58, 63, 67], Mib7: [39, 58, 62, 63, 67], Sib: [46, 58, 62, 65, 70], SibRe: [38, 58, 62, 65, 70], Fa: [41, 57, 60, 65, 69], FaLa: [45, 57, 60, 65, 72], FaS: [41, 58, 60, 65, 67], Dom: [36, 55, 60, 63, 67], Dom9: [36, 58, 60, 62, 67], Rem: [38, 57, 62, 65, 69], ReS: [38, 57, 62, 67, 69], Re7: [38, 57, 60, 62, 66] };
// Tema: una frase corta que cabe en cualquier vuelta [tiempo, nota, duración en tiempos]
const FRASE = { Solm: [[0, 74, 1.5], [1.5, 70, 0.5], [2, 69, 2]], Solm9: [[0, 69, 1], [1, 70, 3]], Mib: [[0, 67, 2], [2, 70, 2]], Mib7: [[0, 74, 2], [2, 70, 1], [3, 67, 1]], Sib: [[0, 65, 1], [1, 70, 3]], SibRe: [[0, 74, 3], [3, 72, 1]], Fa: [[0, 72, 2], [2, 69, 2]], FaLa: [[0, 69, 1], [1, 72, 3]], FaS: [[0, 70, 2], [2, 72, 2]], Dom: [[0, 67, 1.5], [1.5, 70, 2.5]], Dom9: [[0, 74, 1], [1, 72, 3]], Rem: [[0, 69, 2], [2, 65, 2]], ReS: [[0, 67, 2], [2, 69, 2]], Re7: [[0, 72, 2], [2, 66, 2]] };
const rn = S.rng(20620002), hum = (x) => (rn() - 0.5) * x; // dedos humanos: unas milésimas y un poco de peso

const T = []; const tr = (t0, t1, papel, prog, o = {}) => { if (!(t1 > t0)) throw new Error('tramo vacío: ' + papel + ' ' + t0 + ' ' + t1); T.push({ t0, t1, n: Math.max(1, Math.round((2 * (t1 - t0)) / 4.14) / 2), papel, prog, ...o }); };
tr(ini.transversal, ini.A1, 'recoge', ['Solm', 'Mib7', 'Sib'], { m: 0.62 });
tr(ini.A1, p[0].t0, 'recoge', ['Dom9', 'FaS', 'Solm9'], { m: 0.70 });
tr(ini.rivales, ini.equipo, 'recoge', ['Solm', 'FaLa'], { m: 0.70 });
tr(ini.equipo, ini.foto_gt, 'tema', ['Mib', 'Sib', 'Dom9'], { m: 0.55 });
tr(ini.foto_gt, ini.palmares, 'recoge', ['Solm', 'SibRe', 'Mib7'], { m: 0.70, cu: 1 });
tr(ini.palmares, ini.despiece, 'tema', ['Sib', 'FaLa', 'Mib'], { m: 0.62, cu: 1 });
tr(ini.despiece, ini.casco, 'recoge', ['Dom9', 'FaS', 'ReS'], { m: 0.80, cu: 1 });
tr(ini.casco, ini.desmonta, 'recoge', ['Solm', 'Mib7', 'Sib', 'FaLa', 'Dom9'], { m: 0.85 });
tr(ini.desmonta, ini.entreejes, 'recoge', ['Solm9', 'Mib', 'Dom', 'ReS'], { m: 0.90, cu: 1 });
tr(ini.entreejes, ini.E1, 'tema', ['Mib7', 'SibRe', 'FaS'], { m: 0.60 });
tr(ini.E1, ini.capo, 'recoge', ['Solm', 'Dom9', 'Rem'], { m: 0.70 });
tr(ini.capo, ini.compresion, 'encendido', ['Solm', 'Mib7', 'Sib', 'FaLa'], { m: 0.90 });
tr(ini.compresion, ini.guinada, 'encendido', ['Dom9', 'Solm9', 'Mib', 'ReS'], { m: 0.90, cu: 1 });
tr(ini.guinada, ini.curvaPot, 'encendido', ['Solm', 'SibRe', 'Dom'], { m: 0.95 });
tr(ini.curvaPot, p[1].t0, 'tema', ['Mib7', 'Re7'], { m: 0.75, cu: 1 });
tr(ini.turbo, ini.curvaPar, 'encendido', ['Solm', 'Mib'], { m: 0.85 });
tr(ini.curvaPar, ini.F2, 'tema', ['SibRe', 'FaS'], { m: 0.70, cu: 1 });
tr(ini.F2, ini.senales, 'contra', ['Dom9', 'Solm9', 'ReS'], { m: 0.70 });
tr(ini.senales, ini.foto_vano, 'contra', ['Solm', 'Mib7', 'Dom', 'Re7'], { m: 0.95, cu: 1 });
tr(ini.foto_vano, p[2].t0, 'gotas', ['Sib', 'FaLa', 'Mib7', 'Dom9'], { m: 0.85 });
tr(ini.tren, ini.reparto, 'ruedas', ['Solm', 'SibRe', 'Mib7', 'FaS', 'Dom9'], { m: 0.85 });
tr(ini.reparto, ini.leva, 'marchas', ['Solm9', 'Mib', 'Sib', 'FaLa'], { m: 0.88 });
tr(ini.leva, ini.curva, 'marchas', ['Dom9', 'ReS'], { m: 0.88, cu: 1 });
tr(ini.curva, p[3].t0, 'ruedas', ['Solm', 'Mib7'], { m: 0.90, cu: 1 });
tr(ini.mcpherson, ini.foto_mando, 'muelle', ['Sib', 'Mib7', 'Solm9', 'FaS'], { m: 0.90 });
tr(ini.foto_mando, ini.K1, 'muelle', ['Dom9', 'SibRe', 'Mib', 'ReS'], { m: 0.92, cu: 1 });
tr(ini.K1, ini.freno300, 'frenada', ['Solm', 'Mib7', 'FaLa', 'Dom9'], { m: 0.90 });
tr(ini.freno300, ini.musculo, 'frenada', ['SibRe', 'Mib', 'Rem', 'Re7'], { m: 0.88, cu: 1 });
tr(ini.musculo, ini.calor, 'viento', ['Mib7', 'Sib', 'FaS'], { m: 0.45 });
tr(ini.calor, ini.L1, 'viento', ['Dom9', 'Solm9'], { m: 0.48, cu: 1 });
tr(ini.L1, ini.heroe, 'recoge', ['Mib', 'SibRe', 'FaLa', 'Dom9'], { m: 0.62 });
tr(ini.heroe, p[4].t0, 'todo', ['Mib7', 'Sib'], { m: 0.80, cu: 1 });
tr(ini.M2, ini.foto_auriol, 'recoge', ['Solm9', 'Mib7', 'SibRe', 'FaS'], { m: 0.62 });
tr(ini.foto_auriol, ini.O1, 'tema', ['Dom9', 'Mib', 'FaLa'], { m: 0.66 });
tr(ini.O1, ini.recap, 'todo', ['Mib7', 'SibRe'], { m: 0.70 });
tr(ini.recap, p[5].t0, 'todo', ['Mib', 'FaS'], { m: 0.92, cu: 1 });
tr(ini.recompone, ini.cierre, 'todo', ['Mib7'], { m: 0.80, cu: 1 });
tr(ini.cierre, ini.Z1, 'todo', ['Sib', 'Mib7', 'FaS'], { m: 0.68, cu: 0.8 });
if (process.env.LISTA) { for (const s of T) console.log(s.t0.toFixed(2), s.t1.toFixed(2), s.n, ((60 * 4 * s.n) / (s.t1 - s.t0)).toFixed(1), s.papel); process.exit(0); }

let TOPE = 1e9; const toca = (f, t, m, o) => t < TOPE - 0.05 && f(t + hum(0.012), m, { ...o, vel: o.vel * (1 + hum(0.18)) });
T.forEach((s, q) => { if (s.t0 > FIN) return; const C = (s.t1 - s.t0) / s.n, B = C / 4, ant = T[q - 1], pega = ant && Math.abs(ant.t1 - s.t0) < 0.1; TOPE = s.t1; const pp = s.papel;
  for (let c = 0; c < s.n; c++) { const L = Math.min(1, s.n - c), t = s.t0 + c * C, ac = s.prog[c % s.prog.length], [b, ...v] = A[ac], res = 0.74 + 0.26 * Math.max(0, Math.sin((Math.PI * Math.min(s.n, c + 0.5)) / s.n)) ** 0.8, ul = c >= s.n - 1, m = s.m, cu = s.cu ?? 0.6, arr = c === 0 && !pega ? 1.6 : 1, desnudo = ['gotas', 'ruedas', 'muelle', 'frenada'].includes(pp) && !s.cu;
    // cimiento: contrabajo largo, cuerda ligada y aire
    const lig = L * (ul ? C * 0.95 : C); if (c % 2 === 0 || (pp !== 'viento' && !desnudo)) I.bajo(t, Math.min(s.t1 - t, lig * (pp === 'viento' ? 1.9 : 0.94)), b, { vel: pp === 'viento' ? 0.30 : 0.42, ataque: 0.30 * arr });
    I.cuerda(t - 0.05, t + lig, pp === 'viento' ? [v[0], v[1], v[3]] : [v[0] - 12, v[1], v[2]], { vel: (pp === 'viento' ? 0.74 : desnudo ? 0.38 : 0.56) * (0.6 + 0.4 * cu) * res, ataque: 1.8 * arr, suelta: 2.5, brillo: pp === 'todo' ? 2100 : pp === 'viento' ? 1900 : 1450 });
    if (['viento', 'tema', 'todo', 'gotas'].includes(pp)) I.aire(t - 0.2, t + lig, [v[0], v[2], v[3]], { vel: pp === 'viento' ? 1.0 : 0.5, soplo: pp === 'viento' ? 0.35 : 0.08 });
    // la idea: ocho notas que entran abiertas, dos octavas de lado a lado, y se recogen hacia el centro
    const recoge = (w, paso = B / 2, N = 8) => [v[0] - 12, v[3] + 12, v[1] - 12, v[2] + 12, v[0], v[3], v[1], v[2]].forEach((n, k) => { if (k >= N || k * paso >= 4 * B * L) return; const la = (k % 2 ? 1 : -1) * (0.72 - 0.09 * k); toca(k % 2 ? I.varillas : I.acero, t + k * paso, n, { vel: (k % 2 ? 0.34 : 0.42) * m * w * (k ? 0.80 : 1), pan: la, dur: 3.0, brillo: 0.42 }); });
    if (pp === 'recoge') recoge(1); if (pp === 'todo') recoge(0.92);
    if (pp === 'tema') { toca(I.varillas, t, v[1], { vel: 0.34 * m, pan: -0.35, dur: 3.6 }); toca(I.varillas, t + 0.02, v[3], { vel: 0.30 * m, pan: 0.35, dur: 3.6 }); if (L > 0.5) toca(I.varillas, t + 2 * B, v[2], { vel: 0.24 * m, pan: 0, dur: 3 }); }
    if (pp === 'encendido') for (let k = 0; k < 8 * L; k++) { const z = [0, 2, 3, 1][k % 4], n = v[z] + (k >= 4 && c % 2 ? 12 : 0); toca(I.acero, t + (k * B) / 2, n - 12, { vel: 0.42 * m * (k % 4 ? 0.72 : 1), pan: -0.54 + 0.36 * z, brillo: 0.40, dur: 2.0 }); if (k % 4 === 0) toca(I.varillas, t + (k * B) / 2, v[3 - (k >> 2)], { vel: 0.27 * m, pan: 0.1, dur: 2.8 }); }
    if (pp === 'contra') { [[0.5, 0], [1.5, 2], [2.5, 1], [3.5, 3]].forEach(([d, z], k) => d < 4 * L && toca(I.acero, t + d * B, v[z] - 12, { vel: 0.50 * m * (k % 2 ? 0.76 : 1), pan: k % 2 ? 0.40 : -0.40, brillo: 0.46, dur: 1.4 })); toca(I.varillas, t, v[2], { vel: 0.30 * m, pan: -0.1, dur: 3 }); if (L > 0.6) toca(I.varillas, t + 2.25 * B, v[3], { vel: 0.24 * m, pan: 0.2, dur: 2.6 }); }
    if (pp === 'gotas') { const N8 = [2, 3, 1, 3, 0, 2, 1, 0]; for (let k = 0; k < 8 * L; k++) { if ((k * 5 + c * 3) % 7 > 3) continue; const x = t + (k * B) / 2, n = v[N8[k]] + 12, pa = ((k * 3) % 8) / 5 - 0.7, w = 0.30 * m * (k ? 0.8 : 1); toca(I.acero, x, n, { vel: w, pan: pa, brillo: 0.6, send: 0.45 }); toca(I.acero, x + 0.75 * B, n, { vel: w * 0.42, pan: -pa, brillo: 0.4, send: 0.55 }); toca(I.acero, x + 1.5 * B, n, { vel: w * 0.18, pan: pa * 0.5, brillo: 0.3, send: 0.6 }); } if (c % 2 === 0) { toca(I.varillas, t, v[1], { vel: 0.28 * m, pan: -0.3, dur: 4 }); toca(I.varillas, t + 0.02, v[3], { vel: 0.24 * m, pan: 0.3, dur: 4 }); } }
    if (pp === 'marchas') { const E6 = [v[0] - 12, v[1] - 12, v[2] - 12, v[0], v[1], v[2]], or = c % 2 ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5]; for (let k = 0; k < 6 * L; k++) toca(I.acero, t + (k * C) / 6, E6[or[k]], { vel: 0.42 * m * (k ? 0.74 : 1), pan: -0.4 + 0.16 * k, brillo: 0.45 }); toca(I.varillas, t + (c % 2 ? 0 : 3 * B), v[3], { vel: 0.28 * m, pan: 0.25, dur: 2.6 }); }
    if (pp === 'ruedas') { for (let k = 0; k < 4 * L; k++) toca(I.acero, t + k * B, v[[0, 2, 1, 2][k]] - 12, { vel: 0.44 * m * (k ? 0.75 : 1), pan: -0.55, brillo: 0.35 }); for (let k = 0; k < 3 * L; k++) toca(I.varillas, t + (k * C) / 3, v[[3, 1, 2][k]], { vel: 0.33 * m * (k ? 0.78 : 0.95), pan: 0.05, dur: 2.4 }); for (let k = 0; k < 2 * L; k++) toca(I.varillas, t + k * 2 * B, v[k ? 1 : 2] + 12, { vel: 0.18 * m, pan: 0.58, dur: 3 }); }
    if (pp === 'muelle') [0, 2].forEach((d0, j) => { if (d0 >= 4 * L) return; toca(I.varillas, t + d0 * B, v[j ? 2 : 3], { vel: 0.38 * m, pan: j ? 0.35 : -0.35, dur: 2.8 }); [0.70, 1.18, 1.52, 1.76].forEach((d, k) => toca(I.acero, t + (d0 + d) * B, v[[1, 2, 1, 2][k]], { vel: 0.40 * m * 0.62 ** k, pan: (j ? 0.35 : -0.35) * (1 - 0.3 * k), brillo: 0.4 })); });
    if (pp === 'frenada') [0, 0.55, 1.2, 2.0, 3.0].forEach((d, k) => { if (d >= 4 * L) return; toca(I.acero, t + d * B, v[[3, 2, 1, 0, 0][k]] - (k === 4 ? 12 : 0), { vel: 0.44 * m * (1 - 0.12 * k), pan: [-0.45, 0.2, 0.45, -0.2, 0][k], brillo: 0.42 }); if (k === 0 || k === 3) toca(I.varillas, t + d * B, v[k ? 1 : 2], { vel: 0.27 * m, pan: k ? -0.5 : 0.5, dur: 3 }); });
    if (pp === 'viento') { if (c % 2 === 0) recoge(0.75, B / 2, 4); toca(I.fieltro, t + B, v[3], { vel: 0.24, dur: 4, pan: 0.2 }); toca(I.fieltro, t + 2.5 * B, v[2], { vel: 0.17, dur: 4, pan: -0.2 }); }
    if (pp === 'todo') I.cuerda(t - 0.05, t + lig, [v[3], b + 12], { vel: 0.42, ataque: 1.6, suelta: 2.2, brillo: 2000 });
    // piano: canta el tema; en los demás capítulos solo contesta de vez en cuando
    const canta = pp === 'tema' || pp === 'todo' || (['encendido', 'recoge', 'marchas', 'ruedas', 'contra'].includes(pp) && c % 4 >= 2) || (['frenada', 'muelle', 'gotas'].includes(pp) && c % 4 === 3);
    if (canta) for (const [d, n, l] of FRASE[ac]) if (d < 4 * L) I.fieltro(t + d * B + 0.015 + hum(0.01), n - (pp === 'frenada' ? 12 : 0), { vel: (pp === 'todo' ? 0.42 : pp === 'tema' ? 0.38 : 0.23) * res * (d ? 0.92 : 1) * (1 + hum(0.1)), dur: Math.min(5, l * B + 1.6), pan: 0.1 });
  }
  // al empezar cada capítulo crece la cuerda un instante, nada más
  if (q && (!ant || ant.papel !== pp || !pega) && pp !== 'tema') { const [b, ...v] = A[s.prog[0]]; I.cuerda(s.t0 - 0.1, s.t0 + 3.6, [b + 12, v[0], v[2]], { vel: 0.38, ataque: 0.9, suelta: 2.6, brillo: 1450 }); }
});
// Presentación: el logotipo aparece sobre Mi bemol con séptima mayor y el arpegio se recoge hasta el título
I.cuerda(0.02, 8.4, [39, 51, 58, 62, 67], { vel: 0.58, ataque: 1.4, suelta: 2.4, brillo: 1500 }); I.aire(0, 8.6, [58, 62, 70], { vel: 0.7, ataque: 1.5 }); I.bajo(0.05, 7.6, 39, { vel: 0.44, ataque: 0.7 });
[[0.12, 43, -0.75], [0.52, 82, 0.75], [0.92, 46, -0.6], [1.32, 79, 0.6], [1.72, 55, -0.4], [2.12, 74, 0.4], [2.52, 58, -0.2], [2.92, 70, 0.2], [4.6, 67, -0.15], [6.2, 65, 0.15]].forEach(([t, m, pa], i) => I.varillas(t, m, { vel: 0.33 - 0.012 * i, pan: pa, dur: 4.2 })); [[0.10, 39, 0.34], [3.4, 74, 0.24], [5.0, 70, 0.22], [6.6, 67, 0.22]].forEach(([t, m, v]) => I.fieltro(t, m, { vel: v, dur: 4.5, pan: 0.05 }));
// Última nota: Si bemol abierto que se apaga con el coche alejándose
{ const t = T.at(-1).t1; I.cuerda(t - 0.4, DURACION - 0.5, [46, 53, 58, 62, 65], { vel: 0.42, ataque: 1.0, suelta: 1.3, brillo: 1500 }); I.varillas(t + 0.05, 58, { vel: 0.26, pan: -0.3, dur: 3 }); I.varillas(t + 0.10, 65, { vel: 0.22, pan: 0.3, dur: 3 }); I.varillas(t + 0.55, 74, { vel: 0.18, pan: 0, dur: 2.4 }); }
const res = S.render(path.join(root, 'out', process.env.HASTA ? 'tmp/musica-prueba.wav' : 'musica.wav')); console.log('música ->', res.file, `pico previo ${res.peakIn.toFixed(1)} dBFS`, Object.fromEntries(Object.entries(J.E).map(([k, e]) => [k, (10 * Math.log10(e / S.N)).toFixed(1)])));
