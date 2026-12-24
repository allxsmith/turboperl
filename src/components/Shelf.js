import React from 'react';
import Link from '@docusaurus/Link';
import {usePluginData} from '@docusaurus/useGlobalData';

export default function Shelf() {
  const data = usePluginData('software');
  return data.groups.map((g) => (
    <section key={g.id}>
      <h2>{g.title}</h2>
      <p>{g.text}</p>
      <ul className="shelf">
        {data.items.filter((x) => x.group === g.id).map((x) => (
          <li key={x.id}>
            <Link to={`/software/${x.id}`}>{x.title}</Link>
            <span>{x.year}</span>{x.runs && <b>Runs here</b>}
            <p>{x.line}</p>
          </li>
        ))}
      </ul>
    </section>
  ));
}
