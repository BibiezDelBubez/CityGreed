/* ---------- esportazione di una tabella: righe di valori, copia per Excel e file CSV ---------- */
/* Intestazioni piu' una riga per elemento. `value(colonna, riga)` sceglie cosa scrivere: predefinito csv() della colonna, se c'e', altrimenti il valore. */
function tableRows(cols, rows, value = (c, r) => c.csv ? c.csv(r) : c.value(r)) {
  return [cols.map(c => c.label), ...rows.map(r => cols.map(c => value(c, r)))];
}
function copyRows(rows, button) {
  const text = rows.map(r => r.join('\t')).join('\n');
  const done = () => { const t = button.textContent; button.textContent = 'Copiato'; setTimeout(() => button.textContent = t, 1200); };
  const fallback = () => { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); done(); };
  navigator.clipboard ? navigator.clipboard.writeText(text).then(done, fallback) : fallback();
}
function saveCsv(rows, filename) {
  const quote = v => /[;"\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v;
  const csv = '﻿' + rows.map(r => r.map(quote).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
  a.download = filename;
  a.click(); URL.revokeObjectURL(a.href);
}

