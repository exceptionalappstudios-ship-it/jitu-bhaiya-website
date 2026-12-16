// Resolution Session 2027: registration flow + MAGIC 365 app.
// One small Express server with a Postgres database.
import express from 'express';
import multer from 'multer';
import pg from 'pg';
import QRCode from 'qrcode';
import * as webpush from 'web-push';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;

const config = {
  port: Number(env.PORT || 3000),
  price: Number(env.PRICE || 800),
  seats: Number(env.SEATS || 150),
  upiId: env.UPI_ID || '',
  upiName: env.UPI_NAME || 'Jitendra Khimlani',
  authMode: env.AUTH_MODE || 'number', // 'number' now; 'otp' later
  adminPassword: env.ADMIN_PASSWORD || '',
  vapidPublic: env.VAPID_PUBLIC_KEY || '',
  vapidPrivate: env.VAPID_PRIVATE_KEY || '',
  vapidSubject: env.VAPID_SUBJECT || 'https://exceptionalappstudios-ship-it.github.io/jitu-bhaiya-website/newyearsession/',
};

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
      amount        INTEGER NOT NULL,
      status        TEXT NOT NULL DEFAULT 'started',
      screenshot    BYTEA,
      screenshot_type TEXT,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
      paid_at       TIMESTAMPTZ,
      reviewed_at   TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id            SERIAL PRIMARY KEY,
      registration_id INTEGER REFERENCES registrations(id) ON DELETE CASCADE,
      endpoint      TEXT UNIQUE NOT NULL,
      subscription  JSONB NOT NULL,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS app_events (
      id            SERIAL PRIMARY KEY,
      registration_id INTEGER REFERENCES registrations(id) ON DELETE CASCADE,
      kind          TEXT NOT NULL,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

// Statuses: started -> details -> submitted (screenshot sent) -> verified | rejected
const TAKES_A_SEAT = ['submitted', 'verified'];

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '50kb' }));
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
    `SELECT id, token, phone, name, age, notes, amount, status, created_at, paid_at
       FROM registrations WHERE token = $1`, [token]);
  return rows[0] || null;
}

function publicView(r) {
  return {
    token: r.token, phone: r.phone, name: r.name, age: r.age, notes: r.notes,
    amount: r.amount, status: r.status,
  };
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
  res.json({
    price: config.price, seats: config.seats, seatsLeft: Math.max(0, config.seats - taken),
    authMode: config.authMode, upiReady: Boolean(config.upiId),
    pushKey: config.vapidPublic || null,
  });
}));

// Step 1: WhatsApp number. Returns an existing registration for the same number so people can resume.
app.post('/api/start', wrap(async (req, res) => {
  const phone = normalisePhone(req.body?.phone);
  if (!phone) return res.status(400).json({ error: 'Please enter a valid 10-digit WhatsApp number.' });
  const existing = await pool.query('SELECT * FROM registrations WHERE phone = $1', [phone]);
  if (existing.rows[0]) return res.json(publicView(existing.rows[0]));
  if (await seatsTaken() >= config.seats) {
    return res.status(409).json({ error: 'All seats are taken. Message us on WhatsApp to join the waitlist.' });
  }
  const token = crypto.randomBytes(18).toString('base64url');
  const { rows } = await pool.query(
    `INSERT INTO registrations (token, phone, amount) VALUES ($1, $2, $3)
     ON CONFLICT (phone) DO UPDATE SET phone = EXCLUDED.phone RETURNING *`,
    [token, phone, config.price]);
  res.status(201).json(publicView(rows[0]));
}));

app.get('/api/registration/:token', wrap(async (req, res) => {
  const r = await byToken(req.params.token);
  if (!r) return res.status(404).json({ error: 'Registration not found.' });
  res.json(publicView(r));
}));

// Step 2: details.
app.post('/api/registration/:token/details', wrap(async (req, res) => {
  const r = await byToken(req.params.token);
  if (!r) return res.status(404).json({ error: 'Registration not found.' });
  const name = clean(req.body?.name, 80);
  const age = Number.parseInt(req.body?.age, 10);
  const notes = clean(req.body?.notes, 500);
  if (name.length < 2) return res.status(400).json({ error: 'Please enter your full name.' });
  if (!Number.isInteger(age) || age < 18 || age > 100) {
    return res.status(400).json({ error: 'The session is for ages 18 and above.' });
  }
  const status = r.status === 'started' ? 'details' : r.status;
  const { rows } = await pool.query(
    `UPDATE registrations SET name = $2, age = $3, notes = $4, status = $5 WHERE id = $1 RETURNING *`,
    [r.id, name, age, notes || null, status]);
  res.json(publicView(rows[0]));
}));

// Step 3: payment details + QR.
app.get('/api/registration/:token/payment', wrap(async (req, res) => {
  const r = await byToken(req.params.token);
  if (!r) return res.status(404).json({ error: 'Registration not found.' });
  if (!config.upiId) return res.json({ ready: false, amount: r.amount });
  const link = upiLink(r);
  const qr = await QRCode.toString(link, {
    type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#06331a', light: '#ffffff' },
  });
  res.json({ ready: true, amount: r.amount, upiId: config.upiId, upiName: config.upiName, link, qr });
}));

