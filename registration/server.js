// Resolution Session 2027: registration flow + MAGIC 365 app.
// One small Express server with a Postgres database.
import express from 'express';
import multer from 'multer';
import pg from 'pg';
import QRCode from 'qrcode';
import * as webpush from 'web-push';
import crypto from 'node:crypto';
import path from 'node:path';
import { readText, assess } from './verify.js';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;

const config = {
  port: Number(env.PORT || 3000),
  priceEarly: Number(env.PRICE_EARLY || env.PRICE || 801),
  priceRegular: Number(env.PRICE_REGULAR || 1111),
  // Early Bird runs through 27 Dec 2026 (IST); from 28 Dec the regular price applies.
  earlyBirdEnds: new Date(env.EARLY_BIRD_ENDS || '2026-12-28T00:00:00+05:30'),
  seats: Number(env.SEATS || 150),
  upiId: env.UPI_ID || '',
  upiName: env.UPI_NAME || 'Jitendra Khimlani',
  waToken: env.WHATSAPP_TOKEN || '',
  waPhoneId: env.WHATSAPP_PHONE_NUMBER_ID || '',
  waTemplate: env.WHATSAPP_OTP_TEMPLATE || 'login_code',
  waTemplateLang: env.WHATSAPP_OTP_LANGUAGE || 'en',
  waApiBase: env.WHATSAPP_API_BASE || 'https://graph.facebook.com/v23.0',
  adminUser: env.ADMIN_USER || 'jbadmin',
  adminPassword: env.ADMIN_PASSWORD || '',
  scannerUser: env.SCANNER_USER || 'scanner',
  scannerPassword: env.SCANNER_PASSWORD || '',
  autoApprove: env.AUTO_APPROVE === 'true',
  vapidPublic: env.VAPID_PUBLIC_KEY || '',
  vapidPrivate: env.VAPID_PRIVATE_KEY || '',
  vapidSubject: env.VAPID_SUBJECT || 'https://jitendrakhimlani.com/magic365/',
};

// WhatsApp OTP turns on by itself once both WhatsApp keys are set (AUTH_MODE=number forces it off).
config.authMode = env.AUTH_MODE === 'number' ? 'number'
  : (config.waToken && config.waPhoneId ? 'otp' : 'number');

function pricing(now = new Date()) {
  const early = now < config.earlyBirdEnds;
  return { early, amount: early ? config.priceEarly : config.priceRegular };
}

if (config.vapidPublic && config.vapidPrivate) {
  webpush.setVapidDetails(config.vapidSubject, config.vapidPublic, config.vapidPrivate);
}

const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.DATABASE_URL && !/localhost|127\.0\.0\.1|railway\.internal/.test(env.DATABASE_URL)
    ? { rejectUnauthorized: false }
    : false,
});

async function migrate() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS registrations (
      id            SERIAL PRIMARY KEY,
      token         TEXT UNIQUE NOT NULL,
      phone         TEXT UNIQUE NOT NULL,
      name          TEXT,
      age           INTEGER,
      notes         TEXT,
      city          TEXT,
      amount        INTEGER NOT NULL,
      status        TEXT NOT NULL DEFAULT 'started',
      screenshot    BYTEA,
      screenshot_type TEXT,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
      paid_at       TIMESTAMPTZ,
      reviewed_at   TIMESTAMPTZ
    );
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS city TEXT;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS first_name TEXT;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS last_name TEXT;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS aol_done BOOLEAN;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS reference TEXT;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS utr TEXT;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS auto_check JSONB;
    CREATE INDEX IF NOT EXISTS registrations_utr ON registrations (utr);
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS checkin_code TEXT UNIQUE;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS pass_code TEXT UNIQUE;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS pass_msg_sent_at TIMESTAMPTZ;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS admin_note TEXT;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS waitlist_at TIMESTAMPTZ;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS seat_offered BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS approved_by TEXT;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS auto_reviewed_at TIMESTAMPTZ;
    ALTER TABLE registrations ADD COLUMN IF NOT EXISTS verified_phone BOOLEAN NOT NULL DEFAULT false;
    CREATE TABLE IF NOT EXISTS otp_codes (
      phone         TEXT PRIMARY KEY,
      code_hash     TEXT NOT NULL,
      expires_at    TIMESTAMPTZ NOT NULL,
      attempts      INTEGER NOT NULL DEFAULT 0,
      sent_count    INTEGER NOT NULL DEFAULT 1,
      window_start  TIMESTAMPTZ NOT NULL DEFAULT now(),
      last_sent_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id            SERIAL PRIMARY KEY,
      registration_id INTEGER REFERENCES registrations(id) ON DELETE CASCADE,
      endpoint      TEXT UNIQUE NOT NULL,
      subscription  JSONB NOT NULL,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id            SERIAL PRIMARY KEY,
      title         TEXT NOT NULL,
      body          TEXT NOT NULL,
      url           TEXT,
      audience      TEXT NOT NULL DEFAULT 'all',
      sent          INTEGER NOT NULL DEFAULT 0,
      failed        INTEGER NOT NULL DEFAULT 0,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE notifications ADD COLUMN IF NOT EXISTS registration_id INTEGER REFERENCES registrations(id) ON DELETE CASCADE;
    CREATE TABLE IF NOT EXISTS app_events (
      id            SERIAL PRIMARY KEY,
      registration_id INTEGER REFERENCES registrations(id) ON DELETE CASCADE,
      kind          TEXT NOT NULL,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  // Older approvals: work out who approved them (the auto check finishes within a minute of upload).
  await pool.query(`
    UPDATE registrations SET approved_by = CASE
      WHEN auto_check->>'manual' = 'true' THEN 'manual'
      WHEN (auto_check->>'ok') = 'true' AND reviewed_at - paid_at < interval '2 minutes' THEN 'auto'
      ELSE 'admin' END
    WHERE status = 'verified' AND approved_by IS NULL`);
  // Short pass codes for everyone already approved.
  const { rows: need } = await pool.query(`SELECT id FROM registrations WHERE status = 'verified' AND pass_code IS NULL`);
  for (const r of need) await ensurePassCode(r.id);
}

// Statuses: started -> details -> submitted (screenshot sent) -> verified | rejected
const TAKES_A_SEAT = ['submitted', 'verified'];

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '50kb' }));
// The app uses relative links, so it also works behind jitendrakhimlani.com/m365 (a Cloudflare Worker
// forwards /m365/* to /magic365/*). Serve the shared API, images and styles under /magic365/ too.
app.use((req, _res, next) => {
  if (/^\/magic365\/(api\/|img\/|styles\.css)/.test(req.url)) req.url = req.url.slice('/magic365'.length);
  next();
});
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/(jpeg|png|webp|heic|heif)$/.test(file.mimetype)),
});

