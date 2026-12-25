// Música del documental «La ingeniería detrás del Volkswagen Polo R»: tranquila, en Fa sostenido menor, a unos 65 BPM.
// Distinta de las anteriores (Xsara: arpa en Re dórico; Sainz y Moya: campana y piano en Si bemol; Focus: Do menor; Celica: Sol menor;
// Lancia y la FIA: pizzicato en La menor; Delta S4: cuerdas y piano en Mi menor…). La idea sale del propio motor: un acorde de cuatro notas,
// una por cilindro, tocado siempre en el orden de encendido 1‑3‑4‑2 por una marimba grave. Cada capítulo lo mueve como la pieza que se explica:
//   carrocería: puntos de soldadura sobre un acorde quieto · motor: ciclos completos · transmisión: dos ruedas que giran a distinto ritmo ·
//   suspensión: un rebote que se amortigua · frenos: un compás que se frena · aerodinámica: solo aire y cuerda · final: todo junto, en La mayor.
// Escrita sobre la imagen: cada capítulo empieza en el primer tiempo de un compás, y el tempo se ajusta unas décimas para que cuadre.
// Sin percusión ni golpes graves. Síntesis propia y determinista.
import path from 'node:path'; import { createStudio } from '../../musica/synth.mjs'; import { instrumentos } from './instrumentos.mjs';
import { DURACION, V, P, pausa } from '../src/linea.js'; import { PLANOS } from '../src/planos/index.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), FIN = +(process.env.HASTA ?? DURACION), S = createStudio(FIN, { pump: 0, room: 0.9, gains: { verb: 0.62 } }), J = instrumentos(S);
// Equilibrio de la orquesta: mandan la marimba y el piano; el bajo y la cuerda solo sostienen
const G = { marimba: 1.75, fieltro: 1.55, cuerda: 0.62, bajo: 0.34, aire: 0.55 }, I = { marimba: (t, m, o) => J.marimba(t, m, { ...o, vel: o.vel * G.marimba }), fieltro: (t, m, o) => J.fieltro(t, m, { ...o, vel: o.vel * G.fieltro }), cuerda: (a, b, n, o) => J.cuerda(a, b, n, { ...o, vel: o.vel * G.cuerda }), bajo: (t, d, m, o) => J.bajo(t, d, m, { ...o, vel: o.vel * G.bajo }), aire: (a, b, n, o) => J.aire(a, b, n, { ...o, vel: o.vel * G.aire }) };
const ini = Object.fromEntries(PLANOS.map((p) => [p.id, p.ini]));

// Acordes: [bajo, cilindro 1, 2, 3, 4] de grave a agudo
const A = { Fam: [42, 61, 66, 69, 73], Fam7: [42, 61, 64, 69, 76], Re: [38, 62, 66, 69, 73], La: [45, 61, 64, 69, 73], LaC: [37, 61, 64, 69, 76], Mi: [40, 59, 64, 68, 71], MiG: [44, 59, 64, 68, 76], Sim: [35, 62, 66, 69, 74], Dom: [37, 59, 64, 68, 73], DoS: [37, 61, 66, 68, 73], DoM: [37, 61, 65, 68, 73], ReA: [38, 57, 66, 69, 76], MiS: [40, 59, 64, 69, 71] };
const ORDEN = [0, 2, 3, 1]; // cilindros 1‑3‑4‑2
const rn = S.rng(20132016), hum = (x) => (rn() - 0.5) * x; // dedos humanos: unas milésimas y un poco de peso

