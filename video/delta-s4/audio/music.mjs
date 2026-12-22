// Música del documental «El motor más loco del Grupo B: así funcionaba el twincharger del Lancia Delta S4».
// Tranquila, de documental, en Mi menor a 72 BPM. Distinta de las anteriores (Xsara: ola de arpa en Re dórico; Sainz y
// Moya: campana y piano en Si bemol; Focus: Do menor; Celica: Sol menor; Lancia y la FIA: pizzicato en La menor…).
// Idea: dos voces que se relevan, como los dos compresores. La grave (cuerdas, «Volumex») está desde el principio y marca
// una frase de cuatro notas; la aguda (piano, «turbo») llega tarde, contesta la misma frase una octava arriba y poco a poco
// toma el mando. En «twincharger» suenan juntas. En Córcega queda una sola nota de piano. El cierre abre a Sol mayor.
// Sin percusión ni golpes graves (el cliente pidió música tranquila y baja). Síntesis propia y determinista.
import path from 'node:path';
import { createStudio } from '../../musica/synth.mjs';
import { DURATION, SECTIONS, BREAKS, V, cut } from '../src/timeline.js';
import { SHOT_TRANS } from '../src/scenes.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const S = createStudio(DURATION, { pump: 0, room: 0.92 });
const BEAT = 60 / 72, BAR = 4 * BEAT;
const at = (i, d = 0) => V(i) + d;
const C = {
  Em: [40, [59, 64, 67, 71]], C: [36, [60, 64, 67, 72]], G: [43, [59, 62, 67, 71]], D: [38, [57, 62, 66, 69]],
  Am: [45, [57, 60, 64, 69]], Bm: [47, [59, 62, 66, 71]], Cmaj: [36, [59, 64, 67, 72]], B: [47, [59, 63, 66, 71]],
};
const PROG = { calm: ['Em', 'C', 'G', 'D'], tech: ['Em', 'G', 'Am', 'C'], both: ['C', 'G', 'D', 'Em'], dark: ['Em', 'Am', 'C', 'B'], lift: ['G', 'D', 'Em', 'C'] };
// Papel de cada sección y peso de las dos voces: [progresión, grave, aguda].
const ROLE = { ident: ['calm', 0.5, 0.3], open: ['calm', 1, 0], dilemma: ['calm', 1, 0.35], people: ['dark', 0.7, 0.5], engine: ['tech', 1, 0.25], turbo: ['both', 1, 0.9], drivers: ['calm', 0.6, 0.8], bypass: ['tech', 0.8, 1], pressure: ['dark', 0.8, 0.7], stage: ['both', 0.7, 1], end: ['dark', 0.8, 0.3], corsica: [null, 0, 0], legacy: ['dark', 0.6, 0.6], outro: ['lift', 1, 1] };
const secAt = (t) => { let s = SECTIONS[0]; for (const x of SECTIONS) if (t + 1e-6 >= x.start) s = x; return s; };
// La frase: cuatro notas del acorde (índices) y su reparto en el compás.
const PH = [[0, 0], [2, 1], [1, 2], [3, 3]];
for (let bar = 2; bar * BAR < DURATION - 5; bar++) {
  const tb = bar * BAR, [pr, lo, hi] = ROLE[secAt(tb + 0.4).name];
  if (!pr) continue;
  const [r, ch] = C[PROG[pr][bar % 4]];
  S.pad(tb, tb + BAR, ch.slice(0, 3), { cutoff: pr === 'lift' ? 1500 : pr === 'dark' ? 780 : 1000, vel: 0.26, attack: 2.4, release: 2.8 });
  S.bassNote(tb, BAR * 0.92, r, { cutoff: 135, env: 0.1, drive: 0.15, vel: 0.13 });
  // Voz grave: cuerdas largas ligadas, la frase completa cada dos compases.
  if (bar % 2 === 0) PH.forEach(([k, b]) => S.strings(tb + b * 2 * BEAT, tb + (b + 1.25) * 2 * BEAT, [ch[k] - 12], { vel: 0.30 * lo, attack: 0.7, cutoff: 1050, release: 1.6 }));
  // Voz aguda: contesta un compás después, octava arriba, en piano.
  if (bar % 2 === 1) PH.forEach(([k, b]) => S.piano(tb + b * BEAT + 0.02 * k, ch[k] + 12, { vel: (0.10 + 0.02 * (b === 0)) * hi, dur: 2.6, pan: -0.2 + 0.13 * b }));
  else if (hi > 0.8) S.piano(tb + 2 * BEAT, ch[2] + 12, { vel: 0.07, dur: 3.2, pan: 0.25 });
  if (pr === 'lift') S.strings(tb, tb + BAR, [r + 12, ...ch.slice(0, 3)], { vel: 0.30, attack: 1.8, cutoff: 1500, release: 2.8 });
}
// Cambios de capítulo: solo crecen las cuerdas.
for (const name of ['dilemma', 'people', 'turbo', 'bypass', 'pressure', 'legacy']) { const t0 = SECTIONS.find((x) => x.name === name).start; S.reverseCymbal(t0, 1.6, 0.07); S.strings(t0, t0 + 4.5, [40, 52, 59, 64], { vel: 0.24, attack: 1.4, cutoff: 1150, release: 2.8 }); }
// Entrada del logotipo.
S.strings(0.05, 7.4, [40, 52, 59, 64, 67], { vel: 0.46, attack: 1.0, release: 2.2 }); S.piano(0.1, 40, { vel: 0.36, dur: 5 }); S.piano(0.12, 64, { vel: 0.24, dur: 5 }); S.piano(0.14, 71, { vel: 0.2, dur: 5 });
// Córcega: una nota que se repite, cada vez más lejos.
[[0.2, 0.2], [3.4, 0.17], [6.6, 0.14], [11.4, 0.1]].forEach(([d, v]) => { S.piano(at(118, d), 64, { vel: v, dur: 6 }); S.piano(at(118, d + 0.02), 52, { vel: v * 0.7, dur: 6 }); });
S.strings(at(120, 1.0), at(122, 3), [52, 59], { vel: 0.14, attack: 3, cutoff: 700, release: 3.5 });
// Cierre en Sol mayor.
{ const e = at(139, -0.7); S.strings(e, DURATION - 1.5, [43, 55, 62, 67, 71, 74], { vel: 0.48, attack: 1.6, release: 2.5 }); S.piano(e, 43, { vel: 0.34, dur: 6 }); S.piano(e + 0.1, 67, { vel: 0.24, dur: 6 }); S.piano(e + 0.2, 74, { vel: 0.22, dur: 6 }); }

