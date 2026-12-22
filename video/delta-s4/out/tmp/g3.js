// ---------------------------------------------------------------------------
// El twincharger en 3D. Unidades: centímetros aproximados (escalas legibles, no plano de fábrica).
// Ejes: X a lo largo del cigüeñal (−X delante, donde van las poleas), Y arriba, Z hacia el lado de admisión.
// Recorrido del aire (según el guion): filtro → Volumex (Roots, por correa desde el cigüeñal, con embrague
// electromagnético) → antirretorno → turbo KKK (en serie) → intercooler → colector → cilindros.
// Derivación (bypass): del filtro al turbo saltándose el Volumex, con mariposa. Escape → turbina → wastegate.

const G = { ready: false };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const X_CYL = [-19.5, -6.5, 6.5, 19.5];
const CRANK_Y = -12, CRANK_R = 3.6, ROD_L = 12.5;
const PHASE = [0, Math.PI, Math.PI, 0];           // muñequillas 1-4 y 2-3 opuestas
const FIRE = [0, 3, 1, 2];                        // orden de encendido 1-3-4-2 (posición en el ciclo de 720°)

const HEX = { ink: 0x0b0c0e, paper: 0xe8e9e6, yellow: 0xe9a825, fire: 0xee7a1e, red: 0xd7262d, ice: 0x7fb4dd, blue: 0x2f6fb5 };

// Material físico con detalle procedural en espacio de objeto: grano de fundición (relieve), variación de rugosidad,
// suciedad en los poros y vista de rayos X por ángulo (los bordes se ven, el centro se vuelve transparente).
const GLSL_NOISE = `
varying vec3 vObj; uniform float uX; uniform vec4 uSurf; uniform mat3 normalMatrix;
float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
// Ruido de valor con derivada analítica: el relieve sale liso, sin bloques de 2 × 2 píxeles.
vec4 vnd(vec3 x){ vec3 i = floor(x), f = x - i, u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
  float a = h31(i), b = h31(i + vec3(1,0,0)), c = h31(i + vec3(0,1,0)), d = h31(i + vec3(1,1,0)), e = h31(i + vec3(0,0,1)), g = h31(i + vec3(1,0,1)), h = h31(i + vec3(0,1,1)), k = h31(i + vec3(1,1,1));
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = -a + b + c - d + e - g - h + k;
  return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
    du * (vec3(k1, k2, k3) + u.yzx * vec3(k4, k5, k6) + u.zxy * vec3(k6, k4, k5) + k7 * u.yzx * u.zxy)); }
float vn3(vec3 p){ return vnd(p).x; }
vec3 gObj;`;
function detail(m, { grain = 6, bump = 0.05, rough = 0.18, dirt = 0.25, tint = null, xray = true } = {}) {
  const surf = { value: new THREE.Vector4(grain, bump, rough, dirt) };
  m.userData.ux = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uX = xray ? m.userData.ux : { value: 0 }; sh.uniforms.uSurf = surf;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_NOISE)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        // El grano se apaga cuando es más fino que el píxel (sin centelleo al mover la cámara).
        float fw = length(fwidth(vObj)) * uSurf.x, fA = 1.0 - smoothstep(0.35, 1.0, fw), fB = 1.0 - smoothstep(0.35, 1.0, fw * 0.3);
        vec4 v1 = vec4(0.5, 0.0, 0.0, 0.0), v2 = v1;
        if (fA > 0.01) v1 = vnd(vObj * uSurf.x);
        if (fB > 0.01 && uSurf.y > 0.0) v2 = vnd(vObj * uSurf.x * 0.3 + 3.0);
        float nA = mix(0.5, v1.x, fA), nB = vn3(vObj * uSurf.x * 0.13 + 7.0);
        gObj = v1.yzw * fA * 0.55 + v2.yzw * fB * 0.45;
        roughnessFactor = clamp(roughnessFactor + (nB - 0.5) * 1.3 * uSurf.z + (nA - 0.5) * uSurf.z * 0.6, 0.05, 1.0);
        diffuseColor.rgb *= 1.0 - uSurf.w * smoothstep(0.3, 1.0, nB * 0.6 + (1.0 - nA) * 0.4);
        ${tint ?? ''}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 0.35 + 1.3 * smoothstep(0.25, 0.8, vn3(vObj * 0.22 + 11.0));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 gv = normalMatrix * gObj * uSurf.y * 1.5; normal = normalize(normal - (gv - dot(gv, normal) * normal)); }`)
      .replace('#include <opaque_fragment>', `
        if (uX > 0.001) { float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 1.7);
          diffuseColor.a *= mix(1.0, clamp(0.035 + 0.62 * fr, 0.0, 1.0), uX); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'd' + (tint ? tint.length : 0);
  m.userData.surf = surf;
  return m;
}
function mat(color, roughness, metalness, o = {}) {
  const { d, ...rest } = o;
  return detail(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...rest }), d ?? {});
}
// Estudio fotográfico: caja oscura con ventanas de luz grandes; de ahí salen los reflejos del metal.
function studioEnv(r) {
  const s = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(40, 24, 40), new THREE.MeshBasicMaterial({ color: 0x0b0d11, side: THREE.BackSide })); s.add(box);
  const soft = (w, h, x, y, z, k, tone = [1, 1, 1]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.setRGB(k * tone[0], k * tone[1], k * tone[2]); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  soft(20, 7, 0, 11.5, 2, 9);                       // ventana cenital grande
  soft(3, 14, -17, 3, 9, 7, [1, 0.96, 0.9]);        // tira cálida, izquierda
  soft(3, 14, 17, 4, 6, 5, [0.9, 0.95, 1]);         // tira fría, derecha
  soft(24, 1.6, 0, 5, -18, 10);                     // contraluz alargado
  soft(10, 5, -8, 1, 19, 1.6);                      // relleno frontal
  soft(30, 30, 0, -11.8, 0, 0.12);                  // rebote del suelo
  const pm = new THREE.PMREMGenerator(r);
  return pm.fromScene(s, 0.015).texture;
}

// Planos de corte (vista seccionada). Se mantienen los puntos con distancia ≥ 0.
const CUT = {
  eng: new THREE.Plane(V3(0, 0, -1), 999),     // bloque y culata: quita la mitad +Z (lado de cámara)
  vx: new THREE.Plane(V3(1, 0, 0), 999),       // Volumex: quita la tapa delantera (−X)
  tb: new THREE.Plane(V3(-1, 0, 0), 999),      // carcasas del turbo: quita la mitad trasera (+X), de frente a los dos rodetes
  ic: new THREE.Plane(V3(0, -1, 0), 999),      // intercooler: quita la tapa superior
};

function roundBox(w, h, d, r = 1) { return new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)); }
function cylX(r, len, seg = 40, open = false) { const g = new THREE.CylinderGeometry(r, r, len, seg, 1, open); g.rotateZ(Math.PI / 2); return g; }
function cylZ(r, len, seg = 40, open = false) { const g = new THREE.CylinderGeometry(r, r, len, seg, 1, open); g.rotateX(Math.PI / 2); return g; }
function mesh(geo, material, x = 0, y = 0, z = 0, parent = null) { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); (parent ?? G.root).add(m); return m; }

// Perfil de rotor Roots de n lóbulos, cicloidal: epicicloide por fuera del círculo primitivo e hipocicloide por
// dentro. Dos rotores iguales, con ejes a 2R, engranan sin tocarse ni dejar hueco (es el perfil real de estos compresores).
function rootsShape(R, n = 2, steps = 40) {
  const g = R / (2 * n), s = new THREE.Shape(), pts = [];
  for (let k = 0; k < n; k++) {
    const a0 = (k * 2 * Math.PI) / n - Math.PI / (2 * n);
    for (let i = 0; i < steps; i++) { const th = (i / steps) * (Math.PI / n), c = R + g; pts.push([c * Math.cos(th) - g * Math.cos((c / g) * th), c * Math.sin(th) - g * Math.sin((c / g) * th), a0]); }
    for (let i = 0; i < steps; i++) { const th = (i / steps) * (Math.PI / n), c = R - g; pts.push([c * Math.cos(th) + g * Math.cos((c / g) * th), c * Math.sin(th) - g * Math.sin((c / g) * th), a0 + Math.PI / n]); }
  }
  pts.forEach(([x, y, a], i) => { const X = (x * Math.cos(a) - y * Math.sin(a)) * 0.985, Y = (x * Math.sin(a) + y * Math.cos(a)) * 0.985; i ? s.lineTo(X, Y) : s.moveTo(X, Y); });
  s.closePath();
  return s;
}
function gearShape(r, teeth, depth) {
  const s = new THREE.Shape(), N = teeth * 8;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, k = (i % 8);
    const rr = k < 3 ? r : (k === 3 || k === 7 ? r - depth / 2 : r - depth);
    if (i === 0) s.moveTo(rr * Math.cos(a), rr * Math.sin(a)); else s.lineTo(rr * Math.cos(a), rr * Math.sin(a));
  }
  return s;
}
// Alzado de válvula en función del ángulo de leva respecto al máximo: la misma ley dibuja la leva y mueve la válvula.
const CAM = { base: 1.3, lift: 1.45, half: 1.13 };
const camLift = (a) => { let d = Math.abs(((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); return d < CAM.half ? CAM.lift * Math.cos((Math.PI / 2) * (d / CAM.half)) ** 2 : 0; };
function camShape() {
  const s = new THREE.Shape(), N = 96;
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, r = CAM.base + camLift(a); if (i === 0) s.moveTo(r * Math.cos(a), r * Math.sin(a)); else s.lineTo(r * Math.cos(a), r * Math.sin(a)); }
  return s;
}
const extr = (shape, depth, bevel = 0.15) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 48 });

// Textura de franjas (aletas del intercooler, nervios de la correa) generada por código.
function stripeTex(n, light, dark, w = 256, h = 16) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = dark; g.fillRect(0, 0, w, h);
  g.fillStyle = light;
  for (let i = 0; i < n; i++) g.fillRect((i / n) * w, 0, (w / n) * 0.5, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Tubos: curva + radio + material + flujo. Devuelve el registro del conducto.
const PIPES = {};
// Tornillos (cabeza hexagonal y arandela) en instancias: [[x, y, z], ...] y normal.
function bolts(list, normal, size, parent, material = null) {
  const hex = new THREE.CylinderGeometry(size, size, size * 0.8, 6); hex.translate(0, size * 0.55, 0);
  const wash = new THREE.CylinderGeometry(size * 1.45, size * 1.45, size * 0.22, 20);
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(...normal).normalize()), one = V3(1, 1, 1);
  for (const [geo, m] of [[hex, material ?? G.M.steel], [wash, material ?? G.M.steelD]]) {
    const im = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach((p, i) => im.setMatrixAt(i, new THREE.Matrix4().compose(V3(...p), q, one)));
    im.castShadow = false; im.receiveShadow = true; (parent ?? G.root).add(im);
  }
}
function cable(pts, r, m, parent) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), 40, r, 10, false); return mesh(g, m, 0, 0, 0, parent); }
function pipe(id, pts, r, material, { coupler = true, tension = 0.5, flow = null, seg = 96 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), false, 'catmullrom', tension);
  const geo = new THREE.TubeGeometry(curve, seg, r, 28, false);
  const m = mesh(geo, material);
  const rec = { id, curve, r, mesh: m, material, couplers: [], len: curve.getLength(), flow };
  if (coupler) for (const u of [0.035, 0.965]) {
    const p = curve.getPointAt(u), tng = curve.getTangentAt(u);
    const c = new THREE.Group(); c.position.copy(p); c.quaternion.setFromUnitVectors(V3(0, 1, 0), tng); G.root.add(c); rec.couplers.push(c);
    const L = r * 1.9;
    const sleeve = new THREE.Mesh(new THREE.LatheGeometry([[1.02, -0.5], [1.15, -0.5], [1.17, -0.46], [1.15, -0.4], [1.15, 0.4], [1.17, 0.46], [1.15, 0.5], [1.02, 0.5]].map(([a, b]) => new THREE.Vector2(a * r, b * L)), 40), G.M.hose); c.add(sleeve);
    for (const k of [-0.33, 0.33]) {
      const band = new THREE.Mesh(new THREE.LatheGeometry([[1.14, -0.24], [1.21, -0.24], [1.21, 0.24], [1.14, 0.24]].map(([a, b]) => new THREE.Vector2(a * r, b)), 40), G.M.steel); band.position.y = k * L; c.add(band);
      const scr = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.62, 1.1), G.M.steel); scr.position.set(r * 1.26, k * L, 0); c.add(scr);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.5, 6), G.M.steelD); head.rotation.x = Math.PI / 2; head.position.set(r * 1.3, k * L, 0.75); c.add(head);
    }
  }
  PIPES[id] = rec;
  return rec;
}

