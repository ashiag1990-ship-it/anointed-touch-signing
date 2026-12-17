import fs from 'fs';
import path from 'path';
import { authenticate, sendError } from '../lib/common.js';

// Receipt photos from the contractor's receipt book. Served only to someone holding a valid private link.
const RECEIPTS = {
  '451250': 'receipts/451250.jpg',
  '451251': 'receipts/451251.jpg',
  'HD-15913': 'receipts/HD-15913.jpg',
};

export default async function handler(req, res) {
  try {
    await authenticate(req.query.k);
    const file = RECEIPTS[req.query.no];
    if (!file) return res.status(404).send('Receipt not found.');
    const bytes = fs.readFileSync(path.join(process.cwd(), file));
    res.setHeader('Content-Type', 'image/jpeg');
    const disposition = req.query.download === '1' ? 'attachment' : 'inline';
    res.setHeader('Content-Disposition', disposition + '; filename="Receipt_No_' + req.query.no + '.jpg"');
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).send(bytes);
  } catch (err) {
    sendError(res, err);
  }
}
