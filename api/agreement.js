import { authenticate, readPdf, sendError } from '../lib/common.js';

export default async function handler(req, res) {
  try {
    await authenticate(req.query.k);
    const bytes = readPdf();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="Anointed_Touch_Home_Improvement_LLC_Contract_Updated.pdf"');
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).send(Buffer.from(bytes));
  } catch (err) {
    sendError(res, err);
  }
}
