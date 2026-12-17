const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = (d) => (d ? new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '');
const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

const LABEL = { started: 'Incomplete · number only', details: 'Incomplete · not paid', submitted: 'To approve', verified: 'Approved', rejected: 'Rejected' };
const TABS = {
  pending: { match: (r) => r.status === 'submitted', hint: 'Check each screenshot against your UPI app, then approve or reject.' },
  approved: { match: (r) => r.status === 'verified', hint: 'Payment checked. Use WhatsApp to send the confirmation.' },
  incomplete: { match: (r) => r.status === 'started' || r.status === 'details', hint: "Started registering but didn't upload a payment screenshot." },
  rejected: { match: (r) => r.status === 'rejected', hint: 'Screenshot did not match a payment. They can upload again from the same link.' },
  all: { match: () => true, hint: '' },
};

let all = [];
let tab = 'pending';

function waText(r) {
  const first = (r.name || '').split(' ')[0];
  const hi = first ? `Hi ${first}` : 'Hi';
  if (r.status === 'verified') return `${hi}, your seat for Resolution Session 2027 is confirmed. See you on 3 Jan 2027, 5:00 PM at Art of Living Main Centre, Sunpharma Rd., Vadodara.`;
  if (r.status === 'rejected') return `${hi}, we couldn't match your payment screenshot for Resolution Session 2027. Could you send it again?`;
  if (r.status === 'started' || r.status === 'details') return `${hi}, you started registering for Resolution Session 2027. Need any help finishing?`;
  return `${hi}, thanks for registering for Resolution Session 2027.`;
}

function card(r) {
  const digits = r.phone.replace('+', '');
  const pending = r.status === 'submitted';
  const dash = '<span class="muted">Not filled</span>';
  const form = [
    ['WhatsApp', `<a href="tel:${esc(r.phone)}">${esc(r.phone.replace('+91', '+91 '))}</a>`],
    ['City', esc(r.city) || dash],
    ['Age', esc(r.age) || dash],
    ['Notes', `<span class="clamp" title="${esc(r.notes)}">${esc(r.notes) || '<span class="muted">Left blank</span>'}</span>`],
    ['Amount', r.has_screenshot ? `${rupees(r.amount)} paid` : `${rupees(r.amount)} due`],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const app = [r.installed && 'App installed', r.notifications && 'Notifications on'].filter(Boolean).join(' · ');
  return `
  <article class="reg" data-id="${r.id}">
    <div class="reg__head">
      <h3 title="${esc(r.name)}">${esc(r.name) || '<span style="color:#888">No name yet</span>'}</h3>
      <span class="pill s-${esc(r.status)}">${LABEL[r.status] || esc(r.status)}</span>
    </div>
    <dl class="reg__form">${form}</dl>
    ${r.has_screenshot
      ? `<button class="reg__shot" type="button" data-zoom="/api/admin/registrations/${r.id}/screenshot" aria-label="Open screenshot"><img loading="lazy" src="/api/admin/registrations/${r.id}/screenshot" alt="Payment screenshot from ${esc(r.name)}"></button>`
      : `<div class="reg__noshot">No payment screenshot yet</div>`}
    <div class="actions">
      ${r.has_screenshot ? `<div class="decide">
        ${r.status !== 'verified' ? `<button class="approve" data-status="verified">Approve</button>` : ''}
        ${r.status !== 'rejected' ? `<button class="reject" data-status="rejected">Reject</button>` : ''}
      </div>` : ''}
      <div class="contact">
        <a class="wa" href="https://wa.me/${esc(digits)}?text=${encodeURIComponent(waText(r))}" target="_blank" rel="noopener">WhatsApp</a>
        <a href="tel:${esc(r.phone)}">Call</a>
      </div>
    </div>
    <div class="reg__time">Started ${when(r.created_at)}${r.paid_at ? ` · Paid ${when(r.paid_at)}` : ''}${r.reviewed_at && !pending ? ` · Reviewed ${when(r.reviewed_at)}` : ''}${app ? ` · ${app}` : ''}</div>
  </article>`;
}

function draw() {
  const q = $('#q').value.trim().toLowerCase();
  const list = all.filter(TABS[tab].match).filter((r) => !q
    || [r.name, r.phone, r.city].some((v) => String(v || '').toLowerCase().includes(q)));
  $('#hint').textContent = TABS[tab].hint;
  $('#list').innerHTML = list.map(card).join('') || '<p class="empty">Nothing here right now.</p>';
}

async function load() {
  const res = await fetch('/api/admin/registrations');
  if (!res.ok) return;
  const d = await res.json();
  all = d.registrations;
  for (const k of Object.keys(TABS)) $(`#c-${k}`).textContent = all.filter(TABS[k].match).length;
  $('#s-approved').textContent = all.filter(TABS.approved.match).length;
  $('#s-pending').textContent = all.filter(TABS.pending.match).length;
  $('#s-incomplete').textContent = all.filter(TABS.incomplete.match).length;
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
  const z = e.target.closest('[data-zoom]');
  if (z) { $('#zoom img').src = z.dataset.zoom; $('#zoom').showModal(); return; }
  const b = e.target.closest('button[data-status]');
  if (!b) return;
  const id = b.closest('.reg').dataset.id;
  b.disabled = true;
  await fetch(`/api/admin/registrations/${id}/status`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: b.dataset.status }),
  });
  await load();
});
$('#zoom').addEventListener('click', () => $('#zoom').close());

load();
setInterval(() => { if (!document.hidden && !$('#zoom').open) load(); }, 60_000);
