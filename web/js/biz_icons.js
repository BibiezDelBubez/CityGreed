/* ---------- icone dei tipi di attivita' ---------- */
const bizIcon = t => IC.biz[slug(t)] || 'store';
const bizLabel = t => `${svgIcon(bizIcon(t))} ${esc(nm(t))}`;
