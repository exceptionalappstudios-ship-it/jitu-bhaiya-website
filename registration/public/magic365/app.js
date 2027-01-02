const KEY = 'rs2027.token';
// Registration pages live on the Railway address; the app itself can also be opened at jitendrakhimlani.com/m365.
const REG = /railway\.app$|localhost$/.test(location.hostname) ? '' : 'https://registration-production-ca5fc2d8.up.railway.app';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);
const token = params.get('t') || localStorage.getItem(KEY) || '';
if (token) localStorage.setItem(KEY, token);

const ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(ua);
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// Opened from a home-screen icon but showing the browser: an old icon (the app moved). Ask to re-add.
const staleIcon = !(window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true)
  && new URLSearchParams(location.search).get('source') === 'homescreen';
if (staleIcon) localStorage.removeItem('m365.installed');
const state = { installed: standalone || localStorage.getItem('m365.installed') === '1', notify: false };
let deferredPrompt = null;
let cfg = { pushKey: null };
let lastStatus = null;
let lastSeenStatus = null;
let allSet = false;
let checkedIn = false;

// Home-screen copies keep the person's registration link (iOS gives them separate storage).
if (token) {
  $('#manifest').href = `manifest.webmanifest?t=${encodeURIComponent(token)}`;
  // Keep the link in the address bar too: Safari saves this exact page to the home screen.
  if (params.get('t') !== token) {
    // Reload with the link so the server writes it into the manifest before Safari reads it:
    // "Add to Home Screen" then saves a copy that opens logged in.
    params.set('t', token);
    location.replace(`${location.pathname}?${params}${location.hash}`);
    throw new Error('reloading with link');
  }
}

// Splash: shows while the seat loads, at least long enough for the animation to land.
const splashStart = performance.now();
const firstOpen = !sessionStorage.getItem('m365.splash');
sessionStorage.setItem('m365.splash', '1');
if (!firstOpen) $('#splash').remove();
function hideSplash() {
  const el = $('#splash');
  if (!el) return;
  const wait = Math.max(0, 1600 - (performance.now() - splashStart));
  setTimeout(() => { el.classList.add('is-out'); setTimeout(() => el.remove(), 600); }, wait);
}
setTimeout(hideSplash, 4000); // never hold the app back on a slow network

