import React, {useState} from 'react';

// His five definitions from 12 February 2009, turned into code.
// n numbers in order, x(1) to x(n); np = j + g, where j is the whole part and g the fraction.
function percentile(method, k, sorted) {
  const n = sorted.length, p = k / 100;
  const x = (i) => sorted[Math.max(1, Math.min(n, i)) - 1];
  const np = Number((method === 4 ? (n + 1) * p : n * p).toFixed(9));
  const j = Math.floor(np), g = np - j;
  switch (method) {
    case 1: return (1 - g) * x(j) + g * x(j + 1);
    case 2: return x(Math.floor(np + 0.5));
    case 3: return g === 0 ? x(j) : x(j + 1);
    case 4: return (1 - g) * x(j) + g * x(j + 1);
    default: return g === 0 ? (x(j) + x(j + 1)) / 2 : x(j + 1);
  }
}
const names = ['Weighted average at x(np)', 'Observation numbered closest to np', 'Empirical distribution function', 'Weighted average aimed at x((n+1)p)', 'Empirical distribution with averaging (the SAS default)'];

export default function Percentiles() {
  const [text, setText] = useState('3 5 8 12 13 21 34 55 89 144');
  const [k, setK] = useState('90');
  const list = text.split(/[\s,]+/).filter(Boolean).map(Number);
  const ok = list.length > 0 && list.every(Number.isFinite) && k !== '' && Number(k) >= 0 && Number(k) <= 100;
  const sorted = [...list].sort((a, b) => a - b);
  return (
    <div className="demo">
      <label htmlFor="pc-list">Your numbers</label>
      <textarea id="pc-list" rows={2} value={text} onChange={(e) => setText(e.target.value)} />
      <label htmlFor="pc-k">Percentile</label>
      <input id="pc-k" type="number" min="0" max="100" value={k} onChange={(e) => setK(e.target.value)} />
      {ok ? (
        <ol className="answers" aria-live="polite">
          {names.map((t, i) => <li key={t}><b>{Number(percentile(i + 1, Number(k), sorted).toFixed(6))}</b> {t}</li>)}
        </ol>
      ) : <p>Type some numbers, and a percentile from 0 to 100.</p>}
    </div>
  );
}