// Trazadores del flujo: «cometas» alineados con el conducto, avanzan con la fase del flujo.
const FLOWS = {};
function flow(id, curve, n, color, { r = 0.55, len = 3.2 } = {}) {
  const geo = new THREE.CapsuleGeometry(r, len, 4, 10);
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const im = new THREE.InstancedMesh(geo, material, n);
  im.frustumCulled = false; im.renderOrder = 10;
  G.root.add(im);
  FLOWS[id] = { curve, n, im, material, base: color };
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _up = V3(0, 1, 0);
const _c0 = new THREE.Color(), _c1 = new THREE.Color(), _cc = new THREE.Color();
function setFlow(id, phase, amount, { color = null, scale = 1, grad = null } = {}) {
  const F = FLOWS[id];
  if (!F) return;
  F.im.visible = amount > 0.01;
  if (!F.im.visible) return;
  F.material.opacity = Math.min(1, amount);
  if (color != null) F.material.color.set(color); else F.material.color.set(F.base);
  for (let i = 0; i < F.n; i++) {
    const u = (((i / F.n + phase) % 1) + 1) % 1;
    const p = F.curve.getPointAt(u), tg = F.curve.getTangentAt(u);
    _q.setFromUnitVectors(_up, tg);
    // Aparecen y desaparecen en los extremos para no «cortarse» en seco.
    const fade = Math.min(1, u / 0.06, (1 - u) / 0.06);
    _s.set(scale * fade, scale * fade, scale * fade);
    _m4.compose(p, _q, _s);
    F.im.setMatrixAt(i, _m4);
    if (grad) { _c0.set(grad[0]); _c1.set(grad[1]); _cc.copy(_c0).lerp(_c1, clamp((u - grad[2]) / (grad[3] - grad[2]))); F.im.setColorAt(i, _cc); }
    else if (F.im.instanceColor) F.im.setColorAt(i, _cc.set(0xffffff));
  }
  if (grad) F.material.color.set(0xffffff);
  F.im.instanceMatrix.needsUpdate = true;
  if (F.im.instanceColor) F.im.instanceColor.needsUpdate = true;
}

function glInit() {
  if (G.ready) return;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
  r.setPixelRatio(1); r.setSize(W, H, false);
  r.toneMapping = THREE.NoToneMapping;
  r.outputColorSpace = THREE.LinearSRGBColorSpace;      // la composición final aplica la curva y el sRGB
  r.localClippingEnabled = true;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.environment = studioEnv(r);
  scene.environmentIntensity = 0.85;
  const cam = new THREE.PerspectiveCamera(32, W / H, 4, 2400);
  const key = new THREE.DirectionalLight(0xfff3e2, 2.6); key.position.set(-90, 170, 110); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.35; key.shadow.radius = 5;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xdfe9ff, 1.5); rim.position.set(130, 70, -150); scene.add(rim);
  const root = new THREE.Group(); scene.add(root);
  const carRoot = new THREE.Group(); scene.add(carRoot); carRoot.visible = false;
  Object.assign(G, { canvas, r, scene, cam, root, carRoot, key, rim });
  shadowBox(100);
  buildMaterials();
  buildCar();
  buildEngine(); buildVolumex(); buildTurbo(); buildIntake(); buildExhaust(); buildStand();
  G.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 12, 48), new THREE.MeshBasicMaterial({ color: HEX.red, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  G.ring.renderOrder = 12; root.add(G.ring);
  // Posición de reposo y dirección de despiece de cada pieza (desde el centro del conjunto).
  const C = V3(6, 6, 6), box = new THREE.Box3(), ctr = new THREE.Vector3();
  for (const o of root.children) {
    o.userData.base = o.position.clone();
    box.setFromObject(o); box.getCenter(ctr);
    const d = ctr.clone().sub(C); d.y *= 0.8;
    o.userData.exp = (o === G.eng.grp || o.isInstancedMesh || o === G.ring || o === G.stand) ? V3(0, 0, 0) : d.multiplyScalar(0.45);
  }
  root.traverse((o) => { if (o.isMesh && !(o.material instanceof THREE.MeshBasicMaterial)) { if (!o.isInstancedMesh) { o.geometry.computeBoundingSphere(); o.castShadow = o.geometry.boundingSphere.radius > 3.2; } o.receiveShadow = true; } });
  // Suelo del estudio: oscuro, recibe la sombra y se pierde en el fondo de marca.
  const floorM = new THREE.MeshStandardMaterial({ color: 0x131518, roughness: 0.78, metalness: 0.0, transparent: true });
  floorM.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFl = position.xy;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFl;').replace('#include <opaque_fragment>', 'diffuseColor.a *= 1.0 - smoothstep(0.12, 1.0, length(vFl));\n#include <opaque_fragment>');
  };
  G.floor = new THREE.Mesh(new THREE.CircleGeometry(1, 96), floorM); G.floor.rotation.x = -Math.PI / 2; G.floor.receiveShadow = true; scene.add(G.floor);
  setFloor(-36, 330);
  // Composición: imagen lineal en coma flotante con MSAA y profundidad → oclusión ambiental, desenfoque óptico y curva.
  G.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
  G.post = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending,
    uniforms: { tC: { value: G.rt.texture }, tD: { value: G.rt.depthTexture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, nf: { value: new THREE.Vector2(4, 2400) }, foc: { value: 150 }, ap: { value: 0 }, aoR: { value: 5 }, aoK: { value: 0.9 }, tanF: { value: 0.3 }, expo: { value: 1 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tC, tD; uniform vec2 px, nf; uniform float foc, ap, aoR, aoK, tanF, expo;
      float lin(vec2 q){ float z = texture2D(tD, q).x; return nf.x * nf.y / (nf.y - z * (nf.y - nf.x)); }
      float coc(float d){ return clamp(abs(d - foc) / d * ap, 0.0, 13.0); }
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      void main(){
        float d = lin(u); vec4 c = texture2D(tC, u);
        float r = coc(d);
        // Desenfoque óptico: disco de ángulo áureo; cada muestra solo cuenta si su propio círculo alcanza el píxel.
        if (ap > 0.0) { vec4 acc = c; float w = 1.0; float R = max(r, 1.0);
          float rm = 0.0; for (int k = 0; k < 4; k++) { vec2 o = vec2(k < 2 ? 9.0 : 0.0, k < 2 ? 0.0 : 9.0) * (k == 1 || k == 3 ? -1.0 : 1.0); rm = max(rm, min(coc(lin(u + o * px)), 13.0)); }
          R = max(r, rm * 0.8);
          if (R > 1.0) { for (int i = 1; i < 26; i++) { float f = sqrt(float(i) / 26.0) * R, a = float(i) * 2.39996; vec2 q = u + vec2(cos(a), sin(a)) * f * px; float dd = lin(q); float cs = coc(dd); if (dd > d + 2.0) cs = min(cs, r * 1.5); float ww = smoothstep(f - 1.0, f + 1.0, cs + 0.5); acc += texture2D(tC, q) * ww; w += ww; } c = acc / w; } }
        // Oclusión ambiental en pantalla: ennegrece juntas, rincones y contactos.
        float ao = 0.0;
        if (aoK > 0.0 && d < nf.y * 0.9) { float pr = aoR / (d * tanF) * 0.5; float n = 0.0;
          float h0 = fract(sin(dot(floor(u / px), vec2(12.9898, 78.233))) * 43758.5453) * 6.2831;
          for (int i = 0; i < 10; i++) { float f = (float(i) + 0.6) / 10.0, a = h0 + float(i) * 2.39996; vec2 o = vec2(cos(a) * px.x / px.y, sin(a)) * f * pr;
            float d1 = lin(u + o), d2 = lin(u - o); float dv = d - 0.5 * (d1 + d2);
            float rg = smoothstep(aoR * 3.0, aoR * 0.8, abs(d - d1)) * smoothstep(aoR * 3.0, aoR * 0.8, abs(d - d2));
            ao += smoothstep(0.02, 0.45, dv / aoR) * rg; }
          ao = ao / 10.0; }
        c.rgb *= 1.0 - aoK * ao;
        vec3 o = aces(c.rgb * expo);
        o = mix(o * 12.92, 1.055 * pow(max(o, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, o));
        gl_FragColor = vec4(o * clamp(c.a, 0.0, 1.0), clamp(c.a, 0.0, 1.0));
      }`,
  });
  G.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), G.post); G.quad.frustumCulled = false;
  G.qScene = new THREE.Scene(); G.qScene.add(G.quad); G.qCam = new THREE.Camera();
  G.small = makeCanvas(W / 4, H / 4);
  G.ready = true;
}
function shadowBox(s) { const c = G.key.shadow.camera; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 20; c.far = 700; c.updateProjectionMatrix(); }
function setFloor(y, rad) { G.floor.position.y = y; G.floor.scale.set(rad, rad, rad); }

function buildMaterials() {
  const fin = stripeTex(64, '#D3D7DB', '#24272B');
  fin.repeat.set(3, 1);
  const belt = stripeTex(8, '#33363B', '#0B0C0E', 256, 8);
  G.tex = { fin, belt };
  const ds = { side: THREE.DoubleSide };
  const heatTint = `{ float hb = vn3(vObj * 0.09 + 3.0); vec3 bronze = vec3(0.30, 0.24, 0.19), blue = vec3(0.16, 0.20, 0.34); diffuseColor.rgb = mix(diffuseColor.rgb, bronze, smoothstep(0.35, 0.8, hb) * 0.4); diffuseColor.rgb = mix(diffuseColor.rgb, blue, smoothstep(0.55, 0.85, hb) * 0.45); }`;
  G.M = {
    aluCast: mat(0x8b8f94, 0.6, 0.85, { clippingPlanes: [CUT.eng], ...ds, d: { grain: 5, bump: 0.10, rough: 0.12, dirt: 0.38 } }),
    head: mat(0xb0b4b8, 0.44, 0.92, { clippingPlanes: [CUT.eng], ...ds, d: { grain: 6, bump: 0.05, rough: 0.14, dirt: 0.25 } }),
    camCover: mat(0x9da1a5, 0.42, 0.92, { d: { grain: 7, bump: 0.06, rough: 0.14, dirt: 0.22 } }),
    polish: mat(0xe6e8ea, 0.16, 1.0, { d: { grain: 3, bump: 0.0, rough: 0.05, dirt: 0.05 } }),
    liner: mat(0x6a6e74, 0.28, 0.95, { clippingPlanes: [CUT.eng], ...ds, d: { grain: 9, bump: 0.02, rough: 0.1, dirt: 0.1 } }),
    steel: mat(0xc9cdd1, 0.24, 1.0, { d: { grain: 8, bump: 0.01, rough: 0.12, dirt: 0.12 } }),
    steelD: mat(0x83878c, 0.36, 0.95, { d: { grain: 7, bump: 0.03, rough: 0.16, dirt: 0.25 } }),
    piston: mat(0xc6c9cc, 0.3, 0.95, { d: { grain: 8, bump: 0.02, rough: 0.12, dirt: 0.2 } }),
    dark: mat(0x1c1e22, 0.6, 0.35, { d: { grain: 9, bump: 0.07, rough: 0.12, dirt: 0.2 } }),
    black: mat(0x101114, 0.72, 0.05, { d: { grain: 6, bump: 0.03, rough: 0.1, dirt: 0.1 } }),
    red: mat(0xa31a20, 0.5, 0.1, { d: { grain: 6, bump: 0.02, rough: 0.1, dirt: 0.15 } }),
    boot: mat(0xb8401c, 0.6, 0.0, { d: { grain: 6, bump: 0.02, rough: 0.1, dirt: 0.15 } }),
    hose: mat(0x143f6e, 0.46, 0.0, { ...ds, d: { grain: 4, bump: 0.02, rough: 0.12, dirt: 0.18 } }),   // manguitos azules, como en las fotos del vano
    tube: mat(0xb7bbc0, 0.3, 0.98, { ...ds, d: { grain: 1.6, bump: 0.0, rough: 0.16, dirt: 0.16 } }),
    tubeEx: mat(0x6e6761, 0.36, 0.95, { ...ds, d: { grain: 3, bump: 0.03, rough: 0.16, dirt: 0.15, tint: heatTint } }),
    vxBody: mat(0x9a9ea3, 0.55, 0.88, { clippingPlanes: [CUT.vx], ...ds, d: { grain: 5, bump: 0.09, rough: 0.12, dirt: 0.32 } }),
    vxCut: mat(0xb02028, 0.6, 0.1, { ...ds }),
    rotor: mat(0xd6d9dc, 0.22, 0.98, { d: { grain: 5, bump: 0.01, rough: 0.12, dirt: 0.08 } }),
    tcHouse: mat(0xa9adb2, 0.5, 0.9, { clippingPlanes: [CUT.tb], ...ds, d: { grain: 5, bump: 0.08, rough: 0.12, dirt: 0.25 } }),
    tbHouse: mat(0x4e443c, 0.7, 0.65, { clippingPlanes: [CUT.tb], ...ds, emissive: 0xff4a08, emissiveIntensity: 0, d: { grain: 6, bump: 0.14, rough: 0.12, dirt: 0.4 } }),
    wheel: mat(0xdde0e2, 0.2, 1.0, { ...ds, d: { grain: 6, bump: 0.0, rough: 0.08, dirt: 0.05 } }),
    wheelHot: mat(0x8a7a6a, 0.38, 0.9, { ...ds, emissive: 0xff4a08, emissiveIntensity: 0, d: { grain: 6, bump: 0.02, rough: 0.1, dirt: 0.15 } }),
    icCore: detail(new THREE.MeshStandardMaterial({ map: fin, color: 0xffffff, roughness: 0.5, metalness: 0.85, clippingPlanes: [CUT.ic], ...ds }), { grain: 4, bump: 0.02, rough: 0.1, dirt: 0.15 }),
    icFin: mat(0xc2c6c4, 0.4, 0.9, { clippingPlanes: [CUT.ic], ...ds, d: { grain: 3, bump: 0, rough: 0.05, dirt: 0.1 } }),
    icTank: mat(0xb0b4b8, 0.4, 0.95, { clippingPlanes: [CUT.ic], ...ds, d: { grain: 3, bump: 0.02, rough: 0.08, dirt: 0.06 } }),
    belt: detail(new THREE.MeshStandardMaterial({ map: belt, color: 0xffffff, roughness: 0.85, metalness: 0.0, ...ds }), { grain: 6, bump: 0.02, rough: 0.05, dirt: 0.1 }),
    coil: mat(0x9a5a1e, 0.35, 0.8, { emissive: HEX.yellow, emissiveIntensity: 0, d: { grain: 30, bump: 0.05, rough: 0.1, dirt: 0.1 } }),
    filter: mat(0x5a1512, 0.95, 0.0, { d: { grain: 9, bump: 0.05, rough: 0.05, dirt: 0.35 } }),
    filterCap: mat(0x17181b, 0.5, 0.1, { d: { grain: 6, bump: 0.03, rough: 0.1, dirt: 0.1 } }),
    valve: mat(0xd0d3d6, 0.22, 1.0, { d: { grain: 6, bump: 0.0, rough: 0.08, dirt: 0.08 } }),
    flap: mat(0xd9971a, 0.3, 0.9, { emissive: HEX.yellow, emissiveIntensity: 0, d: { grain: 6, bump: 0.0, rough: 0.08, dirt: 0.05 } }),
    glowChamber: new THREE.MeshBasicMaterial({ color: 0xff7a20, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  };
  // Piezas que no se vuelven transparentes con los rayos X (lo que se quiere enseñar por dentro).
  for (const k of ['steel', 'steelD', 'piston', 'rotor', 'wheel', 'wheelHot', 'valve', 'flap', 'coil', 'polish', 'dark', 'black', 'red', 'boot']) G.M[k].userData.solid = true;
  // Materiales que pueden atenuarse para el modo «rayos X» del circuito.
  const tubeAgain = () => mat(0xb7bbc0, 0.3, 0.98, { side: THREE.DoubleSide, d: { grain: 1.6, bump: 0.0, rough: 0.16, dirt: 0.16 } });
  G.M.tubeByp = tubeAgain(); G.M.tubeVx = tubeAgain();
  G.fadeable = Object.keys(G.M).filter((k) => !G.M[k].userData.solid && k !== 'glowChamber');
  for (const k of G.fadeable) G.M[k].transparent = true;
}

// ---------------------------------------------------------------------------
// Motor: bloque, culata, cigüeñal, bielas, pistones, árboles de levas y 16 válvulas.
function shapeOf(pts, holes = []) { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); for (const h of holes) { const p = new THREE.Path(); h.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); s.holes.push(p); } return s; }
const circ = (cx, cy, r, n = 40) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]);
// Letras fundidas y pulidas de la tapa de balancines (como en la foto del motor del cliente).
function letterPlate(str, w, h) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
  const g = c.getContext('2d'); g.font = `italic 900 ${c.height * 0.95}px "Red Hat Display"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.letterSpacing = '22px';
  g.fillText(str, 512, c.height * 0.54);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.55, alphaMap: t, alphaTest: 0.5 });
  const grp = new THREE.Group();
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.rotation.x = -Math.PI / 2; p.position.y = i * 0.07; grp.add(p); }
  return grp;
}
function buildEngine() {
  const E = G.eng = {};
  const grp = E.grp = new THREE.Group(); G.root.add(grp);
  const add = (geo, m, x = 0, y = 0, z = 0) => mesh(geo, m, x, y, z, grp);
  G.M.boltClip = mat(0xb9bdc2, 0.3, 1.0, { clippingPlanes: [CUT.eng], d: { grain: 8, bump: 0, rough: 0.1, dirt: 0.15 } });
  const BC = G.M.boltClip;
  E.block = add(roundBox(58, 26, 27, 1.2), G.M.aluCast, 0, -4, 0);
  for (const x of [-26, -13, 0, 13, 26]) for (const z of [-13.7, 13.7]) add(roundBox(1.5, 21, 1.6, 0.5), G.M.aluCast, x, -4.5, z);
  for (const y of [-9, 1]) for (const z of [-13.6, 13.6]) add(roundBox(54, 1.0, 1.2, 0.4), G.M.aluCast, 0, y, z);
  for (const x of X_CYL) for (const z of [-13.6, 13.6]) add(cylZ(1.9, 0.9), BC, x, -4, z);           // tapones de fundición
  for (const z of [-13.6, 13.6]) add(roundBox(58.6, 1.5, 3, 0.4), G.M.aluCast, 0, -16.4, z);
  bolts([-26, -19.5, -13, -6.5, 0, 6.5, 13, 19.5, 26].map((x) => [x, -15.6, 14.2]), [0, 1, 0], 0.55, grp, BC);
  bolts([-26, -19.5, -13, -6.5, 0, 6.5, 13, 19.5, 26].map((x) => [x, -15.6, -14.2]), [0, 1, 0], 0.55, grp);
  add(roundBox(54, 7.5, 23, 1.6), G.M.aluCast, 0, -20.8, 0);
  for (let i = -5; i <= 5; i++) add(roundBox(0.7, 1.4, 21, 0.3), G.M.aluCast, i * 4.6, -24.9, 0);       // aletas del cárter
  add(new THREE.BoxGeometry(58.3, 0.45, 27.5), G.M.dark, 0, 9.0, 0).material = G.M.gasket = mat(0x2a2320, 0.8, 0.2, { clippingPlanes: [CUT.eng] });
  E.head = add(roundBox(58, 8.8, 28, 1.0), G.M.head, 0, 13.6, 0);
  add(roundBox(58.6, 1.0, 28.6, 0.4), G.M.head, 0, 17.8, 0);
  bolts([-27, -13, 0, 13, 27].flatMap((x) => [[x, 18.3, 13.1], [x, 18.3, -13.1]]), [0, 1, 0], 0.5, grp, BC);
  // Tapas de los árboles con nervios, tornillos y letras fundidas.
  E.covers = [-7.4, 7.4].map((z) => {
    const c = new THREE.Group(); c.position.set(0, 20.3, z); grp.add(c);
    mesh(roundBox(55, 4.8, 10.2, 1.9), G.M.camCover, 0, 0, 0, c);
    mesh(roundBox(56.4, 0.9, 11.4, 0.4), G.M.camCover, 0, -2.1, 0, c);
    for (const dz of [-3.4, 3.4]) mesh(roundBox(50, 0.5, 0.5, 0.2), G.M.polish, 0, 2.45, dz, c);
    const L = letterPlate('ABARTH', 30, 4.6); L.position.set(0, 2.42, 0); if (z < 0) L.rotation.y = Math.PI; c.add(L);
    bolts([-26.5, -13, 0, 13, 26.5].flatMap((x) => [[x, -1.6, 5.2], [x, -1.6, -5.2]]), [0, 1, 0], 0.42, c);
    return c;
  });
  // Bujías, capuchones y cables al distribuidor.
  X_CYL.forEach((x, i) => {
    add(new THREE.CylinderGeometry(0.95, 1.15, 4.2, 20), G.M.boot, x, 20.4, 0);
    add(new THREE.CylinderGeometry(1.2, 1.2, 0.6, 20), G.M.boot, x, 22.1, 0);
    cable([[x, 22.2, 0], [x + 1, 25.2, -0.6], [x + 5, 24.6, -1.2 + i * 0.5], [22 + i * 0.6, 24.2 + i * 0.35, -1 + i * 0.6], [31, 21, -3 + i * 1.4]], 0.36, G.M.black, grp);
  });
  add(cylX(3.6, 4.5), G.M.dark, 32.5, 20, -1); add(cylX(3.9, 0.7), G.M.steelD, 30.2, 20, -1);
  // Tapa de la distribución (delante) y volante de inercia (detrás).
  G.M.timing = mat(0x1a1c1f, 0.6, 0.2, { clippingPlanes: [CUT.eng], side: THREE.DoubleSide, d: { grain: 6, bump: 0.06, rough: 0.1, dirt: 0.15 } });
  add(roundBox(2.6, 38, 25, 1.2), G.M.timing, -30, 3.4, 0); add(roundBox(0.8, 30, 16, 0.4), G.M.timing, -31.4, 5, 0);
  bolts([[-31.4, 20.6, 10], [-31.4, 20.6, -10], [-31.4, 6, 11], [-31.4, 6, -11], [-31.4, -10, 11], [-31.4, -10, -11]], [-1, 0, 0], 0.5, grp, BC);
  const fly = extr(gearShape(11.6, 110, 0.5), 2.0, 0.05); fly.rotateY(Math.PI / 2);
  // Camisas y caras de corte pintadas de rojo, como en los motores seccionados de museo.
  E.liners = X_CYL.map((x) => add(new THREE.CylinderGeometry(5.35, 5.35, 18, 48, 1, true), G.M.liner, x, 0, 0));
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  G.M.section = mat(0xa8171e, 0.55, 0.1, { side: THREE.DoubleSide, d: { grain: 5, bump: 0.02, rough: 0.08, dirt: 0.1 } }); G.M.section.userData.solid = true;
  const cols = [[-29, -24.85], [-14.15, -11.85], [-1.15, 1.15], [11.85, 14.15], [24.85, 29]];
  const secB = new THREE.Group();
  for (const [a, b] of cols) secB.add(new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(rect(a, -9.4, b, 8.78))), G.M.section));
  for (const [a, b] of [[-29, -27.4], [27.4, 29]]) secB.add(new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(rect(a, -17, b, -9.4))), G.M.section));
  const low = [[-29, 9.25]];
  for (const x of X_CYL) low.push([x - 5.1, 9.25], [x - 4.2, 10.6], [x - 1.0, 11.5], [x - 1.0, 17.5], [x + 1.0, 17.5], [x + 1.0, 11.5], [x + 4.2, 10.6], [x + 5.1, 9.25]);
  low.push([29, 9.25], [29, 18.2], [-29, 18.2]);
  const secH = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(low)), G.M.section);
  E.sect = new THREE.Group(); E.sect.add(secB, secH); E.sect.position.z = -0.02; grp.add(E.sect);
  E.plugsIn = X_CYL.map((x) => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.75, 0.75, 6, 16), G.M.polish, 0, 14.6, 0, g); mesh(new THREE.CylinderGeometry(0.28, 0.28, 1, 10), G.M.steelD, 0, 11.2, 0, g); g.position.x = x; grp.add(g); return g; });
  // Destello de la combustión.
  E.flash = X_CYL.map((x) => { const m = add(new THREE.SphereGeometry(5.0, 28, 16), G.M.glowChamber.clone(), x, 9.2, 0); m.scale.set(1, 0.26, 1); m.renderOrder = 5; return m; });
  // Cigüeñal: apoyos, brazos con contrapeso, muñequillas y polea.
  E.crank = new THREE.Group(); E.crank.position.set(0, CRANK_Y, 0); grp.add(E.crank);
  for (const x of [-26.5, -13, 0, 13, 26.5]) mesh(cylX(2.0, 3.4), G.M.polish, x, 0, 0, E.crank);
  mesh(cylX(1.5, 8), G.M.steel, -31, 0, 0, E.crank); mesh(cylX(1.5, 8), G.M.steel, 29, 0, 0, E.crank);
  const web = []; const NW = 72;
  for (let i = 0; i < NW; i++) { const a = (i / NW) * 2 * Math.PI, back = Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))); const k = 1 - clamp((back - 1.0) / 0.35); const pinSide = 5.3 * Math.max(0.52, Math.cos(a)) ; const r = lerp(pinSide, 6.2, k); web.push([r * Math.cos(a), r * Math.sin(a)]); }
  // La forma se dibuja con la muñequilla hacia +x; al girarla queda x → arriba.
  const wg = extr(shapeOf(web), 1.5, 0.18); wg.translate(0, 0, -0.75);
  const basis = new THREE.Matrix4().makeBasis(V3(0, 1, 0), V3(0, 0, 1), V3(1, 0, 0)); wg.applyMatrix4(basis);
  X_CYL.forEach((x, i) => {
    const g = new THREE.Group(); g.position.x = x; g.rotation.x = -PHASE[i]; E.crank.add(g);
    for (const dx of [-3.0, 3.0]) { const w = mesh(wg, G.M.steelD, dx, 0, 0, g); void w; }
    mesh(cylX(1.75, 5), G.M.polish, 0, CRANK_R, 0, g);
  });
  E.fly = mesh(fly, G.M.steelD, 30.2, 0, 0, E.crank); mesh(cylX(9.6, 0.5), G.M.steel, 32.4, 0, 0, E.crank);
  E.pulley = mesh(pulleyGeo(4.3, 2.2), G.M.steelD, -33, 0, 0, E.crank);
  bolts([0, 1, 2, 3, 4].map((k) => [-34.3, 2.2 * Math.cos(k * 1.2566), 2.2 * Math.sin(k * 1.2566)]), [-1, 0, 0], 0.4, E.crank);
  // Pistones (corona, tres ranuras, falda) y bielas de sección en doble T.
  const pp = [[0, 2.9], [3.6, 2.9], [4.0, 3.1], [5.15, 3.1], [5.2, 3.0], [5.2, 2.3], [4.85, 2.3], [4.85, 1.95], [5.2, 1.95], [5.2, 1.4], [4.85, 1.4], [4.85, 1.05], [5.2, 1.05], [5.2, 0.5], [4.85, 0.5], [4.85, 0.1], [5.2, 0.1], [5.18, -3.1], [4.6, -3.1], [4.6, -0.6], [0, -0.6]];
  const pgeo = new THREE.LatheGeometry(pp.map(([a, b]) => new THREE.Vector2(a, b)), 56);
  const rg = new THREE.CylinderGeometry(5.24, 5.24, 0.3, 56, 1, true);
  E.pistons = X_CYL.map((x) => { const g = new THREE.Group(); g.position.x = x; grp.add(g); mesh(pgeo, G.M.piston, 0, 0, 0, g); for (const y of [2.12, 1.22, 0.3]) mesh(rg, G.M.steelD, 0, y, 0, g); mesh(cylX(1.1, 8.6), G.M.polish, 0, -1.6, 0, g); return g; });
  const rodPts = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * 0.80 + (i / 24) * Math.PI * 1.40; rodPts.push([2.75 * Math.cos(a - Math.PI / 2 + Math.PI / 2), 2.75 * Math.sin(a)]); }
  const top = []; for (let i = 0; i <= 18; i++) { const a = -Math.PI * 0.22 + (i / 18) * Math.PI * 1.44; top.push([1.75 * Math.cos(a), ROD_L + 1.75 * Math.sin(a)]); }
  const rodShape = shapeOf([...rodPts, [1.2, 3.2], ...top, [-1.2, 3.2]], [circ(0, 0, 1.78), circ(0, ROD_L, 1.12, 28)]);
  const rgeo = extr(rodShape, 1.5, 0.12); rgeo.translate(0, 0, -0.75); rgeo.rotateY(Math.PI / 2);
  const flute = extr(shapeOf([[-0.62, 3.6], [0.62, 3.6], [0.45, ROD_L - 2.4], [-0.45, ROD_L - 2.4]]), 1.72, 0.02); flute.translate(0, 0, -0.86); flute.rotateY(Math.PI / 2);
  E.rods = X_CYL.map((x) => { const g = new THREE.Group(); g.position.x = x; grp.add(g); mesh(rgeo, G.M.steel, 0, 0, 0, g); mesh(flute, G.M.steelD, 0, 0, 0, g); for (const dz of [-2.35, 2.35]) mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.2, 12), G.M.steelD, 0, -0.1, dz, g); return g; });
  // Árboles de levas y 16 válvulas inclinadas: el eje de cada válvula pasa por el centro de su árbol.
  const camGeo = extr(camShape(), 1.3, 0.1); camGeo.translate(0, 0, -0.65);
  camGeo.applyMatrix4(basis);                                  // el morro de la leva apunta a +Y
  E.cams = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(0, CAMY, s * CAMZ); grp.add(g); g.userData = { s, lobes: [] };
    mesh(cylX(0.85, 59), G.M.polish, 0, 0, 0, g);
    for (const x of [-26, -13, 0, 13, 26]) mesh(cylX(1.35, 1.6), G.M.steelD, x, 0, 0, g);
    X_CYL.forEach((x, ci) => [-2.3, 2.3].forEach((dx) => g.userData.lobes.push([mesh(camGeo, G.M.steel, x + dx, 0, 0, g), ci])));
    return g;
  });
  const TILT = 0.3, DIST = CAMY - 9.9;
  const stem = new THREE.CylinderGeometry(0.27, 0.27, 4.4, 14); stem.translate(0, 2.2, 0);
  const vhead = new THREE.LatheGeometry([[0, -0.25], [2.0, -0.25], [2.05, 0.05], [1.5, 0.3], [0.7, 0.75], [0.3, 1.5], [0, 1.6]].map(([a, b]) => new THREE.Vector2(a, b)), 32);
  const tappet = new THREE.CylinderGeometry(1.25, 1.25, 0.9, 28);
  const coilPts = (n) => Array.from({ length: n * 14 + 1 }, (_, i) => V3(0.95 * Math.cos((i / 14) * 2 * Math.PI), (i / (n * 14)) * 2.7, 0.95 * Math.sin((i / 14) * 2 * Math.PI)));
  const spring = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts(5)), 170, 0.17, 8, false);
  const len = DIST / Math.cos(TILT) - CAM.base;               // de la cabeza al contacto con el círculo base
  E.valves = [];
  for (const s of [-1, 1]) X_CYL.forEach((x, ci) => [-2.3, 2.3].forEach((dx) => {
    const v = new THREE.Group(); v.rotation.x = s * TILT; grp.add(v);
    mesh(vhead, G.M.valve, 0, 0, 0, v); mesh(stem, G.M.valve, 0, 0, 0, v);
    mesh(tappet, G.M.polish, 0, len - 0.45, 0, v);
    const sp = mesh(spring, G.M.steelD, 0, 0, 0, v);
    v.userData = { sp, len, base: V3(x + dx, 9.9, s * (CAMZ - DIST * Math.tan(TILT))), axis: V3(0, Math.cos(TILT), s * Math.sin(TILT)) };
    E.valves.push({ v, ci, s });
  }));
}
const CAMY = 16.6, CAMZ = 5.6;
function pulleyGeo(r, w) {
  const p = [[0, -w / 2], [r + 0.5, -w / 2], [r + 0.5, -w / 2 + 0.3], [r, -w / 2 + 0.35]];
  for (let i = 0; i < 4; i++) { const y = -w / 2 + 0.45 + i * ((w - 0.9) / 4), d = (w - 0.9) / 4; p.push([r, y], [r - 0.25, y + d * 0.3], [r - 0.25, y + d * 0.7], [r, y + d]); }
  p.push([r, w / 2 - 0.35], [r + 0.5, w / 2 - 0.3], [r + 0.5, w / 2], [r * 0.82, w / 2], [r * 0.72, w / 2 - 0.5], [0, w / 2 - 0.5]);
  const g = new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), 64); g.rotateZ(Math.PI / 2); return g;
}
// Ciclo de cuatro tiempos: c = grados de cigüeñal desde el PMS de explosión de cada cilindro.
const IN_MAX = (470 / 180) * Math.PI, EX_MAX = (250 / 180) * Math.PI;
function poseEngine(theta) {
  const E = G.eng;
  E.crank.rotation.x = -theta;
  X_CYL.forEach((x, i) => {
    const a = theta + PHASE[i];
    const pinY = CRANK_Y + CRANK_R * Math.cos(a), pinZ = -CRANK_R * Math.sin(a);
    const top = CRANK_Y + CRANK_R * Math.cos(a) + Math.sqrt(ROD_L ** 2 - (CRANK_R * Math.sin(a)) ** 2);
    E.pistons[i].position.y = top + 1.6;
    E.rods[i].position.set(x, pinY, pinZ);
    E.rods[i].rotation.x = Math.atan2(-pinZ, top - pinY);
    const c = (((theta - FIRE[i] * Math.PI) % (4 * Math.PI)) + 4 * Math.PI) % (4 * Math.PI);
    E.flash[i].userData.k = c < 1.6 ? Math.exp(-c * 2.2) : c > 4 * Math.PI - 0.15 ? 0.6 : 0;
    E.flash[i].position.y = 9.4;
  });
  const camAng = (ci, s) => (theta - FIRE[ci] * Math.PI - (s > 0 ? IN_MAX : EX_MAX)) / 2;
  // Contacto: la leva empuja la válvula en la dirección opuesta a su eje (hacia abajo y hacia dentro).
  for (const g of E.cams) for (const [l, ci] of g.userData.lobes) l.rotation.x = Math.PI + g.userData.s * 0.3 - camAng(ci, g.userData.s);
  for (const { v, ci, s } of E.valves) {
    const lift = camLift(camAng(ci, s)), u = v.userData;
    v.position.copy(u.base).addScaledVector(u.axis, -lift);
    const free = u.len - 0.9 - 1.75;                          // muelle entre el asiento (fijo) y el taqué
    u.sp.position.y = 1.75 + lift; u.sp.scale.y = (free - lift) / 2.7;
  }
}

