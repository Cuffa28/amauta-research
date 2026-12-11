# Informe de apertura semanal

La apertura semanal reemplaza la ampliación informal del daily del primer día
laboral de la semana. Usar la misma edición del portal y un único PDF. El resumen
breve de WhatsApp de los viernes sigue siendo un entregable independiente.

Esta guía complementa [`research-editorial-prompt.md`](research-editorial-prompt.md).
La versión editorial vigente gobierna voz, instrumentos, gráficos, estructura de
`briefing.strategyNote` y autochequeo. Para publicación e historial, seguir
[`research-publication.md`](research-publication.md).

## Fecha y alcance

Publicar a las 08:45 ART en la apertura editorial verificada. Comprobar feriados y
consultar el [calendario bursátil original de BYMA](https://www.byma.com.ar/mercado/calendario-bursatil).
El calendario del equipo no sustituye al del mercado: una jornada con negociación
sin liquidación sigue siendo una rueda. Registrar por separado período semanal,
última rueda, novedades posteriores y fecha de publicación.

## Cinco bloques de contenido

1. **Qué dejó la semana.** Seleccionar tres hechos y tres o cuatro métricas con
   cierres comparables. Explicar su relevancia y separar novedades posteriores al
   cierre. Evitar la enumeración por proveedor.
2. **Qué cambió en nuestra visión.** Indicar si la tesis se mantiene, mejora o se
   debilita frente a la apertura anterior, con evidencia y condición de revisión.
   En la primera entrega establecer una línea de base, sin inventar una tesis previa.
3. **Agenda de esta semana.** Fechas y horas ART, datos, licitaciones, liquidaciones,
   vencimientos y eventos regulatorios. Explicar qué resultado cambia la lectura.
   Cubrir la semana que comienza y distinguir anuncio, proyecto, aprobación y vigencia.
4. **Preferencias de trabajo, posiciones y riesgos.** Separar las preferencias
   analíticas de `strategyNote.positioning` de las posiciones efectivamente
   confirmadas. Para estas últimas, conservar horizonte, estado y condición de
   revisión. No inventar operaciones ni atribuir posiciones al responsable del
   informe. Seleccionar riesgos y disparadores observables.
5. **Qué significa para nuestros clientes.** Texto del responsable del informe,
   orientativamente 80–120 palabras: conversación a abrir, perfiles para los que
   importa y qué evitar. La IA prepara preguntas y contrasta datos; no presenta un
   texto propio como criterio personal ya aprobado ni reutiliza un texto anterior
   sin confirmación.

La ubicación de estos bloques en el cuerpo y en los campos de `briefing` se rige
por la guía editorial vigente de `main`. Aplicar esa versión sin crear reglas
editoriales adicionales a partir de comentarios o devoluciones.

## Plantilla

**Título:** FA Research · Apertura semanal · [fecha editorial].

**Período cubierto:** [semana cerrada] · [última rueda] · [novedades posteriores].

### Qué dejó la semana

- [Hecho material, fecha y consecuencia para la lectura.]
- [Segundo hecho material y consecuencia.]
- [Tercer hecho material y consecuencia.]

**Métricas:** [tres o cuatro valores con fecha, unidad, variación y base comparable].

### Qué cambió en nuestra visión

[Se mantiene / mejora / se debilita la tesis. Evidencia nueva y condición que
confirmaría o refutaría la conclusión.]

### Agenda de la semana

| Fecha y hora ART | Evento | Qué resultado cambia la lectura |
| --- | --- | --- |
| [Fecha y hora verificadas] | [Dato, licitación o evento] | [Condición y consecuencia] |

Trasladar esta información a `briefing.today`; evitar repetir la tabla en el cuerpo.

### Preferencias, posiciones y riesgos

Completar las preferencias de trabajo en `strategyNote.positioning` con clase de
activo, moneda, postura, tramo y fundamento, según el esquema vigente.

Si existen posiciones confirmadas, registrar aparte:

| Idea confirmada | Horizonte | Estado | Condición de revisión |
| --- | --- | --- | --- |
| [Posición confirmada, sin datos de clientes] | [Plazo] | [Mantener / revisar / cerrar] | [Disparador verificable] |

**Riesgos:** [riesgos seleccionados y sus señales].

**Para nosotros:** [respuesta a las preguntas relevantes, con conclusión,
fundamento y condición de cambio, sin repetir las tablas].

### Qué significa para nuestros clientes

[Texto aprobado del responsable del informe. Si falta, el pendiente se registra
internamente y no se publica como si fuera un texto aprobado.]

## Entrega y controles

La referencia editorial del lunes es hasta 800 palabras de cuerpo. Se puede ampliar
para conservar información material verificada, dejando el motivo en controles
privados. No hay un máximo rígido de páginas. No achicar tipografía ni gráficos
para cumplir una extensión.

Conservar de dos a cuatro gráficos nativos pertinentes, dibujados con valores
exactos y fuentes públicas. No arrastrar sensibilidades o Macro Lab automáticamente.
Integrar visión y riesgos sin duplicar argumentos; respetar la estructura del
exportador vigente y el único PDF de la edición.

Preparar el borrador y solicitar con anticipación el bloque para clientes. Si falta
al corte, registrar el pendiente y comunicarlo. La publicación informativa base de
08:45 no se retrasa: circular el contenido verificado sin ese bloque y sin
presentarlo como un semanal final completo. Incorporar el texto aprobado mediante
revisión archivada, preservando `published_at`.

Verificar cada dato contra el original, ejecutar el control editorial, responder
todos los puntos del autochequeo de la guía vigente y revisar el PDF completo antes de encolar. La web
y el PDF deben coincidir. Conservar referencias, discrepancias y controles de forma
privada; no incluir notas de proceso en el paper ni enviar mensajes externos
automáticamente.
