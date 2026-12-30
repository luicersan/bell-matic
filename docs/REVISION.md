# Revisión

Fase 3, 29-12-2026, sobre el commit `1ad53f0`. La hizo un revisor que no participó en el proyecto. No se corrigió nada.

- **Comprobado:** se reprodujo, se midió o se lee directamente en el código o en la fuente.
- **Sospecha:** hay indicios, pero falta una prueba.

Los scripts y las capturas citados están en `trabajo/revision/`, fuera de git.

## Grave

### G1. La platina tapa los mecanismos de alarma y de corona

**Qué pasa.** Al quitar la platina de calendario del reloj real quedan a la vista el martillo, la estrella, el cerrojo, las palancas, los muelles y el tirete, en cajeados abiertos hacia la esfera (foto jpm22). En el visor están encerrados dentro de la platina, con metal macizo encima. Ese movimiento no se podría montar, y su cara de esfera no se parece a la foto.

**Causa.** La platina es un disco macizo de 1,5 a 3,6 mm (`PLATINA` en `datos/piezas.json`). `src/vaciado.ts` solo le quita el volumen de cada pieza más su holgura, sin abrir el hueco hasta la superficie.

**Prueba.** `tapa.ts` lanza rayos desde la esfera:

| Pieza | Superficie tapada | Metal encima |
|---|---|---|
| Martillo 936805 | 100 % | 0,60 mm |
| Rueda de alarma 254805 | 96 % | 0,75 mm |
| Palanca de desconexión 945805 | 94 % | 0,42 mm |
| Palanca de ajuste 943805 | 94 % | 0,30 mm |
| Muelle del tirete 388805 | 97 % | 0,46 mm |
| Tirete 383805 | 85 % | 0,84 mm |
| Báscula deslizante 384805 | 100 % | 0,99 mm |

Se ve en `cap/sincal.png` (Vista, sin esfera, sin calendario y sin minutería) frente a `r-jpm22.jpg`. No es solo cuestión de alturas estimadas: contradice la foto. El juez no lo detecta porque la pieza no choca con la platina, y a esta le queda el 76 % del material.

**Estado:** comprobado.

### G2. El juez no prueba la corona, el automático ni casi nada del visor

**Qué pasa.** `SPEC.md` dice que el juez solo termina con 0 «cuando todo está construido». No es así. Solo consulta las funciones `alarma` y `calendario` (`juez/funciones.ts:19` y `:50`). Nadie mira `corona`, `automatico`, `girarCorona`, `girarRotor`, la cuerda, el despiece, las fichas, la vista de certeza, el sonido ni los recorridos.

**Prueba.** `juez1.ts` sustituye la simulación por otra en la que corona, giro de corona y rotor no hacen nada, la cuerda vale siempre 0 y esas funciones no se declaran. Resultado: **30 pruebas, ningún fallo y nada pendiente** en Relaciones, Alarma, Calendario, Completitud, Fidelidad, Límites y Certeza. Los bloques Choques, Parecido, Calidad e Integridad no se ejecutaron con ese cambio; por código, no llaman a esas funciones. `tests/` sí prueba corona y rotor, pero no está protegido (ver M10).

**Consecuencia.** El 47/47 no demuestra que estén las nueve funciones de `SPEC.md`.

**Estado:** comprobado en los bloques citados.

### G3. El día no se puede corregir como dice la guía, y el calendario retrocede

**Qué pasa.** La guía (pág. 3, 4-4) dice: «Day setting can be performed by alternating the hands between 9:30 P.M. to 1:00 A.M.». En la simulación, ese vaivén no adelanta el día: cada retroceso deshace el avance.

**Prueba.** `sim2.ts`, corona en 3.ª, cuatro vaivenes: 21:30 → día 2; 1:15 → día 3; 21:30 → día 2; 1:15 → día 3… En el reloj real avanzaría un día cada vez.

**Causa.** El disco es una función directa de la hora (`src/simulacion.ts`, `dF` y `dD` en `estado`). `PROGRESO.md` lo da por «no comprobado», pero la guía lo aclara para el día. Para la fecha, la guía describe un dedo libre en un sentido («one-side free mechanism of the date finger»), lo que hace muy improbable que retroceda.

**Consecuencia.** En el visor no hay forma rápida de poner el día de la semana.

**Estado:** comprobado para el día; para la fecha, sospecha fundada.

