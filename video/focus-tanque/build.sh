#!/usr/bin/env bash
# Monta src/scenes.js a partir de las piezas de out/tmp (SHOTSFILE=test para pruebas).
cd "$(dirname "$0")"
F=${SHOTSFILE:-shots}
cat out/tmp/{head,reuse,tpl,space,brakes,util,ecu,ecu2,tyre,foc,tank,scn1,$F,mont,tail}.js > src/scenes.js
