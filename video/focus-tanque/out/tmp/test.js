function sTest(t) {
  bg(); dots(0.03);
  const o = camAt(1320, 0, 960, 820, 0.36);
  if (t < 1) drawFocus(t, o, { mode: 'solid' });
  else drawFocus(t, o, { mode: 'xray', internals: () => drawSystem(t, o, { fill: 0.6, toTank: 1, valve: 1, als: 0.6 }) });
}
const SHOTS = [[0, sTest]];
export const CLIP_USE = [];
