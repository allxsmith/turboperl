import React, {useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';

// <Program src="webtoy" /> runs static/programs/webtoy/index.html in the page.
// <Program dos="GAME.ZIP" run="GAME.EXE" /> runs a DOS program: put the zip in static/programs/dos.
export default function Program({src, dos, run, name = 'the program', height = 620}) {
  const [on, setOn] = useState(false);
  const base = useBaseUrl('/programs/');
  const url = dos ? `${base}dos/index.html#${encodeURIComponent(`${dos},${run}`)}` : `${base}${src}/index.html`;
  return (
    <div className="program">
      <div className="program-bar">
        {on ? <button type="button" onClick={() => setOn(false)}>Stop</button> : <button type="button" onClick={() => setOn(true)}>Run {name}</button>}
        <a href={url} target="_blank" rel="noopener">Open it full size</a>
      </div>
      {on && <iframe src={url} title={name} style={{height}} />}
    </div>
  );
}
