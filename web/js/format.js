/* ---------- formato dei numeri ---------- */
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');   // sempre il punto delle migliaia
const percent = x => x === null ? '' : Math.round(x * 100);
const deltaText = d => { const p = percent(d); return p === '' ? '·' : p === 0 ? '0%' : (p > 0 ? '+' : '−') + Math.abs(p) + '%'; };
const comma = n => String(n).replace('.', ',');   // virgola decimale italiana
const priceText = n => comma(n.toFixed(2));   // prezzo con i centesimi: 12,50
const signedPercent = (x, digits = 1) => {   // +12,3% / −3,0%: guadagno medio in percentuale
  const t = (Math.abs(x) * 100).toFixed(digits);
  return (+t === 0 ? '' : x > 0 ? '+' : '−') + comma(t) + '%';
};
