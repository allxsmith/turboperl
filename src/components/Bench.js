import React from 'react';

const rows = [
  ['iPad Pro A12X', 14924], ['iPhone 10X', 20900], ['XPS13 gen8', 22720], ['Galaxy Note 9', 43301],
  ['Macbook Pro 2011', 52789], ['Galaxy S5', 75711], ['HTC One', 125793], ['Galaxy A10 tablet', 136870],
];
const max = rows[rows.length - 1][1];

export default function Bench() {
  return (
    <table className="bench">
      <thead><tr><th>Device</th><th>Seconds to finish game3x3, April 2019</th></tr></thead>
      <tbody>
        {rows.map(([d, ms]) => (
          <tr key={d}>
            <td>{d}</td>
            <td><i style={{width: `${(ms / max) * 80}%`}} /><b>{(ms / 1000).toFixed(1)}</b></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
