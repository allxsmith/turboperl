// Puts the disk in the drive and starts it up.
(() => {
  const X = window.MAXX, D = X.disk;
  const first = !D.load();
  if (first) { D.state = X.fresh(); D.saveNow(); } else if (D.state.v !== 2) X.upgrade();
  X.startMenu(); X.applyLook();
  if (!D.saved) X.savedChanged();
  if (X.config.macro) X.play(X.config.macro);
  setInterval(() => X.tick(), 5000);
  addEventListener('pagehide', D.flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) D.flush(); });
  // The same setup changed in another tab: use that one, unless something is open here.
  addEventListener('storage', (e) => { if (e.key === D.KEY && e.newValue && X.stack.length === 1 && D.load()) { X.datChanged(); X.settle(); } });
})();
