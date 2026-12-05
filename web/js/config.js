/* ---------- i rivali, chi possiede, i ruoli: solo configurazione ---------- */
const SPECIAL = [
  {key: 'huang',   name: 'Huang Guo',         slug: 'huang_guo',              nb: NB('midtown'),        color: '#ee3ee0'},
  {key: 'ingrid',  name: 'Ingrid Schneider',  slug: 'ingrid_schneider',       nb: NB('garmentdistrict'), color: '#3fe02a'},
  {key: 'jessica', name: 'Jessica Johnson',   slug: 'jessica_johnson',        nb: NB('hellskitchen'),   color: '#3d6bff'},
  {key: 'thierry', name: 'Thierry L. Moreau', slug: 'thierry_laurent_moreau', nb: NB('murrayhill'),     color: '#ff3b3b'}];
const OWNERS = [...SPECIAL, {key: 'me', name: 'Le mie', color: '#ffffff'}, {key: 'other', name: 'Altri rivali', color: '#e0b84c', off: true}];
const ROLES = [
  {key: 'prop',   layer: 'Di proprietà', plural: 'Proprietà', mark: 'sw'},
  {key: 'tenant', layer: 'In affitto',   plural: 'Affitti',   mark: 'sw striped'},
  {key: 'biz',    layer: 'Attività',     plural: 'Attività',  mark: 'sw round'}];
