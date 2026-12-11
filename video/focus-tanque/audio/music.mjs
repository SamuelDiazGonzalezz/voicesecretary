// Música del documental «El tanque secreto que Ford escondió en el Focus RS»: tranquila, de documental, en Do menor a 80 BPM.
// Segunda versión, más tranquila a petición del cliente: bajo de una nota larga por compás, campanita y piano más
// escasos y suaves, sin golpes graves en los cambios de capítulo y barridos más discretos.
// Distinta de las anteriores (Celica: tic-tac de relojería en Sol menor; Lancia: pizzicato de intriga en La menor;
// aerotérmica: «respiración» en Fa mayor; neumáticos, centralitas, frenos, cajas…). Aquí el motivo es la carga y la descarga
// del depósito: una campanita que sube nota a nota (se llena) y baja de golpe (se vacía), sobre un pulso grave suave en
// corcheas con puntillo, como una válvula, y cuerdas cálidas. En el debate de la FIA se oscurece; el cierre se abre a Mi bemol.
// Sintetizado desde cero y determinista.
import path from 'node:path';
import { createStudio } from '../../musica/synth.mjs';
import { DURATION, SECTIONS, V, cut } from '../src/timeline.js';
import { SHOT_TRANS } from '../src/scenes.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const S = createStudio(DURATION, { pump: 0, room: 0.88 });
const BEAT = 60 / 80, BAR = 4 * BEAT;
const at = (i, d = 0) => V(i) + d;

const C = {
  Cm: [36, [55, 60, 63, 67]], Ab: [32, [56, 60, 63, 68]], Eb: [39, [55, 58, 63, 67]], Bb: [34, [58, 62, 65, 70]],
  Fm: [41, [56, 60, 65, 68]], G: [31, [55, 59, 62, 67]], Gm: [31, [55, 58, 62, 67]],
};
const PROG = { calm: ['Cm', 'Ab', 'Eb', 'Bb'], tech: ['Cm', 'Fm', 'G', 'Cm'], dark: ['Fm', 'Cm', 'Ab', 'G'], lift: ['Ab', 'Eb', 'Bb', 'Eb'] };
const ROLE = { ident: 'calm', open: 'calm', als: 'tech', tank: 'tech', stage: 'tech', debate: 'dark', ban: 'dark', outro: 'lift' };
const secAt = (t) => { let s = SECTIONS[0]; for (const x of SECTIONS) if (t + 1e-6 >= x.start) s = x; return s; };
const END = cut(63) + 15;

for (let bar = 0; bar * BAR < END; bar++) {
  const tb = bar * BAR;
  if (tb < 3) continue;
  const role = ROLE[secAt(tb + 1e-3).name];
  const pr = PROG[role];
  const [r, ch] = C[pr[bar % pr.length]];
  S.pad(tb, tb + BAR, ch.slice(0, 3).map((n) => n + 12), { cutoff: role === 'lift' ? 1600 : role === 'dark' ? 850 : 1100, vel: 0.32, attack: 2.4, release: 2.6 });
  // Bajo: una sola nota larga y suave por compás (la versión anterior pulsaba en corcheas y quedaba nerviosa).
  S.bassNote(tb, BAR * 0.9, r, { cutoff: 150, env: 0.1, drive: 0.2, vel: 0.108 });
  if (bar % 2 === 0) S.strings(tb, tb + BAR * 2, [r + 12, ch[1]], { vel: 0.26, attack: 3.0, cutoff: 1100, release: 3.0 });
  // Carga (sube) en compases pares, descarga (baja de golpe) en impares.
  if (role !== 'dark') {
    if (bar % 2 === 0) [0, 1, 2, 3].forEach((k) => S.bell(tb + k * BEAT, ch[k] + 24, { vel: 0.022 + 0.006 * k, dur: 1.6, pan: -0.3 + 0.2 * k, ratio: 3.5, index: 1.0 }));
    else { S.bell(tb, ch[3] + 24, { vel: 0.035, dur: 1.2, pan: 0.3, ratio: 3.5, index: 1.2 }); S.bell(tb + BEAT * 0.25, ch[0] + 24, { vel: 0.025, dur: 2.2, pan: -0.3, ratio: 3.5, index: 1.0 }); }
  }
  if (bar % 2 === 1) S.piano(tb + BEAT * 2, ch[2] + 12, { vel: 0.11, dur: 3.2, pan: 0.2 });
  if (role === 'lift') S.strings(tb, tb + BAR, [...ch.slice(0, 3), r + 24], { vel: 0.38, attack: 2.0, cutoff: 1600, release: 2.6 });
}

