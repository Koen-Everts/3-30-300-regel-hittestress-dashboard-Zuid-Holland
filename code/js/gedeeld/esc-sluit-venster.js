// Deel AB: Esc sluit een open venster
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const open = [...document.querySelectorAll('dialog[open]')].pop();
  if (open && open.id !== 'welkomVenster') { e.preventDefault(); open.close(); }
}, true);
