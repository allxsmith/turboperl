import React from 'react';

// Something printed about his software, set out like a testimonial in an AUTOMAXX window:
// <Notice about="DC Maps" icon="lectern" from="Who printed it" when="December 2003">Their exact words.</Notice>
// Add link="https://..." and the name of the source becomes a link. The pictures are drawn for this site, they are nobody's logo.
const pictures = {
  // a lectern in front of a bell curve
  lectern: <><path d="M6 44C18 44 20 14 32 14s14 30 26 30" /><path d="M20 34h24l-4 9H24z" fill="currentColor" /><path d="M32 43v13M22 56h20M32 34v-8M29 26h6" /></>,
  // a folded newsletter with a map pin
  newsletter: <><path d="M10 12h36v42H14a4 4 0 0 1-4-4z" /><path d="M46 22h8v28a4 4 0 0 1-4 4h-4M16 44h24M16 49h16M16 18h10M16 23h7" /><path d="M34 40s-8-8-8-14a8 8 0 0 1 16 0c0 6-8 14-8 14z" fill="currentColor" /><circle cx="34" cy="26" r="3" className="gap" /></>,
  // a sheet of figures under a magnifying glass
  figures: <><path d="M10 10h38v24M10 10v42h22M10 20h38M10 30h26M10 40h20M22 10v42M35 10v18" /><circle cx="42" cy="42" r="9" fill="currentColor" /><path d="M49 49l8 8" strokeWidth="5" /><path d="M38 42h8M42 38v8" className="line" /></>,
  // a five and a quarter inch floppy
  floppy: <><path d="M10 10h38l6 6v38H10z" /><circle cx="32" cy="31" r="7" fill="currentColor" /><circle cx="32" cy="31" r="2" className="gap" /><path d="M29 44h6v10h-6zM15 16h14v5H15z" /></>,
  // a telephone handset on a modem
  modem: <><path d="M8 40h48v14H8z" /><path d="M14 47h2M21 47h2M28 47h2M40 47h10" strokeWidth="4" /><path d="M10 26c0-14 44-14 44 0v5H43v-6c-7-3-15-3-22 0v6H10z" fill="currentColor" /></>,
};

export default function Notice({icon = 'newsletter', about = 'In print', from, when, link, children}) {
  return (
    <figure className="notice">
      <div className="notice-title">{about}</div>
      <div className="notice-body">
        <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">{pictures[icon]}</svg>
        <div>
          <blockquote>{children}</blockquote>
          <figcaption>{link ? <a href={link} target="_blank" rel="noopener">{from}</a> : <strong>{from}</strong>}<span>{when}</span></figcaption>
        </div>
      </div>
    </figure>
  );
}
