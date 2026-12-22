// Música del tráiler: el motivo del documental (dos voces que se relevan, Mi menor), en 20 s y con más tensión.
// Cuerdas y piano, un latido grave suave en cada cambio de plano y resolución en Sol mayor con la imagen final.
import path from 'node:path';
import { createStudio } from '../../musica/synth.mjs';
import { DURATION, CUTS, END } from './timeline.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const S = createStudio(DURATION, { pump: 0, room: 0.9 });
const CH = [['block', 40, [59, 64, 67, 71]], ['car', 36, [60, 64, 67, 72]], ['xray', 43, [59, 62, 67, 71]], ['roots', 45, [57, 60, 64, 69]], ['flow', 36, [60, 64, 67, 72]], ['fire', 38, [57, 62, 66, 69]], ['launch', 47, [59, 63, 66, 71]]];
CH.forEach(([name, root_, ch], k) => {
  const t0 = CUTS[name], t1 = k + 1 < CH.length ? CUTS[CH[k + 1][0]] : END, d = t1 - t0, g = 0.7 + 0.08 * k;
  S.pad(t0, t1, ch.slice(0, 3), { cutoff: 900 + 160 * k, vel: 0.26 * g, attack: 0.5, release: 1.2 });
  S.strings(t0, t1, [root_ + 12, ch[0], ch[2]], { vel: 0.34 * g, attack: 0.45, cutoff: 1000 + 170 * k, release: 1.0 });
  S.bassNote(t0, d * 0.95, root_, { cutoff: 150, env: 0.1, drive: 0.15, vel: 0.16 * g });
  // El motivo de cuatro notas en el piano, cada vez más seguido.
  const n = k < 3 ? 4 : 6, step = d / n;
  for (let i = 0; i < n; i++) S.piano(t0 + i * step, ch[[0, 2, 1, 3, 2, 3][i]] + 12, { vel: 0.12 * g, dur: 1.8, pan: -0.25 + 0.1 * i });
});
S.piano(0.02, 40, { vel: 0.4, dur: 3 });
for (const [n, v] of [['car', 0.35], ['xray', 0.28], ['roots', 0.35], ['turbo', 0.35], ['launch', 0.45]]) S.taiko(CUTS[n], v, 46);
for (const n of ['car', 'roots', 'turbo', 'launch']) S.whoosh(CUTS[n] - 0.22, 0.45, { f0: 400, f1: 5200, peak: 0.5, vel: 0.2 });
S.tick(CUTS.car + 0.27, 0.6, 1300);                                                   // faros
S.whoosh(CUTS.turbo, 1.5, { f0: 700, f1: 6500, peak: 0.85, vel: 0.13 });              // el turbo coge vueltas
S.reverseCymbal(END, 1.6, 0.3); S.riser(CUTS.launch, END, 0.12);
S.impact(END, 0.55); S.crash(END, 0.35);
S.strings(END, DURATION - 0.7, [43, 55, 62, 67, 71, 74], { vel: 0.5, attack: 0.12, release: 1.1 });
[[0, 43], [0.02, 67], [0.6, 71], [1.2, 74], [1.8, 79]].forEach(([d, m]) => S.piano(END + d, m, { vel: 0.26, dur: 2.6 }));
console.log(S.render(path.join(root, 'trailer', 'music.wav')).file);
