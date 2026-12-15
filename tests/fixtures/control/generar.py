"""Casos del control editorial (A5, G4, G6, G8/G9). Parte de valida.json y cambia una sola cosa
por caso. Uso: python3 generar.py. Esperado: los nombres que empiezan con "pasa-" salen con
código 0 y el resto con código 1 (node scripts/lint-research-edition.mjs <archivo>)."""
import json, copy, os
here = os.path.dirname(os.path.abspath(__file__))
base = json.load(open(os.path.join(here, "valida.json"), encoding="utf-8"))
def case(name, change):
    d = copy.deepcopy(base); change(d)
    json.dump(d, open(os.path.join(here, name + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
note = lambda d: d["briefing"]["strategyNote"]
def mentions(n, weekly):
    def f(d):
        d["briefing"]["weeklyOpening"] = weekly
        if weekly:  # martes 22/12 con lunes 21/12 feriado: primera apertura de la semana
            d["market_date"], d["published_at"] = "2026-12-18", "2026-12-22T11:45:00Z"
            note(d).update(market_date="2026-12-18", date="2026-12-18")
        extra = " ".join(["Alberdi espera una desaceleración."] * n)
        d["body"] = d["body"].replace("Breves:", extra + "\n\nBreves:")
    return f
case("falla-sin-fuentes", lambda d: d.update(sources=[]))
case("falla-sin-lectura", lambda d: d["briefing"].pop("strategyNote"))
case("falla-sin-escenarios", lambda d: note(d).update(scenarios=[]))
case("falla-sin-disparadores", lambda d: note(d).update(triggers=[]))
case("falla-sin-que-significa", lambda d: note(d).update(sections=[s for s in note(d)["sections"] if "significa" not in s["title"]]))
case("falla-sin-para-nosotros", lambda d: note(d).update(sections=[s for s in note(d)["sections"] if s["title"] != "Para nosotros"]))
case("falla-que-significa-corto", lambda d: note(d)["sections"][0].update(text="Conversación corta con quienes tienen pesos: la tasa fija corta no paga premio."))
case("falla-riesgo-972000", lambda d: d["briefing"]["metrics"][0].update(value="972000 pb"))
case("falla-cero-visuales", lambda d: d.update(charts=[]))
case("falla-un-visual-sin-excepcion", lambda d: d.update(charts=d["charts"][:1]))
case("pasa-un-visual-con-excepcion", lambda d: (d.update(charts=d["charts"][:1]), d["briefing"].update(visualException={"fuente": "Fonditos", "fecha": "2026-12-14", "motivo": "sin respuesta desde las 18:40; curvas no disponibles", "afectado": "curva de tasa fija contra CER"})))
case("falla-caucion-vs-plazo-fijo", lambda d: d.update(body=d["body"].replace("Breves:", "La caución rinde más que el plazo fijo a 30 días.\n\nBreves:")))
# La base ya nombra a PPI y a Alberdi una vez cada uno (2 menciones).
case("pasa-menciones-diario-3", mentions(1, False))
case("falla-menciones-diario-4", mentions(2, False))
case("pasa-menciones-semanal-martes-4", mentions(2, True))
case("falla-menciones-semanal-martes-5", mentions(3, True))
print("listo")
