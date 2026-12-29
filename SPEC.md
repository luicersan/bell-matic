# Especificación

Estado: borrador. Se cierra al terminar la fase 1.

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

**Alturas:** no hay fuentes, así que se aceptan estimadas. El visor lo dice a la vista: fiel en planta y funcionamiento, verosímil en altura. Que no haya choques demuestra que el modelo es coherente, no que sus alturas sean las reales.

## Funciones

1. **Movimiento en marcha**, con pausa, cámara lenta, avance rápido y hora ajustable.
2. **Despiece por capas** animado, y aislamiento de cualquier pieza.
3. **Ficha de pieza:** nombre, referencia Seiko, función, dientes, medidas y certeza de cada dato.
4. **Vista de certeza:** colorea las piezas según la certeza del dato elegido: dientes, planta o altura.
5. **Corona de tres posiciones:** cuerda de la alarma, ajuste de la alarma, y ajuste de hora y fecha.
6. **Botón de las 2:** activa y desactiva la alarma y cambia la fecha. Confirmar su lógica en la guía técnica.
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
| Choques | Ninguna pieza atraviesa a otra durante una hora completa, el disparo de la alarma ni el cambio de fecha. Los contactos previstos se declaran uno a uno, con motivo |
| Límites | Todo cabe en 31,2 mm de diámetro y 7,15 mm de altura |
| Alarma | Salta a la hora ajustada con ±5 minutos como máximo, no salta desactivada ni sin cuerda, y se agota en unos 10 s |
| Calendario | Día y fecha cambian una vez cada 24 horas |
| Completitud | Toda pieza de `datos/` existe en la escena, y al revés |
| Certeza | Ningún dato sin nivel ni fuente |
| Parecido | Capturas desde los mismos ángulos que las fotos, con las posiciones de los ejes dentro de la tolerancia |
| Calidad | Tests, tipos y compilación correctos, sin errores en la consola |

Las tolerancias se fijan en la fase 1. Después de la etiqueta `base-juez`, `datos/` y `juez/` no se modifican: el juez lo comprueba con git. Si un dato resulta erróneo, se anota en `docs/PROGRESO.md` y se continúa con otra cosa.

El juez no mide si queda bonito. Eso lo valoro yo con las capturas.

## Preguntas abiertas

- ¿Qué segundero se modela? Al reloj de Luis le falta. No bloquea la fase 1: pertenece a la fase de esfera y agujas.

Las demás se resolvieron en la fase 0. Las respuestas están en `docs/PROGRESO.md`.
