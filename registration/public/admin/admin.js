const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = (d) => (d ? new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '');
const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

const LABEL = { waitlist: 'Waiting list', started: 'Incomplete · number only', details: 'Incomplete · not paid', submitted: 'To approve', verified: 'Approved', rejected: 'Rejected' };
const TABS = {
  pending: { match: (r) => r.status === 'submitted', hint: 'Check each screenshot against your UPI app, then approve or reject. They get a notification and an update in the app either way.' },
  approved: { match: (r) => r.status === 'verified', hint: 'Payment checked. Use WhatsApp to send the confirmation.' },
  auto: { match: (r) => r.status === 'verified' && r.approved_by === 'auto', hint: 'Approved automatically from the screenshot. Look at each one once and tap "Looks fine".' },
  waitlist: { match: (r) => r.status === 'waitlist', hint: 'Seat requests after the house was full, first come first served. Approve one to let them pay and get their pass.' },
  incomplete: { match: (r) => r.status === 'started' || r.status === 'details', hint: "Started registering but didn't upload a payment screenshot." },
  rejected: { match: (r) => r.status === 'rejected', hint: 'Rejected or revoked. Tap "Move back to Incomplete" on a card to let them pay and upload again.' },
  all: { match: () => true, hint: '' },
};

let all = [];
let tab = 'pending';

function waText(r) {
  const first = (r.name || '').split(' ')[0];
  const hi = first ? `Hi ${first}` : 'Hi';
  if (r.status === 'verified') return `${hi}, your seat for Resolution Session 2027 is confirmed ✓

Your entry pass: ${location.origin}/magic365/?t=${encodeURIComponent(r.token)}

1. Open the link and tap "Add to Home Screen"
2. Turn on notifications
3. Show the QR at the entrance

3 Jan 2027, 5:00 PM (no entry after 5:15 PM)
Art of Living Main Centre, Sunpharma Rd., Vadodara
https://maps.app.goo.gl/rxPzckr1wyUfrrJ19`;
  const link = `${location.origin}/?t=${encodeURIComponent(r.token)}`;
  if (r.status === 'waitlist') return `${hi}, thanks for your request for Resolution Session 2027. You're number ${wlPos(r)} on the waiting list. There's no guarantee of a seat, but we'll message you here if one opens up. Your request: ${link}`;
  if (r.status === 'details' && r.seat_offered) return `${hi}, good news! Your seat request for Resolution Session 2027 is approved ✓ Please pay ${rupees(r.amount)} and upload the payment screenshot here to get your entry pass: ${link}`;
  if (r.status === 'rejected' && r.has_screenshot) return `${hi}, we couldn't match your payment screenshot for Resolution Session 2027. Please upload it again here: ${link}`;
  if (r.status === 'started') return `${hi}, you started registering for Resolution Session 2027 but didn't finish. Please complete your form and payment here: ${link}`;
  if (r.status === 'details' || r.status === 'rejected') return `${hi}, your registration for Resolution Session 2027 is almost done. Please pay ${rupees(r.amount)} and upload the payment screenshot here: ${link}`;
  return `${hi}, thanks for registering for Resolution Session 2027.`;
}

function checkBadge(r) {
  const c = r.auto_check;
  if (!c) return '<div class="check check--wait">Reading screenshot…</div>';
  if (c.ok) return '<div class="check check--ok">✓ Looks right · amount, payee, success and UPI ref all found</div>';
  return `<div class="check check--warn"><b>⚠ Check this</b><ul>${c.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <button type="button" class="linkish" data-recheck="${r.id}">Read again</button></div>`;
}

// Waiting-list number: order of joining among people still waiting.
function wlPos(r) {
  const q = all.filter((x) => x.status === 'waitlist').sort((a, b) => new Date(a.waitlist_at) - new Date(b.waitlist_at) || a.id - b.id);
  return q.findIndex((x) => x.id === r.id) + 1;
}

