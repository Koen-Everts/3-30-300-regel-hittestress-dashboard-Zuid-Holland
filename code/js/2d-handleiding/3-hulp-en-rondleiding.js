// #####################################################################
//
//   DEEL AA: HULP VOOR ELKE GEBRUIKER
//
//   Naar aanleiding van de vraag om het dashboard voor iedereen begrijpelijk
//   te maken, technisch of niet (23 november 2026):
//   1. Welkomstscherm bij het eerste bezoek (wordt onthouden).
//   2. Rondleiding langs de kaart, de legenda, de knoppen en het dashboard.
//   3. Starthint bovenaan de kaart, tot je het dashboard voor het eerst opent.
//   4. Snelle uitleg (zonder wachten) bij knoppen met alleen een symbool en
//      bij de blauwe blokjes 3, 30 en 300.
//   5. 3D: Nederlandse uitleg bij de knoppen van Cesium.
//   Het rekenwerk verandert niet.
//
// #####################################################################
const W_IS3D = false;
const W_WELKOM_SLEUTEL = 'welkom-gezien';

// Kleine hulpjes
function wZichtbaar(el) {
  if (!el || el.hidden) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return false;
  const st = getComputedStyle(el);
  return st.display !== 'none' && st.visibility !== 'hidden';
}
function wDashboardOpen() { return !document.getElementById('dashboard').classList.contains('dicht'); }
function wNorm() {
  const n = (typeof D3 !== 'undefined' && D3.norm) || {};
  return { bomen: n.bomen ?? 3, kroon: n.kroon ?? 30, park: n.park ?? 300 };
}

// ---------------------------------------------------------------------
//  4. Snelle uitleg bij knoppen en bij de blokjes 3, 30 en 300
// ---------------------------------------------------------------------
const W_TIP_DOEL = ['#dashKop button', '.kaartknop', '.leaflet-control-zoom a', '.cesium-viewer-toolbar button', '.cesium-viewer-fullscreenContainer button',
  '.cesium-sceneModePicker-wrapper button', '.ikoonknop', '#kaartLegendaDicht', '#inklappen', '#startHint .dicht',
  '.bk-rij .nr', '.nt-rij .nr', '.instelling .nr', '[data-tip]'].join(',');
