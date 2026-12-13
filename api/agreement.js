import { SIGNERS, authenticate, readPdf, writeJson, sendError } from '../lib/common.js';

export default async function handler(req, res) {
  try {
    const { role } = await authenticate(req.query.k);
    const bytes = readPdf();
    // Record that this signer opened the agreement; signing is blocked until this is recorded.
    if (SIGNERS.some(s => s.id === role)) {
      await writeJson('viewed/' + role + '.json', { at: new Date().toISOString() });
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="Anointed_Touch_Home_Improvement_LLC_Contract_Updated.pdf"');
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).send(Buffer.from(bytes));
  } catch (err) {
    sendError(res, err);
  }
}
