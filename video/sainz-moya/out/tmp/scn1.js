// ---------------------------------------------------------------------------
// Escenas (1/2): la entrada, los orígenes, la gloria de 1990-1992 y la supervivencia.

function sIdent(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, s0 + 0.05, s0 + 0.7)) * (1 - ease.inOut(prog(t, s1 - 0.45, s1)));
  const w = 720, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a;
  zoomAbout(lerp(1.05, 1.0, ease.outExpo(prog(t, s0, s0 + 2.4))));
  ctx.drawImage(lg, W / 2 - w / 2, 330 - h / 2, w, h);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 1 - ease.inOut(prog(t, s1 - 0.45, s1));
  revealText(ctx, 'Carlos Sainz y Luis Moya,', W / 2, 760, FONT.display(800, 96), COLOR.paper, prog(t, at(0) - 0.05, at(0) + 0.8), { align: 'center', stagger: 0.012 });
  revealText(ctx, 'el dúo legendario', W / 2, 870, FONT.display(800, 96), COLOR.yellow, prog(t, at(1) - 0.05, at(1) + 0.7), { align: 'center', stagger: 0.012 });
  ctx.restore();
  stripesH(ctx, 935, 10, prog(t, at(1) + 0.4, at(1) + 1.1), prog(t, s1 - 0.5, s1 - 0.1), { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// «…fueron un organismo único dentro de una jaula de barras a más de doscientos kilómetros por hora.»
function sCage(t, s0, s1) {
  bg(); dots(0.025);
  const cage = ease.inOut(prog(t, at(6, 1.2), at(6, 3.4)));
  drawCockpit(t, 1300, 600, 0.78, { cage, seats: ease.out(prog(t, at(5, 0.6), at(5, 1.4))), intercom: ease.out(prog(t, at(6, 0.2), at(6, 1.0))), labels: 1, t0: at(5, 1.0) });
  label(ctx, 'JAULA DE BARRAS', 1300, 175, DIM, prog(t, at(6, 2.0), at(6, 2.6)), { size: 22, spacing: 8, weight: 800, align: 'center' });
  // Velocímetro: la aguja pasa de 200.
  const v = 215 * ease.inOut(prog(t, at(6, 3.0), at(6, 4.4)));
  arcGauge(t, 420, 760, 170, v, 260, ease.out(prog(t, at(6, 2.6), at(6, 3.2))), 13, COLOR.yellow);
  if (v > 0.5) counter(v, 420, 800, 64, COLOR.paper, 'center');
  label(ctx, 'KM/H', 420, 850, DIM, prog(t, at(6, 2.8), at(6, 3.3)), { size: 22, spacing: 6, weight: 800, align: 'center' });
  const swap = prog(t, at(6, -0.3), at(6, 0.1));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'MÁS DE QUINCE AÑOS EN LA ÉLITE', M, 200, s0 + 0.1); lines(t, ['No fueron solo piloto', 'y copiloto'], M, 300, 92, 88, at(5, 0.2), { maxW: 900 }); ctx.restore();
  if (swap > 0) { tag(t, 'A MÁS DE 200 KM/H', M, 200, at(6, 0)); lines(t, ['Un organismo único'], M, 300, 92, 88, at(6, 0.1), { maxW: 900, colors: [COLOR.yellow] }); }
}

// «Juntos conquistaron dos títulos mundiales, veintiséis victorias en el Mundial…»
function sStats(t, s0, s1) {
  bg(); dots(0.025);
  bigStat(t, 2, 260, 700, at(7, 0.6), 'TÍTULOS MUNDIALES', { size: 260 });
  bigStat(t, 26, 900, 700, at(8, 0.2), 'VICTORIAS EN EL MUNDIAL', { size: 260, color: COLOR.yellow });
  label(ctx, 'Y LA ADMIRACIÓN DE UNA GENERACIÓN ENTERA', 260, 930, DIM, prog(t, at(8, 2.0), at(8, 2.6)), { size: 22, spacing: 6, weight: 800 });
  tag(t, 'JUNTOS CONQUISTARON', M, 200, s0 + 0.1);
}

// «Esta es la historia cronológica de su viaje por el WRC… Toyota, Lancia, Subaru, Ford y Citroën… Asturias.»
const ERA = [
  ['TOYOTA', 1989, 1993, at => at(11, 0.6), COLOR.red], ['LANCIA', 1993, 1994, at => at(12, 0), '#4A7BD1'],
  ['SUBARU', 1994, 1996, at => at(13, 0), '#3C5FB4'], ['FORD', 1996, 1998, at => at(14, 0), '#2A62B8'],
  ['TOYOTA', 1998, 2000, at => at(14, 0.2), COLOR.red], ['FORD', 2000, 2003, at => at(14, 0.4), '#2A62B8'], ['CITROËN', 2003, 2005, at => at(14, 0.8), COLOR.red],
];
function sRoute(t, s0, s1) {
  bg(); dots(0.025);
  const x0 = 200, x1 = 1720, y = 640;
  const X = (yr) => lerp(x0, x1, (yr - 1988) / (2005 - 1988));
  const la = ease.inOut(prog(t, s0 + 0.3, s0 + 1.6));
  ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, la), y); ctx.stroke(); ctx.restore();
  for (let yr = 1988; yr <= 2004; yr += 2) { const p = prog(t, s0 + 0.4 + (yr - 1988) * 0.05, s0 + 0.9 + (yr - 1988) * 0.05); label(ctx, String(yr), X(yr), y + 60, DIM, p, { size: 22, spacing: 2, weight: 700, align: 'center' }); ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = 'rgba(232,233,230,0.5)'; ctx.fillRect(X(yr) - 1, y - 8, 2, 16); ctx.restore(); }
  ERA.forEach(([name, a, b, f, col], i) => {
    const t0 = f(at), p = ease.outExpo(prog(t, t0, t0 + 0.7));
    if (p <= 0) return;
    const xa = X(a), xb = lerp(xa, X(b) - 6, p);
    ctx.save(); ctx.fillStyle = col; ctx.globalAlpha = 0.9; ctx.fillRect(xa, y - 60 - (i % 2) * 70, xb - xa, 44); ctx.restore();
    label(ctx, name, xa + 12, y - 30 - (i % 2) * 70, COLOR.paper, prog(t, t0 + 0.2, t0 + 0.6), { size: 22, spacing: 4, weight: 800 });
  });
  // El reencuentro, muy lejos en el eje: Asturias.
  const ap = ease.out(prog(t, at(15, 1.4), at(15, 2.2)));
  if (ap > 0) {
    ctx.save(); ctx.globalAlpha = ap; ctx.strokeStyle = COLOR.yellow; ctx.setLineDash([8, 10]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x1 + 90, y); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = COLOR.yellow; ctx.beginPath(); ctx.arc(x1 + 100, y, 9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    label(ctx, 'ASTURIAS', x1 + 100, y + 60, COLOR.yellow, ap, { size: 22, spacing: 4, weight: 800, align: 'center' });
  }
  tag(t, 'LA HISTORIA CRONOLÓGICA', M, 200, s0 + 0.1);
  lines(t, ['Su viaje por el WRC'], M, 300, 96, 96, at(9, 0.3), { maxW: 1200 });
}

