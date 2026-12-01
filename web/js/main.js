/* ---------- avvio ---------- */
function bindFileInput() {
  const drop = $('#drop');
  $('#file').onchange = e => { if (e.target.files[0]) loadFile(e.target.files[0]); e.target.value = ''; };
  addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  addEventListener('dragleave', e => { if (!e.relatedTarget) drop.classList.remove('over'); });
  addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]); });
}
buildControls(); drawBase(); buildShapes(); bindPanning(); bindSearch(); bindFileInput();
fit(...AREAS.mh); draw();
