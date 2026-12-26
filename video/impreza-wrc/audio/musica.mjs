// Música del documental «La ingeniería detrás del Subaru Impreza rally»: tranquila, en Si menor, a unos 60 pulsos por minuto.
// Distinta de las anteriores de la serie (Polo R: marimba en Fa sostenido menor; Xsara: arpa en Re dórico; Focus: Do menor; Delta S4: cuerdas en Mi menor…).
// La idea sale del bóxer: dos voces enfrentadas, una a cada lado, que hacen siempre a la vez el movimiento contrario, como dos pistones opuestos. Las tocan dos vibráfonos.
// Cada capítulo mueve esa idea como la pieza que se explica:
//   rivales: una sola voz que sube y baja, el motor en línea · motor: las dos voces en espejo · anti-lag: pulsos desiguales, el gorgoteo de los colectores ·
//   agua: gotas de cuerda pulsada con su eco · caja: seis notas que suben, seis marchas · diferenciales: tres voces que giran a tres velocidades ·
//   suspensión: un golpe que se amortigua · frenos: un compás que se frena · carrocería: aire y cuerda · final: todo junto, en Re mayor.
// Escrita sobre la imagen: cada tramo empieza en un corte y el tempo se ajusta unas décimas para que quepan compases enteros. Sin percusión.
import path from 'node:path'; import { createStudio } from '../../musica/synth.mjs'; import { instrumentos } from './instrumentos.mjs'; import { DURACION, PAUSAS } from '../src/linea.js'; import { PLANOS } from '../src/planos/index.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), FIN = +(process.env.HASTA ?? DURACION), S = createStudio(FIN, { pump: 0, room: 0.9, gains: { verb: 0.66 } }), J = instrumentos(S);
const G = { vibrafono: 1.5, pulsada: 0.95, fieltro: 1.6, cuerda: 0.60, bajo: 0.32, aire: 0.52 }; const I = { vib: (t, m, o) => J.vibrafono(t, m, { ...o, vel: o.vel * G.vibrafono }), pul: (t, m, o) => J.pulsada(t, m, { ...o, vel: o.vel * G.pulsada }), fieltro: (t, m, o) => J.fieltro(t, m, { ...o, vel: o.vel * G.fieltro }), cuerda: (a, b, n, o) => J.cuerda(a, b, n, { ...o, vel: o.vel * G.cuerda }), bajo: (t, d, m, o) => J.bajo(t, d, m, { ...o, vel: o.vel * G.bajo }), aire: (a, b, n, o) => J.aire(a, b, n, { ...o, vel: o.vel * G.aire }) };
const ini = Object.fromEntries(PLANOS.map((p) => [p.id, p.ini]));

// Acordes: [bajo, voz 1, 2, 3, 4] de grave a agudo
const A = { Sim: [35, 59, 62, 66, 71], Sim9: [35, 59, 61, 66, 74], Sol: [43, 59, 62, 67, 71], Sol7: [43, 59, 62, 66, 74], Re: [38, 57, 62, 66, 69], ReFa: [42, 57, 62, 66, 74], La: [45, 57, 61, 64, 69], LaDo: [37, 57, 64, 69, 73], LaS: [45, 57, 62, 64, 71], Mim: [40, 55, 59, 64, 71], Mim7: [40, 55, 62, 64, 71], Fam: [42, 57, 61, 66, 69], FaS: [42, 59, 61, 66, 71], Fa7: [42, 58, 61, 64, 70] };
// Tema: una frase corta que cabe en cualquier vuelta [tiempo, nota, duración en tiempos]
const FRASE = { Sim: [[0, 66, 1.5], [1.5, 73, 0.5], [2, 74, 2]], Sim9: [[0, 73, 1], [1, 74, 3]], Sol: [[0, 71, 2], [2, 69, 1], [3, 67, 1]], Sol7: [[0, 66, 1], [1, 71, 1], [2, 74, 2]], Re: [[0, 69, 3], [3, 66, 1]], ReFa: [[0, 74, 2], [2, 69, 2]], La: [[0, 64, 1], [1, 69, 1], [2, 73, 2]], LaDo: [[0, 73, 3], [3, 71, 1]], LaS: [[0, 74, 2], [2, 73, 2]], Mim: [[0, 71, 2], [2, 67, 2]], Mim7: [[0, 71, 3], [3, 74, 1]], Fam: [[0, 69, 1.5], [1.5, 66, 2.5]], FaS: [[0, 71, 2], [2, 73, 2]], Fa7: [[0, 73, 2], [2, 70, 2]] };
const rn = S.rng(19932000), hum = (x) => (rn() - 0.5) * x; // dedos humanos: unas milésimas y un poco de peso

