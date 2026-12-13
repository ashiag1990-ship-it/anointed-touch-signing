import { SIGNERS, authenticate, signedRecord, writeJson, sendError } from '../lib/common.js';
import { stampAgreement } from '../lib/stamp.js';

export default async function handler(req, res) {
  try {
    const { role } = await authenticate(req.query.k);
    // Record that this signer opened the agreement; signing is blocked until this is recorded.
    if (SIGNERS.some(s => s.id === role)) {
      await writeJson('viewed/' + role + '.json', { at: new Date().toISOString() });
    }
    // Show every signature recorded so far on the contract itself.
    const records = {};
    for (const s of SIGNERS) records[s.id] = await signedRecord(s.id);
    const bytes = await stampAgreement(records);
    res.setHeader('Content-Type', 'application/pdf');
    const disposition = req.query.download === '1' ? 'attachment' : 'inline';
    res.setHeader('Content-Disposition', disposition + '; filename="Anointed_Touch_Home_Improvement_LLC_Contract_Updated.pdf"');
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).send(Buffer.from(bytes));
  } catch (err) {
    sendError(res, err);
  }
}
