(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var header = document.querySelector('.site-header');
  var menuBtn = document.querySelector('.menu-toggle');
  var pages = Array.prototype.slice.call(document.querySelectorAll('[data-page]'));
  var viewer = document.getElementById('viewer');

  function setHeaderHeight() { root.style.setProperty('--header-h', header.offsetHeight + 'px'); }
  setHeaderHeight();
  window.addEventListener('resize', setHeaderHeight);

  /* ---------- Pages: the hash picks the page, so links, refresh and Back all work ---------- */
  var currentPage = null;

  function route() {
    var id = decodeURIComponent(location.hash.slice(1)) || 'home';
    var target = document.getElementById(id);
    var page = (target && target.closest('[data-page]')) || pages[0];
    var pageChanged = page !== currentPage;

    if (pageChanged) {
      pages.forEach(function (p) { p.hidden = p !== page; });
      document.querySelectorAll('video').forEach(function (v) { if (!page.contains(v)) v.pause(); });
      currentPage = page;
    }
    document.querySelectorAll('[data-page-link]').forEach(function (a) {
      if (a.getAttribute('data-page-link') === page.id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    var title = page.getAttribute('data-title');
    document.title = title ? title + ' - Eddie Zhang' : 'Eddie Zhang - Portfolio';
    closeMenu();

    requestAnimationFrame(function () {
      var top = 0;
      if (target && target !== page) {
        top = target.getBoundingClientRect().top + window.pageYOffset - (header.offsetHeight + 20);
      }
      if (pageChanged || reduceMotion) {
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, Math.max(0, top));
        root.style.scrollBehavior = '';
      } else {
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    });
  }
  window.addEventListener('hashchange', route);
  // Clicking the link for the place you are already at changes no hash, but should still scroll there.
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (href === location.hash || (href === '#home' && !location.hash)) { e.preventDefault(); route(); }
  });

  /* ---------- Mobile menu ---------- */
  function closeMenu() {
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
    document.body.classList.remove('menu-open');
  }
  menuBtn.addEventListener('click', function () {
    var open = menuBtn.getAttribute('aria-expanded') !== 'true';
    setHeaderHeight();
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('menu-open', open);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { closeMenu(); menuBtn.focus(); }
  });

  /* ---------- Show Less / Learn More ---------- */
  document.querySelectorAll('.expand-button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var details = document.getElementById(btn.getAttribute('aria-controls'));
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      details.hidden = open;
      btn.textContent = open ? 'Learn More' : 'Show Less';
    });
  });

  /* ---------- Photo galleries ---------- */
  var hoveredStrip = null;

  document.querySelectorAll('.media-gallery').forEach(function (gallery) {
    var strip = gallery.querySelector('.media-container');
    var prev = gallery.querySelector('.prev-btn');
    var next = gallery.querySelector('.next-btn');

    function update() {
      var max = strip.scrollWidth - strip.clientWidth;
      gallery.classList.toggle('fits', max <= 2);
      prev.disabled = strip.scrollLeft <= 2;
      next.disabled = strip.scrollLeft >= max - 2;
    }
    function scrollByPage(dir) {
      strip.scrollBy({ left: dir * strip.clientWidth * 0.8, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    prev.addEventListener('click', function () { scrollByPage(-1); });
    next.addEventListener('click', function () { scrollByPage(1); });
    strip.addEventListener('scroll', update, { passive: true });
    strip.querySelectorAll('img, video').forEach(function (m) {
      m.addEventListener('load', update);
      m.addEventListener('loadedmetadata', update);
    });
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(strip);
    update();

    // Arrow keys scroll the gallery under the pointer, or the one that has focus.
    gallery.addEventListener('mouseenter', function () { hoveredStrip = strip; });
    gallery.addEventListener('mouseleave', function () { if (hoveredStrip === strip) hoveredStrip = null; });
  });

  document.addEventListener('keydown', function (e) {
    if (viewer.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var active = document.activeElement;
    var focused = active && active.closest && active.closest('.media-container');
    var strip = focused || hoveredStrip;
    if (!strip || (active && /INPUT|TEXTAREA|VIDEO/.test(active.tagName))) return;
    e.preventDefault();
    strip.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * Math.max(240, strip.clientWidth * 0.4), behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  /* ---------- Photo viewer ---------- */
  var vwMedia = viewer.querySelector('.vw-media');
  var vwCaption = viewer.querySelector('.vw-caption');
  var vwCount = viewer.querySelector('.vw-count');
  var vwPrev = viewer.querySelector('.vw-prev');
  var vwNext = viewer.querySelector('.vw-next');
  var items = [];
  var index = 0;

  function show() {
    var it = items[index];
    var cap = it.closest('.media-wrapper').querySelector('.media-caption');
    var img = new Image();
    img.alt = it.getAttribute('alt') || '';
    img.src = it.currentSrc || it.src;
    vwMedia.innerHTML = '';
    vwMedia.appendChild(img);
    vwCaption.innerHTML = cap ? cap.innerHTML : '';
    vwCount.textContent = (index + 1) + ' / ' + items.length;
    vwPrev.hidden = vwNext.hidden = items.length < 2;
  }
  function step(d) {
    if (items.length < 2) return;
    index = (index + d + items.length) % items.length;
    show();
  }

  document.addEventListener('click', function (e) {
    var img = e.target.closest('img.media-item');
    if (!img) return;
    items = Array.prototype.slice.call(img.closest('.media-gallery').querySelectorAll('img.media-item'));
    index = Math.max(0, items.indexOf(img));
    show();
    root.classList.add('viewer-open');
    if (typeof viewer.showModal === 'function') viewer.showModal(); else viewer.setAttribute('open', '');
  });

  viewer.querySelector('.vw-close').addEventListener('click', function () { viewer.close(); });
  vwPrev.addEventListener('click', function () { step(-1); });
  vwNext.addEventListener('click', function () { step(1); });
  viewer.addEventListener('close', function () {
    vwMedia.innerHTML = '';
    root.classList.remove('viewer-open');
  });
  // Clicking the dark area around the photo closes the viewer.
  viewer.addEventListener('click', function (e) {
    if (e.target === viewer || e.target === vwMedia || e.target.classList.contains('vw-stage')) viewer.close();
  });
  viewer.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });

  // Swipe to change photo on touch screens.
  var swipeX = null;
  vwMedia.addEventListener('touchstart', function (e) {
    swipeX = e.touches.length === 1 ? e.touches[0].clientX : null;
  }, { passive: true });
  vwMedia.addEventListener('touchend', function (e) {
    if (swipeX === null) return;
    var dx = e.changedTouches[0].clientX - swipeX;
    swipeX = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  });

  route();
})();
