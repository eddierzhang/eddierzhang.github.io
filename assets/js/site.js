// Highlight the section being read in the top bar (overview page only).
const tocLinks = [...document.querySelectorAll('.sections a[href^="#"]')];
if (tocLinks.length) {
  const sections = tocLinks.map(a => document.querySelector(a.getAttribute('href')));
  const mark = () => {
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    let current = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.35) current = i; });
    if (atEnd && scrollY > 0) current = sections.length - 1;
    tocLinks.forEach((a, i) => i === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  mark();
}

// Photo viewer. Without JavaScript, each photo simply links to the full-size file.
const photos = [...document.querySelectorAll('a.photo-link')];
if (photos.length && window.HTMLDialogElement) {
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-label', 'Photo viewer');
  viewer.innerHTML = '<div class="tools"><button data-step="-1">Previous</button><button data-step="1">Next</button><button data-close>Close</button></div><div><img alt=""></div><p></p>';
  document.body.append(viewer);
  const img = viewer.querySelector('img');
  let index = 0;
  const show = i => {
    index = (i + photos.length) % photos.length;
    img.onload = () => { img.classList.toggle('tall', img.naturalHeight > img.naturalWidth * 1.1 && !!photos[index].closest('.pub')); img.parentNode.scrollTop = 0; };
    img.src = photos[index].href;
    img.alt = photos[index].querySelector('img').alt;
    viewer.querySelector('p').textContent = photos[index].closest('figure').querySelector('figcaption')?.innerText || '';
  };
  photos.forEach((a, i) => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    show(i);
    viewer.showModal();
  }));
  viewer.addEventListener('click', e => {
    if (e.target.dataset.step) show(index + Number(e.target.dataset.step));
    else if (e.target !== img) viewer.close();
  });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'ArrowLeft') show(index - 1);
  });
  viewer.addEventListener('close', () => { img.removeAttribute('src'); photos[index].focus(); });
}


const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Sections further down the page ease in once. Anything already on screen is left alone.
if (!still && 'IntersectionObserver' in window) {
  const late = [...document.querySelectorAll('.home main > section > h2, .project, .pub, .topic, .row, .entries li')].filter(e => e.getBoundingClientRect().top > innerHeight);
  document.documentElement.classList.add('motion');
  const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -4% 0px' });
  late.forEach(e => { e.classList.add('late'); seen.observe(e); });
}

// Runway Radar: every number comes from the project's own engine (assets/data/runway.json).
const runway = document.querySelector('.runway');
if (runway) fetch('assets/data/runway.json').then(r => r.json()).then(data => {
  const input = runway.querySelector('input'), get = s => runway.querySelector(s);
  const X = m => 40 + m * 30, Y = c => 250 - c * 41;
  const line = cash => { const p = []; for (let m = 0; m < cash.length; m++) { if (cash[m] < 0) { const a = cash[m - 1]; p.push(`${X(m - 1 + a / (a - cash[m]))} ${Y(0)}`); break; } p.push(`${X(m)} ${Y(cash[m])}`); } return p; };
  const before = line(data[0].cash);
  const show = () => {
    const row = data.find(d => d.c === +input.value), after = line(row.cash), lost = data[0].r - row.r;
    get('.after').setAttribute('d', 'M' + after.join('L'));
    get('.lost').setAttribute('d', 'M' + after.concat([...before].reverse()).join('L') + 'Z');
    get('[data-months]').textContent = row.r.toFixed(1);
    get('[data-lost]').textContent = lost ? `${lost.toFixed(1)} fewer than before` : 'no change';
    get('output').textContent = row.c + '%';
  };
  input.addEventListener('input', show);
  show();
}).catch(() => {});