function event(kind) {
  if (!token) return;
  fetch('api/magic365/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, kind }) }).catch(() => {});
}

function render() {
  $('#t-install').classList.toggle('is-done', state.installed);
  $('#t-notify').classList.toggle('is-done', state.notify);
  if (state.installed && state.notify) finishSetup();
}

function finishSetup() {
  $('#setup').hidden = true;
  allSet = true;
  $('#done').hidden = !(token && lastStatus === 'verified');
  localStorage.setItem('m365.allset', '1');
  event('all_set');
}

// ---- Seat status (live from the admin console) ----
const SEAT = {
  verified: { cls: 'is-confirmed', title: 'Seat confirmed ✓', text: 'Your payment is checked. Your entry pass is below.' },
  waitlist: { cls: 'is-checking', title: 'On the waiting list', text: "We'll message you on WhatsApp if a seat opens up. There's no guarantee. Questions? Call +91 97246 23424." },
  submitted: { cls: 'is-checking', title: 'Payment being checked', text: "We've got your screenshot. You'll see your seat confirmed here soon." },
  rejected: { cls: 'is-action', title: "We couldn't match your payment", text: 'Please upload the payment screenshot again, or message us on WhatsApp.', action: 'Upload again' },
  details: { cls: 'is-action', title: 'Registration not finished', text: 'Pay and upload your screenshot to book your seat.', action: 'Finish registration' },
  started: { cls: 'is-action', title: 'Registration not finished', text: 'Add your details and pay to book your seat.', action: 'Finish registration' },
};

async function refreshSeat() {
  if (!token) return;
  const r = await fetch(`api/registration/${encodeURIComponent(token)}`, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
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
  window.m365Me = { name: r.firstName || first || '', phone: String(r.phone || '').replace(/\D/g, '').slice(-10) };
  if (allSet) $('#done').hidden = r.status !== 'verified';
  $('#seat-title').textContent = s.title;
  $('#seat-text').textContent = s.text;
  if (r.status === 'waitlist' && r.waitlistPosition) $('#seat-title').textContent = `You're #${r.waitlistPosition} on the waiting list`;
  // A confirmed seat is shown as the entry pass itself.
  if (r.status === 'verified') { el.hidden = true; showTicket(); } else $('#ticket').hidden = true;
  const a = $('#seat-action');
  a.hidden = !s.action;
  if (s.action) { a.textContent = s.action; a.href = `${REG}/?t=${encodeURIComponent(token)}`; }
}

// ---- Entry pass (QR scanned at the door) ----
let ticketLoaded = false;
async function showTicket() {
  const t = await fetch(`api/registration/${encodeURIComponent(token)}/ticket`, { cache: 'no-store' })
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
  // Once scanned at the door, the QR is gone from the phone: it can't be shown or passed on again.
  $('#ticket-qr').hidden = Boolean(t.checkedInAt);
  $('#ticket-code').hidden = Boolean(t.checkedInAt);
  $('#ticket-in').hidden = !t.checkedInAt;
  checkedIn = Boolean(t.checkedInAt);
  unlock(t);
  $('#ticket-hint').textContent = t.checkedInAt
    ? `Scanned at the entrance at ${new Date(t.checkedInAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })}`
    : 'Show this QR at the entrance to check in.';
}

// ---- Updates ----
async function refreshUpdates() {
  const d = await fetch(`api/updates${token ? `?t=${encodeURIComponent(token)}` : ''}`, { cache: 'no-store' })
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
      ${u.url && !/^\/(app|magic365)\//.test(u.url) ? `<a href="${esc(u.url)}" ${u.url.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>Open link</a>` : ''}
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
  $('#tab-magic').hidden = name !== 'magic';
  if (name === 'magic' && unlocked) openMagic();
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

// ---- Step 1: install (a short visual walkthrough) ----
const ICON = '<img src="img/icon-192.png" alt="" class="mk-app" />';
const SHARE = '<svg viewBox="0 0 24 24" class="mk-ico"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 11v9h14v-9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" class="mk-ico"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const GUIDES = {
  ios: [
    { t: 'Tap the <b>Share</b> button', s: 'It is in the bar at the bottom of Safari. If you only see <b>•••</b>, tap that first, then <b>Share</b>.',
      art: `<div class="mk mk-bar"><span>‹</span><span>›</span><span class="hot">${SHARE}</span><span>▢</span><span>⧉</span></div><div class="mk-arrow">↓</div>` },
    { t: 'Tap <b>Add to Home Screen</b>', s: 'Scroll down the list a little if you don\'t see it.',
      art: `<div class="mk mk-sheet"><div class="row"><span>Copy</span></div><div class="row"><span>Add to Reading List</span></div><div class="row hot"><span>Add to Home Screen</span>${PLUS}</div><div class="row"><span>Find on Page</span></div></div>` },
    { t: 'Tap <b>Add</b>', s: 'Keep the name MAGIC 365. If you see <b>Open as Web App</b>, leave it on.',
      art: `<div class="mk mk-add"><div class="mk-top"><span>Cancel</span><b>Add to Home Screen</b><span class="hot">Add</span></div><div class="mk-mid">${ICON}<span>MAGIC 365</span></div></div>` },
    { t: 'Open <b>MAGIC 365</b> from your home screen', s: 'It opens like an app, with your seat and updates. You stay logged in.',
      art: `<div class="mk mk-home">${'<i></i>'.repeat(7)}<span class="hot">${ICON}<small>MAGIC 365</small></span></div>` },
  ],
  android: [
    { t: 'Tap the <b>⋮</b> menu', s: 'Top right corner of Chrome.',
      art: `<div class="mk mk-chrome"><span class="url">…/m365</span><span class="hot">⋮</span></div><div class="mk-arrow mk-arrow--right">↑</div>` },
    { t: 'Tap <b>Add to Home screen</b>', s: 'On some phones it says <b>Install app</b>.',
      art: `<div class="mk mk-sheet"><div class="row"><span>New tab</span></div><div class="row"><span>Bookmarks</span></div><div class="row hot"><span>Add to Home screen</span>${PLUS}</div><div class="row"><span>Share…</span></div></div>` },
    { t: 'Tap <b>Install</b> or <b>Add</b>', s: 'Your phone may ask once more. Say yes.',
      art: `<div class="mk mk-add"><div class="mk-mid">${ICON}<span>MAGIC 365</span></div><div class="mk-btns"><span>Cancel</span><span class="hot">Install</span></div></div>` },
    { t: 'Open <b>MAGIC 365</b> from your home screen', s: 'It opens like an app, with your seat and updates. You stay logged in.',
      art: `<div class="mk mk-home">${'<i></i>'.repeat(7)}<span class="hot">${ICON}<small>MAGIC 365</small></span></div>` },
  ],
};
let guide = null;
let guideAt = 0;

function showGuideStep(i) {
  guideAt = Math.max(0, Math.min(i, guide.length - 1));
  const g = guide[guideAt];
  $('#guide-stage').innerHTML = `<div class="guide__art">${g.art}</div>
    <p class="guide__step">Step ${guideAt + 1} of ${guide.length}</p>
    <h3 class="guide__title">${g.t}</h3><p class="guide__sub">${g.s}</p>`;
  $('#guide-dots').innerHTML = guide.map((_, k) => `<i class="${k === guideAt ? 'on' : ''}"></i>`).join('');
  $('#guide-back').style.visibility = guideAt ? 'visible' : 'hidden';
  const last = guideAt === guide.length - 1;
  $('#guide-next').textContent = last ? "I've added it ✓" : 'Next';
}
$('#guide-back').addEventListener('click', () => showGuideStep(guideAt - 1));
$('#guide-next').addEventListener('click', () => (guideAt === guide.length - 1 ? markInstalled() : showGuideStep(guideAt + 1)));

function setupInstall() {
  if (state.installed) return;
  const inAppBrowser = /FBAN|FBAV|Instagram|Line\/|WhatsApp|GSA\//.test(ua);
  if (isIOS || isAndroid) {
    guide = GUIDES[isIOS ? 'ios' : 'android'];
    if (inAppBrowser) {
      $('#install-text').innerHTML = `First open this page in <b>${isIOS ? 'Safari' : 'Chrome'}</b> (tap ••• or ⋮, then "Open in ${isIOS ? 'Safari' : 'Chrome'}"). Then follow these steps.`;
    } else {
      $('#install-text').textContent = 'Takes 10 seconds. Follow these steps.';
    }
    $('#guide').hidden = deferredPrompt !== null;
    showGuideStep(0);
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
  $('#guide').hidden = true;
  $('#install-text').textContent = 'One tap and it sits on your home screen like an app.';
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
  await fetch('api/push/subscribe', {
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

// ---- Log back in (e.g. a home-screen copy opened without the link) ----
$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#login-err');
  const btn = $('#login-btn');
  const phone = $('#login-phone').value.replace(/\D/g, '').slice(-10);
  const otp = cfg.authMode === 'otp';
  const codeBox = $('#login-code');
  err.hidden = true;
  if (phone.length !== 10) { err.textContent = 'Please enter your 10-digit WhatsApp number.'; err.hidden = false; return; }
  const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Please try again.'); return d; });
  btn.disabled = true;
  try {
    let r;
    if (otp && codeBox.hidden) {
      await post('api/otp/send', { phone });
      codeBox.hidden = false; codeBox.focus();
      btn.textContent = 'Open my pass';
      return;
    }
    r = otp ? await post('api/otp/verify', { phone, code: codeBox.value }) : await post('api/start', { phone });
    localStorage.setItem(KEY, r.token);
    location.replace(`./?t=${encodeURIComponent(r.token)}`);
  } catch (x) {
    err.textContent = x.message; err.hidden = false;
  } finally { btn.disabled = false; }
});

// ---- start ----
(async () => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.type === 'update') { refreshUpdates(); refreshSeat(); } });
  }
  cfg = await fetch('api/config').then((r) => r.json()).catch(() => cfg);
  $('#join').hidden = Boolean(token);
  $('#stale').hidden = !staleIcon;
  if (!token) $('#skeleton').hidden = true;
  $('#login').hidden = Boolean(token);
  $('#join-btn').href = `${REG}/`;
  if (cfg.authMode === 'otp') $('#login-btn').textContent = 'Send me a code';
  if (location.hash === '#updates') showTab('updates');
  if (standalone) event('opened_standalone');
  await Promise.all([refreshSeat(), refreshUpdates()]);
  $('#skeleton').hidden = true;
  hideSplash();
  if (localStorage.getItem('m365.allset') === '1' && (standalone || state.installed)) {
    finishSetup();
  } else {
    setupInstall();
    setupNotify();
    render();
  }
  // Keep the seat and updates fresh while the app is open.
  // Check often while a payment is waiting, so the pass shows up within seconds of approval.
  const tick = () => { if (!document.hidden) { refreshSeat(); refreshUpdates(); } };
  // Event day: check every few seconds so the pass turns into "Checked in" right after the scan.
  const eventDay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) === '2027-01-03';
  setInterval(() => { if ((lastStatus && lastStatus !== 'verified') || (lastStatus === 'verified' && !checkedIn && eventDay())) tick(); }, 5_000);
  setInterval(() => { if (!lastStatus || lastStatus === 'verified') tick(); }, 30_000);
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('focus', tick);
  window.addEventListener('pageshow', (e) => { if (e.persisted) tick(); });
})();


