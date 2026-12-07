function sTest(t) {
  bg(); dots(0.03);
  if (t < 1) { const o = camAt(1270, 0, 960, 780, 0.36); drawCelica(t, o, { mode: 'solid' }); }
  else if (t < 2) { const o = camAt(1270, 0, 960, 780, 0.36); drawCelica(t, o, { mode: 'xray', internals: () => drawCelInternals(t, o, { flow: 1, extra: 1 }) }); }
  else if (t < 3) drawBrida(t, { cx: 1000, cy: 560, s: 4.8 }, { slide: 0, flow: 1, seal: 1, spin: t * 6 });
  else if (t < 4) drawBrida(t, { cx: 1000, cy: 560, s: 4.8 }, { slide: 1, flow: 1, extra: 1, spin: t * 6 });
  else if (t < 5) drawBrida(t, { cx: 1000, cy: 560, s: 4.8 }, { slide: 0, hose: 0, gauge: -30, spin: 0 });
  else if (t < 6) drawBrida(t, { cx: 1000, cy: 560, s: 3.6 }, { explode: 1 });
  else { drawBelleville(t, { cx: 500, cy: 560, h: 0.3 }); drawNozzle(t, { cx: 1300, cy: 560 }); }
}
const SHOTS = [[0, sTest]];
export const CLIP_USE = [];