// ---------- helpers ----------
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function normalisePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2)
    : digits.length === 11 && digits.startsWith('0') ? digits.slice(1)
    : digits;
  return /^[6-9]\d{9}$/.test(local) ? `+91${local}` : null;
}

function clean(s, max) {
  return String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

async function seatsTaken() {
  const { rows } = await pool.query(
    'SELECT count(*)::int AS n FROM registrations WHERE status = ANY($1)', [TAKES_A_SEAT]);
  return rows[0].n;
}

async function byToken(token) {
  if (!token || typeof token !== 'string' || token.length > 64) return null;
  const { rows } = await pool.query(
    `SELECT id, token, phone, name, first_name, last_name, aol_done, reference, age, notes, city, amount, status, created_at, paid_at,
            waitlist_at, seat_offered, checked_in_at
       FROM registrations WHERE token = $1`, [token]);
  return rows[0] || null;
}

// Anyone who hasn't paid yet sees today's price (₹1,111 from 28 Dec 00:00 IST).
const dueAmount = (r) => (['submitted', 'verified'].includes(r.status) ? r.amount : pricing().amount);

function publicView(r) {
  return {
    token: r.token, phone: r.phone, name: r.name, firstName: r.first_name, lastName: r.last_name,
    aolDone: r.aol_done, reference: r.reference, age: r.age, notes: r.notes, city: r.city,
    amount: dueAmount(r), status: r.status, seatOffered: Boolean(r.seat_offered),
  };
}
// Place on the waiting list, counted among people still waiting (first come, first served).
async function waitlistPosition(r) {
  if (r.status !== 'waitlist' || !r.waitlist_at) return null;
  const { rows } = await pool.query(
    `SELECT count(*)::int AS n FROM registrations w, registrations me
      WHERE me.id = $1 AND w.status = 'waitlist' AND (w.waitlist_at, w.id) <= (me.waitlist_at, me.id)`, [r.id]);
  return rows[0].n;
}
async function view(r) {
  const v = publicView(r);
  if (r.status === 'waitlist') v.waitlistPosition = await waitlistPosition(r);
  return v;
}
// Seats are full and this person hasn't been offered one: their request joins the waiting list.
async function toWaitlistIfFull(r) {
  if (r.seat_offered || !['started', 'details'].includes(r.status) || !r.name) return r;
  if (await seatsTaken() < config.seats) return r;
  const { rows } = await pool.query(
    `UPDATE registrations SET status = 'waitlist', waitlist_at = COALESCE(waitlist_at, now()) WHERE id = $1 RETURNING *`, [r.id]);
  return rows[0];
}

function upiLink(r) {
  const params = new URLSearchParams({
    pa: config.upiId, pn: config.upiName, am: String(r.amount), cu: 'INR',
    tn: `Resolution Session 2027 ${r.phone.slice(-4)}`,
  });
  return `upi://pay?${params.toString().replace(/\+/g, '%20')}`;
}

// ---------- public API ----------
app.get('/healthz', wrap(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ ok: true });
}));

app.get('/api/config', wrap(async (_req, res) => {
  const taken = await seatsTaken();
  const p = pricing();
  res.json({
    price: p.amount, earlyBird: p.early, earlyBirdEnds: config.earlyBirdEnds.toISOString(),
    priceEarly: config.priceEarly, priceRegular: config.priceRegular, seats: config.seats, seatsLeft: Math.max(0, config.seats - taken),
    authMode: config.authMode, upiReady: Boolean(config.upiId),
    pushKey: config.vapidPublic || null,
  });
}));

async function startRegistration(phone, verified, res) {
  const existing = await pool.query('SELECT * FROM registrations WHERE phone = $1', [phone]);
  if (existing.rows[0]) {
    if (verified) await pool.query('UPDATE registrations SET verified_phone = true WHERE id = $1', [existing.rows[0].id]);
    return res.json(await view(existing.rows[0]));
  }
  const token = crypto.randomBytes(18).toString('base64url');
  const { rows } = await pool.query(
    `INSERT INTO registrations (token, phone, amount, verified_phone) VALUES ($1, $2, $3, $4)
     ON CONFLICT (phone) DO UPDATE SET phone = EXCLUDED.phone RETURNING *`,
    [token, phone, pricing().amount, verified]);
  return res.status(201).json(await view(rows[0]));
}

// Step 1 (number-only mode): WhatsApp number, no code.
app.post('/api/start', wrap(async (req, res) => {
  if (config.authMode === 'otp') return res.status(400).json({ error: 'Please verify your number with the WhatsApp code.' });
  const phone = normalisePhone(req.body?.phone);
  if (!phone) return res.status(400).json({ error: 'Please enter a valid 10-digit WhatsApp number.' });
  return startRegistration(phone, false, res);
}));

// Step 1 (OTP mode): send a 4-digit code on WhatsApp, then verify it.
const hashCode = (phone, code) => crypto.createHash('sha256').update(`${phone}:${code}:${config.waToken}`).digest('hex');
const ipHits = new Map();
function ipLimited(ip) {
  const now = Date.now();
  const hits = (ipHits.get(ip) || []).filter((t) => now - t < 3600_000);
  hits.push(now);
  ipHits.set(ip, hits);
  if (ipHits.size > 5000) ipHits.clear();
  return hits.length > 15;
}