// Tramos: [desde, hasta, papel, progresión]. Los límites son cortes de imagen. Caben compases enteros, o enteros y medio: con ese medio compás el tempo no se mueve de 64‑67.
const T = []; const tr = (t0, t1, papel, prog, o = {}) => T.push({ t0, t1, n: Math.max(1, Math.round((2 * (t1 - t0)) / 3.636) / 2), papel, prog, ...o });
tr(V(2), ini.heroe, 'tema', ['Re', 'Mi', 'Fam7', 'LaC'], { mar: 0.55 });
tr(ini.heroe, pausa(15).t0, 'medida', ['Fam', 'Re', 'Sim', 'DoS', 'Fam', 'Re', 'Sim', 'DoM', 'Fam', 'Re'], { mar: 0.8 });
tr(pausa(15).t1, V(21), 'puntos', ['Fam', 'LaC', 'Re', 'Mi'], { mar: 0.7 });
tr(V(21), ini.vano, 'puntos', ['Sim', 'Re', 'LaC', 'Mi'], { mar: 0.8, cu: 1 });
tr(ini.vano, ini.brida, 'motor', ['Fam', 'MiG', 'La', 'Re'], { mar: 0.9 });
tr(ini.brida, ini.rivales, 'motor', ['Sim', 'Fam', 'Re', 'DoS'], { mar: 0.75, cu: 1 });
tr(ini.rivales, ini.antilag, 'motor', ['La', 'MiG', 'Fam7', 'Re'], { mar: 0.95 });
tr(ini.antilag, ini.refrigeracion, 'motor', ['Sim', 'Dom', 'Re', 'Mi'], { mar: 1.0, cu: 1 });
tr(ini.refrigeracion, pausa(56).t0, 'tema', ['Re', 'Mi', 'Dom', 'Fam7'], { mar: 0.6 });
tr(pausa(56).t1, ini.radiografia, 'ruedas', ['Fam', 'Dom', 'Re', 'LaC'], { mar: 0.85 });
tr(ini.radiografia, V(73) - 0.12, 'ruedas', ['Sim', 'Fam', 'DoS', 'DoM'], { mar: 0.8, cu: 1 });
tr(V(73) - 0.12, pausa(76).t0, 'tema', ['Re', 'Mi', 'Fam7', 'MiG'], { mar: 0.6 });
tr(pausa(76).t1, pausa(85).t0, 'rebote', ['La', 'Re', 'Fam7', 'Mi'], { mar: 0.9 });
tr(ini.masa - 4 * 3.636, ini.masa, 'rebote', ['Re', 'Mi', 'Fam7', 'Mi'], { mar: 0.8 }); // entra a mitad de la vuelta de la pausa
tr(ini.masa, ini.carbono, 'frenada', ['Sim', 'Re', 'Fam', 'DoS'], { mar: 0.9 });
tr(ini.carbono, pausa(106).t0, 'viento', ['Re', 'Mi', 'Dom', 'Fam7'], { mar: 0.35 });
tr(V(106), V(110), 'tema', ['La', 'Sim', 'Re', 'Mi'], { mar: 0.6 });
tr(V(110), ini.montaje, 'viento', ['Fam', 'Re', 'Sim'], { mar: 0.3 });
tr(ini.montaje, ini.montaje + 5 * 3.636, 'todo', ['Re', 'LaC', 'Mi', 'Fam7', 'Re'], { mar: 1.0, cu: 1 }); // el último compás lo tapa el coche
tr(pausa(117).t1, pausa(117).t1 + 4 * 3.636, 'todo', ['Re', 'LaC', 'Mi', 'DoS'], { mar: 0.7, cu: 0.8 });

if (process.env.LISTA) { for (const s of T) console.log(s.t0.toFixed(2), s.t1.toFixed(2), s.n, ((60 * 4 * s.n) / (s.t1 - s.t0)).toFixed(1), s.papel); process.exit(0); }
// Tema: una frase de cuatro compases que cabe en cualquier acorde de la progresión [tiempo, nota, duración en tiempos]
const FRASE = { Re: [[0, 69, 1], [1, 78, 3]], Mi: [[0, 76, 3], [3, 71, 1]], Fam7: [[0, 73, 3], [3, 69, 1]], LaC: [[0, 71, 2], [2, 73, 2]], Fam: [[0, 73, 3], [3, 69, 1]], La: [[0, 73, 2], [2, 76, 2]], MiG: [[0, 71, 3], [3, 68, 1]], Sim: [[0, 74, 3], [3, 73, 1]], Dom: [[0, 71, 2], [2, 68, 2]], DoS: [[0, 73, 3], [3, 73, 1]], DoM: [[0, 73, 4]] };
let TOPE = 1e9; const gira = (t, ch, o) => t < TOPE - 0.05 && I.marimba(t + hum(0.012), ch, { ...o, vel: o.vel * (1 + hum(0.18)) });

