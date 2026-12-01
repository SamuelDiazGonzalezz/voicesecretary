function sTest(t) {
  bg(); dots(0.03);
  const o = { cx: 960, gy: 800, s: 0.36, wheelRot: t };
  for (let k = 0; k < 9; k++) drawStream(t, o, streamline(60 + k * 120), { color: COLOR.blue, appear: 0.8 });
  drawRally1(t, { ...o, mode: t < 1 ? 'solid' : t < 2 ? 'xray' : 'wire', draw: t < 2 ? 1 : (t - 2) });
}
const SHOTS = [[0, sTest]];
export const CLIP_USE = [];
