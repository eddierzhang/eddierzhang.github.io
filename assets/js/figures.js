// The interactive figures on the overview and project pages.
// Every number comes from a file in assets/data or from the markup itself. How each was made:
//   crawl.json      Lucas-Kanade tracking of the first 375 frames of SPIRoDemo.mp4, kept at 15 samples a second
//   retrieval.json  similarity scores exported from the video retrieval system
//   runway.json     results of the Runway Radar engine for cuts of 0 to 50%
(() => {
  const base = new URL('../', document.currentScript.src).href;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const getJSON = name => fetch(base + 'data/' + name).then(r => r.json());
  const when = (el, fn, margin = '300px') => {   // run once, shortly before el is on screen
    const io = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin });
    io.observe(el);
  };
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const mono = px => `500 ${px}px "IBM Plex Mono", ui-monospace, Menlo, monospace`;

  // ---------- The tracked crawl ----------
  const crawl = document.querySelector('[data-fig="crawl"]') && getJSON('crawl.json');
  $$('[data-fig="crawl"]').forEach(async fig => {
    const d = await crawl;
    const video = $('video', fig), canvas = $('canvas', fig), ctx = canvas.getContext('2d');
    const range = $('input', fig), head = $('.head', fig), label = $('.head b', fig);
    const play = $('[data-play]', fig), toggle = $('[data-track]', fig);
    const last = d.n - 1, lo = Math.min(...d.span) - 14, hi = Math.max(...d.span) + 8;
    const path = d.span.map((v, i) => `${i ? 'L' : 'M'}${(i / last * 1000).toFixed(1)} ${(80 - (v - lo) / (hi - lo) * 74).toFixed(1)}`).join('');
    $('.all', fig).setAttribute('d', path);
    $('.past', fig).setAttribute('d', path);
    $('ol', fig).innerHTML = d.peaks.map((p, i) => `<li style="left:${p / last * 100}%">${i ? '' : 'stride '}${i + 1}</li>`).join('');
    range.max = last;
    const clip = $('clipPath rect', fig);
    let f = 0, on = true, visible = true, want = !still, mouse = null, w = 0, h = 0;

    const size = () => {
      const r = canvas.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1);
      w = r.width; h = r.height;
      canvas.width = w * q; canvas.height = h * q;
      ctx.setTransform(q, 0, 0, q, 0, 0);
      draw();
    };
    const at = (a, i, t) => { const j = Math.min(i + 1, last); return [a[2 * i] + (a[2 * j] - a[2 * i]) * t, a[2 * i + 1] + (a[2 * j + 1] - a[2 * i + 1]) * t]; };
    const corners = (x, y, bw, bh, l) => {
      ctx.beginPath();
      for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + bw, y, -1, 1], [x, y + bh, 1, -1], [x + bw, y + bh, -1, -1]]) {
        ctx.moveTo(cx + sx * l, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * l);
      }
      ctx.stroke();
    };
    const tag = (text, x, y, px) => {
      ctx.font = mono(px);
      const tw = ctx.measureText(text).width;
      x = Math.max(4, Math.min(w - tw - 14, x)); y = Math.max(px + 8, y);
      ctx.fillStyle = 'rgba(13,36,54,.86)'; ctx.fillRect(x, y - px - 4, tw + 10, px + 8);
      ctx.fillStyle = '#fff'; ctx.fillText(text, x + 5, y - 1);
    };
    function draw() {
      const i = Math.min(Math.floor(f), last), t = f - i, k = w / d.w, small = w < 480, px = small ? 10 : 12;
      const gap = Math.round(d.span[i] + (d.span[Math.min(i + 1, last)] - d.span[i]) * t);
      head.style.transform = `translateX(${f / last * head.parentElement.clientWidth}px)`;
      label.textContent = gap + ' px';
      clip.setAttribute('width', f / last * 1000);
      range.value = i;
      range.setAttribute('aria-valuetext', `${(i / d.fps).toFixed(1)} seconds, feet ${gap} pixels apart`);
      ctx.clearRect(0, 0, w, h);
      if (!on) return;
      ctx.lineJoin = 'round';
      // where each point has been over the last 1.2 seconds
      const from = Math.max(0, i - 18);
      ctx.lineWidth = small ? 1 : 1.5; ctx.strokeStyle = 'rgba(95,214,196,.6)';
      ctx.beginPath();
      for (const p of d.p) {
        ctx.moveTo(p[2 * from] * k, p[2 * from + 1] * k);
        for (let s = from + 1; s <= i; s++) ctx.lineTo(p[2 * s] * k, p[2 * s + 1] * k);
        const e = at(p, i, t); ctx.lineTo(e[0] * k, e[1] * k);
      }
      ctx.stroke();
      const now = d.p.map(p => at(p, i, t).map(v => v * k)), r = small ? 1.8 : 2.6;
      ctx.fillStyle = '#fff';
      now.forEach(([x, y]) => ctx.fillRect(x - r, y - r, 2 * r, 2 * r));
      // the two feet, joined by the distance being plotted
      const [a, b] = [now[16], now[24]], y0 = Math.max(a[1], b[1]) + (small ? 12 : 26);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1] + 4); ctx.lineTo(a[0], y0 + 6); ctx.moveTo(b[0], b[1] + 4); ctx.lineTo(b[0], y0 + 6);
      ctx.moveTo(a[0], y0); ctx.lineTo(b[0], y0); ctx.stroke();
      tag(gap + ' px', (a[0] + b[0]) / 2 - 26, y0 + px / 2 + 2, px);
      // named parts
      ctx.strokeStyle = '#5fd6c4'; ctx.lineWidth = small ? 1.5 : 2;
      const [tx, ty] = at(d.t, i, t).map(v => v * k), tb = 84 * k;
      corners(tx - tb / 2, ty - tb / 2, tb, tb, tb * .26);
      tag('thermal camera', tx - tb / 2, ty - tb / 2 - 8, px);
      const gas = [10, 12, 18, 19].map(n => now[n]), gx = Math.min(...gas.map(p => p[0])) - 10 * k, gy = Math.min(...gas.map(p => p[1])) - 12 * k;
      const gw = Math.max(...gas.map(p => p[0])) + 14 * k - gx, gh = Math.max(...gas.map(p => p[1])) + 16 * k - gy;
      corners(gx, gy, gw, gh, gw * .18);
      tag('gas sensors', gx, gy - 8, px);
      if (mouse) {
        let n = -1, best = 34;
        now.forEach((p, j) => { const q = Math.hypot(p[0] - mouse[0], p[1] - mouse[1]); if (q < best) { best = q; n = j; } });
        if (n >= 0) {
          const [x, y] = now[n];
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.globalAlpha = .45; ctx.stroke(); ctx.globalAlpha = 1;
          corners(x - 9, y - 9, 18, 18, 5);
          tag(`point ${n + 1}  ${Math.round(x / k)}, ${Math.round(y / k)}`, x + 14, y - 12, px);
        }
      }
    }
    const loop = () => {
      if (video.paused || !visible) return;
      f = Math.min(last, video.currentTime * d.fps);
      draw();
      requestAnimationFrame(loop);
    };
    const run = () => { if (!video.src) return; if (want && visible) video.play().catch(() => { want = false; state(); }); else video.pause(); };
    const state = () => { play.textContent = want ? 'Pause' : 'Play'; };
    video.addEventListener('play', loop);
    play.addEventListener('click', () => { want = video.paused; state(); run(); });
    toggle.addEventListener('click', () => {
      on = !on;
      fig.classList.toggle('on', on);
      toggle.textContent = on ? 'Show footage' : 'Show tracking';
      draw();
    });
    range.addEventListener('input', () => {
      want = false; state(); video.pause();
      f = Number(range.value); video.currentTime = f / d.fps; draw();
    });
    canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top]; if (video.paused) draw(); });
    canvas.addEventListener('pointerleave', () => { mouse = null; if (video.paused) draw(); });
    new IntersectionObserver(l => { visible = l[0].isIntersecting; run(); }).observe(video);
    new ResizeObserver(size).observe(canvas);
    document.fonts?.ready.then(draw);
    if (still) f = d.peaks[1];
    // Held in memory, so scrubbing works even from a server that cannot send part of a file.
    fetch(video.dataset.src).then(r => r.blob()).then(b => {
      video.src = URL.createObjectURL(b);
      video.addEventListener('loadedmetadata', () => { if (f) video.currentTime = f / d.fps; run(); }, { once: true });
    });
    fig.classList.add('on');
    $('.track-bar', fig).hidden = false;
    state();
    size();
  });

  // ---------- CAD drawing that follows the text ----------
  $$('.story').forEach(story => {
    const cad = $('.cad', story), steps = $$('.steps li', story);
    const set = n => {
      steps.forEach((s, i) => s.classList.toggle('on', i === n));
      cad.classList.add('lit');
      $$('[data-on]', cad).forEach(g => g.classList.toggle('on', g.dataset.on.split(' ').includes(String(n))));
    };
    const pick = () => {
      const narrow = innerWidth <= 900, line = innerHeight * (narrow ? .72 : .55);
      let n = 0;
      steps.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top + r.height / 2 - (narrow ? 60 : 130) < line) n = i; });
      if (n !== story.n) set(story.n = n);
    };
    new IntersectionObserver(l => l[0].isIntersecting ? (addEventListener('scroll', pick, { passive: true }), pick()) : removeEventListener('scroll', pick)).observe(story);
    pick();
  });

  // ---------- Raw frame and attention ----------
  $$('.wipe').forEach(el => {
    const input = $('input', el), move = () => el.style.setProperty('--x', input.value + '%');
    input.addEventListener('input', move);
    move();
  });
  $$('.seq').forEach(seq => {
    const rows = $$('.cells', seq).map(el => ({ el, cells: [...el.children] })), out = $('.readout', seq), truth = JSON.parse($('script', seq).textContent);
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', min: 1, max: truth.length });
    input.setAttribute('aria-label', 'Action in the procedure');
    rows[0].el.append(input);
    const tell = i => {
      const [alone, ours] = rows.map(r => r.cells[i].dataset.said);
      rows.forEach(r => r.cells.forEach((c, n) => c.classList.toggle('now', n === i)));
      input.value = i + 1;
      const result = (said, was, wrong) => said ? `${wrong} <b class="x">${said}</b>.` : was;
      out.innerHTML = `Action ${i + 1} of ${truth.length} was <b>${truth[i]}</b>.<br>${result(alone, 'Vision alone was right.', 'Vision alone said')}<br>${result(ours, 'With memory, it was right.', 'With memory, it said')}`;
      input.setAttribute('aria-valuetext', out.innerText);
    };
    input.addEventListener('input', () => tell(input.value - 1));
    const point = e => { const b = e.currentTarget.getBoundingClientRect(); tell(Math.max(0, Math.min(truth.length - 1, Math.floor((e.clientX - b.left) / b.width * truth.length)))); };
    rows.forEach(r => ['pointerdown', 'pointermove'].forEach(ev => r.el.addEventListener(ev, point)));
    tell(5);
  });
  $$('.r2').forEach(el => {
    const io = new IntersectionObserver(l => { if (l[0].isIntersecting) { el.classList.add('in'); io.disconnect(); } }, { threshold: .25 });
    io.observe(el);
  });

  // ---------- FullHouse: request, tool calls, proposal, decision ----------
  $$('.house').forEach(el => {
    const calls = $$('.run li', el), order = $('.order', el), state = $('.state', el), acts = $('.acts', el), hit = $('.hit', el), again = $('[data-again]', el);
    let timers = [];
    const start = () => {
      timers.forEach(clearTimeout); timers = [];
      $('.run', el).classList.add('live');
      state.textContent = 'Waiting for a manager. Nothing has changed yet.';
      acts.hidden = false; again.hidden = true;
      calls.forEach(c => c.classList.add('wait')); order.classList.add('wait'); hit.classList.remove('on');
      calls.forEach((c, i) => timers.push(setTimeout(() => { c.classList.remove('wait'); if (!i) hit.classList.add('on'); }, 350 + i * 420)));
      timers.push(setTimeout(() => order.classList.remove('wait'), 350 + calls.length * 420 + 250));
    };
    const decide = text => { state.textContent = text; acts.hidden = true; again.hidden = false; again.focus({ preventScroll: true }); };
    $('.yes', el).addEventListener('click', () => decide('Approved. The order, the decision and the audit record were saved in one transaction.'));
    $('.no', el).addEventListener('click', () => decide('Rejected. Stock and orders are unchanged.'));
    again.addEventListener('click', start);
    if (still) hit.classList.add('on');
    else { const io = new IntersectionObserver(l => { if (l[0].isIntersecting) { io.disconnect(); start(); } }, { threshold: .35 }); io.observe($('.run', el)); }
  });

  // ---------- Video retrieval: narrow from the whole video to 8 seconds ----------
  $$('.find').forEach(el => when(el, async () => {
    const { V, Q } = await getJSON('retrieval.json');
    const frame = $('.still', el), time = $('[data-time]', el), score = $('[data-score]', el), say = $('[data-say]', el);
    const [whole, mid, fine] = $$('.tl-track', el), range = $('.tl input', el), head = $('.tl .head', el), tabs = $$('.seg button', el);
    let q, v, timers = [];
    const seek = t => {
      const a = v.a, n = Math.min(a.n - 1, Math.max(0, Math.floor(t / a.step)));
      frame.style.backgroundPosition = `${(n % a.cols) / (a.cols - 1) * 100}% ${Math.floor(n / a.cols) / (a.rows - 1) * 100}%`;
      const best = q.top[0], inside = t >= best[0] && t < best[1];
      let w = v.f.findIndex(([s, e]) => t >= s && t < e && t < s + 4); if (w < 0) w = v.f.length - 1;
      if (inside) w = v.f.findIndex(x => x[0] === best[0]);
      frame.classList.toggle('match', inside);
      time.textContent = clock(t);
      score.textContent = `similarity ${q.s[w].toFixed(3)}`;
      range.value = t;
      range.setAttribute('aria-valuetext', `${clock(t)}, similarity ${q.s[w].toFixed(3)}${inside ? ', best match' : ''}`);
      head.style.transform = `translateX(${t / v.D * fine.clientWidth}px)`;
    };
    const load = i => {
      timers.forEach(clearTimeout); timers = [];
      q = Q[i]; v = V[q.v];
      tabs.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
      frame.style.backgroundImage = `url(${base}images/moments/frames/atlas_${q.v}.webp)`;
      frame.style.backgroundSize = `${v.a.cols * 100}% ${v.a.rows * 100}%`;
      range.max = v.D; range.step = .5;
      const bar = ([s, e], extra = '') => `<i style="left:${s / v.D * 100}%;width:calc(${(e - s) / v.D * 100}% - 2px);${extra}"></i>`;
      const top = Math.max(...q.s), low = Math.min(...q.s), best = q.top[0];
      whole.innerHTML = '<i></i>';
      mid.innerHTML = v.m.map(x => bar(x)).join('');
      // each 8 s window overlaps the next by half, so a bar is drawn over its first 4 s
      fine.innerHTML = v.f.map(([s], n) => bar([s, Math.min(s + 4, v.D)], `height:${12 + (q.s[n] - low) / (top - low) * 88}%`)).join('');
      const has = x => x[0] <= best[0] && x[1] >= best[1], target = (best[0] + best[1]) / 2;
      const stage = [
        () => { whole.firstChild.classList.add('hit'); say.textContent = `The whole video, ${clock(v.D)}.`; seek(0); },
        () => { v.m.forEach((x, n) => mid.children[n].classList.add(has(x) ? 'hit' : 'off')); say.textContent = 'The 30-second windows that hold the answer.'; seek(v.m.find(has)[0]); },
        () => { v.f.forEach((x, n) => fine.children[n].classList.add(x[0] === best[0] ? 'hit' : 'off')); say.textContent = `Best 8 seconds: ${clock(best[0])} to ${clock(best[1])}.`; seek(best[3] ?? target); },
      ];
      if (still) stage.forEach(s => s()); else stage.forEach((s, n) => timers.push(setTimeout(s, n * 650)));
    };
    range.addEventListener('input', () => { timers.forEach(clearTimeout); seek(Number(range.value)); });
    tabs.forEach((b, i) => b.addEventListener('click', () => load(i)));
    new ResizeObserver(() => q && seek(Number(range.value))).observe(fine);
    if (still) load(0); else when(el, () => load(0), '-25% 0px');
  }));

  // ---------- Runway Radar: drag the price cut ----------
  $$('.run-fig').forEach(el => when(el, async () => {
    const data = await getJSON('runway.json'), input = $('input', el), L = 44, R = 548, T = 14, B = 214;
    const x = m => L + m / 15 * (R - L), y = c => B - c / 4.4 * (B - T), pc = n => `${+(n * 100).toFixed(1)}%`;
    const line = r => [...r.cash.flatMap((c, m) => c > 0 && m < r.r ? [`${x(m).toFixed(1)} ${y(c).toFixed(1)}`] : []), `${x(r.r).toFixed(1)} ${B}`];
    const was = line(data[0]);
    const draw = () => {
      const r = data[input.value / 5], now = line(r), set = (k, s) => { $(`[data-${k}]`, el).textContent = s; };
      set('cut', `−${r.c}%`); set('price', `$20 → $${(20 * (1 - r.c / 100)).toFixed(0)}`); set('match', `−${+(r.c / 2).toFixed(1)}%`);
      set('growth', `8% → ${pc(r.g)}`); set('runway', r.r.toFixed(1)); set('end', `13.5 → ${r.r.toFixed(1)} mo`);
      set('delta', r.c ? `months of runway, ${(data[0].r - r.r).toFixed(1)} fewer than before` : 'months of runway, before the cut');
      input.setAttribute('aria-valuetext', `${r.c}% cut, ${r.r.toFixed(1)} months of runway`);
      $('.was', el).setAttribute('d', 'M' + was.join('L'));
      $('.now', el).setAttribute('d', 'M' + now.join('L'));
      $('.loss', el).setAttribute('d', 'M' + was.join('L') + 'L' + [...now].reverse().join('L') + 'Z');
      $('.end', el).setAttribute('cx', x(r.r));
    };
    input.addEventListener('input', draw);
    draw();
  }));

  // ---------- Publications ----------
  $$('[data-pubs]').forEach(bar => {
    const rows = $$('.pub'), count = $('.count'), buttons = $$('button', bar);
    const set = key => {
      let n = 0;
      rows.forEach(r => { const ok = key === 'all' || r.dataset.tags.split(' ').includes(key); r.hidden = !ok; if (ok) n++; });
      buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.key === key));
      count.textContent = key === 'all' ? `All ${rows.length} entries: papers, one abstract and one patent application.` : `Showing ${n} of ${rows.length}.`;
    };
    bar.hidden = false;
    bar.addEventListener('click', e => e.target.dataset.key && set(e.target.dataset.key));
    set('selected');
  });

  // ---------- Footer: an inchworm that moves at the gait measured in Fig. 1 ----------
  $$('.foot canvas').forEach(canvas => when(canvas, async () => {
    const d = await (crawl || getJSON('crawl.json')), ctx = canvas.getContext('2d');
    const lo = Math.min(...d.span), hi = Math.max(...d.span);
    let w = 0, visible = false, raf = 0, rear = 60, front = 0, t = 0, prev = 0, gap = 0;
    const size = () => {
      const q = Math.min(2, devicePixelRatio || 1);
      w = canvas.clientWidth; canvas.width = w * q; canvas.height = 120 * q; ctx.setTransform(q, 0, 0, q, 0, 0); draw();
    };
    const spread = s => 84 + (d.span[Math.floor(s * d.fps) % d.n] - lo) / (hi - lo) * 46;
    function draw() {
      const g = 104, ink = '#10283d', teal = '#087f73';
      ctx.clearRect(0, 0, w, 120);
      ctx.strokeStyle = '#a9b8bb'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, g + .5); ctx.lineTo(w, g + .5); ctx.stroke();
      const n = 4, cell = gap / n, tall = 20 + (130 - gap) * .2, lift = p => Math.sin(p * Math.PI) * 5, y = p => g - 26 - lift(p);
      ctx.lineWidth = 2; ctx.strokeStyle = ink; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = rear + i * cell, b = a + cell, pa = y(i / n), pb = y((i + 1) / n);
        ctx.moveTo(a, pa - tall / 2); ctx.lineTo(b, pb + tall / 2); ctx.moveTo(a, pa + tall / 2); ctx.lineTo(b, pb - tall / 2);
      }
      ctx.stroke();
      ctx.fillStyle = ink;
      for (const f of [rear, front]) { ctx.beginPath(); ctx.moveTo(f - 17, g); ctx.lineTo(f - 8, g - 11); ctx.lineTo(f + 8, g - 11); ctx.lineTo(f + 17, g); ctx.fill(); }
      ctx.fillStyle = teal; ctx.fillRect(front + 4, g - 44, 12, 12);
    }
    const tick = now => {
      if (!visible) return;
      const dt = Math.min(.05, (now - prev) / 1000); prev = now;
      t += dt;
      const next = spread(t), eased = gap + (next - gap) * Math.min(1, dt * 12);
      if (eased > gap) front = rear + eased; else rear = front - eased;   // one foot holds while the other moves
      gap = eased;
      if (rear > w + 20) { rear = -150; front = rear + gap; }
      draw();
      raf = requestAnimationFrame(tick);
    };
    gap = spread(0); front = rear + gap;
    new ResizeObserver(size).observe(canvas);
    if (!still) new IntersectionObserver(l => { visible = l[0].isIntersecting; cancelAnimationFrame(raf); if (visible) { prev = performance.now(); raf = requestAnimationFrame(tick); } }).observe(canvas);
  }));
})();
