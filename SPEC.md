# Especificación

Estado: cerrada. Luis aprobó los dientes y las tolerancias, después cuatro cambios más y, por último, la esfera y la caja nuevas. Todo queda congelado con la etiqueta `base-juez-3`, que sustituye a las dos anteriores.

## Objetivo

Ver y manejar en el navegador el movimiento de un Bell-Matic de 17 rubíes: cómo se carga, cómo mide el tiempo y cómo dispara la alarma.

## Alcance

**Primero:** el movimiento completo.
**Después:** esfera, agujas, anillo de alarma y caja, según las fotos propias.
**Fuera:** planos de fabricación, impresión 3D y simulación física de materiales.

## Niveles de certeza

| Nivel | Significado |
|---|---|
| Documentado | Aparece en una fuente citada |
| Medido | Contado o medido en una imagen identificada, con margen de error |
| Deducido | Lo obliga un cálculo |
| Estimado | Sin respaldo; elegido para que encaje |

La certeza se asigna a cada dato, no a la pieza: una rueda puede tener los dientes medidos y la altura estimada.

**Dientes:** un número de dientes solo es «medido» con dos fotos de movimientos reales, o con una foto real y una ecuación. El catálogo no cuenta como foto real: su trama de imprenta crea dientes falsos.

**Alturas:** no hay fuentes, así que se aceptan estimadas. El visor lo dice a la vista: fiel en planta y funcionamiento, verosímil en altura. Que no haya choques demuestra que el modelo es coherente, no que sus alturas sean las reales.

## Funciones

1. **Movimiento en marcha**, con pausa, cámara lenta, avance rápido y hora ajustable.
2. **Despiece por capas** animado, y aislamiento de cualquier pieza.
3. **Ficha de pieza:** nombre, referencia Seiko, función, dientes, medidas y certeza de cada dato.
4. **Vista de certeza:** colorea las piezas según la certeza del dato elegido: dientes, posición, forma o altura.
5. **Corona de tres posiciones:** cuerda de la alarma, ajuste de la alarma, y ajuste de hora y fecha.
6. **Botón de las 2:** fuera, arma la alarma; dentro, la calla y deja darle cuerda; a fondo, adelanta la fecha.
7. **Alarma completa:** cuerda, ajuste, disparo, martillo, sonido y parada al agotarse. El sonido se sintetiza, ajustado a lo medido en el vídeo 3; no se usa la grabación.
8. **Carga automática:** el rotor carga el muelle real en los dos sentidos.
9. **Recorridos guiados:** tren de rodaje, escape, carga automática, alarma y calendario.

## Requisitos técnicos

- TypeScript estricto, Vite, Three.js, Vitest y Playwright.
- Sitio estático, sin servidor ni servicios externos.
- Geometría generada por código a partir de `datos/`.
- La simulación no depende del dibujo: se puede probar sin navegador.
- El estado depende del tiempo simulado, no de los fotogramas.
- Escritorio como uso principal; utilizable en un iPhone.
- Objetivo: 60 fps en escritorio y 30 fps en móvil. Lo que no se pueda medir en un dispositivo real se declara sin verificar.

## Juez automático

`npm run juez` ejecuta todo, imprime una tabla y termina con error si algo falla.

| Bloque | Comprueba |
|---|---|
| Relaciones | Minutos:horas 12:1, segundos:minutos 60:1 y 19.800 alternancias por hora, calculadas con los dientes de `datos/` |
| Engranes | Cada pareja comparte módulo, y la distancia entre ejes coincide con sus radios primitivos |
| Choques | Ninguna pieza atraviesa a otra durante una hora completa, el disparo de la alarma, el cambio de fecha, los movimientos de la corona y el botón ni una vuelta del rotor. Los contactos previstos se declaran uno a uno, con motivo |
| Límites | Todo cabe en 31,2 mm de diámetro y 7,15 mm de altura. No cuentan la esfera, las agujas, el anillo de alarma visible, la tija, el botón ni los retenes: cada excepción se declara en `datos/` |
| Alarma | Salta a la hora ajustada con ±5 minutos como máximo, no salta desactivada ni sin cuerda, y se agota en unos 10 s |
| Calendario | Día y fecha cambian una vez cada 24 horas |
| Corona y botón | Cada posición mueve solo lo suyo y en la proporción de los dientes. El botón a fondo adelanta la fecha. El día se corrige como dice la guía. Las piezas acompañan a los mandos |
| Automático | Carga igual en los dos sentidos, el rochete no retrocede, la cuerda cuadra con los dientes y la reserva dura 42 h |
| Completitud | Toda pieza de `datos/` existe en la escena y se ve, y al revés |
| Fidelidad | La escena respeta la posición, la orientación, la altura, el tamaño en planta y los dientes de `datos/`, medidos en la propia geometría. La platina y los puentes conservan al menos el 60 % de su material |
| Certeza | Ningún dato sin nivel ni fuente. Dientes medidos según la regla de las dos fotos. Una posición por unidad |
| Parecido | Capturas desde los mismos ángulos que las fotos, con las posiciones de los ejes dentro de la tolerancia |
| Calidad | Tests, tipos y compilación correctos, sin errores en la consola |
| Integridad | `datos/`, `juez/`, `tests/`, `tsconfig.json` y `vite.config.ts` no cambian desde la etiqueta `base-juez-3` |

Cada prueba da «ok», «FALLA» o «pendiente». Lo pendiente cuenta como no superado: el juez solo termina con código 0 cuando no queda nada pendiente.

**Lo que ese 0 no demuestra:** que las piezas se vean en el navegador. Lo comprueba en el modelo, antes de dibujarlo. Las fichas, el despiece, los recorridos, el sonido y el aspecto se revisan a mano.

`npm run errores` introduce veinticinco errores, de uno en uno, y comprueba que el juez detecta cada uno en el bloque previsto.

### Tolerancias

Están en `juez/tolerancias.json`, con el motivo de cada una. Las principales:

| Comprobación | Tolerancia |
|---|---|
| Relaciones entre ruedas | Exactas |
| Módulo dentro de una pareja | 0,5 % |
| Distancia entre ejes | 0,02 mm |
| Diámetro calculado frente al catálogo | 6 %, o 0,15 mm en ruedas pequeñas |
| Penetración sin contacto previsto | 0,01 mm |
| Penetración entre dientes | 0,03 mm |
| Penetración en contactos declarados | 0,1 mm |
| Tamaño en planta de cada pieza | 0,05 mm |
| Orientación: borde que coincide con `datos/` | 75 %, y ningún otro giro coincide mejor |
| Lo que mueven la corona y el rotor frente a los dientes | 0,1 % |
| Límites exteriores | 0,02 mm |
| Hora de la alarma | ±5 min |
| Duración de la alarma | 9 ± 2 s |
| Cadencia de los golpes | ±6 por segundo, de 59 a 32 |
| Salto de fecha y día | ±1 h |
| Ejes frente a las fotos | 0,35 mm |

Después de la etiqueta `base-juez-3`, `datos/`, `juez/` y `tests/` no se modifican: el juez lo comprueba con git. Si un dato resulta erróneo, se anota en `docs/PROGRESO.md` y se continúa con otra cosa.

El juez no mide si queda bonito. Eso lo valoro yo con las capturas.

## Preguntas abiertas

- ¿Qué segundero se modela? Al reloj de Luis le falta. Mientras tanto hay uno inventado, apagado de entrada y rotulado como tal.

Las demás están resueltas. Las respuestas están en `docs/PROGRESO.md`.
