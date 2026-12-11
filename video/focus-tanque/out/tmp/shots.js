// ---------------------------------------------------------------------------
// Montaje: [inicio, plano, transición de entrada]. Los cortes caen una décima antes de la frase que ilustran.
const SHOTS = [
  [0, sIdent],
  [cut(1), kClip({ seg: 'llegada', from: 0.6, z: [1.02, 1.08], fy: 0.5 }), 'dissolve'],
  [cut(3), sStore, 'wipe'],
  [cut(4), sFocus03, 'cube'],
  [cut(6), sTankReveal, 'fly'],
  [cut(7), sPipeCar, 'slices'],
  [cut(8), sNotCheat, 'cubeV'],
  [cut(9), sGrey, 'wipe'],
  [cut(10), kPhoto3({ img: 'tanqueTrasero', tag: 'HOY VAMOS A DISECCIONAR', title: ['El acumulador', 'de presión'], tt: at(10, 0.4), size: 110, fx: 0.5, fy: 0.6, dark: 0.45, yaw: [-0.05, 0.03] }), 'whip'],
  // El anti-lag.
  [cut(12), kClip({ seg: 'derrape', from: 0.0, speed: 0.8, tag: 'UN MOTOR TURBO DE RALLYS', title: ['Cuando el piloto suelta', 'el acelerador'], tt: at(12, 1.6), size: 100 }), 'wipe'],
  [cut(13), sALS, 'cube'],
  [cut(15), sOverpress, 'slices'],
  [cut(18), kPhoto3({ img: 'vanoMotor', tag: 'LOS INGENIEROS DE FORD', title: ['Vieron una', 'oportunidad'], tt: at(18, 0.4), size: 110, fx: 0.5, fy: 0.5, dark: 0.45, yaw: [0.05, -0.02] }), 'whip'],
  [cut(20), sLung, 'fly'],
  // El depósito.
  [cut(21), sTankSpec, 'wipe'],
  [cut(22), kPhoto3({ img: 'paragolpes', tag: 'EN LA ZONA DEL PARAGOLPES TRASERO', title: ['Aprovechando', 'la carrocería'], tt: at(22, 0.6), size: 110, fx: 0.6, fy: 0.45, dark: 0.4, yaw: [-0.05, 0.03] }), 'cube'],
  [cut(24), sPipeSpec, 'slices'],
  [cut(26), sCharge, 'cubeV'],
  [cut(28), sDischarge, 'dissolve'],
  // El tramo y la física.
  [cut(31), kClip({ seg: 'curva', from: 0.0, speed: 0.82, tag: 'EN UN TRAMO REVIRADO', title: ['Decenas de veces', 'por tramo'], tt: at(32, 0.4), size: 104 }), 'wipe'],
  [cut(33), sBoostCycles, 'cube'],
  [cut(36), sPhysics, 'slices'],
  // El debate.
  [cut(42), kPhoto3({ img: 'perfilAcropolis', tag: 'FORD FOCUS RS WRC 03', title: ['El debate técnico', 'y reglamentario'], tt: at(42, 1.6), size: 100, fx: 0.5, fy: 0.55, dark: 0.35, yaw: [0.05, -0.03] }), 'wipe'],
  [cut(43), sRestrictor, 'cubeV'],
  [cut(45), sLetter, 'slices'],
  [cut(47), sCriteria, 'cube'],
  [cut(50), kClip({ seg: 'circuito', from: 0.0, tag: '2003', title: ['El rendimiento no cumplió', 'todas las expectativas'], tt: at(51, 0.6), size: 96 }), 'whip'],
  // La prohibición.
  [cut(52), sBan, 'wipe'],
  [cut(53), sArms, 'cube'],
  [cut(56), kPhoto3({ img: 'acropolis', tag: 'DESDE EL PUNTO DE VISTA MECÁNICO', title: ['Un ejemplo brillante'], tt: at(58, 0.2), size: 110, fx: 0.5, fy: 0.5, dark: 0.35, yaw: [-0.05, 0.03] }), 'whip'],
  // Cierre.
  [cut(59), sOutroCar, 'dissolve'],
  [cut(60), sSometimes, 'slices'],
  [cut(62), kClip({ seg: 'final', from: 0.0, title: ['Una lección clara'], tt: at(62, 0.6), size: 110, z: [1.02, 1.06] }), 'dissolve'],
  [cut(63), sChannel, 'dissolve'],
];
export const CLIP_USE = SHOTS.map(([s0, fn], i) => fn.seg ? [s0 - 0.4, (SHOTS[i + 1]?.[0] ?? DURATION) + 0.4, fn.seg, s0, SHOTS[i + 1]?.[0] ?? DURATION, fn.from, fn.speed] : null).filter(Boolean);
