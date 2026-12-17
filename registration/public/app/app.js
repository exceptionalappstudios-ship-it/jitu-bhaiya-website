const KEY = 'rs2027.token';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);
const token = params.get('t') || localStorage.getItem(KEY) || '';
if (token) localStorage.setItem(KEY, token);

const ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(ua);
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const state = { installed: standalone || localStorage.getItem('m365.installed') === '1', notify: false };
let deferredPrompt = null;
let cfg = { pushKey: null };
let lastStatus = null;
let lastSeenStatus = null;

// Home-screen copies keep the person's registration link (iOS gives them separate storage).
if (token) $('#manifest').href = `/app/manifest.webmanifest?t=${encodeURIComponent(token)}`;

function event(kind) {
  if (!token) return;
  fetch('/api/app/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, kind }) }).catch(() => {});
}

function render() {
  $('#t-install').classList.toggle('is-done', state.installed);
  $('#t-notify').classList.toggle('is-done', state.notify);
  if (state.installed && state.notify) finishSetup();
}

function finishSetup() {
  $('#setup').hidden = true;
  $('#done').hidden = !token;
  localStorage.setItem('m365.allset', '1');
  event('all_set');
}

// ---- Seat status (live from the admin console) ----
const SEAT = {
  verified: { cls: 'is-confirmed', title: 'Seat confirmed ✓', text: 'Your payment is checked. Your entry pass is below.' },
  submitted: { cls: 'is-checking', title: 'Payment being checked', text: "We've got your screenshot. You'll see your seat confirmed here soon." },
  rejected: { cls: 'is-action', title: "We couldn't match your payment", text: 'Please upload the payment screenshot again, or message us on WhatsApp.', action: 'Upload again' },
  details: { cls: 'is-action', title: 'Registration not finished', text: 'Pay and upload your screenshot to book your seat.', action: 'Finish registration' },
  started: { cls: 'is-action', title: 'Registration not finished', text: 'Add your details and pay to book your seat.', action: 'Finish registration' },
};

async function refreshSeat() {
  if (!token) return;
  const r = await fetch(`/api/registration/${encodeURIComponent(token)}`, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
  if (!r) return;
  const first = (r.name || '').split(' ')[0];
  if (first) $('#hello').textContent = `Welcome, ${first}`;
  const s = SEAT[r.status] || SEAT.started;
  const el = $('#seat');
  el.hidden = false;
  el.className = `panel seat ${s.cls}`;
  if (lastStatus && lastStatus !== 'verified' && r.status === 'verified') el.classList.add('just-confirmed');
  lastSeenStatus = lastStatus;
  lastStatus = r.status;
  $('#seat-title').textContent = s.title;
  $('#seat-text').textContent = s.text;
  // A confirmed seat is shown as the entry pass itself.
  if (r.status === 'verified') { el.hidden = true; showTicket(); } else $('#ticket').hidden = true;
  const a = $('#seat-action');
  a.hidden = !s.action;
  if (s.action) { a.textContent = s.action; a.href = `/?t=${encodeURIComponent(token)}`; }
}

// ---- Entry pass (QR scanned at the door) ----
let ticketLoaded = false;
async function showTicket() {
  const t = await fetch(`/api/registration/${encodeURIComponent(token)}/ticket`, { cache: 'no-store' })
    .then((x) => (x.ok ? x.json() : null)).catch(() => null);
  if (!t) return;
  if (!ticketLoaded) {
    $('#ticket-qr').innerHTML = t.qr; // SVG made by our own server
    $('#ticket-code').textContent = t.code;
    $('#ticket-name').textContent = t.name || '';
    ticketLoaded = true;
  }
  const wasHidden = $('#ticket').hidden;
  $('#ticket').hidden = false;
  if (wasHidden && lastSeenStatus && lastSeenStatus !== 'verified') $('#ticket').classList.add('just-confirmed');
  $('#ticket').classList.toggle('is-in', Boolean(t.checkedInAt));
  $('#ticket-hint').textContent = t.checkedInAt
    ? `Checked in ✓ ${new Date(t.checkedInAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })}. Welcome!`
    : 'Show this QR at the entrance to check in.';
}

// ---- Updates ----
async function refreshUpdates() {
  const d = await fetch(`/api/updates${token ? `?t=${encodeURIComponent(token)}` : ''}`, { cache: 'no-store' })
    .then((x) => x.json()).catch(() => null);
  if (!d) return;
  const seen = Number(localStorage.getItem('m365.seen') || 0);
  latestId = d.updates[0]?.id || 0;
  const unread = d.updates.filter((u) => u.id > seen).length;
  setBadge(currentTab === 'updates' ? 0 : unread);
  $('#updates-empty').hidden = d.updates.length > 0;
  $('#updates-list').innerHTML = d.updates.map((u) => `
    <li class="${u.id > seen ? 'is-new' : ''}">
      <b>${esc(u.title)}</b>
      <p>${esc(u.body)}</p>
      ${u.url && !u.url.startsWith('/app/') ? `<a href="${esc(u.url)}" ${u.url.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>Open link</a>` : ''}
      <time>${new Date(u.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</time>
    </li>`).join('');
  if (currentTab === 'updates') markSeen();
}

// ---- Tabs ----
let currentTab = 'home';
let latestId = 0;
function setBadge(n) {
  const b = $('#badge');
  b.hidden = n === 0;
  b.textContent = n > 99 ? '99+' : String(n);
  $('#tb-updates').setAttribute('aria-label', n ? `Updates, ${n} new` : 'Updates');
  if ('setAppBadge' in navigator) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
}
function markSeen() {
  if (latestId) localStorage.setItem('m365.seen', String(latestId));
  setBadge(0);
}
function showTab(name) {
  currentTab = name;
  $('#tab-home').hidden = name !== 'home';
  $('#tab-updates').hidden = name !== 'updates';
  document.querySelectorAll('.tabbar button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  window.scrollTo(0, 0);
  if (name === 'updates') {
    markSeen();
    // Keep the "new" outline for this visit, clear it next time.
    if (location.hash !== '#updates') history.replaceState(null, '', '#updates');
  } else if (location.hash) {
    history.replaceState(null, '', location.pathname + location.search);
  }
}
document.querySelectorAll('.tabbar button').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.tab === 'home' && currentTab === 'updates') refreshUpdates();
  showTab(b.dataset.tab);
}));
window.addEventListener('hashchange', () => showTab(location.hash === '#updates' ? 'updates' : 'home'));

