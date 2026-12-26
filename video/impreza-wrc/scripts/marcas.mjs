// Logotipos del coche redibujados en vectorial a partir de las fotos y del plano. Línea base en y=0, hacia arriba negativo; altura H de mayúscula.
const g = (t, s) => `<g transform="${t}">${s}</g>`;
export const AM = '#e2e58c', AM2 = '#d3e046', CY = '#2c9fcb', BL = '#f4f6f5';
// SUBARU: letra ancha de trazo recto con esquinas redondeadas (altura 100, ancho 866)
const LS = [
  [128, '<path d="M125,-88.5 H27 a15.5,15.5 0 0 0 -15.5,15.5 V-65.5 a15.5,15.5 0 0 0 15.5,15.5 H101 a15.5,15.5 0 0 1 15.5,15.5 V-27 a15.5,15.5 0 0 1 -15.5,15.5 H3"/>'],
  [128, '<path d="M11.5,-100 V-27 a15.5,15.5 0 0 0 15.5,15.5 H101 a15.5,15.5 0 0 0 15.5,-15.5 V-100"/>'],
  [128, '<path d="M0,-88.5 H98 a13,13 0 0 1 13,13 V-65 a14,14 0 0 1 -14,14.5 H20 M98,-50.5 h4 a14.5,14.5 0 0 1 14.5,14.5 V-26 a14.5,14.5 0 0 1 -14.5,14.5 H0 M11.5,-100 V0"/>'],
  [142, '<path class="f" fill-rule="evenodd" d="M0,0 L35,-84 Q42,-100 58,-100 H84 Q100,-100 107,-84 L142,0 H115 L106.5,-21 H35.5 L27,0 Z M44,-42 H98 L85,-73 Q83,-77.5 78,-77.5 H64 Q59,-77.5 57,-73 Z"/>'],
  [130, '<path d="M0,-88.5 H100 a14,14 0 0 1 14,14 V-56 a14,14 0 0 1 -14,14 H20 M11.5,-100 V0"/><path class="f" d="M64,-46 H94 L130,0 H98 Z"/>'],
  [128, '<path d="M11.5,-100 V-27 a15.5,15.5 0 0 0 15.5,15.5 H101 a15.5,15.5 0 0 0 15.5,-15.5 V-100"/>']];