// Cesium heeft Engelse uitleg bij zijn eigen knoppen
const W_VERTAAL = {
  'View Home': 'Terug naar het beginbeeld',
  '3D': '3D-kaart', '2D': 'Platte kaart', 'Columbus View': 'Platte kaart met hoogte',
  'Full screen': 'Volledig scherm', 'Exit full screen': 'Volledig scherm uit', 'Enter full screen': 'Volledig scherm',
};
function wNrUitleg(t) {
  const n = wNorm();
  const r3 = typeof LIVE_STRAAL_3_M !== 'undefined' ? LIVE_STRAAL_3_M : 30;
  const r30 = typeof STRAAL_30_M !== 'undefined' ? STRAAL_30_M : 500;
  if (t === '3') return `<strong>De 3</strong>: vanaf een plek net buiten de gevel zie je minstens ${n.bomen} bomen, tot ${r3} m ver. Een boom achter een gebouw of een andere boom telt niet.`;
  if (t === '30') return `<strong>De 30</strong>: binnen ${r30} m van de gevel ligt minstens ${n.kroon}% van het land onder boomkronen. Water telt niet mee, gebouwen wel.`;
  if (t === '300') return `<strong>De 300</strong>: binnen ${n.park} m lopen ben je bij de ingang van een park of ander openbaar groen van minstens 300 m².`;
  return null;
}
const wTip = document.createElement('div');
wTip.id = 'snelTip';
wTip.setAttribute('role', 'tooltip');
document.body.appendChild(wTip);
let wTipEl = null, wTipTimer = 0, wTipVast = 0;
function wTipTekst(el) {
  if (el.classList.contains('nr')) return wNrUitleg(el.textContent.trim());
  if (el.title) { el.dataset.tip = el.title; el.removeAttribute('title'); }   // geen dubbele (trage) browseruitleg
  let t = el.dataset.tip || el.getAttribute('aria-label') || '';
  if (el.closest('.cesium-sceneModePicker-wrapper') && !el.classList.contains('cesium-sceneModePicker-dropDown-icon')) t = `Weergave kiezen: 3D-kaart of platte kaart${W_VERTAAL[t] ? ` (nu: ${W_VERTAAL[t]})` : ''}`;
  else if (W_VERTAAL[t]) t = W_VERTAAL[t];
  return t ? t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) : null;
}
function wToonTip(el) {
  const html = wTipTekst(el);
  if (!html) return;
  wTip.innerHTML = html;
  wTip.classList.add('aan');
  const r = el.getBoundingClientRect(), b = wTip.getBoundingClientRect();
  let x = r.left + r.width / 2 - b.width / 2, y = r.bottom + 8;
  if (y + b.height > innerHeight - 6) y = r.top - b.height - 8;
  x = Math.max(6, Math.min(innerWidth - b.width - 6, x));
  wTip.style.left = x + 'px'; wTip.style.top = Math.max(6, y) + 'px';
  wTipEl = el;
}
function wVerbergTip() { clearTimeout(wTipTimer); wTip.classList.remove('aan'); wTipEl = null; }
document.addEventListener('pointerover', e => {
  if (e.pointerType && e.pointerType !== 'mouse') return;
  const el = e.target.closest?.(W_TIP_DOEL);
  if (el === wTipEl) return;
  clearTimeout(wTipTimer);
  if (!el) { if (!wTipVast) wVerbergTip(); return; }
  wTipTimer = setTimeout(() => wToonTip(el), 220);
});
document.addEventListener('pointerout', e => {
  if (wTipVast) return;
  const el = e.target.closest?.(W_TIP_DOEL);
  if (el && !el.contains(e.relatedTarget)) wVerbergTip();
});
document.addEventListener('focusin', e => {
  const el = e.target.closest?.(W_TIP_DOEL);
  if (el && e.target.matches(':focus-visible')) wToonTip(el);
});
document.addEventListener('focusout', () => { if (!wTipVast) wVerbergTip(); });
// Op een telefoon of tablet: tik op een blokje 3, 30 of 300 voor de uitleg
document.addEventListener('click', e => {
  const nr = e.target.closest?.('.bk-rij .nr, .nt-rij .nr, .instelling .nr');
  if (!nr) { if (wTipVast) { clearTimeout(wTipVast); wTipVast = 0; wVerbergTip(); } return; }
  wToonTip(nr);
  clearTimeout(wTipVast);
  wTipVast = setTimeout(() => { wTipVast = 0; wVerbergTip(); }, 5000);
});
addEventListener('scroll', () => { if (!wTipVast) wVerbergTip(); }, true);
addEventListener('keydown', e => { if (e.key === 'Escape') wVerbergTip(); });

