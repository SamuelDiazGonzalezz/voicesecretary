// Música del documental «La evolución de los neumáticos en el rally»: tranquila, de documental, en Re mayor a 84 BPM.
// Distinta de las anteriores (cajas: piano en arpegios; frenos: cuerdas pulsadas en Mi menor; centralitas: «latido de datos»
// en Si menor): aquí el motivo es un «rodar», un ostinato de piano en tresillos lento y redondo como una rueda que gira,
// sobre pads cálidos, contrabajo largo y cuerdas que crecen en cada época. Sintetizado desde cero y determinista.
import path from 'node:path';
import { createStudio } from '../../musica/synth.mjs';
import { DURATION, SECTIONS, V, cut } from '../src/timeline.js';
import { SHOT_TRANS } from '../src/scenes.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const S = createStudio(DURATION, { pump: 0, room: 0.9 });
const BEAT = 60 / 84, BAR = 4 * BEAT;
const at = (i, d = 0) => V(i) + d;

// [bajo, acorde]
const C = { D: [38, [62, 66, 69, 74]], Bm: [35, [59, 62, 66, 71]], G: [31, [59, 62, 67, 71]], A: [33, [61, 64, 69, 73]], Em: [40, [59, 64, 67, 71]], Fsm: [42, [61, 66, 69, 73]] };
const PROG = ['D', 'Bm', 'G', 'A'];
const TECH = ['D', 'Fsm', 'G', 'Em'];
const ROLE = { ident: 'calm', open: 'calm', diag: 'calm', groupb: 'tech', modern: 'tech', gravel: 'tech', wear: 'tech', rally1: 'calm', outro: 'lift' };
const secAt = (t) => { let s = SECTIONS[0]; for (const x of SECTIONS) if (t + 1e-6 >= x.start) s = x; return s; };
const END = cut(102) + 14;
// «Rodar»: tresillo de piano que sube y baja por el acorde como una rueda.
const ROLL = [0, 1, 2, 3, 2, 1];

for (let bar = 0; bar * BAR < END; bar++) {
  const tb = bar * BAR;
  const role = ROLE[secAt(tb + 1e-3).name];
  const prog = role === 'tech' ? TECH : PROG;
  const [r, ch] = C[prog[bar % prog.length]];
  S.pad(tb, tb + BAR, ch.slice(0, 3), { cutoff: role === 'lift' ? 1700 : role === 'tech' ? 1200 : 950, vel: 0.5, attack: 1.4, release: 1.4 });
  S.bassNote(tb, BAR - 0.15, r, { cutoff: 220, env: 0.4, drive: 1.0, vel: 0.5 });
  // Tresillos de piano: en la narración solo los dos primeros tiempos; en las partes técnicas, todo el compás.
  const beats = role === 'tech' ? 4 : 2;
  for (let b = 0; b < beats; b++) for (let k = 0; k < 3; k++) {
    const i = b * 3 + k;
    S.piano(tb + b * BEAT + k * (BEAT / 3), ch[ROLL[i % ROLL.length]] - 12 + (i % 6 === 3 ? 12 : 0), { vel: role === 'tech' ? 0.2 : 0.17, dur: 1.2, pan: k === 1 ? 0.25 : -0.2 });
  }
  // Melodía: una nota larga por compás en el registro medio.
  S.piano(tb + BEAT * 2, ch[(bar % 3) + 1] + (role === 'lift' ? 12 : 0), { vel: 0.32, dur: 2.6, pan: 0.1 });
  if (role === 'tech' && bar % 2 === 0) S.bell(tb, ch[0] + 12, { vel: 0.12, dur: 3, pan: -0.2, ratio: 2, index: 1.2 });
  if (role === 'lift') S.strings(tb, tb + BAR, [...ch.slice(0, 3), r + 12], { vel: 0.75, attack: 1.2, cutoff: 1900, release: 2 });
}

// Cambios de época: crecimiento suave, sin golpes.
for (const name of ['diag', 'groupb', 'modern', 'gravel', 'wear', 'rally1']) {
  const t0 = SECTIONS.find((x) => x.name === name).start;
  S.reverseCymbal(t0, 1.6, 0.28);
  S.subDrop(t0, 2.2, 0.38);
  S.taiko(t0, 0.3, 46);
  S.strings(t0, t0 + 4, [50, 57, 62, 66], { vel: 0.5, attack: 0.8, cutoff: 1500, release: 2 });
}
// Entrada del logotipo y cierre.
S.strings(0.05, 2.6, [50, 57, 62, 66, 69], { vel: 0.85, attack: 0.5, release: 1.6 });
S.piano(0.1, 38, { vel: 0.7, dur: 2.4 }); S.piano(0.12, 66, { vel: 0.45, dur: 2.4 }); S.piano(0.14, 69, { vel: 0.4, dur: 2.4 });
S.strings(cut(102), cut(102) + 14, [50, 57, 62, 66, 69, 74], { vel: 0.95, attack: 1.0, release: 3 });
S.piano(cut(102), 38, { vel: 0.7, dur: 6 }); S.piano(cut(102) + 0.1, 66, { vel: 0.5, dur: 6 }); S.piano(cut(102) + 0.2, 69, { vel: 0.5, dur: 6 });

// Transiciones: barridos discretos.
for (const [t, type] of SHOT_TRANS) {
  if (t < 1) continue;
  if (type === 'wipe') S.whoosh(t - 0.3, 0.6, { vel: 0.36 });
  if (type === 'whip' || type === 'whipV') S.whoosh(t - 0.2, 0.42, { f0: 500, f1: 6000, peak: 0.5, vel: 0.3 });
  if (type === 'slices') S.whoosh(t - 0.22, 0.5, { from: 0.6, to: -0.6, vel: 0.26 });
  if (type === 'cube' || type === 'cubeV') S.whoosh(t - 0.24, 0.48, { from: 0.6, to: -0.6, f0: 300, f1: 4200, peak: 0.55, vel: 0.3 });
}

// Diseño sonoro sincronizado con los dibujos.
S.riser(at(12, 0.4), at(12, 2.4), 0.28);                          // la sección se despiece
S.tom(at(34, 4.2), 90, 0.55); S.impact(at(34, 4.2), 0.25);        // la piedra contra el flanco
S.tick(at(40) + 0.2, 0.7, 2600); S.tick(at(40) + 0.5, 0.5, 3400); // el clavo entra en el hielo
for (let i = 0; i < 20; i++) S.tick(at(51) + 0.6 + i * 0.23, 0.12, 4800); // la cuchilla talla canales
S.tom(at(66, 2.6), 70, 0.6); S.impact(at(66, 2.6), 0.3);          // el aterrizaje del salto
S.tom(at(67) + 0.4, 100, 0.45);                                   // la roca contra la cima
S.tom(at(89) + 1.6, 60, 0.5);                                     // +100 kilos
S.tick(at(103, 0.4), 0.8, 1400); S.tick(at(103, 0.42), 0.5, 2600); // botón del canal

const r = S.render(path.join(root, 'out', 'music.wav'));
console.log('music ->', r.file, `pico previo ${r.peakIn.toFixed(1)} dBFS`);
