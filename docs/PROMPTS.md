# Instrucciones por fase

Las fases 0 y 1 son supervisadas. La 2 es la que va sin supervisión.

## Fase 0. Qué tenemos

```text
Lee CLAUDE.md, SPEC.md y docs/FUENTES.md. Esta fase es solo de análisis: no
programes el visor.

1. Haz inventario de referencias/ y mira cada imagen. Convierte a JPG en
   trabajo/ las que no puedas abrir. De los vídeos, extrae fotogramas nítidos y
   anota duración, fps y si llevan sonido útil.
2. Escribe docs/INVENTARIO.md: archivo, qué se ve, versión del calibre, ángulo,
   nitidez y para qué sirve.
3. Lee la guía técnica y la lista de piezas. Confirma las diferencias entre 17
   y 27 rubíes y responde a las preguntas abiertas de SPEC.md que puedas.
4. Haz una prueba de medición con tres ruedas: cuenta los dientes dos veces por
   métodos distintos y dime si coinciden y con qué margen.
5. Termina con la lista de fotos que faltan, ordenada por importancia, y tu
   opinión sobre si el enfoque fiel es viable. Sé crítico.

Para ahí y espera.
```

## Fase 1. Datos y juez

```text
Lee docs/PROGRESO.md, docs/INVENTARIO.md y SPEC.md.

1. Crea datos/ con todas las piezas: referencia, nombre, función, capa,
   posición, medidas, dientes, con quién engrana, y certeza y fuente de cada
   valor.
2. Resuelve juntos los números de dientes: los conteos tienen que cumplir las
   relaciones de SPEC.md. Si hay varias soluciones, enséñamelas.
3. Escribe el juez y propón las tolerancias. Demuestra que funciona
   introduciendo diez errores, de uno en uno, y comprobando que los detecta.
4. Monta una prueba mínima: solo el tren de rodaje, en marcha, en el navegador.
5. Actualiza SPEC.md y quita las preguntas resueltas.

Para ahí. Cuando lo apruebe, haz commit y crea la etiqueta base-juez.
```

## Fase 2. Sin supervisión

**Hecha el 29-12-2026** en este equipo, sin contenedor, con permiso expreso de Luis y una copia de seguridad previa. Lo que sigue es el plan original.

Antes de lanzarla:

- [ ] SPEC.md cerrada y etiqueta `base-juez` creada
- [ ] Contenedor o máquina virtual sin claves SSH ni unidades de red
- [ ] Uso extra de pago desactivado
- [ ] Porcentaje semanal anotado con `/usage`

Primera tanda, corta, para medir el gasto. En modo automático:

```text
/goal `npm run juez` termina con código 0 y su tabla completa aparece en la conversación, con todas las funciones de SPEC.md implementadas, sin modificar datos/ ni juez/ desde la etiqueta base-juez, y docs/PROGRESO.md está al día; o para tras 30 turnos
```

Después, repite la instrucción con más turnos según lo que haya gastado.

## Fase 3. Revisión

```text
Eres un revisor que no ha participado. Compara el visor con SPEC.md y con las
fotos de referencias/. No corrijas nada. Busca piezas que falten, mecanismos que
parezcan funcionar sin hacerlo, estimaciones presentadas como datos y trampas
al juez. Escribe docs/REVISION.md, ordenado por gravedad.
```
