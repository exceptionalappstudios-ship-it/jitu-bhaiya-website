const KEY = 'rs2027.token';
const $ = (s) => document.querySelector(s);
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

// Home-screen copies keep the person's registration link (iOS gives them separate storage).
if (token) $('#manifest').href = `/app/manifest.webmanifest?t=${encodeURIComponent(token)}`;

function event(kind) {
  if (!token) return;
  fetch('/api/app/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, kind }) }).catch(() => {});
}

function render() {
  $('#t-install').classList.toggle('is-done', state.installed);
  $('#t-notify').classList.toggle('is-done', state.notify);
  if (state.installed && state.notify) finish();
}

function finish() {
  $('#setup').hidden = true;
  $('#done').hidden = false;
  localStorage.setItem('m365.allset', '1');
  event('all_set');
}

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
  if (Notification.permission === 'granted') { subscribe().finally(() => { state.notify = true; render(); }); }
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

$('#skip').addEventListener('click', finish);

// ---- start ----
(async () => {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(() => {});
  cfg = await fetch('/api/config').then((r) => r.json()).catch(() => cfg);
  if (token) {
    const r = await fetch(`/api/registration/${encodeURIComponent(token)}`).then((x) => (x.ok ? x.json() : null)).catch(() => null);
    if (r?.name) {
      const first = r.name.split(' ')[0];
      $('#hello').textContent = `Welcome, ${first}`;
      $('#done-name').textContent = `${first}, you're registered.`;
    }
  }
  if (standalone) event('opened_standalone');
  if (localStorage.getItem('m365.allset') === '1' && standalone) { finish(); return; }
  setupInstall();
  setupNotify();
  render();
})();
