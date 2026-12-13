import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { put, get } from '@vercel/blob';

export const EXPECTED_HASH = 'bc8f549b7de934e1e531adb58ccd597766f3674cf0b08de7ca2fada9d6edc73e';
export const VERSION = 'Bellard project / December 13, 2026 / corrected six-page contract';

export const SIGNERS = [
  {
    id: 'contractor', name: 'Dallas George Jr.', role: 'Contractor', expected: 'Dallas George Jr',
    checks: [
      'I consent to electronic records and signatures and intend my typed name to be my signature.',
      'I have reviewed the full agreement, including Exhibit A, and accept all contract terms as contractor.'
    ]
  },
  {
    id: 'homeowner', name: 'Tangela Bellard', role: 'Homeowner', expected: 'Tangela Bellard',
    checks: [
      'I consent to electronic records and signatures and intend my typed name to be my signature.',
      'I authorize the scope of work and accept Sections 7–9 and 11–16 as stated in the agreement, without assuming scheduled payment obligations.',
      'I will keep the driveway clear, provide access at 8:00 a.m., secure pets, keep the bathroom closed as directed, maintain safety barriers, and prevent unauthorized entry by household members and guests.',
      'I acknowledge that I have been provided the separate Notice of Lien Rights.'
    ]
  },
  {
    id: 'denzel', name: 'Denzel Leopaul', role: 'Responsible paying party (Denzel and Dallashia Leopaul)', expected: 'Denzel Leopaul',
    checks: [
      'I consent to electronic records and signatures and intend my typed name to be my signature.',
      'I have reviewed and accept all payment terms in Sections 4–6 and 13 and the joint financial responsibility of Denzel and Dallashia Leopaul.'
    ]
  },
  {
    id: 'dallashia', name: 'Dallashia Leopaul', role: 'Responsible paying party (Denzel and Dallashia Leopaul)', expected: 'Dallashia Leopaul',
    checks: [
      'I consent to electronic records and signatures and intend my typed name to be my signature.',
      'I have reviewed and accept all payment terms in Sections 4–6 and 13 and the joint financial responsibility of Denzel and Dallashia Leopaul.'
    ]
  }
];

export const PDF_PATH = path.join(process.cwd(), 'contract', 'agreement.pdf');

export function sha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function readPdf() {
  const bytes = fs.readFileSync(PDF_PATH);
  if (sha256(bytes) !== EXPECTED_HASH) throw httpError(500, 'Agreement integrity check failed.');
  return bytes;
}

export function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

export async function readJson(pathname) {
  const r = await get(pathname, { access: 'private' });
  if (!r || !r.stream) return null;
  return JSON.parse(await new Response(r.stream).text());
}

export async function writeJson(pathname, value) {
  await put(pathname, JSON.stringify(value, null, 2), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json'
  });
}

export async function loadConfig() {
  const cfg = await readJson('config.json');
  if (!cfg) throw httpError(503, 'Portal has not been initialized.');
  return cfg;
}

// Returns the role that owns the invitation token, or throws.
export async function authenticate(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    throw httpError(403, 'Invalid or missing private invitation.');
  }
  const cfg = await loadConfig();
  const given = Buffer.from(token);
  for (const [role, t] of Object.entries(cfg.tokens)) {
    const expected = Buffer.from(t);
    if (expected.length === given.length && crypto.timingSafeEqual(expected, given)) {
      return { role, cfg };
    }
  }
  throw httpError(403, 'Invalid or missing private invitation.');
}

export async function signedRecord(id) {
  return readJson('signed/' + id + '.json');
}

export function normalize(v) {
  return String(v).toLowerCase().replace(/[^a-z]/g, '');
}

export function validName(v, signer) {
  return typeof v === 'string' && v.trim().length > 0 && v.length <= 100 && normalize(v) === normalize(signer.expected);
}

export function baseUrl(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return proto + '://' + host;
}

export function sendError(res, err) {
  const status = err.status || 500;
  res.status(status).json({ error: status === 500 ? 'Server error. Please try again.' : err.message });
}
