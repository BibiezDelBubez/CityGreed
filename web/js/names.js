/* ---------- nomi del gioco: prodotti, indirizzi, edifici, che cos'e' un negozio ---------- */
const slug = k => String(k || '').replace(/^ba:[a-z]+_/, '');   // «ba:itemname_hotdog» -> «hotdog»
const nm = k => D.names[k] || slug(k);
const nameEn = k => (D.namesEn && D.namesEn[k]) || slug(k);   // nome inglese di un prodotto o di un tipo di attivita'
const NB = x => 'ba:neighborhood_' + x;
const addrId = (street, number) => street + '|' + number;
const addrName = b => b.n + ' ' + (D.streets[b.s] || b.s);
const BUILDING = new Map(D.buildings.map(b => [addrId(b.s, b.n), b]));
const NOT_COUNTED_AS_SHOP = ['headquarters', 'warehouse', 'factory'];   // deduzione dal salvataggio, non dato del gioco
const isShopType = t => !!t && !NOT_COUNTED_AS_SHOP.includes(slug(t));
