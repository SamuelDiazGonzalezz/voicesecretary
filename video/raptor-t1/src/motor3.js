// Descripción de escenas 3D para el trazador (motor/): sin DOM, vale igual en Node y en el navegador.
// Todo es función del tiempo: la misma t da siempre la misma escena.
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]), norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
// Matrices 3×4 por filas
export const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
export const mm = (...ms) => ms.reduce((a, b) => { const r = new Array(12); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0); return r; });
export const T = (x, y = 0, z = 0) => (Array.isArray(x) ? [1, 0, 0, x[0], 0, 1, 0, x[1], 0, 0, 1, x[2]] : [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]);
const D = Math.PI / 180;
export const RX = (g) => { const c = Math.cos(g * D), s = Math.sin(g * D); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
export const RY = (g) => { const c = Math.cos(g * D), s = Math.sin(g * D); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
export const RZ = (g) => { const c = Math.cos(g * D), s = Math.sin(g * D); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
export const S = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
export const ap = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
// Lleva el eje Z local a la recta a→b (para bielas, brazos, tubos); escala en Z si se da el largo natural
export const entre = (a, b, L = null, ref = [0, 0, 1]) => { const d = V.sub(b, a), l = V.len(d) || 1e-9, z = V.mul(d, 1 / l); let u = V.cross(ref, z); if (V.len(u) < 1e-4) u = V.cross([1, 0, 0], z); u = V.norm(u); const w = V.cross(z, u), k = L ? l / L : 1; return [u[0], w[0], z[0] * k, a[0], u[1], w[1], z[1] * k, a[1], u[2], w[2], z[2] * k, a[2]]; };

// Línea quebrada con las esquinas curvadas a radio R (tubo doblado), muestreada cada `paso`
export const doblado = (p, R = 0.09, paso = 0.02) => { const o = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const a = V.sub(p[i - 1], p[i]), b = V.sub(p[i + 1], p[i]), la = V.len(a), lb = V.len(b), ua = V.mul(a, 1 / la), ub = V.mul(b, 1 / lb), c = Math.max(-1, Math.min(1, V.dot(ua, ub))), an = Math.acos(c); if (an > 3.13) { o.push(p[i]); continue; } let t = (Array.isArray(R) ? R[i] : R) / Math.tan(an / 2); t = Math.min(t, la * 0.49, lb * 0.49); const r = t * Math.tan(an / 2), bi = V.norm(V.add(ua, ub)), ce = V.add(p[i], V.mul(bi, r / Math.sin(an / 2))), p0 = V.add(p[i], V.mul(ua, t)), p1 = V.add(p[i], V.mul(ub, t)), e0 = V.sub(p0, ce), e1 = V.sub(p1, ce), th = Math.PI - an, n = Math.max(3, Math.ceil(th / 0.13)); for (let k = 0; k <= n; k++) { const q = (th * k) / n, s = Math.sin(th); o.push(V.add(ce, V.add(V.mul(e0, Math.sin(th - q) / s), V.mul(e1, Math.sin(q) / s)))); } } o.push(p.at(-1)); return remuestra(o, paso); };
export const largo = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += V.len(V.sub(p[i], p[i - 1])); return s; };
export const remuestra = (p, paso) => { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const l = V.len(V.sub(p[i], p[i - 1])), n = Math.max(1, Math.ceil(l / paso)); for (let k = 1; k <= n; k++) o.push(V.mix(p[i - 1], p[i], k / n)); } return o; };
// Tramo inicial de una línea: hasta la fracción k de su longitud
export const tramo = (p, k0, k1) => { const L = largo(p), a = L * Math.max(0, k0), b = L * Math.min(1, k1), o = []; let s = 0; for (let i = 1; i < p.length; i++) { const l = V.len(V.sub(p[i], p[i - 1])); if (l < 1e-9) continue; if (s + l > a && s < b) { if (!o.length) o.push(V.mix(p[i - 1], p[i], Math.max(0, (a - s) / l))); o.push(V.mix(p[i - 1], p[i], Math.min(1, (b - s) / l))); } s += l; } return o; };
// Curva suave por puntos (Catmull-Rom centrípeta), para manguitos y cables
export const suave = (p, n = 12) => { const o = [], N = p.length; for (let i = 0; i < N - 1; i++) { const a = i ? p[i - 1] : V.sub(V.mul(p[0], 2), p[1]), b = p[i], c = p[i + 1], d = i + 2 < N ? p[i + 2] : V.sub(V.mul(p[N - 1], 2), p[N - 2]); const t0 = 0, t1 = t0 + Math.sqrt(V.len(V.sub(b, a))) + 1e-9, t2 = t1 + Math.sqrt(V.len(V.sub(c, b))) + 1e-9, t3 = t2 + Math.sqrt(V.len(V.sub(d, c))) + 1e-9; const mz = (p, q, x, y, t) => V.add(V.mul(p, (y - t) / (y - x)), V.mul(q, (t - x) / (y - x))); for (let k = 0; k < n; k++) { const t = t1 + ((t2 - t1) * k) / n; const A1 = mz(a, b, t0, t1, t), A2 = mz(b, c, t1, t2, t), A3 = mz(c, d, t2, t3, t); o.push(mz(mz(A1, A2, t0, t2, t), mz(A2, A3, t1, t3, t), t1, t2, t)); } } o.push(p[N - 1]); return o; };

