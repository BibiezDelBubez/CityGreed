/* ---------- lettura del file: trascinamento, selezione, decompressione ---------- */
async function loadFile(file) {
  const box = $('#info');
  box.className = ''; box.textContent = 'Leggo ' + file.name + '…';
  try {
    const stream = file.stream().pipeThrough(new DecompressionStream('gzip'));
    const root = parseSave(await new Response(stream).arrayBuffer());
    if (!root || !root.BuildingRegistrations) throw new Error('non sembra un salvataggio di Big Ambitions');
    applySave(root);
    box.innerHTML = '<b>' + esc(root.SaveGameName || file.name) + '</b> · giorno ' + esc(root.Day) + ' · build ' + esc(root.buildNumberAtLastSave) +
      '<br>Dopo aver salvato in gioco, trascina di nuovo il file.';
  } catch (err) { box.className = 'err'; box.textContent = 'Non riesco a leggere il file: ' + err.message; }
}

function bindFileInput() {
  const drop = $('#drop');
  $('#file').onchange = e => { if (e.target.files[0]) loadFile(e.target.files[0]); e.target.value = ''; };
  addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  addEventListener('dragleave', e => { if (!e.relatedTarget) drop.classList.remove('over'); });
  addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]); });
}
