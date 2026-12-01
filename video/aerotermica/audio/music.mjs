// Música del documental «La ingeniería aerodinámica y térmica oculta en el rally»: tranquila, de documental, en Fa mayor a 76 BPM.
// Distinta de las anteriores (cajas: arpegios; frenos: cuerdas pulsadas en Mi menor; centralitas: «latido de datos» en Si menor;
// neumáticos: tresillos de piano «rodando» en Re mayor): aquí el motivo es la «respiración» del aire, un par de notas de piano
// que suben y bajan como una corriente, sobre cuerdas legato muy abiertas, pads aireados y campana suave como reverberación térmica.
// Sintetizado desde cero y determinista.
import path from 'node:path';
import { createStudio } from '../../musica/synth.mjs';
import { DURATION, SECTIONS, V, cut } from '../src/timeline.js';
import { SHOT_TRANS } from '../src/scenes.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const S = createStudio(DURATION, { pump: 0, room: 0.9 });
const BEAT = 60 / 76, BAR = 4 * BEAT;
const at = (i, d = 0) => V(i) + d;

// [bajo, acorde]
const C = { F: [41, [60, 65, 69, 72]], C: [36, [60, 64, 67, 72]], Dm: [38, [62, 65, 69, 74]], Bb: [34, [62, 65, 70, 74]], Am: [33, [60, 64, 69, 72]], Gm: [43, [62, 67, 70, 74]] };
const PROG = ['F', 'C', 'Dm', 'Bb'];
const TECH = ['Dm', 'Bb', 'F', 'C'];
const ROLE = { ident: 'calm', open: 'calm', radiator: 'tech', venturi: 'tech', hybrid: 'calm', roof: 'tech', brakes: 'tech', outro: 'lift' };
const secAt = (t) => { let s = SECTIONS[0]; for (const x of SECTIONS) if (t + 1e-6 >= x.start) s = x; return s; };
const END = cut(82) + 15;
// «Respiración»: dos notas que suben (inspira) y una que baja (espira), con aire entre ellas.
const BREATH = [[0, 0, 0.18], [1.5, 2, 0.14], [3, 1, 0.12]];

for (let bar = 0; bar * BAR < END; bar++) {
  const tb = bar * BAR;
  const role = ROLE[secAt(tb + 1e-3).name];
  const prog = role === 'tech' ? TECH : PROG;
  const [r, ch] = C[prog[bar % prog.length]];
  S.pad(tb, tb + BAR, ch.slice(0, 3).map((n) => n + 12), { cutoff: role === 'lift' ? 2200 : role === 'tech' ? 1600 : 1300, vel: 0.42, attack: 2.0, release: 2.0 });
  S.bassNote(tb, BAR - 0.2, r, { cutoff: 180, env: 0.3, drive: 0.8, vel: 0.45 });
  for (const [b, idx, v] of BREATH) S.piano(tb + b * BEAT, ch[idx] + (bar % 2 ? 12 : 0), { vel: v + (role === 'tech' ? 0.03 : 0), dur: 2.2, pan: idx === 2 ? 0.3 : -0.25 });
  // Cuerdas legato: una línea larga que se mueve cada dos compases.
  if (bar % 2 === 0) S.strings(tb, tb + BAR * 2, [ch[1], ch[2] + 12], { vel: role === 'tech' ? 0.42 : 0.34, attack: 2.2, cutoff: 1500, release: 2.4 });
  if (role === 'tech') { S.bell(tb + BEAT * 2.5, ch[3] + 12, { vel: 0.08, dur: 4, pan: 0.3, ratio: 3, index: 0.8 }); S.whoosh(tb + BEAT, BAR * 0.9, { f0: 300, f1: 1400, peak: 0.5, vel: 0.06 }); }
  if (role === 'lift') S.strings(tb, tb + BAR, [...ch.slice(0, 3), r + 24], { vel: 0.7, attack: 1.4, cutoff: 2100, release: 2 });
}

// Cambios de capítulo: crecimiento suave, sin golpes.
for (const name of ['radiator', 'venturi', 'hybrid', 'roof', 'brakes', 'outro']) {
  const t0 = SECTIONS.find((x) => x.name === name).start;
  S.reverseCymbal(t0, 1.6, 0.26);
  S.subDrop(t0, 2.2, 0.34);
  S.strings(t0, t0 + 4, [53, 60, 65, 69], { vel: 0.5, attack: 0.8, cutoff: 1500, release: 2 });
}
// Entrada del logotipo y cierre.
S.strings(0.05, 2.6, [53, 60, 65, 69, 72], { vel: 0.85, attack: 0.5, release: 1.6 });
S.piano(0.1, 41, { vel: 0.7, dur: 2.4 }); S.piano(0.12, 69, { vel: 0.45, dur: 2.4 }); S.piano(0.14, 72, { vel: 0.4, dur: 2.4 });
S.strings(cut(82), cut(82) + 15, [53, 60, 65, 69, 72, 77], { vel: 0.95, attack: 1.0, release: 3 });
S.piano(cut(82), 41, { vel: 0.7, dur: 6 }); S.piano(cut(82) + 0.1, 69, { vel: 0.5, dur: 6 }); S.piano(cut(82) + 0.2, 72, { vel: 0.5, dur: 6 });

// Transiciones: barridos discretos.
for (const [t, type] of SHOT_TRANS) {
  if (t < 1) continue;
  if (type === 'wipe') S.whoosh(t - 0.3, 0.6, { vel: 0.36 });
  if (type === 'whip' || type === 'whipV') S.whoosh(t - 0.2, 0.42, { f0: 500, f1: 6000, peak: 0.5, vel: 0.3 });
  if (type === 'slices') S.whoosh(t - 0.22, 0.5, { from: 0.6, to: -0.6, vel: 0.26 });
  if (type === 'cube' || type === 'cubeV') S.whoosh(t - 0.24, 0.48, { from: 0.6, to: -0.6, f0: 300, f1: 4200, peak: 0.55, vel: 0.3 });
}

// Diseño sonoro sincronizado con los dibujos.
S.riser(at(14, 0.6), at(14, 2.4), 0.22);                          // el radiador se tumba
S.tom(at(20, 1.7), 95, 0.55); S.impact(at(20, 1.7), 0.3);         // la piedra perfora el radiador
S.tom(at(22, 1.0), 120, 0.4); S.tick(at(22, 1.02), 0.5, 3000);   // la piedra rebota de refilón
S.riser(at(37, 0.2), at(38, 0.2), 0.2);                           // el aire acelera en la garganta
S.whoosh(at(45, 0.6), 2.0, { f0: 400, f1: 2400, peak: 0.5, vel: 0.22 }); // la refrigeración viaja a la trasera
S.riser(at(67, 1.6), cut(68), 0.26);                              // el disco llega a 800 °C
S.whoosh(at(72) - 0.4, 2.4, { f0: 600, f1: 5000, peak: 0.6, vel: 0.2 }); // el aire sale centrífugo
S.tick(at(82, 0.4), 0.8, 1400); S.tick(at(82, 0.42), 0.5, 2600); // botón del canal

const r = S.render(path.join(root, 'out', 'music.wav'));
console.log('music ->', r.file, `pico previo ${r.peakIn.toFixed(1)} dBFS`);
