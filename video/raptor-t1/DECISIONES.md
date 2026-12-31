# El nuevo arma de Carlos Sainz para el Dakar 2027: el Ford Raptor T1+

Documental 16:9, 1920 × 1080 a 25 fps, 9:46. Todo es código: un trazador de rayos propio para el 3D, Canvas 2D para la composición y los rótulos, y síntesis propia para la música y los sonidos. No hay modelos de generación de imagen, vídeo ni audio, ni motores 3D de terceros.

## Cosas que conviene saber

- **El coche en 3D no lleva dorsal**, como pediste. En las tomas reales se ven los suyos. Cuando la voz dice un dorsal, el rótulo pone solo el nombre.
- **El largo es el que dice la voz, 459 centímetros.** Tu plano pone 4.820 milímetros. Si el bueno es el del plano, habría que cambiar el audio.
- **La voz habla de radiadores frontales.** En las fotos, el radiador grande con sus cuatro ventiladores va detrás, y así está dibujado. Ningún rótulo dice dónde va.
- **El vídeo de Drive no traía marca de agua** abajo a la derecha. Algunas tomas llevaban un aviso legal en la parte baja y se quitó encuadrando por dentro, sin borrones ni parches.
- **«El nuevo arma» está tal como lo escribiste** y como lo dice la voz. «Arma» es femenino: lo correcto en español es «la nueva arma». Si lo cambias, tendrías que cambiar también el audio.
- **El vídeo es material oficial de Ford y las fotografías son de prensa.** Podrían reclamar el vídeo. Cada toma se cambia por separado en `src/tramos.js`.
- **El sonido del vídeo oficial no se usa**, porque lleva encima su propia locución y su música. El V8, la arena y el viento que se oyen están sintetizados para cada toma.
- **Las únicas cifras en pantalla son las del guion.** Las curvas de potencia y de par llevan escrito «Curvas esquemáticas»: solo son exactos los puntos que da la voz.
- **25 fotogramas por segundo**, los mismos del vídeo de Drive. Cada fotograma suyo es uno del montaje y va siempre a su velocidad.

## Qué se decidió y por qué

### Imagen

- **Un trazador de rayos propio** (C++ e ISPC sobre Embree): sombras suaves, reflejos reales, cristal, desenfoque óptico y de movimiento, y cortes limpios por cualquier plano.
- **El coche sale del plano y de las fotos.** La carrocería se ajustó vista a vista hasta que la silueta coincidió. Donde el plano y las fotos no dicen lo mismo, mandan las fotos: las aletas delanteras ponen RAPTOR, no hay retrovisores y tampoco faldillas detrás de las ruedas.
- **La decoración está dibujada por código**, medida sobre las fotos: el toro y el sol, las bandas blancas, la franja roja del parabrisas y cada patrocinador en su sitio. Las letras FORD y RAPTOR del morro se copiaron de los primeros planos.
- **Cuatro estudios.** Grafito para lo que ocurre por dentro, claro para las piezas sueltas, arena para el terreno y azul para tres momentos concretos. Los colores salen de la decoración: azul, blanco y rojo.
- **La pieza se enciende en azul cuando la voz la nombra.** No hace falta buscarla.
- **Las caras cortadas van pintadas de azul**, como en los motores seccionados de exposición. Son grises cuando la pieza ya es azul.
- **Una sola transición con carácter:** las bandas de la decoración cruzan la pantalla y dejan al otro lado el capítulo siguiente. Solo se usa en los cambios de capítulo.
- **La entrada:** el logotipo metálico y, debajo, el título en dos líneas centradas, que se descubre de una pasada al ritmo de la voz. Detrás, el coche de frente casi a oscuras. El cierre vuelve a esa misma imagen cuando la voz pide la suscripción.
- **Un mensaje por plano.** Las listas se suman: cada línea se queda en pantalla al entrar la siguiente, así da tiempo a leerlas.

### Ingeniería

Lo que se mueve se calcula; no está animado a ojo.