// «En 1988, tras la salida de Antonio Boto, el asiento derecho lo ocupó un copiloto gallego… Luis Moya.»
function sSeat(t, s0, s1) {
  bg(); dots(0.025);
  drawCockpit(t, 1360, 600, 0.72, { cage: 1, seats: 1, a: ease.out(prog(t, s0 + 0.1, s0 + 0.8)) });
  // El asiento derecho, resaltado; un nombre sale, otro entra.
  const hl = ease.out(prog(t, at(23, 0.2), at(23, 1.0)));
  ctx.save(); ctx.globalAlpha = hl * (0.5 + 0.5 * Math.sin(t * 3) ** 2); ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 4; rr(ctx, 1360 + 190 * 0.72 - 100, 600 - 150, 200, 290, 40); ctx.stroke(); ctx.restore();
  label(ctx, 'ASIENTO DERECHO', 1360 + 190 * 0.72, 600 - 190, COLOR.yellow, hl, { size: 22, spacing: 6, weight: 800, align: 'center' });
  const out = ease.inOut(prog(t, at(22, 0.2), at(22, 1.2)));
  ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(out * 80, 0);
  label(ctx, 'Antonio Boto', 1360 + 190 * 0.72, 600 + 250, DIM, prog(t, at(22, -0.4), at(22, 0)), { size: 34, spacing: 0, weight: 700, align: 'center' }); ctx.restore();
  label(ctx, 'Luis Moya', 1360 + 190 * 0.72, 600 + 250, COLOR.yellow, prog(t, at(24, -0.1), at(24, 0.4)), { size: 44, spacing: 0, weight: 800, align: 'center' });
  label(ctx, 'COPILOTO GALLEGO', M, 660, COLOR.yellow, prog(t, at(23, 2.0), at(23, 2.6)), { size: 20, spacing: 5, weight: 800 });
  label(ctx, 'VENÍA DE DESTACAR JUNTO A GUILLERMO BARRERAS', M, 700, DIM, prog(t, at(23, 2.4), at(23, 3.0)), { size: 20, spacing: 4, weight: 800 });
  slam(t, '1988', M, 560, at(21, 0), 220, COLOR.paper);
  tag(t, 'TRAS LA SALIDA DE ANTONIO BOTO', M, 200, at(22, 0));
  lines(t, ['El asiento derecho'], M, 300, 96, 96, at(23, 0.2), { maxW: 900 });
}

