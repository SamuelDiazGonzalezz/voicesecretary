# La ingeniería detrás del Peugeot 206 WRC: cómo un coche corto dominó el Mundial

Documental 16:9, 1920 × 1080 a 25 fps, 8:36. Todo es código: un trazador de rayos propio para el 3D, Canvas 2D para la composición y los rótulos, y síntesis propia para la música y los efectos. No hay modelos de generación de imagen, vídeo ni audio, ni motores 3D de terceros.

## Cosas que conviene saber

- **El vídeo de Drive es de TELESPORT.** Lleva su logotipo arriba a la derecha y, al final, sus autores piden que no se vuelva a subir. Los dos logotipos se quitaron encuadrando por dentro, sin borrones ni parches, pero podrían reclamar el vídeo. Cada trozo se cambia por separado en `src/tramos.js`.
- **Hay dos coches en 3D, los dos de 2002.** El número 2 de Grönholm y Rautiainen, con ruedas de tierra, es el protagonista. El número 3 de los Panizzi, con ruedas de asfalto, aparece en las cotas, los frenos de asfalto y la aerodinámica, que es donde lo pide la voz.
- **La frase que quitaste del audio no está**: ni en la voz, ni en los rótulos, ni en las imágenes.
- **25 fotogramas por segundo**, la mitad justa de los 50 del vídeo de Drive: cada fotograma del montaje es uno del original y el movimiento queda limpio.
- **Los neumáticos llevan la publicidad Michelin**, la de las fotos.
- **Las únicas cifras en pantalla son las del guion.** Las curvas de potencia y de par llevan escrito «Curva esquemática»: solo son exactos los puntos que da la voz.
- **Las pegatinas traseras más pequeñas** no se leen en ninguna foto. Se dejaron fuera antes que inventarlas.

## Qué se decidió y por qué

### Imagen

- **Un trazador de rayos propio** (C++ e ISPC sobre Embree): sombras suaves, reflejos reales, cristal, desenfoque óptico y de movimiento, y cortes limpios por cualquier plano.
- **El coche sale del plano y de las fotos.** La carrocería se ajustó vista a vista hasta que la silueta coincidió. La prueba está en el propio vídeo: cuando la voz dice «esa decisión no se quedó en el papel», el dibujo a línea sale de la maqueta 3D, vista desde la misma cámara que la fotografía, y se funde con ella.
- **La decoración está dibujada por código**, letra a letra, midiendo sobre las fotos: la franja roja, el 206, los patrocinadores, las placas de cada rally y los nombres de las ventanillas.
- **Tres estudios.** Grafito para lo que ocurre por dentro, claro para las piezas sueltas y rojo para los momentos del coche entero. Los colores salen de la decoración: rojo, plata y blanco.
- **La pieza se enciende en rojo cuando la voz la nombra.** No hace falta buscarla.
- **Las caras cortadas van pintadas de rojo**, como en los motores seccionados de exposición.
- **Una sola transición con carácter:** la franja roja del lateral del coche cruza la pantalla y deja al otro lado el capítulo siguiente. Solo se usa en los cambios de capítulo.
- **La entrada:** el logotipo metálico aparece con un fundido y un único reflejo. El título, en dos líneas, se descubre de una pasada al ritmo de la voz.
- **Los nombres de Michel Nandan y Corrado Provera** van sobre un alzado del coche y no sobre la foto de un grupo, para no señalar a nadie en ella.
- **Las listas se suman.** Cuando la voz enumera, cada línea se queda en pantalla al entrar la siguiente, así da tiempo a leerlas.

### Ingeniería

Lo que se mueve se calcula; no está animado a ojo.

- **Motor XU:** cuatro cilindros en línea con orden de encendido 1-3-4-2, dieciséis válvulas que siguen a sus levas y dos árboles movidos por correa. Se monta pieza a pieza y se ve por dentro.
- **Inclinación hacia atrás:** el motor pasa de la vertical a su posición real en el vano, y el centro de gravedad baja con él.
- **Eje de guiñada:** el coche gira sobre su vertical con las masas en su sitio.
- **Brida de 34 mm:** el turbo se abre por la mitad y el aire se acelera en la garganta. El color marca la velocidad.
- **Anti-lag:** el recorrido completo, desde el pie que se levanta hasta la chispa retrasada, la mezcla que arde en el colector y la turbina al rojo.
- **Transmisión:** seis pares de engranajes con su dentado, embrague multidisco, caja longitudinal junto al motor transversal y tres diferenciales con discos que se aprietan con la presión que manda la centralita.
- **Diferencial mecánico de rampas**, el de la época posterior, montado y abierto para que se vea la diferencia.
- **La curva:** el coche sigue una trayectoria calculada; los diferenciales van sueltos en la entrada y se cierran al abrir gas.
- **Suspensión:** la geometría McPherson se resuelve en cada fotograma, en los dos ejes. El amortiguador se ve por dentro, con el aceite que pasa por el pistón y su depósito externo.
- **Frenos:** discos de 355 y de 300 mm a escala, pinza cortada por los pistones, aire del conducto y las dos bombas del repartidor moviéndose con el mando.
- **Rigidez:** la jaula se calculó como estructura. El color de cada tubo es su tensión real cuando el chasis se retuerce.
- **Aerodinámica:** las líneas de aire salen de un túnel de viento calculado con la forma del coche, recto y cruzado.
- **Distancia entre ejes:** los 18 milímetros que separan 2.468 de 2.486 se enseñan a su tamaño, acercándose a la rueda.

