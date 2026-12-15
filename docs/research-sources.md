# Fuentes de datos del FA Research Daily (v1.1 · 15/12/2026)

Monitor Argy, Fonditos y La Pizarra son las fuentes de datos del daily. Antes de buscar
un dato en otro lado, se busca acá. Los informes de las casas dan opiniones, contexto e
ideas de qué mirar; los números y los gráficos salen de estas tres fuentes, con su fecha
real. Las páginas oficiales (INDEC, BCRA, Secretaría de Finanzas, Estadística Ciudad,
BYMA) se usan para confirmar fechas, comunicados y llamados, o cuando el dato todavía no
llegó a ninguna de las tres.

Este documento se lee completo en cada ejecución, junto con
[`research-run.md`](research-run.md).

## 1. Una sola fuente por dato

Las tres fuentes se superponen (dólares, TAMAR, REM, riesgo país aparecen en más de una).
Para no mezclar fechas ni metodologías, cada dato tiene asignada una fuente. Las otras se
usan solo para controlar; si difieren de forma material, se concilia y la diferencia queda
en los registros, nunca en el informe.

| Dato | Fuente | Consulta |
| --- | --- | --- |
| Dólar mayorista (A3500) y minorista | Monitor Argy | `obtener_serie` `tc_mayorista`, `tc_minorista` |
| MEP, CCL y brechas | Monitor Argy | `tc_mep`, `tc_ccl`, `brecha_mep`, `brecha_ccl`, `brecha_ccl_mep` |
| Tipo de cambio real multilateral | Monitor Argy | `itcrm` |
| Riesgo país | Monitor Argy | `riesgo_pais` |
| Reservas, compras del BCRA y sus factores | Monitor Argy | `reservas`, `reservas_compras_divisas`, `reservas_var_diaria`, `reservas_fac_*` |
| Base monetaria, depósitos, M2, factores, balance del BCRA | Monitor Argy | panel `dinero` (`base_monetaria`, `bm_factor_*`, `depositos_*`, `m2_*`, `bcra_bal_*`, `tesoro_depositos_bcra`) |
| TAMAR, BADLAR, plazo fijo, tasas de préstamos, tasas reales | Monitor Argy | panel `tasas` (`tasa_tamar`, `tasa_badlar`, `tasa_plazo_fijo`, `tasa_tamar_real_ex_ante`…) |
| IPC completo: nivel, núcleo, regulados, estacionales, divisiones, regiones, bienes y servicios, alquileres | Monitor Argy | panel `precios` (`ipc_*`) |
| Precios mayoristas y construcción | Monitor Argy | `ipim_*`, `ipib_*`, `ipp_*`, `icc_*` |
| Actividad, industria, construcción, consumo, comercio exterior, agro, energía | Monitor Argy | paneles homónimos y `coyuntura` |
| Salarios, empleo, pobreza, confianza (UTDT) | Monitor Argy | paneles `salarios`, `empleo`, `pobreza`, `expectativas` |
| Resultado fiscal, recaudación, PBI nominal | Monitor Argy | panel `fiscal` |
| Calendario de publicaciones oficiales con hora | Monitor Argy | `calendario` |
| Caución a 1 día (promedio ponderado de la rueda), Lecap más corta, tasa fija y CER a un año, inflación implícita a un año | Fonditos | `tasas_mercado` |
| Curvas por bono: tasa fija, TAMAR y duales, tasa variable, CER, dólar linked, dólares | Fonditos | `curva_rendimientos`; otro cierre: `curva_historica` |
| Curvas cupón cero e inflación implícita por plazo | Fonditos | `curva_zeros` |
| TAMAR que el mercado tiene implícita, nominal y real | Fonditos | `tamar_forwards`, `tamar_real_esperada` |
| Serie diaria de un bono (precio, TIR, duration) | Fonditos | `duracion_historica_bono` (resolver con `listar_bonos`) |
| Volumen por bono y por línea (pesos, MEP, cable) | Fonditos | `volumen_bonos` |
| REM: inflación, TAMAR y dólar, con mediana, percentiles 10/25/75/90 y respuestas | Fonditos | `expectativas_rem` |
| Historia de lo que esperaba el REM contra el dato | Monitor Argy | `rem_ipc_proximo_mes`, `rem_ipc_nucleo_proximo_mes` con `ipc_mensual`, `ipc_nucleo_mensual` |
| Rendimiento y flujos de fondos por categoría | Fonditos | `rendimiento_categorias`, `indice_categoria` + `serie_cer`, `serie_flujos`, `flujo_por_gestora` |
| TNA de fondos money market puntuales | Fonditos | `ficha_fondo` |
| CER | Fonditos | `serie_cer` |
| Futuros de dólar: curva, devaluación implícita y tasa | La Pizarra | `rofex` |
| Bandas cambiarias (piso y techo oficiales) | La Pizarra | `fx`, fuente 4 (bandas) |
| Licitaciones del Tesoro: ofertado, adjudicado, corte por instrumento | La Pizarra | `deuda-publica`, fuente 2; confirmar con el comunicado de Finanzas |
| Stock y composición de la deuda | La Pizarra | `deuda-publica`, fuente 1 |
| Índices del mundo y curva del Tesoro de EE.UU. | La Pizarra | `mercados-mundo` |
| Commodities y agro local | La Pizarra | `commodities` |
| Humor del mercado (miedo y codicia, VIX) | La Pizarra | `miedo-mercado` |
| Monedas del mundo contra el dólar | La Pizarra | `monedas` |
| Balance de los bancos | La Pizarra | `bcra-bancos` |
| Acciones locales (para lectura agregada; sin tickers en el informe) | La Pizarra | `acciones` |