// «…aprendieron las leyes del Mundial: la paciencia en la tierra rota, la lectura del hielo y la dureza de una época en
// la que los tramos eran mucho más largos que hoy.»
function sLaws(t, s0, s1) {
  bg(); dots(0.025);
  const items = [
    ['La paciencia en la tierra rota', at(31, 0), 'tierra'], ['La lectura del hielo', at(32, 0), 'hielo'], ['Tramos mucho más largos que hoy', at(32, 2.2), 'largo'],
  ];
  items.forEach(([s, t0, kind], i) => {
    const y = 470 + i * 170, p = ease.out(prog(t, t0 - 0.1, t0 + 0.5));
    ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = COLOR.yellow; ctx.font = FONT.display(800, 30); ctx.fillText(String(i + 1).padStart(2, '0'), M, y); ctx.restore();
    revealText(ctx, s, M + 80, y, FONT.display(700, 54), COLOR.paper, prog(t, t0 - 0.1, t0 + 0.5), { stagger: 0.01 });
    // Pictograma a la derecha de cada ley.
    const gx = 1320, gy = y - 20;
    ctx.save(); ctx.globalAlpha = p; ctx.strokeStyle = 'rgba(232,233,230,0.7)'; ctx.lineWidth = 3;
    if (kind === 'tierra') { ctx.beginPath(); for (let k = 0; k <= 60; k++) { const x = gx + k * 7, yy = gy + Math.sin(k * 0.9) * 8 + Math.sin(k * 2.3) * 5; k ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); }
    if (kind === 'hielo') { ctx.strokeStyle = COLOR.ice; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 420, gy); ctx.stroke(); for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.moveTo(gx + 30 + k * 50, gy - 12); ctx.lineTo(gx + 44 + k * 50, gy - 2); ctx.stroke(); } }
    if (kind === 'largo') {
      const lp = ease.inOut(prog(t, t0 + 0.4, t0 + 1.8));
      ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.strokeStyle = COLOR.paper; ctx.beginPath(); ctx.moveTo(gx, gy - 14); ctx.lineTo(gx + 420 * lp, gy - 14); ctx.stroke();
      ctx.strokeStyle = 'rgba(232,233,230,0.35)'; ctx.beginPath(); ctx.moveTo(gx, gy + 16); ctx.lineTo(gx + 150 * lp, gy + 16); ctx.stroke();
    }
    ctx.restore();
    if (kind === 'largo') { label(ctx, 'ENTONCES', 1300, y - 26, DIM, prog(t, t0 + 1.0, t0 + 1.5), { size: 18, spacing: 4, weight: 800, align: 'right' }); label(ctx, 'HOY', 1300, y + 4, DIM, prog(t, t0 + 1.0, t0 + 1.5), { size: 18, spacing: 4, weight: 800, align: 'right' }); }
  });
  tag(t, 'AQUEL AÑO NO GANARON UN RALLY', M, 200, s0 + 0.1);
  lines(t, ['Las leyes del Mundial'], M, 300, 96, 96, at(30, 0), { maxW: 1200 });
}