// ---- Step 1: install ----
function setupInstall() {
  if (state.installed) return;
  if (isIOS) {
    const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/.test(ua);
    $('#how-ios').hidden = false;
    if (!safari) $('#install-text').textContent = 'Open this page in Safari first, then:';
    $('#install-done').hidden = false;
  } else if (isAndroid) {
    $('#how-android').hidden = false;
    $('#install-done').hidden = false;
  } else {
    $('#install-text').textContent = 'Open this link on your phone to add MAGIC 365 to its home screen.';
    $('#install-done').hidden = false;
    $('#install-done').textContent = 'Skip on this device';
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $('#install-btn').hidden = false;
  $('#how-android').hidden = true;
});

$('#install-btn').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  if (outcome === 'accepted') markInstalled();
});

window.addEventListener('appinstalled', markInstalled);
$('#install-done').addEventListener('click', markInstalled);

function markInstalled() {
  state.installed = true;
  localStorage.setItem('m365.installed', '1');
  event('installed');
  setupNotify();
  render();
}

// ---- Step 2: notifications ----
const canNotify = 'Notification' in window && 'serviceWorker' in navigator;

function setupNotify() {
  const btn = $('#notify-btn');
  if (isIOS && !standalone) {
    $('#notify-text').textContent = 'On iPhone, open MAGIC 365 from your home screen first. You can turn notifications on there.';
    btn.hidden = true;
    return;
  }
  if (!canNotify) {
    $('#notify-text').textContent = "This browser can't show notifications. We'll keep you posted on WhatsApp.";
    btn.hidden = true;
    return;
  }
  btn.hidden = false;
  if (Notification.permission === 'granted') { subscribe().catch(() => {}).finally(() => { state.notify = true; render(); }); }
  if (Notification.permission === 'denied') {
    $('#notify-text').textContent = 'Notifications are blocked. Turn them on for this app in your phone settings, then come back.';
    btn.hidden = true;
  }
}

async function subscribe() {
  const reg = await navigator.serviceWorker.ready;
  if (!cfg.pushKey || !reg.pushManager) return;
  const sub = (await reg.pushManager.getSubscription())
    || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cfg.pushKey });
  await fetch('/api/push/subscribe', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, subscription: sub.toJSON() }),
  });
}

$('#notify-btn').addEventListener('click', async () => {
  const btn = $('#notify-btn');
  btn.disabled = true;
  try {
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      await subscribe().catch(() => {});
      state.notify = true;
      event('notifications_on');
      render();
    } else {
      $('#notify-text').textContent = 'No problem. You can turn them on later from your phone settings.';
    }
  } finally { btn.disabled = false; }
});

$('#skip').addEventListener('click', finishSetup);

// ---- start ----
(async () => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(() => {});
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.type === 'update') refreshUpdates(); });
  }
  cfg = await fetch('/api/config').then((r) => r.json()).catch(() => cfg);
  $('#join').hidden = Boolean(token);
  if (location.hash === '#updates') showTab('updates');
  if (standalone) event('opened_standalone');
  await Promise.all([refreshSeat(), refreshUpdates()]);
  if (localStorage.getItem('m365.allset') === '1' && (standalone || state.installed)) {
    finishSetup();
  } else {
    setupInstall();
    setupNotify();
    render();
  }
  // Keep the seat and updates fresh while the app is open.
  setInterval(() => { if (!document.hidden) { refreshSeat(); refreshUpdates(); } }, 30_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { refreshSeat(); refreshUpdates(); } });
})();
