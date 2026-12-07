// Música del documental «La trampa mecánica más brillante de la historia del automovilismo»: tranquila, de documental,
// en Sol menor a 72 BPM. Distinta de las anteriores (Lancia: pizzicato de «intriga» en La menor; aerotérmica: «respiración»
// en Fa mayor; neumáticos: tresillos en Re mayor; centralitas: «latido» en Si menor; frenos: cuerdas pulsadas en Mi menor).
// Aquí el motivo es la relojería: un «tic-tac» de campanita y pizzicato en semicorcheas muy suaves, como el escape de un reloj,
// bajo un piano que canta y cuerdas cálidas. En Cataluña el pulso se vuelve grave; en París, oscuro; el cierre se abre a Si bemol.
// Sintetizado desde cero y determinista.
import path from 'node:path';
import { createStudio } from '../../musica/synth.mjs';
import { DURATION, SECTIONS, V, cut } from '../src/timeline.js';
import { SHOT_TRANS } from '../src/scenes.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const S = createStudio(DURATION, { pump: 0, room: 0.9 });
const BEAT = 60 / 72, BAR = 4 * BEAT;
const at = (i, d = 0) => V(i) + d;

const C = {
  Gm: [31, [55, 58, 62, 67]], Eb: [27, [55, 58, 63, 67]], Bb: [34, [58, 62, 65, 70]], F: [29, [57, 60, 65, 69]],
  Cm: [36, [55, 60, 63, 67]], D: [38, [57, 62, 66, 69]], Dm: [38, [57, 62, 65, 69]],
};
const PROG = { calm: ['Gm', 'Eb', 'Bb', 'F'], tech: ['Gm', 'Cm', 'D', 'Gm'], tense: ['Gm', 'Eb', 'Cm', 'D'], dark: ['Cm', 'Gm', 'Eb', 'D'], lift: ['Eb', 'Bb', 'F', 'Bb'] };
const ROLE = { ident: 'calm', open: 'calm', physics: 'tech', trick: 'tech', numbers: 'tech', inspect: 'calm', catalunya: 'tense', paris: 'dark', outro: 'lift' };
const secAt = (t) => { let s = SECTIONS[0]; for (const x of SECTIONS) if (t + 1e-6 >= x.start) s = x; return s; };
const END = cut(123) + 15;
// Escape de reloj: tic (agudo) y tac (medio) alternos en corcheas, con la nota del acorde.
const MELO = { calm: [[0, 3, 2.4], [2, 2, 1.6], [3, 1, 1.4]], tech: [[0, 3, 1.6], [1.5, 2, 1.2], [3, 3, 1.4]], tense: [[0, 1, 3]], dark: [[0, 2, 3.5]], lift: [[0, 3, 2], [1, 2, 1.5], [2, 3, 2], [3, 1, 2]] };

for (let bar = 0; bar * BAR < END; bar++) {
  const tb = bar * BAR;
  if (tb < 3) continue;
  const role = ROLE[secAt(tb + 1e-3).name];
  const pr = PROG[role];
  const [r, ch] = C[pr[bar % pr.length]];
  S.pad(tb, tb + BAR, ch.slice(0, 3).map((n) => n + 12), { cutoff: role === 'lift' ? 2200 : role === 'dark' ? 950 : 1250, vel: 0.36, attack: 1.8, release: 2.0 });
  S.bassNote(tb, BAR - 0.25, r, { cutoff: 160, env: 0.3, drive: 0.8, vel: role === 'tense' ? 0.5 : 0.4 });
  if (bar % 2 === 0) S.strings(tb, tb + BAR * 2, [r + 12, ch[1]], { vel: role === 'dark' ? 0.42 : 0.32, attack: 2.4, cutoff: 1300, release: 2.4 });
  // Tic-tac de relojería.
  if (role !== 'dark') for (let k = 0; k < 8; k++) {
    const tt = tb + k * BEAT / 2;
    if (k % 2 === 0) S.bell(tt, ch[3] + 24, { vel: role === 'tech' ? 0.05 : 0.035, dur: 0.6, pan: 0.35, ratio: 3.5, index: 1.2 });
    else S.pluck(tt, ch[2] + 12, { vel: role === 'tech' ? 0.2 : 0.13, pan: -0.3, bright: 0.4 });
  }
  // En Cataluña, latido grave en negras.
  if (role === 'tense') for (let k = 0; k < 4; k++) S.tom(tb + k * BEAT, 70, 0.16);
  // Piano que canta.
  for (const [b, idx, dur] of MELO[role]) S.piano(tb + b * BEAT, ch[idx] + 12 + (bar % 2 ? 0 : 0), { vel: role === 'dark' ? 0.13 : 0.17, dur, pan: 0.2 });
  if (role === 'lift') S.strings(tb, tb + BAR, [...ch.slice(0, 3), r + 24], { vel: 0.6, attack: 1.4, cutoff: 2100, release: 2 });
}