export const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); };

// ───── materiales: [tipo, color, rugosidad, metal, extra]
const m = (type, col, rough, metal, o = {}) => ({ type, col: typeof col === 'string' ? hex(col) : col, rough, metal, spec: 1, coat: 0, coatR: 0.05, bump: 0, scale: 1, tex: [-1, -1, -1, -1], col2: [0, 0, 0], axis: [0, 0, 1], org: [0, 0, 0], par: [0, 0, 0, 0, 0, 0, 0, 0], ...o });
export const MAT = {
  aluFund: m(1, '#cdd0d2', 0.44, 1, { bump: 0.22, scale: 1500 }),
  aluFundOsc: m(1, '#9da1a4', 0.50, 1, { bump: 0.26, scale: 1300 }),
  aluMec: m(2, '#dcdee0', 0.24, 1, { bump: 0.12, scale: 5200 }),
  aluCep: m(3, '#d6d9db', 0.30, 1, { bump: 0.16, scale: 5200, axis: [1, 0, 0] }),
  acero: m(2, '#c0c2c4', 0.22, 1, { bump: 0.09, scale: 6000 }),
  aceroPul: m(0, '#d2d4d6', 0.10, 1),
  aceroOsc: m(2, '#5e6065', 0.30, 1, { bump: 0.08, scale: 5000 }),
  aceroTem: m(0, '#77797c', 0.28, 1),
  hierro: m(1, '#6b6a69', 0.55, 1, { bump: 0.28, scale: 1400 }),
  negro: m(0, '#17181a', 0.42, 0),
  negroMate: m(1, '#1b1c1e', 0.62, 0, { bump: 0.10, scale: 1600 }),
  grisPint: m(0, '#8d9296', 0.38, 0, { coat: 0.6, coatR: 0.12 }),
  imprim: m(0, '#9da29c', 0.40, 0, { coat: 0.5, coatR: 0.16 }),
  blanco: m(0, '#e9ebec', 0.45, 0, { coat: 1, coatR: 0.035 }),
  azul: m(0, '#0b56a6', 0.35, 0, { coat: 1, coatR: 0.04 }),
  rojo: m(0, '#b3161c', 0.35, 0, { coat: 1, coatR: 0.05 }),
  goma: m(5, '#1d1e20', 0.72, 0, { bump: 0.18, scale: 1400 }),
  gomaLisa: m(0, '#121314', 0.5, 0),
  carbono: m(4, '#34363a', 0.42, 0.5, { bump: 0.30, scale: 330, coat: 1, coatR: 0.05 }),
  anodRojo: m(0, '#a40e18', 0.22, 0.92), anodAzul: m(0, '#0d3f9e', 0.22, 0.92), anodOro: m(0, '#b08a3c', 0.26, 0.95), anodMorado: m(0, '#6a1a86', 0.24, 0.92),
  laton: m(0, '#b8923f', 0.24, 1), cobre: m(0, '#b4633a', 0.26, 1), titanio: m(1, '#8b857c', 0.36, 1, { bump: 0.10, scale: 1800 }),
  malla: m(7, '#8f9295', 0.32, 1, { bump: 0.55, scale: 620, par: [12, 0, 0, 0, 0, 0, 0, 0] }),
  mallaNeg: m(7, '#2a2b2e', 0.5, 0.1, { bump: 0.55, scale: 520, par: [10, 0, 0, 0, 0, 0, 0, 0] }),
  cristal: m(8, [0.93, 0.95, 0.95], 0.02, 0), rayos: m(10, '#a9bccd', 0.1, 0, { par: [2.2, 0.03, 0.62, 0, 0, 0, 0, 0] }),
  emisor: m(9, [1, 1, 1], 0.5, 0), flujo: m(16, [1, 1, 1], 0.5, 0, { par: [1.1, 1.0, 0, 0.12, 0, 0, 0, 0] }),
};
export const defMat = (n, o) => { MAT[n] = { ...m(0, '#888888', 0.4, 0), ...o, col: typeof o.col === 'string' ? hex(o.col) : (o.col ?? hex('#888888')) }; };
export const TEX = {}; // nombre → [índice, archivo, repetir]
export const defTex = (n, f, wrap = 0) => { TEX[n] = [Object.keys(TEX).length, f, wrap]; };
const ids = () => Object.fromEntries(Object.keys(MAT).map((k, i) => [k, i]));

