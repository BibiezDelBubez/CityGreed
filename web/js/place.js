/* ---------- dove si trova: strade e avenue che lo racchiudono ---------- */
const NUMBERED_STREET = /^\d+(st|nd|rd|th) (Avenue|Street)$/;
const NEAR_LABEL = 260;   // m
function whereIs(b) {
  const c = b.c;
  if (!c) return '';
  const nearest = {};
  for (const [name, x, z] of D.labels) {
    if (!NUMBERED_STREET.test(name)) continue;
    const avenue = /Avenue/.test(name), d = avenue ? Math.abs(x - c[0]) : Math.abs(z - c[1]);
    if (d > NEAR_LABEL) continue;
    const k = name + avenue;
    if (!nearest[k] || d < nearest[k].d) nearest[k] = {name, avenue, d, v: avenue ? z : x};
  }
  const around = avenue => {
    const list = Object.values(nearest).filter(o => o.avenue === avenue), at = avenue ? c[1] : c[0];
    const below = list.filter(o => o.v <= at).sort((a, b) => b.v - a.v)[0], above = list.filter(o => o.v > at).sort((a, b) => a.v - b.v)[0];
    const names = [below, above].filter(Boolean).map(o => o.name);
    return names.length === 2 ? 'tra ' + names.join(' e ') : names.length ? 'vicino a ' + names[0] : '';
  };
  return [around(true), around(false)].filter(Boolean).join(' · ');
}