function pill(r) {
  if (r.status === 'rejected' && r.revoked_at) return '<span class="pill s-rejected">Revoked</span>';
  if (r.status === 'details' && r.revoked_at) return '<span class="pill s-details">Revoked · incomplete</span>';
  if (r.status === 'waitlist') return `<span class="pill s-waitlist">Waiting list #${wlPos(r)}</span>`;
  if (r.status === 'details' && r.seat_offered) return '<span class="pill s-offered">Request approved · not paid</span>';
  if (r.status === 'verified') {
    if (r.approved_by === 'auto') return `<span class="pill s-auto${r.auto_reviewed_at ? ' is-ok' : ''}">${r.auto_reviewed_at ? 'Auto-approved ✓' : 'Auto-approved · check'}</span>`;
    if (r.approved_by === 'manual') return '<span class="pill s-verified">Approved · no screenshot</span>';
  }
  return `<span class="pill s-${esc(r.status)}">${LABEL[r.status] || esc(r.status)}</span>`;
}

function card(r) {
  const digits = r.phone.replace('+', '');
  const pending = r.status === 'submitted';
  const dash = '<span class="muted">Not filled</span>';
  const form = [
    ['WhatsApp', `<a href="tel:${esc(r.phone)}">${esc(r.phone.replace('+91', '+91 '))}</a>`],
    ['City', esc(r.city) || dash],
    ['Age', esc(r.age) || dash],
    ['AoL program', r.aol_done == null ? dash : (r.aol_done ? 'Yes, done' : 'No')],
    ['Heard from', `<span class="clamp1" title="${esc(r.reference)}">${esc(r.reference) || dash}</span>`],
    ['Notes', `<span class="clamp" title="${esc(r.notes)}">${esc(r.notes) || '<span class="muted">Left blank</span>'}</span>`],
    ['UPI ref', r.utr ? `<span class="mono">${esc(r.utr)}</span>` : (r.has_screenshot ? '<span class="muted">Not found</span>' : dash)],
    ['Amount', r.status === 'verified' ? `${rupees(r.amount)} paid${r.auto_check?.manual ? ' · approved without screenshot' : ''}` : r.has_screenshot ? `${rupees(r.amount)} · screenshot sent` : `${rupees(r.amount)} due`],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const app = [r.installed && 'App installed', r.notifications && 'Notifications on'].filter(Boolean).join(' · ');
  return `
  <article class="reg" data-id="${r.id}">
    <div class="reg__head">
      <h3 title="${esc(r.name)}">${esc(r.name) || '<span style="color:#888">No name yet</span>'}</h3>
      ${pill(r)}
    </div>
    ${r.status === 'verified' && r.approved_by === 'auto' ? (r.auto_reviewed_at
      ? `<div class="auto auto--done">✓ Auto-approved from the screenshot · checked by you ${when(r.auto_reviewed_at)}</div>`
      : `<div class="auto"><b>⚡ Auto-approved</b> from the screenshot, ${when(r.reviewed_at)}. Please look at it once.<button type="button" data-reviewed="${r.id}">Looks fine ✓</button></div>`) : ''}
    <dl class="reg__form">${form}</dl>
    <div class="note">${r.admin_note
      ? `<p><b>Admin note</b> ${esc(r.admin_note)}</p><button type="button" data-note="${r.id}">Edit note</button>`
      : `<button type="button" data-note="${r.id}">+ Add note</button>`}</div>
    ${r.has_screenshot ? checkBadge(r) : ''}
    ${r.has_screenshot
      ? `<button class="reg__shot" type="button" data-zoom="/api/admin/registrations/${r.id}/screenshot" aria-label="Open screenshot"><img loading="lazy" src="/api/admin/registrations/${r.id}/screenshot" alt="Payment screenshot from ${esc(r.name)}"></button>`
      : `<div class="reg__noshot">${r.auto_check?.manual ? 'Approved by hand, no screenshot' : 'No payment screenshot yet'}</div>`}
    <div class="actions">
      ${r.has_screenshot ? `<div class="decide">
        ${r.status !== 'verified' ? `<button class="approve" data-status="verified">Approve</button>` : ''}
        ${r.status === 'submitted' ? `<button class="reject" data-status="rejected">Reject</button>` : ''}
      </div>` : ''}
      ${r.status === 'verified' ? `<div class="decide"><button class="reject" data-revoke="1">Revoke registration</button></div>` : ''}
      ${r.status === 'rejected' ? `<div class="decide"><button class="approve" data-back="1">Move back to Incomplete</button></div>` : ''}
      ${r.status === 'waitlist' ? `<div class="decide">
        <button class="approve" data-offer="1">Approve request</button>
        <button class="reject" data-status="rejected">Decline</button>
      </div>` : ''}
      ${!r.has_screenshot && (r.status === 'started' || r.status === 'details') ? `<div class="decide">
        ${r.status === 'details' ? '<button class="approve" data-status="verified" data-manual="1">Approve without screenshot</button>' : ''}
        <button class="reject" data-status="rejected">Reject</button>
      </div>` : ''}
      <div class="contact">
        <a class="wa" href="https://wa.me/${esc(digits)}?text=${encodeURIComponent(waText(r))}" target="_blank" rel="noopener">WhatsApp</a>
        <a href="tel:${esc(r.phone)}">Call</a>
      </div>
    </div>
    ${r.checked_in_at ? `<div class="reg__in">✓ Checked in at the session, ${when(r.checked_in_at)}</div>` : ''}
    <div class="reg__time">Started ${when(r.created_at)}${r.paid_at ? ` · Paid ${when(r.paid_at)}` : ''}${r.revoked_at && ['rejected', 'details'].includes(r.status) ? ` · Revoked ${when(r.revoked_at)}` : ''}${r.reviewed_at && !pending && !(r.revoked_at && ['rejected', 'details'].includes(r.status)) ? ` · ${r.status === 'verified' ? (r.approved_by === 'auto' ? 'Auto-approved' : 'Approved by admin') : 'Reviewed'} ${when(r.reviewed_at)}` : ''}${app ? ` · ${app}` : ''}</div>
  </article>`;
}

function draw() {
  const q = $('#q').value.trim().toLowerCase();
  let list = all.filter(TABS[tab].match).filter((r) => !q
    || [r.name, r.phone, r.city, r.reference, r.utr].some((v) => String(v || '').toLowerCase().includes(q)));
  if (tab === 'waitlist') list.sort((a, b) => wlPos(a) - wlPos(b));
  $('#hint').textContent = TABS[tab].hint;
  const clean = all.filter((r) => r.status === 'submitted' && r.auto_check?.ok).length;
  $('#approve-clean').hidden = !(tab === 'pending' && clean > 0);
  $('#approve-clean').textContent = `Approve all that look right (${clean})`;
  $('#list').innerHTML = list.map(card).join('') || '<p class="empty">Nothing here right now.</p>';
}

async function load() {
  const res = await fetch('/api/admin/registrations');
  if (res.status === 401) { location.replace(`/admin-login?next=${encodeURIComponent(location.pathname)}`); return; }
  if (!res.ok) return;
  const d = await res.json();
  all = d.registrations;
  TABS.pending.hint = d.autoApprove
    ? 'Screenshots that look right are approved automatically. These ones need your eyes: approve or reject.'
    : 'Check each screenshot against your UPI app, then approve or reject. They get a notification and an update in the app either way.';
  for (const k of Object.keys(TABS)) $(`#c-${k}`).textContent = all.filter(TABS[k].match).length;
  $('#s-approved').textContent = all.filter(TABS.approved.match).length;
  $('#s-pending').textContent = all.filter(TABS.pending.match).length;
  $('#s-incomplete').textContent = all.filter(TABS.incomplete.match).length;
  $('#s-in').textContent = all.filter((r) => r.checked_in_at).length;
  $('#s-seats').textContent = Math.max(0, d.seats - d.taken);
  $('#s-price').textContent = rupees(d.amount);
  $('#s-price-label').textContent = d.early ? 'Early Bird now' : 'Price now';
  draw();
}

document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
  tab = b.dataset.tab;
  document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  draw();
}));
$('#q').addEventListener('input', draw);

