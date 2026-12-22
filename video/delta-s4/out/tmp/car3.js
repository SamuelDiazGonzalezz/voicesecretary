// ---------------------------------------------------------------------------
// Lancia Delta S4 en 3D, levantado del plano de cuatro vistas del cliente. Unidades: píxeles del plano
// (batalla 280 px = 2440 mm; 1 px = 8,71 mm). X: 0 morro → 490 zaga; H: altura sobre el suelo; Z: lateral (eje en 0).
const CAR = { fx: 116.5, rx: 396.5, wh: 35, rad: 35.5, archF: 43, archR: 42.5 };
const key1 = (tab) => (x) => { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [a, va] = tab[i - 1], [b, vb] = tab[i]; return lerp(va, vb, (x - a) / (b - a)); } return tab.at(-1)[1]; };
const CS = {
  yb: key1([[25, 45], [66, 45], [76, 18], [160, 17], [355, 17], [438, 18], [441, 60], [487, 61]]),
  zs: key1([[25, 86], [36, 93], [76, 96], [116, 98], [160, 93], [355, 95], [396, 99], [440, 101], [487, 96]]),
  zm: key1([[25, 88], [33, 95], [60, 99], [85, 103], [116, 106], [146, 104], [166, 98], [182, 94], [300, 94], [335, 97], [366, 104], [396, 107.5], [428, 106], [465, 101], [487, 98]]),
  yc: key1([[25, 69], [45, 77], [80, 81], [180, 84], [330, 85], [480, 88], [487, 88]]),
  zc: key1([[25, 88], [33, 93.5], [60, 95.5], [116, 98.5], [166, 95], [182, 93.5], [300, 93.5], [396, 100], [440, 100], [487, 96]]),
  ye: key1([[25, 73], [34, 77.5], [45, 80], [80, 86], [120, 92], [163, 97.5], [182, 98.5], [390, 99.5], [487, 100]]),
  ze: key1([[25, 84], [33, 88], [60, 90], [116, 91], [182, 89], [300, 89], [390, 91], [487, 92]]),
  yr: key1([[25, 74.5], [34, 79], [45, 81.5], [80, 87.7], [120, 93.7], [163, 101], [225, 143], [238, 145.5], [320, 150.5], [392, 152], [418, 138.5], [487, 100.8]]),
  zr: key1([[25, 70], [34, 74], [80, 77], [163, 79], [225, 64], [238, 62.5], [320, 60], [392, 60], [418, 64], [487, 84]]),
  yt: key1([[25, 75], [34, 80], [45, 83], [80, 89.5], [120, 96], [160, 102.5], [165, 103.5], [225, 146.5], [238, 149], [320, 154], [392, 155], [418, 140.5], [487, 101.5]]),
};
function carSec(x) {
  const yb = CS.yb(x), yr = CS.yr(x), zr = CS.zr(x), yt = CS.yt(x);
  return [[0, yb], [CS.zs(x) - 7, yb], [CS.zs(x), yb + 5], [CS.zm(x), Math.max(yb + 8, 58)], [CS.zc(x), CS.yc(x)], [CS.ze(x), CS.ye(x)], [zr, yr], [zr - 5, yr + (yt - yr) * 0.55], [zr * 0.55, yt - (yt - yr) * 0.12], [0, yt]];
}
const noseX = (x, z) => x + (x < 70 ? 9 * (Math.abs(z) / 95) ** 3 * (70 - x) / 45 : 0) - (x > 470 ? 4 * (Math.abs(z) / 95) ** 2 * (x - 470) / 17 : 0);