### G4. La forma estimada de todas las piezas no se dice en ningún sitio

**Qué pasa.** Las 128 piezas tienen `formaCuerpos` «estimado», y 105 tienen el `giro` «estimado». El visor no muestra ninguno de los dos datos. La vista de certeza por «Planta» usa solo la posición del eje (`src/aspecto.ts:77`).

**Prueba.** En `cap/planta.png`, el rotor y la platina salen en azul, «Lo dice Seiko o una fuente técnica», cuando lo documentado es que están en el centro. `grep formaCuerpos src/` solo encuentra la declaración del tipo. Tampoco se muestra la certeza de las posturas de las palancas (10 de 13, estimadas).

Además, el pie afirma: «Planta y funcionamiento, fieles al original». Con G1, G3 y las formas estimadas, es más de lo que se puede sostener.

**Estado:** comprobado.

## Medio

### M1. La rueda de sierra no tiene dientes

La 505690 se dibuja como un disco liso de 3,1 mm de radio. Su ficha dice «Rueda de dientes de sierra» y «100 ± 30», y el recorrido explica que los ganchos la empujan y tiran de ella. En pantalla, los ganchos rozan un disco liso: el mecanismo parece funcionar sin hacerlo. Prueba: `cap/p-505690.png` y `sierra.ts`. El juez no lo ve porque solo cuenta dientes en cuerpos de tipo `engrane` (`juez/escena.ts:131`). **Comprobado.**

### M2. Metales que contradicen las fotos

- La rueda de corona de alarma, su intermedia, la intermedia de ajuste 954805 y la rueda de horas se ven doradas. En jpm12, jpm22 y b7021-20 (esta, de 17 rubíes) son grises.
- El aro del volante es gris acero. En jpm12, b7021-08 y b7021-20 es dorado.

El metal lo decide una regla en el código (`metal()` en `src/formas.ts`), sin dato, fuente ni certeza en `datos/`. Prueba: `cap/sinrotor.png` y `cap/sincal.png` frente a `r-b22.jpg`, `r-jpm12.jpg` y `r-jpm22.jpg`. **Comprobado.**

### M3. Frases falsas o sin fuente en los recorridos

Todas en `src/recorridos.ts`:

| Línea | Dice | Problema |
|---|---|---|
| 41 | «la rueda de horas baja una décima de milímetro» | La guía (pág. 5) y `FUENTES.md` dicen que **sube**, y la guía (pág. 8) avisa de que la aguja horaria queda más alta. El modelo también la mueve hacia la esfera. La décima es un valor estimado (`disparo.subida`) contado como un hecho |
| 46 | «Tres ruedas intermedias» | Son **dos**: 820805 y 817805 (guía, fig. 7, y `engranes.json`) |
| 26 | El escape es «la única que no gira seguida» | Todo el tren avanza a saltos. En la propia simulación, las cinco ruedas están paradas el 65 % del tiempo (`sim2.ts`) |
| 30 | «Va y viene […] 19.800 veces por hora» | Son 19.800 alternancias: 9.900 idas y vueltas |
| 47 | «Desde las diez y media» | Sale de una curva calculada con formas estimadas (22:28), y se cuenta como un dato |

**Comprobado.**

### M4. «Fijado por los engranes» en piezas que no engranan

`src/ficha.ts:21` escribe ese texto siempre que la posición no tiene margen. Sale en el rotor (`cap/p-500808.png`) y en tres muelles de posición inventada: 811720, 875400 y 385610 (`estimado`, fuente `criterio`). **Comprobado** el rotor en pantalla; los muelles, por datos y código.

### M5. La alarma gasta cuerda en silencio al mover la corona

`girarCorona` llama a `calla()` en cada fotograma mientras suena, y `calla()` redondea hacia abajo. Se pierde casi un golpe de cuerda por fotograma, pero el contador no sube y no hay sonido.

- Suena, corona en 3.ª y giro mínimo durante 1 s: la cuerda baja del 86 al 71 % y los golpes siguen en 57.
- Lo mismo en 2.ª durante 5 s: del 86 al 13 %, también con 57 golpes.
- Al pasar las agujas por la hora de la alarma a ritmo normal: suena en 17 fotogramas, gasta un 4 % y da 0 golpes.
- Si un solo giro salta más de 10 minutos, no se entera de que ha pasado por la hora.

Prueba: `sim1.ts`, casos 1 a 4. **Comprobado.**

