/* ---------- statistica della domanda: funzioni pure, senza DOM ---------- */
const CYCLE = 7;   // giorni del ciclo settimanale del gioco

const sum = a => a.reduce((x, y) => x + y, 0);
const mean = a => a.length ? sum(a) / a.length : 0;
const median = a => {
  const s = [...a].sort((x, y) => x - y), n = s.length;
  return !n ? 0 : n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};
const stdev = a => { const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))); };

/* Filtro di Hampel: un valore piu' lontano di k scarti robusti (MAD) dalla mediana viene riportato al limite.
   Se piu' di meta' dei valori e' uguale (MAD = 0, tipico dei prodotti venduti raramente) non si tocca niente. */
function hampel(values, k = 3) {
  const m = median(values), mad = 1.4826 * median(values.map(v => Math.abs(v - m)));
  if (!mad) return {values, clipped: 0};
  const lo = m - k * mad, hi = m + k * mad;
  let clipped = 0;
  const out = values.map(v => { const c = Math.min(hi, Math.max(lo, v)); if (c !== v) clipped++; return c; });
  return {values: out, clipped};
}

/* Peso di ogni giorno del ciclo: vendite del giorno / media mobile centrata su 7 giorni, mediana per giorno, media 1.
   `totals` e' una Map giorno -> vendite totali. Un giorno del ciclo senza dati vale 1. */
function weekdayFactors(totals) {
  const ratios = Array.from({length: CYCLE}, () => []);
  for (const [d, v] of totals) {
    const around = Array.from({length: CYCLE}, (_, j) => totals.get(d - 3 + j));
    if (around.some(x => x === undefined)) continue;
    const avg = mean(around);
    if (avg > 0) ratios[d % CYCLE].push(v / avg);
  }
  const raw = ratios.map(r => r.length ? median(r) : 1), m = mean(raw);
  return raw.map(v => v / m);
}

/* Pendenza robusta (Theil-Sen): mediana delle pendenze tra coppie di giorni distanti almeno `gap` giorni. */
function theilSen(days, values, gap = 3) {
  const slopes = [];
  for (let i = 0; i < days.length; i++)
    for (let j = i + 1; j < days.length; j++)
      if (days[j] - days[i] >= gap) slopes.push((values[j] - values[i]) / (days[j] - days[i]));
  return slopes.length ? median(slopes) : 0;
}

/* Consumo atteso nella prossima settimana. `points` = [{day, v}] gia' corretti per il giorno del ciclo.
   1) estremi riportati al limite (Hampel); 2) media pesata sulla recenza (un giorno di `halfLife` giorni fa pesa la meta' di ieri);
   3) se i giorni sono abbastanza, si aggiunge meta' della tendenza (pendenza robusta) proiettata al centro della settimana (+4 giorni):
   la meta' perche' le tendenze non durano; senza correzione la stima resta indietro quando le vendite crescono. */
const TREND_WEIGHT = 0.5, TREND_AHEAD = 4, TREND_MIN_DAYS = 8;
function weeklyEstimate(points, lastDay, halfLife) {
  if (!points.length) return {weekly: 0, clipped: 0};
  const days = points.map(p => p.day), {values, clipped} = hampel(points.map(p => p.v));
  let weights = 0, total = 0;
  values.forEach((v, i) => { const w = 0.5 ** ((lastDay - days[i]) / halfLife); weights += w; total += w * v; });
  let level = total / weights;
  if (points.length >= TREND_MIN_DAYS) level += TREND_WEIGHT * TREND_AHEAD * theilSen(days, values);
  return {weekly: CYCLE * Math.max(level, 0), clipped};
}

/* Coefficiente di variazione (scarto / media) delle vendite giornaliere corrette; null se i giorni sono pochi. */
function variability(series, minDays = 5) {
  const m = mean(series);
  return series.length >= minDays && m > 0 ? stdev(series) / m : null;
}
