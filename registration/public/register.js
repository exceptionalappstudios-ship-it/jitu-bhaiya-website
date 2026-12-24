const KEY = 'rs2027.token';
const $ = (s, el = document) => el.querySelector(s);
const STEP_INDEX = { phone: 0, details: 1, pay: 2, upload: 3, done: 4, waitlist: 2 };
let reg = null;
let cfg = null;
if (/Android|iPhone|iPad|iPod/.test(navigator.userAgent)) document.documentElement.classList.add('is-mobile');

async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: opts.body && !(opts.body instanceof FormData) ? { 'Content-Type': 'application/json' } : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

function show(step) {
  document.querySelectorAll('[data-step]').forEach((s) => { s.hidden = s.dataset.step !== step; });
  document.querySelectorAll('.steps li').forEach((li, i) => li.classList.toggle('on', i <= STEP_INDEX[step]));
  $('.steps').hidden = step === 'done' || step === 'waitlist';
  if (step === 'waitlist') showWaitlist();
  window.scrollTo(0, 0);
  const h = $(`[data-step="${step}"] h1`);
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  if (step === 'pay') loadPayment();
}

function stepFor(r) {
  if (!r) return 'phone';
  if (r.status === 'waitlist') return 'waitlist';
  const btn = document.querySelector('#f-details button[type=submit]');
  if (btn) btn.textContent = cfg?.seatsLeft <= 0 && !r.seatOffered ? 'Submit my request' : 'Continue to payment';
  if (r.status === 'started' || !r.name) return 'details';
  if (r.status === 'details' || r.status === 'rejected') return 'pay';
  return 'done';
}

function fill(r) {
  reg = r;
  localStorage.setItem(KEY, r.token);
  $('#d-phone').value = r.phone.replace('+91', '+91 ');
  if (r.firstName) $('#first').value = r.firstName;
  else if (r.name) $('#first').value = r.name.split(' ')[0];
  if (r.lastName) $('#last').value = r.lastName;
  else if (r.name && !r.firstName) $('#last').value = r.name.split(' ').slice(1).join(' ');
  if (r.reference) {
    const [src, ...more] = r.reference.split(': ');
    const radio = [...document.querySelectorAll('input[name=refsrc]')].find((x) => x.value === src);
    if (radio) { radio.checked = true; $('#ref-more').value = more.join(': '); } else {
      document.querySelector('input[name=refsrc][value=Other]').checked = true; $('#ref-more').value = r.reference;
    }
    refMore();
  }
  if (r.aolDone !== null && r.aolDone !== undefined) {
    const radio = document.querySelector(`input[name=aol][value=${r.aolDone ? 'yes' : 'no'}]`);
    if (radio) radio.checked = true;
  }
  if (r.age) $('#age').value = r.age;
  if (r.notes) $('#notes').value = r.notes;
  if (r.city) $('#city').value = r.city;
  $('#first-name').textContent = (r.name || 'friend').split(' ')[0];
  $('#to-app').href = `/magic365/?t=${encodeURIComponent(r.token)}`;
  document.querySelectorAll('.amt').forEach((el) => { el.textContent = r.amount; });
  $('#amount').textContent = `₹${r.amount}`;
}

function busy(form, on) {
  form.querySelectorAll('button').forEach((b) => { b.disabled = on; });
}

function handle(form, fn) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('.error', form);
    err.textContent = '';
    busy(form, true);
    try { await fn(); } catch (x) { err.textContent = x.message; } finally { busy(form, false); }
  });
}

let codeSentTo = null;
async function sendCode() {
  const d = await api('/api/otp/send', { method: 'POST', body: JSON.stringify({ phone: $('#phone').value }) });
  codeSentTo = d.phone;
  $('#otp-to').textContent = d.phone.replace('+91', '+91 ');
  $('#otp-field').hidden = false;
  $('#phone').closest('.field').hidden = true;
  $('#phone-btn').textContent = 'Verify';
  $('#otp').value = '';
  $('#otp').focus();
}

handle($('#f-phone'), async () => {
  if (cfg?.authMode === 'otp') {
    if (!codeSentTo) return sendCode();
    const r = await api('/api/otp/verify', { method: 'POST', body: JSON.stringify({ phone: codeSentTo, code: $('#otp').value }) });
    fill(r);
    return show(stepFor(r));
  }
  const r = await api('/api/start', { method: 'POST', body: JSON.stringify({ phone: $('#phone').value }) });
  fill(r);
  show(stepFor(r));
});

