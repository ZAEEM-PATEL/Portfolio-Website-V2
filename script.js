(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Top bar and mobile menu ---------- */
  const topbar = document.querySelector('.topbar');
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');

  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    toggle.querySelector('.menu-label').textContent = open ? 'Close' : 'Menu';
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('open') && !e.target.closest('.topbar')) setMenu(false);
  });

  /* ---------- Scroll-linked bits: bar, active link, timeline ---------- */
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href')));
  const timeline = document.querySelector('.timeline');
  const roles = [...document.querySelectorAll('.role')];
  let ticking = false;

  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    topbar.classList.toggle('scrolled', y > 20);

    let current = -1;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * 0.4) current = i; });
    links.forEach((a, i) => a.classList.toggle('active', i === current));

    if (timeline && !reduceMotion) {
      const r = timeline.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * 0.6 - r.top) / r.height));
      timeline.style.setProperty('--progress', p.toFixed(3));
      roles.forEach((role) => {
        role.classList.toggle('lit', role.getBoundingClientRect().top + 14 < vh * 0.6);
      });
    }
  };
  if (reduceMotion) roles.forEach((r) => r.classList.add('lit'));
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- Skills: reveal cards as they arrive ---------- */
  const skillCards = document.querySelectorAll('.skill-card');
  skillCards.forEach((card) => {
    card.querySelectorAll('.pills li').forEach((li, i) => li.style.setProperty('--i', i));
  });
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('shown'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.25 });
    skillCards.forEach((card) => io.observe(card));
  } else {
    skillCards.forEach((card) => card.classList.add('shown'));
  }

  /* ---------- Education: journey bar ---------- */
  const journey = document.querySelector('.journey');
  if (journey) {
    if ('IntersectionObserver' in window && !reduceMotion) {
      const jio = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) { journey.classList.add('shown'); jio.disconnect(); }
      }, { threshold: 0.4 });
      jio.observe(journey);
    } else {
      journey.classList.add('shown');
    }
  }

  /* ---------- Background: drifting AI network ---------- */
  const net = document.querySelector('.net-bg');
  const nctx = net && net.getContext && net.getContext('2d');
  if (nctx) {
    const heroEl = document.querySelector('.hero');
    const mouse = { x: -9999, y: -9999, on: false };
    let nodes = [];
    let nw = 0, nh = 0, ndpr = 1, netRunning = true;
    const LINK = 135;
    const REACH = 180;

    const sizeNet = () => {
      ndpr = Math.min(window.devicePixelRatio || 1, 2);
      nw = window.innerWidth;
      nh = window.innerHeight;
      net.width = nw * ndpr;
      net.height = nh * ndpr;
      nctx.setTransform(ndpr, 0, 0, ndpr, 0, 0);
      const target = Math.round(Math.min(nw < 720 ? 42 : 95, (nw * nh) / 13000));
      while (nodes.length < target) {
        const speed = 0.12 + Math.random() * 0.2;
        const angle = Math.random() * Math.PI * 2;
        nodes.push({
          x: Math.random() * nw,
          y: Math.random() * nh,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.2 + Math.random() * 1.3
        });
      }
      nodes.length = target;
    };

    const drawNet = (move) => {
      nctx.clearRect(0, 0, nw, nh);
      for (const n of nodes) {
        if (move) {
          // Drift, with a gentle pull towards the cursor
          if (mouse.on) {
            const dx = mouse.x - n.x, dy = mouse.y - n.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < REACH * REACH && d2 > 400) { n.x += dx * 0.0025; n.y += dy * 0.0025; }
          }
          n.x += n.vx; n.y += n.vy;
          if (n.x < -20) n.x = nw + 20; else if (n.x > nw + 20) n.x = -20;
          if (n.y < -20) n.y = nh + 20; else if (n.y > nh + 20) n.y = -20;
        }
      }
      nctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            const alpha = (1 - Math.sqrt(d2) / LINK) * 0.22;
            nctx.strokeStyle = `rgba(59,130,246,${alpha.toFixed(3)})`;
            nctx.beginPath(); nctx.moveTo(a.x, a.y); nctx.lineTo(b.x, b.y); nctx.stroke();
          }
        }
        if (mouse.on) {
          const dx = a.x - mouse.x, dy = a.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < REACH * REACH) {
            const alpha = (1 - Math.sqrt(d2) / REACH) * 0.4;
            nctx.strokeStyle = `rgba(37,99,235,${alpha.toFixed(3)})`;
            nctx.beginPath(); nctx.moveTo(a.x, a.y); nctx.lineTo(mouse.x, mouse.y); nctx.stroke();
          }
        }
      }
      nctx.fillStyle = 'rgba(59,130,246,0.45)';
      nctx.beginPath();
      for (const n of nodes) { nctx.moveTo(n.x + n.r, n.y); nctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); }
      nctx.fill();
    };

    const netTick = () => {
      if (!netRunning) return;
      // Skip work while the blue hero still fills the whole screen
      const heroCovers = heroEl && heroEl.getBoundingClientRect().bottom >= nh;
      if (!heroCovers) drawNet(true);
      requestAnimationFrame(netTick);
    };

    sizeNet();
    if (reduceMotion) {
      drawNet(false);
    } else {
      window.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; }, { passive: true });
      window.addEventListener('pointerdown', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; }, { passive: true });
      window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') mouse.on = false; }, { passive: true });
      document.addEventListener('pointerleave', () => { mouse.on = false; });
      document.addEventListener('visibilitychange', () => {
        netRunning = !document.hidden;
        if (netRunning) requestAnimationFrame(netTick);
      });
      requestAnimationFrame(netTick);
    }

    let netResize;
    window.addEventListener('resize', () => {
      clearTimeout(netResize);
      netResize = setTimeout(() => { sizeNet(); if (reduceMotion) drawNet(false); }, 150);
    });
  }

  /* ---------- Hero: name built from particles ---------- */
  const hero = document.querySelector('.hero');
  const stage = document.querySelector('.name-stage');
  const heading = document.querySelector('.hero-name');
  const canvas = document.querySelector('.name-canvas');
  const ctx = canvas.getContext && canvas.getContext('2d');

  const startHero = () => requestAnimationFrame(() => hero.classList.add('ready'));

  if (!ctx || reduceMotion) { startHero(); return; }

  let particles = [];
  let w = 0, h = 0, dpr = 1;
  let running = false, visible = true, frame = 0;
  const pointer = { x: -9999, y: -9999, active: false };

  const build = () => {
    // Measure the real heading so the particles land exactly where the text would be
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const box = heading.getBoundingClientRect();
    w = Math.round(box.width);
    h = Math.round(box.height);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Draw the heading text off-screen, line by line, then sample its pixels
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    const o = off.getContext('2d');
    const cs = getComputedStyle(heading);
    o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    o.textBaseline = 'alphabetic';
    if ('letterSpacing' in o) o.letterSpacing = cs.letterSpacing;
    o.fillStyle = '#fff';
    const range = document.createRange();
    heading.querySelectorAll('span').forEach((span) => {
      range.selectNodeContents(span);
      const r = range.getBoundingClientRect();
      const m = o.measureText(span.textContent);
      const x = r.left - box.left;
      const ascent = m.fontBoundingBoxAscent || m.actualBoundingBoxAscent;
      const descent = m.fontBoundingBoxDescent || m.actualBoundingBoxDescent;
      const y = r.top - box.top + (r.height - (ascent + descent)) / 2 + ascent;
      o.fillText(span.textContent, x, y);
    });

    const data = o.getImageData(0, 0, w, h).data;
    const area = w * h;
    const gap = Math.max(3, Math.round(Math.sqrt(area / (w < 600 ? 2600 : 4200))));
    const old = particles;
    particles = [];
    for (let y = 0; y < h; y += gap) {
      for (let x = 0; x < w; x += gap) {
        if (data[(y * w + x) * 4 + 3] > 140) {
          const prev = old[particles.length];
          particles.push({
            hx: x, hy: y,
            x: prev ? prev.x : Math.random() * w,
            y: prev ? prev.y : h + Math.random() * h * 0.6,
            vx: 0, vy: 0,
            r: gap * 0.42,
            t: x / w,
            delay: prev ? 0 : Math.random() * 0.5 + (x / w) * 0.5
          });
        }
      }
    }
  };

  const lerp = (a, b, t) => Math.round(a + (b - a) * t);
  const colorAt = (t) => `rgb(${lerp(255, 219, t)},${lerp(255, 234, t)},${lerp(255, 254, t)})`;
  const palette = Array.from({ length: 24 }, (_, i) => colorAt(i / 23));

  const tick = () => {
    if (!running) return;
    frame++;
    const time = frame / 60;
    ctx.clearRect(0, 0, w, h);
    const radius = Math.max(70, w * 0.09);
    const r2 = radius * radius;
    const buckets = palette.map(() => []);

    for (const p of particles) {
      if (time > p.delay) {
        let ax = (p.hx - p.x) * 0.06;
        let ay = (p.hy - p.y) * 0.06;
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < r2) {
            const f = (1 - d2 / r2) * 7;
            const d = Math.sqrt(d2) || 1;
            ax += (dx / d) * f;
            ay += (dy / d) * f;
          }
        }
        p.vx = (p.vx + ax) * 0.8;
        p.vy = (p.vy + ay) * 0.8;
        p.x += p.vx;
        p.y += p.vy;
      }
      buckets[Math.min(23, Math.floor(p.t * 24))].push(p);
    }

    buckets.forEach((list, i) => {
      if (!list.length) return;
      ctx.fillStyle = palette[i];
      ctx.beginPath();
      for (const p of list) {
        ctx.moveTo(p.x + p.r, p.y);
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      }
      ctx.fill();
    });

    requestAnimationFrame(tick);
  };

  const play = () => { if (!running && visible) { running = true; requestAnimationFrame(tick); } };
  const pause = () => { running = false; };

  const setPointer = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.active = true;
  };
  canvas.addEventListener('pointermove', setPointer);
  canvas.addEventListener('pointerdown', setPointer);
  canvas.addEventListener('pointerleave', () => { pointer.active = false; });
  canvas.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') pointer.active = false; });
  canvas.addEventListener('pointercancel', () => { pointer.active = false; });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible ? play() : pause();
  }).observe(stage);

  let resizeTimer;
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return; // ignore mobile address-bar height changes
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 150);
  });

  const fontReady = document.fonts && document.fonts.load
    ? Promise.race([
        document.fonts.load(`800 100px "Bricolage Grotesque"`),
        new Promise((res) => setTimeout(res, 1500))
      ])
    : Promise.resolve();

  fontReady.then(() => {
    document.documentElement.classList.add('particles-on');
    build();
    play();
    startHero();
  });
})();
