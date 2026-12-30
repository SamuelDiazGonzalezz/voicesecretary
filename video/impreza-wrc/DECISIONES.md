# La ingeniería detrás del Subaru Impreza rally: pieza por pieza

Documental 16:9, 1920 × 1080 a 24 fps, 10:50. Todo es código: un trazador de rayos propio para el 3D, Canvas 2D para la composición y los rótulos, y síntesis propia para la música y los efectos. No hay modelos de generación de imagen, vídeo ni audio, ni motores 3D de terceros.

## Cosas que conviene saber

- **El coche en 3D es el Impreza WRC de dos puertas**, el de los planos y las fotos, con la decoración azul y amarilla del Rally de Portugal. El del vídeo real es el Impreza 555 de cuatro puertas, del Grupo A: es la misma generación del modelo, pero unos cinco años anterior, y así se ve en pantalla.
- **24 fotogramas por segundo**, los mismos del vídeo del cliente. Cada fotograma suyo es uno del montaje, así que se mueve igual que en el original.
- **Los neumáticos llevan la publicidad Pirelli**, la de la época.
- **La marca de agua** solo aparece en los últimos veinte segundos del vídeo, abajo. Se quitó encuadrando por encima, sin borrones ni parches.
- **Las únicas cifras en pantalla son las del guion.** Las curvas de par y potencia, de presión de soplado y de temperatura no llevan números porque el guion no los da.
- **Una de las imágenes** (la caja de cambios seccionada) solo se usó como referencia: es demasiado pequeña para verse a pantalla completa.

## Qué se decidió y por qué

### Imagen

- **Un trazador de rayos propio** (C++ e ISPC sobre Embree): sombras suaves, reflejos reales, cristal, agua con refracción, desenfoque óptico y de movimiento, y cortes limpios por cualquier plano.
- **El coche sale de los planos y de las fotos.** La carrocería se ajustó vista a vista hasta que la silueta coincidió. En el cierre hay una vista lateral exacta para comprobarlo.
- **Tres estudios.** Grafito para lo que ocurre por dentro, claro para las piezas sueltas y azul Subaru para las comparaciones y las vistas desde arriba. Los colores salen de la decoración del coche: azul y amarillo pálido.
- **La pieza se enciende en amarillo cuando la voz la nombra.** No hace falta buscarla.
- **Las caras cortadas van pintadas de amarillo**, como en los motores seccionados de exposición. Cuando el amarillo señala otra cosa, el corte se deja en metal.
- **Una sola transición con carácter:** una arista amarilla cruza la pantalla como un plano de sección y deja al otro lado el capítulo siguiente. Solo se usa en los cambios de capítulo.
- **La entrada:** el logotipo metálico aparece con un fundido y un único reflejo. El título, en dos líneas, se descubre de una pasada al ritmo de la voz.
- **Los nombres de David Richards y David Lapworth** van sobre el plano del coche y no sobre la foto del equipo, para no señalar a nadie en ella.
- **Un mensaje por plano.** Un titular o una llamada, con las palabras que dice la voz y en ese momento.

### Ingeniería

Lo que se mueve se calcula; no está animado a ojo.

- **Motor bóxer:** los pistones enfrentados hacen siempre el movimiento contrario, con orden de encendido 1-3-2-4 y las válvulas siguiendo a sus levas.
- **Colectores desiguales:** los cuatro tubos miden 0,53, 0,91, 0,41 y 1,01 metros en el modelo. Los pulsos del gorgoteo que se ven y se oyen salen de esas longitudes.
- **Brida de 34 mm:** el aire se acelera en la garganta hasta que el flujo se estrangula, y el color marca la velocidad.
- **Anti-lag:** el recorrido completo, desde la mariposa que se cierra hasta la combustión en el escape y la turbina que no deja de girar.
- **Inyección de agua:** depósitos, bomba, línea y boquillas en su sitio. Las gotas refractan la luz y se evaporan sobre el intercooler.
- **Caja secuencial y diferenciales:** seis pares de engranajes con su dentado, palanca hidráulica y tres diferenciales con discos de fricción que se aprietan con la presión de la centralita.
- **La curva:** el coche sigue una trayectoria calculada, y los diferenciales se abren y se bloquean en cada fase tal como lo cuenta la voz.
- **Suspensión:** la geometría McPherson se resuelve en cada fotograma, en los dos ejes. El amortiguador se ve por dentro, con su depósito y su tope hidráulico.
- **Frenos:** el disco de asfalto y el de tierra se comparan a escala, cada uno con su llanta.
- **Aerodinámica:** túnel de viento propio (3,6 millones de celdas) con el coche recto y cruzado, suelo en movimiento y ruedas girando. De ahí salen las líneas que rodean el coche. Las de detalle (alerón, toma del capó, radiadores) se trazaron siguiendo los huecos reales de cada pieza, para que se lean.

