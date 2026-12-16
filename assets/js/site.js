// Highlight the section being read in the sidebar (overview page only).
const tocLinks = [...document.querySelectorAll('.sections a[href^="#"]')];
if (tocLinks.length) {
  const sections = tocLinks.map(a => document.querySelector(a.getAttribute('href')));
  const mark = () => {
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    let current = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.3) current = i; });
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
