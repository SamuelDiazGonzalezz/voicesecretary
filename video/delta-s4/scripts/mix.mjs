// Monta la locución sobre la música y entrega el MP4 final.
// La toma del cliente entra entera, desplazada VO_OFFSET; se procesa (filtro, EQ, compresión),
// la música se comprime con la voz como llave y el conjunto se normaliza a -14 LUFS.
// El vídeo ya viene a 30 fps.
import path from 'node:path';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { DURATION, VO_OFFSET, BREAKS, shiftRaw, inCut } from '../src/timeline.js';
import { CLIP_USE } from '../src/scenes.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const r = (...p) => path.join(root, ...p);
const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: ['ignore', 'pipe', 'inherit'] });
fs.mkdirSync(r('out', 'tmp'), { recursive: true });

const SR = 48000;
// Escribe un WAV estéreo en coma flotante a partir de dos canales.
function writeWav(file, L, R) {
  const N = L.length, pcm = Buffer.alloc(N * 8);
  for (let k = 0; k < N; k++) { pcm.writeFloatLE(L[k], k * 8); pcm.writeFloatLE(R[k], k * 8 + 4); }
  const rawPath = file.replace(/\.wav$/, '.f32');
  fs.writeFileSync(rawPath, pcm);
  ff(['-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', rawPath, '-c:a', 'pcm_f32le', file]);
}
const decode = (args) => { const raw = execFileSync('ffmpeg', ['-v', 'error', ...args, '-ac', '2', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4); };
const NS = Math.round(DURATION * SR);

// La toma del cliente, procesada entera, se parte en el silencio de cada pausa y cada trozo se coloca con su desplazamiento.
const voWav = r('out', 'tmp', 'vo.wav');
{
  const a = decode(['-i', r('vo', 'take.mp3'), '-af',
    'aresample=48000,highpass=f=70,equalizer=f=250:t=q:w=1.1:g=-2,equalizer=f=3000:t=q:w=1.2:g=2,'
    + 'equalizer=f=9500:t=h:w=0.7:g=1.5,acompressor=threshold=-22dB:ratio=3:attack=4:release=90:makeup=3dB']);
  const L = new Float32Array(NS), R = new Float32Array(NS);
  for (let k = 0; k * 2 + 1 < a.length; k++) {
    const x = k / SR;
    if (inCut(x)) continue;
    const o = Math.round((x + VO_OFFSET + shiftRaw(x)) * SR);
    if (o < NS) { L[o] = a[k * 2]; R[o] = a[k * 2 + 1]; }
  }
  writeWav(voWav, L, R);
}

// Sonido real del coche en cada tramo del vídeo del cliente: el mismo trozo y a la misma velocidad que la imagen.
// (CLIP_USE: [ventana, ventana, tramo, inicio del plano, fin del plano, desde, velocidad])
const uses = CLIP_USE.map(([, , seg, s0, s1, from, speed]) => ({ seg, s0, s1, from, speed }));
// Ajuste por tramo (dB) sobre el nivel común: todos los tramos 4 dB más bajos para que la locución se oiga mejor.
const CLIP_ALL = -4;
const CLIP_GAIN = {};
const clipWav = r('out', 'tmp', 'clip.wav');
// Cada tramo se procesa por separado y se coloca a mano, muestra a muestra, en el instante
// exacto en que empieza su imagen. (Antes se colocaba con adelay + amix y ffmpeg adelantaba todos los tramos lo que
// medía el retraso del primero: el sonido entraba unos 5 s antes que el vídeo.)
// Nivel: en las pausas, el coche solo y a buen volumen (BREAK_DB); bajo la voz, el nivel discreto de siempre.
const BREAK_DB = -8;
// En las pausas cada tramo se lleva a la misma sonoridad (BREAK_LUFS, unos 2 dB por encima de la voz antes de la
// normalización final), midiendo su propio audio.
const BREAK_LUFS = -20;
const lufsOf = (file) => { const o = execFileSync('bash', ['-c', `ffmpeg -nostdin -hide_banner -i "${file}" -af ebur128=framelog=quiet -f null - 2>&1`]).toString(); const m = [...o.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1); return m ? parseFloat(m[1]) : -16; };
{
  const L = new Float32Array(NS), R = new Float32Array(NS);
  const db = (x) => 10 ** (x / 20);
  for (const u of uses) {
    const d = u.s1 - u.s0;
    const a = decode(['-i', r('build', 'clip', `${u.seg}.wav`), '-af',
      `asetrate=${Math.round(SR * u.speed)},aresample=${SR},atrim=start=${(u.from / u.speed).toFixed(3)}:duration=${d.toFixed(3)},asetpts=PTS-STARTPTS`]);
    const under = db(CLIP_ALL + (CLIP_GAIN[u.seg] ?? 0) - 10), alone = db(Math.min(6, BREAK_LUFS - lufsOf(r('build', 'clip', `${u.seg}.wav`))));
    const b = BREAKS.find((x) => x.t1 > u.s0 && x.t0 < u.s1);
    const off = Math.round(u.s0 * SR);
    for (let k = 0; k * 2 + 1 < a.length && off + k < NS; k++) {
      const t = u.s0 + k / SR, lt = k / SR;
      // Mezcla entre «solo» y «bajo la voz»: 0,8 s de transición al volver la locución.
      const m = b ? Math.min(1, Math.max(0, (b.t1 + 0.3 - t) / 0.8)) : 0;
      const fade = Math.min(1, lt / 0.25, (d - lt) / 0.35);
      const g = Math.max(0, fade) * (under + (alone - under) * m);
      L[off + k] += a[k * 2] * g; R[off + k] += a[k * 2 + 1] * g;
    }
  }
  writeWav(clipWav, L, R);
}

// La música baja (unos −8 dB) mientras se ven los tramos y desaparece en las pausas, con rampas de 0,4 s; la voz no se toca.
const musicDuck = r('out', 'tmp', 'music-duck.wav');
{
  const buf = fs.readFileSync(r('out', 'music.wav'));
  let off = 12; while (buf.toString('ascii', off, off + 4) !== 'data') off += 8 + buf.readUInt32LE(off + 4);
  const data = off + 8, n = buf.readUInt32LE(off + 4) / 8, SR = 48000;
  const duck = 10 ** (-8 / 20), ramp = 0.4;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let g = 1;
    for (const u of uses) {
      const k = Math.min(1, Math.max(0, (t - (u.s0 - ramp)) / ramp), Math.max(0, ((u.s1 + ramp) - t) / ramp));
      g = Math.min(g, 1 - (1 - duck) * k);
    }
    for (const b of BREAKS) {
      const k = Math.min(1, Math.max(0, (t - (b.t0 - 0.6)) / 0.8), Math.max(0, ((b.t1 + 0.4) - t) / 1.2));
      g = Math.min(g, 1 - (1 - 10 ** (-40 / 20)) * k);
    }
    if (g < 1) { buf.writeFloatLE(buf.readFloatLE(data + i * 8) * g, data + i * 8); buf.writeFloatLE(buf.readFloatLE(data + i * 8 + 4) * g, data + i * 8 + 4); }
  }
  fs.writeFileSync(musicDuck, buf);
}