Si FRED está habilitado en la tarea: series largas de EE.UU. y la tasa de la Fed. La
curva del Tesoro del día sigue saliendo de La Pizarra, porque FRED publica con un día
de atraso.

En La Pizarra, `estado_fuentes` va primero: si una fuente está caída o atrasada, el dato
de esa tarjeta no se usa ese día.

### Fuentes caídas, atrasadas o en disputa

- **Vigencia por serie**: cada dato vale para la fecha que informa su fuente (en Monitor
  Argy, `ultimaFecha` y `frescura`). Diarios de mercado: de la última rueda. Mensuales:
  el último período publicado según su calendario. Si `frescura` es "demorado" o
  "vencido", o la fecha no es la esperada, el dato está atrasado.
- **Si la fuente asignada falla o está atrasada**: se reintenta una vez. Si sigue,
  se usa la página oficial del organismo que produce el dato, con su fecha; si no
  hay dato oficial con la fecha correcta, el dato no se publica y el mensaje que dependía de
  él se retira o se reformula sin ese número. Nunca se usa un valor de otro día como si
  fuera de hoy.
- **Disputa**: si dos fuentes dan valores distintos para el mismo dato y fecha, manda la
  fuente asignada en la tabla; si la diferencia cambia una conclusión, se confirma con el
  organismo oficial y, si no se puede, el dato no se usa. La discrepancia va a la entrega,
  no al informe.
- **Visual afectado**: si por esto queda un solo visual, se completa
  `briefing.visualException` (`fuente`, `fecha`, `motivo`, `afectado`).
- Todo fallo se anota en `fuentes_fallidas` del estado de Drive y en la entrega.

### Qué va en `source`

La URL pública del dato original, nunca la dirección de una API ni la de un correo.

- Si la consulta devuelve la página del organismo o el archivo descargado (Monitor Argy en
  `obtener_serie`: `fuente.web` y `fuente.archivos`; Fonditos en `expectativas_rem`:
  `url_fuente`), esa es la fuente.