async function sendWhatsAppCode(phone, code) {
  const res = await fetch(`${config.waApiBase}/${config.waPhoneId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.waToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: phone.replace('+', ''),
      type: 'template',
      template: {
        name: config.waTemplate,
        language: { code: config.waTemplateLang },
        components: [
          { type: 'body', parameters: [{ type: 'text', text: code }] },
          { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: code }] },
        ],
      },
    }),
  });
  if (!res.ok) {
    console.error('WhatsApp send failed', res.status, (await res.text()).slice(0, 500));
    throw Object.assign(new Error('wa'), { wa: true });
  }
}

app.post('/api/otp/send', wrap(async (req, res) => {
  if (config.authMode !== 'otp') return res.status(400).json({ error: 'Codes are not switched on yet.' });
  const phone = normalisePhone(req.body?.phone);
  if (!phone) return res.status(400).json({ error: 'Please enter a valid 10-digit WhatsApp number.' });
  if (ipLimited(req.ip)) return res.status(429).json({ error: 'Too many tries. Please wait a while and try again.' });
  const { rows } = await pool.query('SELECT * FROM otp_codes WHERE phone = $1', [phone]);
  const prev = rows[0];
  const now = Date.now();
  if (prev && now - new Date(prev.last_sent_at).getTime() < 30_000) {
    return res.status(429).json({ error: 'Please wait 30 seconds before asking for a new code.' });
  }
  const inWindow = prev && now - new Date(prev.window_start).getTime() < 3600_000;
  if (inWindow && prev.sent_count >= 5) {
    return res.status(429).json({ error: 'Too many codes for this number. Please try again in an hour.' });
  }
  const code = String(crypto.randomInt(0, 10000)).padStart(4, '0');
  try { await sendWhatsAppCode(phone, code); } catch {
    return res.status(502).json({ error: "We couldn't send the code on WhatsApp. Please check the number and try again." });
  }
  await pool.query(
    `INSERT INTO otp_codes (phone, code_hash, expires_at, attempts, sent_count, window_start, last_sent_at)
     VALUES ($1, $2, now() + interval '10 minutes', 0, 1, now(), now())
     ON CONFLICT (phone) DO UPDATE SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at, attempts = 0,
       sent_count = CASE WHEN $3 THEN otp_codes.sent_count + 1 ELSE 1 END,
       window_start = CASE WHEN $3 THEN otp_codes.window_start ELSE now() END,
       last_sent_at = now()`,
    [phone, hashCode(phone, code), Boolean(inWindow)]);
  res.json({ ok: true, phone });
}));

app.post('/api/otp/verify', wrap(async (req, res) => {
  if (config.authMode !== 'otp') return res.status(400).json({ error: 'Codes are not switched on yet.' });
  const phone = normalisePhone(req.body?.phone);
  const code = String(req.body?.code || '').replace(/\D/g, '');
  if (!phone || code.length !== 4) return res.status(400).json({ error: 'Please enter the 4-digit code.' });
  const { rows } = await pool.query(
    `UPDATE otp_codes SET attempts = attempts + 1 WHERE phone = $1 RETURNING *`, [phone]);
  const row = rows[0];
  if (!row || new Date(row.expires_at) < new Date()) {
    return res.status(400).json({ error: 'That code has expired. Please ask for a new one.' });
  }
  if (row.attempts > 5) return res.status(429).json({ error: 'Too many wrong tries. Please ask for a new code.' });
  const a = Buffer.from(row.code_hash, 'hex');
  const b = Buffer.from(hashCode(phone, code), 'hex');
  if (!crypto.timingSafeEqual(a, b)) return res.status(400).json({ error: "That code doesn't match. Please check and try again." });
  await pool.query('DELETE FROM otp_codes WHERE phone = $1', [phone]);
  return startRegistration(phone, true, res);
}));

app.get('/api/registration/:token', wrap(async (req, res) => {
  const r = await byToken(req.params.token);
  if (!r) return res.status(404).json({ error: 'Registration not found.' });
  res.json(await view(r));
}));

// Step 2: details.
app.post('/api/registration/:token/details', wrap(async (req, res) => {
  const r = await byToken(req.params.token);
  if (!r) return res.status(404).json({ error: 'Registration not found.' });
  // Same fields as last year's Google Form, plus city and notes.
  const firstName = clean(req.body?.firstName, 40);
  const lastName = clean(req.body?.lastName, 40);
  const name = clean(`${firstName} ${lastName}`, 81);
  const reference = clean(req.body?.reference, 200);
  const aol = req.body?.aolDone;
  const aolDone = aol === true || aol === 'yes' ? true : aol === false || aol === 'no' ? false : null;
  const age = Number.parseInt(req.body?.age, 10);
  const notes = clean(req.body?.notes, 500);
  const city = clean(req.body?.city, 60);
  if (city.length < 2) return res.status(400).json({ error: 'Please enter your city.' });
  if (aolDone === null) return res.status(400).json({ error: 'Please tell us if you have done an Art of Living program.' });
  if (reference.length < 2) return res.status(400).json({ error: 'Please tell us how you heard about the session.' });
  if (!firstName) return res.status(400).json({ error: 'Please enter your first name.' });
  if (!lastName) return res.status(400).json({ error: 'Please enter your last name.' });
  if (!Number.isInteger(age) || age < 18 || age > 100) {
    return res.status(400).json({ error: 'The session is for ages 18 and above.' });
  }
  const status = r.status === 'started' ? 'details' : r.status;
  const { rows } = await pool.query(
    `UPDATE registrations SET name = $2, age = $3, notes = $4, status = $5, city = $6,
       first_name = $7, last_name = $8, aol_done = $9, reference = $10 WHERE id = $1 RETURNING *`,
    [r.id, name, age, notes || null, status, city, firstName, lastName, aolDone, reference]);
  res.json(await view(await toWaitlistIfFull(rows[0])));
}));

// Step 3: payment details + QR.
app.get('/api/registration/:token/payment', wrap(async (req, res) => {
  let r = await byToken(req.params.token);
  if (!r) return res.status(404).json({ error: 'Registration not found.' });
  r = await toWaitlistIfFull(r);
  if (r.status === 'waitlist') return res.json({ waitlist: true, registration: await view(r) });
  const p = pricing();
  if (!['submitted', 'verified'].includes(r.status) && r.amount !== p.amount) {
    await pool.query('UPDATE registrations SET amount = $2 WHERE id = $1', [r.id, p.amount]);
    r.amount = p.amount;
  }
  if (!config.upiId) return res.json({ ready: false, amount: r.amount, earlyBird: p.early });
  const link = upiLink(r);
  const qr = await QRCode.toString(link, {
    type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#06331a', light: '#ffffff' },
  });
  res.json({ ready: true, amount: r.amount, earlyBird: p.early, upiId: config.upiId, upiName: config.upiName, link, qr });
}));

// Step 4: payment screenshot.
app.post('/api/registration/:token/screenshot', upload.single('screenshot'), wrap(async (req, res) => {
  const r = await byToken(req.params.token);
  if (!r) return res.status(404).json({ error: 'Registration not found.' });
  if (!r.name) return res.status(400).json({ error: 'Please fill in your details first.' });
  if (!req.file) return res.status(400).json({ error: 'Please choose a screenshot image (JPG or PNG, up to 8 MB).' });
  if (r.status === 'waitlist') return res.status(409).json({ error: "You're on the waiting list. We'll message you if a seat opens up." });
  if (!r.seat_offered && r.status !== 'submitted' && r.status !== 'verified' && await seatsTaken() >= config.seats) {
    return res.status(409).json({ error: 'All seats were just taken. We will refund you; please message us on WhatsApp.' });
  }
  const status = r.status === 'verified' ? 'verified' : 'submitted';
  const { rows } = await pool.query(
    `UPDATE registrations SET screenshot = $2, screenshot_type = $3, status = $4, paid_at = now(),
       auto_check = NULL, utr = NULL
      WHERE id = $1 RETURNING *`,
    [r.id, req.file.buffer, req.file.mimetype, status]);
  res.json(await view(rows[0]));
  // Read the screenshot in the background; the person doesn't wait for it.
  checkScreenshot(r.id).catch((e) => console.error('Screenshot check failed', e.message));
}));

// Check-in ticket: a QR for approved seats, scanned at the door from the admin console.
const TICKET_PREFIX = 'RS27-';
// Short pass code (person asked 2027-01-02): one letter then 4 digits, e.g. K4821. Old RS27- codes still work.
function newPassCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const b = crypto.randomBytes(3);
  return letters[b[0] % letters.length] + String(crypto.randomInt(10000)).padStart(4, '0');
}
async function ensurePassCode(id) {
  for (let i = 0; i < 20; i++) {
    try {
      const { rows: [r] } = await pool.query(
        'UPDATE registrations SET pass_code = COALESCE(pass_code, $2) WHERE id = $1 RETURNING pass_code', [id, newPassCode()]);
      return r?.pass_code;
    } catch (e) { if (e.code !== '23505') throw e; } // taken, try another
  }
  throw new Error('Could not make a pass code');
}
function newCheckinCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.randomBytes(8), (b) => abc[b % abc.length]).join('');
}
app.get('/api/registration/:token/ticket', wrap(async (req, res) => {
  const r = await byToken(req.params.token);
  if (!r) return res.status(404).json({ error: 'Registration not found.' });
  if (r.status !== 'verified') return res.status(409).json({ error: 'Your seat is not confirmed yet.' });
  let { rows: [t] } = await pool.query('SELECT checkin_code, checked_in_at FROM registrations WHERE id = $1', [r.id]);
  if (!t.checkin_code) {
    ({ rows: [t] } = await pool.query(
      `UPDATE registrations SET checkin_code = $2 WHERE id = $1 AND checkin_code IS NULL
       RETURNING checkin_code, checked_in_at`, [r.id, newCheckinCode()]));
  }
  const code = await ensurePassCode(r.id);
  const qr = await QRCode.toString(code, {
    type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#06331a', light: '#ffffff' },
  });
  res.set('Cache-Control', 'no-store');
  res.json({ code, qr, name: r.name, checkedInAt: t.checked_in_at });
}));

// MAGIC 365 app: store push subscriptions and app milestones.
app.post('/api/push/subscribe', wrap(async (req, res) => {
  const sub = req.body?.subscription;
  if (!sub || typeof sub.endpoint !== 'string' || !/^https:\/\//.test(sub.endpoint) || sub.endpoint.length > 1000) {
    return res.status(400).json({ error: 'Bad subscription.' });
  }
  const r = await byToken(req.body?.token);
  await pool.query(
    `INSERT INTO push_subscriptions (registration_id, endpoint, subscription) VALUES ($1, $2, $3)
     ON CONFLICT (endpoint) DO UPDATE SET registration_id = COALESCE(EXCLUDED.registration_id, push_subscriptions.registration_id),
       subscription = EXCLUDED.subscription`,
    [r?.id ?? null, sub.endpoint, sub]);
  res.json({ ok: true });
}));

// Updates list in the app: notifications meant for this person (everyone, or approved seats).
app.get('/api/updates', wrap(async (req, res) => {
  const r = await byToken(req.query.t);
  const audiences = r?.status === 'verified' ? ['all', 'confirmed'] : ['all'];
  const { rows } = await pool.query(
    `SELECT id, title, body, url, created_at FROM notifications
      WHERE (registration_id IS NULL AND audience = ANY($1)) OR (registration_id IS NOT NULL AND registration_id = $2)
      ORDER BY created_at DESC LIMIT 50`, [audiences, r?.id ?? -1]);
  res.set('Cache-Control', 'no-store');
  res.json({ updates: rows });
}));

app.post('/api/magic365/event', wrap(async (req, res) => {
  const kind = String(req.body?.kind || '');
  if (!['installed', 'opened_standalone', 'notifications_on', 'all_set', 'welcomed'].includes(kind)) {
    return res.status(400).json({ error: 'Unknown event.' });
  }
  const r = await byToken(req.body?.token);
  if (r) await pool.query('INSERT INTO app_events (registration_id, kind) VALUES ($1, $2)', [r.id, kind]);
  res.json({ ok: true });
}));

// ---------- automatic screenshot check ----------
async function checkScreenshot(id) {
  const { rows: [r] } = await pool.query(
    'SELECT id, amount, status, screenshot, screenshot_type FROM registrations WHERE id = $1', [id]);
  if (!r?.screenshot) return null;
  let result;
  if (/heic|heif/.test(r.screenshot_type || '')) {
    result = { ok: false, reasons: ["iPhone HEIC photo, couldn't read it"], utr: null };
  } else {
    try {
      const text = await readText(r.screenshot);
      result = assess(text, { amount: r.amount, upiId: config.upiId, upiName: config.upiName });
    } catch (e) {
      console.error('OCR failed', e.message);
      result = { ok: false, reasons: ["Couldn't read the image automatically"], utr: null };
    }
  }
  if (result.utr) {
    const { rows: dup } = await pool.query(
      'SELECT id, name FROM registrations WHERE utr = $1 AND id <> $2 LIMIT 1', [result.utr, id]);
    if (dup[0]) {
      result.ok = false;
      result.reasons.push(`UPI reference already used by ${dup[0].name || `registration ${dup[0].id}`}`);
      result.duplicateOf = dup[0].id;
    }
  }
  await pool.query('UPDATE registrations SET auto_check = $2, utr = $3 WHERE id = $1', [id, result, result.utr]);
  if (config.autoApprove && result.ok && r.status === 'submitted') await setStatus(id, 'verified', { by: 'auto' });
  return result;
}

// ---------- admin ----------
// Sign-in: a login form sets a signed cookie for 30 days. Basic auth still works for scripts.
const ADMIN_DAYS = 30;
const adminKey = () => crypto.createHash('sha256').update(`admin:${config.adminUser}:${config.adminPassword}:${config.scannerPassword}`).digest();
// Cookie: role.expiry.signature. Role is "admin" (everything) or "scanner" (door scanner only).
const signAdmin = (role, exp) => `${role}.${exp}.${crypto.createHmac('sha256', adminKey()).update(`${role}.${exp}`).digest('base64url')}`;
function cookieRole(req) {
  const v = /(?:^|;\s*)rsadmin=((?:admin|scanner)\.[0-9]+\.[A-Za-z0-9_-]+)/.exec(req.headers.cookie || '')?.[1];
  if (!v) return null;
  const [role, expStr] = v.split('.');
  const exp = Number(expStr);
  if (!(exp > Date.now())) return null;
  const a = Buffer.from(v), b = Buffer.from(signAdmin(role, exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? role : null;
}
const same = (x, y) => crypto.timingSafeEqual(
  crypto.createHash('sha256').update(String(x)).digest(), crypto.createHash('sha256').update(String(y)).digest());
function roleFor(user, pass) {
  if (config.adminPassword && same(user, config.adminUser) && same(pass, config.adminPassword)) return 'admin';
  if (config.scannerPassword && same(user, config.scannerUser) && same(pass, config.scannerPassword)) return 'scanner';
  return null;
}
// What the scanner login may open.
const SCANNER_OK = [/^\/admin\/scan\.html$/, /^\/admin\/vendor\//, /^\/api\/admin\/checkin$/, /^\/api\/admin\/scan-list$/];
function requireAdmin(req, res, next) {
  if (!config.adminPassword) return res.status(503).send('Set ADMIN_PASSWORD to use the admin page.');
  let role = cookieRole(req);
  if (!role) {
    const [scheme, value] = String(req.headers.authorization || '').split(' ');
    if (scheme === 'Basic' && value) {
      const [user, ...rest] = Buffer.from(value, 'base64').toString().split(':');
      role = roleFor(user, rest.join(':'));
    }
  }
  const isApi = req.baseUrl === '/api/admin';
  if (!role) {
    if (isApi) return res.status(401).json({ error: 'Please sign in again.' });
    return res.redirect(302, `/admin-login?next=${encodeURIComponent(req.originalUrl)}`);
  }
  req.role = role;
  if (role === 'scanner' && !SCANNER_OK.some((re) => re.test(req.baseUrl + req.path))) {
    if (isApi) return res.status(403).json({ error: 'The scanner login can only check people in.' });
    return res.redirect(302, '/admin/scan.html');
  }
  next();
}
const loginHits = new Map();
app.post('/api/admin-login', wrap(async (req, res) => {
  const now = Date.now();
  const hits = (loginHits.get(req.ip) || []).filter((t) => now - t < 15 * 60_000);
  if (hits.length >= 10) return res.status(429).json({ error: 'Too many tries. Please wait 15 minutes.' });
  const role = roleFor(String(req.body?.user || '').trim(), String(req.body?.password || ''));
  if (!role) {
    hits.push(now); loginHits.set(req.ip, hits);
    if (loginHits.size > 5000) loginHits.clear();
    return res.status(401).json({ error: 'Wrong username or password.' });
  }
  loginHits.delete(req.ip);
  const exp = now + ADMIN_DAYS * 864e5;
  res.cookie('rsadmin', signAdmin(role, exp), { maxAge: ADMIN_DAYS * 864e5, httpOnly: true, sameSite: 'lax', secure: req.secure || req.headers['x-forwarded-proto'] === 'https', path: '/' });
  res.json({ ok: true, role, next: role === 'scanner' ? '/admin/scan.html' : null });
}));
app.post('/api/admin-logout', (_req, res) => { res.clearCookie('rsadmin', { path: '/' }); res.json({ ok: true }); });
app.get('/admin-login', (_req, res) => { res.set('Cache-Control', 'no-store'); res.sendFile(path.join(__dirname, 'public/admin-login.html')); });

app.use('/admin', requireAdmin, (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api/admin', requireAdmin, (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

app.get('/api/admin/registrations', wrap(async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT r.id, r.token, r.phone, r.name, r.utr, r.auto_check, r.first_name, r.last_name, r.aol_done, r.reference, r.age, r.notes, r.city, r.verified_phone, r.amount, r.checked_in_at, r.status, r.created_at, r.paid_at, r.reviewed_at, r.admin_note, r.approved_by, r.auto_reviewed_at, r.waitlist_at, r.seat_offered, r.revoked_at,
           (r.screenshot IS NOT NULL) AS has_screenshot,
           EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.registration_id = r.id) AS notifications,
           EXISTS (SELECT 1 FROM app_events e WHERE e.registration_id = r.id AND e.kind IN ('installed','opened_standalone')) AS installed
      FROM registrations r ORDER BY r.created_at DESC`);
  for (const r of rows) r.amount = dueAmount(r);
  res.json({ seats: config.seats, taken: await seatsTaken(), ...pricing(), autoApprove: config.autoApprove, registrations: rows });
}));