### Vídeo real y sonido

- **28 tomas del vídeo, 74 segundos**, repartidas por todo el documental. Seis veces la voz calla y se oye el coche solo; el resto del tiempo su sonido queda muy por debajo.
- **Siempre a velocidad real y con su propio sonido.** El desfase entre imagen y sonido, medido en las 28, no pasa de 0,1 milésimas de segundo.
- **La voz solo se corta en silencios reales.** No se pierde ninguna palabra.
- **Música nueva**, tranquila, en Si menor. Dos vibráfonos hacen siempre el movimiento contrario, como dos pistones enfrentados. Cada capítulo mueve esa idea como la pieza que explica: pulsos desiguales en el anti-lag, gotas en el agua, seis notas que suben en la caja, tres voces a tres velocidades en los diferenciales.
- **Los efectos son pocos y discretos**, cada uno en el fotograma en que la pieza se mueve.

## Qué se descartó

- **Barras de nivel** para el grado de bloqueo, la caída de los gases, la longitud de los colectores y el peso mínimo: parecían barras de progreso. En su lugar hay flechas, trazos sobre la propia pieza y una suma escrita.
- **Cinco nombres en el despiece.** Con cuatro, cada línea llega a su pieza sin cruzarse con otra.
- **Palabras que se sustituían unas a otras** («tierra rota», «barro», «nieve», «asfalto»). Duraban menos de medio segundo; ahora se acumulan.
- **Una toma en la que el coche se iba** y dejaba más de un segundo de carretera vacía.
- **Poner números en las curvas**: habrían sido inventados.

## Iteraciones

