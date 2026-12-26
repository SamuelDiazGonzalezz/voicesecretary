# La ingeniería detrás del Volkswagen Polo R: por qué nadie pudo batirlo en 4 años

Documental 16:9, 1920 × 1080 a 25 fps, 10:22. Todo es código: un trazador de rayos propio para el 3D, Canvas 2D para la composición y los rótulos, y síntesis propia para la música y los efectos. No hay modelos de generación de imagen, vídeo ni audio, ni motores 3D de terceros.

## Cosas que conviene saber

- **El plano de tres vistas** (2.480 mm de batalla, 3.976 de largo, 1.610 de vía) se superpuso al modelo 3D de perfil y en planta: coinciden.
- **Los neumáticos llevan la publicidad Michelin** de la foto del cliente, enderezada y puesta en todas las gomas, de tierra y de asfalto.
- **Tres imágenes solo se usaron como referencia**, porque son demasiado pequeñas para verse a pantalla completa: la del motor suelto, la de la transmisión y los planos.
- **Marcas de agua.** El vídeo lleva un rótulo al principio y una tarjeta con una web al final. No se usa ninguno de esos trozos, así que no hay nada que tapar.
- **Las únicas cifras en pantalla son las del guion.** Las gráficas de respuesta, temperatura o tensión no llevan números porque el guion no los da.

## Qué se decidió y por qué

### Imagen

- **Un trazador de rayos propio** (C++ e ISPC sobre Embree). El WebGL de los vídeos anteriores se quedaba corto para este nivel de detalle. Aquí hay sombras suaves, reflejos reales, cristal, desenfoque óptico y de movimiento, y cortes limpios por cualquier plano.
- **El coche sale de los planos y de las fotos.** La carrocería se ajustó vista a vista hasta que la silueta coincidió. La decoración blanca y azul es la de las imágenes del cliente.
- **Dos estudios.** Claro para el coche completo y las piezas exteriores; grafito para lo que ocurre por dentro. La paleta sale de la decoración: blanco, azul Volkswagen, azul claro, gris y negro.
- **La pieza se tiñe de azul cuando la voz la nombra.** No hace falta ninguna flecha para saber qué mirar.
- **Lo prohibido o eliminado se tacha**, siempre igual: los diferenciales activos, el control electrónico, el ordenador que ya no decide.
- **De la foto al 3D sin corte.** El vano motor, el volante, el habitáculo, el paso de rueda y el monocasco funden la foto real con el modelo. Para que encajen se calculó la cámara de cada foto por mínimos cuadrados.
- **Un mensaje por plano.** Un titular o una llamada, nunca los dos compitiendo. Márgenes de 120 px y una escala de letra fija.

### Ingeniería

Lo que se mueve se calcula; no está animado a ojo.

- **Motor:** cuatro cilindros en línea con orden de encendido 1-3-4-2, 16 válvulas que siguen a sus levas y colector con los cuatro tubos de la misma longitud.
- **Brida de 33 mm:** flujo compresible de verdad. La velocidad y la presión salen de las ecuaciones del estrangulamiento sónico.
- **Jaula:** barras calculadas por elementos finitos (854 nudos) para la torsión y para el impacto lateral. Los colores son la tensión que da ese cálculo; la deformación está exagerada para que se vea.
- **Caja secuencial:** seis pares de engranajes con su dentado. La palanca gira el barril, el barril mueve la horquilla y la horquilla, el anillo.
- **Diferenciales:** rampas, discos de fricción y satélites que trabajan cuando una rueda se adelanta a la otra.
- **Suspensión:** la geometría McPherson se resuelve en cada fotograma, en tres dimensiones. Los 275 mm de recorrido, la caída y la convergencia salen de ahí. La inclinación del amortiguador (17,7° hacia delante) está medida en dos fotos distintas, la del paso de rueda y la del vano motor, y las dos dan lo mismo.
- **Paso de rueda y freno:** la chapa, las guardas, el conducto de aire, la pinza, el disco ranurado, la campana y el latiguillo se modelaron con la foto al lado, pieza por pieza.
- **Aterrizaje:** el mismo salto con y sin amortiguación, para ver el rebote que se evita.
- **Aerodinámica:** túnel de viento propio (3,6 millones de celdas) con el coche recto y cruzado 18°, suelo en movimiento y ruedas girando. Las líneas de aire son el resultado, no un dibujo.

