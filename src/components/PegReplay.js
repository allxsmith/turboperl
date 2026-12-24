import React, {useEffect, useState} from 'react';

// The middle-hole solution he published in his mail of 9 November 2016.
const solution = '11->4 9->7 1->8 2->9 6->1 0->3 13->11 3->12 11->13 14->5 5->12 13->11 10->12'
  .split(' ').map((m) => m.split('->').map(Number));
const at = [];
for (let r = 0; r < 5; r++) for (let c = 0; c <= r; c++) at.push([150 + (c - r / 2) * 56, 40 + r * 50]);
const over = ([a, b]) => at.findIndex(([x, y]) => x === (at[a][0] + at[b][0]) / 2 && y === (at[a][1] + at[b][1]) / 2);

function board(step) {
  const pegs = at.map((_, i) => i !== 4);
  solution.slice(0, step).forEach((m) => { pegs[m[0]] = false; pegs[over(m)] = false; pegs[m[1]] = true; });
  return pegs;
}

export default function PegReplay() {
  const [step, setStep] = useState(0);
  const [play, setPlay] = useState(false);
  useEffect(() => {
    if (!play) return undefined;
    if (step >= solution.length) { setPlay(false); return undefined; }
    const t = setTimeout(() => setStep(step + 1), 700);
    return () => clearTimeout(t);
  }, [play, step]);
  const pegs = board(step);
  const last = step ? solution[step - 1] : null;
  const left = pegs.filter(Boolean).length;
  return (
    <div className="demo pegs">
      <svg viewBox="0 0 300 290" role="img" aria-label={`Peg board after ${step} jumps, ${left} pegs left`}>
        <path className="wood" d="M150 4 L292 276 Q294 284 286 284 L14 284 Q6 284 8 276 Z" />
        {at.map(([x, y], i) => (
          <g key={i}>
            <circle className="hole" cx={x} cy={y} r="8" />
            {pegs[i] && <circle className={last && last[1] === i ? 'peg moved' : 'peg'} cx={x} cy={y} r="17" />}
            <text className={pegs[i] ? 'on' : ''} x={x} y={pegs[i] ? y + 5 : y + 24}>{i}</text>
          </g>
        ))}
      </svg>
      <div>
        <p>One of his 1,550 solutions, starting with the middle hole empty.</p>
        <p aria-live="polite"><strong>{left} {left === 1 ? 'peg' : 'pegs'} left</strong><br />
          {last ? `Jump ${step} of ${solution.length}: ${last[0]} to ${last[1]}` : 'Ready to start'}</p>
        <button type="button" onClick={() => { if (step >= solution.length) setStep(0); setPlay(!play); }}>{play ? 'Pause' : 'Play'}</button>
        <button type="button" disabled={!step} onClick={() => { setPlay(false); setStep(step - 1); }}>Back</button>
        <button type="button" disabled={step >= solution.length} onClick={() => { setPlay(false); setStep(step + 1); }}>Next</button>
      </div>
    </div>
  );
}
