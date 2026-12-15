// Música del documental «El secreto hidráulico oculto bajo el invencible Citroën Xsara WRC»: tranquila, de documental,
// en Re dórico a 72 BPM. Distinta de las anteriores (Focus: carga y descarga en Do menor; Celica: tic-tac en Sol menor;
// Lancia: pizzicato en La menor; aerotérmica: «respiración» en Fa mayor…). Aquí el motivo es el fluido: un arpegio de
// arpa que sube y baja como una ola en seis notas por compás, sin acentos, sobre un pad cálido, un bajo de nota larga y
// cuerdas lentas. En la historia de la prohibición y en el reglamento se oscurece; el cierre se abre a Fa mayor.
// Sin golpes graves (el cliente pidió música tranquila y baja). Sintetizado desde cero y determinista.
import path from 'node:path';
import { createStudio } from '../../musica/synth.mjs';
import { DURATION, SECTIONS, V, cut } from '../src/timeline.js';
import { SHOT_TRANS } from '../src/scenes.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const S = createStudio(DURATION, { pump: 0, room: 0.9 });
const BEAT = 60 / 72, BAR = 4 * BEAT;
const at = (i, d = 0) => V(i) + d;

const C = {
  Dm: [38, [57, 60, 62, 65, 69]], G: [43, [55, 59, 62, 67, 71]], C: [36, [55, 60, 64, 67, 72]], Am: [33, [57, 60, 64, 69, 72]],
  Bb: [34, [58, 62, 65, 70, 74]], F: [41, [57, 60, 65, 69, 72]], Gm: [43, [55, 58, 62, 67, 70]], A: [33, [57, 61, 64, 69, 73]],
};
const PROG = { calm: ['Dm', 'G', 'C', 'Am'], tech: ['Dm', 'Bb', 'F', 'C'], dark: ['Gm', 'Dm', 'Bb', 'A'], lift: ['F', 'C', 'Bb', 'F'] };
const ROLE = { ident: 'calm', open: 'calm', history: 'dark', dilemma: 'calm', hydro: 'tech', accum: 'tech', valves: 'tech', dynamics: 'calm', rules: 'dark', outro: 'lift' };
const secAt = (t) => { let s = SECTIONS[0]; for (const x of SECTIONS) if (t + 1e-6 >= x.start) s = x; return s; };
const END = cut(78) + 18;

for (let bar = 0; bar * BAR < END; bar++) {
  const tb = bar * BAR;
  if (tb < 5) continue;
  const role = ROLE[secAt(tb + 1e-3).name];
  const pr = PROG[role];
  const [r, ch] = C[pr[bar % pr.length]];
  S.pad(tb, tb + BAR, ch.slice(0, 3), { cutoff: role === 'lift' ? 1500 : role === 'dark' ? 800 : 1050, vel: 0.3, attack: 2.6, release: 2.8 });
  S.bassNote(tb, BAR * 0.92, r, { cutoff: 140, env: 0.1, drive: 0.2, vel: 0.15 });
  if (bar % 2 === 0) S.strings(tb, tb + BAR * 2, [r + 12, ch[1]], { vel: 0.24, attack: 3.2, cutoff: 1100, release: 3.2 });
  // La ola: seis notas que suben y bajan (arpa), muy suaves.
  const wave = [0, 1, 2, 3, 4, 2];
  wave.forEach((k, i) => S.pluck(tb + i * (BAR / 6), ch[k] + 12, { vel: (role === 'dark' ? 0.05 : 0.07) + 0.012 * Math.sin(i / 5 * Math.PI), pan: -0.35 + 0.14 * i, bright: role === 'dark' ? 0.5 : 0.7 }));
  if (bar % 4 === 3) S.piano(tb + BEAT * 2, ch[3] + 12, { vel: 0.1, dur: 3.4, pan: 0.2 });
  if (role === 'lift') S.strings(tb, tb + BAR, [...ch.slice(0, 3), r + 24], { vel: 0.34, attack: 2.0, cutoff: 1500, release: 2.8 });
}

