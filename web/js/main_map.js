/* ---------- avvio della pagina Mappa ---------- */
afterSave.push(fillFilters, draw, summary);
mountIcons(); mountSymbols(); buildControls(); drawBase(); buildShapes(); bindPanning(); bindSearch(); bindFileInput(); closeDropdownsOnOutsideClick();
fit(...AREAS.mh); draw();
