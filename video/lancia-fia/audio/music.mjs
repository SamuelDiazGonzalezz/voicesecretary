// Música del documental «Cómo Lancia engañó a la FIA en el Grupo B»: tranquila, de documental, en La menor a 84 BPM.
// Distinta de las anteriores (aerotérmica: «respiración» en Fa mayor; neumáticos: tresillos de piano en Re mayor;
// centralitas: «latido de datos» en Si menor; frenos: cuerdas pulsadas en Mi menor; cajas: arpegios). Aquí el motivo es
// una «intriga de despacho»: un pizzicato discreto en corcheas (la picaresca) que pregunta y responde con el piano,
// sobre cuerdas graves y un pad cálido. En el recuento de los 200 coches el pizzicato camina con el bajo, como una
// persecución en voz baja; en 1983 y en el cierre las cuerdas se abren a La mayor.
// Sintetizado desde cero y determinista.
import path from 'node:path';
import { createStudio } from '../../musica/synth.mjs';
import { DURATION, SECTIONS, V, cut } from '../src/timeline.js';
import { SHOT_TRANS } from '../src/scenes.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const S = createStudio(DURATION, { pump: 0, room: 0.85 });
const BEAT = 60 / 84, BAR = 4 * BEAT;
const at = (i, d = 0) => V(i) + d;

// [bajo, acorde]
const C = {
  Am: [33, [57, 60, 64, 69]], F: [29, [57, 60, 65, 69]], C: [36, [55, 60, 64, 67]], G: [31, [55, 59, 62, 67]],
  Dm: [38, [57, 62, 65, 69]], E: [40, [56, 59, 64, 68]], A: [33, [57, 61, 64, 69]], D: [38, [57, 62, 66, 69]],
};
const PROG = { calm: ['Am', 'F', 'C', 'G'], tech: ['Dm', 'Am', 'E', 'Am'], caper: ['Am', 'Dm', 'E', 'Am'], dark: ['Am', 'F', 'Dm', 'E'], lift: ['F', 'C', 'G', 'A'] };
const ROLE = { ident: 'calm', open: 'calm', bet: 'calm', chassis: 'tech', engine: 'tech', numbers: 'tech', heist: 'caper', grey: 'dark', title: 'lift', outro: 'lift' };
const secAt = (t) => { let s = SECTIONS[0]; for (const x of SECTIONS) if (t + 1e-6 >= x.start) s = x; return s; };
const END = cut(107) + 14;
// Motivo de intriga: pregunta (sube) y respuesta (baja), en corcheas, con silencios.
const ASK = [[0, 2], [0.5, 3], [1.5, 2], [2, 1]];
const ANSWER = [[0, 3], [1, 2], [1.5, 1], [2.5, 0]];

for (let bar = 0; bar * BAR < END; bar++) {
  const tb = bar * BAR;
  if (tb < 1.2) continue;
  const role = ROLE[secAt(tb + 1e-3).name];
  const pr = PROG[role];
  const [r, ch] = C[pr[bar % pr.length]];
  S.pad(tb, tb + BAR, ch.slice(0, 3).map((n) => n + 12), { cutoff: role === 'lift' ? 2100 : role === 'dark' ? 1000 : 1300, vel: 0.38, attack: 1.8, release: 2.0 });
  S.bassNote(tb, BAR - 0.25, r, { cutoff: 170, env: 0.3, drive: 0.8, vel: 0.42 });
  // Cuerdas graves cada dos compases.
  if (bar % 2 === 0) S.strings(tb, tb + BAR * 2, [r + 12, ch[1]], { vel: role === 'dark' ? 0.4 : 0.32, attack: 2.4, cutoff: 1300, release: 2.4 });
  // Pizzicato: pregunta en compases pares, respuesta en impares (más presente en el recuento).
  if (role !== 'lift' || bar % 2 === 0) {
    const fig = bar % 2 === 0 ? ASK : ANSWER;
    const v = role === 'caper' ? 0.5 : role === 'calm' ? 0.3 : 0.36;
    for (const [b, k] of fig) S.pluck(tb + b * BEAT, ch[k] + 12, { vel: v, pan: k % 2 ? 0.35 : -0.3, bright: 0.55 });
  }
  // En el recuento, el bajo camina en negras pizzicato.
  if (role === 'caper') for (let k = 0; k < 4; k++) S.pluck(tb + k * BEAT, r + 12 + [0, 3, 7, 5][k], { vel: 0.34, pan: -0.1, bright: 0.35 });
  // Piano: una nota larga que contesta al final del compás.
  S.piano(tb + BEAT * 3, ch[3] + (bar % 2 ? 12 : 0), { vel: role === 'dark' ? 0.12 : 0.16, dur: 2.4, pan: 0.25 });
  if (role === 'tech' && bar % 2 === 1) S.bell(tb + BEAT * 2.5, ch[2] + 24, { vel: 0.06, dur: 3.5, pan: -0.3, ratio: 3, index: 0.7 });
  if (role === 'lift') S.strings(tb, tb + BAR, [...ch.slice(0, 3), r + 24], { vel: 0.62, attack: 1.4, cutoff: 2100, release: 2 });
}