$('#otp').addEventListener('input', () => {
  if (/^\d{4}$/.test($('#otp').value)) $('#f-phone').requestSubmit();
});
$('#otp-resend').addEventListener('click', async (e) => {
  e.preventDefault();
  const err = $('#f-phone .error');
  err.textContent = '';
  try { codeSentTo = null; await sendCode(); err.textContent = 'New code sent.'; } catch (x) { err.textContent = x.message; }
});
$('#otp-edit').addEventListener('click', (e) => {
  e.preventDefault();
  codeSentTo = null;
  $('#otp-field').hidden = true;
  $('#phone').closest('.field').hidden = false;
  $('#phone-btn').textContent = 'Continue with WhatsApp';
  $('#phone').focus();
});

// "How did you hear": a few taps, plus a name box for a teacher/volunteer or "Other".
function refMore() {
  const v = document.querySelector('input[name=refsrc]:checked')?.value;
  const box = $('#ref-more');
  box.hidden = !(v === 'Teacher/Volunteer' || v === 'Other');
  box.placeholder = v === 'Other' ? 'Please tell us where' : 'Their name (optional)';
  box.required = v === 'Other';
}
document.querySelectorAll('input[name=refsrc]').forEach((x) => x.addEventListener('change', () => { refMore(); if (!$('#ref-more').hidden) $('#ref-more').focus(); }));
function referenceValue() {
  const v = document.querySelector('input[name=refsrc]:checked')?.value || '';
  const more = $('#ref-more').hidden ? '' : $('#ref-more').value.trim();
  if (v === 'Other') return more;
  return more ? `${v}: ${more}` : v;
}

handle($('#f-details'), async () => {
  const r = await api(`/api/registration/${reg.token}/details`, {
    method: 'POST',
    body: JSON.stringify({
      firstName: $('#first').value, lastName: $('#last').value, city: $('#city').value,
      aolDone: document.querySelector('input[name=aol]:checked')?.value, reference: referenceValue(), age: $('#age').value, notes: $('#notes').value }),
  });
  fill(r);
  show(stepFor(r));
});

$('#change-phone').addEventListener('click', (e) => {
  e.preventDefault();
  localStorage.removeItem(KEY);
  reg = null;
  $('#phone').value = '';
  $('#otp-edit').click();
  show('phone');
});

async function loadPayment() {
  const p = await api(`/api/registration/${reg.token}/payment`).catch(() => ({ ready: false }));
  if (p.waitlist) { fill(p.registration); show('waitlist'); return; }
  if (p.amount) {
    $('#amount').textContent = `₹${p.amount.toLocaleString('en-IN')}`;
    document.querySelectorAll('.amt').forEach((el) => { el.textContent = p.amount.toLocaleString('en-IN'); });
    $('#price-label').textContent = p.earlyBird ? 'Early Bird' : 'Session fee';
  }
  $('#pay-ready').hidden = !p.ready;
  $('#pay-wait').hidden = p.ready;
  $('#paid').hidden = !p.ready;
  if (!p.ready) return;
  $('#qr').innerHTML = p.qr; // SVG generated by our own server
  $('#upi-id').textContent = p.upiId;
  $('#upi-name').textContent = p.upiName;
  // Google Pay declines web "tap to pay" links to this kind of UPI ID, so phones save the QR instead.
  payInfo = p;
}

