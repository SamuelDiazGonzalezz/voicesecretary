#!/usr/bin/env bash
# Une las piezas 3D del documental con los planos del tráiler en trailer/scenes.js.
cd "$(dirname "$0")/.."
{ cat out/tmp/{g0,head,reuse,tpl,space,util,g3,car3,k3}.js; sed -n 5,26p out/tmp/scn2.js; cat trailer/shots.js out/tmp/mont.js out/tmp/tail.js; } > trailer/_n.txt
python3 -I - <<'P'
s = open('trailer/_n.txt').read()
def rp(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a)
    s = s.replace(a, b)
rp("import { W, H, V, cut, brk, BREAKS, DURATION, CLIP_FPS, SECTIONS } from './timeline.js';", "import { W, H, V, cut, brk, BREAKS, DURATION, CLIP_FPS, SECTIONS, VO, END, CUTS } from './timeline.js';")
rp("  compose(t);\n  ctx.restore();\n", """  compose(t);
  ctx.restore();
  subtitles(t);
  { const f = Math.max(1 - prog(t, END, END + 0.28), 0) * (t >= END ? 1 : 0) + 0.9 * ease.inExpo(prog(t, END - 0.16, END)) * (t < END ? 1 : 0); if (f > 0) { ctx.fillStyle = `rgba(255,255,255,${f})`; ctx.fillRect(0, 0, W, H); } }
""")
rp("prog(t, DURATION - 0.8, DURATION)", "0")   # la imagen final no se funde a negro
rp("export const HITS = [];", "export const HITS = [CUTS.car, CUTS.roots, CUTS.turbo, CUTS.launch];")
open('trailer/scenes.js', 'w').write(s)
P
rm trailer/_n.txt; node --check trailer/scenes.js
