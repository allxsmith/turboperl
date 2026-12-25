import React from 'react';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';

// The pages under /manual. plugins/manual.js reads the text of the 1990 manual and hands it over in pieces.

const pagesOf = ({from, to}) => (from === to ? `Page ${from}` : `Pages ${from} to ${to}`);

// Whatever the manual shows in angle brackets, or as a whole line to type, stays in one piece.
const Term = ({children}) => <code className="manual-term">{children}</code>;

function Block({b}) {
  if (b.t === 'h') return <h3>{b.x}</h3>;
  if (b.t === 'term') return <p className="manual-switch"><Term>{b.x}</Term></p>;
  if (b.t === 'pre') return <div className="manual-pre" tabIndex={0} role="group" aria-label="As printed in the manual"><pre>{b.x}</pre></div>;
  if (b.t === 'dl') {
    return (
      <dl className="manual-list">
        {b.rows.map((r, i) => <div key={i}><dt><Term>{r.term}</Term></dt><dd><Blocks list={r.blocks} /></dd></div>)}
      </dl>
    );
  }
  if (b.t === 'list') {
    return (
      <ul className="manual-steps">
        {b.items.map((x, i) => <li key={i}><span>{/\d/.test(x.mark) ? x.mark : '•'}</span><div><Blocks list={x.blocks} /></div></li>)}
      </ul>
    );
  }
  if (b.t === 'keys') {
    return (
      <div className="manual-keys" tabIndex={0} role="group" aria-label="Editor commands">
        <table>
          <thead><tr><th>What it does</th><th>Keys</th><th>Or</th></tr></thead>
          {b.groups.map((g, i) => (
            <tbody key={i}>{g.map((r, n) => <tr key={n}><td>{r[0]}</td><td>{r[1] && <Term>{r[1]}</Term>}</td><td>{r[2] && <Term>{r[2]}</Term>}</td></tr>)}</tbody>
          ))}
        </table>
      </div>
    );
  }
  return <p>{b.x}</p>;
}
const Blocks = ({list}) => list.map((b, i) => <Block b={b} key={i} />);

function Contents({contents}) {
  const file = useBaseUrl('/automaxx/manual-3.41.txt');
  return (
    <Layout title="The AUTOMAXX manual" description="The manual of AUTOMAXX 3.41, from 1990, as pages you can read here.">
      <main className="container manual">
        <h1>The AUTOMAXX manual</h1>
        <p className="lead">The words are his, from the manual that came on the disk with version 3.41 in 1990. All 46 pages are here.</p>
        <nav className="maxx" aria-label="Contents of the manual">
          <div className="maxx-desk">
            <div className="maxx-window">
              <h2 className="maxx-title">AUTOMAXX v3.41 manual</h2>
              <ol>
                {contents.map((p) => (
                  <li key={p.id}><Link className="maxx-row" to={`/manual/${p.id}`}><i /><span>{p.number}</span><em>{p.title}</em><small /></Link></li>
                ))}
              </ol>
            </div>
          </div>
        </nav>
        <h2>Everything in it</h2>
        <ul className="manual-contents">
          {contents.map((p) => (
            <li key={p.id}>
              <h3><Link to={`/manual/${p.id}`}>{p.title}</Link></h3>
              <ul>{p.parts.map((x) => <li key={x.id}><Link to={`/manual/${p.id}#${x.id}`}>{x.title}</Link></li>)}</ul>
            </li>
          ))}
        </ul>
        <p>Rather see it in one long piece, drawn in DOS characters? Here is the <a href={file} target="_blank" rel="noopener noreferrer">plain text</a>. Or go back to the <Link to="/software/automaxx">AUTOMAXX page</Link>, or try the <Link to="/demo">web version</Link>.</p>
      </main>
    </Layout>
  );
}

function Page({contents, page}) {
  const before = contents[page.number - 2];
  const after = contents[page.number];
  return (
    <Layout title={`${page.title}: the AUTOMAXX manual`} description={`From the 1990 manual of AUTOMAXX 3.41: ${page.parts.map((x) => x.title).join(', ')}.`}>
      <main className="container manual">
        <p className="manual-up"><Link to="/manual">The AUTOMAXX manual</Link> <span>{page.number} of {contents.length}</span></p>
        <h1>{page.title}</h1>
        <p className="manual-note">Straight from the manual for version 3.41, printed in 1990. Prices, offers and phone numbers are from then.</p>
        <nav aria-label="On this page"><ul className="manual-jump">{page.parts.map((x) => <li key={x.id}><Link to={`#${x.id}`}>{x.title}</Link></li>)}</ul></nav>
        {page.parts.map((x) => (
          <section key={x.id}>
            <Heading as="h2" id={x.id}>{x.title}</Heading>
            <p className="manual-sheet">{pagesOf(x)} of the manual</p>
            <Blocks list={x.blocks} />
          </section>
        ))}
        <nav className="pagination-nav" aria-label="More of the manual">
          {before ? <Link className="pagination-nav__link pagination-nav__link--prev" to={`/manual/${before.id}`}><div className="pagination-nav__sublabel">Previous</div><div className="pagination-nav__label">{before.title}</div></Link> : <span />}
          {after && <Link className="pagination-nav__link pagination-nav__link--next" to={`/manual/${after.id}`}><div className="pagination-nav__sublabel">Next</div><div className="pagination-nav__label">{after.title}</div></Link>}
        </nav>
      </main>
    </Layout>
  );
}

export default function Manual({contents, page}) {
  return page ? <Page contents={contents} page={page} /> : <Contents contents={contents} />;
}
