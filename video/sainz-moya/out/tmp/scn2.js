// ---------------------------------------------------------------------------
// Escenas (2/2): Margam 1998, la madurez, el idioma propio y Asturias.

// «Llegaron al último rally de la temporada, en Gran Bretaña, con el tercer título mundial en la mano. Solo necesitaban
// terminar cuartos. Tommi Mäkinen había abandonado el primer día por un golpe.»
function sStandings(t, s0, s1) {
  bg(); dots(0.025);
  const x = 1060, y0 = 360, rowH = 112;
  for (let i = 0; i < 6; i++) {
    const p = ease.outExpo(prog(t, s0 + 0.3 + i * 0.1, s0 + 0.9 + i * 0.1));
    const y = y0 + i * rowH, ok = i < 4;
    ctx.save(); ctx.globalAlpha = p * (ok ? 1 : 0.35); ctx.fillStyle = i === 3 ? 'rgba(233,168,37,0.16)' : 'rgba(232,233,230,0.05)'; rr(ctx, x, y, 680, rowH - 16, 10); ctx.fill(); ctx.restore();
    label(ctx, `${i + 1}.º`, x + 30, y + 60, ok ? COLOR.paper : DIM, p, { size: 34, spacing: 0, weight: 800 });
  }
  const lp = ease.out(prog(t, at(77, 0.2), at(77, 0.8)));
  ctx.save(); ctx.globalAlpha = lp; ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 4; rr(ctx, x - 6, y0 - 6, 692, rowH * 4 - 4, 14); ctx.stroke(); ctx.restore();
  label(ctx, 'BASTABA CON ACABAR AQUÍ', x + 660, y0 + rowH * 3 + 60, COLOR.yellow, lp, { size: 20, spacing: 5, weight: 800, align: 'right' });
  // Mäkinen, fuera.
  const mp = prog(t, at(78, 0.2), at(78, 0.8));
  label(ctx, 'Tommi Mäkinen', M, 720, COLOR.paper, mp, { size: 48, spacing: 0, weight: 700 });
  label(ctx, 'ABANDONÓ EL PRIMER DÍA POR UN GOLPE', M, 770, DIM, prog(t, at(78, 0.6), at(78, 1.2)), { size: 20, spacing: 5, weight: 800 });
  const sp = prog(t, at(78, 1.6), at(78, 2.1));
  if (sp > 0) { ctx.save(); ctx.strokeStyle = COLOR.red; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(M - 10, 704); ctx.lineTo(M - 10 + 370 * ease.inOut(sp), 704); ctx.stroke(); ctx.restore(); }
  const swap = prog(t, at(77, -0.3), at(77, 0.1)), swap2 = prog(t, at(79, -0.3), at(79, 0.1));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'GRAN BRETAÑA · ÚLTIMO RALLY', M, 200, s0 + 0.1); lines(t, ['El tercer título', 'en la mano'], M, 300, 92, 88, at(76, 0), { maxW: 850 }); ctx.restore();
  ctx.save(); ctx.globalAlpha = swap * (1 - swap2); tag(t, 'SOLO NECESITABAN', M, 200, at(77, 0)); lines(t, ['Terminar cuartos'], M, 300, 92, 88, at(77, 0.1), { maxW: 850, colors: [COLOR.yellow] }); ctx.restore();
  if (swap2 > 0) { tag(t, 'TODO A FAVOR', M, 200, at(79, 0)); lines(t, ['El camino estaba', 'despejado'], M, 300, 92, 88, at(79, 0.1), { maxW: 850 }); }
}

