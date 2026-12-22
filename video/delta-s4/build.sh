#!/usr/bin/env bash
# Monta src/scenes.js a partir de las piezas de out/tmp (SHOTSFILE=test para pruebas).
cd "$(dirname "$0")"
F=${SHOTSFILE:-shots}
cat out/tmp/{g0,head,reuse,tpl,space,util,g3,car3,k3,scn1,scn2,scn3,$F,mont,tail}.js > src/scenes.js