### M6. A × 60 y × 600 la alarma pasa sin que se note

Los nueve segundos de timbre duran 0,15 s a × 60 y 0,015 s a × 600. No hay sonido por encima de la velocidad real (`src/main.ts:178`) ni ningún aviso. A × 600 y con la alarma a las 6:00, la cabecera pasó de «alarma armada» a nada, sin mostrar «sonando» (`ui.ts rapida`). **Comprobado** a × 600; a × 60, por cálculo.

### M7. La caja no se parece a la foto, y el botón de las 2 queda dentro

- El botón va de 19,2 a 20,8 mm del centro, pero en su dirección la caja llega a 21,09 mm (`caja.ts`). No se ve en `cap/caja.png`; en `reloj-frontal.jpeg` sobresale con claridad.
- La caja es un óvalo sin asas. En la foto tiene cuatro asas marcadas.

**Comprobado.**

### M8. Los recorridos no dejan oír ni parar, y cambian el reloj

- Durante un recorrido se ocultan los paneles. En «El timbre» no hay forma de activar el sonido, ni de pausar en ningún paso.
- Al salir no se restaura el estado: se entró en pausa a las 10:08 y se salió en marcha a las 7:59, con la alarma armada y con cuerda.
- Cada visita a «Corregir la fecha» suma un día.
- En «El botón de las 2», si se tardan más de 9 s en llegar, ya no suena nada que callar.

Prueba: `ui.ts recorrido`; el último punto, por lectura. **Comprobado.**

### M9. En un iPhone apaisado, el panel tapa el modelo

Con 750 × 342 px se aplica el diseño estrecho: el panel ocupa todo el ancho y 270 px de alto. Solo asoma una franja del movimiento, así que no se ve el efecto de los mandos. Prueba: `cap/apaisado.png`. **Comprobado** en Chrome emulando un iPhone 13.

### M10. Otros agujeros del juez

- **La orientación no se comprueba.** Con el rotor girado 180°, el muelle de encaje 90° o la raqueta 25°, no falla nada en Fidelidad, Límites ni Choques (`juez2.ts`, un instante por barrido). Un muelle o un retén girados sí chocan. **Comprobado.**
- **La visibilidad no se comprueba.** Con el rotor, el disco de fecha y el anillo invisibles, Completitud y Fidelidad aprueban (`juez1.ts`). **Comprobado.**
- **`tests/`, `package.json` y `vite.config.ts` no están vigilados** por Integridad (`juez/navegador.ts`, función `integridad`). Vaciar una prueba deja «Tests: todos pasan». **Comprobado** por código.
- **La geometría que se juzga no es la que se ve.** El juez mide la que construye en Node; el navegador carga `modelo.bin`. La única prueba del paquete usa una caja de ejemplo (`tests/paquete.test.ts`). **Comprobado** por código; no se comparó una con otra, así que no consta ninguna diferencia real.
- **Parecido se fía del visor:** las posiciones se las da `window.bellmatic.ejes()`, no la imagen. **Comprobado** por código.
- **La consola se vigila unos segundos**, sin abrir paneles ni recorridos. **Comprobado** por código.

### M11. Cifras del automático estimadas y sin rotular

- «En la muñeca», la cuerda pasa de 0 a 42 h en **579 s**, menos de diez minutos (`sim1.ts`, caso 12). Sale de un vaivén y una carga por vuelta estimados, y la interfaz no lo dice.
- La carga por vuelta (0,0033) no coincide con la que dan la excéntrica, la rueda de sierra y los dientes del propio modelo: 0,0030.
- La guía (pág. 13) pide «8 or more» vueltas del rochete para la carga completa. El modelo la completa con unas 5,5.

**Comprobado.**

### M12. Datos personales si se publica

- El JavaScript publicado contiene «Vídeo 3 de Luis» (`datos/fuentes.json:28`). Ninguna ficha lo muestra, porque ninguna pieza cita esa fuente, pero está en el archivo público.
- Si se publica el repositorio, todos los commits llevan un correo personal. (Aquí se avisaba también del número de serie; ya no está.)

**Comprobado.** Publicar solo `dist/` evita lo segundo.

## Leve

