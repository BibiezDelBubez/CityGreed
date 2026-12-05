/* ---------- Rifornimenti, esportazione: stesse colonne della tabella, piu' codice e importazione ---------- */
function exportTable() {
  const value = (c, r) => (c.orderOnly && !r.imported) ? '' : c.csv ? c.csv(r) : typeof c.value(r) === 'number' ? Math.round(c.value(r)) : c.value(r);
  return [PRODUCT_COLUMNS.map(c => c.label), ...state.supplyList.map(r => PRODUCT_COLUMNS.map(c => value(c, r)))];
}
function copyTable() {
  const text = exportTable().map(r => r.join('\t')).join('\n');
  const done = () => { const b = $('#supCopy'), t = b.textContent; b.textContent = 'Copiato'; setTimeout(() => b.textContent = t, 1200); };
  const fallback = () => { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); done(); };
  navigator.clipboard ? navigator.clipboard.writeText(text).then(done, fallback) : fallback();
}
function downloadCsv() {
  const quote = v => /[;"\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v;
  const csv = '﻿' + exportTable().map(r => r.map(quote).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
  a.download = 'rifornimenti-giorno-' + (state.day - 1) + '.csv';
  a.click(); URL.revokeObjectURL(a.href);
}