// ───── luces: cajas de luz rectangulares alrededor de un centro c con tamaño de sujeto s
export const caja = (c, hacia, w, h, e, soft = 0.25, giro = 0) => { const n = V.norm(V.sub(hacia, c)); let u = V.norm(V.cross([0, 0, 1], n)); if (!isFinite(u[0]) || Math.abs(n[2]) > 0.999) u = [1, 0, 0]; let v = V.cross(n, u); if (giro) { const a = giro * D, q = V.add(V.mul(u, Math.cos(a)), V.mul(v, Math.sin(a))); v = V.cross(n, q); u = q; } return { c, u, v, hu: w / 2, hv: h / 2, e: typeof e === 'number' ? [e, e, e] : e, soft }; };
// Panel lejano que solo se ve en los reflejos. az: rumbo (0 = −x, el morro; 90 = +y), el: altura sobre el horizonte, a y b: semiángulos (°), e: color o intensidad (negativo: bandera negra), giro del panel, borde
export const tira = (az, el, a, b, e, giro = 0, borde = 0.06) => { const A = az * D, E = el * D, c = [-Math.cos(A) * Math.cos(E), Math.sin(A) * Math.cos(E), Math.sin(E)]; let u = Math.abs(c[2]) > 0.98 ? [0, 1, 0] : V.norm(V.cross([0, 0, 1], c)); u = V.norm(V.sub(u, V.mul(c, V.dot(u, c)))); const v = V.cross(c, u), g = giro * D; u = V.add(V.mul(u, Math.cos(g)), V.mul(v, Math.sin(g))); const k = typeof e === 'number' ? [e, e, e] : e; return [...c, ...u, Math.tan(a * D), Math.tan(b * D), ...k, borde]; };
// Paneles lejanos del estudio: solo se ven en los reflejos y dibujan la forma de las piezas (tiras largas, bordes definidos y banderas negras que dan contraste)
const TIRAS = {
  claro: [tira(205, 62, 34, 9, 1.7, 8), tira(78, 30, 40, 5, 1.9, 0), tira(282, 28, 40, 5, 1.9, 0), tira(20, 36, 16, 6, 1.5, 0), tira(110, 10, 34, 6, -0.42, 0, 0.12), tira(250, 10, 34, 6, -0.42, 0, 0.12), tira(0, 8, 24, 5, -0.36, 0, 0.12), tira(180, 9, 24, 5, -0.36, 0, 0.12)],
  grafito: [tira(200, 58, 36, 5, 1.9, 10), tira(72, 30, 38, 2.6, 2.3, 0), tira(288, 27, 38, 2.6, 2.1, 0), tira(18, 38, 14, 3, 1.5, 0), tira(160, 20, 12, 7, 0.7, 0, 0.15)],
};
export const PLATO = {
  // Estudio claro, como las fotos oficiales de prensa: fondo gris luminoso sin costuras
  claro: { dz: [0.60, 0.62, 0.65], dh: [0.30, 0.315, 0.335], dn: [0.20, 0.205, 0.215], bgA: hex('#c3c8ce'), bgB: hex('#989fa7'), bgC: hex('#f3f5f6'), bgp: [0, 0.10, 0.80, 0.95, -0.7, 0.9], suelo: { z: 0, rough: 0.26, refl: 0.16, sombra: 1, rebote: [0.34, 0.35, 0.37] }, k: 1, tiras: TIRAS.claro },
  // Estudio rojo de la marca: para abrir capítulos y ver la plata recortada
  rojo: { dz: [0.46, 0.40, 0.39], dh: [0.17, 0.115, 0.115], dn: [0.070, 0.034, 0.034], bgA: hex('#8c0d15'), bgB: hex('#4c060b'), bgC: hex('#c21a24'), bgp: [0, 0.06, 0.80, 0.85, -0.7, 0.9], suelo: { z: 0, rough: 0.22, refl: 0.30, sombra: 1, rebote: [0.16, 0.030, 0.032] }, k: 1, tiras: TIRAS.grafito },
  // Estudio azul del coche: para las piezas de metal
  azul: { dz: [0.36, 0.40, 0.48], dh: [0.10, 0.125, 0.19], dn: [0.030, 0.042, 0.078], bgA: hex('#0c2f7c'), bgB: hex('#07193f'), bgC: hex('#1b52bd'), bgp: [0, 0.06, 0.80, 0.85, -0.7, 0.9], suelo: { z: 0, rough: 0.22, refl: 0.30, sombra: 1, rebote: [0.028, 0.052, 0.14] }, k: 1, tiras: TIRAS.grafito },
  // Estudio arena: el color del desierto, para la geometría y el terreno
  arena: { dz: [0.62, 0.58, 0.52], dh: [0.36, 0.30, 0.235], dn: [0.24, 0.175, 0.118], bgA: hex('#d3b08a'), bgB: hex('#b0835a'), bgC: hex('#f3e6d3'), bgp: [0, 0.10, 0.80, 0.95, -0.7, 0.9], suelo: { z: 0, rough: 0.55, refl: 0.05, sombra: 1, rebote: [0.42, 0.31, 0.20] }, k: 1, tiras: TIRAS.claro },
  // Estudio grafito: el metal recorta contra un gris oscuro neutro
  grafito: { dz: [0.36, 0.37, 0.385], dh: [0.138, 0.143, 0.150], dn: [0.053, 0.055, 0.058], bgA: hex('#1d1e21'), bgB: hex('#141517'), bgC: hex('#43464b'), bgp: [0, 0.02, 0.85, 0.75, -0.7, 0.9], suelo: { z: 0, rough: 0.24, refl: 0.30, sombra: 1, rebote: [0.122, 0.125, 0.130] }, k: 1, tiras: TIRAS.grafito },
};
export const luces = (c, s, k = 1, o = {}) => { const p = (x, y, z) => [c[0] + x * s, c[1] + y * s, c[2] + z * s], L = [];
  L.push(caja(p(-0.7, -1.3, 2.5), c, 2.6 * s, 1.8 * s, 3.0 * k * (o.clave ?? 1), 0.35));
  L.push(caja(p(-2.9, -0.6, 0.9), c, 0.8 * s, 2.2 * s, [2.5 * k * (o.izq ?? 1), 2.6 * k * (o.izq ?? 1), 2.75 * k * (o.izq ?? 1)], 0.3));
  L.push(caja(p(2.8, 0.9, 1.2), c, 0.8 * s, 2.2 * s, 2.6 * k * (o.der ?? 1), 0.3));
  L.push(caja(p(0.6, 2.8, 1.9), c, 2.6 * s, 0.7 * s, 2.8 * k * (o.contra ?? 1), 0.3));
  if (o.frente !== 0) L.push(caja(p(0.9, -3.4, 0.9), c, 3.2 * s, 2.0 * s, 0.75 * k * (o.frente ?? 1), 0.75));
  return L; };

