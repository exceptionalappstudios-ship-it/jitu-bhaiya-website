// Reads a UPI payment screenshot and checks it against what we expect.
// It is a first check only: a screenshot can be edited, so the UPI reference (UTR)
// is shown so it can be matched against the payments received in PhonePe.
import { createWorker } from 'tesseract.js';
import sharp from 'sharp';

let workerPromise = null;
let queue = Promise.resolve();

function worker() {
  if (!workerPromise) {
    workerPromise = createWorker('eng').then(async (w) => {
      // Sparse text: payment screens are scattered labels, not paragraphs.
      await w.setParameters({ tessedit_pageseg_mode: '11' });
      return w;
    });
  }
  return workerPromise;
}

// One image at a time keeps memory low on the server.
export function readText(buffer) {
  const job = queue.then(async () => {
    const w = await worker();
    // Two passes: full size for small print, and a smaller copy because OCR often
    // misses very large text such as the big amount at the top of a payment screen.
    const base = sharp(buffer, { failOn: 'none' }).rotate().grayscale();
    const meta = await base.metadata();
    const big = await base.clone().resize({ width: Math.min(meta.width || 1080, 1400), withoutEnlargement: true }).png().toBuffer();
    const small = await base.clone().resize({ width: 480 }).png().toBuffer();
    const texts = [];
    for (const img of [big, small]) {
      const { data } = await w.recognize(img);
      texts.push(data.text || '');
    }
    return texts.join('\n');
  });
  queue = job.catch(() => {});
  return job;
}

const SUCCESS = /(payment\s+)?(successful|success|completed|paid\s+to|paid\s+successfully|sent\s+successfully|transaction\s+successful|money\s+sent)/i;
const FAILURE = /(failed|declined|pending|processing|cancelled|canceled|unsuccessful|reversed|refund)/i;

function findUtr(text) {
  // 12-digit UPI reference, sometimes printed in groups ("4365 1234 5678").
  const candidates = [];
  const re = /(?<!\d)(\d[\d ]{10,16}\d)(?!\d)/g;
  let m;
  while ((m = re.exec(text))) {
    const digits = m[1].replace(/ /g, '');
    // Skip phone numbers written with the country code (+91 98765 43210).
    const phoneLike = /^91[6-9]/.test(digits) && /\+\s*$/.test(text.slice(Math.max(0, m.index - 2), m.index));
    if (digits.length === 12 && !phoneLike) candidates.push({ digits, at: m.index });
  }
  if (!candidates.length) return null;
  // Prefer the one written next to a UPI / UTR / reference label.
  const labelled = candidates.find((c) => /(utr|upi|ref|transaction|txn)/i.test(text.slice(Math.max(0, c.at - 80), c.at)));
  return (labelled || candidates[0]).digits;
}

function amountFound(text, amount) {
  const want = String(amount);
  const withComma = Number(amount).toLocaleString('en-IN');
  const nums = text.replace(/[,]/g, '').match(/\d+(?:\.\d{1,2})?/g) || [];
  return nums.some((n) => {
    const v = n.replace(/\.0+$/, '');
    // OCR often reads the rupee sign as a leading 3, 2 or 7.
    return v === want || v === `3${want}` || v === `2${want}` || v === `7${want}`;
  }) || text.includes(withComma);
}

export function assess(text, { amount, upiId, upiName }) {
  const flat = text.replace(/\s+/g, ' ');
  const reasons = [];
  const idPart = (upiId || '').split('@')[0].toLowerCase();
  const nameWords = (upiName || '').toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const lower = flat.toLowerCase();
  const payeeOk = (idPart && lower.includes(idPart)) || (nameWords.length && nameWords.every((w) => lower.includes(w)));
  const success = SUCCESS.test(flat);
  const failure = FAILURE.test(flat);
  const amountOk = amountFound(flat, amount);
  const utr = findUtr(text);

  if (!flat.trim()) reasons.push("Couldn't read the image");
  if (!success) reasons.push('No "successful / completed" wording');
  if (failure) reasons.push('Says failed, pending or declined');
  if (!amountOk) reasons.push(`₹${amount} not found`);
  if (!payeeOk) reasons.push(`Payee ${upiName || upiId} not found`);
  if (!utr) reasons.push('No 12-digit UPI reference found');

  return { ok: reasons.length === 0, reasons, utr, amountOk, payeeOk, success, failure, checkedAt: new Date().toISOString() };
}
