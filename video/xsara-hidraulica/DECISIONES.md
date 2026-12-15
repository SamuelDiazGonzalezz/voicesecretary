# El secreto hidráulico oculto bajo el invencible Citroën Xsara WRC: decisiones de producción

Este documental de ingeniería dura 7:12, está en 16:9 y es para el canal EVO HERITAGE. Trata de la suspensión hidráulica pasiva e interconectada del Citroën Xsara WRC: aceite, válvulas pasivas con pasos calibrados y acumuladores de nitrógeno que imitaban parte del comportamiento de una suspensión activa sin electrónica. Usa:
- la locución del cliente (6:32), que empieza leyendo el título;
- 6 de sus 15 imágenes;
- siete tramos de `videocitroen.mp4`, del Google Drive del cliente: uno al empezar, cinco repartidos por los capítulos y otro al final.

Todo lo demás se dibuja y se anima por código, fotograma a fotograma, con una función `seek(t)`: el coche en tres vistas, la red hidráulica, el acumulador, la válvula y las gráficas. La música, tranquila, de documental, está sintetizada desde cero. No hay `Math.random` sin semilla: las moléculas de nitrógeno salen de un generador con semilla.

**Entrega**

| Archivo | Qué es |
|---|---|
| `out/xsara-hidraulica.mp4` | Máster: 7:12, 1920×1080, 30 fps, H.264, AAC, −14 LUFS, 82 MB |
| `out/hoja-de-contactos.jpg` | Un fotograma cada 5 s del máster |
| `out/vo-map.json` | Las 82 cláusulas del guion con su inicio y su fin en la toma |
| `out/tmp/xsa.js` | El Xsara WRC de perfil, de frente y en planta, calcado de la lámina del cliente, en sólido, radiografía y alambre |
| `out/tmp/hyd.js` | Acumulador de nitrógeno en corte, amortiguador en corte, válvula pasiva (paso calibrado y láminas) y la red hidráulica en planta y de perfil |
| `out/tmp/scn1.js`, `out/tmp/scn2.js` | Las escenas dibujadas |
| `out/tmp/shots.js` | Los 39 planos y el montaje |
| `src/scenes.js` | Todo lo anterior montado (`./build.sh`) |
| `src/timeline.js`, `src/vo.js` | Tiempos, pausas, secciones de la música y mapa de la locución |
| `scripts/clips.json` | Los siete tramos del vídeo |
| `scripts/snap-silence.py` | Corrección de la alineación en los cambios de párrafo |
| `audio/music.mjs` | Arreglo y diseño sonoro; los instrumentos están en `video/musica/synth.mjs` |
| `scripts/mix.mjs` | Mezcla: voz, música y sonido real del coche |

El vídeo de origen no se sube al repositorio: está en el Drive del cliente y se copia a `assets/clip/citroen.mp4`.

Para reproducirlo todo:
1. `ffmpeg -i vo/take.mp3 -ac 1 -ar 16000 vo/take16.wav`
2. `python3 -I scripts/align.py vo/take16.wav vo/guion.txt out/vo-map.json`
3. `python3 -I scripts/snap-silence.py vo/take.mp3 out/vo-map.json 1,12,20,27,32,40,44,47,53,57,63,68,73` (y las tres correcciones a mano que se describen en «Iteraciones»)
4. `node scripts/vo-js.mjs`
5. `./build.sh`
6. `npm run images`
7. `npm run music`
8. `node scripts/render.mjs`
9. `npm run mix`
10. `npm run contact`

---

## Qué decidí y por qué

### 1. Un Xsara que se reconozca, en tres vistas
El coche sale en casi la mitad de los planos, así que lo calqué punto a punto de la lámina de calcas que mandaste, en sus tres vistas:
- **Perfil:** la escala es la batalla real (686 px de la lámina = 2.555 mm). Salen de ella el morro redondo y bajo, el faro en lágrima, el capó corto, el parabrisas tendido, el techo, la luneta, la zaga alta, el alerón con su placa negra, las puertas, el estribo, las aletas y las llantas de 18 radios.
- **Frente:** para el balanceo en curva, con el parabrisas, los faros, la rejilla, la toma inferior y las ruedas.
- **Planta:** para la red hidráulica, con sus lunas.

En la lámina el morro mira a la izquierda; aquí está reflejado para que el coche avance hacia la derecha, como en el vídeo anterior.

La librea es la del Xsara sin ningún rótulo ni logotipo: carrocería roja, techo blanco, toques amarillos en los pilares, marcos y alerón negros.

Cada vista tiene tres modos:
- **sólido**, para presentarlo;
- **radiografía** (carrocería gris translúcida), para ver la hidráulica dentro;
- **alambre**, para el cierre.

