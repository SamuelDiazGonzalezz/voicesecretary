// Música del documental «Carlos Sainz y Luis Moya, el dúo legendario»: tranquila, de documental, cálida, en Si bemol
// mayor a 76 BPM. Distinta de las anteriores (Xsara: arpa en Re dórico; Focus: carga y descarga en Do menor; Celica:
// tic-tac en Sol menor; Lancia: pizzicato en La menor…). El motivo es un diálogo: una campanita canta una frase corta
// (el copiloto leyendo las notas) y el piano le responde un tiempo después (el piloto que la convierte en trazada). En los
// años duros y en Margam se oscurece; en Margam la música se calla un instante cuando el motor dice basta. El cierre se
// abre. Sin golpes graves. Sintetizado desde cero y determinista. No suena durante el onboard en la tele.
import path from 'node:path';
import { createStudio } from '../../musica/synth.mjs';
import { DURATION, SECTIONS, V, cut, INTRO_END } from '../src/timeline.js';
import { SHOT_TRANS } from '../src/scenes.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const S = createStudio(DURATION, { pump: 0, room: 0.9 });
const BEAT = 60 / 76, BAR = 4 * BEAT;
const at = (i, d = 0) => V(i) + d;

const C = {
  Bb: [34, [58, 62, 65, 70]], Gm: [31, [55, 58, 62, 67]], Eb: [39, [55, 58, 63, 67]], F: [41, [57, 60, 65, 69]],
  Cm: [36, [55, 60, 63, 67]], Dm: [38, [57, 62, 65, 69]], Ab: [32, [56, 60, 63, 68]],
};
const PROG = { warm: ['Bb', 'Gm', 'Eb', 'F'], lift: ['Eb', 'Bb', 'F', 'Gm'], dark: ['Gm', 'Eb', 'Cm', 'Dm'], margam: ['Cm', 'Ab', 'Eb', 'Gm'] };
const ROLE = { tv: null, ident: 'warm', origins: 'warm', glory: 'lift', survival: 'dark', ford: 'warm', margam: 'margam', mature: 'lift', language: 'warm', outro: 'lift' };
const secAt = (t) => { let s = SECTIONS[0]; for (const x of SECTIONS) if (t + 1e-6 >= x.start) s = x; return s; };
const END = cut(138) + 18;
// Silencio de Margam: desde que el motor «dice basta» hasta que empieza la cita.
const HUSH = [at(84, 0.3), at(85, 0.2)];

const start = INTRO_END - 0.2;
for (let bar = 0; start + bar * BAR < END; bar++) {
  const tb = start + bar * BAR;
  const role = ROLE[secAt(tb + 1e-3).name];
  if (!role) continue;
  if (tb + BAR > HUSH[0] && tb < HUSH[1]) continue;
  const pr = PROG[role];
  const [r, ch] = C[pr[bar % pr.length]];
  const dark = role === 'dark' || role === 'margam';
  S.pad(tb, tb + BAR, ch.slice(0, 3), { cutoff: dark ? 850 : role === 'lift' ? 1500 : 1150, vel: 0.3, attack: 2.4, release: 2.8 });
  S.bassNote(tb, BAR * 0.92, r, { cutoff: 140, env: 0.1, drive: 0.2, vel: 0.15 });
  if (bar % 2 === 0) S.strings(tb, tb + BAR * 2, [r + 12, ch[1]], { vel: dark ? 0.3 : 0.24, attack: 3.0, cutoff: 1100, release: 3.0 });
  // El diálogo: llamada de la campanita (dos notas) y respuesta del piano (tres), un compás de cada cuatro en silencio.
  if (bar % 4 !== 3) {
    S.bell(tb + BEAT * 0.0, ch[3] + 12, { vel: dark ? 0.03 : 0.045, dur: 1.4, pan: 0.35, ratio: 3.5, index: 1.0 });
    S.bell(tb + BEAT * 0.75, ch[2] + 12, { vel: dark ? 0.025 : 0.035, dur: 1.4, pan: 0.35, ratio: 3.5, index: 1.0 });
    [ch[0] + 12, ch[1] + 12, ch[2] + 12].forEach((n, k) => S.piano(tb + BEAT * (2 + k * 0.5), n, { vel: 0.1 - k * 0.015, dur: 2.6, pan: -0.25 }));
  }
  if (role === 'lift') S.strings(tb, tb + BAR, [...ch.slice(0, 3), r + 24], { vel: 0.32, attack: 2.0, cutoff: 1500, release: 2.8 });
}