app.post('/api/admin/checkin', wrap(async (req, res) => {
  const raw = String(req.body?.code || '').trim().toUpperCase().replace(/[\s-]/g, '');
  const short = /^[A-Z]\d{4}$/.test(raw) ? raw : null;
  const code = raw.startsWith('RS27') ? raw.slice(4) : raw;
  if (!short && !/^[A-Z0-9]{8}$/.test(code)) return res.status(400).json({ result: 'invalid', error: 'Not a Resolution Session 2027 ticket.' });
  const { rows: [r] } = await pool.query(
    `SELECT id, name, city, phone, status, checked_in_at FROM registrations WHERE ${short ? 'pass_code' : 'checkin_code'} = $1`, [short || code]);
  if (!r) return res.status(404).json({ result: 'invalid', error: 'Ticket not found.' });
  if (r.status !== 'verified') return res.status(409).json({ result: 'not_approved', ...r, error: 'Payment not approved.' });
  if (r.checked_in_at) return res.json({ result: 'already', ...r });
  // Only the first scan wins, even if two phones scan the same pass at the same moment.
  const { rows: [u] } = await pool.query(
    'UPDATE registrations SET checked_in_at = now() WHERE id = $1 AND checked_in_at IS NULL RETURNING checked_in_at', [r.id]);
  if (!u) {
    const { rows: [again] } = await pool.query('SELECT checked_in_at FROM registrations WHERE id = $1', [r.id]);
    return res.json({ result: 'already', ...r, checked_in_at: again.checked_in_at });
  }
  res.json({ result: 'checked_in', ...r, checked_in_at: u.checked_in_at });
}));