// Transiciones: barridos discretos.
const quiet = (t) => t >= at(118, -0.3) && t < at(123, -0.5);
for (const [t, type] of SHOT_TRANS) {
  if (t < 1 || quiet(t)) continue;
  if (type === 'wipe') S.whoosh(t - 0.3, 0.6, { vel: 0.16 });
  if (type === 'whip') S.whoosh(t - 0.2, 0.42, { f0: 500, f1: 6000, peak: 0.5, vel: 0.14 });
  if (type === 'slices') S.whoosh(t - 0.22, 0.5, { from: 0.6, to: -0.6, vel: 0.13 });
  if (type === 'cube' || type === 'fly') S.whoosh(t - 0.24, 0.48, { from: 0.6, to: -0.6, f0: 300, f1: 4200, peak: 0.55, vel: 0.14 });
}
// Diseño sonoro sincronizado con el 3D.
S.tick(cut(2) + 0.5, 0.5, 1300);                                                           // faros
S.whoosh(at(10, 1.5), 3.0, { f0: 500, f1: 5200, peak: 0.8, vel: 0.10 });                     // el turbo coge vueltas
S.whoosh(cut(14) + 0.5, 1.4, { f0: 300, f1: 1800, peak: 0.6, vel: 0.10 });                   // la carrocería se vuelve transparente
S.whoosh(at(31, 0.2), 1.3, { f0: 700, f1: 300, peak: 0.5, vel: 0.09 });                      // corte del motor
S.whoosh(at(34, 1.0), 2.0, { f0: 250, f1: 1400, peak: 0.6, vel: 0.09 });                     // el circuito se llena de aire
S.whoosh(at(47, 0.4), 3.0, { f0: 600, f1: 5000, peak: 0.8, vel: 0.09 });                     // la turbina arranca antes
S.tick(at(74, 1.9), 0.9, 900); S.tick(at(74, 1.92), 0.5, 2100);                            // entra el embrague
S.tick(at(76, 0.5), 0.6, 1100); S.whoosh(at(76, 0.2), 1.2, { f0: 400, f1: 2200, peak: 0.5, vel: 0.10 }); // se abre la derivación
S.tick(at(76, 2.6), 0.9, 700);                                                             // se suelta el embrague
for (let k = 0; k < 4; k++) S.tick(at(84, 1.8) + 1.2 + k * 1.9 + 0.6, 0.55, 800);           // la onda choca con la clapeta
S.whoosh(at(85, 2.0), 1.4, { f0: 1800, f1: 500, peak: 0.3, vel: 0.10 });                     // abre la wastegate
[[89, 0.7], [90, 0], [90, 0.8]].forEach(([i, d]) => S.tick(at(i, d), 0.4, 1500));
[[94, 1.4], [95, 0], [96, 0], [96, 0.6]].forEach(([i, d]) => S.tick(at(i, d), 0.35, 2200));
[[129, 0.1], [130, 0], [131, 0], [131, 1.0]].forEach(([i, d]) => S.tick(at(i, d), 0.35, 2200));
S.tick(at(139, 0.55), 0.8, 1400); S.tick(at(139, 0.57), 0.5, 2600);                        // botón del canal
void BREAKS;
const res = S.render(path.join(root, 'out', 'music.wav'));
console.log('music ->', res.file, `pico previo ${res.peakIn.toFixed(1)} dBFS`);
