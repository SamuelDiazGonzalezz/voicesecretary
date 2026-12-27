// Tramos del vídeo del cliente, a velocidad real: un fotograma de la fuente (23,976 por segundo) por cada fotograma del montaje. Imagen y sonido salen de aquí, así que siempre van juntos.
// f: primer fotograma, n: cuántos, cola: los que sigue durante la transición de salida, c: recorte [x, y, ancho] en fracciones de la fuente 2:1 (el de serie deja fuera la franja inferior), p: [x, y] del recorte al final, para acompañar al coche, g: retoque [brillo, contraste, saturación, r, g, b]
const INT = [0.022, 1.06, 1.02, 1.0, 1.0, 1.03]; // cámara interior: se levantan las sombras
export const TRAMOS = {
  // presentación: de frente por el barro, cruzado en la horquilla y campo a través
  A1: { f: 1377, n: 27 }, A3: { f: 1708, n: 26, c: [0.0, 0.05, 0.80], p: [0.145, 0.05] }, A2: { f: 1404, n: 59, cola: 18, c: [0.0, 0.06, 0.80], p: [0.20, 0.06] },
  // pausa 1: empieza el tramo
  B1: { f: 764, n: 144, cola: 18, g: INT },
  // ingeniería de competición, en la asistencia
  C1: { f: 162, n: 61, c: [0.10, 0.02, 0.78] },
  // pausa 2: acelera en la recta
  D1: { f: 3541, n: 120, cola: 18, g: INT },
  // levanta el pie a la entrada de una curva
  E1: { f: 2925, n: 60, g: INT },
  // primeras asistencias
  F1: { f: 24, n: 34 },
  // pausa 3: de dentro a fuera, y el lateral con la mecánica a la vista
  G1: { f: 2712, n: 44, g: INT }, G2: { f: 2756, n: 88, cola: 18, c: [0.16, 0.10, 0.70] },
  // evoluciones más icónicas
  H1: { f: 4835, n: 74, c: [0.10, 0.0, 0.76] }, H2: { f: 4909, n: 16, c: [0.0, 0.0, 0.76] },
  // sin soltar el volante
  I1: { f: 3045, n: 71, g: INT },
  // horquilla y pausa 4
  J1: { f: 4926, n: 65, c: [0.12, 0.0, 0.77] }, J2: { f: 1918, n: 124, cola: 20, g: INT },
  // asistencia de veinte o treinta minutos
  K1: { f: 218, n: 48, c: [0.08, 0.0, 0.78] }, K2: { f: 70, n: 20 }, K3: { f: 90, n: 70, c: [0.02, 0.10, 0.78] },
  // curva húmeda, gravilla y pausa 5
  M1: { f: 655, n: 105 }, M2: { f: 1760, n: 42, cola: 20, g: INT },
  // cruzado respecto al viento
  N1: { f: 3914, n: 108 },
  // rasantes, curvas de alta velocidad y pausa 6
  O1: { f: 3345, n: 61, g: INT }, O2: { f: 3724, n: 172, cola: 14, g: INT },
  // el caos de un tramo
  Q1: { f: 4226, n: 19, g: INT }, Q2: { f: 4418, n: 19, g: INT }, Q3: { f: 4480, n: 19, g: INT },
  // despedida
  Z1: { f: 4749, n: 29 }, Z2: { f: 4778, n: 57 },
};