const mixWav = r('out', 'tmp', 'mix-pre.wav');
ff(['-i', voWav, '-i', musicDuck, '-i', clipWav, '-filter_complex',
  '[0:a]asplit=3[vk][vk2][vm];[1:a]volume=-18dB[m];'
  + '[m][vk]sidechaincompress=threshold=0.04:ratio=3.5:attack=25:release=350:knee=4[md];'
  + '[2:a][vk2]sidechaincompress=threshold=0.05:ratio=2:attack=15:release=250:knee=4[cd];'
  + '[vm][md][cd]amix=inputs=3:normalize=0[out]',
  '-map', '[out]', '-c:a', 'pcm_f32le', mixWav]);

// Normalización de sonoridad en dos pasadas (modo lineal).
const report = execFileSync('bash', ['-c', `ffmpeg -hide_banner -i "${mixWav}" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1`]).toString();
const st = JSON.parse(report.slice(report.lastIndexOf('{'), report.lastIndexOf('}') + 1));
const mixFinal = r('out', 'tmp', 'mix.wav');
ff(['-i', mixWav, '-af', `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${st.input_i}:measured_TP=${st.input_tp}:measured_LRA=${st.input_lra}:measured_thresh=${st.input_thresh}:offset=${st.target_offset}:linear=true,aresample=48000`,
  '-c:a', 'pcm_s24le', mixFinal]);

const final = r('out', 'delta-s4.mp4');
if (process.env.MIX_ONLY) { console.log('mezcla ->', mixFinal); process.exit(0); }
// AUDIO_ONLY=1: solo se rehace el sonido; la imagen del máster ya codificado se copia tal cual.
if (process.env.AUDIO_ONLY) {
  const tmp = r('out', 'tmp', 'remix.mp4');
  ff(['-i', final, '-i', mixFinal, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-t', String(DURATION), tmp]);
  fs.renameSync(tmp, final);
  console.log('final (solo audio) ->', final);
  process.exit(0);
}
ff(['-i', r('out', 'render-30fps.mp4'), '-i', mixFinal, '-map', '0:v', '-map', '1:a', '-pix_fmt', 'yuv420p',
  // Los tramos salen de fotogramas JPEG (matriz BT.601): se convierten a BT.709 para que los rojos no viren a naranja.
  '-vf', 'scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-profile:v', 'high', '-level', '4.2',
  '-x264-params', 'keyint=60:min-keyint=30', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
  '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-t', String(DURATION), final]);
console.log('final ->', final);