const T = []; const tr = (t0, t1, papel, prog, o = {}) => T.push({ t0, t1, n: Math.max(1, Math.round((2 * (t1 - t0)) / 4.0) / 2), papel, prog, ...o });
tr(ini.vidrio, ini.enlinea, 'tema', ['Sim', 'Sol', 'Re', 'LaS', 'Sim9'], { m: 0.55 });
tr(ini.enlinea, ini.transversal, 'linea', ['Mim7', 'Sol7', 'Fam'], { m: 0.7 });
tr(ini.transversal, ini.tres, 'linea', ['Mim', 'Sol', 'FaS', 'Fa7'], { m: 0.6 });
tr(ini.tres, PAUSAS[0].t0, 'boxer', ['Sim', 'ReFa', 'Sol7', 'LaDo'], { m: 0.85, cu: 1 });
tr(PAUSAS[0].t1, ini.cilindrada, 'tema', ['Sol', 'LaDo', 'Sim9'], { m: 0.6 });
tr(ini.cilindrada, ini.altura, 'boxer', ['Sim', 'Sol7', 'Re', 'LaS', 'LaDo'], { m: 0.9 });
tr(ini.altura, ini.equilibrio, 'boxer', ['Mim7', 'Sol', 'ReFa', 'La', 'Fam'], { m: 0.85, cu: 1 });
tr(ini.equilibrio, ini.colgaba, 'boxer', ['Sim', 'Sol7', 'Mim', 'FaS', 'Fa7'], { m: 1.0 });
tr(ini.colgaba, ini.turbo, 'tema', ['Sol', 'La', 'ReFa'], { m: 0.55 });
tr(ini.turbo, ini.potencia, 'boxer', ['Sim9', 'Mim7', 'Sol', 'LaDo', 'Fam'], { m: 0.8 });
tr(ini.potencia, PAUSAS[1].t0, 'tema', ['Sol7', 'La', 'Sim', 'Mim7', 'LaS'], { m: 0.75, cu: 1 });
tr(PAUSAS[1].t1, ini.centralita, 'gorgoteo', ['Sim', 'Sol', 'Mim', 'FaS', 'Fa7'], { m: 0.85 });
tr(ini.centralita, ini.turbina, 'gorgoteo', ['Sim', 'ReFa', 'Sol7', 'Mim7', 'Fam'], { m: 0.95, cu: 1 });
tr(ini.turbina, ini.termica, 'tema', ['Sol', 'LaDo', 'Sim9'], { m: 0.6 });
tr(ini.termica, ini.aireCarga, 'agua', ['Mim7', 'Sol', 'Re', 'La', 'LaS'], { m: 0.75 });
tr(ini.aireCarga, ini.boquillas, 'agua', ['Sim', 'Sol7', 'ReFa', 'LaDo', 'Fam'], { m: 0.85 });
tr(ini.boquillas, ini.masas, 'agua', ['Sol', 'La', 'Sim9', 'Mim7', 'FaS'], { m: 1.0, cu: 1 });
tr(ini.masas, PAUSAS[2].t0, 'tema', ['Sol7', 'ReFa', 'Mim', 'LaS'], { m: 0.6 });
tr(PAUSAS[2].t1, ini.ese6, 'marchas', ['Sim', 'Re', 'Sol', 'LaDo', 'LaS'], { m: 0.85 });
tr(ini.ese6, ini.corazon, 'marchas', ['Mim7', 'Sol7', 'Fam', 'FaS', 'Fa7'], { m: 0.85, cu: 1 });
tr(ini.corazon, ini.hidro, 'ruedas', ['Sim', 'Sol', 'ReFa', 'La', 'Mim7', 'Fam'], { m: 0.8 });
tr(ini.hidro, ini.sRed, 'ruedas', ['Sol7', 'LaDo', 'Sim9', 'Mim'], { m: 0.85, cu: 1 });
tr(ini.sRed, ini.entra, 'agua', ['Sol', 'Re', 'Mim7', 'La', 'LaS', 'Fam'], { m: 0.55 });
tr(ini.entra, ini.bloquea, 'boxer', ['Sim', 'Sol7', 'ReFa', 'LaDo'], { m: 0.85 });
tr(ini.bloquea, PAUSAS[3].t0, 'ruedas', ['Mim7', 'Sol', 'Sim9', 'FaS', 'Fa7'], { m: 0.95, cu: 1 });
tr(PAUSAS[3].t1, ini.interiorA, 'muelle', ['Re', 'Sol', 'Sim', 'LaS', 'La'], { m: 0.9 });
tr(ini.interiorA, ini.conjuntoDel, 'muelle', ['Mim7', 'ReFa', 'Sol7', 'Fam'], { m: 0.9, cu: 1 });
tr(ini.conjuntoDel, ini.frenoDes, 'tema', ['Sol', 'La', 'Sim9', 'Mim7', 'LaS'], { m: 0.6 });
tr(ini.frenoDes, ini.discoTie, 'frenada', ['Sim', 'Sol7', 'ReFa', 'Mim7', 'Sol', 'Fam'], { m: 0.9 });
tr(ini.discoTie, PAUSAS[4].t0, 'frenada', ['Mim', 'Sol', 'Sim9', 'LaDo', 'FaS', 'Fa7'], { m: 0.85, cu: 1 });
tr(PAUSAS[4].t1, ini.tomas, 'viento', ['Sol', 'Re', 'Mim7', 'La', 'Sim9'], { m: 0.4 });
tr(ini.tomas, PAUSAS[5].t0, 'viento', ['Sol7', 'LaDo', 'Sim', 'Mim7', 'LaS'], { m: 0.45, cu: 1 });
tr(PAUSAS[5].t1, ini.recompone, 'todo', ['Sol', 'La', 'Sim9', 'ReFa'], { m: 0.95, cu: 1 });
tr(ini.recompone, ini.recompone + 15.3, 'todo', ['Sol', 'LaDo', 'Sol7', 'LaS'], { m: 0.7, cu: 0.8 });
if (process.env.LISTA) { for (const s of T) console.log(s.t0.toFixed(2), s.t1.toFixed(2), s.n, ((60 * 4 * s.n) / (s.t1 - s.t0)).toFixed(1), s.papel); process.exit(0); }

