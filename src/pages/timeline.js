import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {usePluginData} from '@docusaurus/useGlobalData';

export default function Timeline() {
  const years = [];
  usePluginData('software').items.forEach((x) => {
    const y = years[years.length - 1];
    if (y && y.year === x.year) y.items.push(x); else years.push({year: x.year, items: [x]});
  });
  return (
    <Layout title="Timeline" description="His software year by year, 1986 to today.">
      <main className="container timeline">
        <h1>Timeline</h1>
        <p>Year by year, by when each one first shows up. Anything from before 1986 is still missing, and there are gaps in between that nobody has filled in yet.</p>
        <ol>
          {years.map((y) => (
            <li key={y.year + y.items[0].id}>
              <h2>{y.year}</h2>
              <ul>
                {y.items.map((x) => (
                  <li key={x.id}><Link to={`/software/${x.id}`}>{x.title}</Link><span>{x.when}</span><p>{x.line}</p></li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </main>
    </Layout>
  );
}