function carTextures() {
  const K = 6, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const WHITE = '#E9E9E4', BLK = '#08090B', LB = '#2E9CCB', DB = '#14224E', RED = '#C8161D';
  const pg = (g, pts, f) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } };
  const ln = (g, pts, w, col) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = col; g.lineJoin = 'round'; g.stroke(); };
  const BANDS = [[0, 0.12, LB], [0.12, 0.19, DB], [0.19, 0.31, LB], [0.31, 0.68, RED], [0.68, 0.8, LB], [0.8, 0.87, DB], [0.87, 1, LB]];
  // Costado (x, H). `flip`: en el otro lado los textos se dibujan espejados para que se lean bien.
  const sideC = (flip) => {
    const c = mk(500 * K, 200 * K), g = c.getContext('2d'); g.setTransform(K, 0, 0, -K, 0, 200 * K);
    g.fillStyle = WHITE; g.fillRect(0, 0, 500, 200);
    // Franjas Martini: aleta delantera y zaga (suben por el montante trasero hasta el techo).
    for (const [a, b, col] of BANDS) pg(g, [[38, lerp(72.5, 46, a)], [184, lerp(96, 90, a)], [184, lerp(96, 90, b)], [38, lerp(72.5, 46, b)]], col);
    const F = [[296, 34], [330, 50], [366, 66], [417, 91], [374, 150], [366, 160]], R = [[352, 34], [364, 44], [400, 72], [460, 91], [428, 126], [392, 160]];
    for (const [a, b, col] of BANDS) { const A1 = F.map((p, i) => [lerp(p[0], R[i][0], a), lerp(p[1], R[i][1], a)]), B1 = F.map((p, i) => [lerp(p[0], R[i][0], b), lerp(p[1], R[i][1], b)]); pg(g, [...A1, ...B1.reverse()], col); }
    // Cristales y marcos.
    pg(g, [[181, 97], [205, 117], [232, 144], [240, 145], [319, 147], [305, 98.5]], BLK);
    pg(g, [[312, 99.5], [326, 146.5], [374, 146.5], [392, 121], [378, 99.5]], BLK);
    ln(g, [[246, 104], [246, 128], [290, 128], [290, 105], [246, 104]], 0.7, '#4A4D52');
    // Faldón negro y juntas de chapa.
    g.fillStyle = BLK; g.fillRect(150, 0, 208, 33);
    ln(g, [[180, 33], [180, 97]], 0.7, '#3A3C40'); ln(g, [[306, 98], [301, 82], [289, 33]], 0.7, '#3A3C40'); ln(g, [[302, 81], [360, 62]], 0.6, '#55575B'); ln(g, [[42, 48], [42, 78]], 0.6, '#55575B'); ln(g, [[155, 56], [180, 80]], 0.6, '#55575B'); ln(g, [[180, 82], [302, 83]], 0.35, '#B9B9B4');
    // Marca de la puerta: disco rojo y rótulo.
    const text = (s, x, y, h, col, f = '900') => { g.save(); g.translate(x, y); g.scale(flip ? -1 : 1, -1); g.font = `${f} ${h}px "Red Hat Display"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 0, h * 0.06); g.restore(); };
    g.fillStyle = RED; g.beginPath(); g.arc(238, 62, 15, 0, 7); g.fill(); g.fillStyle = BLK; g.fillRect(203, 55.5, 70, 13.5); text('MARTINI', 238, 62, 13.5, '#F2F2EE');
    g.fillStyle = '#C46A1A'; g.fillRect(56, 65, 7, 3);
    return tex(c);
  };
  // Planta (x, z): capó, parabrisas, techo y portón.
  const topC = mk(500 * K, 220 * K), g = topC.getContext('2d'); g.setTransform(K, 0, 0, K, 0, 110 * K);
  g.fillStyle = WHITE; g.fillRect(0, -110, 500, 220);
  const both = (pts, f) => { pg(g, pts, f); pg(g, pts.map(([x, z]) => [x, -z]), f); };
  ln(g, [[58, -73], [128, -73], [128, 73], [58, 73], [58, -73]], 0.6, '#55575B');
  g.fillStyle = BLK; g.beginPath(); g.roundRect(66, -48, 16, 96, 3); g.fill();
  both([[137, 8], [150, 8], [156, 68], [137, 70]], BLK);
  for (let i = 0; i < 9; i++) { g.fillStyle = '#2C2F34'; g.fillRect(68, -46 + i * 10.4, 12, 1.2); }
  pg(g, [[163, -40], [161.5, 0], [163, 40], [168, 72], [173, 77], [180, 78], [221, 65], [225, 60], [225, -60], [221, -65], [180, -78], [173, -77], [168, -72]], BLK);
  g.fillStyle = RED; g.beginPath(); g.arc(49, 0, 7, 0, 7); g.fill(); g.fillStyle = BLK; g.fillRect(46, -17, 6, 34);
  g.save(); g.translate(49, 0); g.rotate(Math.PI / 2); g.fillStyle = '#F2F2EE'; g.font = '900 6px "Red Hat Display"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MARTINI', 0, 0.3); g.restore();
  g.save(); g.translate(217.5, 0); g.rotate(Math.PI / 2); g.fillStyle = '#F2F2EE'; g.font = '900 7px "Red Hat Display"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '1px'; g.fillText('LANCIA   MARTINI', 0, 0); g.restore();
  for (const s of [-1, 1]) { g.fillStyle = BLK; g.fillRect(240, s * 15 - 8, 17, 16); g.fillStyle = '#3A3D42'; g.fillRect(242, s * 15 - 6, 13, 12); }
  pg(g, [[324, -47], [366, -31], [366, 31], [324, 47]], '#15171A'); for (let i = 0; i < 11; i++) { g.fillStyle = '#3A3D42'; g.fillRect(325, -39 + i * 7.6, 40, 1.4); }
  ln(g, [[228, -62], [324, -62]], 0.5, '#8A8A86'); ln(g, [[228, 62], [324, 62]], 0.5, '#8A8A86');
  pg(g, [[420, -61], [474, -76], [476, -70], [476, 70], [474, 76], [420, 61]], BLK);
  for (const z of [-32, -11, 11, 32]) for (let i = 0; i < 4; i++) { g.fillStyle = '#34373C'; g.fillRect(421 + i * 3.4, z - 8, 1.8, 16); }
  // Frontal y trasera (z, H).
  const face = (rear) => {
    const c = mk(220 * K, 200 * K), f = c.getContext('2d'); f.setTransform(K, 0, 0, -K, 110 * K, 200 * K);
    f.fillStyle = WHITE; f.fillRect(-110, 0, 220, 200);
    const mesh2 = (pts, step) => { f.save(); pg(f, pts); f.clip(); f.fillStyle = '#060708'; f.fillRect(-110, 0, 220, 200); f.strokeStyle = '#54585E'; f.lineWidth = 0.3; for (let k = -120; k < 320; k += step) { f.beginPath(); f.moveTo(k - 110, 0); f.lineTo(k + 90, 200); f.moveTo(k - 110, 200); f.lineTo(k + 90, 0); f.stroke(); } f.restore(); };
    if (!rear) {
      mesh2([[-41, 69], [-2, 69], [-1, 56], [-37, 56]], 2.2); mesh2([[41, 69], [2, 69], [1, 56], [37, 56]], 2.2); ln(f, [[-41, 69], [-2, 69], [-1, 56], [-37, 56], [-41, 69]], 0.9, '#C9CCCF'); ln(f, [[41, 69], [2, 69], [1, 56], [37, 56], [41, 69]], 0.9, '#C9CCCF');
      f.fillStyle = '#0A0B0D'; for (const s of [-1, 1]) { f.beginPath(); f.arc(s * 83, 63.5, 11.4, 0, 7); f.fill(); f.beginPath(); f.arc(s * 60.5, 63.5, 11.4, 0, 7); f.fill(); }
    } else {
      mesh2([[-73, 98], [73, 98], [68, 80], [-68, 80]], 2.0);
      for (const s of [-1, 1]) { f.fillStyle = '#0A0B0D'; f.fillRect(s * 82 - 7.5, 68, 15, 23); f.fillStyle = '#C8161D'; f.fillRect(s * 82 - 6.5, 69, 13, 11); f.fillStyle = '#D9741A'; f.fillRect(s * 82 - 6.5, 81, 13, 9); }
      f.fillStyle = '#E4E4DC'; f.fillRect(-31, 64, 62, 14); ln(f, [[-31, 64], [31, 64], [31, 78], [-31, 78], [-31, 64]], 0.5, '#33363B');
    }
    return tex(c);
  };
  return { L: sideC(false), R: sideC(true), top: tex(topC), front: face(false), rear: face(true) };
}

function buildCar() {
  const C = G.car = {}, root = G.carRoot, T = carTextures();
  const paint = (map, o = {}) => {
    const m = new THREE.MeshPhysicalMaterial({ map, color: 0xcfcfcc, roughness: 0.42, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide, ...o });
    detail(m, { grain: 1, bump: 0, rough: 0.05, dirt: 0.03 });
    // Pasos de rueda: se recorta la chapa con el cilindro exacto de cada arco.
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh) => { prev(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (abs(vObj.z) > 52.0 && (distance(vObj.xy, vec2(${CAR.fx.toFixed(1)}, ${CAR.wh.toFixed(1)})) < ${CAR.archF.toFixed(1)} || distance(vObj.xy, vec2(${CAR.rx.toFixed(1)}, ${CAR.wh.toFixed(1)})) < ${CAR.archR.toFixed(1)})) discard;`); };
    m.customProgramCacheKey = () => 'car';
    return m;
  };
  const cm = (c, r, me, o = {}) => detail(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: me, ...o }), { grain: 2, bump: 0.02, rough: 0.08, dirt: 0.1 });
  const M = C.M = { L: paint(T.L), R: paint(T.R), top: paint(T.top), front: paint(T.front), rear: paint(T.rear), white: paint(null, { color: 0xb9b9b3 }), blk: cm(0x0b0c0e, 0.5, 0.1, { side: THREE.DoubleSide }), well: cm(0x050607, 0.95, 0, { side: THREE.DoubleSide }), tyre: cm(0x101113, 0.86, 0), rim: cm(0xb4b5b2, 0.38, 0.3), chrome: cm(0xe4e6e8, 0.12, 1), steel: cm(0x6e655d, 0.4, 0.9),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1 }), lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe9c0, emissiveIntensity: 0, roughness: 0.3 }) };
  const add = (geo, m, p = root) => { const e = new THREE.Mesh(geo, m); e.castShadow = true; e.receiveShadow = true; p.add(e); return e; };
  // Carrocería por secciones.
  const xs = []; for (let x = 25; x < 487; x += 4) xs.push(x); for (const k of [33, 45, 163, 165, 182, 225, 238, 320, 392, 418, 487]) xs.push(k);
  xs.sort((a, b) => a - b); const X = xs.filter((x, i) => i === 0 || x - xs[i - 1] > 0.5);
  const S = X.map(carSec);
  const strip = (i0, i1, sgn, uv, m) => {
    const pos = [], u = [];
    for (let a = 0; a < X.length - 1; a++) for (let b = i0; b < i1; b++) {
      const q = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].map(([i, j]) => { const [z, y] = S[i][j]; return [noseX(X[i], z), y, z * sgn, X[i]]; });
      for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(q[k][0], q[k][1], q[k][2]); u.push(...uv(q[k])); }
    }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g = toCreasedNormals(g, 0.5); return add(g, m);
  };
  const uvS = ([, y, , x]) => [x / 500, y / 200], uvT = ([, , z, x]) => [x / 500, 1 - (z + 110) / 220], uvF = (z, y, r) => [((r ? -z : z) + 110) / 220, y / 200];
  strip(2, 6, 1, uvS, M.L); strip(2, 6, -1, uvS, M.R);          // +Z es el costado izquierdo del coche
  strip(6, 9, 1, uvT, M.top); strip(6, 9, -1, uvT, M.top);
  M.under = paint(null, { color: 0x0b0c0e, clearcoat: 0, roughness: 0.8 }); strip(0, 2, 1, uvS, M.under); strip(0, 2, -1, uvS, M.under);
  for (const [i, m, r] of [[0, M.front, false], [X.length - 1, M.rear, true]]) {
    const pos = [], u = [], s = S[i], N = 24;
    const zAt = (y) => { let z = 0; for (let k = 1; k < 6; k++) { const [za, ya] = s[k], [zb, yb] = s[k + 1]; if (y >= ya && y <= yb) z = lerp(za, zb, (y - ya) / Math.max(1e-6, yb - ya)); } return z; };
    const y0 = s[0][1], y1 = s[6][1] - 0.01;
    for (let a = 0; a < 16; a++) for (let b = -N; b < N; b++) { const P = (aa, bb) => { const y = lerp(y0, y1, aa / 16), z = (Math.max(zAt(y), 4) * bb) / N; return [noseX(X[i], z) + (r ? 1.5 : -1.5) * Math.sin((aa / 16) * Math.PI), y, z]; }; const q = [P(a, b), P(a, b + 1), P(a + 1, b + 1), P(a + 1, b)]; for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k]); u.push(...uvF(q[k][2], q[k][1], !r)); } }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g = toCreasedNormals(g, 0.8); add(g, m);
  }
  // Pasos de rueda interiores y labio de los arcos.
  for (const [cx, r] of [[CAR.fx, CAR.archF], [CAR.rx, CAR.archR]]) for (const s of [-1, 1]) {
    const g = new THREE.CylinderGeometry(r, r, 46, 48, 1, true); g.rotateX(Math.PI / 2); const w = add(g, M.well); w.position.set(cx, CAR.wh, s * 74); w.castShadow = false;
    const d = add(new THREE.CircleGeometry(r, 40), M.well); d.position.set(cx, CAR.wh, s * 52); d.castShadow = false;
    const pts = []; for (let i = 0; i <= 40; i++) { const a = lerp(-0.32, Math.PI + 0.32, i / 40), x = cx + (r + 0.3) * Math.cos(a), y = CAR.wh + (r + 0.3) * Math.sin(a); const sc = carSec(x); let z = sc[3][0]; for (let k = 1; k < 6; k++) if (y >= sc[k][1] && y <= sc[k + 1][1]) z = lerp(sc[k][0], sc[k + 1][0], (y - sc[k][1]) / Math.max(1e-6, sc[k + 1][1] - sc[k][1])); if (y > CS.yb(x) + 1.5) pts.push(V3(x, y, s * (z + 0.2))); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 1.3, 8, false), M.white);
  }
  // Paragolpes delantero con faldón y divisor de aire.
  const up = [[76, 97, 50], [50, 97.5, 50], [36, 95, 50], [29, 84, 50], [25.5, 55, 50], [24, 0, 50]], dn = [[76, 101, 19], [48, 102, 19], [28, 97, 19], [17, 82, 19], [13.5, 50, 19], [12.5, 0, 19]];
  const cur = (t) => { const a = t.map(([x, z]) => V3(x, 0, z)), b = t.slice(0, -1).reverse().map(([x, z]) => V3(x, 0, -z)); return new THREE.CatmullRomCurve3([...a, ...b]); };
  const cu = cur(up), cd = cur(dn), pos = [], nU = 80, nV = 8;
  const pt = (i, j) => { const a = cu.getPoint(i / nU), b = cd.getPoint(i / nU), v = j / nV, k = v ** 1.9; return [lerp(a.x, b.x, k), lerp(50, 19, v), lerp(a.z, b.z, k)]; };
  for (let i = 0; i < nU; i++) for (let j = 0; j < nV; j++) { const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]; for (const k of [0, 1, 2, 0, 2, 3]) pos.push(...q[k]); }
  let bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); bg = toCreasedNormals(bg, 0.7); add(bg, M.white);
  const spl = new THREE.Shape(); cd.getPoints(80).forEach((p, i) => (i ? spl.lineTo(p.x, p.z) : spl.moveTo(p.x, p.z))); const sg = new THREE.ExtrudeGeometry(spl, { depth: 2.2, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 0.5, bevelSegments: 2 }); sg.rotateX(Math.PI / 2); add(sg, M.blk).position.y = 19;
  // Boca inferior del paragolpes y faros de niebla.
  const boca = add(new RoundedBoxGeometry(6, 8, 78, 3, 2), M.blk); boca.position.set(24.5, 46.5, 0);
  for (const s of [-1, 1]) for (const z of [64, 50]) { const l = add(new RoundedBoxGeometry(4, 7, 12, 3, 1.4), M.chrome); l.position.set(z > 60 ? 22.5 : 20.6, 38, s * z); }
  // Cuatro faros redondos con parábola y cristal.
  C.lamps = [];
  for (const s of [-1, 1]) for (const [z, r] of [[83, 10.2], [60.5, 10.2]]) {
    const g = new THREE.Group(); g.position.set(noseX(25, z) - 1.6, 63.5, s * z); g.rotation.y = s * (z > 70 ? 0.16 : 0.07); root.add(g);
    const ring = new THREE.TorusGeometry(r, 1.0, 12, 48); ring.rotateY(Math.PI / 2); add(ring, M.chrome, g);
    const bowl = new THREE.LatheGeometry(Array.from({ length: 12 }, (_, i) => new THREE.Vector2((i / 11) * r * 0.98, (i / 11) ** 2 * 6)), 40); bowl.rotateZ(Math.PI / 2); bowl.translate(6, 0, 0); add(bowl, detail(new THREE.MeshStandardMaterial({ color: 0xe8eaec, roughness: 0.14, metalness: 1, side: THREE.DoubleSide }), { bump: 0, dirt: 0.02 }), g);
    C.lamps.push(add(new THREE.SphereGeometry(2.4, 20, 14).translate(3.2, 0, 0), M.lamp, g));
    const dome = new THREE.SphereGeometry(r * 1.25, 36, 12, 0, Math.PI * 2, 0, 0.92); dome.rotateZ(Math.PI / 2); dome.translate(r * 0.76, 0, 0); const dm = add(dome, M.glass, g); dm.castShadow = false;
  }
  // Escudo de la calandra.
  const em = add(cylX(5.2, 1.6, 6), M.chrome); em.position.set(22.6, 63, 0);
  // Tomas laterales del montante trasero: caja que se separa de la carrocería y respira hacia delante.
  const sp = [[366, 153], [391, 154.5], [451, 109], [465, 92], [380, 92], [387, 109], [394, 120]];
  for (const s of [-1, 1]) {
    const out = (x, y) => lerp(103, 65, clamp((y - 92) / 62)) + (x < 400 ? 0 : -(x - 400) * 0.045), inn = (x, y) => lerp(88, 58, clamp((y - 92) / 62));
    const p = [], u = [], tri = THREE.ShapeUtils.triangulateShape(sp.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (const f of tri) for (const k of f) { const [x, y] = sp[k]; p.push(x, y, s * out(x, y)); u.push(x / 500, y / 200); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); add(g, s > 0 ? M.L : M.R);
    for (let i = 0; i < sp.length; i++) { const a = sp[i], b = sp[(i + 1) % sp.length], dark = i >= 4; const e = new THREE.BufferGeometry(); const v = [[...a, s * out(...a)], [...b, s * out(...b)], [...b, s * inn(...b)], [...a, s * inn(...a)]]; e.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((k) => v[k]), 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); e.computeVertexNormals(); add(e, dark ? M.blk : M.white); }
  }
  // Alerón de techo con derivas, retrovisores, antena, faldillas, silencioso y rejilla de techo.
  const bl = []; for (let i = 0; i <= 14; i++) { const v = i / 14; bl.push([lerp(389, 418, v), 155.5 + 14.5 * v ** 0.62]); }
  const blade = shapeOf([...bl, ...bl.slice().reverse().map(([x, y]) => [x + 0.8, y - 2.2])]); const ag = new THREE.ExtrudeGeometry(blade, { depth: 122, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 2 }); ag.translate(0, 0, -61); add(ag, M.blk);
  for (const s of [-1, 1]) {
    const d = new THREE.ExtrudeGeometry(shapeOf([[388, 154], [400, 169], [418, 171], [418.5, 141], [404, 147]]), { depth: 1.8, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4 }); d.translate(0, 0, -0.9); add(d, M.blk).position.z = s * 62;
    const mi = add(new THREE.SphereGeometry(7.5, 28, 18), M.white); mi.scale.set(0.75, 0.8, 1.1); mi.position.set(203, 108, s * 101); const arm = add(new THREE.CylinderGeometry(1.2, 1.6, 9, 12), M.blk); arm.rotation.x = s * 1.1; arm.position.set(201, 103, s * 94);
    const mg = add(new RoundedBoxGeometry(1, 11, 14, 2, 0.4), M.chrome); mg.position.set(208.6, 108, s * 101);
    const fl = add(new RoundedBoxGeometry(1.2, 34, 34, 2, 0.5), M.white); fl.position.set(446, 44, s * 80); fl.rotation.z = -0.12;
  }
  const an = add(new THREE.CylinderGeometry(0.35, 0.7, 62, 10), M.blk); an.position.set(293, 184, 0); an.rotation.z = -0.06;
  const si = add((() => { const g = new THREE.CapsuleGeometry(10.5, 46, 10, 32); g.rotateX(Math.PI / 2); return g; })(), M.steel); si.position.set(462, 38, 0);
  for (const s of [-1, 1]) { const t = add(new THREE.CylinderGeometry(4.4, 4.4, 20, 24, 1, true), detail(new THREE.MeshStandardMaterial({ color: 0x6e655d, roughness: 0.4, metalness: 0.9, side: THREE.DoubleSide }), {})); t.rotation.z = Math.PI / 2 - 0.12; t.position.set(478, 35, s * 36); }
  // Ruedas: neumático con dibujo, llanta blanca con ventanas redondas, buje y tuercas.
  C.wheels = [];
  const tp = []; const half = 15; for (let i = 0; i <= 28; i++) { const a = -Math.PI / 2 + (i / 28) * Math.PI; const e = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.42, c = Math.abs(Math.cos(a)) ** 0.5; tp.push([25 + 10.5 * c, half * e]); }
  const tg = new THREE.LatheGeometry([[24, -half + 1.5], ...tp, [24, half - 1.5]].map(([r, z]) => new THREE.Vector2(r, z)), 180); { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); if (r > 34.2) { const k = Math.sin(a * 45 + Math.sign(y) * 0.9 + y * 0.25) > 0.55 ? -0.9 : 0, k2 = Math.abs(Math.abs(y) - 5) < 0.9 ? -1.0 : 0, d = 1 + Math.min(k, k2) / r; p.setX(i, x * d); p.setZ(i, z * d); } } tg.computeVertexNormals(); } tg.rotateX(Math.PI / 2);
  const holes = Array.from({ length: 12 }, (_, i) => circ(16.6 * Math.cos((i / 12) * 6.28319), 16.6 * Math.sin((i / 12) * 6.28319), 2.5, 20));
  const disc = extr(shapeOf(circ(0, 0, 21.5, 72), holes), 1.8, 0.4);
  const barrel = new THREE.LatheGeometry([[25.4, -14], [26, -13], [23.4, -11.5], [22, -6], [21.4, 3], [22.4, 10], [24.4, 12.6], [26, 13.4], [25.2, 14.2], [23.6, 13], [21.6, 10]].map(([r, z]) => new THREE.Vector2(r, z)), 72); barrel.rotateX(Math.PI / 2);
  const hub = new THREE.LatheGeometry([[0, 5.4], [2.6, 5.2], [3.4, 4.4], [3.6, 2.6], [9.5, 1.6], [12, 0], [0, -1]].map(([r, z]) => new THREE.Vector2(r, z)), 48); hub.rotateX(Math.PI / 2);
  for (const cx of [CAR.fx, CAR.rx]) for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(cx, CAR.wh, s * 88); if (s < 0) w.rotation.y = Math.PI; root.add(w);
    const sp2 = new THREE.Group(); w.add(sp2); add(tg, M.tyre, sp2); add(barrel, M.rim, sp2); const dd = add(disc, M.rim, sp2); dd.position.z = 5.4; const hh = add(hub, M.rim, sp2); hh.position.z = 7.4;
    const br = add(cylZ(18, 2.4, 48), M.steel, w); br.position.z = 0; br.castShadow = false;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28319 + 0.3, n = add(new THREE.CylinderGeometry(1.15, 1.15, 2.2, 6).rotateX(Math.PI / 2), M.chrome, sp2); n.position.set(6.8 * Math.cos(a), 6.8 * Math.sin(a), 10); }
    C.wheels.push([sp2, s, w, cx]);
  }
  // Escala y origen: centro entre ejes, suelo en y = 0. 1 unidad = 2 cm.
  C.k = 0.4355; for (const o of root.children) { o.position.x -= 256.5; } root.scale.setScalar(C.k);
}
// Coche: giro de ruedas, dirección, faros, rayos X (0..1) y, si se pide, el conjunto motor dentro.
const CAR_ENG = { x: 362, y: 53, s: 0.40 };
function rigCar(st) {
  glInit();
  rig({ ...(st.engine ?? {}), vis: { ...(st.engine?.vis ?? {}), stand: false, hide: ['down'] } });
  const C = G.car, x = st.xray ?? 0;
  G.carRoot.visible = true; G.carRoot.position.set(0, -36 + (st.lift ?? 0), 0);
  G.root.visible = !!st.engine;
  G.root.scale.setScalar(CAR_ENG.s); G.root.position.set((CAR_ENG.x - 256.5) * C.k, -36 + CAR_ENG.y * C.k, 0);
  G.post.uniforms.aoR.value = 6;
  for (const m of Object.values(C.M)) { if (m.userData.ux) { m.userData.ux.value = x; m.transparent = x > 0.002; m.depthWrite = x < 0.5; } }
  C.M.glass.opacity = 0.18 * (1 - x);
  C.M.lamp.emissiveIntensity = (st.lights ?? 0) * 9;
  for (const [sp, s] of C.wheels) sp.rotation.z = -s * (st.roll ?? 0);
  for (const [, s, w, cx] of C.wheels) w.rotation.y = (s < 0 ? Math.PI : 0) + (cx < 200 ? (st.steer ?? 0) : 0);
  G.key.castShadow = true; G.key.shadow.intensity = 1 - 0.6 * x; G.post.uniforms.aoK.value = 0.9 * (1 - x);
  if (st.pos) { G.carRoot.position.set(st.pos[0], -36, st.pos[1]); } G.carRoot.rotation.y = st.rot ?? 0; G.floor.visible = st.floor ?? true;
  G.ap = st.ap ?? 2; G.post.uniforms.expo.value = st.expo ?? 0.66;
}
