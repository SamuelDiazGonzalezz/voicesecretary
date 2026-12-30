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