// ---------------------------------------------------------------------------
// Volumex: carcasa en ocho, dos rotores de tres lóbulos, engranajes de sincronía, polea con embrague electromagnético.
const VX = { x0: -26, x1: -7, cy: -3.2, cz: 27, R0: 2.9, tip: 4.35 };
const RATIO = 4.3 / 3.1;                                       // desarrollo de la correa: polea del cigüeñal / polea del Volumex
function buildVolumex() {
  const X = G.vx = {};
  const grp = X.grp = new THREE.Group(); G.root.add(grp);
  const yU = X.yU = VX.cy + VX.R0, yD = X.yD = VX.cy - VX.R0, L = VX.x1 - VX.x0;
  // Contorno en ocho (dos cilindros que se cortan), con radio dado.
  const eight = (R) => { const k = Math.acos(VX.R0 / R), p = []; for (let i = 0; i <= 48; i++) { const a = -Math.PI / 2 + k + (i / 48) * (2 * Math.PI - 2 * k); p.push([R * Math.cos(a), VX.R0 + R * Math.sin(a)]); } for (let i = 0; i <= 48; i++) { const a = Math.PI / 2 + k + (i / 48) * (2 * Math.PI - 2 * k); p.push([R * Math.cos(a), -VX.R0 + R * Math.sin(a)]); } return p; };
  const Rh = VX.tip + 0.12, Ro = Rh + 1.0;
  const along = (g, x) => { g.rotateY(Math.PI / 2); g.translate(x, VX.cy, VX.cz); return g; };
  X.body = mesh(along(extr(shapeOf(eight(Ro), [eight(Rh)]), L, 0.12), VX.x0), G.M.vxBody, 0, 0, 0, grp);
  // Aletas de refrigeración de la carcasa y bridas con tornillos.
  for (let i = 0; i < 9; i++) mesh(along(extr(shapeOf(eight(Ro + 0.75), [eight(Ro - 0.1)]), 0.38, 0.08), VX.x0 + 1.9 + i * 1.75), G.M.vxBody, 0, 0, 0, grp);
  for (const x of [VX.x0 - 0.2, VX.x1 - 0.9]) mesh(along(extr(shapeOf(eight(Ro + 1.0), [eight(Rh)]), 0.9, 0.1), x), G.M.vxBody, 0, 0, 0, grp);
  X.endF = mesh(along(extr(shapeOf(eight(Ro + 0.8), [circ(0, VX.R0, 1.5), circ(0, -VX.R0, 1.5)]), 1.0, 0.15), VX.x0 - 1.5), G.M.vxBody, 0, 0, 0, grp);
  X.endR = mesh(along(extr(shapeOf(eight(Ro + 0.8)), 4.6, 0.4), VX.x1 + 0.3), G.M.vxBody, 0, 0, 0, grp);
  const rimPts = (R, x) => eight(R).filter((_, i) => i % 8 === 4).map(([a, b]) => [x, VX.cy + b, VX.cz - a]);
  G.M.boltVx = mat(0xb9bdc2, 0.3, 1.0, { clippingPlanes: [CUT.vx], d: { grain: 8, bump: 0, rough: 0.1, dirt: 0.15 } });
  bolts(rimPts(Ro + 0.35, VX.x0 - 1.7), [-1, 0, 0], 0.42, grp, G.M.boltVx); bolts(rimPts(Ro + 0.35, VX.x1 + 5.3), [1, 0, 0], 0.42, grp, G.M.boltVx);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; for (const c of [-1, 1]) if (c * Math.cos(a) > -0.6) { const r = mesh(roundBox(0.8, 3.4, 0.6, 0.25), G.M.vxBody, VX.x1 + 5.2, VX.cy + c * VX.R0 + 2.5 * Math.cos(a), VX.cz + 2.5 * Math.sin(a), grp); r.rotation.x = a; } }
  for (const c of [-1, 1]) mesh(cylX(1.5, 1.2), G.M.vxBody, VX.x1 + 5.4, VX.cy + c * VX.R0, VX.cz, grp);
  // Cara de corte pintada: aparece al retirar la tapa delantera.
  X.sect = mesh(along(new THREE.ShapeGeometry(shapeOf(eight(Ro), [eight(Rh)])), 0), G.M.section, 0, 0, 0, grp);
  // Bocas con brida: entrada por fuera (+Z), salida hacia el bloque (−Z).
  for (const s of [1, -1]) { mesh(cylZ(3.0, 2.6, 40, true), G.M.vxBody, -16.5, VX.cy, VX.cz + s * (Ro + 0.6), grp); mesh(roundBox(9, 7.4, 1.0, 0.4), G.M.vxBody, -16.5, VX.cy, VX.cz + s * (Ro + 0.1), grp); bolts([[-20.3, 3.0], [-12.7, 3.0], [-20.3, -3.0], [-12.7, -3.0]].map(([x, y]) => [x, VX.cy + y, VX.cz + s * (Ro + 0.7)]), [0, 0, s], 0.4, grp); }
  // Rotores bilobulares con su eje.
  const rg = extr(rootsShape(VX.R0), L - 1.0, 0.06); rg.rotateY(Math.PI / 2); rg.translate(VX.x0 + 0.5, 0, 0);
  X.rotU = mesh(rg, G.M.rotor, 0, yU, VX.cz, grp); X.rotD = mesh(rg, G.M.rotor, 0, yD, VX.cz, grp);
  for (const y of [yU, yD]) mesh(cylX(0.95, y === yU ? L + 16 : L + 6), G.M.polish, (VX.x0 + VX.x1) / 2 - (y === yU ? 5 : 0), y, VX.cz, grp);
  // Rodamiento delantero, polea acanalada, bobina del electroimán y plato de arrastre con sus flejes.
  mesh((() => { const g = new THREE.TorusGeometry(1.35, 0.32, 14, 40); g.rotateY(Math.PI / 2); return g; })(), G.M.steelD, VX.x0 - 1.2, yU, VX.cz, grp);
  const PX = -33; X.PX = PX;
  X.pulley = new THREE.Group(); X.pulley.position.set(PX, yU, VX.cz); grp.add(X.pulley);
  mesh(pulleyGeo(3.1, 2.2), G.M.steelD, 0, 0, 0, X.pulley);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * Math.PI; mesh(cylX(0.45, 0.5, 20), G.M.black, -0.75, 1.75 * Math.cos(a), 1.75 * Math.sin(a), X.pulley); }
  X.coil = new THREE.Group(); X.coil.position.set(PX + 2.5, yU, VX.cz); grp.add(X.coil);
  mesh((() => { const c = new THREE.TorusGeometry(2.35, 0.72, 18, 56); c.rotateY(Math.PI / 2); return c; })(), G.M.coil, 0, 0, 0, X.coil);
  mesh(cylX(3.3, 0.7), G.M.steelD, 1.0, 0, 0, X.coil); mesh(cylX(1.5, 4.4), G.M.vxBody, 2.2, 0, 0, X.coil);
  X.wire = cable([[PX + 3, yU + 3, VX.cz], [PX + 4, yU + 7, VX.cz - 2], [PX + 9, yU + 9.5, VX.cz - 6], [-12, 11, 15.5]], 0.3, G.M.red, grp);
  X.plate = new THREE.Group(); X.plate.position.set(PX - 2, yU, VX.cz); grp.add(X.plate);
  const tri = []; for (let i = 0; i < 72; i++) { const a = (i / 72) * 2 * Math.PI, r = 2.55 + 0.45 * Math.cos(3 * a); tri.push([r * Math.cos(a), r * Math.sin(a)]); }
  mesh((() => { const g = extr(shapeOf(tri, [circ(0, 0, 1.0)]), 0.45, 0.08); g.rotateY(Math.PI / 2); return g; })(), G.M.polish, 0, 0, 0, X.plate);
  mesh(cylX(1.0, 1.3), G.M.steelD, -0.3, 0, 0, X.plate); bolts([0, 1, 2].map((k) => [-0.1, 2.1 * Math.cos(k * 2.0944), 2.1 * Math.sin(k * 2.0944)]), [-1, 0, 0], 0.36, X.plate);
  // Soporte al bloque.
  for (const x of [-23, -10]) mesh(roundBox(2.2, 2.2, 9, 0.6), G.M.aluCast, x, 3.6, 18, grp);
  // Correa: tangentes exteriores entre las dos poleas.
  const c1 = new THREE.Vector2(CRANK_Y, 0), c2 = new THREE.Vector2(yU, VX.cz);
  const bg = beltGeometry(beltLoop(c1, 4.3 + 0.12, c2, 3.1 + 0.12), PX, 1.5, 0.42);
  X.belt = mesh(bg.geo, G.M.belt, 0, 0, 0, grp); X.beltLen = bg.len;
  X.beltRep = Math.round(bg.len / 7); G.tex.belt.repeat.set(X.beltRep, 1);
}