// «En 1990, todo encajó. En el Rally Acrópolis… su primera victoria… ganaron el Rally de los 1000 Lagos en Finlandia…»
function sMapGlory(t, s0, s1) {
  bg();
  const z = ease.inOut(prog(t, at(38, 0), at(39, 1.0)));
  const view = { lon: lerp(14, 8, z), lat: lerp(42, 50, z), span: lerp(40, 85, z) };
  const P = drawMap(view, { x: 0, y: 0, w: W, h: H }, ease.out(prog(t, s0, s0 + 1.0)));
  vignette(ctx, 0, 0, W, H, 0.55);
  mapPin(t, P, 23.7, 38.0, at(35, 0.3), 'Grecia · Rally Acrópolis', '1990 · PRIMERA VICTORIA');
  mapPin(t, P, 25.7, 62.2, at(40, 0.4), 'Finlandia · 1000 Lagos', '1990 · VICTORIA');
  label(ctx, 'LA CATEDRAL DE LOS PILOTOS NÓRDICOS', P(25.7, 62.2)[0] + 26, P(25.7, 62.2)[1] + 64, DIM, prog(t, at(41, 0.2), at(41, 0.8)), { size: 18, spacing: 4, weight: 800 });
  const swap = prog(t, at(38, -0.2), at(38, 0.2));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, '1990', M, 200, s0 + 0.1); lines(t, ['Todo encajó'], M, 300, 96, 96, at(34, 0), { maxW: 900 }); ctx.restore();
  if (swap > 0) { tag(t, 'AQUELLO ABRIÓ LA COMPUERTA', M, 200, at(38, 0.1)); lines(t, ['Donde nadie imaginaba', 'a un piloto latino'], M, 300, 88, 84, at(39, 0.3), { maxW: 900 }); }
}

