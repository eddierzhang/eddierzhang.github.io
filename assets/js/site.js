// Shared by every page: section navigation, entrances, command palette, email copy, photo viewer.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const here = document.currentScript?.src || new URL('assets/js/site.js', location.href).href;
const root = new URL('../../', here).href;

// ---- Entrances: content is visible by default; hidden only here, where it can be shown again.
const revealers = document.querySelectorAll('.reveal');
if (revealers.length && !calm && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('motion');
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    seen.unobserve(e.target);
  }), { rootMargin: '0px 0px -6% 0px' });
  revealers.forEach(el => seen.observe(el));
}

// ---- Section navigation: mark the section being read.
const nav = document.querySelector('.sections');
const tocLinks = [...document.querySelectorAll('.sections a[href^="#"]')];
let mark;
if (nav) {
  mark = document.createElement('span');
  mark.className = 'mark';
  mark.setAttribute('aria-hidden', 'true');
  nav.append(mark);
}
const place = a => {
  if (!a || !mark) return;
  mark.style.transform = `translateY(${a.offsetTop}px)`;
  mark.style.height = a.offsetHeight + 'px';
};
if (tocLinks.length) {
  const sections = tocLinks.map(a => document.querySelector(a.getAttribute('href')));
  let current = -1;
  const update = () => {
    let now = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.35) now = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 160 && scrollY > 0) now = sections.length - 1;
    if (now === current) return;
    current = now;
    tocLinks.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    place(tocLinks[now]);
    if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: tocLinks[now].offsetLeft - 24, behavior: calm ? 'auto' : 'smooth' });
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', () => { current = -1; update(); });
  document.fonts?.ready.then(() => place(tocLinks[current]));
  update();
} else if (nav) {
  const settle = () => place(nav.querySelector('[aria-current]'));
  settle();
  document.fonts?.ready.then(settle);
}

// ---- Reading progress on project pages.
if (document.querySelector('.writeup')) {
  const bar = document.createElement('div');
  bar.className = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);
  const draw = () => {
    const room = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${room > 0 ? Math.min(1, scrollY / room) : 0})`;
  };
  addEventListener('scroll', draw, { passive: true });
  draw();
}

// ---- Copy the email address.
const email = 'eddie.r.zhang@gmail.com';
const copyEmail = async button => {
  try { await navigator.clipboard.writeText(email); } catch { location.href = 'mailto:' + email; return; }
  if (!button) return;
  button.textContent = 'copied';
  button.classList.add('done');
  setTimeout(() => { button.textContent = 'copy'; button.classList.remove('done'); }, 1800);
};
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => copyEmail(b)));

// ---- Command palette: Command+K or Ctrl+K.
if (window.HTMLDialogElement) {
  const items = [
    ['SPIRo: Soft Pipe Inspection Robot', 'research', 'work/spiro.html'],
    ['AI Copilot for Trauma Surgery', 'research', 'work/ai-copilot.html'],
    ['Predicting Harmful Algal Blooms', 'research', 'work/algal-blooms.html'],
    ['FullHouse', 'project', 'work/fullhouse.html'],
    ['Hierarchical Video Retrieval System', 'project', 'work/video-retrieval.html'],
    ['Runway Radar', 'project', 'work/runway-radar.html'],
    ['Publications', 'section', 'index.html#publications'],
    ['Experience', 'section', 'index.html#experience'],
    ['Education', 'section', 'index.html#education'],
    ['Awards', 'section', 'index.html#awards'],
    ['Enviro-AI', 'experience', 'work/enviro-ai.html'],
    ['FIRST Robotics Competition', 'experience', 'work/frc.html'],
    ['FIRST Tech Challenge', 'experience', 'work/ftc.html'],
    ['Open resume', 'pdf', 'resume.pdf'],
    ['Copy email address', 'action', copyEmail],
    ['GitHub', 'link', 'https://github.com/eddierzhang'],
    ['Google Scholar', 'link', 'https://scholar.google.com/citations?user=KhHIC74AAAAJ&hl=en'],
    ['LinkedIn', 'link', 'https://www.linkedin.com/in/eddie-zhang-72201b28b/'],
  ];
  const box = document.createElement('dialog');
  box.className = 'palette';
  box.setAttribute('aria-label', 'Go to');
  box.innerHTML = '<input type="text" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-label="Go to a page or section" placeholder="Go to a project, section or link" autocomplete="off" spellcheck="false"><ul id="palette-list" role="listbox" aria-label="Results"></ul>';
  document.body.append(box);
  const field = box.querySelector('input');
  const list = box.querySelector('ul');
  let shown = [], at = 0;
  const select = i => {
    at = i;
    [...list.children].forEach((li, n) => li.setAttribute('aria-selected', n === i));
    field.setAttribute('aria-activedescendant', 'palette-' + i);
    list.children[i]?.scrollIntoView({ block: 'nearest' });
  };
  const fill = () => {
    const words = field.value.toLowerCase().split(/\s+/).filter(Boolean);
    shown = items.filter(([name, kind]) => words.every(w => (name + ' ' + kind).toLowerCase().includes(w)));
    list.innerHTML = shown.map(([name, kind], i) => `<li role="option" id="palette-${i}">${name}<span>${kind}</span></li>`).join('') || '<li class="none">Nothing matches. Try “robot” or “resume”.</li>';
    if (shown.length) select(0); else field.removeAttribute('aria-activedescendant');
  };
  const go = i => {
    const item = shown[i];
    if (!item) return;
    box.close();
    if (typeof item[2] === 'function') item[2](document.querySelector('[data-copy]'));
    else if (item[2].startsWith('http')) open(item[2], '_blank', 'noopener');
    else location.href = root + item[2];
  };
  const show = () => { field.value = ''; fill(); box.showModal(); };
  field.addEventListener('input', fill);
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (shown.length) select((at + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length);
    }
    if (e.key === 'Enter') { e.preventDefault(); go(at); }
  });
  list.addEventListener('click', e => { const li = e.target.closest('[role=option]'); if (li) go([...list.children].indexOf(li)); });
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); box.open ? box.close() : show(); }
  });
  document.querySelectorAll('.cmdk').forEach(b => {
    if (!/Mac|iP/.test(navigator.platform)) b.textContent = 'Ctrl K';
    b.hidden = false;
    b.addEventListener('click', show);
  });
}

// ---- Photo viewer. Without JavaScript, each photo simply links to the full-size file.
const photos = [...document.querySelectorAll('a.photo-link')];
if (photos.length && window.HTMLDialogElement) {
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-label', 'Photo viewer');
  viewer.innerHTML = '<div class="bar"><button data-step="-1">Previous</button><button data-step="1">Next</button><button data-close>Close</button></div><img alt=""><p></p>';
  document.body.append(viewer);
  const img = viewer.querySelector('img');
  let index = 0;
  const show = i => {
    index = (i + photos.length) % photos.length;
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
