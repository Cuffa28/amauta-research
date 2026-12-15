> **Archivo histórico (etapa Codex, hasta dic 2026). No usar para ejecutar el daily.**
> Las reglas vigentes están en `docs/research-run.md` y los documentos que ese archivo enumera.

# Daily y escenarios en una descarga

El PDF oficial incluye el daily y, cuando existe `briefing.strategyNote` válido,
un anexo final independiente de escenarios y riesgos. No pegar la hipótesis en el
body del daily ni concatenar documentos de fechas distintas. La nota se muestra
plegada en la web y conserva la fecha, corte y estado de hipótesis de trabajo.

`strategyNote`: title, market_date (misma rueda), date, cutoff ISO, status working,
intro y sections (hasta seis objetos title/text). No atribuir a Facundo una posición
que no validó. Sin nota válida, el PDF conserva el daily sin páginas de relleno.

`briefing.macroSeries` permite seleccionar series de Macro Lab por id; [] omite el
bloque y undefined conserva el comportamiento histórico. Usar solo series que
expliquen el argumento y su vintage disponible; nunca renovar una fecha al descargar.

Mantener cuerpo de referencia 400–600 palabras, métricas, agenda seleccionada y dos
figuras pertinentes. Los lunes pueden extenderse cuando aporte contexto útil.
Antes de corregir, archivar fila completa con imágenes y Page privada, conservar
published_at y registrar revisión. Revisar todas las páginas del archivo combinado.

El logo PNG de 1732×475 se incrusta sin redimensionar el archivo: ancho160pt,
alto160×475/1732pt y objectFit contain. Evitar cajas que deformen su proporción.
No subir research ni notas privadas a GitHub; estos campos se guardan en Supabase.

Las figuras del anexo se guardan en la colección privada `charts` de la edición y
se vinculan mediante `strategyNote.chartIds`. Web y PDF usan la misma partición:
no duplicarlas en la galería del daily ni en su salida de figuras sin sección.
`section` indica el título exacto dentro de la nota; una figura sin coincidencia
se conserva al final del anexo. La nota debe corresponder a la misma rueda.

Una sensibilidad propia requiere precios de igual cierre, moneda y liquidación,
base nominal y precio sucio confirmados, flujos contrastados y reconciliación de
rendimiento. Separar retorno a horizonte de repricing instantáneo. Explicar ejes,
100 pb, cobros, reinversión y supuesto de pagos completos; no presentar la grilla
como pronóstico ni ocultar el riesgo de incumplimiento.

## Calidad editorial v2 (11/12/2026)

Las instrucciones de redacción versionadas están en `research-editorial-prompt.md`; la
tarea programada debe usar esa copia. Antes de la cola, `npm run lint:research -- edicion.json`
mide extensión, atribuciones a terceros, aclaraciones defensivas, gráficos de terceros,
fuentes privadas y la estructura de la lectura. Un error bloquea la cola.

`strategyNote` admite `thesis`, `positioning` (clase de activo, Sobreponderar/Neutral/
Subponderar, plazo, por qué; sin tickers), `scenarios`, `triggers` y `risks`. El PDF
imprime la lectura en una sola columna (tesis, posicionamiento, escenarios, disparadores)
y repite la tesis en la portada. Las notas sin estos campos se siguen imprimiendo.

Gráficos: todos nativos, dibujados con datos y la paleta Amauta (web y PDF): `curve`
(plazo/rendimiento), `line` (serie temporal, con `annotate` máx./mín.), `bar`
(categorías), `hbar` (ranking horizontal), `range` (valor central con rango, p. ej. REM)
y `timeline` (valores sobre fechas), con `references` punteadas y `events` (fechas
marcadas en ejes de fechas). Entre dos y cinco por informe. El PDF no imprime imágenes; las de ediciones anteriores quedan en el archivo
web. El control marca error ante una imagen o un enlace privado (Gmail, ChatGPT, Drive).

El PDF cierra con el aviso CNV 1029 (`CNV_DISCLAIMER`). Su texto debe validarlo
cumplimiento antes de distribuir el PDF a clientes.