export const anchoSubaru = LS.reduce((a, b) => a + b[0], 0) + 15 * 5;
export const subaru = (h, c = AM, incl = 0) => { let x = 0, s = ''; for (const [w, d] of LS) { s += g(`translate(${x} 0)`, d.replaceAll('class="f"', `fill="${c}" stroke="none"`)); x += w + 15; } return g(`scale(${h / 100}) skewX(${-incl})`, `<g fill="none" stroke="${c}" stroke-width="23">${s}</g>`); };
// PIRELLI: P con el ojo estirado sobre el resto (alto 100, ancho 462)
export const pirelli = (h, c = AM2) => { const l = (x, d) => g(`translate(${x} 0)`, d); return g(`scale(${h / 100})`, `<g fill="${c}"><path fill-rule="evenodd" d="M0,-100 H444 a18,18 0 0 1 0,36 H46 V0 H0 Z M46,-85 V-77 H384 a6,6 0 0 0 0,-8 Z"/>${l(66, '<path d="M0,-55 H28 V0 H0 Z"/>')}${l(112, '<path fill-rule="evenodd" d="M0,-55 H56 Q82,-55 82,-37 Q82,-25 66,-20 L84,0 H50 L36,-18 H28 V0 H0 Z M28,-41 V-31 H46 Q53,-31 53,-36 Q53,-41 46,-41 Z"/>')}${l(210, '<path d="M0,-55 H64 V-42 H28 V-34 H60 V-22 H28 V-13 H64 V0 H0 Z"/>')}${l(290, '<path d="M0,-55 H28 V-13 H58 V0 H0 Z"/>')}${l(358, '<path d="M0,-55 H28 V-13 H58 V0 H0 Z"/>')}${l(424, '<path d="M0,-55 H28 V0 H0 Z"/>')}</g>`); };
// STi: trazo doble con la S abierta sobre la T (alto 100, ancho 156)
export const sti = (h, c = BL) => g(`scale(${h / 100})`, `<g fill="none" stroke="${c}" stroke-width="9.5" stroke-linejoin="miter" stroke-miterlimit="6"><path d="M2,-7 H46 a16,16 0 0 0 16,-16 V-24 a16,16 0 0 0 -16,-16 H24 M50,-23.5 H25 a15,15 0 0 1 -15,-15 V-42 a16,16 0 0 1 16,-16 H112 L122,-78 H138 L128.5,-56"/><path d="M24,-40 H72 V-2 M84.5,-2 V-40.5 H114 L98,-2 M112.5,-2 L130,-47"/></g>`);
export const alcon = (h, c = AM2) => g(`scale(${h / 100})`, `<text font-family="A" font-weight="900" font-size="150" letter-spacing="-3" style="font-stretch:100%" fill="${c}">alcon</text>`);
export const hella = (h, c = BL) => g(`scale(${h / 100}) skewX(-8)`, `<text font-family="A" font-weight="800" font-size="138" letter-spacing="-4" style="font-stretch:112%" fill="${c}">Hella</text>`);
export const robin = (w, c = AM2) => g(`scale(${w / 200})`, `<ellipse cx="100" cy="-52" rx="95" ry="51" fill="none" stroke="${c}" stroke-width="8.5"/><path fill="${c}" d="M42,-88 L58,-90 Q62,-101 74,-101 L75,-116 L102,-126 Q92,-116 93,-104 L118,-105 L145,-136 L150,-133 L128,-102 Q116,-96 112,-88 Q122,-80 138,-78 Q124,-62 104,-68 Q94,-72 92,-78 Q70,-74 58,-82 Z"/><text x="102" y="-34" text-anchor="middle" font-family="A" font-weight="800" font-size="52" letter-spacing="-1" style="font-stretch:100%" fill="${c}">Robin</text><path d="M52,-24 H166" stroke="${c}" stroke-width="5"/>`);
export const texto = (t, h, c = BL, o = {}) => g(`scale(${h / 100}) skewX(${-(o.incl ?? 0)})`, `<text font-family="${o.f ?? 'A'}" text-anchor="${o.an ?? 'start'}" font-weight="${o.w ?? 800}" font-size="145.6" letter-spacing="${o.ls ?? 0}" style="font-stretch:${o.st ?? 100}%" fill="${c}">${t}</text>`);
// Estrella de cuatro puntas y cometa de Subaru, en milímetros del plano (x hacia atrás, z altura)
const est = (x, z, a, b) => { const k = 0.065, q = 0.085; return `M${x - a},${-z} Q${x - a * k},${-z - b * q} ${x},${-z - b} Q${x + a * k},${-z - b * q} ${x + a},${-z} Q${x + a * k},${-z + b * q} ${x},${-z + b} Q${x - a * k},${-z + b * q} ${x - a},${-z} Z`; };
const P = (s) => s.trim().split(/\s+/).map((t) => (t.includes(',') ? t.replace(/^([A-Z]?)(-?[\d.]+),(-?[\d.]+)$/, (m, c, x, z) => `${c}${x},${-z}`) : t)).join(' ');
const COMETA = [
  P('M2425,874 C2240,876 1960,858 1760,826 C1560,794 1350,730 1220,662 C1140,618 1112,560 1118,514 C1126,452 1230,404 1360,384 C1480,368 1600,366 1706,370 L1706,380 C1600,384 1500,404 1430,440 C1378,466 1352,512 1356,556 C1362,624 1470,690 1600,736 C1740,784 1900,816 2060,832 C2200,846 2330,860 2425,870 Z'),
  P('M1716,697 C1900,742 2060,772 2200,808 C2290,832 2360,848 2412,862 C2330,828 2250,792 2160,758 C2050,718 1950,694 1852,670 Z'),
  P('M1896,630 C2010,664 2110,704 2210,744 C2270,768 2320,782 2358,790 C2310,762 2250,726 2170,690 C2090,654 2020,620 1952,588 Z')];
const ESTR = [[1578, 600, 130, 92], [1823, 620, 56, 42], [1722, 543, 56, 42], [1860, 543, 56, 42], [1640, 483, 56, 42], [1788, 483, 56, 42]];
export const cometa = (c = AM, s = CY) => { const d = COMETA.join(' ') + ' ' + ESTR.map((e) => est(...e)).join(' '); return (s ? `<path d="${d}" fill="${s}" transform="translate(9 10)"/>` : '') + `<path d="${d}" fill="${c}"/>`; };
export const css = (f64) => `@font-face{font-family:A;src:url(data:font/woff2;base64,${f64('archivo.woff2')});font-weight:100 900;font-stretch:62% 125%}@font-face{font-family:AI;src:url(data:font/woff2;base64,${f64('archivo-italic.woff2')});font-weight:100 900;font-stretch:62% 125%}`;