$('#list').addEventListener('click', async (e) => {
  const rc = e.target.closest('[data-recheck]');
  if (rc) { rc.textContent = 'Reading…'; await fetch(`/api/admin/registrations/${rc.dataset.recheck}/recheck`, { method: 'POST' }); return load(); }
  const z = e.target.closest('[data-zoom]');
  if (z) { $('#zoom img').src = z.dataset.zoom; $('#zoom').showModal(); return; }
  const rv = e.target.closest('[data-reviewed]');
  if (rv) { rv.disabled = true; await fetch(`/api/admin/registrations/${rv.dataset.reviewed}/reviewed`, { method: 'POST' }); return load(); }
  const nb = e.target.closest('[data-note]');
  if (nb) return openDecide(all.find((x) => String(x.id) === nb.dataset.note), 'note');
  const ob = e.target.closest('[data-offer]');
  if (ob) return openDecide(all.find((x) => String(x.id) === ob.closest('.reg').dataset.id), 'offer');
  const bk = e.target.closest('[data-back]');
  if (bk) return openDecide(all.find((x) => String(x.id) === bk.closest('.reg').dataset.id), 'back');
  const rk = e.target.closest('[data-revoke]');
  if (rk) return openDecide(all.find((x) => String(x.id) === rk.closest('.reg').dataset.id), 'revoke');
  const b = e.target.closest('button[data-status]');
  if (!b) return;
  const r = all.find((x) => String(x.id) === b.closest('.reg').dataset.id);
  openDecide(r, b.dataset.status === 'verified' ? (b.dataset.manual ? 'manual' : 'approve') : 'reject');
});