- **Chasis T45:** los tubos se cortan, encajan y se sueldan en su orden, con el arco recorriendo cada cordón. La cámara entra por un tubo cortado para enseñar la pared.
- **Cargas:** el chasis se calculó como estructura, con elementos finitos. El color de cada tubo es su tensión real en el aterrizaje, en el impacto lateral y en la torsión. La deformación está exagerada para que se vea.
- **Motor Coyote V8:** cuatro árboles, treinta y dos válvulas que siguen a sus levas y orden de encendido 1-5-4-8-6-3-7-2. Se ve por fuera, en cristal y en corte, con los cuatro tiempos y los cojinetes sobre su película de aceite.
- **Lo que el V8 no lleva:** el turbo, el intercooler, la válvula de descarga y la máquina eléctrica aparecen montados y se van según la voz los descarta.
- **Transmisión:** caja de seis marchas con sus engranajes dentados, el reenvío y los tres diferenciales. El autoblocante se abre para ver las rampas que empujan y los discos que se aprietan. Para compararlos, los tres giran a la vez, cada uno en su columna.
- **Suspensión:** la geometría de los dos triángulos se resuelve en cada fotograma, en las cuatro ruedas. El amortiguador FOX se ve por dentro, con el aceite que pasa por las láminas, el émbolo y el depósito con su nitrógeno.
- **Terreno:** en las piedras, en la arena, en la roca y en la duna, cada rueda sigue el suelo que pisa y el chasis se mueve lo que le toca.
- **Recorrido de 350 milímetros, altura, ancho, largo y ángulo de ataque:** medidos sobre la maqueta, con las cotas pegadas a ella.
- **Neumático y llanta:** el neumático se abre para ver la carcasa y la llanta de 17 pulgadas.
- **Depósito de 520 litros:** se llena de verdad. Al vaciarse, el símbolo del centro de gravedad se mueve solo lo que le toca por el peso del combustible. Su punto de partida, a media batalla, es esquemático: el dato real no está publicado.
- **Frenos Alcon:** la pinza se corta por los seis pistones. El líquido empuja, las pastillas muerden y el disco se pone al rojo mientras el aire lo atraviesa por dentro.
- **Aerodinámica:** las líneas de aire salen de un túnel de viento calculado alrededor de la forma del coche. El retrovisor y la cámara se comparan con la misma corriente.
- **Cinco reglajes:** los cinco amortiguadores pasan por la misma piedra. Cuando los equipos comparten datos, los cinco trazos acaban iguales.

### Vídeo real y sonido

- **84 tomas del vídeo oficial y 8 fotografías**, una cuarta parte del documental, repartidas de principio a fin detrás de la voz.
- **En las pausas de la voz se oye el coche.** El resto del tiempo su sonido queda muy por debajo.
- **Cada toma tiene su propio sonido**, calculado según lo que se ve: motor en carga o reteniendo, saltos con las ruedas en el aire, arena, piedras y viento. Cuando la voz da las revoluciones, el motor suena a esas revoluciones. De noche va al ralentí y se apaga.
- **La música es tranquila, sin percusión.** Nace del orden de encendido del V8 y cada capítulo la mueve como la pieza que se explica.
- **Cada efecto cae en el fotograma en que se mueve la pieza**, porque los tiempos salen del mismo código que la anima.
- **Los nombres solo acompañan a imágenes que ya vienen identificadas**: en el propio vídeo oficial, en el nombre del archivo o en la frase del guion.

## Qué se descartó

- **El plano 3D de «músculo constante».** Repetía el motor. Se cambió por la curva, que explica mejor la frase.
- **Una toma del vídeo con un texto grande encima**, porque chocaba con los rótulos.
- **Granos de arena alrededor de los frenos y un polvo hecho de motas sueltas.** Parecían partículas de relleno.
- **Una transición con las ondas del capó.** Distraía más que las bandas.
- **Escala en los ejes de las curvas:** habría supuesto inventar datos.
- **La imagen de referencia de otro autor** que venía en la carpeta: sirvió para orientarse y no sale en el vídeo.

## Iteraciones