// Cambios de capítulo: crecimiento suave, sin golpes.
for (const name of ['physics', 'trick', 'numbers', 'inspect', 'catalunya', 'paris', 'outro']) {
  const t0 = SECTIONS.find((x) => x.name === name).start;
  S.reverseCymbal(t0, 1.6, 0.24);
  S.subDrop(t0, 2.2, 0.3);
  S.strings(t0, t0 + 4, [43, 55, 58, 62], { vel: 0.45, attack: 0.8, cutoff: 1400, release: 2 });
}
// Entrada del logotipo y cierre.
S.strings(0.05, 5.6, [43, 55, 58, 62, 67], { vel: 0.8, attack: 0.6, release: 1.8 });
S.piano(0.1, 43, { vel: 0.65, dur: 3.5 }); S.piano(0.12, 62, { vel: 0.42, dur: 3.5 }); S.piano(0.14, 67, { vel: 0.38, dur: 3.5 });
S.strings(cut(123), cut(123) + 15, [46, 58, 62, 65, 70, 74], { vel: 0.95, attack: 1.0, release: 3 });
S.piano(cut(123), 46, { vel: 0.7, dur: 6 }); S.piano(cut(123) + 0.1, 62, { vel: 0.5, dur: 6 }); S.piano(cut(123) + 0.2, 70, { vel: 0.5, dur: 6 });

// Transiciones: barridos discretos.
for (const [t, type] of SHOT_TRANS) {
  if (t < 1) continue;
  if (type === 'wipe') S.whoosh(t - 0.3, 0.6, { vel: 0.32 });
  if (type === 'whip' || type === 'whipV') S.whoosh(t - 0.2, 0.42, { f0: 500, f1: 6000, peak: 0.5, vel: 0.28 });
  if (type === 'slices') S.whoosh(t - 0.22, 0.5, { from: 0.6, to: -0.6, vel: 0.24 });
  if (type === 'cube' || type === 'cubeV' || type === 'fly') S.whoosh(t - 0.24, 0.48, { from: 0.6, to: -0.6, f0: 300, f1: 4200, peak: 0.55, vel: 0.28 });
}

// Diseño sonoro sincronizado con los dibujos.
S.tick(at(12, 0.3) + 1.6, 0.6, 3400);                                            // la brida vuelve (avance)
for (let i = 0; i < 3; i++) S.tick(at(7, 0.3 + i * 0) + [0, at(8) - at(7), at(9) - at(7)][i] + 0.6, 0.35, 1800); // tachados
S.riser(at(23, 1.0), at(23, 3.0), 0.16);                                          // 38 → 34 mm
S.riser(cut(25) + 0.5, cut(25) + 3.0, 0.18);                                      // Mach 1
S.tick(cut(33) + 3.0, 0.5, 2600);                                                 // el calibre hace tope
for (let i = 0; i < 6; i++) S.tick(at(52, 3.2) + i * 0.3, 0.3, 2200);           // se aprieta la abrazadera
S.tom(at(55, 1.0), 90, 0.4);                                                      // la brida retrocede
S.whoosh(at(59, 0), 2.4, { f0: 300, f1: 2000, peak: 0.5, vel: 0.16 });            // aire por la ranura
for (let i = 0; i < 6; i++) S.tick(at(76, 1.0) + i * 0.24, 0.3, 2200);          // se afloja la abrazadera
S.tick(at(79, 0.6) + 0.15, 0.9, 4200); S.tick(at(79, 0.6) + 0.18, 0.6, 2400);    // ¡clic!
S.tom(at(99, 1.2), 85, 0.35);                                                     // la brida cede a mano
S.impact(at(110, 0.6), 0.28); S.tom(at(110, 0.6), 70, 0.45);                     // descalificada
S.tick(at(124, 0.5), 0.8, 1400); S.tick(at(124, 0.52), 0.5, 2600);             // botón del canal

const res = S.render(path.join(root, 'out', 'music.wav'));
console.log('music ->', res.file, `pico previo ${res.peakIn.toFixed(1)} dBFS`);
