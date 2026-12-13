import crypto from 'node:crypto';
import { SIGNERS, readPdf, readJson, writeJson, sendError, baseUrl, VERSION, EXPECTED_HASH } from '../lib/common.js';

// One-time initialization. Requires the SETUP_KEY environment variable.
export default async function handler(req, res) {
  try {
    if (!process.env.SETUP_KEY || req.query.key !== process.env.SETUP_KEY) {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    if (await readJson('config.json')) {
      return res.status(409).json({ error: 'Already initialized. Signing records are not reset.' });
    }
    readPdf(); // fails unless the contract matches the approved fingerprint
    const tokens = {};
    for (const id of ['admin', ...SIGNERS.map(s => s.id)]) {
      tokens[id] = crypto.randomBytes(32).toString('hex');
    }
    await writeJson('config.json', { version: VERSION, hash: EXPECTED_HASH, tokens, createdAt: new Date().toISOString() });
    const base = baseUrl(req);
    const links = { admin: base + '/?k=' + tokens.admin };
    SIGNERS.forEach(s => { links[s.id] = base + '/?k=' + tokens[s.id]; });
    res.status(200).json({ links });
  } catch (err) {
    sendError(res, err);
  }
}
