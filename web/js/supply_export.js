/* ---------- Rifornimenti, esportazione: stesse colonne della tabella, piu' codice e importazione ---------- */
const supplyCellValue = (c, r) => (c.orderOnly && !r.imported) ? '' : c.csv ? c.csv(r) : typeof c.value(r) === 'number' ? Math.round(c.value(r)) : c.value(r);
const exportTable = () => tableRows(PRODUCT_COLUMNS, state.supplyList, supplyCellValue);
const copySupply = () => copyRows(exportTable(), $('#supCopy'));
const downloadSupply = () => saveCsv(exportTable(), 'rifornimenti-giorno-' + (state.day - 1) + '.csv');
