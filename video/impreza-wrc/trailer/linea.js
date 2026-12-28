// Línea de tiempo del tráiler vertical (9:16, 30 s). La comparten el montaje, el plano 3D nuevo y el sonido.
export const W = 1080, H = 1920, FPS = 24, DUR = 30;
// Todo va a compás: 96 pulsaciones por minuto, un tiempo = 0,625 s = 15 fotogramas exactos. Los cortes y los golpes mecánicos caen en un tiempo o en medio.
export const TPO = 0.625, B = (n) => Math.round(n * 15) / FPS;
// Plano final: de B(32) al fin. Segundo del plano en que encaja cada grupo del coche y en que se encienden los faros
export const FINAL = { t0: B(32), dur: DUR - B(32) };
const enF = (n) => B(n) - B(32);
export const ENCAJES = { motor: enF(34), refrigeracion: enF(34) + 0.10, suspension: enF(35), transmision: enF(35) + 0.10, ruedas: enF(36), interior: enF(36.5), jaula: enF(37), carroceria: enF(37.5) }, FAROS = enF(38);
// Cortes: plano del documental, de qué instante a qué instante, qué fotogramas usa [instante, fotograma] y el encuadre vertical [instante, centro x (0..1), ancho del recorte en px, altura del centro en pantalla].
// giro: el plano entero se gira 90° y llena la pantalla sin ampliar (solo secciones y vistas desde arriba, donde no hay un arriba y un abajo); entonces enc es [instante, centro x en la fuente, alto de la fuente que se ve] y cy el centro de esa altura
const MARCHAS = [8, 30.5, 51.5, 71.5, 92.5, 113.5, 134]; // en qué fotograma del documental entra cada marcha: aquí, seis golpes iguales en dos tiempos
// La cámara vuela del diferencial delantero al central y al trasero: se detiene en cada uno y salta deprisa entre ellos
const s5 = (x) => { const u = Math.max(0, Math.min(1, x)); return u * u * u * (u * (u * 6 - 15) + 10); };
const VUELO = Array.from({ length: 31 }, (_, n) => { const a = s5((n - 5) / 6), b = s5((n - 15) / 6), x = (52 + 1.5 * n) * (1 - a) + (94 + 1.2 * (n - 8)) * a; return [B(23) + n / FPS, x * (1 - b) + (143 + 0.5 * (n - 20)) * b]; });
export const CORTES = [
  { id: 'vidrio', t0: B(0), t1: B(3), giro: 90, fot: [[B(0), 0], [B(3), 58]], enc: [[B(0), 0.500, 740], [B(3), 0.505, 860]], cy: 0.50 },
  { id: 'opuestos', t0: B(3), t1: B(6), fot: [[B(3), 14], [2.90, 63], [B(6), 98]], enc: [[B(3), 0.490, 1180, 880], [2.90, 0.495, 1400, 880], [B(6), 0.500, 1330, 880]] },
  { id: 'brida', claro: true, t0: B(6), t1: B(8), fot: [[B(6), 78], [B(8), 124]], enc: [[B(6), 0.655, 760, 900], [B(8), 0.650, 700, 900]] },
  { id: 'sonica', t0: B(8), t1: B(10), giro: 90, fot: [[B(8), 72], [B(10), 150]], enc: [[B(8), 0.600, 780], [B(10), 0.655, 690]], cy: 0.35 },
  { id: 'colectores', t0: B(10), t1: B(12), giro: 90, fot: [[B(10), 92], [B(12), 143]], enc: [[B(10), 0.460, 1000], [B(12), 0.430, 890]], cy: 0.50 },
  { id: 'turbina', t0: B(12), t1: B(16), giro: 90, fot: [[B(12), 52], [B(16), 145]], enc: [[B(12), 0.580, 1000], [B(16), 0.585, 880]], cy: 0.47 },
  { id: 'gota', spp: 8, t0: B(16), t1: B(17), fot: [[B(16), 7], [B(17), 27]], enc: [[B(16), 0.50, 607.5], [B(17), 0.50, 607.5]] },
  { id: 'rocia', t0: B(17), t1: B(19), fot: [[B(17), 14], [B(19), 58]], enc: [[B(17), 0.560, 800, 800], [B(19), 0.530, 860, 800]] },
  { id: 'cajaSec', claro: true, t0: B(19), t1: B(21), giro: 90, fot: MARCHAS.map((f, i) => [B(19) + (i * 5) / FPS, f]), enc: [[B(19), 0.530, 800], [B(20), 0.535, 960], [B(21), 0.575, 900]], cy: 0.46 },
  { id: 'leva', t0: B(21), t1: B(23), fot: [[B(21), 14], [13.75, 47], [B(23), 66]], enc: [[B(21), 0.50, 1010, 880], [B(23), 0.55, 1060, 880]] },
  { id: 'trio', claro: true, t0: B(23), t1: B(25), fot: VUELO, enc: [[B(23), 0.465, 860, 880], [B(23) + 6 / FPS, 0.460, 800, 880], [B(23) + 11 / FPS, 0.448, 800, 880], [B(23) + 16 / FPS, 0.445, 770, 880], [B(23) + 21 / FPS, 0.525, 840, 880], [B(25), 0.528, 760, 880]] },
  { id: 'cerebro', t0: B(25), t1: B(26), giro: 90, fot: [[B(25), 200], [B(26), 219]], enc: [[B(25), 0.500, 1040], [B(26), 0.500, 1000]], cy: 0.50 },
  { id: 'rota', t0: B(26), t1: B(28), fot: [[B(26), 30], [B(28), 100]], enc: [[B(26), 0.310, 800, 900], [B(28), 0.350, 860, 900]] },
  { id: 'despiece', claro: true, t0: B(28), t1: B(32), fot: [[B(28), 14], [B(32), 150]], enc: [[B(28), 0.49, 1250, 900], [B(30), 0.49, 1500, 900], [B(32), 0.49, 1560, 900]] },
  { id: 'trFinal', t0: B(32), t1: DUR, nativo: true, fot: [[B(32), 0], [DUR, 240]] },
];
// Cada frase de la toma: [entra en el tráiler, desde, hasta (en la toma)]. Solo se corta en silencios reales.
export const FRASES = [[0.25, 0.10, 2.94], [3.90, 4.00, 5.95], [6.40, 7.14, 9.98], [10.15, 11.14, 12.49], [12.25, 13.62, 15.62], [14.55, 16.66, 19.14], [17.70, 20.25, 22.04], [20.15, 22.18, 23.06], [23.90, 23.38, 24.68], [25.90, 25.91, 27.32]];
export const en = (i, raw) => FRASES[i][0] + raw - FRASES[i][1]; // instante de la toma → instante del tráiler
// Subtítulos: [frase, instante de la toma en que empieza, texto]. Los tiempos salen de transcribir la toma y ajustarlos con su onda.
export const SUB = [[0, 0.10, 'CUATRO PISTONES'], [0, 1.02, 'QUE BOXEAN'], [0, 1.68, 'A 180 GRADOS'], [1, 4.00, '34 MILÍMETROS'], [1, 5.24, 'PARA RESPIRAR'], [2, 7.14, 'EXPLOSIONES'], [2, 7.88, 'EN EL ESCAPE'], [2, 8.50, 'QUE MANTIENEN'], [2, 9.12, 'VIVO EL TURBO'], [3, 11.14, 'AGUA'], [3, 11.44, 'SOBRE EL'], [3, 11.78, 'INTERCOOLER'], [4, 13.62, 'SEIS MARCHAS'], [4, 14.46, 'SIN SOLTAR'], [4, 15.02, 'EL VOLANTE'], [5, 16.68, 'Y TRES'], [5, 17.06, 'DIFERENCIALES'], [5, 17.70, 'QUE PIENSAN'], [5, 18.22, 'EN PLENA CURVA'], [6, 20.25, 'ASÍ ES'], [6, 20.60, 'POR DENTRO'], [6, 21.09, 'EL SUBARU'], [6, 21.52, 'IMPREZA'], [7, 22.20, 'PIEZA'], [7, 22.52, 'POR PIEZA']];
// Planos recalculados en vertical, al mismo encuadre que su recorte pero a resolución completa: los que el recorte obligaba a ampliar
export const NATIVOS = new Set(['brida', 'gota', 'rocia', 'rota', 'despiece', 'trio']);
// Fotograma (con decimales) del plano del documental en cada instante del tráiler
export const fuente = (k, t) => { let i = 1; while (i < k.fot.length - 1 && t >= k.fot[i][0]) i++; const [a, x] = k.fot[i - 1], [b, y] = k.fot[i]; return x + ((y - x) * (t - a)) / (b - a); };
// Lo que se oye, medido en los propios planos: instante del tráiler en que se ve cada cosa
const visto = (id, f) => { const k = CORTES.find((c) => c.id === id); for (let i = 1; i < k.fot.length; i++) { const [a, x] = k.fot[i - 1], [b, y] = k.fot[i]; if (f >= x && f <= y) return a + ((b - a) * (f - x)) / (y - x); } throw new Error(id + ' ' + f); };
export const OIR = { plano: visto('opuestos', 66), gota: visto('gota', 21.28), marchas: Array.from({ length: 6 }, (_, i) => B(19) + (i * 5) / FPS), leva: visto('leva', 50), trio: [0.5, 9.5, 19.5].map((n) => B(23) + n / FPS) };
// Estallidos del escape [instante, fuerza] y golpes que sacuden la cámara [instante, fuerza, duración]
export const ESTALLIDOS = [[B(10) + 1 / FPS, 0.75], [B(10.5), 0.5], [B(11), 0.85], [B(11.5), 0.55]];
export const IMPACTOS = [[OIR.plano, 0.45, 0.3], [ESTALLIDOS[0][0], 0.8, 0.35], [ESTALLIDOS[2][0], 0.9, 0.35], [FINAL.t0 + ENCAJES.motor, 0.35, 0.3], [FINAL.t0 + ENCAJES.suspension, 0.35, 0.3], [FINAL.t0 + ENCAJES.ruedas, 0.4, 0.3], [FINAL.t0 + ENCAJES.jaula, 0.3, 0.3], [FINAL.t0 + ENCAJES.carroceria, 1.0, 0.5]];
