/* Search and filters for the publication list. The list itself is plain HTML. */
{
const box = document.getElementById('pubs');
if (box) {
  const q = document.getElementById('q'), out = document.getElementById('count'), items = [...box.querySelectorAll('.paper')], chips = [...box.querySelectorAll('.chip')], years = [...box.querySelectorAll('.years button')];
  const fold = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase(), text = new Map(items.map(i => [i, fold(i.textContent.replace(/Copy citation.*$/s,'')) + ' ' + i.dataset.year]));
  let topic = null, year = null;
  function apply(){
    const words = fold(q.value).split(/\s+/).filter(Boolean); let n = 0;
    for (const i of items) { const ok = (!topic || i.dataset.topics.split(' ').includes(topic)) && (!year || (i.dataset.year === year && i.id[0] === 'J')) && words.every(w => text.get(i).includes(w)); i.hidden = !ok; n += ok; }
    box.querySelectorAll('.grp').forEach(g => { g.hidden = !g.querySelector('.paper:not([hidden])'); });
    const set = box.querySelector('.grp-set'); set.hidden = !set.querySelector('.paper:not([hidden])');
    const any = topic || year || words.length; box.querySelector('#patent').hidden = !!any;
    chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.topic === topic))); years.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.y === year)));
    out.textContent = !any ? `Showing all ${items.length} papers and chapters.` : n ? `Showing ${n} of ${items.length}.` : 'Nothing matches. Try another word or clear the filters.';
    if (any) { const b = document.createElement('button'); b.type = 'button'; b.className = 'txt-btn'; b.style.marginLeft = '14px'; b.textContent = 'Clear'; b.onclick = () => { topic = year = null; q.value = ''; apply(); q.focus(); }; out.append(b); }
  }
  q.addEventListener('input', apply); q.addEventListener('keydown', e => { if (e.key === 'Escape') { q.value = ''; apply(); } });
  chips.forEach(c => c.onclick = () => { topic = topic === c.dataset.topic ? null : c.dataset.topic; apply(); });
  years.forEach(b => b.onclick = () => { year = year === b.dataset.y ? null : b.dataset.y; apply(); });
  apply();
}
}
