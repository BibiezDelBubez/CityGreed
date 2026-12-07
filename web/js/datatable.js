/* ---------- tabella generica con totali, ordinamento e dettaglio che si apre, e definizione delle colonne ---------- */
/* Tabella generica. cols = colonne (vedi `column`), sort = {key, dir} rende cliccabili le intestazioni,
   sub = dettaglio che si apre con un clic sulla riga, open = insieme delle chiavi (r.key) delle righe aperte. */
function dataTable({cols, rows, sort, sub, open}) {
  const cls = c => c.text ? '' : 'num';
  const arrow = c => sort && sort.key === c.key ? (sort.dir < 0 ? ' ▼' : ' ▲') : '';
  let h = '<table class="data"><thead><tr>' + cols.map(c => `<th${sort ? ` data-sort="${c.key}"` : ''} class="${cls(c)}">${c.label}${arrow(c)}</th>`).join('') + '</tr></thead><tbody>';
  for (const r of rows) {
    const isOpen = sub && open.has(r.key);
    h += `<tr${sub ? ` class="p" data-k="${esc(r.key)}"` : ''}>` + cols.map(c => `<td class="${cls(c)}">${c.cell(r, isOpen)}</td>`).join('') + '</tr>';
    if (isOpen) h += `<tr class="sub"><td colspan="${cols.length}">${sub(r)}</td></tr>`;
  }
  const foot = cols.map((c, i) => `<td class="${cls(c)}">${i === 0 ? `Totale (${rows.length})` : c.sum ? c.format(sum(rows.map(c.value))) : ''}</td>`).join('');
  return h + `</tbody>${cols.some(c => c.sum) ? `<tfoot><tr>${foot}</tr></tfoot>` : ''}</table>`;
}
/* Confronto per ordinare le righe su una colonna (numeri o testo); le celle vuote vanno in fondo. */
const compareBy = (col, dir) => (a, b) => {
  const x = col.value(a) ?? -Infinity, y = col.value(b) ?? -Infinity;
  return dir * (typeof x === 'string' ? x.localeCompare(y) : x - y);
};
/* ---------- colonne: una sola definizione per tabella, ordinamento, totali ed esportazione ---------- */
const NOT_AVAILABLE = '<span class="note">n.d.</span>';
const orNotAvailable = (v, format) => v === null ? NOT_AVAILABLE : format(v);
/* opzioni: text (colonna di testo), sum (totale in fondo), orderOnly (solo prodotti da importare), exportOnly (non in tabella),
   format (come si scrive il numero), cell (cella intera), csv (valore esportato) */
const column = (key, label, value, opt = {}) => ({key, label, value, format: fmt, cell: (r, open) => (opt.format || fmt)(value(r), open), ...opt});
const textColumn = (key, label, value) => column(key, label, value, {text: true, cell: r => esc(value(r))});   // colonna di testo semplice