export class Escena {
  constructor(o = {}) { this.inst = []; this.geo = []; this.reg = []; this.plato = o.plato ?? PLATO.grafito; this.luz = o.luz ?? luces([0, 0, 0.1], 0.5); this.cam = null; this.pos = { expo: 1, bloom: 0.05, vin: 0.25, sat: 1.06, contr: 0.25, ao: 2.5, clamp: 10, capas: 0, niebla: [0, 0, 0], nieblaD: 0, filtro: 4, ...o.pos }; this.suelo = o.suelo === undefined ? this.plato.suelo : o.suelo; }
  // Añade una pieza. o: corte (1..3), capa, tinte, emis, par, hueca (malla abierta: verla por dentro no es una sección)
  pon(malla, mat, M = I, o = {}) { if (malla === 'b_tina') { this.tina = true; for (const x of this.inst) if (x.malla === 'c_pasos') x.malla = 'c_pasosT'; this.pon('c_pase', mat === 'blancoCoche' ? 'chapaPase' : mat, M, o); } /* los pases de rueda van soldados a la tina */ if (malla === 'c_pasos' && this.tina) malla = 'c_pasosT'; this.inst.push({ malla, mat, M, clave: o.clave, mask: o.capa || ['cristal', 'rayos', 'flujo'].includes(mat) || MAT[mat]?.type === 17 || MAT[mat]?.type === 8 || MAT[mat]?.type === 10 || MAT[mat]?.type === 16 || MAT[mat]?.type === 19 ? 16 : o.corte ? 1 << o.corte : o.soloVista ? 32 : 1, tinte: o.tinte ?? null, hueca: o.hueca, emis: o.emis ?? 0, par: o.par ?? [0, 0, 0, 1] }); if (this.inst.at(-1).mask === 16 && (o.corte || o.dentroDe) && [8, 10].includes(MAT[mat]?.type)) { const p = [...this.inst.at(-1).par]; p[1] = o.dentroDe ? -o.dentroDe : o.corte; this.inst.at(-1).par = p; } if (this.inst.at(-1).mask === 16) this.pos.capas = Math.max(this.pos.capas, o.maxCapas ?? 10); return this; }
  // Tubo a lo largo de unos puntos en metros; o.v: dato por punto (0..1), o.rr: factor de radio por punto, o.seg, o.cerrado
  tubo(pts, r, mat, M = I, o = {}) { const n = `~g${this.geo.length}`, cv = (o.v ? 1 : 0) + (o.rr ? 2 : 0) + (o.pared ? 4 : 0); this.geo.push(`V ${n} ${n5(r)} ${o.seg ?? 20} ${o.cerrado ? 1 : 0} ${cv} ${pts.length} ` + pts.map((p, i) => js(p) + (o.v ? ' ' + n5(o.v[i]) : '') + (o.rr ? ' ' + n5(o.rr[i]) : '')).join(' ') + (o.pared ? ' ' + n5(o.pared) : '')); return this.pon(n, mat, M, o); }
  // Mezcla de dos mallas con la misma topología (deformaciones); k puede salirse de 0..1
  morfo(a, b, k, mat, M = I, o = {}) { const n = `~g${this.geo.length}`; this.geo.push(`W ${n} ${a} ${b} ${n5(k)}`); return this.pon(n, mat, M, o); }
  camara(p, t, fov = 28, o = {}) { this.cam = { p, t, fov, roll: o.roll ?? 0, sx: o.sx ?? 0, sy: o.sy ?? 0, ap: o.ap ?? 0, fd: o.fd ?? V.len(V.sub(t, p)) }; return this; }
  // Región que se retira para enseñar la sección: planos [nx, ny, nz, d] con n·p + d > 0 dentro de lo retirado
  // Cámara térmica: focos [x, y, z, radio, intensidad]; plano: de qué lado del barrido se ve
  termico(focos, o = {}) { this.calor = { f: focos, k: o.k ?? 1, base: o.base ?? 0.10, suave: o.suave ?? 0.004, plano: o.plano ?? [0, 0, 0, 1] }; return this; }
  region(planos, o = {}) { this.reg.push({ p: planos, col: o.col ?? [0.62, 0.64, 0.66], rough: o.rough ?? 0.30, metal: o.metal ?? 0.9, mezcla: o.mezcla ?? 0.65, trama: o.trama ?? 0, term: o.term ?? [0, 0, 0, 0, 0, 0], une: [o.une?.[0] ?? 0, o.une?.[1] ?? 0] }); return this; }
}
export const baseCam = (c) => { const f = V.norm(V.sub(c.t, c.p)); let r = V.norm(V.cross(f, [0, 0, 1])); if (Math.abs(f[2]) > 0.9999999) r = [1, 0, 0]; let u = V.cross(r, f); if (c.roll) { const a = c.roll * D, r2 = V.add(V.mul(r, Math.cos(a)), V.mul(u, Math.sin(a))); u = V.cross(r2, f); r = r2; } return { p: c.p, r, u, f }; };
// Proyección de un punto del mundo a píxeles, igual que la del trazador
export const proyecta = (c, q, W = 1920, H = 1080) => { const b = baseCam(c), d = V.sub(q, c.p), z = V.dot(d, b.f), ty = Math.tan((c.fov / 2) * D), tx = (ty * W) / H; return [((V.dot(d, b.r) / z / tx - c.sx) * 0.5 + 0.5) * W, (0.5 - (V.dot(d, b.u) / z / ty - c.sy) * 0.5) * H, z]; };
const n5 = (x) => (Math.abs(x) < 1e-7 ? '0' : Number(x.toFixed(6)).toString()); const js = (a) => a.map(n5).join(' ');

