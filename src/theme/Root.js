import React, {useEffect, useRef, useState} from 'react';
import {useLocation} from '@docusaurus/router';
import Menu from '@site/src/components/Menu';

// Puts the AUTOMAXX style menu one press away on every page: the Menu button in the top bar opens it.
export default function Root({children}) {
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  const {pathname} = useLocation();
  useEffect(() => {
    const press = (e) => { if (e.target.closest?.('.maxx-open')) { e.preventDefault(); setOpen(true); } };
    document.addEventListener('click', press);
    return () => document.removeEventListener('click', press);
  }, []);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (open) box.current?.showModal?.(); else if (box.current?.open) box.current.close();
  }, [open]);
  return (
    <>
      {children}
      <dialog className="maxx-dialog" ref={box} aria-label="Menu" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === box.current) setOpen(false); }}>
        {open && <Menu autoFocus onLeave={() => setOpen(false)} />}
        <button type="button" className="maxx-close" onClick={() => setOpen(false)}>Close</button>
      </dialog>
    </>
  );
}