// «…en el bosque de Margam, a apenas trescientos metros de la línea de meta, el motor del Corolla dijo basta y se
// incendió.»
function sMargam300(t, s0, s1) {
  bg(); dots(0.02);
  const x0 = 240, x1 = 1680, y = 720;
  const finishX = x1;
  // El tramo (vista lineal) con la meta al final.
  const lp = ease.inOut(prog(t, s0 + 0.2, s0 + 1.2));
  ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, lp), y); ctx.stroke(); ctx.restore();
  // Bandera de meta (damero).
  ctx.save(); ctx.globalAlpha = lp; for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { ctx.fillStyle = (i + j) % 2 ? COLOR.paper : '#16181C'; ctx.fillRect(finishX + i * 14, y - 84 + j * 14, 14, 14); } ctx.fillStyle = COLOR.paper; ctx.fillRect(finishX - 3, y - 90, 3, 90); ctx.restore();
  label(ctx, 'META', finishX + 28, y + 50, COLOR.paper, lp, { size: 22, spacing: 6, weight: 800, align: 'center' });
  // El coche avanza y se para a 300 m de la meta (la escala de la línea: 2 km).
  const stopX = lerp(x0, x1, 1 - 300 / 2000);
  const run = ease.out(prog(t, at(81, 0), at(83, 0.6)));
  const cx = lerp(x0 + 40, stopX, run);
  const fail = ease.out(prog(t, at(84, 0.4), at(84, 1.2)));
  ctx.save(); ctx.translate(cx, y); ctx.fillStyle = fail > 0.5 ? COLOR.red : COLOR.paper; rr(ctx, -46, -34, 92, 26, 8); ctx.fill(); ctx.fillStyle = '#16181C'; ctx.beginPath(); ctx.arc(-26, -6, 10, 0, Math.PI * 2); ctx.arc(26, -6, 10, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // Distancia restante.
  const dp = prog(t, at(83, 0), at(83, 0.6));
  if (dp > 0) dimLine(stopX, finishX, y + 110, dp, COLOR.yellow, '300 M');
  // Fallo del motor: el humo sube, sin partículas de adorno; una columna que se ensancha.
  if (fail > 0) {
    for (let k = 0; k < 5; k++) {
      const u = ((t * 0.35 + k / 5) % 1);
      ctx.save(); ctx.globalAlpha = fail * 0.35 * (1 - u); ctx.fillStyle = '#8A8D92';
      ctx.beginPath(); ctx.ellipse(cx + 20 + u * 60, y - 50 - u * 300, 30 + u * 90, 20 + u * 60, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.globalAlpha = fail; const fg = ctx.createRadialGradient(cx + 30, y - 30, 2, cx + 30, y - 30, 60); fg.addColorStop(0, 'rgba(238,122,30,0.9)'); fg.addColorStop(1, 'rgba(215,38,45,0)'); ctx.fillStyle = fg; ctx.fillRect(cx - 40, y - 100, 140, 110); ctx.restore();
  }
  // Temperatura del motor que se dispara.
  const tp = prog(t, at(84, 0), at(84, 0.5));
  meter(t, 1160, 430, 520, lerp(0.45, 1.0, prog(t, at(84, 0), at(84, 1.4)) ** 2), tp, 'TEMPERATURA DEL MOTOR', COLOR.red, { valueStr: '' });
  const swap = prog(t, at(83, -0.3), at(83, 0.1)), swap2 = prog(t, at(84, -0.2), at(84, 0.2));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'EL ÚLTIMO TRAMO DEL CAMPEONATO', M, 200, s0 + 0.1); lines(t, ['El bosque de Margam'], M, 300, 96, 96, at(82, 0), { maxW: 1100 }); ctx.restore();
  ctx.save(); ctx.globalAlpha = swap * (1 - swap2); tag(t, 'A APENAS', M, 200, at(83, 0)); lines(t, ['300 metros de la meta'], M, 300, 96, 96, at(83, 0.1), { maxW: 1100 }); ctx.restore();
  if (swap2 > 0) { tag(t, 'EL MOTOR DEL COROLLA', M, 200, at(84, 0)); lines(t, ['Dijo basta'], M, 300, 96, 96, at(84, 0.1), { maxW: 1100, colors: [COLOR.red] }); }
}

// «La escena dio la vuelta al mundo: Carlos quieto dentro del coche con la mirada perdida, y Luis Moya golpeando con
// rabia y desesperación mientras nacía la frase más famosa del deporte español:» (la frase la dice el vídeo original).
function sQuote(t, s0, s1) {
  photo3D('margam1998', t, s0, s1, { fx: 0.5, fy: 0.45, yaw: [-0.04, 0.03], zoom: [1.14, 1.04], dark: 0.55 });
  scrimB(700, 0.9);
  const sw = prog(t, at(87, -0.3), at(87, 0.1));
  ctx.save(); ctx.globalAlpha = 1 - sw;
  tag(t, 'MARGAM · 1998', M, 760, s0 + 0.2);
  lines(t, ['La escena dio la', 'vuelta al mundo'], M, 860, 100, 100, at(85, 0), { maxW: 1100 });
  ctx.restore();
  if (sw > 0) {
    tag(t, 'LUIS MOYA, CON RABIA Y DESESPERACIÓN', M, 760, at(87, 0));
    lines(t, ['La frase más famosa', 'del deporte español'], M, 860, 100, 100, at(87, 2.2), { maxW: 1200, colors: [COLOR.paper, COLOR.yellow] });
  }
}

// «A finales de 2002, tras quince temporadas juntos…, ciento sesenta y una salidas y veinticuatro victorias como dúo —a
// las que Carlos sumaría dos más con Marc Martí en Citroën…—, Luis Moya decidió bajarse del asiento de la derecha.»
function sStatsFinal(t, s0, s1) {
  bg(); dots(0.025);
  bigStat(t, 15, 160, 640, at(103, 0.2), 'TEMPORADAS JUNTOS', { size: 200 });
  bigStat(t, 161, 640, 640, at(104, 0.2), 'SALIDAS', { size: 200 });
  bigStat(t, 24, 1180, 640, at(104, 2.6), 'VICTORIAS COMO DÚO', { size: 200, color: COLOR.yellow });
  label(ctx, '+ 2 DE CARLOS CON MARC MARTÍ EN CITROËN', 1186, 780, DIM, prog(t, at(104, 5.2), at(104, 5.8)), { size: 20, spacing: 4, weight: 800 });
  const ep = prog(t, at(105, 0), at(105, 0.6));
  revealText(ctx, 'Luis Moya decidió bajarse del asiento de la derecha', M, 930, FONT.display(700, 48), COLOR.paper, ep, { stagger: 0.008 });
  const swap = prog(t, at(106, -0.3), at(106, 0.1));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'A FINALES DE 2002', M, 200, s0 + 0.1); lines(t, ['Quince temporadas'], M, 300, 96, 96, at(102, 0.3), { maxW: 1100 }); ctx.restore();
  if (swap > 0) { tag(t, 'SE CERRABA ASÍ', M, 200, at(106, 0)); lines(t, ['La sociedad más longeva', 'del rally moderno'], M, 300, 88, 84, at(106, 0.1), { maxW: 1300, colors: [COLOR.paper, COLOR.yellow] }); }
}

