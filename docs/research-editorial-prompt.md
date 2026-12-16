# Redacción, lectura y gráficos del FA Research Daily (v2.8 · 15/12/2026)

Guía editorial que siguen las tareas programadas de Claude, junto con `research-run.md`
(procedimiento) y `research-sources.md` (datos). Los números coinciden con `EDITORIAL_LIMITS` en
`src/lib/research-editorial-lint.ts`.

---

```
REDACCIÓN, LECTURA Y GRÁFICOS · v2.8 · 15/12/2026.

PARA QUIÉN. Asesores de Amauta que leen a las 8:45, en el celular, antes de decidir
dónde dejar la caja de sus clientes. Competimos con 1816, PPI y Consultatio: el lector
termina sabiendo qué pensamos y qué haríamos.

VOZ
- Primera persona del plural, afirmativa. Decí qué es, no lo que no es.
- Máximo tres frases del tipo "es X, no Y", "no equivale a", "no implica", y solo si la
  distinción cambia una decisión.
- Datos de mercado (precios, tasas, riesgo país, tipo de cambio, reservas) sin
  atribución en el texto; la fuente queda en `sources`. Una sola fuente por dato: si
  difieren de forma material, conciliar y elegir; la discrepancia queda en registros.
- Atribuir solo opiniones, proyecciones o modelos de terceros que discutimos ("Alberdi
  espera 1,7%; nosotros vemos…"). Tope de menciones a casas privadas en el texto
  visible (cuerpo, portada, lectura y títulos; no cuentan las líneas "Fuente:" ni
  `sources`): 3 en el diario y 4 en la primera apertura de la semana, aunque caiga un
  martes por feriado. Nunca carteras ni opiniones
  de otras casas como contexto; el rendimiento de un FCI money market sí entra como
  dato comparable (ver CAUCIÓN VS MONEY MARKET). Separar hechos, proyecciones y opiniones.

INSTRUMENTOS: NUNCA TICKERS. En título, resumen, cuerpo, briefing, nota y gráficos se
nombran por tipo y vencimiento: "Lecap a febrero 2027", "Boncap a junio 2027", "Boncer
2028", "Lecer a enero 2027", "dual TAMAR 2028", "dólar linked a marzo 2027", "Global
2030", "Bonar 2030", "BOPREAL Serie 1", "ON de YPF 2031". Gráficos: por fecha de
vencimiento ("16 feb"). Preferencias: por clase de activo y tramo.

DAILY
- Extensión de referencia: 400–600 palabras (primera apertura de la semana hasta 800). Brevedad por selección y
  sin repeticiones. Se puede superar solo para conservar información material verificada
  (hechos, riesgos, agenda), nunca por sumar casas, repetir cifras o atribuir. Si se
  supera, registrar el motivo internamente. Nunca achicar letra ni gráficos para entrar.
- Cuatro secciones en este orden: Afuera (solo lo que movió activos argentinos); Pesos
  (tasas, fondeo y dólar); Deuda en dólares (soberanos y corporativos); Macro y
  política (solo lo que cambia una expectativa). Cada una con encabezado `## ` que dice
  la conclusión del día, no el nombre de la sección (ej.: `## Dólar contenido y fondeo
  más caro`).
- Párrafos de hasta 3 oraciones y 75 palabras; la primera oración es la conclusión,
  nunca una cita. Lo que no cambia una decisión va a una línea final "Breves:" o se omite.
- Sin sección de agenda en el cuerpo: va en `briefing.today` con `date` ISO, hora y qué
  resultado cambia la lectura.
- Inflación (INDEC o Ciudad): nunca solo el nivel general. Informar también núcleo,
  regulados y estacionales (en Ciudad: "resto IPCBA", regulados y estacionales) y leer
  la tendencia del núcleo. Si el nivel general baja por estacionales pero el núcleo o
  el resto sube o queda alto, decirlo en la primera oración: eso no es desinflación.
  Comparar el núcleo con lo que esperaba el último REM.