T.forEach((s, q) => { if (s.t0 > FIN) return;
  const C = (s.t1 - s.t0) / s.n, B = C / 4, ant = T[q - 1], pega = ant && Math.abs(ant.t1 - s.t0) < 0.1; TOPE = s.t1;
  for (let c = 0; c < s.n; c++) { const L = Math.min(1, s.n - c);
    const t = s.t0 + c * C, [b, ...cil] = A[s.prog[c % s.prog.length]], res = 0.74 + 0.26 * Math.max(0, Math.sin((Math.PI * Math.min(s.n, c + 0.5)) / s.n)) ** 0.8, desnudo = ['puntos', 'ruedas', 'rebote', 'frenada'].includes(s.papel) && !s.cu, ul = c >= s.n - 1, m = s.mar, cu = s.cu ?? 0.6, arr = c === 0 && !pega ? 1.6 : 1;
    // cimiento: contrabajo largo, cuerda ligada y aire
    const lig = L * (ul ? C * 0.95 : C);
    if (c % 2 === 0 || (s.papel !== 'viento' && !desnudo)) I.bajo(t, Math.min(s.t1 - t, lig * (s.papel === 'viento' ? 1.9 : 0.94)), b, { vel: s.papel === 'viento' ? 0.30 : 0.42, ataque: 0.30 * arr });
    I.cuerda(t - 0.05, t + lig, s.papel === 'viento' ? [cil[0], cil[1], cil[3]] : [cil[0] - 12, cil[1], cil[2]], { vel: (s.papel === 'viento' ? 0.74 : desnudo ? 0.40 : 0.58) * (0.6 + 0.4 * cu) * res, ataque: 1.7 * arr, suelta: 2.4, brillo: s.papel === 'todo' ? 2100 : s.papel === 'viento' ? 1900 : 1450 });
    if (s.papel === 'viento' || s.papel === 'tema' || s.papel === 'todo') I.aire(t - 0.2, t + lig, [cil[0], cil[2], cil[3]], { vel: s.papel === 'viento' ? 1.0 : 0.55, soplo: s.papel === 'viento' ? 0.35 : 0.08 });
    // marimba: el orden de encendido
    const toca = (k, dt, v, o = 0) => gira(t + dt, cil[ORDEN[k % 4]] - 12 + o, { vel: 0.62 * m * v, pan: [-0.42, 0.14, 0.42, -0.14][k % 4] });
    if (s.papel === 'tema') { for (let k = 0; k < 4; k++) toca(k, k * B, k ? 0.72 : 0.95); }
    if (s.papel === 'medida') { for (let k = 0; k < 4; k++) toca(k, k * B, k ? 0.8 : 1); if (c >= s.n / 2) for (let k = 0; k < 4; k++) toca(k, (k + 0.5) * B, 0.34, 12); }
    if (s.papel === 'puntos') { for (let k = 0; k < 6; k++) gira(t + (k * C) / 6, cil[k % 2 ? 1 : 0], { vel: 0.46 * m * (k ? 0.62 : 0.9), pan: k % 2 ? 0.3 : -0.3 }); if (c % 2 && L === 1) I.fieltro(t + 2 * B, cil[3], { vel: 0.34, dur: 3.4, pan: 0.1 }); }
    if (s.papel === 'motor') { for (let k = 0; k < 8; k++) toca(k, (k * B) / 2, k === 0 ? 1 : k < 4 ? 0.66 : 0.46); }
    if (s.papel === 'ruedas') { for (let k = 0; k < 4; k++) gira(t + k * B, cil[ORDEN[k]] - 12, { vel: 0.60 * m * (k ? 0.75 : 1), pan: -0.55 }); for (let k = 0; k < 3; k++) gira(t + (k * C) / 3, cil[[3, 1, 2][k]], { vel: 0.42 * m * (k ? 0.75 : 0.9), pan: 0.55 }); }
    if (s.papel === 'rebote') { const n = cil[c % 2 ? 2 : 3]; [0, 1.35, 2.25, 2.85, 3.22].forEach((d, k) => gira(t + d * B, n - (k ? 0 : 12), { vel: 0.66 * m * 0.62 ** k, pan: -0.3 + 0.15 * k })); if (c % 2 === 0) I.fieltro(t + 0.02, cil[1], { vel: 0.30, dur: 4.2, pan: -0.15 }); }
    if (s.papel === 'frenada') { [0, 0.55, 1.2, 2.0, 3.0].forEach((d, k) => gira(t + d * B, cil[[0, 2, 3, 1, 0][k]] - 12, { vel: 0.62 * m * (1 - 0.13 * k), pan: [-0.4, 0.14, 0.4, -0.14, 0][k] })); }
    if (s.papel === 'viento') { if (c % 2 === 0) gira(t, cil[0] - 12, { vel: 0.5 * m }); I.fieltro(t + 1 * B, cil[3], { vel: 0.24, dur: 4, pan: 0.2 }); I.fieltro(t + 2.5 * B, cil[2], { vel: 0.17, dur: 4, pan: -0.2 }); }
    if (s.papel === 'todo') { for (let k = 0; k < 8; k++) toca(k, (k * B) / 2, k === 0 ? 0.95 : k < 4 ? 0.62 : 0.42); I.cuerda(t - 0.05, t + lig, [cil[3], b + 12], { vel: 0.42, ataque: 1.6, suelta: 2.2, brillo: 2000 }); }
    // piano: el tema; en los demás capítulos solo contesta de vez en cuando
    const fr = FRASE[s.prog[c % s.prog.length]] ?? FRASE.Fam; const canta = s.papel === 'tema' || s.papel === 'todo' || (['motor', 'medida', 'ruedas'].includes(s.papel) && c % 4 >= 2 && c >= 2) || (s.papel === 'frenada' && c % 4 === 3);
    if (canta) for (const [d, n, l] of fr) if (d < 4 * L) I.fieltro(t + d * B + 0.015 + hum(0.01), n - (s.papel === 'frenada' ? 12 : 0), { vel: (s.papel === 'todo' ? 0.42 : s.papel === 'tema' ? 0.36 : 0.24) * res * (d ? 0.92 : 1) * (1 + hum(0.1)), dur: Math.min(5, l * B + 1.6), pan: 0.12 });
  }
  // al empezar cada capítulo crece la cuerda un instante, nada más
  if (q && ['puntos', 'motor', 'ruedas', 'rebote', 'frenada', 'viento'].includes(s.papel) && (!ant || ant.papel !== s.papel || !pega)) { const [b, ...c] = A[s.prog[0]]; I.cuerda(s.t0 - 0.1, s.t0 + 3.6, [b + 12, c[0], c[2]], { vel: 0.42, ataque: 0.9, suelta: 2.6, brillo: 1500 }); }
});
// Presentación: el logotipo aparece sobre La mayor con novena y el título lo recoge el tema en la primera cláusula
I.cuerda(0.02, 6.9, [45, 52, 57, 61, 64], { vel: 0.60, ataque: 1.5, suelta: 2.2, brillo: 1500 }); I.aire(0, 7.2, [57, 64, 71], { vel: 0.7, ataque: 1.6 }); I.bajo(0.05, 6.4, 45, { vel: 0.45, ataque: 0.7 });
[[0.12, 45, 0.42], [0.16, 57, 0.30], [0.22, 64, 0.34], [1.02, 69, 0.26], [1.92, 73, 0.30], [2.82, 71, 0.26], [4.55, 76, 0.30], [5.45, 73, 0.22], [6.35, 71, 0.22]].forEach(([t, m, v]) => I.fieltro(t, m, { vel: v, dur: 4.5, pan: 0.05 }));
// Última nota: se apaga con el cartel final
{ const t = T.at(-1).t1; I.cuerda(t, DURACION - 1.0, [45, 57, 61, 64, 69], { vel: 0.5, ataque: 1.2, suelta: 1.6, brillo: 1500 }); [[0, 45, 0.36], [0.05, 57, 0.26], [0.10, 64, 0.28], [0.55, 69, 0.24], [1.0, 73, 0.24]].forEach(([d, m, v]) => I.fieltro(t + d, m, { vel: v, dur: 4.5 })); }
const res = S.render(path.join(root, 'out', process.env.HASTA ? 'tmp/musica-prueba.wav' : 'musica.wav')); console.log('música ->', res.file, `pico previo ${res.peakIn.toFixed(1)} dBFS`, Object.fromEntries(Object.entries(J.E).map(([k, e]) => [k, (10 * Math.log10(e / S.N)).toFixed(1)])));