- Si no la devuelve, la página pública de la plataforma: `https://monitorargy.com`,
  `https://fonditos.ar` o `https://lapizarra.ar`. Nunca `…/api/…`.
- Las comparaciones calculadas por nosotros van en `sources` como "Comparación derivada",
  con la fórmula y las fuentes de cada pata.

## 2. Barrido fijo (cierre y apertura)

En cada cierre y cada apertura se hacen estas consultas, antes de leer a las casas. El
objetivo es saber qué se movió entre el cierre anterior y este, con números propios.

1. La Pizarra `estado_fuentes`.
2. Monitor Argy `calendario` (próximos 7 días): qué sale, cuándo y qué serie actualiza.
3. Fonditos `tasas_mercado` de hoy y del cierre anterior: caución, Lecap corta, fija y
   CER a un año, inflación implícita, dólares y brechas.
4. Fonditos `curva_rendimientos` y `curva_historica` del cierre anterior: cuánto se movió
   cada tramo de cada curva. Cada respuesta pesa más de 100.000 caracteres: guardarla en
   un archivo de trabajo y filtrar con código la familia que interesa, sin leerla entera.
5. Fonditos `curva_zeros`: inflación implícita por plazo.
6. Fonditos `volumen_bonos` de la rueda: dónde estuvo el volumen y en qué línea.
7. Fonditos `serie_flujos` diaria de la última semana por subcategoría (money market,
   T+1, Lecap, CER, dólar linked) y `rendimiento_categorias`: hacia dónde va la plata.
8. Monitor Argy, últimos 30 días en `1d`: `tc_mayorista`, `brecha_ccl`, `riesgo_pais`,
   `reservas`, `reservas_compras_divisas`, `tasa_tamar`.
9. La Pizarra `rofex` y `fx` (bandas): devaluación implícita y distancia al techo.
10. La Pizarra `mercados-mundo`.
11. Primera apertura de la semana, y el día que sale un dato de actividad o precios: Monitor Argy `coyuntura`.
12. Cuando cambia el relevamiento del REM o se compara fija con CER: Fonditos
    `expectativas_rem`.

El resultado del barrido es una lista corta de "lo que cambió" (dato, valor, fecha,
cambio contra el anterior). De ahí salen candidatos a mensaje; las casas confirman,
discuten o agregan contexto.

## 3. Menú: preguntas que estas fuentes responden

No es una lista para recorrer entera. Es para elegir, cada día, los visuales que prueban
los dos o tres mensajes, y para que no se repitan siempre los mismos.

**Pesos: tasa fija, TAMAR y CER**
- ¿Conviene alargar en tasa fija? Curva de Lecap/Boncap hoy contra el cierre anterior o
  contra hace una semana (`curva_rendimientos` + `curva_historica`), `curve` con dos
  series.
- ¿Qué inflación está pagando el mercado y cómo se compara con el REM? Inflación
  implícita por plazo (`curva_zeros`) contra la mediana del REM (`expectativas_rem`), `bar`
  o `line` por mes.
- ¿Cuánta tasa real espera el mercado? `tamar_real_esperada` con `fecha_comparacion`
  (hoy contra hace un mes), `line` con dos series.
- ¿Qué TAMAR descuenta el mercado mes a mes? `tamar_forwards`, `timeline`.
- ¿Dónde se concentró la liquidez? `volumen_bonos` de la rueda, `hbar` por tipo de
  instrumento (sin tickers: "Lecap abril 2027").
- ¿Cuánto rinde la liquidez en pesos? Caución contra fondos money market (T+0): los
  tres fondos de la guía y su promedio, con la caución como referencia (Fonditos), solo
  cuando la liquidez es noticia. La caución nunca se compara con plazo fijo, Lecaps,
  Boncaps ni cuentas remuneradas; la tasa de plazo fijo (Monitor Argy) se muestra sola,
  como dato de depósitos.

