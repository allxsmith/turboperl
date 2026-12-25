import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useHistory} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {usePluginData} from '@docusaurus/useGlobalData';
import Frame from './Frame';

// Menus that work the way AUTOMAXX 3.41's manual describes them: windows of up to eight numbered options,
// an arrow for the current one, menus that open other menus, a command line behind the / key and a help line at the bottom.
// The windows build themselves from the pages in docs/, so a new program shows up here too.
const MOST = 8;

function build({items, groups}) {
  const program = (x) => ({name: x.title, help: x.line, year: x.year, to: `/software/${x.id}`});
  const windows = [];
  const add = (id, title, options) => {
    const parts = Math.max(1, Math.ceil(options.length / MOST));
    for (let i = 0; i < parts; i++) {
      windows.push({id: i ? `${id}-${i + 1}` : id, title: parts > 1 ? `${title} ${i + 1}/${parts}` : title, options: options.slice(i * MOST, (i + 1) * MOST)});
    }
  };
  add('main', 'Main menu', [
    {name: 'Programs you can run here', help: 'These start right in your browser.', open: 'run'},
    ...groups.map((g) => ({name: g.title, help: g.text, open: g.id})),
    {name: 'About this site', help: 'The timeline, the story behind it and how to add a program.', open: 'site'},
  ]);
  add('run', 'Programs you can run here', [
    {name: 'AUTOMAXX on the web', help: 'Menus, a file manager and a DOS prompt, made from the 1990 manual.', year: 'New', to: '/demo'},
    ...items.filter((x) => x.runs).map(program),
  ]);
  groups.forEach((g) => add(g.id, g.title, items.filter((x) => x.group === g.id).map(program)));
  add('site', 'About this site', [
    {name: 'All the software', help: 'Every program on one page, shelf by shelf.', to: '/software'},
    {name: 'Timeline', help: 'Year by year, from 1986 to today.', to: '/timeline'},
    {name: 'About the Computer Enhancement Group', help: 'The group, and the man behind it.', to: '/about'},
    {name: 'Add a program', help: 'One command asks a few questions and writes the page.', to: '/add'},
    {name: 'The AUTOMAXX manual', help: 'All 46 pages from 1990, to read right here.', to: '/manual'},
    {name: 'Front page', help: 'Back to the start.', to: '/'},
  ]);
  return windows;
}

const mark = (o) => o.year || (o.open ? '»' : '');

const commands = [
  {key: 'S', name: 'Software', help: 'Every program on one page.', to: '/software'},
  {key: 'T', name: 'Timeline', help: 'Year by year, from 1986 to today.', to: '/timeline'},
  {key: 'A', name: 'About', help: 'The group, and the man behind it.', to: '/about'},
  {key: 'N', name: 'New program', help: 'How to put a new program on this site.', to: '/add'},
  {key: 'H', name: 'Help', help: 'Which keys do what.', open: 'help'},
];

const helpLine = 'Press Esc to go back to the menu.';

const HelpText = () => (
  <dl>
    <dt>↑ ↓</dt><dd>Move the arrow</dd>
    <dt>Enter</dt><dd>Choose it</dd>
    <dt>1 to 8</dt><dd>Choose by number</dd>
    <dt>← →</dt><dd>Turn to the previous or next menu</dd>
    <dt>Home, End</dt><dd>First menu, last menu</dd>
    <dt>/</dt><dd>Go up to the commands</dd>
    <dt>Esc</dt><dd>Back to the main menu</dd>
    <dt>Touch</dt><dd>Tap an option, or tap ◄ and ► to turn the menus</dd>
  </dl>
);

// Invisible copies of every window, and of every help line, stacked in one spot behind the ones on show.
// The tallest sets the size, at any screen width, so nothing moves when the arrow does.
const WindowSizes = React.memo(({windows}) => (
  <>
    {windows.map((w, n) => (
      <Frame copy title={w.title} foot={`Menu ${n + 1} of ${windows.length}`} key={w.id}>
        <ol>
          {w.options.map((o, i) => (
            <li key={o.name}><div className="maxx-row"><i /><span>{i + 1}</span><em>{o.name}</em><small>{mark(o)}</small></div></li>
          ))}
        </ol>
      </Frame>
    ))}
    <Frame copy title="Help" foot="Esc goes back">
      <HelpText />
      <div className="maxx-back">Back to the menu</div>
    </Frame>
  </>
));

const LineSizes = React.memo(({windows}) => (
  [helpLine, ...commands.map((c) => c.help), ...windows.flatMap((w) => w.options.map((o) => o.help))]
    .map((line, i) => <span className="maxx-size" aria-hidden="true" key={i}>{line}</span>)
));

