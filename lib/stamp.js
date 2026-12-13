import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { readPdf } from './common.js';

// Signature placement on the original agreement (PDF points; origin at bottom-left).
// Each entry places a signer's typed signature just above a signature line, with the
// signing timestamp beside it on the date line. Page indexes are zero-based.
const PLACEMENTS = {
  denzel:     [{ page: 1, x: 50, y: 172, dateX: 425, field: 'name' }],
  dallashia:  [{ page: 1, x: 50, y: 134, dateX: 425, field: 'name' }],
  contractor: [{ page: 2, x: 50, y: 133, dateX: 425, field: 'name' }],
  homeowner:  [
    { page: 2, x: 50, y: 171, dateX: 425, field: 'name' },
    { page: 4, x: 50, y: 353, dateX: 425, field: 'lienSignature' }
  ]
};

// Returns the original agreement with each recorded signature drawn on its signature line.
// The original file is verified first; the stamps are added to a copy.
export async function stampAgreement(records) {
  const pdf = await PDFDocument.load(readPdf());
  const italic = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const small = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = pdf.getPages();
  const ink = rgb(0.05, 0.12, 0.35);

  for (const [id, rec] of Object.entries(records)) {
    if (!rec || !PLACEMENTS[id]) continue;
    for (const p of PLACEMENTS[id]) {
      const text = rec[p.field];
      if (!text) continue;
      const page = pages[p.page];
      page.drawText(text, { x: p.x, y: p.y, size: 18, font: italic, color: ink });
      const stamp = 'Signed ' + new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Chicago', year: 'numeric', month: 'long', day: 'numeric',
        hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
      }).format(new Date(rec.at));
      page.drawText(stamp, { x: p.dateX, y: p.y, size: 8, font: small, color: ink });
    }
  }
  return pdf.save();
}