// «…capaces de ganar en la dureza extrema de Chipre en 2000 o en Argentina en 2002…»
function sMapMature(t, s0, s1) {
  bg();
  const view = { lon: -15, lat: 0, span: 150 };
  const P = drawMap(view, { x: 0, y: 0, w: W, h: H }, ease.out(prog(t, s0, s0 + 0.8)));
  vignette(ctx, 0, 0, W, H, 0.55);
  mapPin(t, P, 33.4, 35.1, at(100, 1.2), 'Chipre', '2000');
  mapPin(t, P, -64.2, -31.4, at(100, 3.0), 'Argentina', '2002');
  tag(t, 'LA VERSIÓN MÁS MADURA DEL DÚO', M, 200, s0 + 0.1);
  lines(t, ['Cuando muchos los daban', 'por acabados'], M, 300, 88, 84, at(101, 0), { maxW: 1100 });
}

// «En un coche de rally, el copiloto no lee lo que ve; lee lo que va a ocurrir tres segundos después.»
const STAGE = [[-200, 860], [200, 820], [520, 700], [760, 760], [980, 600], [1180, 430], [1460, 470], [1700, 330], [2100, 300]];
function sThreeSec(t, s0, s1) {
  bg(); dots(0.02);
  const P = poly(catmull(STAGE, false, 14));
  const rp = ease.inOut(prog(t, s0 + 0.2, s0 + 1.4));
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#22252A'; ctx.lineWidth = 70; trace(ctx, P, rp); ctx.strokeStyle = 'rgba(232,233,230,0.25)'; ctx.lineWidth = 2; ctx.setLineDash([16, 18]); trace(ctx, P, rp); ctx.restore();
  // El coche y el punto que lee el copiloto, tres segundos por delante.
  const go = prog(t, at(111, 0), s1);
  const u = 0.12 + 0.32 * go, ahead = Math.min(0.98, u + 0.28);
  const [cx, cy] = pointAt(P, u), [ax, ay] = pointAt(P, ahead);
  const ap = ease.out(prog(t, at(112, 0), at(112, 0.6)));
  if (ap > 0) {
    ctx.save(); ctx.globalAlpha = ap; ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath();
    for (let k = 0; k <= 40; k++) { const [x, y] = pointAt(P, lerp(u, ahead, k / 40)); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore();
    ctx.save(); ctx.globalAlpha = ap; ctx.fillStyle = COLOR.yellow; ctx.beginPath(); ctx.arc(ax, ay, 14, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    label(ctx, '+3 S', ax, ay - 40, COLOR.yellow, ap, { size: 30, spacing: 4, weight: 800, align: 'center' });
    label(ctx, 'LO QUE VA A OCURRIR', ax, ay + 56, DIM, prog(t, at(112, 0.6), at(112, 1.2)), { size: 18, spacing: 4, weight: 800, align: 'center' });
  }
  ctx.save(); ctx.globalAlpha = rp; ctx.fillStyle = COLOR.paper; ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  label(ctx, 'LO QUE VE', cx, cy + 56, DIM, prog(t, at(111, 0.6), at(111, 1.2)), { size: 18, spacing: 4, weight: 800, align: 'center' });
  const swap = prog(t, at(109, -0.3), at(109, 0.1)), swap2 = prog(t, at(111, -0.3), at(111, 0.1));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'MÁS ALLÁ DE LOS NÚMEROS', M, 200, s0 + 0.1); lines(t, ['¿Qué los hizo trascender?'], M, 300, 92, 88, at(108, 0.2), { maxW: 1300 }); ctx.restore();
  ctx.save(); ctx.globalAlpha = swap * (1 - swap2); tag(t, 'LA PRECISIÓN ABSOLUTA', M, 200, at(109, 0)); lines(t, ['Un idioma propio'], M, 300, 96, 96, at(109, 0.1), { maxW: 1300, colors: [COLOR.yellow] }); ctx.restore();
  if (swap2 > 0) { tag(t, 'EL COPILOTO NO LEE LO QUE VE', M, 200, at(111, 0)); lines(t, ['Lee tres segundos después'], M, 300, 92, 88, at(112, 0), { maxW: 1300 }); }
}

// «…marcaba el radio de la curva, el rasante o el peligro oculto; modulaba el tono de su voz para que Carlos supiera
// exactamente cuánta fe podía tener en el agarre del siguiente vértice.»
function sVoice(t, s0, s1) {
  bg(); dots(0.025);
  const notes = [['RADIO DE LA CURVA', at(113, 1.2)], ['RASANTE', at(114, 0.1)], ['PELIGRO OCULTO', at(114, 0.9)]];
  notes.forEach(([n, t0], i) => {
    const p = ease.outExpo(prog(t, t0, t0 + 0.5));
    if (p <= 0) return;
    ctx.save(); ctx.globalAlpha = p; ctx.strokeStyle = i === 2 ? COLOR.red : COLOR.paper; ctx.lineWidth = 2.5; rr(ctx, M + i * 420, 470, 380, 90, 12); ctx.stroke(); ctx.restore();
    label(ctx, n, M + i * 420 + 190, 525, i === 2 ? COLOR.red : COLOR.paper, p, { size: 24, spacing: 5, weight: 800, align: 'center' });
  });
  // La voz: una onda cuyo tono (amplitud) sube cuando hay poca fe en el agarre y baja cuando hay mucha.
  const wp = ease.out(prog(t, at(115, 0), at(115, 0.8)));
  const conf = 0.5 + 0.45 * Math.sin((t - at(115, 0)) * 0.9);
  if (wp > 0) {
    ctx.save(); ctx.globalAlpha = wp; ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 4; ctx.beginPath();
    for (let x = 0; x <= 1100; x += 4) { const amp = 20 + 90 * (1 - conf); const y = 790 + Math.sin(x * 0.045 + t * 9) * amp * Math.sin(x * 0.006) ** 2; x ? ctx.lineTo(M + x, y) : ctx.moveTo(M + x, y); }
    ctx.stroke(); ctx.restore();
    label(ctx, 'TONO DE VOZ', M, 690, DIM, wp, { size: 20, spacing: 5, weight: 800 });
    meter(t, 1340, 760, 400, conf, wp, 'FE EN EL AGARRE', COLOR.yellow, { valueStr: '' });
  }
  tag(t, 'LUIS MOYA NO SOLO MARCABA', M, 200, s0 + 0.1);
  lines(t, ['Modulaba el tono de su voz'], M, 300, 92, 88, at(115, 0), { maxW: 1400 });
}

// «Y Carlos, al volante, transformaba cada palabra en trazadas limpias, calculadas al milímetro…»
function sLine(t, s0, s1) {
  bg(); dots(0.02);
  // Una curva de carretera con sus dos bordes y la trazada (exterior → vértice → exterior).
  const C = [[-100, 900], [400, 880], [820, 800], [1080, 600], [1160, 400], [1300, 250], [1700, 180], [2100, 170]];
  const P = poly(catmull(C, false, 14));
  const off = (Q, d) => poly(Q.pts.map(([x, y], i, arr) => { const [x2, y2] = arr[Math.min(i + 1, arr.length - 1)], [x1, y1] = arr[Math.max(i - 1, 0)]; const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1; return [x - dy / L * d, y + dx / L * d]; }));
  const rp = ease.inOut(prog(t, s0 + 0.2, s0 + 1.4));
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#22252A'; ctx.lineWidth = 220; trace(ctx, P, rp); ctx.strokeStyle = 'rgba(232,233,230,0.5)'; ctx.lineWidth = 3; trace(ctx, off(P, 110), rp); trace(ctx, off(P, -110), rp); ctx.restore();
  // Trazada: un desplazamiento lateral que cruza la carretera hacia el vértice.
  const line = poly(P.pts.map(([x, y], i, arr) => { const u = i / (arr.length - 1); const d = 80 * Math.cos(Math.PI * clamp((u - 0.15) / 0.55) * 2) ; const [x2, y2] = arr[Math.min(i + 1, arr.length - 1)], [x1, y1] = arr[Math.max(i - 1, 0)]; const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1; return [x - dy / L * d, y + dx / L * d]; }));
  const lp = ease.inOut(prog(t, at(118, 0), at(118, 3.0)));
  ctx.save(); ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 6; ctx.lineCap = 'round'; trace(ctx, line, lp); ctx.restore();
  const [vx, vy] = pointAt(line, 0.42);
  pin(t, vx, vy, vx + 200, vy + 120, 'VÉRTICE', at(118, 1.6), COLOR.yellow, 'left');
  const mp = prog(t, at(120, 0), at(120, 0.6));
  label(ctx, 'NI UN METRO DE CARRETERA DESPERDICIADO', W - M, 1000, COLOR.paper, mp, { size: 22, spacing: 5, weight: 800, align: 'right' });
  tag(t, 'Y CARLOS, AL VOLANTE', M, 200, s0 + 0.1);
  lines(t, ['Trazadas limpias,', 'al milímetro'], M, 300, 92, 88, at(118, 0), { maxW: 900 });
}

// «Juntos sobrevivieron a la transición del Grupo A a los World Rally Cars, enfrentándose a leyendas como Kankkunen,
// Auriol, Mäkinen, McRae o Burns…»
function sRivals(t, s0, s1) {
  bg(); dots(0.025);
  // Tiempos medidos en la toma: «Grupo A» suena hacia 2,3 s de la frase y «World Rally Cars» hacia 3,6 s.
  const tp = ease.inOut(prog(t, at(121, 2.4), at(121, 3.5)));
  label(ctx, 'GRUPO A', M, 520, DIM, prog(t, at(121, 2.2), at(121, 2.6)), { size: 40, spacing: 4, weight: 800 });
  arrowPath([[M + 270, 506], [M + 270 + 360 * tp, 506]], tp, COLOR.yellow, 4, 16);
  label(ctx, 'WORLD RALLY CARS', M + 680, 520, COLOR.paper, prog(t, at(121, 3.55), at(121, 3.95)), { size: 40, spacing: 4, weight: 800 });
  // Los nombres salen antes de que la voz los diga (petición del cliente): uno tras otro en cuanto empieza «enfrentándose a
  // leyendas como…», de modo que los cinco ya están en pantalla cuando suena «Kankkunen» (a 1,78 s de la frase).
  const names = [['Kankkunen', at(122, 0.1)], ['Auriol', at(122, 0.4)], ['Mäkinen', at(122, 0.7)], ['McRae', at(122, 1.0)], ['Burns', at(122, 1.3)]];
  names.forEach(([n, t0], i) => {
    revealText(ctx, n, M + (i % 3) * 560, 720 + Math.floor(i / 3) * 130, FONT.display(700, 76), COLOR.paper, prog(t, t0 - 0.1, t0 + 0.4), { stagger: 0.02 });
  });
  tag(t, 'FRENTE A LEYENDAS', M, 200, s0 + 0.1);
  lines(t, ['Siempre entre los mejores'], M, 300, 92, 88, at(126, 0), { maxW: 1400 });
}

// Cierre: logotipo, «Suscríbete» y la pregunta del guion.
function sChannel(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, s0 + 0.1, s0 + 0.9));
  const w = 520, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a; zoomAbout(lerp(1.04, 1.0, ease.outExpo(prog(t, s0, s0 + 2.5)))); ctx.drawImage(lg, W / 2 - w / 2, 330 - h / 2, w, h); ctx.restore();
  pill(t, 'Suscríbete', W / 2, 600, at(139, -0.1), { press: at(139, 0.5), size: 38 });
  revealText(ctx, '¿Qué otro momento o dúo legendario', W / 2, 760, FONT.display(700, 52), COLOR.paper, prog(t, at(140, 2.0), at(140, 2.7)), { align: 'center', stagger: 0.01 });
  revealText(ctx, 'quieres ver en el próximo documental?', W / 2, 830, FONT.display(700, 52), COLOR.paper, prog(t, at(140, 2.6), at(140, 3.3)), { align: 'center', stagger: 0.01 });
  label(ctx, 'Nos vemos en el próximo tramo', W / 2, 920, DIM, prog(t, at(141, 0), at(141, 0.6)), { size: 28, spacing: 2, weight: 600, align: 'center' });
}
