// Deel AB: de handleiding is altijd te openen, met de knoppen in de kopbalk
document.getElementById('pzhHandleiding').addEventListener('click', () => {
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  if (typeof wStopRondleiding === 'function') wStopRondleiding();
  const v = document.getElementById('uitlegVenster');
  v.showModal();
  v.querySelector('.tekst').scrollTop = 0;
});
document.getElementById('pzhRondleiding').addEventListener('click', () => wStartRondleiding());