**Inflación y actividad**
- ¿Es desinflación de verdad? IPC por componente con el núcleo resaltado (Monitor Argy
  panel `precios`), `bar`; núcleo en media móvil de 3 meses, `line`.
- ¿Qué está empujando? Divisiones del IPC o bienes contra servicios, `hbar`.
- ¿Se equivocó el REM? Esperado contra observado, mes a mes (`rem_ipc_proximo_mes` y
  `ipc_mensual`), `bar` con dos series.
- ¿Qué tan dispersas están las expectativas? Mediana y percentiles 25–75 del REM
  (`expectativas_rem`), `range`, con la inflación de empate como referencia.
- ¿Cómo viene la actividad? `coyuntura` (variaciones desestacionalizadas) como `table`
  de 3 a 6 indicadores, o EMAE contra salarios reales, `line`.

**Dólar y cobertura**
- ¿Cuánta devaluación paga el mercado y conviene cubrirse? Futuros (`rofex`) contra
  tasa fija al mismo plazo: devaluación implícita contra tasa en pesos, `curve` o `table`.
- ¿Cuánto margen hay contra la banda? Mayorista contra techo y piso (`fx` bandas +
  `tc_mayorista`), `line` con `references`.
- ¿Qué pasa con las brechas? `brecha_ccl`, `brecha_mep`, `line` de 30 a 90 días.
- ¿El peso está caro o barato? `itcrm`, `line` larga con eventos.
- ¿Compra el BCRA y qué explica las reservas? `reservas_compras_divisas` y factores de
  `reservas_fac_*`, `bar`.

**Dinero y bancos**
- ¿Hay pesos sobrando o faltando? Factores de la base monetaria (`bm_factor_*`),
  depósitos del Tesoro en el BCRA, `bar` o `flow` si la cadena es la noticia.
- ¿Se mueven los depósitos? `depositos_privados_pesos`, plazo fijo contra vista, `line`.

**Fondos**
- ¿Hacia dónde va la plata? `serie_flujos` por subcategoría, `bar` con negativos.
- ¿Qué categoría le ganó a la inflación? `indice_categoria` + `serie_cer`, `line`
  normalizada a 100.

**Deuda y Tesoro**
- ¿Cómo salió la licitación? `deuda-publica` (licitaciones), `table` con corte por
  instrumento contra el secundario.
- ¿Qué vence y cuándo? `timeline` de vencimientos.
- ¿Cómo está el resultado fiscal? `resultado_primario`, `recaudacion_real_interanual`,
  `bar` mensual.

**Dólares y afuera**
- ¿Cómo está la curva en dólares? `curva_rendimientos` familia dólares, por
  legislación, `curve`.
- ¿Qué movió el riesgo país? `riesgo_pais` con eventos, `line`.
- ¿Qué pasa afuera que nos toca? Curva del Tesoro de EE.UU., índices, commodities y
  humor del mercado (La Pizarra), solo si cambia una decisión local.

## 4. Variedad e ideas

- Antes de elegir los visuales, mirar los de las últimas cinco ediciones:

  ```sql
  select market_date, c->>'kind' as tipo, c->>'title' as titulo
  from public.research_daily_editions, jsonb_array_elements(charts) c
  where status = 'published' order by market_date desc limit 15;
  ```

  No repetir el mismo gráfico (mismo dato y mismo tipo) que salió en esas ediciones,
  salvo que el dato haya cambiado la lectura; en ese caso, el título dice qué cambió.
- Cuando el informe de una casa trae un gráfico que cuenta algo bien, la idea se toma y
  el gráfico se rearma con datos de estas fuentes. Nunca se recorta ni se leen valores
  de su imagen.
- Cada edición prueba al menos una pregunta del menú que no se usó en la semana, si los
  datos del día la justifican.

## 5. En la entrega

Una línea de "Uso de fuentes": qué consultas del barrido se hicieron, cuáles fallaron o
estaban atrasadas, y qué visuales salieron de cada fuente.