// ---------------------------------------------------------------------
//  3. Starthint bovenaan de kaart
// ---------------------------------------------------------------------
const wHint = document.createElement('div');
wHint.id = 'startHint';
wHint.setAttribute('role', 'status');
wHint.hidden = true;
wHint.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.8a6 6 0 0 1-4.9-2.6L4.5 14.6a1.5 1.5 0 0 1 2.3-1.9L9 15"/></svg>
  <span>Klik op een buurt op de kaart om te zien hoe groen die is.</span>
  <button type="button" class="linkknop" id="startHintUitleg">Hoe werkt het?</button>
  <button type="button" class="dicht" aria-label="Hint sluiten" title="Hint sluiten">✕</button>`;
document.getElementById('kaart').appendChild(wHint);
let wHintKlaar = false;
function wHintBij() {
  if (wHintKlaar) { wHint.hidden = true; return; }
  if (wDashboardOpen()) { wHintKlaar = true; wHint.hidden = true; return; }
  const bezig = document.getElementById('welkomVenster').open || document.getElementById('rlLaag');
  wHint.hidden = !!bezig;
}
new MutationObserver(wHintBij).observe(document.getElementById('dashboard'), { attributes: true, attributeFilter: ['class'] });
wHint.querySelector('.dicht').onclick = () => { wHintKlaar = true; wHint.hidden = true; wVerbergTip(); };
document.getElementById('startHintUitleg').onclick = () => { wHint.hidden = true; wStartRondleiding(); };
// geen klikken door de hint heen naar de kaart
for (const t of ['click', 'dblclick', 'pointerdown', 'mousedown', 'wheel', 'touchstart'])
  wHint.addEventListener(t, e => e.stopPropagation(), { passive: t === 'wheel' || t === 'touchstart' });

// ---------------------------------------------------------------------
//  1. Welkomstscherm
// ---------------------------------------------------------------------
const wWelkom = document.getElementById('welkomVenster');
function wToonWelkom() {
  if (wWelkom.open) return;
  document.getElementById('uitlegVenster')?.open && document.getElementById('uitlegVenster').close();
  if (typeof wWelkom.showModal === 'function') wWelkom.showModal(); else wWelkom.setAttribute('open', '');
  wHintBij();
  setTimeout(() => document.getElementById('welkomRondleiding').focus(), 50);
}
function wSluitWelkom() {
  schrijfOpslag(W_WELKOM_SLEUTEL, true);
  if (wWelkom.open) wWelkom.close();
  wHintBij();
}
wWelkom.addEventListener('close', () => { schrijfOpslag(W_WELKOM_SLEUTEL, true); wHintBij(); });
document.getElementById('welkomZelf').onclick = wSluitWelkom;
document.getElementById('welkomRondleiding').onclick = () => { wSluitWelkom(); wStartRondleiding(); };
wWelkom.addEventListener('click', e => { if (e.target === wWelkom) wSluitWelkom(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && wWelkom.open) { e.preventDefault(); wSluitWelkom(); } }, true);

// Knoppen in het uitlegvenster
document.getElementById('uitlegRondleiding').onclick = () => { document.getElementById('uitlegVenster').close(); wStartRondleiding(); };
document.getElementById('uitlegWelkom').onclick = () => { document.getElementById('uitlegVenster').close(); wToonWelkom(); };
document.getElementById('uitlegOver').onclick = () => { document.getElementById('uitlegVenster').close(); document.getElementById('dashOver').click(); };

// ---------------------------------------------------------------------
//  2. Rondleiding
// ---------------------------------------------------------------------
const W_STAPPEN = [
  { titel: 'Welkom bij de rondleiding',
    tekst: '<p>In een minuut zie je waar alles staat. Ga verder met <strong>Volgende</strong> of de pijltjestoetsen. Stoppen kan altijd met ✕ of Esc.</p>' },
  { el: () => document.getElementById('kaart'), rand: 60, plek: 'midden',
    titel: 'De kaart',
    tekst: '<p>Elk gekleurd vlak is een <strong>buurt</strong>. De kleur is de groenscore: hoe groener, hoe meer bomen en parken.</p><p><strong>Klik op een buurt</strong> om de cijfers te zien.</p>' },
  { el: () => document.getElementById('kaartLegenda'),
    titel: 'De legenda',
    tekst: '<p>Van <strong>rood</strong> (weinig groen) naar <strong>donkergroen</strong> (veel groen). Grijs: geen gegevens. Met − klap je de legenda in, met ✕ zet je hem uit.</p><p>Het label op een buurt toont welk deel van de woningen voldoet aan de 3, de 30 en de 300.</p>' },
  W_IS3D
    ? { el: () => document.querySelector('.cesium-viewer-toolbar'),
        titel: 'Knoppen op de kaart',
        tekst: '<ul><li><strong>Bovenaanzicht</strong>: recht van boven op de gemeente kijken.</li><li><strong>Huisje</strong>: terug naar het beginbeeld.</li><li><strong>Wereldbol</strong>: 3D of een platte kaart.</li></ul>' }
    : { el: () => document.querySelector('.leaflet-top.leaflet-right'),
        titel: 'Knoppen op de kaart',
        tekst: '<ul><li><strong>Kader</strong>: de hele gemeente weer in beeld.</li><li><strong>Huisje</strong>: terug naar het beginbeeld.</li><li><strong>+ en −</strong>: in- en uitzoomen. Het scrollwiel werkt ook.</li></ul>' },
  W_IS3D
    ? { titel: 'Bewegen over de 3D-kaart',
        tekst: '<ul><li><strong>Verschuiven</strong>: linkermuisknop vasthouden en slepen.</li><li><strong>Zoomen</strong>: scrollwiel.</li><li><strong>Draaien en kantelen</strong>: Ctrl vasthouden en slepen.</li></ul>' }
    : null,
  { el: () => document.getElementById('paneel'),
    titel: 'Kaartlagen',
    tekst: '<p>Hier zet je extra kaartlagen aan of uit, zoals boomkronen en parken. Niet nodig om te beginnen.</p>' },
  { el: () => document.getElementById('kbNiveaus'),
    titel: 'Gemeente, wijk, buurt of woning',
    tekst: '<p>Met deze tabjes kies je waar de cijfers over gaan. Klik op een tabje en kies uit de lijst. Rechts zie je dan alleen de cijfers van dat gebied.</p><p>Klik je op de kaart op een buurt of een woning, dan springt het tabje vanzelf mee. Ga je naar Gemeente, Wijk of Buurt, dan verdwijnen het wolkje en de woning van de kaart. Met het tabje Woning komen ze terug.</p><p>Met het kruisje in een tabje wis je die keuze. Staat er een wijk of buurt in grijs, dan wist het kruisje de woning (en bij Wijk ook de buurt). Het kruisje bij Gemeente wist eerst de wijk, de buurt en de woning. Klik je er daarna nog een keer op, dan zie je heel Zuid-Holland en kies je een gemeente.</p>' },
  { el: () => document.getElementById('kbWeergave'),
    titel: 'Weergave',
    tekst: '<p><strong>Eenvoudig</strong>: alleen de kerncijfers. <strong>Uitgebreid</strong>: ook de instellingen, normen, grafieken en het lagenpaneel.</p>' },
  { el: () => document.getElementById('dashboard'), open: true,
    titel: 'Het dashboard',
    tekst: '<p>Hier staan de cijfers. Het dashboard verschijnt vanzelf als je op een buurt klikt.</p><p>Je kunt ook bovenin een gemeente, wijk of buurt kiezen.</p>' },
  { el: () => document.getElementById('d3Normtoets'), open: true, scroll: true,
    titel: 'Hoe groen is het?',
    tekst: '<p>Per onderdeel zie je welk deel van de woningen voldoet. <strong>Een vol balkje</strong> betekent: alle woningen voldoen.</p><p>Beweeg met de muis over een blauw blokje (3, 30 of 300) voor uitleg.</p>' },
  { el: () => document.getElementById('kbZoekVak'),
    titel: 'Zoeken',
    tekst: '<p>Typ hier een straat en huisnummer, of een postcode en huisnummer. Ook een buurt, wijk of gemeente vind je hier. Je ziet dan of die woning voldoet aan de 3, de 30 en de 300.</p>' },
  { el: () => document.getElementById('dashKop'), open: true,
    titel: 'Knoppen van het dashboard',
    tekst: '<ul><li><strong>A+</strong>: grotere letters.</li><li><strong>Oog</strong>: kleurenblind modus.</li><li><strong>i</strong>: uitleg en deze rondleiding.</li><li><strong>–</strong>: dashboard verbergen.</li></ul>' },
  { el: () => document.getElementById('pzhHandleiding')?.parentElement,
    titel: 'Handleiding en rondleiding',
    tekst: '<p>Met <strong>Handleiding</strong> open je altijd de uitleg: de regel in gewone woorden, de knoppen, de kleuren en een lijst met begrippen. Daar staat ook het welkomstscherm.</p><p>Met <strong>Rondleiding</strong> start je deze rondleiding opnieuw.</p>' },
  { titel: 'Klaar!',
    tekst: '<p>Klik op een buurt op de kaart om te beginnen.</p><p>De handleiding en deze rondleiding vind je altijd met de knoppen <strong>Handleiding</strong> en <strong>Rondleiding</strong> bovenaan het scherm.</p>' },
].filter(Boolean);

let wRl = null;   // { i, stappen, dashWasDicht }
function wStartRondleiding() {
  wVerbergTip();
  if (wWelkom.open) wWelkom.close();
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  if (wRl) wStopRondleiding();
  const laag = document.createElement('div'); laag.id = 'rlLaag';
  const gat = document.createElement('div'); gat.id = 'rlGat';
  const bel = document.createElement('div'); bel.id = 'rlBel';
  bel.setAttribute('role', 'dialog'); bel.setAttribute('aria-modal', 'true'); bel.setAttribute('aria-labelledby', 'rlTitel');
  document.body.append(laag, gat, bel);
  laag.addEventListener('click', e => e.stopPropagation());
  // alleen stappen waarvan het onderdeel te zien is (de dashboardstappen openen het dashboard zelf)
  const stappen = W_STAPPEN.filter(s => !s.el || s.open || wRlDoel(s));
  wRl = { i: 0, stappen, dashWasDicht: !wDashboardOpen() };
  wHintBij();
  addEventListener('keydown', wRlToets, true);
  addEventListener('resize', wRlPlaats);
  addEventListener('scroll', wRlPlaats, true);
  wRlToon(0, 1);
}
function wStopRondleiding() {
  if (!wRl) return;
  for (const id of ['rlLaag', 'rlGat', 'rlBel']) document.getElementById(id)?.remove();
  removeEventListener('keydown', wRlToets, true);
  removeEventListener('resize', wRlPlaats);
  removeEventListener('scroll', wRlPlaats, true);
  // het dashboard terug zoals het was (verborgen als je nog niets had gekozen)
  if (wRl.dashWasDicht && wDashboardOpen() && !(typeof UI !== 'undefined' && UI.buurt)) document.getElementById('dashInklappen').click();
  wRl = null;
  wHintKlaar = false;
  wHintBij();
}
function wRlToets(e) {
  if (!wRl) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); wStopRondleiding(); }
  else if (e.key === 'ArrowRight' || e.key === 'Enter' && e.target.closest?.('#rlBel') == null) { e.preventDefault(); e.stopPropagation(); wRlToon(wRl.i + 1, 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); wRlToon(wRl.i - 1, -1); }
}
function wRlDoel(stap) {
  if (!stap.el) return null;
  const el = stap.el();
  return wZichtbaar(el) ? el : null;
}
function wRlToon(i, richting) {
  if (!wRl) return;
  const S = wRl.stappen;
  if (i >= S.length) { wStopRondleiding(); return; }
  if (i < 0) i = 0;
  const stap = S[i];
  if (stap.open && !wDashboardOpen()) toonDashboard();
  // stappen waarvan het onderdeel nu niet te zien is, overslaan
  if (stap.el && !stap.open && !wRlDoel(stap)) { wRlToon(i + richting, richting || 1); return; }
  wRl.i = i;
  const bel = document.getElementById('rlBel');
  const aantal = S.length, laatste = i === aantal - 1;
  bel.innerHTML = `<button type="button" class="rl-stop" aria-label="Rondleiding stoppen" title="Stoppen (Esc)">✕</button>
    <h3 id="rlTitel">${stap.titel}</h3>${stap.tekst}
    <div class="rl-puntjes" aria-hidden="true">${S.map((_, k) => `<span class="${k === i ? 'aan' : ''}"></span>`).join('')}</div>
    <div class="rl-voet"><span class="rl-stap">Stap ${i + 1} van ${aantal}</span>
      ${i > 0 ? '<button type="button" class="knop-tweede" id="rlVorige">Vorige</button>' : ''}
      <button type="button" class="knop-hoofd" id="rlVolgende">${laatste ? 'Aan de slag' : 'Volgende'}</button></div>`;
  bel.querySelector('.rl-stop').onclick = wStopRondleiding;
  bel.querySelector('#rlVolgende').onclick = () => wRlToon(i + 1, 1);
  bel.querySelector('#rlVorige')?.addEventListener('click', () => wRlToon(i - 1, -1));
  const doe = () => { wRlPlaats(); bel.querySelector('#rlVolgende').focus({ preventScroll: true }); };
  if (stap.open) {
    // even wachten tot het dashboard is uitgeschoven, dan het onderdeel in beeld scrollen
    setTimeout(() => {
      const el = wRlDoel(stap);
      if (!el && stap.el) { wRlToon(i + richting, richting || 1); return; }
      if (el && stap.scroll) { el.scrollIntoView({ block: 'center' }); setTimeout(wRlPlaats, 450); }
      doe();
    }, 380);
    wRlPlaats();
  } else doe();
}
function wRlPlaats() {
  if (!wRl) return;
  const stap = wRl.stappen[wRl.i], gat = document.getElementById('rlGat'), bel = document.getElementById('rlBel');
  if (!gat || !bel) return;
  const el = wRlDoel(stap);
  const b = bel.getBoundingClientRect(), m = 12;
  if (!el) {
    gat.classList.add('leeg');
    bel.style.left = Math.max(m, (innerWidth - b.width) / 2) + 'px';
    bel.style.top = Math.max(m, (innerHeight - b.height) / 2) + 'px';
    return;
  }
  gat.classList.remove('leeg');
  let r = el.getBoundingClientRect();
  const rand = stap.rand || 0, p = 6;
  r = { left: Math.max(4, r.left + rand) - p, top: Math.max(4, r.top + rand) - p,
        right: Math.min(innerWidth - 4, r.right - rand) + p, bottom: Math.min(innerHeight - 4, r.bottom - rand) + p };
  Object.assign(gat.style, { left: r.left + 'px', top: r.top + 'px', width: (r.right - r.left) + 'px', height: (r.bottom - r.top) + 'px' });
  // ballon naast het onderdeel: rechts, links, eronder of erboven, waar plaats is
  let x, y;
  if (stap.plek === 'midden') { x = (r.left + r.right - b.width) / 2; y = (r.top + r.bottom - b.height) / 2; }
  else if (innerWidth - r.right >= b.width + m * 2) { x = r.right + m; y = r.top; }
  else if (r.left >= b.width + m * 2) { x = r.left - b.width - m; y = r.top; }
  else if (innerHeight - r.bottom >= b.height + m * 2) { x = r.left; y = r.bottom + m; }
  else if (r.top >= b.height + m * 2) { x = r.left; y = r.top - b.height - m; }
  else { x = (innerWidth - b.width) / 2; y = innerHeight - b.height - m; }
  bel.style.left = Math.max(m, Math.min(innerWidth - b.width - m, x)) + 'px';
  bel.style.top = Math.max(m, Math.min(innerHeight - b.height - m, y)) + 'px';
}

// ---------------------------------------------------------------------
//  Bij het openen: welkomstscherm of starthint
// ---------------------------------------------------------------------
EERSTE_KAART.then(() => setTimeout(() => {
  const params = new URLSearchParams(location.search);
  if (!leesOpslag(W_WELKOM_SLEUTEL) && params.get('welkom') !== '0') wToonWelkom();
  wHintBij();
}, 700));