// Correa cerrada alrededor de dos poleas, en coordenadas (y, z).
function beltLoop(c1, r1, c2, r2, n = 240) {
  const d = c2.clone().sub(c1), D = d.length(), base = Math.atan2(d.y, d.x);
  const phi = Math.acos((r1 - r2) / D);
  const pts = [];
  const arc = (c, r, a0, a1, k) => { for (let i = 0; i <= k; i++) { const a = a0 + (a1 - a0) * (i / k); pts.push(new THREE.Vector2(c.x + r * Math.cos(a), c.y + r * Math.sin(a))); } };
  arc(c1, r1, base + phi, base + 2 * Math.PI - phi, Math.round(n * 0.6));
  arc(c2, r2, base - phi, base + phi, Math.round(n * 0.4));
  pts.push(pts[0].clone());
  return pts;
}
// Banda con espesor real: cara interior, exterior y cantos.
function beltGeometry(pts, x, width, thick) {
  const pos = [], uv = [], nor = [], idx = [], n = pts.length;
  const acc = [0]; for (let i = 1; i < n; i++) acc.push(acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const L = acc[n - 1];
  const N = pts.map((p, i) => { const a = pts[i === 0 ? n - 2 : i - 1], b = pts[i === n - 1 ? 1 : i + 1]; const t = b.clone().sub(a).normalize(); return new THREE.Vector2(t.y, -t.x); });
  const h = width / 2;
  const strips = [[-h, thick, h, thick, 1, 0], [h, 0, -h, 0, -1, 0], [h, thick, h, 0, 0, 1], [-h, 0, -h, thick, 0, -1]];
  for (const [xa, ra, xb, rb, nr, nx] of strips) {
    const b0 = pos.length / 3;
    for (let i = 0; i < n; i++) { const p = pts[i], m = N[i]; for (const [xx, rr] of [[xa, ra], [xb, rb]]) { pos.push(x + xx, p.x + m.x * rr, p.y + m.y * rr); nor.push(nx, m.x * nr, m.y * nr); } uv.push(acc[i] / L, 0, acc[i] / L, 1); }
    for (let i = 0; i < n - 1; i++) { const a = b0 + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  return { geo, len: L };
}

// ---------------------------------------------------------------------------
// Turbo KKK: turbina (escape, −Z) y compresor (+Z) sobre el mismo eje, detrás del motor (+X).
const TB = { x: 46, y: -1, zc: 4, zt: -12 };
function volute(cx, cy, cz, R, r0, r1, aEnd, m, dir = 1) {
  const pts = [];
  for (let i = 0; i <= 64; i++) { const a = aEnd - dir * Math.PI * 1.9 * (1 - i / 64); const rr = R + (r0 + (r1 - r0) * (i / 64)) * 0.75; pts.push(V3(cx + rr * Math.cos(a), cy + rr * Math.sin(a), cz)); }
  const cv = new THREE.CatmullRomCurve3(pts), seg = 128, rad = 32;
  const geo = new THREE.TubeGeometry(cv, seg, 1, rad, false);
  const p = geo.attributes.position, tmp = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const u = Math.floor(i / (rad + 1)) / seg, rr = r0 + (r1 - r0) * u, c = cv.getPointAt(u);
    tmp.set(p.getX(i), p.getY(i), p.getZ(i)).sub(c).normalize().multiplyScalar(rr).add(c); p.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  geo.computeVertexNormals();
  const me = new THREE.Mesh(geo, m); me.userData.end = cv.getPointAt(1); return me;
}
// Rodete con álabes reales: superficie reglada entre la línea del cubo y la de la punta, con ángulo de ataque a la entrada.
function wheel({ n, R, eye, hub, L, wrap, exitH, m, split = true }) {
  const g = new THREE.Group(), S = 14;
  const hubC = (s) => { const a = s * Math.PI / 2; return [hub + (R - hub) * (1 - Math.cos(a)), L * (1 - Math.sin(a))]; };
  const tipC = (s) => { const a = s * Math.PI / 2; return [eye + (R - eye) * (1 - Math.cos(a)), exitH + (L - exitH) * (1 - Math.sin(a))]; };
  const lathe = [[0, L + 0.7], [hub * 0.7, L + 0.55], [hub, L]]; for (let i = 0; i <= 20; i++) lathe.push(hubC(i / 20)); lathe.push([R, -0.25], [R * 0.6, -0.5], [0, -0.5]);
  const lg = new THREE.LatheGeometry(lathe.map(([r, z]) => new THREE.Vector2(r, z)), 64); lg.rotateX(Math.PI / 2); mesh(lg, m, 0, 0, 0, g);
  const nut = new THREE.CylinderGeometry(hub * 0.7, hub * 0.7, 0.7, 6); nut.rotateX(Math.PI / 2); mesh(nut, G.M.steelD, 0, 0, L + 0.8, g);
  const pos = [], idx = [];
  for (let k = 0; k < n * (split ? 2 : 1); k++) {
    const half = split && k % 2 === 1, a0 = (k / (n * (split ? 2 : 1))) * 2 * Math.PI, s0 = half ? 0.35 : 0;
    for (const th of [-0.05, 0.05]) {
      const b = pos.length / 3;
      for (let i = 0; i <= S; i++) { const s = s0 + (1 - s0) * (i / S), tw = wrap * (1 - s) ** 2; const h = hubC(s), t = tipC(s); for (let j = 0; j <= 3; j++) { const q = j / 3, r = lerp(h[0], t[0], q), z = lerp(h[1], t[1], q), a = a0 + tw * (0.75 + 0.35 * q) + th / Math.max(1, r) * (1.6 - q); pos.push(r * Math.cos(a), r * Math.sin(a), z); } }
      for (let i = 0; i < S; i++) for (let j = 0; j < 3; j++) { const a = b + i * 4 + j; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
    }
  }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals(); mesh(bg, m, 0, 0, 0, g);
  return g;
}
function shroud(pts, m, x, y, z, parent) { const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 72); g.rotateX(Math.PI / 2); return mesh(g, m, x, y, z, parent); }
function buildTurbo() {
  const T = G.tb = {};
  const grp = T.grp = new THREE.Group(); G.root.add(grp);
  const c = G.M.tcHouse, h = G.M.tbHouse;
  // Compresor: caracol, envolvente que sigue al rodete, boca de aspiración y contraplato atornillado.
  T.comp = volute(TB.x, TB.y, TB.zc, 5.6, 1.1, 3.0, 0, c); grp.add(T.comp);
  shroud([[5.9, 0.9], [5.3, 1.0], [4.6, 1.6], [3.75, 2.9], [3.55, 4.2], [3.6, 6.6], [4.0, 6.9], [4.0, 6.0], [4.0, 4.4], [4.6, 3.0], [5.8, 2.2]], c, TB.x, TB.y, TB.zc, grp);
  shroud([[0.6, -1.4], [7.2, -1.4], [7.6, -1.6], [7.6, -2.6], [7.0, -2.9], [3.0, -3.1], [0.6, -3.1]], c, TB.x, TB.y, TB.zc, grp);
  bolts(Array.from({ length: 8 }, (_, i) => [TB.x + 7.0 * Math.cos(i * 0.785 + 0.2), TB.y + 7.0 * Math.sin(i * 0.785 + 0.2), TB.zc - 3.0]), [0, 0, -1], 0.42, grp);
  const ce = T.comp.userData.end;
  mesh(new THREE.CylinderGeometry(2.7, 3.0, 5, 40, 1, true), c, ce.x, ce.y + 2.4, ce.z, grp);
  // Turbina: caracola de fundición, brida de entrada, envolvente y salida axial.
  T.turb = volute(TB.x, TB.y, TB.zt, 5.4, 1.3, 3.2, Math.PI, h, -1); grp.add(T.turb);
  shroud([[5.7, -0.9], [5.1, -1.0], [4.4, -1.6], [3.95, -2.9], [3.95, -6.2], [4.9, -6.3], [4.9, -5.4], [4.35, -5.2], [4.4, -3.4], [5.0, -2.6], [5.8, -2.1]], h, TB.x, TB.y, TB.zt, grp);
  shroud([[0.6, 1.4], [6.6, 1.4], [7.2, 1.6], [7.2, 2.5], [6.6, 2.8], [2.6, 3.0], [0.6, 3.0]], h, TB.x, TB.y, TB.zt, grp);
  const te = T.turb.userData.end; T.te = te; T.ce = ce;
  mesh(new THREE.CylinderGeometry(3.2, 2.9, 3.4, 40, 1, true), h, te.x, te.y + 1.7, te.z, grp).rotation.x = Math.PI;
  mesh(roundBox(8.6, 1.1, 7.6, 0.5), h, te.x, te.y + 3.4, te.z, grp);
  bolts([[-3.5, -3], [3.5, -3], [-3.5, 3], [3.5, 3]].map(([a, b]) => [te.x + a, te.y + 4.0, te.z + b]), [0, 1, 0], 0.5, grp);
  // Cuerpo central con cojinetes, aletas de fundición, abrazadera en V y tubos de aceite.
  shroud([[2.6, -4.4], [3.0, -4.2], [2.7, -2.2], [2.5, 0], [2.7, 2.2], [3.0, 4.0], [2.6, 4.2]], G.M.steelD, TB.x, TB.y, (TB.zc + TB.zt) / 2, grp);
  for (const z of [-8.6, -0.1]) { const tr = new THREE.TorusGeometry(3.5, 0.45, 12, 64); mesh(tr, G.M.steel, TB.x, TB.y, z + 0.2, grp); }
  mesh(roundBox(3.4, 2.4, 3.6, 0.5), G.M.steelD, TB.x, TB.y + 3.1, -4, grp); mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.6, 6), G.M.polish, TB.x, TB.y + 4.9, -4, grp);
  T.oil1 = cable([[TB.x, TB.y + 5.4, -4], [TB.x - 1, TB.y + 9, -4.5], [38, 13, -7], [30, 12, -9]], 0.42, G.M.steel, grp);
  T.oil2 = cable([[TB.x, TB.y - 3, -4], [TB.x - 1, TB.y - 9, -4], [38, -17, -3], [27, -19, -3]], 0.75, G.M.black, grp);
  mesh(cylZ(0.55, 17), G.M.polish, TB.x, TB.y, (TB.zc + TB.zt) / 2, grp);
  T.cw = wheel({ n: 6, R: 5.0, eye: 3.4, hub: 1.0, L: 4.2, wrap: 1.0, exitH: 0.75, m: G.M.wheel }); T.cw.position.set(TB.x, TB.y, TB.zc - 0.6); grp.add(T.cw);
  T.tw = wheel({ n: 11, R: 4.8, eye: 3.7, hub: 1.15, L: 3.6, wrap: -0.8, exitH: 0.9, m: G.M.wheelHot, split: false }); T.tw.rotation.y = Math.PI; T.twSpin = new THREE.Group(); T.twSpin.position.set(TB.x, TB.y, TB.zt + 0.6); T.twSpin.add(T.tw); grp.add(T.twSpin);
}

// ---------------------------------------------------------------------------
// Admisión: filtro, derivación con mariposa, antirretorno, intercooler, colector y válvula de alivio.
const Q_Y = (tan) => new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), tan);
function buildIntake() {
  const I = G.in = {};
  G.M.valveBody = mat(0x9a9ea3, 0.45, 0.9, { side: THREE.DoubleSide, d: { grain: 5, bump: 0.07, rough: 0.12, dirt: 0.25 } });
  // Filtro: bote cilíndrico negro con toma lateral, como en las fotos y en el esquema de fábrica; dentro, el cartucho plisado.
  I.fil = new THREE.Group(); I.fil.position.set(-49, -6, 44); G.root.add(I.fil);
  G.M.can = mat(0x1b1d20, 0.5, 0.35, { side: THREE.DoubleSide, d: { grain: 5, bump: 0.05, rough: 0.12, dirt: 0.2 } });
  mesh((() => { const g = new THREE.LatheGeometry([[0, -9.6], [6.6, -9.4], [7.6, -8.6], [7.6, -7.4], [7.95, -7.2], [7.95, -6.6], [7.6, -6.4], [7.6, 6.2], [7.95, 6.4], [7.95, 7.0], [7.6, 7.2], [7.4, 8.0], [5.2, 8.9], [3.0, 9.2], [2.75, 11.2]].map(([a, b]) => new THREE.Vector2(a, b)), 64); g.rotateZ(-Math.PI / 2); return g; })(), G.M.can, 0, 0, 0, I.fil);
  const NP = 60, fg = new THREE.CylinderGeometry(5.6, 5.6, 13, NP * 4, 2, true), pp = fg.attributes.position;
  for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), a = Math.atan2(z, x), k = 1 + 0.06 * Math.cos(a * NP); pp.setX(i, x * k); pp.setZ(i, z * k); }
  fg.computeVertexNormals(); fg.rotateZ(Math.PI / 2); G.M.paper = mat(0xb9a57a, 0.95, 0, { side: THREE.DoubleSide }); G.M.paper.userData.solid = true;
  mesh(fg, G.M.paper, 0, 0, 0, I.fil);
  { const g = new THREE.CylinderGeometry(3.0, 3.6, 7, 36, 1, true); const q = mesh(g, G.M.can, -4.6, -5.4, 6.6, I.fil); q.rotation.x = 2.25; const lip = mesh(new THREE.TorusGeometry(3.05, 0.35, 10, 40).rotateX(Math.PI / 2), G.M.can, 0, 3.5, 0, q); void lip; }
  for (let i = 0; i < 6; i++) { const a = i * 1.0472; mesh(roundBox(1.2, 0.5, 1.4, 0.2), G.M.steel, 6.7, 7.9 * Math.cos(a), 7.9 * Math.sin(a), I.fil).rotation.x = a; }
  const T = G.M.tube;
  const J1 = [-27, -6, 41], J2 = [16, -10, 21];
  pipe('filt', [[-38.4, -6, 44], [-33, -6, 43.5], J1], 2.6, T);
  pipe('vin', [J1, [-22, -5, 39.5], [-16.5, VX.cy, 37.5], [-16.5, VX.cy, VX.cz + 7.2]], 2.5, T, { coupler: false });
  pipe('vout', [[-16.5, VX.cy, VX.cz - 7.0], [-15, -6, 19.4], [-4, -10, 19.8], [8, -10, 20.6], J2], 2.5, G.M.tubeVx);
  pipe('byp', [J1, [-20, -11, 42], [-2, -15, 38], [9, -14, 29], J2], 2.4, G.M.tubeByp, { coupler: false });
  pipe('tin', [J2, [30, -9, 22], [TB.x - 2, TB.y - 2, 21], [TB.x, TB.y, 17], [TB.x, TB.y, TB.zc + 6.8]], 2.9, T);
  const ce = G.tb.ce;
  pipe('cout', [[ce.x, ce.y + 4.6, ce.z], [ce.x + 0.6, 10, TB.zc - 1], [57.4, 18, -7], [57.0, 24, -12]], 2.7, T);
  pipe('iclink', [[27.4, 34, -12], [22.5, 34.4, -11], [19.6, 34.6, -5], [19.6, 34.6, 5], [22.5, 34.4, 11], [27.4, 34, 12]], 2.6, T);
  pipe('icout', [[57.0, 24, 12], [56.4, 19.4, 15], [50, 16.4, 22], [41, 16, 23], [32.6, 16, 22.8]], 2.6, T);
  for (const p of [J1, J2]) { const s = mesh(new THREE.SphereGeometry(3.0, 32, 20), T, ...p); (I.joints ??= []).push(s); }
  // Mariposa de la derivación: cuerpo, eje, plato y actuador con su varilla.
  const bpc = PIPES.byp.curve;
  I.byp = new THREE.Group(); I.byp.position.copy(bpc.getPointAt(0.5)); I.byp.quaternion.copy(Q_Y(bpc.getTangentAt(0.5))); G.root.add(I.byp);
  mesh(new THREE.LatheGeometry([[2.45, -2.6], [3.6, -2.6], [3.6, -1.9], [2.95, -1.7], [2.95, 1.7], [3.6, 1.9], [3.6, 2.6], [2.45, 2.6]].map(([a, b]) => new THREE.Vector2(a, b)), 48), G.M.valveBody, 0, 0, 0, I.byp);
  I.bypFlap = new THREE.Group(); I.byp.add(I.bypFlap);
  mesh(new THREE.CylinderGeometry(2.36, 2.36, 0.28, 40), G.M.flap, 0, 0, 0, I.bypFlap); mesh(cylX(0.34, 9.4), G.M.polish, 0.8, 0, 0, I.bypFlap);
  const lev = mesh(roundBox(0.5, 0.8, 3.4, 0.2), G.M.steel, 5.2, 0, 1.2, I.bypFlap); void lev;
  I.act = new THREE.Group(); I.act.position.set(5.2, -7.5, 2.8); I.byp.add(I.act);
  mesh(new THREE.CylinderGeometry(2.0, 2.0, 2.4, 36), G.M.dark, 0, 0, 0, I.act); mesh(new THREE.TorusGeometry(2.05, 0.16, 8, 48).rotateX(Math.PI / 2), G.M.steel, 0, 0.2, 0, I.act); mesh(new THREE.CylinderGeometry(0.3, 0.3, 6.6, 12), G.M.polish, 0, 4, 0, I.act);
  // Antirretorno en la salida del Volumex: clapeta con bisagra.
  const vo = PIPES.vout.curve;
  I.chk = new THREE.Group(); I.chk.position.copy(vo.getPointAt(0.68)); I.chk.quaternion.copy(Q_Y(vo.getTangentAt(0.68))); G.root.add(I.chk);
  mesh(new THREE.LatheGeometry([[2.55, -3.2], [3.8, -3.2], [3.8, -2.4], [3.3, -2.1], [3.3, 2.1], [3.8, 2.4], [3.8, 3.2], [2.55, 3.2]].map(([a, b]) => new THREE.Vector2(a, b)), 48), G.M.valveBody, 0, 0, 0, I.chk);
  mesh(new THREE.TorusGeometry(2.25, 0.24, 10, 48).rotateX(Math.PI / 2), G.M.polish, 0, -0.9, 0, I.chk);
  I.chkFlap = new THREE.Group(); I.chkFlap.position.set(-2.3, -0.55, 0); I.chk.add(I.chkFlap);
  mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.26, 40), G.M.flap, 2.3, 0, 0, I.chkFlap); mesh(cylZ(0.3, 3.4), G.M.polish, 0, 0, 0, I.chkFlap);
  // Dos intercoolers en la zaga, uno junto a otro, con las aletas a la vista, cajas fundidas y bocas hacia abajo (fotos del cliente).
  I.ic = new THREE.Group(); I.ic.position.set(42, 34, 0); G.root.add(I.ic);
  for (const s of [-1, 1]) {
    const q = new THREE.Group(); q.position.z = s * 12; I.ic.add(q);
    for (const y of [-3.3, 3.3]) for (const z of [-9.6, 9.6]) mesh(roundBox(25, 0.7, 1.4, 0.2), G.M.icTank, 0, y, z, q);
    for (let i = 0; i < 9; i++) { const z = -9.4 + i * 2.35; mesh(new THREE.BoxGeometry(24.4, 6.2, 0.5), G.M.icTank, 0, 0, z, q); if (i < 8) mesh(new THREE.BoxGeometry(24.4, 5.9, 1.75), G.M.icCore, 0, 0, z + 1.17, q); }
    // Aletas inclinadas en la cara superior.
    const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.5, 1.7), G.M.icFin, 8 * 44), mm = new THREE.Matrix4(), qq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.5, 0)); let n = 0;
    for (let i = 0; i < 8; i++) for (let k = 0; k < 44; k++) fins.setMatrixAt(n++, mm.compose(V3(-11.9 + k * 0.553, 3.05, -9.4 + i * 2.35 + 1.17), qq, V3(1, 1, 1)));
    q.add(fins);
    const tg = extr(shapeOf([[0, -3.8], [1.8, -3.6], [3.0, -2.2], [3.0, 2.2], [1.8, 3.6], [0, 3.8]]), 20.4, 0.3); tg.translate(0, 0, -10.2); mesh(tg, G.M.icTank, 12.2, 0, 0, q);
    const tf = tg.clone(); tf.rotateY(Math.PI); mesh(tf, G.M.icTank, -12.2, 0, 0, q);
    // Boca trasera fundida, que se estrecha hacia el manguito.
    const sp = new THREE.LatheGeometry([[2.75, -10.4], [2.8, -8], [3.4, -5.4], [5.2, -2.6], [7.4, -0.6]].map(([a, b]) => new THREE.Vector2(a, b)), 40); sp.scale(0.42, 1, 1); const sm = mesh(sp, G.M.icTank, 15.0, 0, 0, q); sm.scale.set(2.38, 1, 1); sm.geometry = (() => { const g = new THREE.LatheGeometry([[2.75, -10.2], [2.8, -8], [3.0, -6], [3.3, -4], [3.6, -2]].map(([a, b]) => new THREE.Vector2(a, b)), 40); return g; })(); sm.scale.set(1, 1, 1);
    const bl = mesh(roundBox(4.6, 5.4, 16, 2.2), G.M.icTank, 14.6, -0.6, 0, q); void bl;
    const st = mesh(new THREE.CylinderGeometry(2.9, 2.9, 3.4, 36), G.M.icTank, -14.2, 0, 0, q); st.rotation.z = Math.PI / 2;
  }
  // Colector de admisión, mariposa principal, cuatro conductos, rampa e inyectores.
  I.ple = new THREE.Group(); I.ple.position.set(0, 16, 23.4); G.root.add(I.ple);
  mesh((() => { const g = new THREE.CapsuleGeometry(3.9, 46, 12, 40); g.rotateZ(Math.PI / 2); return g; })(), G.M.aluCast, 0, 0, 0, I.ple);
  for (const x of [-13, 0, 13]) mesh((() => { const g = new THREE.TorusGeometry(3.95, 0.3, 8, 48); g.rotateY(Math.PI / 2); return g; })(), G.M.aluCast, x, 0, 0, I.ple);
  mesh(cylX(3.4, 4), G.M.valveBody, 28.6, 0, -0.6, I.ple); mesh(roundBox(1, 8, 8, 0.6), G.M.valveBody, 26.6, 0, -0.6, I.ple); bolts([[27.2, 3.1, 2.6], [27.2, 3.1, -3.8], [27.2, -3.1, 2.6], [27.2, -3.1, -3.8]], [1, 0, 0], 0.4, I.ple);
  X_CYL.forEach((x, i) => { pipe('run' + i, [[x, 15.4, 20.6], [x, 14.4, 17.4], [x, 13, 14.2]], 1.95, G.M.aluCast, { coupler: false, seg: 24 }); mesh(roundBox(8.4, 5.4, 0.9, 0.5), G.M.head, x, 13, 14.5); });
  bolts(X_CYL.flatMap((x) => [[x - 3.4, 13, 15], [x + 3.4, 13, 15]]), [0, 0, 1], 0.42);
  mesh(cylX(0.85, 47), G.M.polish, 0, 20.6, 17.2); for (const x of X_CYL) { mesh(new THREE.CylinderGeometry(0.62, 0.5, 4.2, 18), G.M.dark, x, 18.2, 17.1).rotation.x = 0.1; mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.7, 18), G.M.red, x, 19.4, 17.2); }
  // Válvula de alivio en el tubo hacia el colector.
  const rp = PIPES.icout.curve.getPointAt(0.66);
  I.rel = new THREE.Group(); I.rel.position.copy(rp); I.rel.rotation.x = 0.35; G.root.add(I.rel); I.reliefPos = rp;
  mesh(new THREE.CylinderGeometry(1.7, 1.9, 4.4, 32), G.M.valveBody, 0, 4, 0, I.rel); mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.7, 36), G.M.valveBody, 0, 6.2, 0, I.rel);
  mesh(new THREE.LatheGeometry([[0, 2.6], [1.9, 2.4], [2.6, 1.6], [2.7, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 36), G.M.red, 0, 6.5, 0, I.rel); bolts([0, 1, 2, 3].map((k) => [2.35 * Math.cos(k * 1.5708), 6.6, 2.35 * Math.sin(k * 1.5708)]), [0, 1, 0], 0.28, I.rel);
  mesh(cylZ(0.9, 3, 24, true), G.M.valveBody, 0, 4.4, 2.6, I.rel);
  // Trazadores de flujo.
  const AIR = 0x9fc4e4;
  flow('filt', PIPES.filt.curve, 5, AIR); flow('vin', PIPES.vin.curve, 6, AIR); flow('byp', PIPES.byp.curve, 13, AIR);
  flow('vout', PIPES.vout.curve, 10, HEX.yellow); flow('tin', PIPES.tin.curve, 10, HEX.yellow); flow('cout', PIPES.cout.curve, 11, 0xff6a10);
  flow('icout', PIPES.icout.curve, 10, HEX.ice);
for (let j = 0; j < 3; j++) { const o = (j - 1) * 6.2; flow('ic' + j, new THREE.CatmullRomCurve3([V3(56, 33.4, -12 + o * 0.3), V3(51, 34, -12 + o), V3(33, 34, -12 + o), V3(28, 34, -12 + o * 0.3)]), 6, 0xffffff); flow('id' + j, new THREE.CatmullRomCurve3([V3(28, 34, 12 + o * 0.3), V3(33, 34, 12 + o), V3(51, 34, 12 + o), V3(56, 33.4, 12 + o * 0.3)]), 6, 0xffffff); }
  flow('iclink', PIPES.iclink.curve, 9, 0xe0a070);
  X_CYL.forEach((x, i) => flow('run' + i, PIPES['run' + i].curve, 2, HEX.ice, { r: 0.45, len: 1.6 }));
  // Aire atrapado entre lóbulo y carcasa: da la vuelta por fuera, nunca pasa por el centro.
  for (const [id, s] of [['rotor', 1], ['rotor2', -1]]) flow(id, new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const a = Math.PI / 2 - (i / 12) * Math.PI; return V3(-16.5, VX.cy + s * (VX.R0 + 3.5 * Math.cos(a)) * (i === 0 || i === 12 ? 0.3 : 1), VX.cz + 3.6 * Math.sin(a) + (i === 0 ? 2 : i === 12 ? -2 : 0)); })), 5, HEX.yellow, { r: 0.42, len: 1.5 });
}