1. Voz alineada palabra a palabra y material clasificado: fotos, planos y vídeo.
2. Carrocería ajustada a los planos y a las fotos: faros, parrilla, tomas del capó, alerón y decoración.
3. Piezas cotejadas con las fotos del cliente: motor, vano, amortiguador, paso de rueda, volante, puesto de conducción y monocasco desnudo.
4. Vano motor comparado con la foto a la misma escala, para pasar de una al otro sin salto.
5. Montaje completo en baja resolución y revisión de los 650 segundos.
6. Agua rehecha: las gotas eran bolas opacas; ahora son agua, con refracción.
7. Consola y mandos rehechos con la foto del puesto de conducción al lado.
8. Curvas y rótulos: la curva de temperatura cruza de verdad el umbral crítico y las cifras de los frenos dejan paso a la rueda.
9. Música y efectos: los niveles variaban demasiado de un capítulo a otro y se igualaron.
10. Sentido de giro medido con programa en todas las piezas. Los discos de freno iban al revés que su buje, y las coronas de los diferenciales, al revés que las ruedas. Se corrigieron y se recalcularon los planos afectados.
11. Primera secuencia real: se añadió el coche cruzado en la horquilla y el encuadre lo acompaña, para que no se salga nunca de cuadro.
12. Lectura de los rótulos comprobada con programa: tiempo en pantalla, márgenes, solapes y contraste con lo que tienen detrás. Se alargaron unos treinta.
13. Revisión con programa, cuadro a cuadro, de cada plano terminado: saltos, parpadeos y cuadros negros. Salieron piezas que aparecían de golpe (ahora se funden), cuatro cuadros con un recuadro negro y una gota que desaparecía al chocar.
14. Diferenciales rehechos: las lengüetas de los discos no caían en sus ranuras y el pistón se salía de su cilindro. Ahora el recorrido del pistón es la suma de las holguras entre discos. Los tornillos tienen vástago y rosca, y en el corte se ven enteros, como manda el dibujo técnico.
15. Cortes limpios: donde dos piezas se tocan quedaban rendijas. Cada punto del plano de corte se asigna ahora a la pieza que lo contiene.
16. Coche cerrado revisado con todo lo interior pintado de colores vivos, para ver qué asoma. El conducto de los frenos atravesaba el paragolpes: ahora nace en la toma triangular, como en el coche. Las puertas y el portón llevan burlete de goma, y la chapa ya no se refleja en sí misma con los rótulos.
17. Toma del capó y respiradero del techo rehechos con el plano y la foto delante. La chapa se calculó con más detalle y las juntas entre paneles quedaron limpias. Las antenas dejaban una raya en el reflejo del capó: ahora se ven, pero no se reflejan.
18. Aire: las líneas acababan en rizos y el calor subía a través del motor. Ahora son pocas, ordenadas, y entran y salen por los huecos reales: parrilla, intercooler, radiador, conductos de carbono y rejillas del capó.
19. Gasolina y agua pulverizadas en abanico, translúcidas, saliendo de cada boquilla.
20. Amortiguador: el plano de corte sigue al eje de la columna cuando se inclina, y el aceite escapa por la holgura del tope hidráulico, no a través de la pared.
21. Trenes: los semiejes llegan a su cubo, los brazos traseros nacen en las orejas de la cuna y la pedalera mueve de verdad la mariposa, con su balancín y su cable.
22. Cables y tubos: un programa mide si alguno atraviesa otra pieza y busca el paso libre más corto. El tubo de carga cruzaba el conducto de carbono y los manguitos, la distribución; se trazaron de nuevo.
23. Grupo hidráulico de los diferenciales rehecho: los cables acababan en el aire y el acumulador se metía en el bloque. Ahora va montado sobre su placa, con conectores, racores y la bomba de engranajes a la vista.
24. Último repaso de rótulos sobre la imagen definitiva: la cifra del ángulo interrumpe su arco, como en un plano acotado; los de la curva pasan al interior del trazado para no cruzar las líneas; la longitud de los colectores se dibuja sobre los propios tubos, y todos entran más rápido para que se lean más tiempo.
25. Repaso de las piezas ya montadas en el coche. En la presentación se ven los frenos, la suspensión y el interior por detrás de las llantas y de los cristales. La carcasa de la caja se vuelve cristal, con sus tornillos, y deja a la vista los tres diferenciales. En el bóxer abierto, los tornillos se cortan con su tapa. En el despiece, la cola del escape sigue a su tubo. El suelo cubre el diferencial trasero y los depósitos de agua van a los lados del túnel.
26. Última pasada con los planos ya calculados. El pistón que aprieta los discos va fijo a la carcasa y se separa deslizando por su eje: antes giraba con el diferencial, cosa imposible con un tubo de aceite conectado. El coche sale completo, con cristales, asientos y jaula, también en los planos del motor y de los radiadores. El salpicadero ya no asoma por el cortafuegos. La marca del vértice, que quedaba cortada por el borde, se ve entera junto a la rueda. El canto de los pasos de rueda salía desflecado y ahora es limpio, y los círculos de agarre del suelo avanzan con el coche en vez de quedarse atrás.
27. Repaso a tamaño completo de todos los planos mecánicos. Al abrirse la carcasa trasera, el piñón del diferencial terminaba en el aire: ahora lleva su eje, dos rodamientos de rodillos cónicos y la brida atornillada a la junta del árbol. Al encenderse los tres diferenciales, el central quedaba escondido en la carcasa trasera de la caja, que ahora también se retira. En el plano de la fibra, los intermitentes salían moteados porque había dos copias de cada tulipa en el mismo sitio, y ahora va una sola; además, la última pegatina desaparece con la pintura, como las demás. Y el plano a línea del principio empieza a dibujarse con el corte, sin el instante de pantalla vacía que tenía.

## Tráiler vertical de 30 segundos

- **Formato.** 1080×1920, 24 fotogramas por segundo, 30 segundos justos. Está en `trailer/impreza-wrc-trailer.mp4`.
- **Imagen.** Solo mecánica en 3D, como se pidió para el tráiler del Polo R. Aprovecha los planos del documental: las secciones vistas de frente o desde arriba se giran 90 grados y llenan la pantalla del móvil, y el resto se encuadra en vertical. Seis planos se han vuelto a calcular en vertical, con la misma escena, porque el recorte les quitaba nitidez o les cortaba el fondo: la brida, la gota, las toberas, los tres diferenciales, el coche en la curva y el despiece. El plano final es nuevo: el coche despiezado se monta al compás de la música y enciende los faros.
- **Ritmo.** 96 pulsaciones por minuto: todos los cortes caen en un tiempo, y las seis marchas entran en seis golpes iguales.
- **Sonido.** La idea musical del documental, dos vibráfonos que hacen siempre el movimiento contrario, más viva y con cuerda pulsada. Lo único grabado, además de la voz, es el motor del coche, que sale del vídeo del cliente y suena muy bajo al principio y en la curva.
- **Cierre.** El logotipo metálico, el coche y las dos frases del guion, cada una cuando se dice. Las tres líneas miden lo mismo que el logotipo.
- **Cómo se genera.** `node scripts/render3d.mjs trFinal v_brida v_gota v_rocia v_trio v_rota v_despiece --extra trailer/planos.js` calcula los planos propios y `bash trailer/exporta.sh` hace el resto.

