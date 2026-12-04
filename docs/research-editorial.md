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