// Cambios de capítulo: crecimiento suave, sin golpes.
for (const name of ['als', 'tank', 'stage', 'debate', 'ban', 'outro']) {
  const t0 = SECTIONS.find((x) => x.name === name).start;
  S.reverseCymbal(t0, 1.6, 0.1);
  S.strings(t0, t0 + 4, [36, 48, 55, 60, 63], { vel: 0.3, attack: 1.4, cutoff: 1200, release: 2.6 });
}
// Entrada del logotipo y cierre.
S.strings(0.05, 5.2, [36, 48, 55, 60, 63, 67], { vel: 0.55, attack: 1.0, release: 2.2 });
S.piano(0.1, 36, { vel: 0.45, dur: 3.5 }); S.piano(0.12, 63, { vel: 0.3, dur: 3.5 }); S.piano(0.14, 67, { vel: 0.26, dur: 3.5 });
S.strings(cut(63), cut(63) + 15, [39, 51, 58, 63, 67, 70], { vel: 0.6, attack: 1.6, release: 3.5 });
S.piano(cut(63), 39, { vel: 0.45, dur: 6 }); S.piano(cut(63) + 0.1, 58, { vel: 0.32, dur: 6 }); S.piano(cut(63) + 0.2, 67, { vel: 0.32, dur: 6 });

// Transiciones: barridos discretos.
for (const [t, type] of SHOT_TRANS) {
  if (t < 1) continue;
  if (type === 'wipe') S.whoosh(t - 0.3, 0.6, { vel: 0.192 });
  if (type === 'whip' || type === 'whipV') S.whoosh(t - 0.2, 0.42, { f0: 500, f1: 6000, peak: 0.5, vel: 0.168 });
  if (type === 'slices') S.whoosh(t - 0.22, 0.5, { from: 0.6, to: -0.6, vel: 0.144 });
  if (type === 'cube' || type === 'cubeV' || type === 'fly') S.whoosh(t - 0.24, 0.48, { from: 0.6, to: -0.6, f0: 300, f1: 4200, peak: 0.55, vel: 0.168 });
}

// Diseño sonoro sincronizado con los dibujos.
S.riser(at(3, 0.6), at(3, 2.0), 0.14);                                            // se ilumina el depósito
for (let i = 0; i < 2; i++) S.tick(at(8, 0.7 + i * 1.3), 0.35, 1800);            // tachados
S.whoosh(at(14, 0.2), 2.0, { f0: 300, f1: 1800, peak: 0.5, vel: 0.096 });          // la turbina sigue soplando
S.tick(at(25, 0.4), 0.6, 2600);                                                   // la válvula se abre
S.whoosh(at(27, 0.5), 3.0, { f0: 200, f1: 1200, peak: 0.6, vel: 0.084 });          // el depósito se llena
S.whoosh(cut(28) + 0.6, 1.4, { f0: 2000, f1: 400, peak: 0.3, vel: 0.12 });         // descarga
S.tom(cut(52) + 1.2, 60, 0.2);                                                     // prohibido
for (let i = 0; i < 5; i++) S.tick(at(54, 0.6) + i * 0.5, 0.3, 2000);            // tanques que se multiplican
S.tick(at(64, 0.5), 0.8, 1400); S.tick(at(64, 0.52), 0.5, 2600);                // botón del canal

const res = S.render(path.join(root, 'out', 'music.wav'));
console.log('music ->', res.file, `pico previo ${res.peakIn.toFixed(1)} dBFS`);
