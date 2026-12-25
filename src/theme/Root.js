import React, {Fragment, useEffect, useRef, useState} from 'react';
import {useLocation} from '@docusaurus/router';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Menu from '@site/src/components/Menu';

// Puts the AUTOMAXX style menu one press away on every page: the Menu button in the top bar opens it.
export default function Root({children}) {
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  const {pathname} = useLocation();
  // The preview build (hash links) starts without its first page loaded, and if that page arrives
  // before React has finished mounting, nothing is drawn. Mount it again when that happens.
  const hashLinks = useDocusaurusContext().siteConfig.future.experimental_router === 'hash';
  const [start, setStart] = useState(0);
  useEffect(() => {
    if (!hashLinks || start > 20) return undefined;
    const wait = setTimeout(() => { if (!document.querySelector('.navbar')) setStart(start + 1); }, 300);
    return () => clearTimeout(wait);
  }, [start]);
  useEffect(() => {
    const press = (e) => { if (e.target.closest?.('.maxx-open')) { e.preventDefault(); setOpen(true); } };
    document.addEventListener('click', press);
    return () => document.removeEventListener('click', press);
  }, []);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (open) {
      box.current?.showModal?.();
      box.current?.querySelector('[data-at="yes"]')?.focus(); // the dialog itself would start on the first command
    } else if (box.current?.open) box.current.close();
  }, [open]);
  return (
    <>
      <Fragment key={start}>{children}</Fragment>
      <dialog className="maxx-dialog" ref={box} aria-label="Menu" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === box.current) setOpen(false); }}>
        {open && <Menu autoFocus onLeave={() => setOpen(false)} />}
        <button type="button" className="maxx-close" onClick={() => setOpen(false)}>Close</button>
      </dialog>
    </>
  );
}