let TOPE = 1e9; const toca = (f, t, m, o) => t < TOPE - 0.05 && f(t + hum(0.012), m, { ...o, vel: o.vel * (1 + hum(0.18)) });
T.forEach((s, q) => { if (s.t0 > FIN) return; const C = (s.t1 - s.t0) / s.n, B = C / 4, ant = T[q - 1], pega = ant && Math.abs(ant.t1 - s.t0) < 0.1; TOPE = s.t1; const pp = s.papel;
  for (let c = 0; c < s.n; c++) { const L = Math.min(1, s.n - c), t = s.t0 + c * C, ac = s.prog[c % s.prog.length], [b, ...v] = A[ac], res = 0.74 + 0.26 * Math.max(0, Math.sin((Math.PI * Math.min(s.n, c + 0.5)) / s.n)) ** 0.8, ul = c >= s.n - 1, m = s.m, cu = s.cu ?? 0.6, arr = c === 0 && !pega ? 1.6 : 1, desnudo = ['agua', 'ruedas', 'muelle', 'frenada'].includes(pp) && !s.cu;
    // cimiento: contrabajo largo, cuerda ligada y aire
    const lig = L * (ul ? C * 0.95 : C); if (c % 2 === 0 || (pp !== 'viento' && !desnudo)) I.bajo(t, Math.min(s.t1 - t, lig * (pp === 'viento' ? 1.9 : 0.94)), b, { vel: pp === 'viento' ? 0.30 : 0.42, ataque: 0.30 * arr });
    I.cuerda(t - 0.05, t + lig, pp === 'viento' ? [v[0], v[1], v[3]] : [v[0] - 12, v[1], v[2]], { vel: (pp === 'viento' ? 0.74 : desnudo ? 0.38 : 0.56) * (0.6 + 0.4 * cu) * res, ataque: 1.8 * arr, suelta: 2.5, brillo: pp === 'todo' ? 2100 : pp === 'viento' ? 1900 : 1400 });
    if (['viento', 'tema', 'todo', 'agua'].includes(pp)) I.aire(t - 0.2, t + lig, [v[0], v[2], v[3]], { vel: pp === 'viento' ? 1.0 : 0.5, soplo: pp === 'viento' ? 0.35 : 0.08 });
    // las dos voces enfrentadas: mientras una sube, la otra baja
    const espejo = (d, k, w) => { if (d >= 4 * L) return; const z = [0, 1, 3, 2][k % 4]; toca(I.vib, t + d * B, v[z], { vel: 0.42 * m * w, pan: -0.62, dur: 2.6 }); toca(I.vib, t + d * B, v[3 - z] + (z === 3 ? 12 : 0), { vel: 0.36 * m * w, pan: 0.62, dur: 2.6 }); };
    if (pp === 'tema') for (let k = 0; k < 2; k++) espejo(k * 2, k * 3, k ? 0.7 : 0.95);
    if (pp === 'linea') for (let k = 0; k < 8 * L; k++) toca(I.pul, t + (k * B) / 2, v[[0, 1, 2, 3, 3, 2, 1, 0][k]], { vel: 0.44 * m * (k ? 0.72 : 1), pan: 0, brillo: 0.35 });
    if (pp === 'boxer' || pp === 'todo') { for (let k = 0; k < 4; k++) espejo(k, k, [1, 0.72, 0.85, 0.66][k]); if (s.cu) for (let k = 0; k < 4 * L; k++) toca(I.pul, t + (k + 0.5) * B, v[[2, 1, 3, 1][k]], { vel: 0.22 * m, pan: k % 2 ? 0.25 : -0.25, brillo: 0.3 }); }
    if (pp === 'gorgoteo') { [[0, 0], [0.62, 2], [2, 1], [2.62, 3]].forEach(([d, z], k) => d < 4 * L && toca(I.pul, t + d * B, v[z] - 12, { vel: 0.52 * m * (k % 2 ? 0.74 : 1), pan: k % 2 ? 0.38 : -0.38, brillo: 0.42 })); espejo(1.38, 1, 0.42); if (s.cu) espejo(3.38, 3, 0.42); }
    if (pp === 'agua') { const N8 = [3, 2, 1, 3, 0, 2, 1, 0]; for (let k = 0; k < 8 * L; k++) { if ((k * 5 + c * 3) % 7 > 3) continue; const x = t + (k * B) / 2, n = v[N8[k]] + 12, p = ((k * 3) % 8) / 5 - 0.7, w = 0.30 * m * (k ? 0.8 : 1); toca(I.pul, x, n, { vel: w, pan: p, brillo: 0.6, send: 0.45 }); toca(I.pul, x + 0.75 * B, n, { vel: w * 0.42, pan: -p, brillo: 0.4, send: 0.55 }); toca(I.pul, x + 1.5 * B, n, { vel: w * 0.18, pan: p * 0.5, brillo: 0.3, send: 0.6 }); } if (c % 2 === 0) espejo(0, 0, 0.6); }
    if (pp === 'marchas') { const E6 = [v[0], v[1], v[2], v[3], v[1] + 12, v[2] + 12], or = c % 2 ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5]; for (let k = 0; k < 6 * L; k++) toca(I.pul, t + (k * C) / 6, E6[or[k]], { vel: 0.42 * m * (k ? 0.74 : 1), pan: -0.4 + 0.16 * k, brillo: 0.45 }); espejo(c % 2 ? 0 : 3, c % 2 ? 0 : 3, 0.5); }
    if (pp === 'ruedas') { for (let k = 0; k < 4 * L; k++) toca(I.pul, t + k * B, v[[0, 2, 1, 2][k]] - 12, { vel: 0.44 * m * (k ? 0.75 : 1), pan: -0.55, brillo: 0.35 }); for (let k = 0; k < 3 * L; k++) toca(I.vib, t + (k * C) / 3, v[[3, 1, 2][k]], { vel: 0.34 * m * (k ? 0.78 : 0.95), pan: 0.05, dur: 2.4 }); for (let k = 0; k < 2 * L; k++) toca(I.vib, t + k * 2 * B, v[k ? 1 : 2] + 12, { vel: 0.20 * m, pan: 0.58, dur: 3 }); }
    if (pp === 'muelle') [0, 2].forEach((d0, j) => { if (d0 >= 4 * L) return; toca(I.vib, t + d0 * B, v[j ? 2 : 3], { vel: 0.40 * m, pan: j ? 0.35 : -0.35, dur: 2.8 }); [0.70, 1.18, 1.52, 1.76].forEach((d, k) => toca(I.pul, t + (d0 + d) * B, v[[1, 2, 1, 2][k]], { vel: 0.40 * m * 0.62 ** k, pan: (j ? 0.35 : -0.35) * (1 - 0.3 * k), brillo: 0.4 })); });
    if (pp === 'frenada') [0, 0.55, 1.2, 2.0, 3.0].forEach((d, k) => { if (d >= 4 * L) return; toca(I.pul, t + d * B, v[[3, 2, 1, 0, 0][k]] - (k === 4 ? 12 : 0), { vel: 0.44 * m * (1 - 0.12 * k), pan: [-0.45, 0.2, 0.45, -0.2, 0][k], brillo: 0.42 }); if (k === 0 || k === 3) toca(I.vib, t + d * B, v[k ? 1 : 2], { vel: 0.28 * m, pan: k ? -0.5 : 0.5, dur: 3 }); });
    if (pp === 'viento') { if (c % 2 === 0) espejo(0, 0, 0.9); toca(I.fieltro, t + B, v[3], { vel: 0.24, dur: 4, pan: 0.2 }); toca(I.fieltro, t + 2.5 * B, v[2], { vel: 0.17, dur: 4, pan: -0.2 }); }
    if (pp === 'todo') I.cuerda(t - 0.05, t + lig, [v[3], b + 12], { vel: 0.42, ataque: 1.6, suelta: 2.2, brillo: 2000 });
    // piano: canta el tema; en los demás capítulos solo contesta de vez en cuando
    const canta = pp === 'tema' || pp === 'todo' || (['boxer', 'marchas', 'ruedas', 'gorgoteo'].includes(pp) && c % 4 >= 2) || (['frenada', 'muelle', 'agua'].includes(pp) && c % 4 === 3);
    if (canta) for (const [d, n, l] of FRASE[ac]) if (d < 4 * L) I.fieltro(t + d * B + 0.015 + hum(0.01), n - (pp === 'frenada' ? 12 : 0), { vel: (pp === 'todo' ? 0.42 : pp === 'tema' ? 0.37 : 0.23) * res * (d ? 0.92 : 1) * (1 + hum(0.1)), dur: Math.min(5, l * B + 1.6), pan: 0.1 });
  }
  // al empezar cada capítulo crece la cuerda un instante, nada más
  if (q && (!ant || ant.papel !== pp || !pega) && pp !== 'tema') { const [b, ...v] = A[s.prog[0]]; I.cuerda(s.t0 - 0.1, s.t0 + 3.6, [b + 12, v[0], v[2]], { vel: 0.38, ataque: 0.9, suelta: 2.6, brillo: 1450 }); }
});
// Presentación: el logotipo aparece sobre Re mayor con novena, con las dos voces abriéndose, y el tema recoge el título
I.cuerda(0.02, 6.6, [38, 50, 57, 62, 64], { vel: 0.58, ataque: 1.4, suelta: 2.2, brillo: 1500 }); I.aire(0, 6.8, [57, 62, 69], { vel: 0.7, ataque: 1.5 }); I.bajo(0.05, 5.9, 38, { vel: 0.44, ataque: 0.7 });
[[0.12, 62, 66], [0.62, 57, 69], [1.12, 54, 74], [2.9, 57, 69], [4.4, 59, 66]].forEach(([t, a, b], i) => { I.vib(t, a, { vel: 0.34 - 0.02 * i, pan: -0.62, dur: 4 }); I.vib(t, b, { vel: 0.30 - 0.02 * i, pan: 0.62, dur: 4 }); }); [[0.10, 38, 0.36], [1.9, 69, 0.26], [3.4, 66, 0.24], [4.9, 64, 0.22]].forEach(([t, m, v]) => I.fieltro(t, m, { vel: v, dur: 4.5, pan: 0.05 }));
// Última nota: se apaga con el coche alejándose
{ const t = T.at(-1).t1; I.cuerda(t - 0.4, DURACION - 0.6, [50, 57, 62, 66], { vel: 0.42, ataque: 1.0, suelta: 1.4, brillo: 1500 }); if (process.env.HASTA == null) { }
}
const res = S.render(path.join(root, 'out', process.env.HASTA ? 'tmp/musica-prueba.wav' : 'musica.wav')); console.log('música ->', res.file, `pico previo ${res.peakIn.toFixed(1)} dBFS`, Object.fromEntries(Object.entries(J.E).map(([k, e]) => [k, (10 * Math.log10(e / S.N)).toFixed(1)])));