export function cabecera(raiz = '') { const id = ids(); let s = ''; for (const [n, [i, f, w]] of Object.entries(TEX)) s += `T ${i} ${raiz}${f} ${w}\n`; for (const [n, q] of Object.entries(MAT)) s += `M ${id[n]} ${q.type} ${q.tex.map((k) => (typeof k === 'string' ? TEX[k][0] : k)).join(' ')} ${js(q.col)} ${js([q.rough, q.metal, q.spec, q.coat, q.coatR, q.bump, q.scale])} ${js(q.col2)} ${js(q.axis)} ${js(q.org)} ${js(q.par)}\n`; return s; }
// e0 y e1: la misma escena al abrir y al cerrar el obturador
// Cada pieza con ella misma al cerrar el obturador. Si entre medias aparece o desaparece alguna pieza igual, se toma la más cercana: emparejar por orden la barrería de un sitio a otro.
// Si en ese instante la pieza cambia de golpe de postura, solo se arrastra (promediar dos posturas muy distintas la aplastaría); si cambia de sitio, se queda como estaba.
const det3 = (A, B) => { const m = (k) => (A[k] + B[k]) / 2; return m(0) * (m(5) * m(10) - m(6) * m(9)) - m(1) * (m(4) * m(10) - m(6) * m(8)) + m(2) * (m(4) * m(9) - m(5) * m(8)); };
const lejos = (q, r) => Math.hypot(r.M[3] - q.M[3], r.M[7] - q.M[7], r.M[11] - q.M[11]);
const cierre = (q, r) => { if (r === q || lejos(q, r) > 0.6) return q; const [A, B] = [q.M, r.M]; return Math.abs(det3(A, B)) < 0.5 * Math.min(Math.abs(det3(A, A)), Math.abs(det3(B, B))) ? { ...r, M: [A[0], A[1], A[2], B[3], A[4], A[5], A[6], B[7], A[8], A[9], A[10], B[11]] } : r; };
// Los muelles cambian de malla según su largo: para emparejarlos cuenta la familia, no el escalón
const fam = (m) => m.replace(/^(f_m[a-z]+)\d+$/, '$1');
export function parejas(e0, e1) {
  const m = new Map(), n = new Map(), v = new Map(), c = new Map(); for (const q of e1.inst) { let l = m.get(q.malla); if (!l) m.set(q.malla, (l = [])); l.push(q); if (q.clave != null) c.set(fam(q.malla) + '#' + q.clave, q); }
  for (const q of e0.inst) n.set(q.malla, (n.get(q.malla) ?? 0) + 1);
  return e0.inst.map((q) => { const l = m.get(q.malla), k = v.get(q.malla) ?? 0; v.set(q.malla, k + 1); if (q.clave != null) return cierre(q, c.get(fam(q.malla) + '#' + q.clave) ?? q); if (!l) return q; if (l.length === n.get(q.malla)) return cierre(q, l[k]); let b = q, d = 0.35; const V = Math.abs(det3(q.M, q.M)); for (const r of l) { const g = lejos(q, r), W = Math.abs(det3(r.M, r.M)); if (g < d && W < 2.5 * V && V < 2.5 * W) { d = g; b = r; } } return cierre(q, b); });
}
export function cuadro(e0, e1, { out, w = 1920, h = 1080, spp = 6, frame = 0, t = 0, mate = null, grupos = null }) {
  const id = ids(); e1 = e1 ?? e0; const a = baseCam(e0.cam), b = baseCam(e1.cam), ty = Math.tan((e0.cam.fov / 2) * D), P = e0.pos, L = e0.luz, G = e0.suelo, B = e0.plato;
  let s = `F ${out} ${w} ${h} ${spp} ${frame} ${n5(t)}\n`; if (mate) s += `A ${mate}\n`;
  s += `C ${js([...a.p, ...a.r, ...a.u, ...a.f, ...b.p, ...b.r, ...b.u, ...b.f])} ${js([(ty * w) / h, ty, e0.cam.sx, e0.cam.sy, e0.cam.ap, e0.cam.fd])}\n`;
  s += `L ${L.length}\n` + L.map((l) => js([...l.c, ...l.u, ...l.v, l.hu, l.hv, ...l.e, l.soft])).join('\n') + '\n';
  if (B.tiras?.length) s += `U ${B.tiras.length} ${B.tiras.map(js).join(' ')}\n`;
  s += `D ${js([...B.dz, ...B.dh, ...B.dn])}\nB ${js([...B.bgA, ...B.bgB, ...B.bgC, ...B.bgp])}\nG ${G ? `1 ${js([G.z, G.rough, G.refl, G.sombra, ...G.rebote])}` : '0 0 0 0 0 0 0 0'}\n`;
  s += `R ${e0.reg.length}\n` + e0.reg.map((r) => `${r.p.length} ${r.p.map(js).join(' ')} ${js([...r.col, r.rough, r.metal, r.mezcla, r.trama, ...r.term])} ${r.une.join(' ')}`).join('\n') + '\n';
  if (e0.calor && e0.calor.k > 0) { const c = e0.calor; s += `Q ${c.f.length} ${js([c.k, c.base, c.suave, ...c.plano])} ${c.f.map(js).join(' ')}\n`; }
  s += `P ${js([P.expo, P.bloom, P.vin, P.sat, P.contr, P.ao, P.clamp, P.capas, 0])} ${js(P.niebla)} ${n5(P.nieblaD)} ${P.filtro}\n`;
  if (e0.geo.length) s += e0.geo.join('\n') + '\n';
  s += `I ${e0.inst.length}\n`;
  const pj = parejas(e0, e1); e0.inst.forEach((q, i) => { const r = pj[i]; const mv = q.M.some((v, k) => Math.abs(v - r.M[k]) > 1e-7); if (!(q.mat in id)) throw new Error(`material desconocido: ${q.mat}`); s += `${q.malla} ${id[q.mat]} ${q.mask} ${(q.tinte ? 1 : 0) + (q.hueca ? 2 : 0)} ${js(q.tinte ?? [1, 1, 1])} ${n5(q.emis)} ${js(q.par)} ${mv ? 1 : 0} ${js(q.M)}${mv ? ' ' + js(r.M) : ''}\n`; });
  if (grupos) { const g = grupos(e0); if (g.length) s += `K ${g.length}\n` + g.map((q) => `${q.id} ${q.l.length} ${q.l.join(' ')}`).join('\n') + '\n'; }
  return s + 'E\n';
}