// One dialog for approve / reject / note, so the admin can leave a note while deciding.
let deciding = null;
function openDecide(r, mode) {
  if (!r) return;
  deciding = { r, mode };
  const d = $('#decide');
  const name = esc(r.name || 'this person');
  const T = {
    approve: [`Approve ${name}?`, `They get their entry pass and a "Seat confirmed" notification.`, 'Approve'],
    manual: [`Approve ${name} without a screenshot?`, `Only do this if you've seen ${rupees(r.amount)} arrive in your UPI app. They get their entry pass and a "Seat confirmed" notification.`, 'Approve'],
    reject: r.status === 'waitlist'
      ? [`Decline ${name}'s request?`, 'Moves it to Rejected. No message is sent.', 'Decline']
      : r.has_screenshot
      ? [`Reject ${name}'s screenshot?`, `They get a notification asking them to upload it again.`, 'Reject']
      : [`Reject ${esc(r.name) || esc(r.phone)}?`, `Moves this incomplete registration to Rejected. No message is sent.`, 'Reject'],
    revoke: [`Revoke ${name}'s registration?`, `Use this if they were approved by mistake. Their entry pass stops working at the door. Choose where their registration goes.`, 'Revoke'],
    back: [`Move ${name} back to Incomplete?`, `They can pay and upload a screenshot again from their link, and a seat is kept for them. No message is sent; use WhatsApp to send them the link.`, 'Move back'],
    note: [`Note for ${name}`, 'Only admins see this.', 'Save note'],
    offer: [`Approve ${name}'s seat request?`, `This gives them a seat over the ${150} limit. They can then pay and upload a screenshot to get their pass. Send them the WhatsApp message after approving.`, 'Approve request'],
  }[mode];
  $('#decide-title').innerHTML = T[0];
  $('#decide-text').textContent = T[1];
  $('#decide-go').textContent = T[2];
  $('#decide-go').className = `btn ${mode === 'reject' || mode === 'revoke' ? 'btn--danger' : ''}`;
  $('#decide-tell').hidden = mode !== 'revoke';
  $('#decide-to').hidden = mode !== 'revoke';
  $('#decide-to [value=details]').checked = true;
  $('#decide-notify').checked = false;
  $('#decide-note').value = r.admin_note || '';
  d.showModal();
  if (mode === 'note') $('#decide-note').focus();
}
$('#decide-cancel').addEventListener('click', () => $('#decide').close());
$('#decide-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { r, mode } = deciding;
  const note = $('#decide-note').value.trim();
  $('#decide-go').disabled = true;
  try {
    if (mode === 'note') {
      await fetch(`/api/admin/registrations/${r.id}/note`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note }) });
    } else if (mode === 'back') {
      await fetch(`/api/admin/registrations/${r.id}/incomplete`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: note || null }) });
    } else if (mode === 'revoke') {
      await fetch(`/api/admin/registrations/${r.id}/revoke`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: note || null, notify: $('#decide-notify').checked, to: $('#decide-to input:checked').value }) });
    } else if (mode === 'offer') {
      await fetch(`/api/admin/registrations/${r.id}/offer`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: note || null }) });
    } else {
      await fetch(`/api/admin/registrations/${r.id}/status`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: mode === 'reject' ? 'rejected' : 'verified', note: note || null }),
      });
    }
  } finally { $('#decide-go').disabled = false; }
  $('#decide').close();
  await load();
});
$('#zoom').addEventListener('click', () => $('#zoom').close());

$('#approve-clean').addEventListener('click', async () => {
  const n = all.filter((r) => r.status === 'submitted' && r.auto_check?.ok).length;
  if (!confirm(`Approve ${n} registration${n === 1 ? '' : 's'} whose screenshot looks right? Each person gets a "Seat confirmed" notification.`)) return;
  $('#approve-clean').disabled = true;
  await fetch('/api/admin/approve-clean', { method: 'POST' });
  $('#approve-clean').disabled = false;
  load();
});

