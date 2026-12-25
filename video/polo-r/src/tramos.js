// Tramos del vídeo del cliente (fotogramas de la fuente, a 25 fps y a velocidad real). La imagen y el sonido salen de aquí, así que siempre van juntos.
// f: primer fotograma, n: cuántos, cola: los que sigue durante la transición de salida, g: retoque de color de ese plano [brillo, contraste, saturación, r, g, b] y `zoom` si hay que recortar un borde.
export const TRAMOS = {
  A1: { f: 723, n: 197 }, A2: { f: 2232, n: 124 }, A3: { f: 2546, n: 92 }, A4: { f: 206, n: 63, cola: 12 },
  P1: { f: 1143, n: 175, cola: 20 },
  C1: { f: 3065, n: 77, zoom: [1.16, 0.5, 0.0] },
  P2a: { f: 3264, n: 72 }, P2b: { f: 1710, n: 73 }, P2c: { f: 1828, n: 31, cola: 20 },
  H1: { f: 3737, n: 63 }, H2: { f: 2025, n: 50 },
  D1: { f: 478, n: 70 }, D2: { f: 3193, n: 43 }, D3: { f: 2201, n: 29 }, D4: { f: 290, n: 60 }, D5: { f: 1421, n: 91 },
  P3a: { f: 2843, n: 75 }, P3b: { f: 1904, n: 51 }, P3c: { f: 1056, n: 49 },
  P4a: { f: 12, n: 88 }, P4b: { f: 1573, n: 67 }, P4c: { f: 3677, n: 27 },
  E1: { f: 2741, n: 99 }, F1: { f: 380, n: 64, cola: 20 }, G1: { f: 583, n: 91 }, P5: { f: 3855, n: 180, cola: 20 },
  J1: { f: 920, n: 98, cola: 10 },
  Z1: { f: 2510, n: 36 }, Z2: { f: 2629, n: 26 }, Z3: { f: 3412, n: 213, cola: 12 },
};