## Clips verticales

Ocho clips de 9:16 (1080 × 1920, 24 fps, entre 72 y 90 segundos) con el formato del canal: el documental nítido en el centro, el mismo vídeo difuminado alrededor, título en recuadro blanco los cinco primeros segundos, subtítulos blancos y la imagen del cliente al final. Se montan con `scripts/make-reels.py`.

- **Cada corte cae al acabar una frase y en un cambio de plano.** Ninguna palabra queda a medias.
- **Ninguno pasa de 90 segundos**, el tope de los Reels de Facebook cuando se publican por API.
- **El primero arranca en el motor**, sin el logotipo, para que la primera imagen ya enseñe algo.
- **Los que empiezan en un cambio de capítulo** llevan los primeros fotogramas recalculados sin la transición (`scripts/clips-entrada.mjs`): no asoma el capítulo anterior.
- **Un respiro antes de la primera palabra** y ningún fotograma negro al empezar, porque las redes lo usan a veces de vista previa.
- **Los subtítulos salen de la voz alineada**, de una a tres palabras. No cruzan una coma ni una pausa, y no acaban en artículo o preposición si cabe en el siguiente.
- **La imagen final suena con la música del logotipo** del propio documental, muy por debajo de la voz.
- **La portada es la misma imagen**, en `reels/portada.jpg`.
- **La publicación** se hace con `scripts/programa-clips.py`, uno cada 3 horas y con la hora de Canarias. YouTube y TikTok salieron desde el 29 de diciembre a las 15:00, y Facebook, cuando avisó el cliente, desde el 30 a las 11:45. Los identificadores están en `reels/scheduled.json`.

## Tiempo total

Unas 18 horas de trabajo, entre las 20:15 del 26 de diciembre y las 20:40 del 27 (hora de Madrid), sin contar algo más de seis horas de parada. El cálculo de los 12.516 fotogramas en 3D ocupó unas doce de esas horas, a la vez que se diseñaba, se revisaba y se montaba.

## Estructura del código

- `src/linea.js`: la línea de tiempo. De aquí salen los tiempos de la voz, el 3D, los rótulos y el sonido.
- `src/planos/`: los 110 planos 3D, por capítulos.
- `src/montaje.js`: qué se ve en cada instante. `seek(t)` pinta cualquier fotograma sin depender del anterior.
- `src/rotulos.js` y `src/graficas.js`: textos, llamadas, portada, curvas y cierre.
- `src/tramos.js`: los trozos del vídeo real, con su encuadre.
- `motor/`: el trazador, el generador de piezas y el túnel de viento.
- `audio/`: música y efectos.
- `vo/`: la voz y sus tiempos.
- `scripts/`: render (`render3d.mjs`, `funde.py`, `reparte.sh`, `monta.sh`), mezcla (`mezcla.mjs`), exportación (`codifica.sh`, `entrega.sh`) y comprobaciones (`sincronia.py` para el sonido, `sueltos.py`, `negros.py`, `saltos.py` y `cortes.py` para la imagen, `legible.mjs` y `contraste.mjs` para los rótulos, `ruedas.mjs` para el sentido de giro).
- `reels/`: los ocho clips verticales, con sus textos (`posts.json`) y su portada.

## Cómo volver a generarlo

En Linux, con Node 22, Python 3 con NumPy, FFmpeg, Chromium y un procesador con AVX-512. Desde la carpeta del proyecto:

1. `npm install`, `npm run sdk` y `npm run motor` preparan el trazador y el generador de piezas.
2. `motor/bin/piezas build/mallas/` crea las piezas. `node scripts/sdf-letras.mjs` y `node scripts/librea.mjs` dibujan los rótulos y la decoración del coche, y `node scripts/plano-lineas.mjs`, sus alzados a línea.
3. `node scripts/clips.mjs` saca los trozos del vídeo del cliente, que va en `assets/clip/videosubaru.mp4`.
4. `bash scripts/reparte.sh` calcula el 3D, `bash scripts/monta.sh` monta la imagen y `node scripts/mezcla.mjs` hace el sonido.
5. `bash scripts/codifica.sh` codifica los tramos en las dos calidades y `bash scripts/entrega.sh` los une y les pone el sonido.

El cálculo del 3D y el montaje se pueden cortar y relanzar: siguen donde lo dejaron.