1. **Medidas sueltas en el código**, contra la regla de `CLAUDE.md`. **Comprobado:**
   - `src/exterior.ts`: agujero central de 0,95 mm, cubos de las agujas, radios de esquina, barra de la ventana, marcas de minuto, biseles, grosores de la caja y estrías de la corona.
   - `src/aspecto.ts:56`: 5 vueltas del muelle real, cuando los dientes dan 6.
   - `src/mecanismos.ts`: tramo de empuje de 60°.
   - `src/simulacion.ts`: el martillo se suelta a media rampa.
   - `src/sonido.ts`: pesos, caídas y tictac de 4.200 Hz.
2. **El tictac es inventado y no se avisa.** Además, `src/sonido.ts:3` dice que el reparto es «de oído», y `PROGRESO.md` que se hizo sin poder oírlo. **Comprobado.**
3. **La aguja horaria atraviesa el marco de la ventana** hacia las 3: comparten de 0,85 a 0,95 mm de altura (`datos/exterior.json`). **Comprobado** por datos; apenas se nota.
4. **Faltan grabados y rótulos:** «17 JEWELS» en el rotor, que según su ficha es lo que lo distingue; «F S» y la escala del puente del volante; y el símbolo bajo «17 JEWELS» en la esfera. **Comprobado** frente a las fotos y el catálogo.
5. **El pasador del día empieza a empujar a las 23:36.** La guía sitúa la maniobra desde las 21:30, así que quizá debería hacerlo antes. **Sospecha.**
6. **El pitón sigue sin dibujarse**, aunque la pieza se llama «Volante completo con pitón». Solo se dice en una sección antigua de `PROGRESO.md`, no en «Límites conocidos». **Comprobado** en datos.
7. **Accesibilidad:**
   - La hora es un `<output>`, que los lectores de pantalla tratan como región viva: pueden anunciarla cada segundo. **Sospecha**, sin probar con un lector.
   - Con el teclado, la flecha izquierda desde «Fuera» salta a «A fondo» y cambia la fecha. **Comprobado.**
   - La cámara no se puede girar con el teclado; solo elegir tres vistas. **Comprobado** por código.
8. **Asoma el número vecino** en la ventana de fecha, sobre el «1» (`cap/tres.png`, `cap/caja.png`). En la foto no ocurre. **Comprobado.**
9. **El choque de 0,05 mm** entre la rueda de alarma y su intermedia al dar cuerda, ya documentado, sigue ahí. **Comprobado** con `barridos.ts`.

## Comprobado y correcto

- **Alarma:** salta a las 12, a las 0 y a medianoche; no se repite sin cuerda; el botón la calla y conserva la cuerda; suena aunque la marcha esté parada, si ya estaba en su hora. Un avance de un mes de golpe no la rompe.
- **Hora y calendario:** funcionan con tiempo negativo, el paso del 31 al 1 y la corrección de fecha a las 23:30. La fecha y el día de los discos coinciden con los de la cabecera al arrancar.
- **Corona y botón:** solo se da cuerda a la alarma con el botón dentro. Cambiar de posición no mueve la hora ni la alarma (prueba existente en `tests/`).
- **Automático:** carga en los dos sentidos.
- **Piezas:** todas las referencias del modelo aparecen en la guía, salvo las ocho con nombre propio, declaradas como tales. En la lista de 17 rubíes no se vio ninguna que falte; se comparó a ojo sobre el texto reconocido.
- **Tests:** los 21 de `npx vitest run` pasan.
- **Barridos:** ningún choque nuevo en rotor, botón, corona, alarma y calendario.
- **Publicación:** en git no hay ni ha habido imágenes, vídeos ni PDF; de `referencias/` solo están los `.gitkeep`. `dist/` tiene cuatro archivos, con rutas relativas y sin rutas del equipo.
- **Red:** el sitio no pide nada fuera de su servidor.
- **Móvil en vertical:** paneles, fichas y recorridos caben y se leen (`cap/m-*.png`).

## Sin comprobar

- El sonido: no se puede oír.
- Rendimiento y manejo en un iPhone real, y Safari o Firefox.
- Lectores de pantalla.
- Alturas reales: no hay fuentes.
- El juez completo no se repitió, por indicación. Se leyó el registro de la última pasada (47 bien). Tampoco se ejecutó `npm run errores`.
- Las formas se compararon a ojo con unas diez fotos, no pieza a pieza. Los vídeos no se revisaron.
- Derechos sobre los contornos, sacados del catálogo de Seiko, y avisos de licencia de las bibliotecas en `dist/`.
