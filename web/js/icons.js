/* ---------- icone ---------- */
const svgIcon = n => `<svg class="ic" viewBox="0 0 24 24">${IC.svg[n]}</svg>`;
function mountIcons() {   // le icone scritte nella pagina (svg con data-ic)
  $$('svg[data-ic]').forEach(s => { s.setAttribute('viewBox', '0 0 24 24'); s.innerHTML = IC.svg[s.dataset.ic]; });
}