En la radiografía, los amortiguadores arrancan de las torretas, por debajo del capó y del piso del maletero, y los acumuladores van bajo el piso. Nada sobresale de la carrocería (ver «Iteraciones»).

### 2. La hidráulica, pieza a pieza
Cada pieza se dibuja una vez y se anima con parámetros:
- **Acumulador de nitrógeno en corte:** esfera de acero, nitrógeno arriba (azul frío, con moléculas que se juntan al comprimirse), membrana en medio y aceite abajo (ámbar). La membrana sube cuando llega un pico de presión.
- **Amortiguador en corte:** muelle, vástago, pistón y aceite.
- **Válvula pasiva en sección:** un paso calibrado siempre abierto y un paquete de láminas que solo se abre con movimientos rápidos. El flujo se ve pasar por uno o por los dos.
- **La red:** en planta, las cuatro ruedas unidas por conductos de aceite a dos bloques de válvulas (eje delantero y trasero), unidos entre sí, con un acumulador en cada bloque. De perfil y de frente, la misma red dentro del coche.

El guion no da un esquema exacto del circuito del Xsara. Por eso la red muestra lo que dice el guion (ruedas conectadas por circuitos de aceite, válvulas pasivas y acumuladores de nitrógeno), sin inventar cotas ni presiones.

### 3. Una idea por plano
- **El planteamiento:**
  - la física del fluido trabajando por ellos (un conducto con su corriente y una rama al acumulador);
  - el Xsara que se vuelve radiografía y enseña el sistema;
  - sin sensor, sin ordenador, sin actuador motorizado (tachados uno a uno);
  - la FIA cerrando el grifo, con una llave de paso que corta el flujo.
- **La historia:**
  - las activas de los 90: el ordenador con sus entradas (velocidad, ángulo de giro, frenada) y sus salidas (dureza, altura, actitud) cambiando en milisegundos;
  - los costes que se disparan y el WRC que se aleja del coche de serie;
  - el dilema confort/control como una balanza.
- **Duro frente a blando:** el mismo Xsara sobre un tramo roto.
  - Duro: la carrocería no se inclina, pero una rueda se queda en el aire y la marca de contacto se pone roja.
  - Blando: las ruedas copian el suelo, pero la carrocería cabecea de más.
- **La física del acumulador:**
  - dos cilindros: el aceite no se comprime y el nitrógeno sí;
  - la curva de un muelle neumático progresivo frente a un resorte metálico;
  - la membrana que absorbe el pico de presión;
  - la respuesta tras el golpe: el resorte rebota y el acumulador se calma.
- **Las válvulas:**
  - el paso calibrado y las láminas;
  - el golpe rápido de una rueda frente a la transferencia de carga sostenida, cada uno con lo que entra y lo que llega al chasis.
- **La magia:** la cadena de la activa (sensores → ordenador → actuador) frente a la pasiva (fuerzas del coche → fluido → respuesta).
- **El coche trabajando**, siempre comparado con una silueta de lo que haría sin el sistema:
  - la frenada (cabeceo contenido);
  - la curva en apoyo (balanceo limitado);
  - el tramo roto (la rueda absorbe el golpe y la carrocería sigue plana).
- **El reglamento:**
  - «sobre el papel», con una lista de casillas;
  - la lupa de la FIA recorriendo la red;
  - las reglas que se endurecen temporada a temporada.
- **El cierre:**
  - el vínculo motor → suspensión → neumático que se rompe («humo o pérdida de tiempo»);
  - el Xsara en alambre con el sistema;
  - el último tramo de vídeo y el logotipo.

### 4. El vídeo de Drive: marcas de agua y pausas
`videocitroen.mp4` es 1080p a 50 fps y lleva marcas de agua en la franja inferior: «Matty 8727» abajo a la izquierda y tres líneas de texto abajo a la derecha. Las quito con un recorte (`crop=1690:950:115:0`, misma proporción 16:9) y vuelvo a escalar, sin difuminar nada encima. Además:
- descarté la pantalla final de redes del autor (desde el segundo 210);
- solo uso tramos en los que el protagonista es el Xsara: el primero acababa con un Focus en el centro del cuadro y lo acorté con una cámara lenta suave.

Como en el vídeo del Focus, que te gustó más largo, hay **seis pausas sin locución ni música** en las que solo se ve y se oye el Xsara (5-6 s cada una): tras el título y al empezar los capítulos de la historia, de la arquitectura hidráulica, de la frenada, del tramo roto y del cierre. Cada pausa corta la toma de voz en un silencio medido a mano, para no partir ninguna palabra.

