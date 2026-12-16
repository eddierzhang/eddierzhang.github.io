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

// SPIRo, drawn from where its two feet are. The pipe is y = 0. A longer step flattens the linkage, as on the real robot.
/* robot:start */
function robot(rear, front, liftRear, liftFront) {
  const n = 3, bar = 36, w = (front - rear) / n, half = Math.sqrt(bar * bar - w * w) / 2, mid = -14 - half;
  const r = v => v.toFixed(1);
  const foot = (x, up) => `<path class="foot" d="M${r(x - 19)} ${r(-up)}L${r(x - 12)} ${r(-9 - up)}H${r(x + 12)}L${r(x + 19)} ${r(-up)}Z"/><rect class="magnet" x="${r(x - 4)}" y="${r(-12 - up)}" width="8" height="3.4" rx="1"/>`;
  let bars = '', pins = '';
  for (let i = 0; i < n; i++) bars += `M${r(rear + i * w)} ${r(mid - half)}l${r(w)} ${r(half * 2)}m0 ${r(-half * 2)}l${r(-w)} ${r(half * 2)}`;
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) pins += `<circle class="pin" cx="${r(rear + i * w)}" cy="${r(mid + s * half)}" r="1.9"/>`;
  return `<g class="rb">${foot(rear, liftRear)}${foot(front, liftFront)}<path class="muscle" d="M${r(rear + 5)} ${r(mid)}H${r(front - 5)}"/><path d="${bars}"/><path d="M${r(rear - 6)} ${r(mid)}H${r(rear + w / 2)}M${r(front - w / 2)} ${r(mid)}H${r(front + 6)}"/><rect class="box" x="${r(rear - 24)}" y="${r(mid - 5)}" width="19" height="10" rx="1.5"/><rect class="box" x="${r(front + 5)}" y="${r(mid - 8)}" width="17" height="16" rx="1.5"/><circle class="lens" cx="${r(front + 22)}" cy="${r(mid)}" r="4.6"/>${pins}</g>`;
}
/* robot:end */
const crawler = document.querySelector('.crawler');
if (crawler) {
  const bot = crawler.querySelector('.bot'), tube = crawler.querySelector('.tube'), size = 1.3, short = 66, long = 99;
  let rear = 40, front = rear + short, goal = 0, step = null, frame = 0;
  const width = () => crawler.clientWidth / size;
  const draw = (a = 0, b = 0) => {
    bot.innerHTML = robot(rear, front, a, b);
    const x = (rear - 24) * size, y = 78 - 32 * size;
    tube.setAttribute('d', `M0 70C${x * .4} 74 ${x * .75} ${y + 8} ${x} ${y}`);
  };
  // One stride is two moves: one foot holds while the other lets go, then they swap.
  const next = () => {
    const off = goal - (rear + front) / 2;
    if (Math.abs(off) < (long - short) / 2 + 1) return null;
    return off > 0 ? { foot: 'front', to: rear + long, then: { foot: 'rear', to: rear + long - short } } : { foot: 'rear', to: front - long, then: { foot: 'front', to: front - long + short } };
  };
  const tick = now => {
    if (!step) { step = next(); if (!step) { frame = 0; return draw(); } }
    if (step.start === undefined) { step.start = now; step.from = step.foot === 'front' ? front : rear; }
    const t = Math.min(1, (now - step.start) / 280), eased = t * t * (3 - 2 * t), up = Math.sin(Math.PI * t) * 5, at = step.from + (step.to - step.from) * eased;
    if (step.foot === 'front') front = at; else rear = at;
    draw(step.foot === 'rear' ? up : 0, step.foot === 'front' ? up : 0);
    if (t === 1) step = step.then || null;
    frame = requestAnimationFrame(tick);
  };
  const walk = x => { goal = Math.max(72, Math.min(width() - 72, x)); if (!frame) frame = requestAnimationFrame(tick); };
  if (still) { rear = width() * .16; front = rear + 82; draw(); }
  else {
    draw();
    setTimeout(() => walk(Math.min(width() * .3, 290)), 500);
    const follow = e => walk((e.clientX - crawler.getBoundingClientRect().left) / size);
    crawler.addEventListener('pointermove', follow);
    crawler.addEventListener('pointerdown', follow);
    addEventListener('resize', () => walk(goal));
  }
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
