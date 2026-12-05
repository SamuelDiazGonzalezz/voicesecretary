function sTest(t) {
  bg(); dots(0.03);
  if (t < 1) { const o = camAt(1500, 0, 960, 760, 0.42); drawL037(t, o, { mode: 'solid', livery: 'martini' }); }
  else if (t < 2) { const o = camAt(1500, 0, 960, 760, 0.42); drawL037(t, o, { mode: 'solid', livery: 'red' }); }
  else if (t < 3) { const o = camAt(1500, 0, 960, 760, 0.42); drawL037(t, o, { mode: 'xray', internals: () => { drawTubes(o, FRAME_R, 1, { steel: true }); drawTubes(o, FRAME_F, 1, { steel: true }); drawTubes(o, CAGE, 1, { lw: 3, color: 'rgba(232,233,230,0.6)' }); drawEngineSide(t, o, { belt: 1 }); drawCabinSide(o); } }); }
  else if (t < 4) { const o = camAt(1300, 0, 960, 760, 0.42); drawMontecarlo(t, o, { cut: 1 }); }
  else if (t < 5) { drawPlanCar(t, planT(560, 540, 0.2, 0), { kind: 'audi', power: 1, cg: 1 }); drawPlanCar(t, planT(1360, 540, 0.2, 0), { kind: 'lancia', power: 1, cg: 1 }); }
  else if (t < 6) { drawRoots(t, { cx: 600, cy: 540, th: t * 3, heat: 0.4 }); drawWishbone(t, { cx: 1400, cy: 560, s: 0.7, travel: 80, arcs: 1 }); }
  else { drawGear(500, 540, 220, 28, t); drawGear(500 + 220 + 150 - 18, 540, 150, 19, -t * 28 / 19 + 0.1); drawToothFace(1100, 400, 600, 120, 12); drawToothFace(1100, 600, 600, 120, 12, { helical: true }); }
}
const SHOTS = [[0, sTest]];
export const CLIP_USE = [];