// ---- MAGIC 365 unlocks when the pass is scanned at the door ----
let unlocked = false;
// The full MAGIC 365 app (public/magic365/app/, built from public/m365 in live mode) opens once checked in.
function openMagic() {
  const me = window.m365Me || {};
  const first = me.name || (unlockedName || '');
  try { localStorage.setItem('m365-user', JSON.stringify({ name: first, phone: me.phone || '' })); } catch {}
  location.href = `./app/?t=${encodeURIComponent(token)}&name=${encodeURIComponent(first)}`;
}
let unlockedName = '';
function unlock(t) {
  if (!t.checkedInAt || unlocked) return;
  unlocked = true;
  const first = (t.name || '').split(' ')[0] || 'friend';
  unlockedName = first === 'friend' ? '' : first;
  $('#tab-lock').hidden = true;
  $('#magic-locked').hidden = true;
  $('#magic-open').hidden = false;
  $('#magic-name').textContent = first;
  if (localStorage.getItem('m365.welcomed') !== '1') showWelcome(first);
}

function showWelcome(first) {
  $('#welcome-name').textContent = first;
  const c = $('#confetti');
  c.innerHTML = Array.from({ length: 36 }, (_, i) => {
    const x = Math.round(Math.random() * 100), d = (Math.random() * 1.2).toFixed(2), s = (2.4 + Math.random() * 1.6).toFixed(2);
    const col = ['#ffc41a', '#ffe07a', '#ffffff', '#7be495'][i % 4];
    return `<i style="left:${x}%;background:${col};animation-delay:${d}s;animation-duration:${s}s"></i>`;
  }).join('');
  $('#welcome').hidden = false;
  if (navigator.vibrate) navigator.vibrate([60, 40, 120]);
  event('welcomed');
}
function closeWelcome() {
  localStorage.setItem('m365.welcomed', '1');
  const w = $('#welcome');
  w.classList.add('is-out');
  setTimeout(() => { w.hidden = true; w.classList.remove('is-out'); }, 450);
}
$('#magic-go').addEventListener('click', openMagic);
$('#welcome-skip').addEventListener('click', () => { closeWelcome(); showTab('magic'); });
$('#welcome-tour').addEventListener('click', () => { closeWelcome(); setTimeout(() => startTour(), 460); });