1. **Forma del coche.** Cada vista se superpuso al plano y a las fotos, se corrigió la carrocería y se volvió a comparar, hasta que la silueta cuadró en todas.
2. **Decoración.** Tras tu aviso se repasó calcomanía por calcomanía contra el plano de colores y las fotos, y se quitó el dorsal de todo el coche.
3. **Letras del morro.** Las primeras FORD no eran las del coche. Se redibujaron sobre los primeros planos: contorno rojo, huecos y rejilla.
4. **Los 77 planos 3D a media resolución.** Se revisaron uno a uno antes de lanzar el render final: encuadres, piezas que asomaban y momentos que no coincidían con la frase.
5. **Piezas del revés.** Al cortar en sección, algunas se pintaban como si fueran macizas. Ahora cada malla comprueba sola hacia dónde mira.
6. **Cambios de golpe.** Había piezas que aparecían o cambiaban de color en un solo fotograma: los coches del equipo, el capó de recambio, las esquinas del chasis, las piedras y los trazos de los reglajes. Ahora todo entra y sale en movimiento. `scripts/golpes.mjs` lo comprueba en todos los planos sin renderizarlos.
7. **Extremos sueltos.** Se revisaron todos los tubos y cables contra las piezas que tienen al lado. Faltaban collares donde los tubos cruzan la chapa, un rodamiento en el semieje, la salida del escape y los soportes de las pantallas y del retrovisor interior.
8. **Amortiguadores.** El desenfoque de movimiento mezclaba el muelle de uno con el de su vecino y dejaba un rastro rojo. Cada muelle lleva ahora su propia identidad.
9. **Gráficas y rótulos.** Se apartaron de las piezas, se comprobó que ninguno pisa a otro y que todos se leen sobre su fondo.
10. **Mezcla.** El paso del coche casi no se oía en las pausas y tapaba un poco la voz en otras tomas. Se niveló toma a toma y se comprobó que cada sonido cae con su imagen.
11. **Repaso a tamaño real.** Con el render final en marcha se amplió un fotograma de cada plano. Salieron tres detalles que en pequeño no se veían: los cantos dentados de la placa del tornillo, las láminas del amortiguador, que punteaban con el aceite, y el rótulo de los asientos, que se despegaba de la chapa.
12. **Fotograma a fotograma.** `scripts/sueltos.py` compara cada fotograma terminado con el anterior y el siguiente. Así aparecieron dos fallos que duraban una sola imagen: el gas encendido de un cilindro se colaba en el de al lado, y un tubo del turbo aparecía de golpe al irse el intercooler.
13. **Montaje definitivo.** Al ver los trozos ya montados se corrigió lo que no se nota en los planos sueltos: una lista que pisaba el escape, un título de reglamento con dos ideas (ahora son dos títulos seguidos), la pista de arena de la frenada, que se acababa dentro del plano, y cuatro tomas reales que terminaban unas décimas antes que su transición.
14. **Jerarquía de las cifras.** El texto pequeño entraba antes que su número en cinco planos; ahora entran juntos. Y el depósito ganó el símbolo del centro de gravedad, que es lo que la voz está explicando.
15. **Desenfoque de movimiento.** En algún fotograma una pieza salía nítida mientras el resto iba movido: la pista de la frenada, los granos de polvo y los muelles del aterrizaje. Un programa buscó ese fallo en los 77 planos y se rehicieron los afectados.
16. **Un fotograma de cada segundo.** Con el vídeo entero montado se miraron 586 fotogramas, uno por segundo. El peso mínimo se lee ahora en grande antes de su cifra, las del neumático, la llanta y el ángulo de ataque están más tiempo en pantalla y la del par deja sitio a la flecha del cigüeñal.

## Tiempo total

**10 horas y 45 minutos de trabajo.** Desde el encargo, a las 12:40 del 31 de diciembre de 2026, hasta la entrega, a las 23:25.

| Fase | Hora canaria |
| --- | --- |
| Material, voz, forma del coche y decoración | 12:40 – 13:50 |
| Piezas de ingeniería y los 77 planos 3D aprobados en borrador | 13:50 – 15:42 |
| Vídeo real, montaje, rótulos, gráficas, música y efectos | 15:42 – 16:34 |
| Render final del 3D, con las revisiones y correcciones a la vez | 16:34 – 22:56 |
| Montaje definitivo, repaso completo y exportación | 22:56 – 23:25 |

## Estructura del código

- `src/linea.js`: la línea de tiempo. De aquí salen los tiempos de la voz, el 3D, los rótulos y el sonido.
- `src/planos/`: los 77 planos 3D, por capítulos.
- `src/montaje.js`: qué se ve en cada instante. `seek(t)` pinta cualquier fotograma sin depender del anterior.
- `src/rotulos.js` y `src/graficas.js`: textos, llamadas, portada, curvas y cierre.
- `src/tramos.js`: los trozos del vídeo real, con su encuadre.
- `motor/`: el trazador, el generador de piezas y el túnel de viento.
- `audio/`: música, V8 sintetizado, sonido de cada toma y efectos.
- `vo/`: la voz y sus tiempos.
- `scripts/`: render, mezcla, exportación y comprobaciones.

## Cómo volver a generarlo

Hace falta Linux con Node 22, Python 3 con NumPy y Pillow, ffmpeg, un compilador de C++ y un procesador con AVX-512. Todo se lanza desde esta carpeta.

1. `npm install`, `npm run sdk` y `npm run motor`: dependencias y motor.
2. `node scripts/sdf-letras.mjs`, `bash scripts/piezas.sh`, `node scripts/librea.mjs` y `node scripts/pantallas.mjs`, en ese orden: letras en relieve, piezas, decoración y pantallas del habitáculo.
3. `motor/bin/tunel 0 2400 1600 build/aero/y0.bin` y `node scripts/aero.mjs`: túnel de viento y líneas de aire.
4. `python3 scripts/cortes.py <vídeo de Drive> > build/cortes.txt` y `node scripts/clips.mjs <vídeo de Drive> build/cortes.txt`: los trozos del vídeo real.
5. `bash scripts/reparte.sh`: los 77 planos 3D. Se puede cortar y relanzar; sigue por donde iba.
6. `node audio/musica.mjs`, `node audio/coche.mjs`, `node audio/efectos.mjs` y `node scripts/mezcla.mjs`: sonido.
7. `bash scripts/monta.sh`, `bash scripts/codifica.sh`, `bash scripts/entrega.sh` y `bash scripts/hoja.sh`: montaje, las dos calidades y la hoja de contactos.

Para ver un fotograma suelto: `node scripts/render.mjs --fotos 150,300 --dir out/ver`.
