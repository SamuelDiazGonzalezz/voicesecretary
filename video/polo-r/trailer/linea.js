// Línea de tiempo del tráiler vertical (9:16, 30 s). La comparten el montaje y el sonido. Reutiliza los planos 3D ya calculados del documental.
export const W = 1080, H = 1920, FPS = 25, DUR = 30;
// Todo va a compás: 100 pulsaciones por minuto, un tiempo = 0,6 s = 15 fotogramas exactos. Los cortes y los golpes mecánicos caen en un tiempo.
export const TPO = 0.6, B = (n) => Math.round(n * 15) / FPS;
// Cortes: plano del documental, de qué instante a qué instante, qué fotogramas usa [instante, fotograma] y el encuadre vertical [instante, centro x (0..1), ancho del recorte en px, altura del centro en pantalla]
export const CORTES = [
  { id: 'sonica', t0: B(0), t1: B(5), giro: -90, fot: [[B(0), 0], [B(5), 142]], enc: [[B(0), 0.660, 735], [B(5), 0.668, 690]], cy: 0.345 },
  { id: 'potencia', t0: B(5), t1: B(7), fot: [[B(5), 118], [B(7), 184]], enc: [[B(5), 0.655, 607.5], [B(7), 0.650, 607.5]] },
  { id: 'antilag', t0: B(7), t1: B(10), fot: [[B(7), 96], [B(10), 200]], enc: [[B(7), 0.470, 607.5], [B(10), 0.465, 545]] },
  { id: 'componente', t0: B(10), t1: B(12), fot: [[B(10), 24], [B(12), 78]], enc: [[B(10), 0.50, 607.5], [B(12), 0.56, 607.5]] },
  { id: 'engrane', t0: B(12), t1: B(16), fot: [[B(12), 34], [B(13), 59], [B(13.5), 96], [B(16), 150]], enc: [[B(12), 0.61, 607.5], [B(13.5), 0.555, 607.5], [B(16), 0.545, 560]] },
  { id: 'radiografia', t0: B(16), t1: B(21), fot: [[B(16), 254], [B(21), 329]], enc: [[B(16), 0.235, 607.5], [B(17), 0.245, 607.5], [B(20), 0.775, 607.5], [B(21), 0.79, 607.5]] },
  { id: 'aterrizaje', t0: B(21), t1: B(25), fot: [[B(21), 13], [B(24), 67], [B(25), 85]], enc: [[B(21), 0.500, 1480, 830], [B(23.6), 0.480, 1400, 850], [B(24.4), 0.310, 830, 880], [B(25), 0.290, 780, 880]] },
  { id: 'topes', t0: B(25), t1: B(27), fot: [[B(25), 104], [B(27), 151]], enc: [[B(25), 0.490, 607.5], [15.68, 0.455, 607.5], [B(27), 0.415, 607.5]] },
  { id: 'equipo', t0: B(27), t1: B(32), fot: [[B(27), 0], [B(32), 74]], enc: [[B(27), 0.580, 607.5], [B(29), 0.622, 607.5], [B(32), 0.668, 607.5]] },
  { id: 'montaje', t0: B(32), t1: B(40), fot: [[B(32), 146], [B(40), 272]], enc: [[B(32), 0.535, 1010, 850], [19.7, 0.507, 1040, 855], [20.4, 0.505, 1090, 870], [21.6, 0.472, 1090, 890], [22.9, 0.476, 1250, 900], [B(40), 0.478, 1340, 1110]] },
  { id: 'montaje', t0: B(40), t1: B(41), fot: [[B(40), 272], [B(41), 289]], enc: [[B(40), 0.478, 1340, 1110], [B(41), 0.478, 1340, 1190]] },
  { id: 'perfeccion', t0: B(41), t1: B(50), fot: [[B(41), 0], [B(50), 135]], enc: [[B(41), 0.478, 1340, 1190], [B(45), 0.500, 1240, 1215], [B(50), 0.505, 1060, 1225]] },
];
// Golpes que se oyen, medidos en los propios planos
const f2t = (id, f) => { for (const c of CORTES) if (c.id === id) for (let i = 1; i < c.fot.length; i++) { const [a, x] = c.fot[i - 1], [b, y] = c.fot[i]; if (f >= x && f <= y) return a + ((b - a) * (f - x)) / (y - x); } throw new Error(id + ' ' + f); };
export const FIN = B(40), IMPACTO = B(24), MARCHA = [f2t('engrane', 78), f2t('engrane', 96)], ENCAJES = [['refrigeracion', 157, 0.9], ['ruedas', 175, 1.5], ['monocasco', 184, 2.0], ['jaula', 202, 1.3], ['carroceria', 229, 2.6]].map(([n, f, m]) => ({ n, t: f2t('montaje', f), m }));
export const FAROS = B(41) + 88 / FPS; // se encienden los faros
// Cada frase de la toma: [entra en el tráiler, desde, hasta (en la toma)]. Solo se corta en silencios reales.
export const FRASES = [[0.45, 0.00, 1.53], [3.45, 2.74, 4.54], [6.58, 5.83, 8.15], [10.05, 9.34, 11.46], [13.25, 11.73, 13.81], [16.75, 15.12, 16.51], [19.58, 17.64, 21.14], [24.45, 21.30, 22.71], [26.60, 23.75, 25.11]];
export const en = (i, raw) => FRASES[i][0] + raw - FRASES[i][1]; // instante de la toma → instante del tráiler
// Subtítulos: [frase, instante de la toma en que empieza, texto]. Los tiempos salen de transcribir la propia toma.
export const SUB = [[0, 0, 'AIRE A LA'], [0, 0.62, 'VELOCIDAD'], [0, 1.18, 'DEL SONIDO'], [1, 2.74, 'UN TURBO'], [1, 3.26, 'QUE NUNCA'], [1, 3.82, 'DEJA DE GIRAR'], [2, 5.83, 'MARCHAS'], [2, 6.24, 'QUE ENTRAN'], [2, 6.80, 'EN MILÉSIMAS'], [2, 7.72, 'DE SEGUNDO'], [3, 9.34, 'TRES'], [3, 9.58, 'DIFERENCIALES'], [3, 10.32, 'PURAMENTE'], [3, 10.84, 'MECÁNICOS'], [4, 11.73, 'UNA SUSPENSIÓN'], [4, 12.46, 'QUE ATERRIZA'], [4, 13.24, 'SIN REBOTAR'], [5, 15.12, 'Y FRENOS'], [5, 15.66, 'AL ROJO VIVO'], [6, 17.64, 'ASÍ ES'], [6, 17.98, 'POR DENTRO'], [6, 18.46, 'EL VOLKSWAGEN'], [6, 19.42, 'POLO R'], [6, 20.26, 'PIEZA POR PIEZA']];
