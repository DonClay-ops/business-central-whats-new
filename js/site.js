{
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const defs = a => `<dl>${a.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>`;

  $('ops').innerHTML = DATA.flows.filter(f => ['excise', 'withholding', 'selfbilling', 'dropship'].includes(f.id)).map(f => `<article id="${f.id}"><div><h3>${esc(f.name)}</h3><p>${esc(f.line)}</p>${defs(f.steps)}</div><button class="shot" type="button"><img src="img/${f.img}.jpg" alt="${esc(f.alt)}"></button></article>`).join('');

  const draw = () => {
    const words = $('q').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    $('index').innerHTML = DATA.areas.map((area, i) => {
      const rows = DATA.features.filter(([a, b, k]) => k === i && words.every(w => `${a} ${b} ${area}`.toLowerCase().includes(w)));
      n += rows.length;
      return rows.length ? `<section><h3>${esc(area)}</h3>${defs(rows)}</section>` : '';
    }).join('');
    $('count').textContent = n ? `${n} ${n === 1 ? 'entry' : 'entries'}` : 'No entries match. Try a shorter word.';
  };
  $('q').addEventListener('input', draw);
  draw();
  if (location.hash.length > 1) $(location.hash.slice(1))?.scrollIntoView();

  /* Click a screenshot to read it at full size */
  document.addEventListener('click', e => {
    const shot = e.target.closest('.shot');
    if (shot) { const i = shot.querySelector('img'); $('big').src = i.src; $('big').alt = i.alt; $('zoom').showModal(); }
    else if (e.target.closest('#zoom')) $('zoom').close();
  });

  window.claude?.hot?.snapshot(() => ({ q: $('q').value }));
  window.claude?.hot?.ready?.(s => { if (s?.q) { $('q').value = s.q; draw(); } });
}