// ---------------------------------------------------------------------------
// Escape: colector 4 en 1 hacia la turbina, wastegate con su descarga y bajante.
function buildExhaust() {
  const X = G.ex = {}, M = G.M.tubeEx, te = G.tb.te;
  const col = [33, 3, -25];
  X_CYL.forEach((x, i) => {
    const y = 9.2 - (3 - i) * 3.9, ox = (i % 2 ? 1.5 : -1.5), oy = i < 2 ? -1.5 : 1.5;
    pipe('ex' + i, [[x, 11.6, -14.4], [x + 0.6, 11, -19], [x + 3.4, lerp(11, y, 0.75), -23.6], [x + 7.5, y, -25], [Math.max(x + 9, 24), lerp(y, 3 + oy, 0.6), -25 + ox * 0.6], [29, 3 + oy, -25 + ox], [32, 3 + oy * 0.4, -25 + ox * 0.4]], 1.75, M, { coupler: false, seg: 90 });
    mesh(roundBox(8.2, 5.6, 1.0, 0.5), M, x, 11.6, -14.8);
    const tr = new THREE.TorusGeometry(1.85, 0.2, 8, 40); mesh(tr, M, x + 0.05, 11.55, -15.4);
  });
  bolts(X_CYL.flatMap((x) => [[x - 3.3, 11.6, -15.3], [x + 3.3, 11.6, -15.3]]), [0, 0, -1], 0.45);
  mesh((() => { const g = new THREE.LatheGeometry([[3.7, -3.2], [3.75, -1.6], [2.9, 2.0], [2.9, 2.8]].map(([a, b]) => new THREE.Vector2(a, b)), 48); g.rotateZ(-Math.PI / 2); return g; })(), M, 32, 3, -25);
  pipe('tbin', [[33.6, 3, -25], [37, 5.4, -23.6], [te.x + 0.2, 10.2, -18], [te.x, 9.0, te.z - 1.4], [te.x, 6.2, te.z], [te.x, te.y + 3.4, te.z]], 2.7, M, { coupler: false });
  pipe('down', [[TB.x, TB.y, TB.zt - 5.8], [TB.x + 1, TB.y - 1.5, -23.5], [54, -7, -29], [66, -12, -33], [77, -14, -33.5], [82, -14.4, -29], [82, -14.4, -24]], 3.4, M, { coupler: false });
  G.sil = new THREE.Group(); G.sil.position.set(82, -14.4, 0); G.root.add(G.sil);
  mesh((() => { const g = new THREE.LatheGeometry([[3.4, -25], [3.6, -23], [7.6, -21], [8.4, -19.4], [8.4, 19.4], [7.6, 21], [3.6, 23], [3.4, 25]].map(([a, b]) => new THREE.Vector2(a, b)), 64); g.rotateX(Math.PI / 2); return g; })(), M, 0, 0, 0, G.sil);
  for (const z of [-19.4, 19.4]) mesh(new THREE.TorusGeometry(8.45, 0.28, 8, 64), M, 0, 0, z, G.sil);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0, 24), V3(1, 0, 28), V3(6, 0.4, 31), V3(16, 0.8, 32)]), 40, 3.4, 28, false), M, 0, 0, 0, G.sil);
  mesh(new THREE.TorusGeometry(3.95, 0.5, 12, 56), G.M.steel, TB.x, TB.y, TB.zt - 6);
  // Wastegate: cuerpo, válvula de plato, vástago, muelle y membrana dentro de la cápsula.
  X.wgPos = V3(31, 9.4, -32);
  pipe('wgin', [[33, 4, -27], [32, 4.6, -30.4], [31, 6, -32], [31, 8.2, -32]], 1.9, M, { coupler: false });
  G.M.wgBody = mat(0x8a8078, 0.5, 0.8, { side: THREE.DoubleSide, d: { grain: 5, bump: 0.09, rough: 0.12, dirt: 0.3 } });
  X.wg = new THREE.Group(); X.wg.position.copy(X.wgPos); G.root.add(X.wg);
  mesh(new THREE.LatheGeometry([[2.0, -1.8], [3.3, -1.8], [3.3, -1.0], [2.9, -0.6], [3.1, 1.2], [3.0, 3.2], [1.2, 3.8], [1.0, 5.0]].map(([a, b]) => new THREE.Vector2(a, b)), 48), G.M.wgBody, 0, 0, 0, X.wg);
  mesh(new THREE.TorusGeometry(1.95, 0.28, 10, 48).rotateX(Math.PI / 2), G.M.polish, 0, -0.7, 0, X.wg);
  mesh(new THREE.LatheGeometry([[1.0, 5.0], [3.6, 5.2], [4.0, 5.6], [4.0, 6.4], [4.3, 6.5], [4.3, 7.0], [4.0, 7.1], [4.0, 9.4], [3.2, 10.4], [0, 10.6]].map(([a, b]) => new THREE.Vector2(a, b)), 56), G.M.valveBody, 0, 0, 0, X.wg);
  bolts(Array.from({ length: 6 }, (_, i) => [4.15 * Math.cos(i * 1.0472), 7.0, 4.15 * Math.sin(i * 1.0472)]), [0, 1, 0], 0.3, X.wg);
  X.pop = new THREE.Group(); X.wg.add(X.pop);
  mesh(new THREE.LatheGeometry([[0, -0.85], [2.15, -0.8], [2.2, -0.5], [1.4, -0.1], [0.36, 0.9], [0.34, 6.6], [0, 6.7]].map(([a, b]) => new THREE.Vector2(a, b)), 40), G.M.flap, 0, 0, 0, X.pop);
  mesh(new THREE.CylinderGeometry(3.5, 3.5, 0.24, 40), G.M.polish, 0, 6.75, 0, X.pop);
  X.sp = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 71 }, (_, i) => V3(2.1 * Math.cos((i / 14) * 2 * Math.PI), i / 70 * 3, 2.1 * Math.sin((i / 14) * 2 * Math.PI)))), 200, 0.24, 8, false), G.M.steel, 0, 7, 0, X.wg);
  pipe('wg', [[33.8, 10.4, -32], [40, 9.6, -34], [51, 0, -36], [58, -8, -35], [65, -11.8, -33]], 1.75, M, { coupler: false });
  X_CYL.forEach((x, i) => flow('ex' + i, PIPES['ex' + i].curve, 6, 0xff5a10, { r: 0.5, len: 2.4 }));
  flow('tbin', PIPES.tbin.curve, 6, 0xff5a10, { r: 0.75, len: 2.6 }); flow('down', PIPES.down.curve, 9, HEX.red, { r: 0.8, len: 3.2 });
  flow('wg', new THREE.CatmullRomCurve3([V3(33, 4, -27), V3(31, 6, -32), V3(31.4, 9.6, -32), V3(34, 10.4, -32), V3(40, 9.6, -34), V3(51, 0, -34.5), V3(58, -8, -34.5), V3(64, -11.6, -33)]), 11, 0xff3a10, { r: 0.55, len: 2.4 });
  // El gas entra por la caracola, gira y sale por el eje.
  flow('tbspin', new THREE.CatmullRomCurve3(Array.from({ length: 34 }, (_, i) => { const u = i / 33, a = Math.PI + u * 3.4 * Math.PI, r = lerp(7.2, 2.4, u ** 0.8); return V3(TB.x + r * Math.cos(a), TB.y + r * Math.sin(a), TB.zt - Math.max(0, u - 0.55) * 14); })), 12, 0xff5a10, { r: 0.4, len: 1.5 });
  flow('cpspin', new THREE.CatmullRomCurve3(Array.from({ length: 34 }, (_, i) => { const u = i / 33, a = -3.6 * Math.PI * (1 - u), r = lerp(1.8, 7.4, u ** 1.2); return V3(TB.x + r * Math.cos(a), TB.y + r * Math.sin(a), TB.zc + 5 * (1 - u) ** 2); })), 12, HEX.yellow, { r: 0.4, len: 1.5 });
}
// Bancada de taller: dos largueros, travesaños, patas y montantes que sostienen el intercooler.
function buildStand() {
  const S = G.stand = new THREE.Group(); G.root.add(S);
  G.M.stand = mat(0x23262b, 0.5, 0.5, { d: { grain: 4, bump: 0.02, rough: 0.12, dirt: 0.2 } });
  const b = (w, h, d, x, y, z) => mesh(roundBox(w, h, d, 0.4), G.M.stand, x, y, z, S);
  for (const z of [-17, 17]) b(106, 3, 3, 15, -28.2, z);
  for (const x of [-34, 4, 64]) b(3, 3, 34, x, -28.2, 0);
  for (const x of [-34, 64]) for (const z of [-17, 17]) { b(3, 6, 3, x, -32, z); b(7, 0.8, 7, x, -35.5, z); }
  for (const x of [-22, 22]) for (const z of [-15.2, 15.2]) b(4, 10.5, 1.4, x, -21.8, z);
  const top = new THREE.Group(); S.add(top); S.userData.top = top;
  for (const z of [-17, 17]) { b(1.6, 57, 1.6, 64, 0, z); b(34, 1.6, 1.6, 47.5, 29.2, z); }
  b(1.6, 1.6, 36, 64, 29.2, 0); for (const o of S.children.slice(-5)) if (o !== top) top.add(o);
}

