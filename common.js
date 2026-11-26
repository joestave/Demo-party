// Shared by site.html and admin.html. Both pages read/write the same localStorage
// key, so open them in the SAME browser (Chrome or Edge recommended).
const KEY = 'tp_db_v1';
const FLOORS = {
  main:  { name: 'الصالة الرئيسية', rows: 'ABCDEFGHIJKLMNOPQR'.split(''), counts: [21,23,23,26,25,28,27,28,27,29,29,29,29,31,31,31,31,26] },
  upper: { name: 'البلكون',        rows: 'ABCDEFGH'.split(''),           counts: [35,35,35,30,30,30,32,32] },
};
const HOLD_MS = 10 * 60 * 1000;

function seed() {
  const d = new Date(Date.now() + 14 * 864e5); d.setHours(20, 0, 0, 0);
  return {
    pin: '1234',
    pay: { cash: '01282755597', instapay: '01203794595', whatsapp: '', note: 'حوّل المبلغ بالظبط على أحد الرقمين، وبعدها اكتب رقم العملية أو رقم الموبايل اللي حولت منه.' },
    events: [{ id: 'ev1', name: 'حفل تجريبي', artist: 'اسم الفنان', venue: 'المسرح', startsAt: d.toISOString(), poster: '', status: 'published', prices: { main: 500, upper: 300 }, max: 6 }],
    orders: [],
  };
}
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.events) return d; } catch (e) {}
  const s = seed(); save(s); return s;
}
function save(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const egp = (n) => Number(n).toLocaleString('ar-EG') + ' ج.م';
const fmtDate = (iso) => new Date(iso).toLocaleString('ar-EG', { dateStyle: 'full', timeStyle: 'short' });
const rid = (n, pre = '') => pre + Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const statusLabel = { hold: 'محجوز مؤقتًا', pending: 'قيد المراجعة', approved: 'مؤكد', rejected: 'مرفوض', expired: 'انتهى الحجز' };
function effStatus(o) { return o.status === 'hold' && Date.now() > o.holdUntil ? 'expired' : o.status; }
// seats that can't be selected for an event: approved, pending review, or an unexpired hold
function takenSeats(db, eventId, ignoreOrderId) {
  const set = new Set();
  db.orders.forEach((o) => {
    if (o.eventId !== eventId || o.id === ignoreOrderId) return;
    const s = effStatus(o);
    if (s === 'approved' || s === 'pending' || s === 'hold') o.seats.forEach((x) => set.add(x));
  });
  return set;
}
const seatLabel = (id) => { const [f, r, n] = id.split('-'); return `${FLOORS[f].name} · صف ${r} · كرسي ${n}`; };
const seatPrice = (ev, id) => Number(ev.prices[id.split('-')[0]] || 0);
function copyText(t, btn) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).catch(() => { const i = document.createElement('input'); i.value = t; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); }).finally(() => { if (btn) { const o = btn.textContent; btn.textContent = 'تم النسخ ✓'; setTimeout(() => (btn.textContent = o), 1200); } }); }
function drawQRs(root) {
  root.querySelectorAll('.qr[data-code]').forEach((el) => {
    if (el.dataset.done) return; el.dataset.done = 1;
    if (window.QRCode) new QRCode(el, { text: el.dataset.code, width: 140, height: 140 }); else el.innerHTML = '<small>QR يحتاج إنترنت</small>';
  });
}