Sonido del coche:
- en las pausas, solo y a buen volumen (unos 2-3 dB por encima de la voz);
- con la locución, baja en 0,8 s a su nivel discreto (4 dB por debajo del de los primeros vídeos);
- el tramo de la entrada va 5 dB más bajo.

Cada tramo de sonido se coloca muestra a muestra en el instante en que empieza su imagen.

### 5. Identidad
- **Paleta:** el negro mate de los últimos vídeos, papel, y el ámbar, el naranja y el rojo del logotipo de EVO HERITAGE.
  - Ámbar: el aceite.
  - Azul frío: el nitrógeno y las entradas de la electrónica.
  - Rojo: lo que golpea o lo que falla (el pico de presión, la rueda en el aire, lo prohibido, la silueta sin el sistema).
  - Los colores de la librea solo aparecen en el coche.
- **Tipografía:** Red Hat Display con tres niveles: etiqueta en mayúsculas espaciadas, titular y apoyo.
- **Rejilla:** margen de 140 px. Los titulares van arriba a la izquierda y el dibujo en los dos tercios inferiores.
- **Entrada:** el logotipo y debajo el título en dos líneas centradas («El secreto hidráulico oculto bajo / el invencible Citroën Xsara WRC»), a la vez que lo lee la voz.
- **Cierre:** el logotipo, con «Suscríbete» pulsado cuando la voz lo dice y la pregunta del guion.

### 6. Música, distinta de las anteriores y tranquila
Re dórico a 72 BPM. El motivo es el fluido: un arpegio de arpa de seis notas por compás que sube y baja como una ola, sin acentos, sobre un pad cálido, un bajo de una sola nota larga por compás y cuerdas lentas.

Por capítulos:
- **Historia de la prohibición y reglamento:** se oscurece.
- **Cierre:** se abre a Fa mayor.

Siguiendo lo que pediste en el vídeo del Focus, no hay golpes graves y va baja en la mezcla. Los sonidos son discretos y van sincronizados con los dibujos: los tachados, la llave que se cierra, la red que se llena, los golpes del bache amortiguados y las casillas del reglamento.

## Qué descarté
- **Difuminar las marcas de agua:** el recorte es limpio.
- **La pantalla final de redes** y **los tramos donde el protagonista es otro coche** (un Focus, un Subaru).
- **Inventar un esquema técnico exacto del sistema** (presiones, volúmenes, cotas): el guion no los da.
- **Nueve imágenes:**
  - el Subaru de los 90: llevaba una marca de agua y, para «la FIA cerró la puerta», ya estaba el Celica de la misma época;
  - el vano motor y la asistencia: no hablan de la suspensión;
  - seis fotos del Xsara en acción (la versión azul, tierra, salto, polvo, asfalto y atardecer): repetían lo que ya cuentan los tramos de vídeo y las tres fotos elegidas.
- **Logotipos y rótulos** en el coche dibujado.

## Iteraciones
1. **Material:** revisé las 15 imágenes y el vídeo de Drive, localicé las marcas de agua y la pantalla final y elegí siete tramos.
2. **Locución:** alineación en 82 cláusulas. En los cambios de párrafo el alineador ponía el inicio al principio de la pausa, hasta 1,5 s antes de tiempo. Escribí `snap-silence.py`, que mide los silencios de la toma y lleva esos inicios al final de la pausa, y corregí a mano el final del título (4,85 s) y el inicio de «cuando la electrónica…» (7,15 s).
3. **El coche:** perfil, frente y planta calcados de la lámina. La radiografía roja translúcida quedaba marrón y la cambié a gris neutro.
4. **Componentes dentro del coche:** en la primera prueba, los amortiguadores de la radiografía arrancaban a 1.060 mm del suelo y asomaban por encima del capó y de la zaga (lo señalaste tú). Los bajé a las torretas (720 mm delante y 760 mm detrás; 800 mm en la vista frontal).
5. **Revisión de 78 fotogramas sueltos** (dos por plano) y correcciones:
   - un tramo de vídeo terminaba con un Focus en el centro;
   - los baches eran demasiado pequeños para que se leyeran la rueda en el aire y el cabeceo;
   - «paso calibrado» pisaba el titular;
   - la hoja del reglamento cortaba una frase;
   - «sin el sistema» se salía por la derecha;
   - el rótulo de la gráfica de rebote coincidía con el del eje de tiempo;
   - la silueta sin el sistema en la frenada casi no se veía (ahora va en rojo).
6. **Render completo, mezcla y hoja de contactos.** En la hoja, el titular sobre la foto del esquema hidráulico se leía mal sobre las zonas claras: oscurecí la foto y re-rendericé solo ese tramo con `scripts/splice.sh`.

## Tiempo total
Unas 3 h de trabajo. Es una estimación: el reloj del contenedor no es fiable para medirlo con exactitud.