// Cambios de capítulo: crecen las cuerdas.
for (const name of ['origins', 'glory', 'survival', 'ford', 'mature', 'language', 'outro']) {
  const t0 = SECTIONS.find((x) => x.name === name).start;
  S.reverseCymbal(t0, 1.6, 0.08);
  S.strings(t0, t0 + 4, [34, 46, 53, 58, 62], { vel: 0.26, attack: 1.4, cutoff: 1200, release: 2.8 });
}
// Entrada del logotipo (al acabar el onboard) y cierre.
S.strings(INTRO_END - 0.1, INTRO_END + 6, [34, 46, 53, 58, 62, 65], { vel: 0.5, attack: 1.0, release: 2.4 });
S.piano(INTRO_END, 34, { vel: 0.4, dur: 4 }); S.piano(INTRO_END + 0.02, 62, { vel: 0.26, dur: 4 }); S.piano(INTRO_END + 0.04, 65, { vel: 0.22, dur: 4 });
S.strings(cut(138), cut(138) + 18, [39, 51, 58, 63, 67, 70], { vel: 0.55, attack: 1.6, release: 3.5 });
S.piano(cut(138), 39, { vel: 0.4, dur: 6 }); S.piano(cut(138) + 0.1, 58, { vel: 0.28, dur: 6 }); S.piano(cut(138) + 0.2, 67, { vel: 0.28, dur: 6 });

// Transiciones: barridos discretos (no en las de la tele, que son fundidos).
for (const [t, type] of SHOT_TRANS) {
  if (t < INTRO_END + 1) continue;
  if (type === 'wipe') S.whoosh(t - 0.3, 0.6, { vel: 0.16 });
  if (type === 'whip' || type === 'whipV') S.whoosh(t - 0.2, 0.42, { f0: 500, f1: 6000, peak: 0.5, vel: 0.14 });
  if (type === 'slices') S.whoosh(t - 0.22, 0.5, { from: 0.6, to: -0.6, vel: 0.12 });
  if (type === 'cube' || type === 'cubeV' || type === 'fly') S.whoosh(t - 0.24, 0.48, { from: 0.6, to: -0.6, f0: 300, f1: 4200, peak: 0.55, vel: 0.14 });
}

// Encendido de la tele de la entrada: el clic del interruptor, el golpe sordo del tubo y su zumbido agudo, que se apaga.
S.tick(0.6, 0.9, 1100); S.tick(0.62, 0.55, 2600);
S.tom(0.78, 46, 0.32);
S.whoosh(0.74, 0.55, { f0: 2400, f1: 600, peak: 0.2, vel: 0.22 });
S.bell(0.8, 114, { vel: 0.012, dur: 1.6, pan: 0, ratio: 1.0, index: 0.2 });

// Diseño sonoro sincronizado con los dibujos.
S.tick(at(78, 1.6), 0.3, 1800);                                                     // Mäkinen, tachado
S.tom(at(84, 0.4), 55, 0.18);                                                        // el motor dice basta (sordo, sin golpe)
for (let i = 0; i < 5; i++) S.tick([at(122, 1.78), at(123, 0), at(124, 0), at(125, 0), at(125, 0.32)][i], 0.22, 2400); // los nombres
S.tick(at(139, 0.5), 0.8, 1400); S.tick(at(139, 0.52), 0.5, 2600);                 // botón del canal

const res = S.render(path.join(root, 'out', 'music.wav'));
console.log('music ->', res.file, `pico previo ${res.peakIn.toFixed(1)} dBFS`);
