import { authenticate, readJson, writeJson, sendError } from '../lib/common.js';

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
    const { role } = await authenticate(req.query.k);
    if (role !== 'contractor') throw Object.assign(new Error('Only the contractor can confirm receipt.'), { status: 403 });
    if (req.body?.confirmed !== true) throw Object.assign(new Error('Please confirm receipt first.'), { status: 400 });
    if (await readJson('receipt.json')) throw Object.assign(new Error('Receipt already recorded.'), { status: 409 });
    const receipt = {
      by: 'Dallas George Jr.',
      at: new Date().toISOString(),
      amount: 4540,
      description: 'Actual receipt confirmed: $2,740 labor + $1,800 materials.'
    };
    await writeJson('receipt.json', receipt);
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).json({ ok: true, receipt });
  } catch (err) {
    sendError(res, err);
  }
}