let payInfo = null;
// Draw the QR with the amount and payee onto an image people can scan from their gallery.
$('#save-qr').addEventListener('click', async () => {
  if (!payInfo) return;
  const btn = $('#save-qr');
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(payInfo.qr)}`;
  await img.decode();
  const W = 900; const H = 1180;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#0b4a24'; x.fillRect(0, 0, W, 150);
  x.fillStyle = '#ffffff'; x.textAlign = 'center';
  x.font = '800 54px "Barlow Condensed", Arial Narrow, sans-serif';
  x.fillText('RESOLUTION SESSION 2027', W / 2, 95);
  x.imageSmoothingEnabled = false;
  x.drawImage(img, 150, 200, 600, 600);
  x.fillStyle = '#06331a';
  x.font = '800 72px "Barlow Condensed", Arial Narrow, sans-serif';
  x.fillText(`Pay ₹${payInfo.amount.toLocaleString('en-IN')}`, W / 2, 900);
  x.font = '600 34px "Plus Jakarta Sans", system-ui, sans-serif';
  x.fillText(`${payInfo.upiName} · ${payInfo.upiId}`, W / 2, 960);
  x.fillStyle = '#3a4a35'; x.font = '500 28px "Plus Jakarta Sans", system-ui, sans-serif';
  x.fillText('Scan with GPay, PhonePe, Paytm or any UPI app', W / 2, 1020);
  x.fillText('Then upload the payment screenshot on the registration page', W / 2, 1062);
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'resolution-session-2027-upi-qr.png', { type: 'image/png' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'UPI QR · Resolution Session 2027' });
      return;
    }
  } catch { /* fall back to download */ }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = file.name;
  document.body.append(a); a.click(); a.remove();
  btn.textContent = 'Saved ✓';
  setTimeout(() => { btn.textContent = 'Save QR to gallery'; }, 2500);
});

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back below */ }
  const t = document.createElement('textarea');
  t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
  document.body.append(t); t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  t.remove();
  return ok;
}

let copyTimer;
$('#copy-upi').addEventListener('click', async () => {
  const btn = $('#copy-upi');
  const ok = await copyText($('#upi-id').textContent);
  const toast = $('#copy-toast');
  toast.textContent = ok ? 'UPI ID copied ✓' : 'Press and hold the UPI ID to copy it';
  btn.classList.remove('is-copied');
  void btn.offsetWidth; // restart the animation on repeat taps
  if (ok) { btn.classList.add('is-copied'); $('.upi-id__label', btn).textContent = 'Copied'; }
  toast.classList.add('show');
  if (navigator.vibrate && ok) navigator.vibrate(30);
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    toast.classList.remove('show');
    btn.classList.remove('is-copied');
    $('.upi-id__label', btn).textContent = 'Copy';
  }, 2200);
});

$('#paid').addEventListener('click', () => show('upload'));
$('#back-pay').addEventListener('click', () => show('pay'));

// Shrink big phone screenshots before upload; fall back to the original file if the browser can't read it.
async function shrink(file) {
  if (file.size < 700_000) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    return blob ? new File([blob], 'screenshot.jpg', { type: 'image/jpeg' }) : file;
  } catch { return file; }
}

function setSubmitReady(ready) {
  const btn = $('#submit-shot');
  btn.disabled = !ready;
  btn.setAttribute('aria-disabled', String(!ready));
  $('#submit-hint').hidden = ready;
}

$('#shot').addEventListener('change', () => {
  const f = $('#shot').files[0];
  const picker = $('#picker');
  picker.classList.toggle('has-file', Boolean(f));
  $('.picker__empty').hidden = Boolean(f);
  $('.picker__full').hidden = !f;
  if (f) $('#preview').src = URL.createObjectURL(f);
  setSubmitReady(Boolean(f));
  $('#f-upload .error').textContent = '';
});

handle($('#f-upload'), async () => {
  const f = $('#shot').files[0];
  if (!f) throw new Error('Please choose your payment screenshot.');
  const body = new FormData();
  body.append('screenshot', await shrink(f));
  const r = await api(`/api/registration/${reg.token}/screenshot`, { method: 'POST', body });
  fill(r);
  show('done');
});

// Start: resume a saved registration if there is one.
(async () => {
  cfg = await api('/api/config').catch(() => null);
  if (cfg) {
    $('#seats').textContent = cfg.seatsLeft > 0 ? `Only ${cfg.seats} seats for this session.` : '';
    if (cfg.seatsLeft <= 0) {
      // House full: the same steps become a request for a seat on the waiting list.
      $('[data-step="phone"] h1').textContent = 'Request a seat';
      $('[data-step="phone"] .lead').textContent = `All ${cfg.seats} seats are taken. Leave your details and we'll put you on the waiting list.`;
      document.body.classList.add('is-full');
    }
  }
  const token = new URLSearchParams(location.search).get('t') || localStorage.getItem(KEY);
  if (token) {
    try { const r = await api(`/api/registration/${token}`); fill(r); show(stepFor(r)); return; } catch { localStorage.removeItem(KEY); }
  }
  show('phone');
})();

// ---- Waiting list ----
let wlTimer = null;
function showWaitlist() {
  const n = reg?.waitlistPosition;
  $('#wl-pos').textContent = n || '–';
  $('#wl-pos2').textContent = n || '–';
  $('#wl-name').textContent = reg?.firstName || (reg?.name || '').split(' ')[0] || 'friend';
  clearInterval(wlTimer);
  // If the team approves the request, move straight on to payment.
  wlTimer = setInterval(async () => {
    if (document.hidden || !reg) return;
    const r = await api(`/api/registration/${reg.token}`).catch(() => null);
    if (!r) return;
    fill(r);
    if (r.status !== 'waitlist') { clearInterval(wlTimer); show(stepFor(r)); } else showWaitlist();
  }, 20000);
}