### Vídeo real y sonido

- **El vídeo aparece en 30 trozos** repartidos por el documental: tras el título, en los cambios de capítulo y al final. Cuando la voz nombra a Carlos Sainz y a Sébastien Ogier, sus nombres se leen sobre una toma limpia y acto seguido se ve la ventanilla del coche de Ogier.
- **Seis pausas con el coche solo**, a buen volumen y sin voz ni música. El resto del tiempo su sonido queda muy por debajo de la locución.
- **Siempre a velocidad real**, con su propio sonido clavado a la imagen.
- **La voz solo se corta en silencios reales.** No se pierde ninguna palabra.
- **Música nueva**, tranquila, en Fa sostenido menor. Una marimba grave toca un acorde de cuatro notas, una por cilindro, en el orden de encendido 1-3-4-2. Cada capítulo mueve ese motivo como la pieza que explica: dos ruedas a distinto ritmo en la transmisión, un rebote que se amortigua en la suspensión, un compás que se frena en los frenos.
- **La música está escrita sobre la imagen:** cada capítulo empieza en el primer tiempo de un compás.

## Qué se descartó

- **Las cifras de victorias por temporada**: el guion solo da el total.
- **Un horizonte de suelo cromado** bajo la batería: distraía.
- **Un título en 3D sobre fondo oscuro.** El logotipo se lee mejor en claro.
- **Entrar en el habitáculo de la foto al 3D.** Al revés se entiende mejor.
- **Hacer pasar la cámara por dentro del asiento** para llegar a las centralitas: daba fotogramas negros.
- **Un cálculo aerodinámico simplificado** (flujo potencial): no reproduce la estela ni el aire que entra de lado.
- **Una sola muestra de luz por píxel.** Era el doble de rápido, pero dejaba grano en el metal.

## Iteraciones

