// Renders an edition JSON (same shape as a research_daily_editions row) to the official PDF.
// Usage, from the repo root: npx --yes tsx scripts/render-research-pdf.cts edicion.json salida.pdf
const { renderToFile } = require("@react-pdf/renderer");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const [, , fixture, out] = process.argv;
if (!fixture || !out) { console.error("Uso: npx --yes tsx scripts/render-research-pdf.cts edicion.json salida.pdf"); process.exit(2); }
const { ResearchPDF } = require(path.join(process.cwd(), "src/components/pdf/ResearchPDF.tsx"));
renderToFile(ResearchPDF({ edition: JSON.parse(readFileSync(fixture, "utf8")) }), out).then(() => console.log("rendered", out));