// Door list: who is in, who is still to come.
app.get('/api/admin/scan-list', wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT name, city, checked_in_at FROM registrations WHERE status = 'verified'
     ORDER BY checked_in_at DESC NULLS LAST, name`);
  const checkedIn = rows.filter((r) => r.checked_in_at);
  const waiting = rows.filter((r) => !r.checked_in_at);
  res.json({ role: req.role, approved: rows.length, in: checkedIn.length, remaining: waiting.length, checkedIn, waiting });
}));

app.post('/api/admin/registrations/:id/checkin', wrap(async (req, res) => {
  const undo = req.body?.undo === true;
  await pool.query(
    `UPDATE registrations SET checked_in_at = ${undo ? 'NULL' : 'COALESCE(checked_in_at, now())'} WHERE id = $1 AND status = 'verified'`,
    [Number(req.params.id) || 0]);
  res.json({ ok: true });
}));

app.get('/api/admin/registrations/:id/screenshot', wrap(async (req, res) => {
  const { rows } = await pool.query(
    'SELECT screenshot, screenshot_type FROM registrations WHERE id = $1', [Number(req.params.id) || 0]);
  if (!rows[0]?.screenshot) return res.status(404).send('No screenshot.');
  res.set('Content-Type', rows[0].screenshot_type || 'image/jpeg');
  res.send(rows[0].screenshot);
}));

// by: 'auto' (screenshot check), 'admin' (approved in the console), 'manual' (no screenshot).
async function setStatus(id, status, { by = 'admin', note } = {}) {
  const { rows: [before] } = await pool.query('SELECT status, first_name, name FROM registrations WHERE id = $1', [id]);
  await pool.query(
    `UPDATE registrations SET status = $2, reviewed_at = now(),
       approved_by = CASE WHEN $2 = 'verified' THEN $3 ELSE NULL END,
       auto_reviewed_at = NULL,
       admin_note = COALESCE($4, admin_note)
     WHERE id = $1`,
    [id, status, by, note ?? null]);
  // Approved without a screenshot (paid, but couldn't upload): note it and set the paid time.
  if (before && status === 'verified' && ['started', 'details'].includes(before.status)) {
    await pool.query(`UPDATE registrations SET paid_at = COALESCE(paid_at, now()), auto_check = '{"manual": true}'::jsonb WHERE id = $1`, [id]);
  }
  // Tell the person straight away: push to their phone and add it to their Updates.
  let notified = null;
  if (before && before.status !== status && (status === 'verified' || (status === 'rejected' && !['started', 'details', 'waitlist'].includes(before.status)))) {
    const first = before.first_name || (before.name || '').split(' ')[0] || '';
    const hi = first ? `${first}, ` : '';
    const msg = status === 'verified'
      ? { title: 'Seat confirmed ✓', body: `${hi}your payment is approved. Your entry pass for Resolution Session 2027 is ready in MAGIC 365.` }
      : { title: "We couldn't match your payment", body: `${hi}please upload your payment screenshot again, or message us on WhatsApp at +91 97246 23424.` };
    try {
      notified = await sendNotification({ ...msg, url: '/magic365/', registrationId: id });
    } catch (e) { console.error('Status notification failed', e.message); }
  }
  return notified;
}

app.post('/api/admin/registrations/:id/status', wrap(async (req, res) => {
  const status = req.body?.status;
  if (!['verified', 'rejected', 'submitted'].includes(status)) return res.status(400).json({ error: 'Bad status.' });
  const id = Number(req.params.id) || 0;
  const { rows: [cur] } = await pool.query('SELECT status, screenshot IS NOT NULL AS shot FROM registrations WHERE id = $1', [id]);
  if (!cur) return res.status(404).json({ error: 'Not found.' });
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 500) || null : null;
  const by = status === 'verified' && !cur.shot ? 'manual' : 'admin';
  const notified = await setStatus(id, status, { by, note });
  res.json({ ok: true, notified: notified ? { sent: notified.sent } : null });
}));

// Revoke an approval made by mistake: the pass stops working at the door and the seat is freed.
app.post('/api/admin/registrations/:id/revoke', wrap(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 500) || null : null;
  // to 'details' = Incomplete: they can pay and upload again (their seat is held for them); 'rejected' = closed.
  const to = req.body?.to === 'details' ? 'details' : 'rejected';
  const { rows: [r] } = await pool.query(
    `UPDATE registrations SET status = $3, approved_by = NULL, auto_reviewed_at = NULL, reviewed_at = now(),
       revoked_at = now(), checked_in_at = NULL, admin_note = COALESCE($2, admin_note),
       paid_at = CASE WHEN $3 = 'details' THEN NULL ELSE paid_at END,
       seat_offered = CASE WHEN $3 = 'details' THEN true ELSE seat_offered END
     WHERE id = $1 AND status = 'verified' RETURNING first_name, name`, [id, note, to]);
  if (!r) return res.status(409).json({ error: 'Only an approved registration can be revoked.' });
  let notified = null;
  if (req.body?.notify === true) {
    const first = r.first_name || (r.name || '').split(' ')[0] || '';
    try {
      notified = await sendNotification({
        title: 'Your seat is not confirmed',
        body: to === 'details'
          ? `${first ? `${first}, w` : 'W'}e couldn't find your payment, so your entry pass is on hold. Please pay and upload your payment screenshot again to confirm your seat.`
          : `${first ? `${first}, w` : 'W'}e couldn't find your payment, so your entry pass has been cancelled. Please message us on WhatsApp at +91 97246 23424.`,
        url: '/magic365/', registrationId: id,
      });
    } catch (e) { console.error('Revoke notification failed', e.message); }
  }
  res.json({ ok: true, notified: notified ? { sent: notified.sent } : null });
}));