// ---------------------------------------------------------------------------
// Estado de la máquina en el instante t (todo son funciones puras de t):
// crank: ángulo del cigüeñal · vx: ángulo de los rotores (por defecto, el que impone la correa) · tb: ángulo del turbo
// clutch, bypass, check (1 = cerrada), wg: 0..1 · heat: 0..1 · cut {eng, vx, tb, ic}: posición del plano de corte
// xray 0..1 o {material: 0..1} · flows {id: [fase, cantidad, color, escala, degradado]} · hl {material: 0..1}
function integ(t, s0, fn, step = 1 / 60) {
  let a = 0;
  for (let x = s0; x < t; x += step) a += fn(Math.min(t, x + step / 2)) * Math.min(step, t - x);
  return a;
}
function rig(st) {
  glInit();
  const E = G.eng, X = G.vx, T = G.tb, I = G.in, Xh = G.ex;
  G.root.visible = true; G.carRoot.visible = false; G.floor.visible = st.floor ?? true;
  G.root.position.set(0, 0, 0); G.root.scale.setScalar(1); setFloor(-36, 330); G.post.uniforms.aoR.value = 5;
  const th = st.crank ?? 0;
  poseEngine(th);
  const cut = st.cut ?? {};
  const kf = st.flash ?? 0;
  E.flash.forEach((f) => { f.visible = kf > 0 && f.userData.k > 0.02; f.material.opacity = kf * f.userData.k; });
  E.sect.visible = (cut.eng ?? 999) < 0.6;
  E.plugsIn.forEach((p) => (p.visible = (cut.eng ?? 999) < 20));
  // Volumex: la polea la mueve siempre la correa; los rotores solo cuando el embrague une polea y eje.
  const pa = th * RATIO, va = st.vx ?? pa, cl = st.clutch ?? 1;
  X.rotU.rotation.x = -va; X.rotD.rotation.x = va + Math.PI / 2;
  X.pulley.rotation.x = -pa; X.plate.rotation.x = -va; X.plate.position.x = X.PX - 2.15 + cl * 0.75;
  G.M.coil.emissiveIntensity = cl * (st.coil ?? 0.5);
  G.tex.belt.offset.x = ((th * 4.42) / X.beltLen * X.beltRep) % 1;
  X.sect.visible = (cut.vx != null && cut.vx > VX.x0 - 0.5) || (cut.vxr != null && cut.vxr < VX.x1 + 0.4); X.sect.position.x = cut.vxr != null ? cut.vxr - 0.02 : (cut.vx ?? 0) + 0.02;
  X.endF.visible = !(cut.vx != null && cut.vx > VX.x0);
  // Turbo: un solo eje para los dos rodetes.
  T.cw.rotation.z = st.tb ?? 0; T.twSpin.rotation.z = st.tb ?? 0;
  const heat = st.heat ?? 0.4;
  G.M.tbHouse.emissiveIntensity = heat ** 2 * 0.11; G.M.wheelHot.emissiveIntensity = heat ** 2 * 0.3;
  G.M.tubeEx.emissive.set(0xff4a08); G.M.tubeEx.emissiveIntensity = heat ** 2 * 0.02;
  // Válvulas del circuito.
  I.bypFlap.rotation.x = (st.bypass ?? 0) * 1.5;
  I.chkFlap.rotation.z = (1 - (st.check ?? 0)) * 1.15;
  Xh.pop.position.y = (st.wg ?? 0) * 1.7; Xh.sp.scale.y = 1 - (st.wg ?? 0) * 0.55; Xh.sp.position.y = 7 + (st.wg ?? 0) * 1.7;
  G.M.flap.emissiveIntensity = st.flapGlow ?? 0.04;
  CUT.eng.constant = cut.eng ?? 999; if (cut.vxr != null) { CUT.vx.normal.set(-1, 0, 0); CUT.vx.constant = cut.vxr; } else { CUT.vx.normal.set(1, 0, 0); CUT.vx.constant = cut.vx != null ? -cut.vx : 999; } CUT.tb.constant = cut.tb ?? 999; CUT.ic.constant = cut.ic ?? 999;
  for (const kk of Object.keys(G.M)) {
    const m = G.M[kk];
    if (!m.userData.ux) continue;
    const x = m.userData.solid ? 0 : typeof st.xray === 'object' ? (st.xray[kk] ?? st.xray.all ?? 0) : (st.xray ?? 0);
    m.userData.ux.value = x; m.transparent = x > 0.002; m.depthWrite = x < 0.5;
    if (['tbHouse', 'wheelHot', 'coil', 'flap'].includes(kk)) continue;
    const h = st.hl?.[kk] ?? 0;
    if (h > 0) { m.emissive.set(HEX.yellow); m.emissiveIntensity = h * 0.35; } else if (kk !== 'tubeEx') m.emissiveIntensity = 0;
  }
  const xa = typeof st.xray === 'object' ? (st.xray.all ?? 0) : (st.xray ?? 0);
  G.key.shadow.intensity = 1 - clamp(xa / 0.8); G.key.castShadow = xa < 0.8;
  G.post.uniforms.aoK.value = 0.9 * (1 - clamp(xa / 0.95) * 0.8);
  const fl = st.flows ?? {};
  for (const id of Object.keys(FLOWS)) { const f = fl[id]; f ? setFlow(id, f[0], f[1], { color: f[2] ?? null, scale: f[3] ?? 1, grad: f[4] ?? null }) : setFlow(id, 0, 0); }
  // Despiece y crecimiento de los conductos.
  const ex = st.explode ?? 0;
  for (const o of G.root.children) if (o.userData.base) o.position.copy(o.userData.base).addScaledVector(o.userData.exp, ex);
  const grow = st.grow ?? null;
  for (const p of Object.values(PIPES)) {
    const g = p.mesh.geometry, n = g.index.count, u = grow == null ? 1 : clamp(typeof grow === 'number' ? grow : (grow[p.id] ?? 1));
    g.setDrawRange(0, Math.floor((n * u) / 6) * 6); p.grown = u;
  }
  const rg = st.ring;
  G.ring.visible = !!rg && rg[2] > 0.01;
  if (G.ring.visible) { const P = PIPES[rg[0]], uu = clamp(rg[1], 0.001, 0.999); G.ring.position.copy(P.curve.getPointAt(uu)); G.ring.quaternion.setFromUnitVectors(V3(0, 0, 1), P.curve.getTangentAt(uu)); G.ring.scale.setScalar(P.r * (rg[3] ?? 0.8)); G.ring.material.opacity = rg[2]; }
  // Visibilidad por grupos.
  const vis = st.vis ?? {}, pipesOn = vis.pipes ?? true;
  for (const o of G.root.children) if (!o.isInstancedMesh && o !== G.ring) o.visible = pipesOn;
  X.grp.visible = vis.vx ?? true; T.grp.visible = vis.tb ?? true; E.grp.visible = vis.eng ?? true; G.stand.visible = vis.stand ?? true; G.stand.userData.top.visible = (vis.standTop ?? true) && pipesOn;
  for (const o of G.root.children) if (o.isInstancedMesh && !Object.values(FLOWS).some((f) => f.im === o)) o.visible = pipesOn;
  E.covers.forEach((c) => (c.visible = vis.covers ?? true));
  T.oil1.visible = T.oil2.visible = X.wire.visible = vis.cables ?? true;
  for (const p of Object.values(PIPES)) { p.mesh.visible = (pipesOn || (vis.only?.includes(p.id) ?? false)) && p.grown > 0.002 && !(vis.hide?.includes(p.id)); p.couplers.forEach((c) => (c.visible = p.mesh.visible && p.grown > 0.97)); }
  if (vis.ic === false) I.ic.visible = false;
  if (vis.hide?.includes('ic')) I.ic.visible = false;
  if (vis.hide?.includes('down')) G.sil.visible = false;
  G.ap = st.ap ?? 4; G.post.uniforms.expo.value = st.expo ?? 0.95;
}

