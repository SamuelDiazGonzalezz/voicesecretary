function sTest(t) {
  bg(); dots(0.03);
  if (t < 1) { drawAccum(t, 500, 540, 260, { mem: 0 }); drawAccum(t, 1300, 540, 260, { mem: 0.9, press: 0.6 }); }
  else if (t < 2) { drawValve(t, 960, 560, 1.2, { vel: 0.9, t0: 0 }); }
  else if (t < 3) { const o = camAt(1300, 0, 960, 540, 0.3); drawXsaraTop(t, o, { xray: 1 }); drawNet(t, o, { flow: { fl: 1, fr: -0.5, lonA: 0.6 }, acc: [0.3, -0.2], labels: 1, press: { FL: 1 } }); }
  else { const o = camAt(1300, 0, 960, 820, 0.36); drawXsara(t, o, { mode: 'xray', internals: () => drawSideNet(t, o, { comp: [0.3, 0.7], flow: 1, acc: [0.2, 0.6], press: [0, 1] }) }); }
}
const SHOTS = [[0, sTest]];
export const CLIP_USE = [];
