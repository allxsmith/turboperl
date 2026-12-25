import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {usePluginData} from '@docusaurus/useGlobalData';
import Menu from '@site/src/components/Menu';
import Notice from '@site/src/components/Notice';

export default function Home() {
  const {items} = usePluginData('software');
  const running = items.filter((x) => x.runs);
  const shot = useBaseUrl('/img/shots/trinet-overview-epa.png');
  return (
    <Layout title="The original Computer Enhancement Group" description="A DOS shell, an EPA application, maps, engines and puzzles: the software of turboperl.">
      <main className="home">
        <header className="hero">
          <div>
            <h1>The original Computer Enhancement Group</h1>
            <p>In 1990 a DOS shell called AUTOMAXX went out on bulletin boards under that name. The programmer known online as turboperl wrote it, and he never stopped. This is his software, from then to now.</p>
            <Link className="try-it" to="/software/automaxx#run-it">Run AUTOMAXX from 1990</Link>
          </div>
          <Menu />
        </header>
        <section className="feature">
          <figure><img src={shot} alt="The TRI.NET window: a grid of chemicals and releases with labels pointing at each button" loading="lazy" /></figure>
          <div>
            <h2>The home project EPA gave to the whole country</h2>
            <p>In January 2007 he wrote a small program to ask questions of the toxics data. In June 2009 the U.S. Environmental Protection Agency released it to the public. The last download, in 2015, still opened with his file name.</p>
            <Link className="button button--primary" to="/software/trinet">The story of TRI.NET</Link>
          </div>
        </section>
        <section className="said">
          <h2>What was printed about it</h2>
          <div>
            <Notice about="AUTOMAXX" icon="floppy" from="The Programmer's Corner" when="November 1990" link="https://www.pcorner.com/list/SHELL">AUTOMAXX will manage your computer with a powerful DOS shell and a simple system of menus which you create yourself.</Notice>
            <Notice about="AUTOMAXX" icon="modem" from="Night Owl shareware CD-ROM" when="January 1990" link="http://annex.retroarchive.org/cdrom/nightowl-006/015A/index.html">Great Dos Organizer/Shell!!!!</Notice>
            <Notice about="DC Maps" icon="lectern" from="Washington Statistical Society" when="December 2003">As the sliders are moved, the map is updated instantly to reflect interactions in the data.</Notice>
            <Notice about="TRI.NET" icon="figures" from="EPA conference paper" when="Toxics Release Inventory Data and Tools">TRI.NET is a high performance data engine for querying TRI data.</Notice>
          </div>
          <Link className="button button--primary" to="/software/dc-maps-talk">The DC Maps talk</Link>
        </section>
        <section className="try">
          <h2>Still running</h2>
          <p>Start these up right in your browser.</p>
          <ul>
            <li><Link to="/demo">AUTOMAXX on the web</Link><p>Make your own menus and look around the disk, the way you did in 1990.</p></li>
            {running.map((x) => <li key={x.id}><Link to={`/software/${x.id}`}>{x.title}</Link><p>{x.line}</p></li>)}
          </ul>
        </section>
      </main>
    </Layout>
  );
}