// «Sainz aportaba una constancia inhumana y una técnica finísima…; Moya aportaba el radar perfecto, anticipando cada
// rasante ciego antes de que el cerebro humano pudiera procesarlo.»
function sRadar(t, s0, s1) {
  bg(); dots(0.02);
  // Perfil de carretera con un rasante ciego; el coche avanza y el «radar» del copiloto ve más allá de la cresta.
  const gy = 860, crestX = 1180;
  const road = (x) => gy - 170 * Math.exp(-(((x - crestX) / 260) ** 2));
  const rp = ease.out(prog(t, s0 + 0.2, s0 + 1.2));
  ctx.save(); ctx.globalAlpha = rp; ctx.beginPath(); for (let x = 0; x <= W; x += 8) { x ? ctx.lineTo(x, road(x)) : ctx.moveTo(x, road(x)); } ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fillStyle = '#16181C'; ctx.fill(); ctx.strokeStyle = 'rgba(232,233,230,0.6)'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
  const cx = lerp(300, 820, ease.inOut(prog(t, s0 + 0.4, s1)));
  const cy = road(cx);
  ctx.save(); ctx.globalAlpha = rp; ctx.translate(cx, cy); ctx.rotate(Math.atan2(road(cx + 10) - road(cx - 10), 20));
  ctx.fillStyle = COLOR.paper; rr(ctx, -70, -50, 140, 40, 12); ctx.fill(); ctx.fillStyle = '#16181C'; ctx.beginPath(); ctx.arc(-40, -8, 14, 0, Math.PI * 2); ctx.arc(40, -8, 14, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // Lo que ve el piloto: hasta la cresta. Lo que «ve» el copiloto: lo que hay detrás.
  const vp = ease.out(prog(t, at(51, 0.2), at(51, 1.0)));
  if (vp > 0) {
    ctx.save(); ctx.globalAlpha = vp * 0.8; ctx.strokeStyle = 'rgba(232,233,230,0.5)'; ctx.setLineDash([8, 10]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy - 60); ctx.lineTo(crestX, road(crestX) - 6); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    const sweep = (t * 1.3) % 1;
    ctx.save(); ctx.globalAlpha = vp; ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) { const r = 120 + ((sweep + k / 3) % 1) * 700; ctx.globalAlpha = vp * (1 - ((sweep + k / 3) % 1)); ctx.beginPath(); ctx.arc(cx, cy - 60, r, -0.35, 0.12); ctx.stroke(); }
    ctx.restore();
    // El peligro oculto detrás del rasante.
    const hp = ease.out(prog(t, at(52, 0.4), at(52, 1.0)));
    ctx.save(); ctx.globalAlpha = hp; ctx.fillStyle = COLOR.red; ctx.beginPath(); const hx = crestX + 360; ctx.moveTo(hx, road(hx) - 70); ctx.lineTo(hx - 34, road(hx) - 12); ctx.lineTo(hx + 34, road(hx) - 12); ctx.closePath(); ctx.fill(); ctx.restore();
    label(ctx, 'RASANTE CIEGO', crestX, road(crestX) - 40, COLOR.paper, prog(t, at(52, 0), at(52, 0.5)), { size: 22, spacing: 6, weight: 800, align: 'center' });
  }
  const swap = prog(t, at(51, -0.3), at(51, 0.1));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'SAINZ APORTABA', M, 200, s0 + 0.1); lines(t, ['Una constancia inhumana'], M, 300, 92, 88, s0 + 0.3, { maxW: 1300 }); ctx.restore();
  if (swap > 0) { tag(t, 'MOYA APORTABA', M, 200, at(51, 0)); lines(t, ['El radar perfecto'], M, 300, 92, 88, at(51, 0.1), { maxW: 1300, colors: [COLOR.yellow] }); }
}

