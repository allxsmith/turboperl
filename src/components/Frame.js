import React from 'react';

// A window drawn the way AUTOMAXX 3.41 drew its menus: a blue edge with a double line in it,
// the title set into the top of the line, a note set into the bottom, and a cyan panel inside.
export default function Frame({title, foot, copy = false, heading: Title = copy ? 'div' : 'h2', live, children, ...rest}) {
  return (
    <div className={copy ? 'maxx-window maxx-size' : 'maxx-window'} aria-hidden={copy || undefined} {...rest}>
      <Title className="maxx-title" aria-live={live ? 'polite' : undefined}>[ {title} ]</Title>
      <div className="maxx-panel">{children}</div>
      <div className="maxx-title">{foot ? `[ ${foot} ]` : '═'}</div>
    </div>
  );
}
