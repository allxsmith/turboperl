import React, {useState} from 'react';

/* eslint-disable */
// His function, unchanged. 5 January 2016.
function factorialdigits(n)
{
   var t, a=[1], cry=0;
   for (var k=2; k<=n; k++) {
      for (var i=0; i<a.length; i++) {
         t = k * a[i] + cry;
         if (t > 9) {
            cry = Math.floor(t/10);
            a[i] = t % 10;
         } else {
            a[i] = t;
            cry = 0;
         }
      }
      while (cry) {
         a.push(cry % 10);
         cry = Math.floor(cry/10);
      }
   }
   return a.reverse().join('');
}
/* eslint-enable */

export default function Factorial() {
  const [n, setN] = useState('1000');
  const [out, setOut] = useState(null);
  const run = (e) => {
    e.preventDefault();
    const k = Math.min(3000, Math.max(0, Math.floor(Number(n) || 0)));
    const t = performance.now();
    const digits = factorialdigits(k);
    setN(String(k));
    setOut({k, digits, ms: performance.now() - t});
  };
  return (
    <form className="demo" onSubmit={run}>
      <label htmlFor="factorial-n">Factorial of</label>
      <input id="factorial-n" type="number" min="0" max="3000" value={n} onChange={(e) => setN(e.target.value)} />
      <button type="submit">Run his code</button>
      <div aria-live="polite">
        {out && (
          <>
            <p><strong>{out.digits.length.toLocaleString('en-US')} digits</strong> in {Math.max(1, Math.round(out.ms))} ms</p>
            <output className="digits" tabIndex={0}>{out.digits}</output>
          </>
        )}
      </div>
    </form>
  );
}