### Vídeo real y sonido

- **27 trozos del vídeo de Drive y 14 fotografías de la carpeta**, repartidos por todo el documental detrás de la voz. Los planos y las hojas de pegatinas sirvieron de referencia. El vídeo va siempre a su velocidad.
- **En las pausas de la voz se oye el coche.** El resto del tiempo su sonido queda muy por debajo.
- **La música es tranquila, sin percusión**, en Sol menor. La idea sale del coche, corto y ancho: un arpegio que empieza abierto y se va recogiendo hacia el centro. Cada capítulo la mueve como la pieza que se explica: cuatro notas en el orden de encendido, seis notas para las marchas, tres voces para los diferenciales, un golpe que se amortigua para la suspensión.
- **Cada efecto cae en el fotograma en que se mueve la pieza**, porque los tiempos salen del mismo código que la anima.

## Qué se descartó

- **Una berlina de otra marca como rival.** La comparación de longitud usa un volumen de arcilla sin marca: la voz dice «muchos rivales» y no nombra a ninguno.
- **Escala en los ejes de las curvas:** habría supuesto inventar datos.
- **Rótulos que se sustituían unos a otros** y duraban menos de medio segundo.
- **La toma de la rampa de salida**, por los carteles de otras marcas, y otra que acababa en un primer plano del público.
- **El nombre del fabricante en la pinza de freno:** no se lee en las fotos.
- **Los nombres de los dos ingenieros sobre fotos de personas sin identificar.**
- **Dos barras de nivel**, en el grado de bloqueo y en el reparto de frenada: parecían barras de progreso. El bloqueo se ve en los discos que se aprietan y el reparto, en una flecha de fuerza sobre cada bomba.

## Iteraciones

1. **Forma del coche.** Cada vista se superpuso al plano y a las fotos, se corrigió la carrocería y se volvió a comparar, hasta que la silueta cuadró en todas.
2. **Decoración.** Primero las franjas y los números, después cada patrocinador medido sobre su foto, y al final las dos versiones: tierra y asfalto.
3. **Los 67 planos 3D a media resolución.** Se revisaron uno a uno antes de lanzar el render final: encuadres, piezas que asomaban y momentos que no coincidían con la frase.
4. **Gases del anti-lag.** Atravesaban el metal de la culata. Se rehízo el recorrido por el conducto de escape real.
5. **Par en la transmisión.** Era un trazo rojo quieto que tapaba los palieres. Ahora son impulsos que avanzan desde la caja hasta las ruedas.
6. **Vídeo real.** Muchas tomas traían un filo negro del original en un lado. Se cerró un poco el encuadre y se sacaron las 27 otra vez.
7. **Rótulos.** Se apartaron de las piezas, se comprobó que ninguno pisa a otro y que todos se leen sobre su fondo, y las enumeraciones pasaron a sumarse.
8. **Trazador.** Con el render final en marcha se midió dónde se iba el tiempo y se aceleró sin cambiar la imagen: las transparencias se recorren de una vez y el filtrado tarda un tercio.
9. **Extremos sueltos.** Al ver los planos ya terminados había mangueras y cables que acababan en el aire. Se comprobaron todos los tubos del vídeo contra las piezas que tienen al lado y cada uno llega ahora a la suya: aceite y agua al bloque, bobinas e inyectores a su caja de conexiones, el aire del anti-lag al colector de escape. De paso se completaron el eje de los pedales, el anclaje del brazo trasero y los tubos bajos de la jaula.
10. **Encuadre del recorrido.** El giro completo de la rueda se cortaba por abajo. Se abrió el plano.
11. **Cambios de golpe.** Había piezas que aparecían, se iban o cambiaban de color en un solo fotograma: las ruedas al montar la carrocería, los paneles al desmontarla, los conductos de freno, los cables del motor, los tubos de la jaula y la barra estabilizadora. También un giro brusco de la cámara al mirar el coche a plomo y el aire caliente del capó, que asomaba de una vez. Ahora todo entra y sale en movimiento y el color cambia poco a poco. `scripts/golpes.mjs` lo comprueba en todos los planos sin renderizarlos.
12. **Últimos detalles del 3D.** Con todo renderizado aún quedaban tres fallos pequeños. Las bombillas del faro y el pie del alerón se veían rojos en el plano del morro, porque el motor los tomaba por un corte. El cristal de ese faro desaparecía de golpe. Y dos tornillos del diferencial quedaban flotando al retirar media carcasa. Se corrigieron en el motor y en las piezas y se repitieron esos planos.
13. **Repaso final del montaje.** Con el vídeo entero unido se movieron los últimos rótulos que rozaban una pieza o quedaban pegados al borde: la cota de longitud, los cuatro cilindros, las torretas, la barra estabilizadora, el intercooler, la refrigeración de aceite, la salida de aire caliente y la lista del resumen. Después se compararon 310 fotogramas del montaje con los que pinta el código, uno cada 1,6 segundos, y todos coinciden.

