{
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const defs = a => `<dl>${a.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>`;

  $('ops').innerHTML = DATA.flows.filter(f => ['excise', 'withholding', 'selfbilling', 'dropship'].includes(f.id)).map(f => `<article id="${f.id}"><div><h3>${esc(f.name)}</h3><p>${esc(f.line)}</p>${defs(f.steps)}</div><button class="shot" type="button"><img src="img/${f.img}.jpg" alt="${esc(f.alt)}"></button></article>`).join('');

  /* One area at a time, so the list fits a screen; typing searches all of them */
  let area = 0;
  const draw = () => {
    const words = $('q').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hits = DATA.features.filter(([a, b, k]) => words.length ? words.every(w => `${a} ${b} ${DATA.areas[k]}`.toLowerCase().includes(w)) : k === area);
    $('index').innerHTML = defs(hits);
    $('areas').innerHTML = DATA.areas.map((name, i) => `<button type="button" data-area="${i}" aria-pressed="${!words.length && i === area}">${esc(name)} <span>${DATA.features.filter(f => f[2] === i).length}</span></button>`).join('');
    $('count').textContent = !words.length ? '' : hits.length ? `${hits.length} ${hits.length === 1 ? 'match' : 'matches'} in all areas` : 'No matches. Try a shorter word.';
  };
  $('areas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; area = +b.dataset.area; $('q').value = ''; draw(); $('areas').children[area].focus(); });
  $('q').addEventListener('input', draw);
  draw();
  if (location.hash.length > 1) $(location.hash.slice(1))?.scrollIntoView();

  /* Click a screenshot to read it at full size */
  document.addEventListener('click', e => {
    const shot = e.target.closest('.shot');
    if (shot) { const i = shot.querySelector('img'); $('big').src = i.src; $('big').alt = i.alt; $('zoom').showModal(); }
    else if (e.target.closest('#zoom')) $('zoom').close();
  });

  window.claude?.hot?.snapshot(() => ({ q: $('q').value, area }));
  window.claude?.hot?.ready?.(s => { if (s) { $('q').value = s.q || ''; area = s.area || 0; draw(); } });
}