// Move a rejected or revoked registration back to Incomplete, so they can pay and upload again (seat held for them).
app.post('/api/admin/registrations/:id/incomplete', wrap(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 500) || null : null;
  const { rows: [r] } = await pool.query(
    `UPDATE registrations SET status = CASE WHEN name IS NULL THEN 'started' ELSE 'details' END,
       seat_offered = true, paid_at = NULL, approved_by = NULL, auto_reviewed_at = NULL, reviewed_at = now(),
       admin_note = COALESCE($2, admin_note)
     WHERE id = $1 AND status = 'rejected' RETURNING id`, [id, note]);
  if (!r) return res.status(409).json({ error: 'Only a rejected registration can be moved back.' });
  res.json({ ok: true });
}));

// WhatsApp send list: approved people, with who has been sent their pass message (shared across admins' phones).
app.get('/api/admin/send-list', wrap(async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT id, token, first_name, name, phone, pass_code, pass_msg_sent_at FROM registrations
      WHERE status = 'verified' ORDER BY pass_msg_sent_at NULLS FIRST, reviewed_at, id`);
  res.json({ people: rows });
}));
app.post('/api/admin/registrations/:id/pass-sent', wrap(async (req, res) => {
  await pool.query(`UPDATE registrations SET pass_msg_sent_at = ${req.body?.sent === false ? 'NULL' : 'now()'} WHERE id = $1`, [Number(req.params.id) || 0]);
  res.json({ ok: true });
}));

// Approve every "to approve" registration whose screenshot passed all checks.
app.post('/api/admin/approve-clean', wrap(async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT id FROM registrations WHERE status = 'submitted' AND (auto_check->>'ok')::boolean = true`);
  for (const r of rows) await setStatus(r.id, 'verified', { by: 'admin' });
  res.json({ approved: rows.length });
}));