## Tiempo total

**10 horas y 50 minutos de trabajo.** Desde el encargo, a las 12:25 del 30 de diciembre de 2026, hasta la entrega, pasada la medianoche, con 50 minutos de parada por el límite de uso.

| Fase | Hora canaria |
| --- | --- |
| Material, voz, forma del coche y decoración | 12:25 – 14:08 |
| Piezas de ingeniería y los 67 planos 3D aprobados en borrador | 14:08 – 15:24 |
| Vídeo real, montaje, rótulos, gráficas, música y efectos | 15:28 – 17:00, con la parada de 15:41 a 16:31 |
| Render final del 3D, con las revisiones y correcciones a la vez | 17:00 – 23:30 |
| Montaje definitivo, repaso completo y exportación | 23:30 – 00:05 |

## Clips verticales

Seis clips de 9:16 (1080 × 1920, 25 fps, entre 72 y 87 segundos) con el formato del canal: el documental nítido en el centro, el mismo vídeo difuminado alrededor, título en recuadro blanco los cinco primeros segundos, subtítulos blancos y la imagen del cliente al final. Se montan con `scripts/make-reels.py`.

- **Seis y no más:** es lo que da el documental con clips de esa duración, cortados siempre al acabar una frase. Solo queda fuera el resumen final, de 17 segundos.
- **Los que empiezan en un cambio de capítulo** llevan los primeros fotogramas recalculados sin la transición (`scripts/clips-entrada.mjs`).
- **El difuminado se oscurece en las zonas claras.** Este documental tiene muchos fondos claros y los subtítulos blancos se perdían.
- **La portada es la misma imagen del final**, en `reels/portada.jpg`.
- **No están publicados ni programados.** Títulos y descripciones, en `reels/posts.json`. Cuando el cliente dé la fecha, se programan con `scripts/programa-clips.py`, uno cada 3 horas y con la hora de Canarias.

## Estructura del código

- `src/linea.js`: la línea de tiempo. De aquí salen los tiempos de la voz, el 3D, los rótulos y el sonido.
- `src/planos/`: los 67 planos 3D, por capítulos.
- `src/montaje.js`: qué se ve en cada instante. `seek(t)` pinta cualquier fotograma sin depender del anterior.
- `src/rotulos.js` y `src/graficas.js`: textos, llamadas, portada, curvas y cierre.
- `src/tramos.js`: los trozos del vídeo real, con su encuadre.
- `motor/`: el trazador, el generador de piezas y el túnel de viento.
- `audio/`: música y efectos.
- `vo/`: la voz y sus tiempos.
- `scripts/`: render, mezcla, exportación y comprobaciones.
- `reels/`: los seis clips verticales, con sus textos y su portada.

## Cómo volver a generarlo

Hace falta Linux con Node 22, Python 3 con NumPy y Pillow, ffmpeg y un compilador de C++. Todo se lanza desde esta carpeta.

1. `npm install`, `npm run sdk` y `npm run motor`: dependencias y motor.
2. `bash scripts/piezas.sh`, `node scripts/sdf-letras.mjs`, `node scripts/librea.mjs` y `python3 scripts/pinta.py`: piezas y decoración. El volumen de comparación sale de `python3 scripts/rival.py ../impreza-wrc/build/mallas build/mallas`, así que antes hay que generar las piezas de ese proyecto.
3. `motor/bin/tunel 0 3200 2400 build/aero/y0.bin`, lo mismo con `20` e `y20.bin`, y `node scripts/aero.mjs`: túnel de viento, recto y cruzado. `node scripts/plano-lineas.mjs` y `node scripts/plano-foto.mjs`: dibujos a línea.
4. `node scripts/clips.mjs <vídeo de Drive>`: los trozos del vídeo real.
5. `bash scripts/reparte.sh`: los 67 planos 3D. Se puede cortar y relanzar; sigue por donde iba.
6. `node audio/musica.mjs`, `node audio/efectos.mjs` y `node scripts/mezcla.mjs`: sonido.
7. `bash scripts/monta.sh`, `bash scripts/codifica.sh`, `bash scripts/entrega.sh` y `bash scripts/hoja.sh`: montaje, las dos calidades y la hoja de contactos.

Para ver un fotograma suelto: `node scripts/render.mjs --fotos 150,300 --dir out/ver`.