// The red clock and the date line that AUTOMAXX kept on the screen. Both start empty, because the page is built before anybody opens it.
const useNow = (every) => {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const tick = setInterval(() => setNow(new Date()), every);
    return () => clearInterval(tick);
  }, [every]);
  return now;
};
function Clock() {
  const now = useNow(1000);
  const two = (n) => String(n).padStart(2, '0');
  return <span className="maxx-clock" aria-hidden="true">{now ? `${String(now.getHours() % 12 || 12).padStart(2)}:${two(now.getMinutes())}:${two(now.getSeconds())} ${now.getHours() < 12 ? 'am' : 'pm'}` : ' '.repeat(11)}</span>;
}
function Today() {
  const now = useNow(60000);
  return <span className="maxx-date">{now ? now.toLocaleDateString('en-US', {weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'}) : ' '}</span>;
}

export default function Menu({onLeave, autoFocus = false}) {
  const data = usePluginData('software');
  const windows = useMemo(() => build(data), [data]);
  const history = useHistory();
  const base = useBaseUrl('/');
  const box = useRef(null);
  const wants = useRef(autoFocus); // move the focus with the arrow only once somebody is using the menu
  const [win, setWin] = useState(0);
  const [at, setAt] = useState(0);
  const [bar, setBar] = useState(-1); // which command is picked, or -1 when the arrow is in the window
  const [help, setHelp] = useState(false);
  const w = windows[win];

  useEffect(() => {
    if (!wants.current) return;
    box.current?.querySelector('[data-at="yes"]')?.focus({preventScroll: wants.current === 'mouse'});
  }, [win, at, bar, help]);

  const show = (i) => { wants.current = true; setHelp(false); setBar(-1); setWin((i + windows.length) % windows.length); setAt(0); };
  const pick = (o) => {
    if (o.open === 'help') { wants.current = true; setBar(-1); setHelp(true); return; }
    if (o.open) { show(windows.findIndex((x) => x.id === o.open)); return; }
    onLeave?.();
    history.push(base.replace(/\/$/, '') + o.to);
  };
  const point = (i) => { wants.current = true; setBar(-1); setAt((i + w.options.length) % w.options.length); };

  // Listens for the mouse moving, not arriving: a menu that turns under a resting mouse should leave the arrow alone.
  const hover = (i) => {
    if (bar < 0 && at === i) return;
    wants.current = box.current?.contains(document.activeElement) ? 'mouse' : false;
    setBar(-1);
    setAt(i);
  };

  const keys = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const n = Number(e.key);
    const letter = commands.find((c) => c.key.toLowerCase() === e.key.toLowerCase());
    let did = true;
    if (help) {
      if (e.key === 'Escape' || e.key === 'Backspace') { wants.current = true; setHelp(false); } else did = false;
    } else if (letter) pick(letter);
    else if (bar >= 0) {
      if (e.key === 'ArrowRight') setBar((bar + 1) % commands.length);
      else if (e.key === 'ArrowLeft') setBar((bar - 1 + commands.length) % commands.length);
      else if (e.key === 'Escape' || e.key === '/' || e.key === 'ArrowDown') setBar(-1);
      else did = false;
    } else if (e.key === 'ArrowDown') point(at + 1);
    else if (e.key === 'ArrowUp') point(at - 1);
    else if (e.key === 'ArrowRight' || e.key === 'PageDown') show(win + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') show(win - 1);
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(windows.length - 1);
    else if (n >= 1 && n <= w.options.length) pick(w.options[n - 1]);
    else if (e.key === '/') { wants.current = true; setBar(0); }
    else if ((e.key === 'Escape' || e.key === 'Backspace') && win > 0) show(0);
    else did = false;
    if (did) { e.preventDefault(); e.stopPropagation(); }
  };

  const href = (to) => base.replace(/\/$/, '') + to;
  const go = (o) => (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; // let the browser open new tabs
    e.preventDefault();
    pick(o);
  };
  const message = help ? helpLine : (bar >= 0 ? commands[bar].help : w.options[at]?.help) || '';
  const item = (o, props, inside) => (o.to
    ? <a href={history.createHref({pathname: href(o.to)})} onClick={go(o)} {...props}>{inside}</a>
    : <button type="button" onClick={go(o)} {...props}>{inside}</button>);

  return (
    <nav className="maxx" aria-label="AUTOMAXX style menu" ref={box} onKeyDown={keys}>
      <div className="maxx-top"><span>The Computer Enhancement Group</span><Clock /></div>
      <div className="maxx-bar">
        {commands.map((c, i) => (
          <React.Fragment key={c.key}>
            {item(c, {tabIndex: bar === i ? 0 : -1, 'data-at': bar === i ? 'yes' : undefined, className: bar === i ? 'on' : undefined},
              <><b>{c.name[0]}</b>{c.name.slice(1)}</>)}
          </React.Fragment>
        ))}
      </div>
      <div className="maxx-desk">
        <WindowSizes windows={windows} />
        {help ? (
          <Frame title="Help" foot="Esc goes back" tabIndex={-1} data-at="yes">
            <HelpText />
            <button type="button" className="maxx-back" onClick={() => setHelp(false)}>Back to the menu</button>
          </Frame>
        ) : (
          <Frame title={w.title} foot={`Menu ${win + 1} of ${windows.length}`} live>
            <ol>
              {w.options.map((o, i) => (
                <li key={o.name} onMouseMove={() => hover(i)}>
                  {item(o, {tabIndex: bar < 0 && at === i ? 0 : -1, 'data-at': bar < 0 && at === i ? 'yes' : undefined, className: bar < 0 && at === i ? 'maxx-row on' : 'maxx-row'},
                    <><i aria-hidden="true">{bar < 0 && at === i ? '►' : ' '}</i><span>{i + 1}</span><em>{o.name}</em><small>{mark(o)}</small></>)}
                </li>
              ))}
            </ol>
          </Frame>
        )}
      </div>
      <div className="maxx-foot">
        <Today />
        <button type="button" onClick={() => show(win - 1)} aria-label="Previous menu">◄</button>
        <button type="button" onClick={() => show(win + 1)} aria-label="Next menu">►</button>
        <button type="button" onClick={() => show(0)}>Main menu</button>
      </div>
      <div className="maxx-message">
        <LineSizes windows={windows} />
        <span aria-live="polite">{message}</span>
      </div>
      <p className="maxx-hint">Press / for commands, H for help</p>
    </nav>
  );
}
