"""Genera los PDF de prueba del control de armado (scripts/check-research-pdf.mjs).
Geometría de ResearchPDF.tsx: A4 595x842 pt, contenido x 40-555 / y 96-798 (desde arriba),
encabezado arriba de y=90 y pie en y≈818. Uso: python3 generar.py (escribe junto a este archivo).
Esperado: valido.pdf → 0; todos los demás → 1."""
import os
from reportlab.pdfgen import canvas
H = 842
here = os.path.dirname(os.path.abspath(__file__))
def page(c, body_to=780, extra=None, header=True, body=True, x=40):
    if header:
        c.setFont("Helvetica", 7); c.drawString(452, H - 38, "FA RESEARCH · DAILY"); c.drawString(40, H - 818 - 7, "FA Research · Amauta Inversiones Financieras")
    if body:
        c.setFont("Helvetica", 10)
        y = 110
        while y <= body_to:
            c.drawString(x, H - y, "Texto de prueba del informe diario con un renglón de largo normal."); y += 14.5
    if extra: extra(c)
    c.showPage()
def doc(name, pages):
    c = canvas.Canvas(os.path.join(here, name), pagesize=(595, H))
    for p in pages: page(c, **p)
    c.save()
def at(x, y, text, size=10, font="Helvetica"):
    return lambda c: (c.setFont(font, size), c.drawString(x, H - y, text))
doc("valido.pdf", [{}, {"body_to": 400}])
doc("margen-izquierdo.pdf", [{"extra": at(12, 300, "Este renglón empieza fuera del margen izquierdo.")}, {"body_to": 300}])
doc("margen-derecho.pdf", [{"extra": at(400, 300, "Este renglón se pasa del margen derecho de la hoja útil.")}, {"body_to": 300}])
doc("margen-superior.pdf", [{"extra": at(40, 10, "Renglón pegado al borde superior.")}, {"body_to": 300}])
doc("margen-inferior.pdf", [{"extra": at(40, 838, "Renglón pegado al borde inferior.")}, {"body_to": 300}])
doc("titulo-huerfano.pdf", [{"body_to": 740, "extra": at(40, 775, "03 Un título que queda solo al pie", 15, "Helvetica-Bold")}, {"body_to": 300}])
doc("portada-derramada.pdf", [{}, {"body_to": 500, "x": 40, "extra": at(183, 104, "Canje que ordena. Una tarjeta de la portada que se pasó.", 8.5)}])
doc("pagina-vacia.pdf", [{}, {"body": False}, {"body_to": 300}])
doc("hueco.pdf", [{}, {"body_to": 330}, {"body_to": 500}])
print("listo")