// Cámara: posición, objetivo, focal y desplazamiento de encuadre.
function setCam(pos, tgt, fov = 32, shift = 0, sy = 0) {
  const c = G.cam; shift += G.off?.[0] ?? 0; sy += G.off?.[1] ?? 0;
  c.fov = fov;
  if (shift || sy) c.setViewOffset(W, H, -shift * W, -sy * H, W, H); else c.clearViewOffset();
  c.updateProjectionMatrix();
  c.position.set(...pos); c.up.set(0, 1, 0); c.lookAt(V3(...tgt)); c.updateMatrixWorld();
  G.focus = Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]);
  G.post.uniforms.tanF.value = Math.tan((fov * Math.PI) / 360) * 2;
}
// Recorrido de cámara por llaves: curva cúbica que no frena en cada llave intermedia (vuela entre piezas).
function camKeys(t, keys) {
  const n = keys.length;
  if (t <= keys[0][0]) { const k = keys[0]; return setCam(k[1], k[2], k[3], k[4] ?? 0); }
  if (t >= keys[n - 1][0]) { const k = keys[n - 1]; return setCam(k[1], k[2], k[3], k[4] ?? 0); }
  let i = 0; while (t > keys[i + 1][0]) i++;
  const A_ = keys[i], B_ = keys[i + 1], P_ = keys[Math.max(0, i - 1)], N_ = keys[Math.min(n - 1, i + 2)], dt = B_[0] - A_[0], u = (t - A_[0]) / dt;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const H1 = (g) => {
    const a = g(A_), b = g(B_), p = g(P_), q = g(N_);
    // Tangentes monótonas (sin pasarse de largo); en los extremos, velocidad cero.
    const s = (b - a) / dt, sp = i > 0 ? (a - p) / (A_[0] - P_[0]) : 0, sn = i < n - 2 ? (q - b) / (N_[0] - B_[0]) : 0;
    const ma = i > 0 && s * sp > 0 ? (2 * s * sp) / (s + sp) : 0, mb = i < n - 2 && s * sn > 0 ? (2 * s * sn) / (s + sn) : 0;
    return h00 * a + h10 * dt * ma + h01 * b + h11 * dt * mb;
  };
  setCam([0, 1, 2].map((j) => H1((k) => k[1][j])), [0, 1, 2].map((j) => H1((k) => k[2][j])), H1((k) => k[3]), H1((k) => k[4] ?? 0));
}
function orbitPos(tgt, yaw, pitch, dist) { return [tgt[0] + dist * Math.cos(pitch) * Math.sin(yaw), tgt[1] + dist * Math.sin(pitch), tgt[2] + dist * Math.cos(pitch) * Math.cos(yaw)]; }
function orbit(tgt, yaw, pitch, dist, fov = 32, shift = 0, sy = 0) { setCam(orbitPos(tgt, yaw, pitch, dist), tgt, fov, shift, sy); }
// Llave de cámara en forma de órbita: [t, objetivo, yaw, pitch, distancia, focal, desplazamiento].
const ok = (t, tgt, yaw, pitch, dist, fov = 32, shift = 0) => [t, orbitPos(tgt, yaw, pitch, dist), tgt, fov, shift];