const TOUR = [
  { el: '#ticket', tab: 'home', title: 'Your pass', text: "You're checked in. The QR is gone now, so nobody else can use it." },
  { el: '#tb-magic', title: 'MAGIC 365 is unlocked', text: 'Your companion for 2027 lives in this tab from today.' },
  { el: '#tb-updates', title: 'Updates', text: "Messages from Jitu bhaiya's team arrive here, during the session and all through the year." },
  { el: '#tb-home', title: 'Home', text: 'Your pass and session details stay here.' },
];
let tourAt = 0;
function startTour() { tourAt = 0; $('#tour').hidden = false; tourStep(); }
function tourStep() {
  const s = TOUR[tourAt];
  if (s.tab) showTab(s.tab);
  const target = $(s.el);
  if (!target || target.hidden) { return nextTour(); }
  target.scrollIntoView({ block: 'center', behavior: 'instant' });
  requestAnimationFrame(() => {
    const r = target.getBoundingClientRect();
    const pad = 8;
    const hole = $('#tour-hole');
    Object.assign(hole.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    const b = $('#tour-bubble');
    $('#tour-step').textContent = `${tourAt + 1} of ${TOUR.length}`;
    $('#tour-title').textContent = s.title;
    $('#tour-text').textContent = s.text;
    $('#tour-next').textContent = tourAt === TOUR.length - 1 ? 'Done' : 'Next';
    const below = r.top < window.innerHeight / 2;
    b.style.top = below ? `${Math.min(r.bottom + 18, window.innerHeight - 200)}px` : '';
    b.style.bottom = below ? '' : `${window.innerHeight - r.top + 18}px`;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  });
}
function nextTour() {
  tourAt += 1;
  if (tourAt >= TOUR.length) { $('#tour').hidden = true; showTab('magic'); return; }
  tourStep();
}
$('#tour-next').addEventListener('click', nextTour);
$('#tour-skip').addEventListener('click', () => { $('#tour').hidden = true; showTab('magic'); });
window.addEventListener('resize', () => { if (!$('#tour').hidden) tourStep(); });