// Waiting list: offer a seat (they can then pay and get their pass) or decline.
app.post('/api/admin/registrations/:id/offer', wrap(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 500) || null : null;
  const { rows: [r] } = await pool.query(
    `UPDATE registrations SET seat_offered = true, status = 'details', amount = $2, reviewed_at = now(),
       admin_note = COALESCE($3, admin_note)
     WHERE id = $1 AND status = 'waitlist' RETURNING first_name, name`, [id, pricing().amount, note]);
  if (!r) return res.status(409).json({ error: 'This request is no longer on the waiting list.' });
  const first = r.first_name || (r.name || '').split(' ')[0] || '';
  try {
    await sendNotification({ title: 'Your seat request is approved ✓', body: `${first ? `${first}, ` : ''}a seat is yours. Pay and upload your screenshot to get your entry pass.`, url: '/magic365/', registrationId: id });
  } catch (e) { console.error('Offer notification failed', e.message); }
  res.json({ ok: true });
}));

// Add or change the admin note on any registration.
app.post('/api/admin/registrations/:id/note', wrap(async (req, res) => {
  const note = String(req.body?.note || '').trim().slice(0, 500) || null;
  await pool.query('UPDATE registrations SET admin_note = $2 WHERE id = $1', [Number(req.params.id) || 0, note]);
  res.json({ ok: true });
}));
// An admin has looked at an auto-approved registration.
app.post('/api/admin/registrations/:id/reviewed', wrap(async (req, res) => {
  await pool.query(`UPDATE registrations SET auto_reviewed_at = now() WHERE id = $1 AND approved_by = 'auto'`, [Number(req.params.id) || 0]);
  res.json({ ok: true });
}));

app.post('/api/admin/registrations/:id/recheck', wrap(async (req, res) => {
  res.json(await checkScreenshot(Number(req.params.id) || 0));
}));

