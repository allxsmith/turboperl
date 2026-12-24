import React from 'react';
import {useDoc} from '@docusaurus/plugin-content-docs/client';

export default function Facts() {
  const {frontMatter: f} = useDoc();
  return (
    <>
      <p className="lead">{f.description}</p>
      <dl className="facts">
        <div><dt>When</dt><dd>{f.when || f.year}</dd></div>
        {f.lang && <div><dt>Written in</dt><dd>{f.lang}</dd></div>}
      </dl>
    </>
  );
}