// Step 4: payment screenshot.
app.post('/api/registration/:token/screenshot', upload.single('screenshot'), wrap(async (req, res) => {
  const r = await byToken(req.params.token);
  if (!r) return res.status(404).json({ error: 'Registration not found.' });
  if (!r.name) return res.status(400).json({ error: 'Please fill in your details first.' });
  if (!req.file) return res.status(400).json({ error: 'Please choose a screenshot image (JPG or PNG, up to 8 MB).' });
  if (r.status !== 'submitted' && r.status !== 'verified' && await seatsTaken() >= config.seats) {
    return res.status(409).json({ error: 'All seats were just taken. We will refund you; please message us on WhatsApp.' });
  }
  const status = r.status === 'verified' ? 'verified' : 'submitted';
  const { rows } = await pool.query(
    `UPDATE registrations SET screenshot = $2, screenshot_type = $3, status = $4, paid_at = now()
      WHERE id = $1 RETURNING *`,
    [r.id, req.file.buffer, req.file.mimetype, status]);
  res.json(publicView(rows[0]));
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

app.post('/api/app/event', wrap(async (req, res) => {
  const kind = String(req.body?.kind || '');
  if (!['installed', 'opened_standalone', 'notifications_on', 'all_set'].includes(kind)) {
    return res.status(400).json({ error: 'Unknown event.' });
  }
  const r = await byToken(req.body?.token);
  if (r) await pool.query('INSERT INTO app_events (registration_id, kind) VALUES ($1, $2)', [r.id, kind]);
  res.json({ ok: true });
}));

// ---------- admin ----------
function requireAdmin(req, res, next) {
  if (!config.adminPassword) return res.status(503).send('Set ADMIN_PASSWORD to use the admin page.');
  const [scheme, value] = String(req.headers.authorization || '').split(' ');
  if (scheme === 'Basic' && value) {
    const pass = Buffer.from(value, 'base64').toString().split(':').slice(1).join(':');
    const a = crypto.createHash('sha256').update(pass).digest();
    const b = crypto.createHash('sha256').update(config.adminPassword).digest();
    if (crypto.timingSafeEqual(a, b)) return next();
  }
  res.set('WWW-Authenticate', 'Basic realm="MAGIC 365 admin"').status(401).send('Login required.');
}

app.use('/admin', requireAdmin, (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api/admin', requireAdmin, (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

app.get('/api/admin/registrations', wrap(async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT r.id, r.phone, r.name, r.age, r.notes, r.amount, r.status, r.created_at, r.paid_at, r.reviewed_at,
           (r.screenshot IS NOT NULL) AS has_screenshot,
           EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.registration_id = r.id) AS notifications,
           EXISTS (SELECT 1 FROM app_events e WHERE e.registration_id = r.id AND e.kind IN ('installed','opened_standalone')) AS installed
      FROM registrations r ORDER BY r.created_at DESC`);
  res.json({ seats: config.seats, taken: await seatsTaken(), registrations: rows });
}));

app.get('/api/admin/registrations/:id/screenshot', wrap(async (req, res) => {
  const { rows } = await pool.query(
    'SELECT screenshot, screenshot_type FROM registrations WHERE id = $1', [Number(req.params.id) || 0]);
  if (!rows[0]?.screenshot) return res.status(404).send('No screenshot.');
  res.set('Content-Type', rows[0].screenshot_type || 'image/jpeg');
  res.send(rows[0].screenshot);
}));

app.post('/api/admin/registrations/:id/status', wrap(async (req, res) => {
  const status = req.body?.status;
  if (!['verified', 'rejected', 'submitted'].includes(status)) return res.status(400).json({ error: 'Bad status.' });
  await pool.query('UPDATE registrations SET status = $2, reviewed_at = now() WHERE id = $1',
    [Number(req.params.id) || 0, status]);
  res.json({ ok: true });
}));

app.get('/api/admin/registrations.csv', wrap(async (_req, res) => {
  const { rows } = await pool.query(
    'SELECT id, name, phone, age, notes, amount, status, created_at, paid_at FROM registrations ORDER BY id');
  const esc = (v) => {
    const s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v);
    const safe = /^[=+\-@]/.test(s) && !/^\+\d+$/.test(s) ? `'${s}` : s; // keep spreadsheets from running formulas
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const head = ['id', 'name', 'phone', 'age', 'notes', 'amount', 'status', 'created_at', 'paid_at'];
  const csv = [head.join(','), ...rows.map((r) => head.map((k) => esc(r[k])).join(','))].join('\n');
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="registrations-2027.csv"');
  res.send(csv);
}));

// ---------- static ----------
app.get('/app/sw.js', (_req, res) => {
  res.set('Service-Worker-Allowed', '/app/');
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'public/app/sw.js'));
});
// Manifest per person, so a home-screen copy opens with their registration.
app.get('/app/manifest.webmanifest', async (req, res, next) => {
  try {
    const fs = await import('node:fs/promises');
    const m = JSON.parse(await fs.readFile(path.join(__dirname, 'public/app/manifest.webmanifest'), 'utf8'));
    const t = typeof req.query.t === 'string' && /^[A-Za-z0-9_-]{10,64}$/.test(req.query.t) ? req.query.t : '';
    if (t) m.start_url = `/app/?source=homescreen&t=${t}`;
    res.set('Content-Type', 'application/manifest+json');
    res.set('Cache-Control', 'no-cache');
    res.send(JSON.stringify(m));
  } catch (e) { next(e); }
});
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'], maxAge: '1h' }));

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: 'That image is too large. Please keep it under 8 MB.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

await migrate();
app.listen(config.port, () => console.log(`MAGIC 365 registration listening on ${config.port}`));