// ---------- notifications (admin console, or the project chat via the same login) ----------
async function sendNotification({ title, body, url, audience, registrationId = null }) {
  const { rows: [n] } = await pool.query(
    'INSERT INTO notifications (title, body, url, audience, registration_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [title, body, url || null, registrationId ? 'person' : audience, registrationId]);
  if (!config.vapidPublic || !config.vapidPrivate) return { ...n, note: 'Push keys missing; saved to the app only.' };
  const { rows: subs } = registrationId
    ? await pool.query('SELECT id, subscription FROM push_subscriptions WHERE registration_id = $1', [registrationId])
    : await pool.query(
    audience === 'confirmed'
      ? `SELECT p.id, p.subscription FROM push_subscriptions p JOIN registrations r ON r.id = p.registration_id WHERE r.status = 'verified'`
      : 'SELECT id, subscription FROM push_subscriptions');
  const payload = JSON.stringify({ title, body, url: url || '/magic365/#updates', id: n.id });
  let sent = 0;
  let failed = 0;
  const gone = [];
  for (let i = 0; i < subs.length; i += 20) {
    await Promise.all(subs.slice(i, i + 20).map(async (s) => {
      try {
        await webpush.sendNotification(s.subscription, payload, { TTL: 24 * 3600, urgency: 'normal' });
        sent += 1;
      } catch (e) {
        failed += 1;
        if (e.statusCode === 404 || e.statusCode === 410) gone.push(s.id);
      }
    }));
  }
  if (gone.length) await pool.query('DELETE FROM push_subscriptions WHERE id = ANY($1)', [gone]);
  const { rows: [done] } = await pool.query(
    'UPDATE notifications SET sent = $2, failed = $3 WHERE id = $1 RETURNING *', [n.id, sent, failed]);
  return { ...done, removed: gone.length };
}

app.post('/api/admin/notifications', wrap(async (req, res) => {
  const title = clean(req.body?.title, 60);
  const body = clean(req.body?.body, 240);
  const audience = req.body?.audience === 'confirmed' ? 'confirmed' : 'all';
  let url = clean(req.body?.url, 300);
  if (url && !/^https:\/\/|^\//.test(url)) url = '';
  if (title.length < 2 || body.length < 2) return res.status(400).json({ error: 'Add a title and a message.' });
  res.json(await sendNotification({ title, body, url, audience }));
}));

app.get('/api/admin/notifications', wrap(async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM notifications WHERE registration_id IS NULL ORDER BY created_at DESC LIMIT 100');
  const { rows: [c] } = await pool.query(`SELECT count(*)::int AS all,
      count(*) FILTER (WHERE r.status = 'verified')::int AS confirmed
    FROM push_subscriptions p LEFT JOIN registrations r ON r.id = p.registration_id`);
  res.json({ notifications: rows, subscribers: c });
}));

app.delete('/api/admin/notifications/:id', wrap(async (req, res) => {
  await pool.query('DELETE FROM notifications WHERE id = $1', [Number(req.params.id) || 0]);
  res.json({ ok: true });
}));

app.get('/api/admin/registrations.csv', wrap(async (req, res) => {
  // Approved people first, in the order they were approved (latest approval at the bottom), then everyone else by registration time. Optional ?from=YYYY-MM-DD&to=YYYY-MM-DD (registration date, India time) and ?status=.
  const day = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const from = day(req.query.from), to = day(req.query.to);
  const STATUS = { approved: ['verified'], pending: ['submitted'], incomplete: ['started', 'details'], waitlist: ['waitlist'], rejected: ['rejected'] };
  const only = STATUS[req.query.status] || null;
  const { rows } = await pool.query(
    `SELECT id, token, first_name, last_name, name, phone, city, age, aol_done, reference, notes, amount, utr, status, pass_code, created_at, paid_at, checked_in_at, admin_note,
            CASE WHEN status = 'verified' THEN reviewed_at END AS approved_at,
            CASE WHEN status = 'verified' THEN approved_by END AS approved_how
       FROM registrations
      WHERE ($1::date IS NULL OR created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Kolkata'))
        AND ($2::date IS NULL OR created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Kolkata'))
        AND ($3::text[] IS NULL OR status = ANY($3))
      ORDER BY (status = 'verified') DESC, CASE WHEN status = 'verified' THEN reviewed_at END ASC NULLS LAST, created_at ASC, id ASC`, [from, to, only]);
  const origin = `${req.protocol}://${req.get('host')}`;
  for (const r of rows) r.pass_link = r.status === 'verified' ? `${origin}/magic365/?t=${r.token}` : `${origin}/?t=${r.token}`;
  const esc = (v) => {
    const s = v == null ? '' : v instanceof Date
      ? new Date(v.getTime() + 330 * 6e4).toISOString().slice(0, 16).replace('T', ' ') // India time, sorts as text
      : String(v);
    const safe = /^[=+\-@]/.test(s) && !/^\+\d+$/.test(s) ? `'${s}` : s; // keep spreadsheets from running formulas
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const head = ['id', 'name', 'first_name', 'last_name', 'phone', 'city', 'age', 'aol_done', 'reference', 'notes', 'amount', 'utr', 'status', 'pass_code', 'pass_link', 'created_at', 'paid_at', 'approved_at', 'approved_how', 'checked_in_at', 'admin_note'];
  const label = { created_at: 'registered_at (IST)', paid_at: 'paid_at (IST)', approved_at: 'approved_at (IST)', approved_how: 'approved_by (auto/admin/manual)', checked_in_at: 'checked_in_at (IST)' };
  const csv = [head.map((k) => label[k] || k).join(','), ...rows.map((r) => head.map((k) => esc(r[k])).join(','))].join('\n');
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="registrations-2027${from ? `-from-${from}` : ''}${to ? `-to-${to}` : ''}${only ? `-${req.query.status}` : ''}.csv"`);
  res.send(csv);
}));

// ---------- static ----------
app.get('/magic365/sw.js', (_req, res) => {
  res.set('Service-Worker-Allowed', '/magic365/');
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'public/magic365/sw.js'));
});
// Old address: /app/... now lives at /magic365/... (keeps saved icons and old links working).
app.get(/^\/app(\/.*)?$/, (req, res) => {
  const rest = req.path.replace(/^\/app\/?/, '');
  const q = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
  res.redirect(301, `/magic365/${rest}${q}`);
});
// The app page itself: carry the person's link into the manifest before any script runs,
// so "Add to Home Screen" saves a copy that opens logged in (iOS gives it separate storage).
const TOKEN_RE = /^[A-Za-z0-9_-]{10,64}$/;
let appHtml = null;
app.get(['/magic365', '/magic365/', '/magic365/index.html'], async (req, res, next) => {
  try {
    if (!appHtml) appHtml = await (await import('node:fs/promises')).readFile(path.join(__dirname, 'public/magic365/index.html'), 'utf8');
    if (req.path !== '/magic365/') return res.redirect(301, `/magic365/${req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''}`);
    const q = typeof req.query.t === 'string' && TOKEN_RE.test(req.query.t) ? req.query.t : '';
    const cookie = /(?:^|;\s*)rs27=([A-Za-z0-9_-]{10,64})/.exec(req.headers.cookie || '')?.[1] || '';
    if (!q && cookie) {
      const rest = new URLSearchParams(req.query); rest.set('t', cookie);
      return res.redirect(302, `./?${rest}`);
    }
    let html = appHtml;
    if (q) {
      res.cookie('rs27', q, { maxAge: 400 * 864e5, httpOnly: true, sameSite: 'lax', secure: req.secure || req.headers['x-forwarded-proto'] === 'https', path: '/' });
      html = html.replace('href="manifest.webmanifest"', `href="manifest.webmanifest?t=${q}"`);
    }
    res.set('Cache-Control', 'no-cache');
    res.type('html').send(html);
  } catch (e) { next(e); }
});
// Manifest per person, so a home-screen copy opens with their registration.
app.get('/magic365/manifest.webmanifest', async (req, res, next) => {
  try {
    const fs = await import('node:fs/promises');
    const m = JSON.parse(await fs.readFile(path.join(__dirname, 'public/magic365/manifest.webmanifest'), 'utf8'));
    const t = typeof req.query.t === 'string' && TOKEN_RE.test(req.query.t) ? req.query.t : '';
    if (t) m.start_url = `./?source=homescreen&t=${t}`;
    res.set('Content-Type', 'application/manifest+json');
    res.set('Cache-Control', 'no-cache');
    res.send(JSON.stringify(m));
  } catch (e) { next(e); }
});
// The MAGIC 365 preview folders (public/m365, public/m365-admin) are the source for the live build, not public pages.
app.use(['/m365', '/m365-admin'], (_req, res) => res.status(404).send('Not found'));
// Full MAGIC 365 app: only for people whose pass was scanned at the door.
let magicHtml = null;
app.get(['/magic365/app', '/magic365/app/', '/magic365/app/index.html'], wrap(async (req, res) => {
  const q = typeof req.query.t === 'string' && TOKEN_RE.test(req.query.t) ? req.query.t : '';
  const cookie = /(?:^|;\s*)rs27=([A-Za-z0-9_-]{10,64})/.exec(req.headers.cookie || '')?.[1] || '';
  const rest = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
  if (req.path === '/magic365/app') return res.redirect(302, `app/${rest}`);
  const tok = q || cookie;
  const r = tok ? await byToken(tok) : null;
  if (!r || r.status !== 'verified' || !r.checked_in_at) return res.redirect(302, `../${tok ? `?t=${encodeURIComponent(tok)}` : ''}`);
  if (q) res.cookie('rs27', q, { maxAge: 400 * 864e5, httpOnly: true, sameSite: 'lax', secure: req.secure || req.headers['x-forwarded-proto'] === 'https', path: '/' });
  if (!magicHtml) magicHtml = await (await import('node:fs/promises')).readFile(path.join(__dirname, 'public/magic365/app/index.html'), 'utf8');
  res.set('Cache-Control', 'no-cache');
  res.type('html').send(magicHtml);
}));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'], maxAge: '1h' }));

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: 'That image is too large. Please keep it under 8 MB.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

// Only switch to WhatsApp codes if Meta accepts the keys; otherwise keep number-only login working.
async function checkWhatsApp() {
  if (config.authMode !== 'otp') return;
  try {
    const r = await fetch(`${config.waApiBase}/${config.waPhoneId}?fields=display_phone_number`, {
      headers: { Authorization: `Bearer ${config.waToken}` },
    });
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
    console.log('WhatsApp codes on for', (await r.json()).display_phone_number);
  } catch (e) {
    config.authMode = 'number';
    console.error('WhatsApp keys rejected, using number-only login:', e.message);
  }
}

await migrate();
await checkWhatsApp();
// Check screenshots that arrived before automatic checking existed.
pool.query(`SELECT id FROM registrations WHERE screenshot IS NOT NULL AND auto_check IS NULL`)
  .then(async ({ rows }) => { for (const r of rows) await checkScreenshot(r.id).catch(() => {}); })
  .catch(() => {});
app.listen(config.port, () => console.log(`MAGIC 365 registration listening on ${config.port}`));
