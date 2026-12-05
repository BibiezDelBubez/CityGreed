/* ---------- formato dei numeri ---------- */
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');   // sempre il punto delle migliaia
const percent = x => x === null ? '' : Math.round(x * 100);
const deltaText = d => { const p = percent(d); return p === '' ? '·' : p === 0 ? '0%' : (p > 0 ? '+' : '−') + Math.abs(p) + '%'; };