const _dc = new THREE.Vector3();
function depthOf(o) { const u = o.userData; if (u.dS !== G.stamp) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); _dc.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); u.dz = _dc.distanceTo(G.cam.position) - o.geometry.boundingSphere.radius * 0.5 * G.root.scale.x; u.dS = G.stamp; } return u.dz; }
// Render: escena → imagen lineal con profundidad → composición → lienzo 2D, con halo suave en las altas luces.
function draw3D({ bloom = 0.3 } = {}) {
  const u = G.post.uniforms;
  u.foc.value = G.focus; u.ap.value = G.ap; u.nf.value.set(G.cam.near, G.cam.far);
  // Orden de dibujo de delante atrás según el centro real de cada pieza: casi no se sombrea nada que luego se tape.
  G.scene.updateMatrixWorld();
  if (!G.sorted) { G.sorted = true; G.r.setOpaqueSort((a, b) => a.renderOrder - b.renderOrder || depthOf(a.object) - depthOf(b.object) || a.id - b.id); }
  G.stamp = (G.stamp ?? 0) + 1;
  G.r.setRenderTarget(G.rt); G.r.clear(); G.r.render(G.scene, G.cam);
  G.r.setRenderTarget(null); G.r.clear(); G.r.render(G.qScene, G.qCam);
  ctx.drawImage(G.canvas, 0, 0, W, H);
  if (bloom > 0) {
    const s = G.small, g = s.getContext('2d');
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.filter = 'brightness(0.72) contrast(3.2) blur(7px)'; g.drawImage(G.canvas, 0, 0, s.width, s.height); g.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= bloom; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(s, 0, 0, W, H); ctx.restore();
  }
}
// Proyección de un punto 3D a la pantalla (para rótulos).
const _pv = new THREE.Vector3();
function proj(p) {
  if (p.isVector3) _pv.copy(p); else _pv.set(...p);
  _pv.project(G.cam);
  return [(_pv.x * 0.5 + 0.5) * W, (-_pv.y * 0.5 + 0.5) * H];
}