load();
let ticks = 0;
setInterval(() => {
  ticks += 1;
  const reading = all.some((r) => r.has_screenshot && !r.auto_check);
  if (!document.hidden && !$('#zoom').open && (reading || ticks % 6 === 0)) load();
}, 10_000);

// ---------- Notifications ----------
document.querySelectorAll('.views button').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.views button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  $('#view-regs').hidden = b.dataset.view !== 'regs';
  $('#view-notify').hidden = b.dataset.view !== 'notify';
  if (b.dataset.view === 'notify') loadSent();
}));

const AUD = { all: 'Everyone with the app', confirmed: 'Approved seats only' };
async function loadSent() {
  const d = await fetch('/api/admin/notifications').then((r) => r.json());
  $('#subs').textContent = `${d.subscribers.all} ${d.subscribers.all === 1 ? 'phone has' : 'phones have'} notifications on (${d.subscribers.confirmed} with approved seats). Every message also appears under Updates in the app.`;
  $('#sent').innerHTML = d.notifications.map((n) => `
    <div class="sent"><b>${esc(n.title)}</b><p>${esc(n.body)}</p>
      <small>${when(n.created_at)} · ${AUD[n.audience] || esc(n.audience)} · delivered to ${n.sent} phone${n.sent === 1 ? '' : 's'}${n.failed ? `, ${n.failed} failed` : ''}</small>
      <button type="button" data-del="${n.id}">Remove from app</button></div>`).join('') || '<p class="tab-hint">Nothing sent yet.</p>';
}

['#n-title', '#n-body'].forEach((id) => $(id).addEventListener('input', () => {
  $('#pv-title').textContent = $('#n-title').value || 'Title';
  $('#pv-body').textContent = $('#n-body').value || 'Message';
}));

$('#compose').addEventListener('submit', async (e) => {
  e.preventDefault();
  const audience = document.querySelector('input[name=aud]:checked').value;
  if (!confirm(`Send "${$('#n-title').value}" to ${AUD[audience].toLowerCase()}?`)) return;
  const btn = $('#compose button[type=submit]');
  btn.disabled = true;
  $('#n-result').textContent = '';
  try {
    const r = await fetch('/api/admin/notifications', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: $('#n-title').value, body: $('#n-body').value, url: $('#n-url').value, audience }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || 'Could not send.');
    $('#n-result').style.color = 'var(--green)';
    $('#n-result').textContent = `Sent to ${d.sent} phone${d.sent === 1 ? '' : 's'}, and added to Updates in the app.`;
    $('#compose').reset();
    $('#pv-title').textContent = 'Title'; $('#pv-body').textContent = 'Message';
    loadSent();
  } catch (x) {
    $('#n-result').style.color = '';
    $('#n-result').textContent = x.message;
  } finally { btn.disabled = false; }
});

$('#sent').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-del]');
  if (!b || !confirm('Remove this message from Updates in the app? Phones that already got it keep it.')) return;
  await fetch(`/api/admin/notifications/${b.dataset.del}`, { method: 'DELETE' });
  loadSent();
});

document.getElementById('signout')?.addEventListener('click', async () => {
  await fetch('/api/admin-logout', { method: 'POST' }).catch(() => {});
  location.replace('/admin-login');
});

// CSV export with a registration-date filter (dates are India time).
const istDay = (offset) => new Date(Date.now() + 330 * 6e4 - offset * 864e5).toISOString().slice(0, 10);
$('#export-open').addEventListener('click', () => $('#export').showModal());
$('#export-cancel').addEventListener('click', () => $('#export').close());
document.querySelectorAll('#export [data-range]').forEach((b) => b.addEventListener('click', () => {
  const r = b.dataset.range;
  $('#ex-from').value = r === '' ? '' : istDay(Number(r));
  $('#ex-to').value = r === '' ? '' : istDay(r === '1' ? 1 : 0);
}));
$('#export-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = new URLSearchParams();
  if ($('#ex-from').value) q.set('from', $('#ex-from').value);
  if ($('#ex-to').value) q.set('to', $('#ex-to').value);
  if ($('#ex-status').value) q.set('status', $('#ex-status').value);
  location.href = `/api/admin/registrations.csv${q.size ? `?${q}` : ''}`;
  $('#export').close();
});