// Cambios de capítulo: solo crecen las cuerdas.
for (const name of ['history', 'dilemma', 'hydro', 'accum', 'valves', 'dynamics', 'rules', 'outro']) {
  const t0 = SECTIONS.find((x) => x.name === name).start;
  S.reverseCymbal(t0, 1.6, 0.08);
  S.strings(t0, t0 + 4, [38, 50, 57, 62, 65], { vel: 0.26, attack: 1.4, cutoff: 1200, release: 2.8 });
}
// Entrada del logotipo y cierre.
S.strings(0.05, 6.0, [38, 50, 57, 62, 65, 69], { vel: 0.5, attack: 1.0, release: 2.4 });
S.piano(0.1, 38, { vel: 0.4, dur: 4 }); S.piano(0.12, 65, { vel: 0.26, dur: 4 }); S.piano(0.14, 69, { vel: 0.22, dur: 4 });
S.strings(cut(78), cut(78) + 18, [41, 53, 60, 65, 69, 72], { vel: 0.55, attack: 1.6, release: 3.5 });
S.piano(cut(78), 41, { vel: 0.4, dur: 6 }); S.piano(cut(78) + 0.1, 60, { vel: 0.28, dur: 6 }); S.piano(cut(78) + 0.2, 69, { vel: 0.28, dur: 6 });

// Transiciones: barridos discretos.
for (const [t, type] of SHOT_TRANS) {
  if (t < 1) continue;
  if (type === 'wipe') S.whoosh(t - 0.3, 0.6, { vel: 0.18 });
  if (type === 'whip' || type === 'whipV') S.whoosh(t - 0.2, 0.42, { f0: 500, f1: 6000, peak: 0.5, vel: 0.16 });
  if (type === 'slices') S.whoosh(t - 0.22, 0.5, { from: 0.6, to: -0.6, vel: 0.14 });
  if (type === 'cube' || type === 'cubeV' || type === 'fly') S.whoosh(t - 0.24, 0.48, { from: 0.6, to: -0.6, f0: 300, f1: 4200, peak: 0.55, vel: 0.16 });
}

// Diseño sonoro sincronizado con los dibujos.
for (let i = 0; i < 3; i++) S.tick(at(7, 0.9 + [0, 0.7, 1.7][i]), 0.3, 1800);         // tachados
S.tick(at(10, 1.2), 0.5, 1200);                                                     // la llave se cierra
S.whoosh(at(31, 1.2), 2.8, { f0: 200, f1: 1100, peak: 0.6, vel: 0.1 });              // la red se llena
S.whoosh(at(33, 0.2), 1.2, { f0: 600, f1: 300, peak: 0.4, vel: 0.08 });              // el pistón empuja
for (let k = 0; k < 4; k++) S.tom(at(38, 0.8) + k * 3, 90, 0.12);                   // golpes del bache, amortiguados
S.whoosh(at(41, 2.6), 1.0, { f0: 1500, f1: 600, peak: 0.3, vel: 0.08 });             // se abren las láminas
for (let i = 0; i < 2; i++) S.tick(at(56, 1.0 + i * 0.6), 0.3, 1800);               // sin cable, sin centralita
for (let i = 0; i < 2; i++) S.tick(at(60, [0.6, 2.2][i]), 0.3, 2000);               // casillas tachadas
for (let i = 0; i < 3; i++) S.tick(at([61, 62, 62][i], [0.1, 0.1, 1.2][i]), 0.25, 2600); // casillas marcadas
S.tick(at(79, 0.5), 0.8, 1400); S.tick(at(79, 0.52), 0.5, 2600);                    // botón del canal

const res = S.render(path.join(root, 'out', 'music.wav'));
console.log('music ->', res.file, `pico previo ${res.peakIn.toFixed(1)} dBFS`);
