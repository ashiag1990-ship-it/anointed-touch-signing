import { SIGNERS, authenticate, readPdf, readJson, signedRecord, writeJson, validName, sendError, VERSION, EXPECTED_HASH } from '../lib/common.js';

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
    const { role } = await authenticate(req.query.k);
    const signer = SIGNERS.find(s => s.id === role);
    if (!signer) throw Object.assign(new Error('The administrator cannot sign for other parties.'), { status: 403 });

    const body = req.body || {};
    const ok = body.reviewed === true
      && Array.isArray(body.acks)
      && body.acks.length === signer.checks.length
      && body.acks.every(v => v === true)
      && validName(body.name, signer)
      && (signer.id !== 'homeowner' || validName(body.lien, signer));
    if (!ok) {
      throw Object.assign(new Error('Please review the agreement, select every acknowledgment, and type your full name exactly as stated in the contract.'), { status: 400 });
    }

    if (await signedRecord(signer.id)) {
      throw Object.assign(new Error('This party has already signed.'), { status: 409 });
    }

    if (!(await readJson('viewed/' + signer.id + '.json'))) {
      throw Object.assign(new Error('Please open and review the agreement before signing.'), { status: 403 });
    }

    readPdf(); // confirm the agreement is unchanged before recording a signature
    const record = {
      id: signer.id,
      name: body.name.trim(),
      role: signer.role,
      at: new Date().toISOString(),
      agreementHash: EXPECTED_HASH,
      version: VERSION,
      acknowledgments: signer.checks,
      lienSignature: signer.id === 'homeowner' ? body.lien.trim() : null,
      method: 'typed signature via private invitation link; identity is not independently verified'
    };
    await writeJson('signed/' + signer.id + '.json', record);
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).json({ ok: true, signedAt: record.at });
  } catch (err) {
    sendError(res, err);
  }
}
