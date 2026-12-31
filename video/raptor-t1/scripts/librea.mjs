// Decoración del Raptor T1+ en milímetros sobre la carrocería: costados (x, z) y planta (x, y). Las posiciones salen de las fotos enderezadas sobre el modelo.
// Cada textura son dos pasadas: color y acabado (el acabado va en el alfa: 1 pintura, 0,8 vinilo, 0,3 fibra vista).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'module'; import { spawnSync } from 'node:child_process'; import * as M from './marcas.mjs';
const { chromium } = createRequire(import.meta.url)('playwright-core'); const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); const f64 = (f) => fs.readFileSync(path.join(R, 'assets/fonts', f)).toString('base64');
const { C, g, p, tr, txt } = M; const FIBRA = '#1a1d23', FIBRA2 = '#14161a';
const pts = (s) => s.trim().split(/\s+/).map((q) => q.split(',').map(Number));
// curva suave por puntos (Catmull-Rom → Bézier)
const cv = (P, ini = 'M') => { let d = `${ini}${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; const k = 1 / 6; d += `C${(b[0] + (c[0] - a[0]) * k).toFixed(1)},${(b[1] + (c[1] - a[1]) * k).toFixed(1)} ${(c[0] - (e[0] - b[0]) * k).toFixed(1)},${(c[1] - (e[1] - b[1]) * k).toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`; } return d; };
const cinta = (a, b, c = C.blanco, k = 's') => p(cv(a) + cv([...b].reverse(), 'L') + 'Z', c, k); // banda entre dos bordes
const poli = (P, c, k = 'm') => p('M' + P.map((q) => q.join(',')).join('L') + 'Z', c, k);
const seg = (s) => { const L = s.trim().split(/\s+/).map((q) => q.split(/[:/]/).map(Number)); return [L.map(([x, a]) => [x, a]), L.map(([x, , b]) => [x, b])]; };
const fibra = (P, c = FIBRA) => poli(P, c, 'c');

// ───── costado: x hacia atrás, z hacia arriba. der: costado derecho (los rótulos, vistos desde la derecha)
export function lado(der) {
  const m = (x, z, s, giro = 0) => g(`translate(${x} ${-z}) scale(${der ? -1 : 1} 1) rotate(${giro})`, s); const zz = (P) => P.map(([x, z]) => [x, -z]); let o = '';
  o += `<rect x="-700" y="-1850" width="4700" height="1850" fill="${C.azul}" data-k="m"/>`; // azul Ford
  // puerta: marino con el disco del sol y el toro
  o += poli(zz([[500, 1228], [905, 1228], [905, 1260], [1500, 1262], [1850, 1352], [2290, 1400], [2290, 780], [500, 780]]), C.marino);
  o += `<clipPath id="pu"><path d="M400,-1228H2400V-700H400Z"/></clipPath><g clip-path="url(#pu)"><circle cx="1011.6" cy="-1160" r="339.4" fill="${C.amarillo}" data-k="s"/></g>`;
  const T = M.TZ.toroPuerta, cu = `M1052,-968 C1030,-958 1012,-946 998,-932 C1016,-937 1034,-944 1052,-947Z M1052,-950 C1034,-941 1018,-930 1006,-919 C1022,-921 1038,-924 1052,-925Z`;
  o += `<path d="${T}" fill="${C.blanco}" stroke="${C.blanco}" stroke-width="34" stroke-linejoin="round" data-k="s"/><path d="${cu}" fill="${C.blanco}" stroke="${C.blanco}" stroke-width="30" stroke-linejoin="round" data-k="s"/><path d="${T}" fill="${C.rojo}" data-k="s"/><path d="${cu}" fill="${C.rojo}" data-k="s"/>`;
  // zarpazos azules al pie del montante y marinos en la aleta trasera
  const z = (a, b, c) => cinta(zz(pts(a)), zz(pts(b)), c, 'm');
  o += z('1850,1351 1890,1367 1950,1374 2010,1364 2060,1338 2110,1314 2152,1302', '1885,1350 1930,1351 1975,1335 2020,1312 2075,1299 2115,1294 2152,1296', C.azul) + z('1982,1384 2040,1386 2100,1372 2160,1348 2225,1336', '2010,1374 2060,1359 2110,1335 2165,1314 2222,1312', C.azul) + z('2110,1408 2180,1398 2240,1378 2290,1352', '2130,1395 2180,1374 2235,1346 2290,1326', C.azul);
  o += z('2330,1150 2368,1122 2402,1080 2432,1026 2462,992 2500,966', '2330,1140 2356,1100 2384,1054 2412,1008 2450,984 2500,964', C.marino) + z('2292,1112 2320,1078 2352,1046 2388,1020 2420,1006', '2290,1090 2312,1052 2342,1022 2380,1004 2420,1000', C.marino);
  // aleta trasera
  o += m(der ? 3169 : 3146, 1241, M.raptor(1342));
  // flanco, estribo y bajos: fibra vista
  return o; }
const costado = (der) => { const m = (x, z, s, giro = 0) => g(`translate(${x} ${-z}) scale(${der ? -1 : 1} 1) rotate(${giro})`, s); return {
  chapa: lado(der),
  fibra: `<rect x="-700" y="-1850" width="4700" height="1850" fill="${FIBRA2}" data-k="c"/><rect x="-700" y="-1850" width="4700" height="700" fill="${FIBRA}" data-k="c"/>` + m(2625, 1497, M.ford(260, 100)) + m(2645, 1417, M.racing(310, 25))
    + poli([[1604, -573], [2562, -573], [2562, -568], [1601, -568]], '#d9dbdd', 's') + poli([[1599, -564], [2562, -564], [2562, -516], [1570, -516]], '#a8261d', 's') + m(2100, 531, txt('BATTERIES', 0, 0, 34, 210, '#f0e4de', { f: 'AI', w: 760, st: 110 }))
    + m(1112, 711, g('skewX(-29)', M.redbull(580, 92, 9)), -2.9) + m(1703, 745, M.castrol(353)) + m(2020, 776, M.fox(190)) + m(2327, 829, M.bmc(118)) + m(2288, 723, g('skewX(-12)', M.method(282))) + m(2085, 580, M.optima(316)) + `<rect x="2264" y="-680" width="112" height="162" rx="30" fill="${FIBRA2}" data-k="c"/>` + m(2320, 600, M.espiral(150)) }; };

// ───── planta: X = x, Y = y (derecha del coche hacia abajo). de(): se lee desde delante; at(): desde atrás; ld/li: desde cada costado
const de = (x, y, s) => g(`matrix(0 -1 -1 0 ${x} ${y})`, s), at = (x, y, s) => g(`matrix(0 1 1 0 ${x} ${y})`, s), ld = (x, y, s, r = 0) => g(`matrix(-1 0 0 1 ${x} ${y}) rotate(${r})`, s), li = (x, y, s, r = 0) => g(`matrix(1 0 0 -1 ${x} ${y}) rotate(${r})`, s);
export function planta() { let o = `<rect x="-700" y="-1200" width="4700" height="2400" fill="${C.marino}" data-k="m"/>`; const W = (a, b) => cinta(pts(a), pts(b));
  const iz = (s) => pts(s).map(([x, y]) => [x + (y < -450 ? (-y - 450) * (0.155 + 0.00022 * x) : 0), y + 22]); // corrección de la toma del capó por la izquierda
  // capó, mitad derecha
  const RbA = pts('360,690 300,680 230,682 170,700 100,745 50,800 0,870 -20,905 -30,950 -60,995 -80,1040');
  o += p(cv(RbA) + 'L' + cv([[-80, 1040], [-250, 1040], [-435, 1030], [-500, 960], [-570, 870], [-640, 790]]).slice(1) + 'L-800,790L-800,1300L1000,1300L1000,640L420,660Z', C.azul, 'm');
  o += W('-435,1015 -400,960 -330,870 -245,740 -200,690 -150,620 -100,560 -50,520 20,500 100,512 180,535 300,560', '-320,1030 -300,1025 -270,990 -258,950 -250,900 -220,830 -160,745 -100,690 -50,630 0,590 50,560 100,545 200,550 300,562');
  o += W('-215,1035 -190,1010 -140,980 -130,950 -130,920 -120,890 -85,830 -30,760 50,690 120,645 200,625 260,630 340,655 385,672', '-80,1040 -60,995 -30,950 -20,905 0,870 50,800 100,745 170,700 230,682 300,680 360,690 385,674');
  o += p(cv(pts('10,1040 80,965 140,905 190,850 230,800 290,755 380,735')) + cv(pts('390,790 320,825 275,880 225,940 160,1000 90,1040'), 'L') + 'Z', C.marino, 'm');
  // capó, mitad izquierda
  const LaO = '-612,-595 -575,-600 -540,-625 -500,-690 -450,-775 -400,-860 -360,-910 -320,-932 -270,-940 -200,-938 -140,-925 -90,-900 -40,-870 20,-835 80,-805 130,-790 200,-783 340,-785', LaI = '-625,-473 -560,-475 -520,-488 -480,-520 -440,-560 -420,-590 -395,-660 -365,-730 -320,-800 -280,-855 -235,-888 -180,-902 -130,-897 -85,-875 -35,-845 0,-820 50,-785 100,-750 150,-733 220,-722 300,-722';
  o += p(cv(iz(LaO)) + 'L460,-790L1000,-790L1000,-1300L-800,-1300L-800,-595Z', C.azul, 'm') + cinta([[-700, -560], ...iz(LaO), [470, -745]], [[-700, -440], ...iz(LaI), [420, -690]]);
  o += cinta(iz('-350,-560 -300,-620 -250,-700 -200,-760 -150,-800 -100,-818 -60,-820 -20,-810 40,-780 100,-730 160,-690 220,-675 285,-668'), iz('-360,-560 -270,-557 -240,-575 -210,-610 -170,-655 -130,-700 -80,-735 -20,-750 40,-748 80,-735 130,-700 180,-670 205,-648 285,-664'));
  o += cinta(iz('-175,-550 -120,-575 -60,-610 0,-645 50,-668 100,-672 150,-660 205,-648 290,-660'), iz('-175,-553 -110,-545 -40,-543 0,-555 40,-580 90,-598 140,-603 200,-590 255,-575 290,-600'));
  o += p(cv(iz('-530,-920 -470,-940 -400,-965 -330,-978 -260,-980 -200,-975 -130,-955 -60,-920 -20,-895 30,-875 100,-870 250,-862 310,-880')) + cv(iz('330,-900 290,-930 260,-955 200,-970 120,-978 0,-975 -60,-985 -150,-1000 -250,-1003 -350,-1000 -430,-990 -500,-975 -530,-960'), 'L') + 'Z', C.marino, 'm');
  o += de(-520, 0, M.ford(420, 156)) + de(-228, 2, M.redbull(812, 186, 24)) + de(60, 3, M.toros(812, 236, 143, 2));
  for (const [x, y, sx] of [[390, 860, 500], [415, -830, 505]]) { o += g(`translate(${x} ${y})`, `<circle r="50" fill="${C.rojo}" data-k="s"/><circle r="40" fill="${C.blanco}" data-k="s"/>`) + de(x, y, txt('E', 0, 22, 62, 0, C.rojo, { w: 800, st: 100 })); }
  o += ld(28, 1086, M.raptor(610, { borde: false }), 0) + li(66, -1050, M.raptor(630, { borde: false }), -3.4);
  // banda del parabrisas
  o += `<rect x="1008" y="-720" width="112" height="1440" fill="#b3161d" data-k="s"/>` + de(1064, 395, txt('DREAM. DARE. LIVE IT.', 0, 13, 38, 270, '#f3c233', { f: 'AI', w: 800, st: 100 })) + de(1064, -400, txt('DREAM. DARE. LIVE IT.', 0, 13, 38, 270, '#f3c233', { f: 'AI', w: 800, st: 100 })) + `<rect x="1022" y="-128" width="84" height="268" rx="6" fill="${C.verde}" data-k="s"/>` + de(1064, 6, txt('SAUDI ARABIA', 0, 12, 34, 232, C.blanco, { w: 700, st: 96 })) + de(1064, 212, M.tuareg(72)) + de(1064, -196, M.tuareg(72));
  // techo: hombros azules y franjas
  const Rr = seg('1090:520/560 1130:520/555 1250:512/545 1330:500/525 1400:455/490 1500:400/440 1600:370/408 1700:312/352 1800:272/312 1950:245/285 2050:225/265 2150:210/235 2250:215/250 2330:250/300 2400:330/420 2450:420/500 2500:500/550 2600:578/580');
  o += p(cv([[1080, 556], [1130, 555], [1250, 545], [1330, 525], [1400, 490], [1500, 440], [1600, 408], [1700, 352], [1800, 312], [1950, 285], [2050, 265], [2150, 235], [2205, 238]]) + 'L2205,760L1000,760Z', C.azul, 'm');
  o += cinta(pts('1270,650 1400,606 1500,570 1600,544 1750,522 1900,514 1990,520'), pts('1300,656 1400,632 1500,602 1600,572 1750,548 1900,536 1990,522'), C.marino, 'm');
  const IzE = seg('1100:-510/-590 1230:-510/-655 1330:-502/-640 1450:-495/-590 1600:-490/-565 1700:-505/-580 1800:-545/-625 1900:-556/-638 2050:-550/-632 2150:-530/-610 2250:-490/-570 2350:-420/-500 2430:-340/-420 2500:-250/-340 2540:-165/-270 2570:-90/-165 2590:-20/-60');
  const IzI = seg('1240:-425/-448 1330:-420/-458 1450:-415/-455 1600:-415/-455 1780:-415/-455 1850:-398/-456 1930:-368/-458 2000:-372/-458 2100:-358/-440 2200:-330/-405 2300:-250/-340 2380:-200/-300 2440:-170/-230 2470:-165/-190');
  o += p(cv([[1420, -452], [1600, -452], [1780, -452], [1930, -455], [2000, -456], [2100, -438], [2200, -403]]) + 'L2205,-512' + cv([[2150, -532], [2050, -552], [1900, -558], [1800, -547], [1700, -507], [1600, -492], [1450, -497]], 'L') + 'Z', C.azul, 'm');
  o += p(cv([[1090, -588], [1230, -652], [1330, -638], [1450, -588], [1600, -563], [1700, -578], [1800, -623], [1900, -636], [2050, -630], [2150, -608], [2205, -590]]) + 'L2205,-800L1000,-800L1000,-588Z', C.azul, 'm');
  // fuera de las franjas, la zaga es fibra
  o += p('M2205,620L2205,243' + cv([[2250, 250], [2330, 300], [2400, 420], [2450, 500], [2500, 550], [2600, 579], [2705, 582], [2800, 625], [2900, 648], [3050, 650], [3200, 625], [3400, 570], [3640, 500]], 'L') + 'L3700,900L2205,900Z', FIBRA, 'c');
  o += p('M2205,-655' + cv([[2320, -641], [2380, -630], [2500, -575], [2650, -545], [2900, -540], [3050, -545], [3200, -595], [3390, -605], [3640, -640]], 'L') + 'L3700,-900L2205,-900Z', FIBRA, 'c');
  o += cinta(...Rr) + cinta(...IzE) + cinta(...IzI);
  // zarpazo blanco delantero izquierdo del techo (junto a la rampa)
  o += p('M1090,-355' + cv([[1130, -372], [1210, -352], [1290, -322], [1370, -262], [1420, -236], [1462, -232]], 'L') + 'L1462,-296' + cv([[1400, -330], [1320, -385], [1250, -432], [1210, -446], [1090, -446]], 'L') + 'Z', C.blanco);
  o += W('2110,-45 2160,-12 2210,22 2262,45', '2110,-45 2150,-2 2200,45 2262,80') + W('2100,-75 2160,-60 2210,-40 2262,-22', '2108,-110 2160,-112 2210,-110 2262,-106') + W('2050,-240 2110,-205 2180,-170 2262,-146', '2056,-275 2120,-262 2190,-222 2262,-190') + W('2110,-290 2160,-285 2232,-296', '2118,-315 2165,-316 2232,-304') + W('1890,-150 1960,-120 2040,-72 2070,-60', '1900,-172 1970,-150 2040,-98 2070,-62');
  o += W('2590,-60 2596,40 2602,120 2612,300 2640,450 2700,560 2800,625 2900,648 3050,650 3200,625 3400,570 3645,498', '2598,-60 2608,40 2616,120 2650,350 2700,480 2780,570 2880,600 3000,603 3150,580 3300,530 3620,420 3645,410');
  o += W('2470,140 2520,170 2560,250 2582,345', '2440,140 2495,205 2550,225 2582,345'); // zarpazo que asomaba tras la placa
  o += W('2320,-640 2450,-550 2560,-480 2650,-460 2900,-465 3100,-490 3250,-520 3390,-555 3500,-592', '2322,-642 2380,-630 2500,-575 2650,-545 2900,-540 3050,-545 3200,-595 3390,-604 3500,-600');
  o += poli([[3435, 450], [3445, 345], [3645, 200], [3645, 345]], C.blanco, 's') + poli([[3445, 145], [3450, 45], [3645, -190], [3645, -10]], C.blanco, 's') + poli([[3460, -245], [3440, -400], [3545, -530], [3645, -520], [3645, -410]], C.blanco, 's');
  o += at(2890, 10, M.toros(850, 250, 182, 6)) + at(3222, 18, M.redbull(806, 214, 24)); // zaga: se lee desde atrás
  // rampa de la toma: óvalo Ford y RACING, desde delante
  o += de(1160, 0, M.racing(664, 74)) + de(1340, 0, M.ford(560, 205));
  o += `<rect x="2140" y="246" width="50" height="132" rx="3" fill="#e9ebee" data-k="s"/>`;
  return o; }

const PX = +(process.env.PX ?? 1.7); const L = 4700, H = 1850, A = 2400; const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] }); fs.mkdirSync(path.join(R, 'build/hojas'), { recursive: true });
const hojas = { sup: [L, A, '-700 -1200 4700 2400', planta()] }; for (const [n, d] of [['izq', false], ['der', true]]) for (const [k, s] of Object.entries(costado(d))) hojas[`${n}_${k}`] = [L, H, '-700 -1850 4700 1850', s];
const TONO = { m: '#ffffff', s: '#cccccc', c: '#4d4d4d' }; const mas = Object.entries(TONO).map(([k, t]) => `[data-k="${k}"]:not([fill="none"]){fill:${t}!important}[data-k="${k}"][stroke]:not([stroke="none"]){stroke:${t}!important}`).join('');
const sel = process.argv.slice(2); await Promise.all(Object.entries(hojas).filter(([n]) => !sel.length || sel.includes(n)).map(async ([n, [w, h, vb, s]]) => { const q = await b.newPage({ viewport: { width: Math.round(w * PX), height: Math.round(h * PX) } }); for (const [suf, css] of [['', ''], ['_k', mas]]) { await q.setContent(`<style>${M.css(f64)}body{margin:0}svg{display:block}${css}</style><svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * PX)}" height="${Math.round(h * PX)}" viewBox="${vb}">${s}</svg>`); await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(150); await q.screenshot({ path: path.join(R, 'build/hojas', n + suf + '.png') }); } await q.close(); }));
await b.close(); const r = spawnSync('/tmp/claude-0/s/669353113337/scratchpad/venv/bin/python', [path.join(R, 'scripts/une-librea.py'), ...sel], { stdio: 'inherit' }); process.exit(r.status);