// «…los grandes maestros de la puesta a punto: si Carlos y Luis probaban un chasis durante dos días, devolvían un
// diagnóstico más preciso que cualquier ordenador de telemetría.»
function sSetup(t, s0, s1) {
  bg(); dots(0.025);
  // Izquierda: los reglajes que se van ajustando durante dos días de pruebas.
  const sets = ['MUELLES', 'AMORTIGUADORES', 'ESTABILIZADORAS', 'DIFERENCIALES'];
  const day = ease.inOut(prog(t, at(68, 0.2), at(68, 2.4)));
  sets.forEach((n, i) => {
    const y = 520 + i * 110, p = prog(t, s0 + 0.3 + i * 0.12, s0 + 0.8 + i * 0.12);
    label(ctx, n, M, y, DIM, p, { size: 20, spacing: 5, weight: 800 });
    const target = [0.62, 0.38, 0.55, 0.7][i], v = lerp([0.3, 0.8, 0.2, 0.4][i], target, day) + 0.04 * Math.sin(t * 2 + i) * (1 - day);
    ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = 'rgba(232,233,230,0.18)'; ctx.fillRect(M, y + 18, 520, 6); ctx.fillStyle = COLOR.yellow; ctx.beginPath(); ctx.arc(M + 520 * v, y + 21, 12, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });
  label(ctx, 'DOS DÍAS DE PRUEBAS', M, 470, COLOR.yellow, prog(t, at(68, 0), at(68, 0.5)), { size: 22, spacing: 6, weight: 800 });
  // Derecha: la telemetría (ruido) frente al diagnóstico del dúo (una línea limpia).
  const gx = 900, gy = 470, gw = 860, gh = 400;
  axes(gx, gy, gw, gh, prog(t, at(69, -0.6), at(69, 0.2)), { xl: 'TRAMO' });
  const tp = ease.inOut(prog(t, at(69, 0), at(69, 1.6)));
  plot(gx, gy, gw, gh, (u) => 0.45 + 0.18 * Math.sin(u * 50) * Math.sin(u * 7 + 1) + 0.08 * Math.sin(u * 133), tp, 'rgba(232,233,230,0.45)', 2);
  plot(gx, gy, gw, gh, (u) => 0.45 + 0.12 * Math.sin(u * 7 + 1), ease.inOut(prog(t, at(69, 1.2), at(69, 2.8))), COLOR.yellow, 6);
  label(ctx, 'ORDENADOR DE TELEMETRÍA', gx + gw, gy - 30, DIM, prog(t, at(69, 0.4), at(69, 1.0)), { size: 20, spacing: 5, weight: 800, align: 'right' });
  label(ctx, 'DIAGNÓSTICO DE CARLOS Y LUIS', gx + gw, gy + gh + 95, COLOR.yellow, prog(t, at(69, 2.4), at(69, 3.0)), { size: 20, spacing: 5, weight: 800, align: 'right' });
  tag(t, 'AQUELLA ETAPA LOS CONSOLIDÓ', M, 200, s0 + 0.1);
  lines(t, ['Maestros de la puesta a punto'], M, 300, 92, 88, at(66, 1.0), { maxW: 1500 });
}

// «…sumando victorias épicas como Indonesia o el Acrópolis…»
function sMapFord(t, s0, s1) {
  bg();
  const view = { lon: 40, lat: 18, span: 140 };
  const P = drawMap(view, { x: 0, y: 0, w: W, h: H }, ease.out(prog(t, s0, s0 + 0.8)));
  vignette(ctx, 0, 0, W, H, 0.55);
  mapPin(t, P, 98.7, 3.6, at(71, 1.0), 'Indonesia', '1996 · FORD ESCORT', { align: 'right' });
  mapPin(t, P, 23.7, 38.0, at(71, 1.8), 'Grecia · Acrópolis', 'FORD ESCORT');
  tag(t, 'VICTORIAS ÉPICAS', M, 880, s0 + 0.1);
  lines(t, ['Indonesia o el Acrópolis'], M, 980, 92, 88, at(71, 0.6), { maxW: 1300 });
}

// «Al final de la temporada, con el Toyota Celica ST165, se proclamaron campeones del mundo por primera vez…»
// La portada del AS Color del 16 de diciembre de 1990 (la que mandó el cliente), como una revista de papel: entra con un
// giro suave y queda un poco inclinada, sobre la misma portada desenfocada de fondo.
function sMagazine(t, s0, s1) {
  bg();
  const im = A.revista1990;
  const u = span(t, s0, s1);
  if (im) {
    ctx.save(); ctx.globalAlpha = 0.35; ctx.filter = 'blur(28px)'; drawCover(ctx, im, -60, -60, W + 120, H + 120, { zoom: 1.2, fy: 0.3 }); ctx.restore();
    ctx.fillStyle = 'rgba(11,12,14,0.55)'; ctx.fillRect(0, 0, W, H);
    const h = 900, w = h * (im.width / im.height);
    const enter = ease.outExpo(prog(t, s0 + 0.1, s0 + 1.4));
    const cx = 1340 + (1 - enter) * 160, cy = 545 - 10 * u;
    const rot = lerp(0.09, 0.035, enter) - 0.01 * u;
    ctx.save(); ctx.globalAlpha = enter; ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(lerp(1.06, 1.0, enter) + 0.02 * u, lerp(1.06, 1.0, enter) + 0.02 * u);
    ctx.save(); ctx.filter = 'blur(22px)'; ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(-w / 2 + 24, -h / 2 + 34, w, h); ctx.restore();
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  tag(t, '1990 · TOYOTA CELICA ST165', M, 560, s0 + 0.4);
  lines(t, ['Campeones', 'del mundo', 'por primera vez'], M, 680, 104, 100, at(44, 0.2), { maxW: 760, colors: [COLOR.paper, COLOR.paper, COLOR.yellow] });
  label(ctx, 'AS COLOR · 16 DE DICIEMBRE DE 1990', M, 1000, DIM, prog(t, s0 + 1.0, s0 + 1.6), { size: 20, spacing: 5, weight: 800 });
}
