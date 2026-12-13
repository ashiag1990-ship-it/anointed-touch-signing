import { SIGNERS, authenticate, loadConfig, readJson, signedRecord, sendError, baseUrl, VERSION } from '../lib/common.js';

export default async function handler(req, res) {
  try {
    const { role, cfg } = await authenticate(req.query.k);
    const people = [];
    for (const s of SIGNERS) {
      const rec = await signedRecord(s.id);
      people.push({ id: s.id, name: s.name, role: s.role, signed: !!rec, signedAt: rec ? rec.at : null });
    }
    const own = SIGNERS.find(s => s.id === role);
    const ownState = own
      ? {
          id: own.id,
          name: own.name,
          checks: own.checks,
          signed: people.find(p => p.id === own.id).signed,
          viewed: !!(await readJson('viewed/' + own.id + '.json'))
        }
      : null;
    // The payment receipt is not sensitive: every party can see whether the initial payment is confirmed.
    const receipt = await readJson('receipt.json');
    const links = role === 'admin'
      ? SIGNERS.map(s => ({ name: s.name, url: baseUrl(req) + '/?k=' + cfg.tokens[s.id] }))
      : [];
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).json({
      version: VERSION,
      admin: role === 'admin',
      own: ownState,
      people,
      complete: people.every(p => p.signed),
      receipt,
      links
    });
  } catch (err) {
    sendError(res, err);
  }
}