// Cambios de capítulo: crecimiento suave, sin golpes.
for (const name of ['bet', 'chassis', 'engine', 'numbers', 'heist', 'grey', 'title', 'outro']) {
  const t0 = SECTIONS.find((x) => x.name === name).start;
  S.reverseCymbal(t0, 1.6, 0.24);
  S.subDrop(t0, 2.2, 0.3);
  S.strings(t0, t0 + 4, [45, 57, 60, 64], { vel: 0.45, attack: 0.8, cutoff: 1400, release: 2 });
}
// Entrada del logotipo y cierre.
S.strings(0.05, 4.2, [45, 57, 60, 64, 69], { vel: 0.8, attack: 0.6, release: 1.8 });
S.piano(0.1, 45, { vel: 0.65, dur: 3 }); S.piano(0.12, 64, { vel: 0.42, dur: 3 }); S.piano(0.14, 69, { vel: 0.38, dur: 3 });
S.strings(cut(107), cut(107) + 14, [45, 57, 61, 64, 69, 73], { vel: 0.95, attack: 1.0, release: 3 });
S.piano(cut(107), 45, { vel: 0.7, dur: 6 }); S.piano(cut(107) + 0.1, 61, { vel: 0.5, dur: 6 }); S.piano(cut(107) + 0.2, 69, { vel: 0.5, dur: 6 });

// Transiciones: barridos discretos.
for (const [t, type] of SHOT_TRANS) {
  if (t < 1) continue;
  if (type === 'wipe') S.whoosh(t - 0.3, 0.6, { vel: 0.32 });
  if (type === 'whip' || type === 'whipV') S.whoosh(t - 0.2, 0.42, { f0: 500, f1: 6000, peak: 0.5, vel: 0.28 });
  if (type === 'slices') S.whoosh(t - 0.22, 0.5, { from: 0.6, to: -0.6, vel: 0.24 });
  if (type === 'cube' || type === 'cubeV' || type === 'fly') S.whoosh(t - 0.24, 0.48, { from: 0.6, to: -0.6, f0: 300, f1: 4200, peak: 0.55, vel: 0.28 });
}

// Diseño sonoro sincronizado con los dibujos.
// Soldaduras de los subchasis (cada tubo que se cierra).
{
  const s0 = cut(34), aR = s0 + 0.5, bR = at(35, 4.0), aF = s0 + 1.0, bF = at(35, 4.6);
  for (let i = 0; i < 16; i++) S.tick(aR + (bR - aR) * (1 + 0.85 * i) / 16, 0.35, 5200);
  for (let i = 0; i < 15; i++) S.tick(aF + (bF - aF) * (1 + 0.85 * i) / 15, 0.3, 4400);
}
S.whoosh(cut(33) + 1.0, 1.6, { f0: 200, f1: 1600, peak: 0.4, vel: 0.22 });      // se separan delante y detrás
S.tom(at(33, 2.0) + 1.3, 80, 0.35);                                              // caen
S.whoosh(cut(39) + 1.0, 1.8, { f0: 300, f1: 2400, peak: 0.5, vel: 0.2 });       // la cáscara se levanta
for (let i = 0; i < 4; i++) S.tom(at(46, 2.2) + i * 0.55 + 0.42, 90, 0.45);      // lastre sobre la báscula
S.riser(at(51, 1.3), at(51, 2.7), 0.16);                                         // 2.793 cc
S.tick(at(52, 3.4), 0.6, 2600);                                                   // margen de 7 cc
S.impact(at(76, 0.6), 0.32); S.tom(at(76, 0.6), 70, 0.5);                       // sello «homologado»
for (let k = 0; k < 4; k++) for (let i = 0; i < 3; i++) S.tick(cut(73) + 0.4 + i * 0.18 + k * 1.1, 0.25, 1800); // matrículas
S.whoosh(cut(86) + 0.8, 3.2, { f0: 2000, f1: 7000, peak: 0.3, vel: 0.1 });      // niebla de agua
S.piano(at(95, 4.6), 33, { vel: 0.6, dur: 5 }); S.subDrop(at(95, 4.6), 2.4, 0.4); // 1983
S.tick(at(108, 0.5), 0.8, 1400); S.tick(at(108, 0.52), 0.5, 2600);             // botón del canal

const res = S.render(path.join(root, 'out', 'music.wav'));
console.log('music ->', res.file, `pico previo ${res.peakIn.toFixed(1)} dBFS`);