1. Motor de render: primera pieza de prueba, luz de estudio, cortes y cristal.
2. Carrocería ajustada a los planos. Se rehicieron faros, parrilla, aletas y alerón.
3. Piezas cotejadas una a una con las fotos. Se corrigieron el colector de admisión, la placa de cierre y las torretas, que tapaban la suspensión.
4. Neumáticos con la banda Michelin y comprobación con el plano de tres vistas.
5. Montaje completo en baja resolución y revisión de los 622 segundos.
6. Encuadres: varias cotas y rótulos se salían de los márgenes. Se movieron las cámaras y ahora las llamadas respetan el margen solas.
7. Revisión automática de todas las cámaras: apareció un giro brusco de 180° en la vista de convergencia y se corrigió.
8. Vídeo real: varios trozos dejaban demasiada carretera vacía entre pasada y pasada. Se eligieron otros momentos y se ajustaron los cortes.
9. Un fallo fino en la pared del túnel central. El generador de piezas se saltaba zonas muy inclinadas; se rehízo la malla y se separaron la batería y las centralitas de lo que las rodea.
10. Música: en la primera versión el bajo tapaba la marimba. Se reequilibró.
11. Rótulos y encuadres revisados cada segundo y medio en todo el vídeo. Se movieron los que caían sobre la carrocería blanca o sobre el metal, se corrigió una cota que medía desde un punto equivocado y se quitó el brillo excesivo del carbono de los asientos.
12. Comprobaciones con programa sobre el vídeo ya montado: sonido e imagen de cada trozo (0 ms de desfase), y búsqueda de saltos, parpadeos y fotogramas repetidos.
13. Lectura de los rótulos comprobada con programa: solapes, márgenes, tamaño mínimo y tiempo en pantalla. Se alargaron unos treinta.
14. Revisión de cada plano a calidad final. Se quitaron las rayas de algunos cortes, se afinaron 36 piezas y se corrigieron puntos claros en la chapa fina y un hueco en la pinza.
15. Esquina delantera rehecha: el amortiguador estaba vertical y en las fotos va inclinado. Cambiaron la torreta, la mangueta, la dirección y la estabilizadora, y se volvieron a calcular todos los planos donde aparecen.
16. Vano motor comparado con la foto a la misma escala: el panel del parabrisas tapaba las torretas y la cúpula del amortiguador era demasiado plana. Se rehicieron la cúpula, el mando rojo, la torreta, el ala que baja hacia delante y el tubo que va al cortafuegos.
17. Repaso segundo a segundo del montaje con las imágenes definitivas. Los puntos de las llamadas llevan ahora un disco de contraste para verse sobre cualquier fondo, el manómetro ya no toca el motor y la transición con zoom es continua.
18. Contraste de los textos medido con programa en todo el vídeo, contra lo que cada uno tiene detrás. Se oscureció la letra pequeña del estudio claro, y «Asfalto» espera ahora a que la rueda salga de cuadro.
19. Sentido de giro, medido en todas las piezas y planos. Aparecieron tres fallos que a simple vista no cantaban: en los planos con la suspensión completa las ruedas izquierdas giraban hacia atrás, el volante iba al lado contrario que las ruedas en el plano de la dirección y los álabes del turbo estaban curvados al revés que su voluta. Se corrigieron y se recalcularon 28 planos. De paso, la velocidad de giro se ajustó a los 15 radios de la llanta para que a 25 fotogramas por segundo no parezca pararse, las ruedas del despiece y del montaje se detienen al tocar el suelo y el corte del compresor sale limpio en la costura de la voluta.
20. Repaso de los 70 planos 3D a tamaño real, principio, medio y final de cada uno. La pinza monobloque salía seccionada desde el primer fotograma: ahora se ve entera hasta que la voz nombra los cuatro pistones. Se eliminó una rebaba punteada en la voluta del turbo, la matrícula ya no asoma como un cartel blanco en las radiografías, el aterrizaje quedó centrado y las barras del reparto de frenada dejan libre el disco.
21. Última pasada sobre el vídeo montado: los trece tramos nuevos, segundo a segundo, y otra vez los saltos y el contraste. «Cada milímetro» caía sobre el borde claro del turbo y se oscureció el fondo de ese rótulo.
22. Entrada más fluida, a petición del cliente. El título subía letra a letra y a 25 fotogramas por segundo se veía a tirones; ahora se descubre de una pasada, con el borde suave y al ritmo de la voz. El dibujo de fondo ya no se desliza y el logotipo entra con un fundido. Solo se volvieron a comprimir los primeros 20 segundos; el resto del vídeo es el mismo, bit a bit.

## Tiempo total

Unas 16 horas y media, del 25 de diciembre a las 15:30 al 26 a las 8:05 (hora peninsular). Después, un cuarto de hora más para suavizar la entrada. Al menos siete fueron cálculo de los planos 3D; el resto, modelado, montaje, música y revisión.

## Estructura del código

- `src/linea.js`: la línea de tiempo. De aquí salen los tiempos de la voz, el 3D, los rótulos y el sonido.
- `src/planos/`: los planos 3D, por capítulos.
- `src/montaje.js`: qué se ve en cada instante. `seek(t)` pinta cualquier fotograma sin depender del anterior.
- `src/rotulos.js` y `src/graficas.js`: textos, llamadas y gráficas.
- `motor/`: el trazador, el generador de piezas y el túnel de viento.
- `audio/`: música y efectos.
- `trailer/`: el tráiler vertical de 30 segundos (`polo-r-trailer.mp4`, 1080 × 1920). Reencuadra los planos 3D ya calculados del documental, sin imagen real. `linea.js` tiene los cortes, los encuadres y la voz; `montaje.js`, los subtítulos y la despedida; `sonido.mjs`, la música a 100 pulsaciones, los efectos y la mezcla. Se genera con `bash trailer/exporta.sh`.
- `scripts/`: render (`render3d.mjs`, `monta.sh`), mezcla (`mezcla.mjs`), exportación (`alta.sh`, `ligera.sh` y `empalma.sh`, que cambia solo el principio sin exportarlo todo), miniatura (`miniatura.mjs` calcula la imagen y `miniatura-texto.mjs` pone el texto) y comprobaciones (`sincronia.py` para el sonido, `saltos.py` para los cortes, `legible.mjs` y `contraste.mjs` para los rótulos, `ruedas.mjs` para el sentido de giro de todo lo que rueda, `agujeros.py` y `normales.py` para las piezas).
