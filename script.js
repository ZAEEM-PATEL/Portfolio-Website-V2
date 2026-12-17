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

  /* ---------- Background: tiny AI agents at work ----------
     Wide screens: a lane in each side margin (inbox at the top, AI processor in the middle, done tray at the bottom).
     Narrow screens: one lane along the bottom of the screen.
     Agents carry documents inbox → processor, wait for the result, then take it to the done tray. */
  const world = document.querySelector('.agents-bg');
  const wctx = world && world.getContext && world.getContext('2d');
  if (wctx) {
    const heroEl = document.querySelector('.hero');
    const footerEl = document.querySelector('.footer');
    const C = {
      blue: '#3b82f6', light: '#60a5fa', pale: '#bfdbfe', dark: '#1e3a8a',
      gold: '#f59e0b', green: '#10b981', muted: '#94a3b8'
    };
    const ptr = { x: -9999, y: -9999 };
    let lanes = [], agents = [], ww = 0, wh = 0, wdpr = 1, mode = 'side';
    let alpha = 0, last = performance.now(), worldRunning = true, S = 1;

    const rr = (x, y, w, h, r) => {
      wctx.beginPath();
      wctx.moveTo(x + r, y);
      wctx.arcTo(x + w, y, x + w, y + h, r);
      wctx.arcTo(x + w, y + h, x, y + h, r);
      wctx.arcTo(x, y + h, x, y, r);
      wctx.arcTo(x, y, x + w, y, r);
      wctx.closePath();
    };

    const makeLane = (x0, y0, x1, y1) => {
      const len = Math.hypot(x1 - x0, y1 - y0);
      return {
        x0, y0, x1, y1, len,
        vertical: Math.abs(x1 - x0) < 1,
        st: { inbox: len * 0.08, proc: len * 0.5, out: len * 0.92 },
        inbox: 3, refill: 0, outbox: 0,
        queue: [], busy: 0, spin: 0, glow: 0
      };
    };
    const at = (lane, s) => {
      const t = Math.max(0, Math.min(1, s / lane.len));
      return { x: lane.x0 + (lane.x1 - lane.x0) * t, y: lane.y0 + (lane.y1 - lane.y0) * t };
    };

    const layout = () => {
      wdpr = Math.min(window.devicePixelRatio || 1, 2);
      ww = window.innerWidth; wh = window.innerHeight;
      world.width = ww * wdpr; world.height = wh * wdpr;
      wctx.setTransform(wdpr, 0, 0, wdpr, 0, 0);
      const gutter = (ww - 1120) / 2;
      const newMode = gutter >= 110 ? 'side' : 'strip';
      const old = lanes;
      if (newMode === 'side') {
        const gx = gutter / 2;
        lanes = [makeLane(gx, 120, gx, wh - 40), makeLane(ww - gx, 120, ww - gx, wh - 40)];
      } else {
        lanes = [makeLane(28, wh - 12, ww - 28, wh - 12)];
      }
      document.documentElement.classList.toggle('agents-strip', newMode === 'strip');
      if (newMode !== mode || old.length !== lanes.length) agents = [];
      else agents.forEach((a) => { a.lane = lanes[a.laneIndex]; a.s = Math.min(a.s, a.lane.len); });
      mode = newMode;
      S = mode === 'side' ? 1.5 : 1.25;
    };

    const spawn = (laneIndex) => {
      const lane = lanes[laneIndex];
      const fromEnd = Math.random() < 0.5;
      agents.push({
        laneIndex, lane,
        s: fromEnd ? lane.len + 30 : -30,
        speed: 26 + Math.random() * 20,
        task: 'inbox', carry: null, pause: 0,
        offset: (agents.filter((a) => a.laneIndex === laneIndex).length % 3 - 1) * 16,
        phase: Math.random() * 6, wave: 0, look: { x: 0, y: 0 }, dir: 1, stopped: false
      });
    };

    // More agents arrive the further down the page you scroll
    const wanted = () => {
      const max = mode === 'side' ? 3 : (ww < 500 ? 2 : 3);
      const doc = document.documentElement;
      const progress = window.scrollY / Math.max(1, doc.scrollHeight - wh);
      return Math.min(max, 1 + Math.floor(progress * max * 1.2));
    };

    const update = (dt) => {
      const target = wanted();
      lanes.forEach((lane, li) => {
        const count = agents.filter((a) => a.laneIndex === li).length;
        if (count < target) spawn(li);
        // inbox refills, processor works through its queue
        if (lane.inbox < 3 && (lane.refill += dt) > 1.8) { lane.inbox++; lane.refill = 0; }
        lane.spin += dt * (lane.queue.length ? 6 : 0.8);
        lane.glow = Math.max(0, lane.glow - dt * 1.5);
        if (lane.queue.length) {
          lane.busy += dt;
          if (lane.busy > 1.4) { lane.busy = 0; const a = lane.queue.shift(); a.carry = 'done'; a.task = 'out'; lane.glow = 1; }
        }
      });

      for (const a of agents) {
        const lane = a.lane;
        a.phase += dt * 9;
        if (a.wave > 0) a.wave -= dt;
        const p = at(lane, a.s);
        const near = Math.hypot(ptr.x - p.x, ptr.y - (p.y - 16 * S)) < 100;
        a.stopped = near || a.wave > 0;
        const lx = near ? Math.max(-1, Math.min(1, (ptr.x - p.x) / 40)) : (lane.vertical ? 0 : a.dir);
        const ly = near ? Math.max(-1, Math.min(1, (ptr.y - (p.y - 20)) / 40)) : (lane.vertical ? a.dir * 0.6 : 0);
        a.look.x += (lx - a.look.x) * Math.min(1, dt * 8);
        a.look.y += (ly - a.look.y) * Math.min(1, dt * 8);
        if (a.stopped) continue;
        if (a.pause > 0) { a.pause -= dt; continue; }
        if (a.task === 'waiting') continue;

        const goal = (a.task === 'inbox' ? lane.st.inbox : a.task === 'proc' ? lane.st.proc : lane.st.out) + a.offset;
        const d = goal - a.s;
        if (Math.abs(d) > 1.5) {
          a.dir = Math.sign(d);
          // Don't walk into the agent ahead going the same way; queue behind it instead
          const blocked = agents.some((b) => b !== a && b.lane === lane && b.dir === a.dir &&
            (b.s - a.s) * a.dir > 0 && (b.s - a.s) * a.dir < 18 * S && Math.abs(d) > 18 * S);
          if (blocked) { a.walking = false; continue; }
          a.s += a.dir * Math.min(Math.abs(d), a.speed * dt);
          a.walking = true;
          continue;
        }
        a.walking = false;
        if (a.task === 'inbox') {
          if (lane.inbox > 0) { lane.inbox--; a.carry = 'raw'; a.task = 'proc'; a.pause = 0.4; }
        } else if (a.task === 'proc') {
          a.carry = null; a.task = 'waiting'; lane.queue.push(a); a.pause = 0.2;
        } else if (a.task === 'out') {
          a.carry = null; lane.outbox = (lane.outbox % 4) + 1; a.task = 'inbox'; a.pause = 0.5;
        }
      }
    };

    const drawDoc = (x, y, done) => {
      wctx.fillStyle = '#fff';
      wctx.strokeStyle = done ? C.green : C.light;
      wctx.lineWidth = 1.2;
      rr(x - 5, y - 6, 10, 12, 1.5); wctx.fill(); wctx.stroke();
      if (done) {
        wctx.strokeStyle = C.green; wctx.lineWidth = 1.6;
        wctx.beginPath(); wctx.moveTo(x - 2.5, y); wctx.lineTo(x - 0.5, y + 2); wctx.lineTo(x + 3, y - 2.5); wctx.stroke();
      } else {
        wctx.strokeStyle = C.pale; wctx.lineWidth = 1;
        for (let i = -3; i <= 3; i += 3) { wctx.beginPath(); wctx.moveTo(x - 3, y + i); wctx.lineTo(x + 3, y + i); wctx.stroke(); }
      }
    };

    const label = (text, x, y) => {
      wctx.fillStyle = C.muted;
      wctx.font = '600 9px "IBM Plex Sans", system-ui, sans-serif';
      wctx.textAlign = 'center';
      wctx.fillText(text, x, y);
    };

    const drawStations = (lane, now) => {
      // dashed track
      wctx.save();
      wctx.setLineDash([3, 6]);
      wctx.strokeStyle = 'rgba(59,130,246,0.22)';
      wctx.lineWidth = 1.5;
      wctx.beginPath(); wctx.moveTo(lane.x0, lane.y0); wctx.lineTo(lane.x1, lane.y1); wctx.stroke();
      wctx.restore();
      const side = lane.vertical ? 36 : 0;

      const zoom = (x, y) => { wctx.restore(); wctx.save(); wctx.translate(x, y); wctx.scale(S, S); wctx.translate(-x, -y); };
      wctx.save();
      // inbox: a tray with waiting documents
      let p = at(lane, lane.st.inbox);
      let bx = p.x + (lane.vertical ? side : 0), by = p.y;
      zoom(bx, by);
      wctx.strokeStyle = C.light; wctx.lineWidth = 1.5;
      wctx.beginPath(); wctx.moveTo(bx - 12, by - 6); wctx.lineTo(bx - 12, by); wctx.lineTo(bx + 12, by); wctx.lineTo(bx + 12, by - 6); wctx.stroke();
      for (let i = 0; i < lane.inbox; i++) drawDoc(bx - 4 + i * 4, by - 8 - i * 3, false);
      if (lane.vertical) label('inbox', bx, by + 14);

      // processor: a chip that spins up while working
      p = at(lane, lane.st.proc);
      bx = p.x + (lane.vertical ? side + 2 : 0); by = p.y - (lane.vertical ? 0 : 8);
      zoom(bx, by);
      const busy = lane.queue.length > 0;
      if (busy || lane.glow > 0) {
        wctx.fillStyle = `rgba(59,130,246,${0.12 + 0.1 * Math.sin(now / 150) + lane.glow * 0.2})`;
        wctx.beginPath(); wctx.arc(bx, by - 10, 22, 0, Math.PI * 2); wctx.fill();
      }
      const g = wctx.createLinearGradient(bx - 12, by - 22, bx + 12, by + 2);
      g.addColorStop(0, C.light); g.addColorStop(1, C.blue);
      wctx.fillStyle = g; rr(bx - 12, by - 22, 24, 24, 6); wctx.fill();
      wctx.strokeStyle = '#fff'; wctx.lineWidth = 2;
      wctx.beginPath(); wctx.arc(bx, by - 10, 6.5, lane.spin, lane.spin + Math.PI * 1.3); wctx.stroke();
      wctx.fillStyle = '#fff'; wctx.beginPath(); wctx.arc(bx, by - 10, 2, 0, Math.PI * 2); wctx.fill();
      if (lane.vertical) label('AI', bx, by + 14);

      // done tray: finished documents pile up
      p = at(lane, lane.st.out);
      bx = p.x + (lane.vertical ? side : 0); by = p.y;
      zoom(bx, by);
      wctx.strokeStyle = C.green; wctx.lineWidth = 1.5;
      wctx.beginPath(); wctx.moveTo(bx - 12, by - 6); wctx.lineTo(bx - 12, by); wctx.lineTo(bx + 12, by); wctx.lineTo(bx + 12, by - 6); wctx.stroke();
      for (let i = 0; i < lane.outbox; i++) drawDoc(bx - 4 + (i % 3) * 4, by - 8 - i * 3, true);
      if (lane.vertical) label('done', bx, by + 14);
      wctx.restore();
    };

    const drawAgent = (a, now) => {
      const p = at(a.lane, a.s);
      wctx.save();
      wctx.translate(p.x, p.y); wctx.scale(S, S); wctx.translate(-p.x, -p.y);
      const walk = a.walking && !a.stopped && a.pause <= 0;
      const bob = walk ? Math.abs(Math.sin(a.phase)) * 1.6 : Math.sin(now / 400 + a.phase) * 0.5;
      const x = p.x - (a.lane.vertical ? 4 : 0), y = p.y - bob;
      // shadow
      wctx.fillStyle = 'rgba(30,58,138,0.12)';
      wctx.beginPath(); wctx.ellipse(p.x - (a.lane.vertical ? 4 : 0), p.y + 1, 7, 2, 0, 0, Math.PI * 2); wctx.fill();
      // legs
      const step = walk ? Math.sin(a.phase) * 2 : 0;
      wctx.fillStyle = C.dark;
      rr(x - 4, y - 5 + Math.max(0, step), 3, 5 - Math.max(0, step), 1); wctx.fill();
      rr(x + 1, y - 5 + Math.max(0, -step), 3, 5 - Math.max(0, -step), 1); wctx.fill();
      // body
      wctx.fillStyle = C.light; rr(x - 6, y - 14, 12, 9, 3); wctx.fill();
      // arms
      wctx.strokeStyle = C.blue; wctx.lineWidth = 2; wctx.lineCap = 'round';
      const waveAngle = a.wave > 0 ? Math.sin(now / 70) * 0.6 : 0;
      wctx.beginPath();
      if (a.carry) {
        wctx.moveTo(x - 6, y - 12); wctx.lineTo(x - 6, y - 26);
        wctx.moveTo(x + 6, y - 12); wctx.lineTo(x + 6, y - 26);
      } else {
        wctx.moveTo(x - 6, y - 12); wctx.lineTo(x - 8, y - 7 + step * 0.5);
        if (a.wave > 0) { wctx.moveTo(x + 6, y - 12); wctx.lineTo(x + 6 + Math.sin(waveAngle) * 7, y - 12 - Math.cos(waveAngle) * 7); }
        else { wctx.moveTo(x + 6, y - 12); wctx.lineTo(x + 8, y - 7 - step * 0.5); }
      }
      wctx.stroke();
      // head and visor
      wctx.fillStyle = C.blue; rr(x - 8, y - 26, 16, 12, 4); wctx.fill();
      wctx.fillStyle = '#fff'; rr(x - 6, y - 23.5, 12, 6.5, 3); wctx.fill();
      wctx.fillStyle = C.dark;
      const ex = a.look.x * 1.6, ey = a.look.y * 1.1;
      wctx.beginPath(); wctx.arc(x - 2.6 + ex, y - 20.2 + ey, 1.3, 0, Math.PI * 2); wctx.arc(x + 2.6 + ex, y - 20.2 + ey, 1.3, 0, Math.PI * 2); wctx.fill();
      // antenna with a glowing tip
      wctx.strokeStyle = C.blue; wctx.lineWidth = 1.2;
      wctx.beginPath(); wctx.moveTo(x, y - 26); wctx.lineTo(x, y - 30); wctx.stroke();
      wctx.fillStyle = C.gold; wctx.globalAlpha = 0.6 + 0.4 * Math.sin(now / 300 + a.phase);
      wctx.beginPath(); wctx.arc(x, y - 31, 1.8, 0, Math.PI * 2); wctx.fill();
      wctx.globalAlpha = 1;
      if (a.carry) drawDoc(x, y - 33, a.carry === 'done');
      // speech bubble when clicked
      if (a.wave > 0) {
        const bx = x + 14, by = y - 40;
        wctx.fillStyle = '#fff'; wctx.strokeStyle = C.pale; wctx.lineWidth = 1;
        rr(bx - 2, by - 10, 26, 15, 6); wctx.fill(); wctx.stroke();
        wctx.fillStyle = C.blue; wctx.font = '700 10px "IBM Plex Sans", system-ui, sans-serif';
        wctx.textAlign = 'center'; wctx.fillText('hi!', bx + 11, by + 1);
      }
      wctx.restore();
    };

    const visibleAmount = () => {
      // Hidden while the blue hero or footer covers the margins
      const heroBottom = heroEl ? heroEl.getBoundingClientRect().bottom : 0;
      const footTop = footerEl ? footerEl.getBoundingClientRect().top : wh;
      return heroBottom < wh * 0.35 && footTop > wh * 0.6 ? 1 : 0;
    };

    const draw = (now) => {
      wctx.clearRect(0, 0, ww, wh);
      if (alpha <= 0.01) return;
      wctx.globalAlpha = alpha;
      if (mode === 'strip') {
        const g = wctx.createLinearGradient(0, wh - 64, 0, wh);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.45, 'rgba(255,255,255,0.92)'); g.addColorStop(1, '#fff');
        wctx.fillStyle = g; wctx.fillRect(0, wh - 64, ww, 64);
      }
      lanes.forEach((l) => drawStations(l, now));
      agents.forEach((a) => drawAgent(a, now));
      wctx.globalAlpha = 1;
    };

    const loop = (now) => {
      if (!worldRunning) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const target = visibleAmount();
      alpha += (target - alpha) * Math.min(1, dt * 4);
      if (target > 0 || alpha > 0.01) update(dt);
      draw(now);
      requestAnimationFrame(loop);
    };

    layout();

    window.addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', () => { ptr.x = ptr.y = -9999; });
    window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') ptr.x = ptr.y = -9999; }, { passive: true });
    window.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return;
      for (const a of agents) {
        const p = at(a.lane, a.s);
        if (Math.hypot(e.clientX - p.x, e.clientY - (p.y - 16 * S)) < 18 * S) { a.wave = 1.4; break; }
      }
    });

    if (reduceMotion) {
      // A still scene: one agent standing by each processor
      lanes.forEach((l, i) => { spawn(i); const a = agents[agents.length - 1]; a.s = l.st.proc - 30; a.task = 'waiting'; });
      const still = () => { alpha = visibleAmount(); draw(performance.now()); };
      window.addEventListener('scroll', still, { passive: true });
      still();
    } else {
      document.addEventListener('visibilitychange', () => {
        worldRunning = !document.hidden;
        if (worldRunning) { last = performance.now(); requestAnimationFrame(loop); }
      });
      requestAnimationFrame(loop);
    }

    let worldResize;
    window.addEventListener('resize', () => {
      clearTimeout(worldResize);
      worldResize = setTimeout(layout, 150);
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