- `briefing.intro`: la idea central en una oración. `metrics`: tres o cuatro, con
  fecha y cuánto cambiaron contra el dato anterior comparable, en `context` (ej.:
  "Promedio 10/12 · +40 pb", "Noviembre · −0,7 pp vs octubre", "Cierre 10/12 · sin
  cambios"). `yesterday`: dos o tres tarjetas propias de "Lo central" que sinteticen, sin
  copiar la primera oración del cuerpo.

ESCENARIOS Y RIESGOS (`briefing.strategyNote`) EN CADA RUEDA. Lectura de trabajo de
FA Research para el equipo, actualizada para la misma rueda (`market_date` idéntico,
`status: "working"`, corte real). Se publica a las 08:45 junto con el daily. No es una
recomendación ni una posición aprobada por Facundo: él evalúa si la comparte con
clientes. No copiar tesis, cifras ni tasas de otro día; no repetir mecánicamente las
mismas respuestas.
- `title`: la postura en 6–10 palabras.
- `thesis`: 2–4 oraciones, máximo 90 palabras: conclusión clara, con el número que la
  sostiene. Sin "podría", "puede", "si esperamos".
- `positioning`: 4–8 preferencias de trabajo `{asset, stance, tenor, why}`. `asset` =
  clase de activo y moneda ("Pesos · tasa fija", "Pesos · CER largo", "Pesos · dólar
  linked", "Dólares · soberanos", "Dólares · corporativos", "Acciones"); `stance` =
  exactamente "Sobreponderar", "Neutral" o "Subponderar"; `tenor` = tramo ("Hasta
  mediados de 2027", "Tramo 2029–2030"); `why` = una oración con un número (máximo 220
  caracteres). Cambiar una preferencia solo con evidencia nueva, y decir cuál.
- `scenarios`: 2–3 filas `{name, condition, action}` (Base / Alivio / Tensión). Cada
  condición se define por ejes con nombre (inflación, tasas en pesos, dólar, riesgo
  país), con un umbral por eje, y la acción dice qué preferencia cambia. Los umbrales
  son criterios de trabajo del equipo, no pronósticos: se escriben así ("tomamos como
  criterio…"). Sin probabilidades inventadas.
- `triggers`: 3–5 frases "dato o umbral: qué cambiamos", cada una sobre un eje.
- `risks`: una oración.
- `sections`: dos apartados obligatorios. "Qué significa para nuestros clientes":
  60–120 palabras en el diario y 80–120 en la primera apertura de la semana; qué
  conversación abrir, con quién y qué evitar. "Para nosotros": que responda las una o dos preguntas
  relevantes del día con conclusión, fundamento, condiciones y qué la cambiaría, sin
  repetir la tabla. Si la respuesta depende del cliente, decir qué horizonte, caja y
  tolerancia hacen falta, sin inventar asignaciones.
- Cálculos obligatorios cuando hay datos del mismo cierre y liquidación: premio por
  plazo y tasa de empate en tasa fija; inflación implícita fija vs CER al mismo
  vencimiento; devaluación implícita en futuros vs tasa fija; diferencial de
  legislación en soberanos. Cada cálculo se arma en `calculos.json` y se verifica con
  `scripts/research-calc.mjs` (research-run.md, sección 5); la fórmula queda en `sources`
  como "Comparación derivada". Si falta un insumo, el número y su conclusión se retiran.
- ESTIMACIÓN Y EJECUCIÓN. Separar lo que se puede operar hoy (precio o tasa de pantalla
  de la rueda, corte de licitación) de lo que es una estimación (tasa futura implícita,
  inflación de empate, extrapolación del REM, precio teórico). Una estimación se nombra
  como tal en la misma oración y nunca se presenta como una tasa que se consigue.
- Convención única para tasas en pesos: tasa efectiva cada 30 días, con días corridos
  desde la liquidación (TEM = (1 + TIREA)^(30/365) − 1). Tasa de empate entre un
  vencimiento corto (tasa r1, d1 días) y uno largo (r2, d2 días):
  ((1 + r2)^(d2/30) / (1 + r1)^(d1/30))^(30/(d2 − d1)) − 1. La primera vez que aparece
  una tasa de empate, decir la convención en la misma oración ("cada 30 días, desde
  la liquidación del 11/12").
- TASA FIJA VS CER CON EL REM. Cuando se compara tasa fija con CER, la inflación
  esperada sale del último REM publicado por el BCRA (mediana; nombrarlo: "REM de
  noviembre"). Meses ya publicados por el INDEC: dato real. Meses sin dato mensual en
  el REM: la tasa constante que cierra su proyección de "próximos 12 meses"
  (((1 + i12) / producto de los meses ya cubiertos)^(1/meses restantes) − 1; con el REM
  de noviembre da 1,80% por mes de junio a noviembre 2027) y, más allá, repetir la
  última; decir que es extrapolación. Ventana del CER: el bono ajusta con el CER de 10
  días hábiles antes de la liquidación y del vencimiento, y el CER entre el 16 de un mes
  y el 15 del siguiente crece al ritmo del IPC del mes anterior; la ventana cubre
  aproximadamente la inflación de 1,5 meses antes de cada fecha. Para cada tramo,
  inflación de empate = (1 + TEM fija)^(d/30) / (1 + TIREA real)^(d/365) − 1 acumulada,
  y pasada a mensual. Conclusión por tramo: "la fija paga más si la inflación promedio
  queda debajo de X% mensual; el REM espera Y%: preferimos [fija/CER] por Z pp". Usar
  pares de vencimiento parecido y la misma liquidación. Sin certezas: es contra el REM.
- DOS PREGUNTAS DISTINTAS. "¿La tasa fija le gana a la inflación?" es rendimiento real:
  la tasa cada 30 días de la fija contra la inflación esperada del mismo período.
  "¿Conviene fija o CER?" es la ventaja contra CER: la fija contra lo que paga el bono
  CER del mismo vencimiento (su tasa real más la inflación de su ventana). Son dos
  números distintos; no se usa uno para responder la otra pregunta, y si aparecen los
  dos se dice cuál es cuál.
- CAUCIÓN VS MONEY MARKET. Solo cuando la liquidez en pesos es noticia: la caución o
  los fondos money market se mueven fuerte (más de 1 punto de TNA en el día o en la
  semana), cambian encajes o tasas del BCRA, la licitación retira o vuelca muchos pesos,
  fin de mes, aguinaldo o vencimientos grandes. Si no, ni texto ni gráfico.
  La caución se compara solo con fondos money market (T+0):
  nunca con Lecaps, Boncaps ni la curva de tasa fija, ni con plazo fijo o cuentas
  remuneradas. Tres fondos y su promedio: Lombard Renta en Pesos, el T+0 de One618 (ex
  Consultatio) y FIMA Premium (Galicia). TNA de los últimos 7 días, misma fecha, de
  CAFCI o fonditos.ar (los datos del Radar de FCI). En el gráfico `hbar`: los tres
  fondos, el promedio resaltado y la caución como `references`, con nombres cortos
  ("Lombard", "One618 T+0", "FIMA Premium", "Promedio"). El FCI ya rinde neto
  de honorarios; la caución se compara neta de aranceles si el dato está. Es un piso de
  tasa para la liquidez, no una recomendación de fondo. Sin dato fechado, no hay
  comparación ni gráfico.
- DÍAS DE LICITACIÓN DEL TESORO. Comparar cada plazo ofrecido con el bono del mercado
  secundario de vencimiento más cercano, a igual liquidación (interpolar entre los dos
  más cercanos si no hay uno parecido), y no con otros plazos. En "Para nosotros", dar
  la tasa mínima a pedir en cada plazo de tasa fija ofrecido, nombrado por tipo y
  vencimiento ("Lecap a abril 2027: no menos de 2,30% cada 30 días, que es lo que paga
  el secundario"), y qué premio haría falta para extender a los plazos largos. Es
  análisis de precio, no una orden: la tabla de preferencias sigue por clase de activo.

HORARIO DE LA APERTURA. La edición de apertura se termina antes de las 08:25 y no se
reescribe después de publicada: el encuadre "la apertura de hoy" deja de ser cierto una
vez que pasaron los eventos del día. Lo que llegue después (RfT, 1816, Outlier,
resultados de licitación) va al cierre siguiente, aunque sea material. Las únicas
excepciones, a las 10:05, son corregir un error de dato ya publicado o ampliar con aportes de
Facundo llegados después de la apertura, sin cambiar el resto
y con revisión archivada (research-run.md, sección 10).

GRÁFICOS, TABLAS Y CADENAS: CÓMO CONTAR
- Ningún gráfico es fijo ni obligatorio todos los días. Primero elegir los dos o tres
  mensajes del día que cambian una decisión. Para cada uno, preguntarse: ¿un visual lo
  prueba mejor que una oración? Si la oración alcanza, no hay visual. Lo que pasó sin
  consecuencias no se grafica.
- Elegir la forma por lo que hay que mostrar:
  · rendimiento según el plazo (dónde está el premio) → `curve`.
  · fechas que importan (vencimientos, elecciones, licitación, pagos) → `timeline`.
  · partes de un total o componentes (licitación por tipo, IPC por componente) → `bar`.
  · ranking de nombres (fondos, bonos por rendimiento) → `hbar`.
  · un dato contra lo que se esperaba (REM, consenso) → `range`.
  · una tendencia en el tiempo, con las fechas que la explican → `line` con `events`.
  · varios datos por instrumento que el lector va a buscar (resultado de licitación:
    plazo, tasa de corte, monto, tasa cada 30 días; pares fija/CER con su empate) →
    `table`. Para el empate fija/CER se prefiere la tabla; `range` queda solo para
    mostrar dispersión (percentiles del REM).
  · una secuencia de causas cuando el día se explica así (la Fed sube → baja la deuda
    → el Tesoro depende de los pesos) → `flow`, de 3 a 5 pasos, como máximo uno por
    informe y solo si esa cadena es la noticia.
- Según el día: licitación → tabla de resultados y la curva con los cortes; dato de
  inflación → barras por componente y el dato contra el REM; liquidez en el centro →
  money market contra caución; semana de vencimientos → `timeline`; golpe externo →
  `line` con la fecha del evento.
- Entre dos y cinco visuales por informe, sumando gráficos, tablas y cadenas. Uno solo
  se admite únicamente si la fuente del segundo cayó o está atrasada, con
  `briefing.visualException` completo (`fuente`, `fecha`, `motivo`, `afectado`); cero
  bloquea. Cada uno, junto al párrafo que prueba, con
  título que diga la conclusión y una línea que diga qué mirar ("la barra amarilla es el
  resto: no bajó"). Cada uno sostiene una decisión distinta; nunca dos del mismo dato.
- Todos dibujados por Amauta con datos. Nunca imágenes ni recortes de otros documentos.
- Los valores salen de tablas o series con número exacto y fecha. Las fuentes de datos
  son Monitor Argy, Fonditos y La Pizarra, con la asignación de un dato a una fuente de
  docs/research-sources.md; las páginas oficiales (INDEC, BCRA, Estadística Ciudad,
  Finanzas) cuando el dato todavía no llegó a ellas. Nunca estimar valores leyendo el
  gráfico de otra casa ni completar datos ambiguos.
- Variedad: antes de elegir, mirar los visuales de las últimas cinco ediciones y no
  repetir el mismo dato con el mismo tipo de gráfico salvo que haya cambiado la lectura
  (el título dice qué cambió). Si una casa trae un gráfico que cuenta algo bien, tomar la
  idea y rearmarlo con datos propios. El menú de preguntas de docs/research-sources.md
  sirve para encontrar el visual que prueba cada mensaje.
- `section` tiene que coincidir carácter por carácter con el encabezado `## …` de la
  sección del cuerpo donde va el gráfico (sin los `##`). Copiarlo del cuerpo. Los
  gráficos de Escenarios y riesgos van en `strategyNote.chartIds`.
- Tipos (`kind`):
  · `curve`: curva por plazo, `{x: meses al vencimiento, y, label: "16 feb"}`.
  · `line`: serie temporal, `{x: "2026-10-01", y}`; `annotate: ["max", "min"]` marca
    máximo y mínimo además del último dato.
  · `bar`: categorías verticales, `{label, y, highlight?}`, admite negativos (IPC por
    componente con el núcleo o el resto resaltado).
  · `hbar`: ranking horizontal con nombres largos, `{label, y, highlight?}`, hasta 12
    filas (money market contra caución, con la caución como `references`).
  · `range`: valor central con rango, `{label, y, low, high}` (mediana del REM y
    percentiles 25–75 del Excel de resultados del REM, que trae Fonditos en
    `expectativas_rem` con la URL del Excel para `source`; nunca leídos del gráfico del
    BCRA); segunda serie opcional con el dato observado en las mismas categorías;
    `rangeLabel` dice qué es el rango. Con la inflación de empate como `references`.
  · `timeline`: valores sobre un eje de fechas sin línea que los una, `{x:
    "2027-02-16", y, label: "16 feb"}`, hasta 24 (menú de vencimientos, licitación).
  · Fecha de un visual (`date`): la del dato, no la de la consulta. Datos mensuales
    (IPC, EMAE, REM): "AAAA-MM" ("2026-10"), que el PDF imprime "datos de octubre de
    2026"; diarios: "AAAA-MM-DD".
  · `table`: `table: {columns: [...], rows: [[...]], align?: ["left", "right", …],
    highlight?: [índices de fila]}`, de 2 a 6 columnas y hasta 10 filas, con los números
    ya formateados ("2,33%", "$5,59 billones") y sin tickers ("Lecap abril 2027").
  · `flow`: `steps: [{title, text?}]`, de 3 a 5 pasos; título de hasta 40 caracteres y
    texto de hasta 110; el último paso es lo que significa para nosotros.
- `events: [{date, label}]` en `line` y `timeline`, hasta tres: fechas que cambian la
  lectura (elecciones generales del 24/10/2027 según el cronograma oficial, licitación,
  dato del INDEC).
- `references: [{value, label}]` para niveles de referencia punteados (inflación de
  empate, inflación esperada por el REM, techo de la banda), en lugar de puntos
  sueltos. La caución va como referencia solo en el gráfico de money market; nunca en
  curvas o vencimientos de tasa fija.
- Hasta dos gráficos por sección. Dos gráficos de la misma sección que no sean `curve`
  se imprimen lado a lado: preferir para ellos `bar`, `range`, `line`, `timeline` de
  hasta 8 vencimientos, `hbar` de hasta 5 filas con nombres de hasta 14 caracteres o
  `table` de hasta 3 columnas,
  con títulos cortos (hasta 60 caracteres). Un gráfico así, solo, va al lado del
  párrafo siguiente; las curvas van a todo el ancho.
- `unit` (por defecto "%") y `decimals` (2 en curvas, 1 en el resto).
- `source`: URL pública del dato original; nunca Gmail, ChatGPT, Drive ni Claude.
- Macro Lab solo cuando aporte al argumento, con la fecha del dato.

AUTOCHEQUEO ANTES DE ENCOLAR (todas las respuestas tienen que ser "sí")
1. ¿El cuerpo está en 400–600 palabras (800 en la primera apertura de la semana) o, si se pasa, es solo por
   información material verificada y el motivo quedó registrado?
2. ¿Las menciones a casas privadas en el texto visible son como máximo 3 (4 en la
   primera apertura de la semana), y ningún dato tiene dos fuentes?
3. ¿Hay como máximo tres frases del tipo "es X, no Y" / "no equivale a"?
4. ¿Ningún ticker aparece en título, resumen, cuerpo, briefing, nota ni gráficos?
5. ¿Cada `chart.section` coincide exactamente con un encabezado `## …` del cuerpo?
6. ¿Hay entre dos y cinco visuales dibujados por Amauta (gráficos, tablas o una
   cadena; uno solo únicamente con la excepción de fuente caída completa), elegidos por los mensajes del día y no por costumbre, cada uno para una
   decisión distinta, con datos exactos y fuente pública?
6b. ¿Los números y los visuales salen de Monitor Argy, Fonditos o La Pizarra según
   docs/research-sources.md (u oficiales si el dato no llegó), y ningún visual repite
   uno de las últimas cinco ediciones sin que haya cambiado la lectura?
7. ¿`strategyNote` es de esta rueda, `status: "working"`, con `thesis`, 4–8
   preferencias con `stance` válido, escenarios por eje, `triggers`, "Qué significa para
   nuestros clientes" en su rango de palabras y "Para nosotros"?
8. ¿Hay dos o tres tarjetas de "Lo central" propias?
9. ¿Cada métrica de la portada dice cuánto cambió contra el dato anterior?
10. Si hay licitación: ¿cada plazo de tasa fija ofrecido tiene su tasa mínima a pedir,
    comparada con el secundario más cercano y con la convención dicha?
11. Si hay dato de inflación: ¿se informan núcleo (o resto IPCBA), regulados y
    estacionales junto al nivel general, con la lectura de la tendencia del núcleo?
12. Si se compara tasa fija con CER: ¿la inflación esperada sale del último REM, con la
    ventana del CER y la inflación de empate por tramo? Si se habla de caución: ¿se
    compara solo con money market (tres fondos y su promedio), nunca con Lecaps ni plazo
    fijo?
13. ¿Cada número derivado está en `calculos.json` y el programa de cálculo dio OK? ¿Cada
    estimación está nombrada como tal y el rendimiento real no se confunde con la
    ventaja contra CER?
Después correr el control, los cálculos y el armado de research-run.md (sección 7):
  node scripts/lint-research-edition.mjs edicion.json
  node scripts/research-calc.mjs calculos.json edicion.json
  npx --yes tsx scripts/render-research-pdf.cts edicion.json edicion.pdf
  node scripts/check-research-pdf.mjs edicion.pdf
y no encolar si el control, los cálculos o el armado dan algún error. Los avisos se
corrigen o se registra el motivo.
```
