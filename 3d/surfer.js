// Flies a 3D Zaeem on a rocket hoverboard across the white sections every so often.
import * as THREE from './three.module.min.js';
import { RoomEnvironment } from './RoomEnvironment.js';
import { buildAvatar } from './avatar3d.js';

export function startSurfer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdbeafe, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(3, 5, 4); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x93c5fd, 1.5); rim.position.set(-4, 2, -3); scene.add(rim);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  camera.position.set(0, 0, 40);

  const { group, parts } = buildAvatar();
  const rig = new THREE.Group();   // moves across the screen
  const roll = new THREE.Group();  // barrel rolls on click
  rig.add(roll); roll.add(group);
  group.position.y = -1.1;         // centre the model on the rig
  group.rotation.z = 0.14;         // board nose tilted up
  scene.add(rig);
  rig.visible = false;

  const armRest = parts.armR.rotation.z;
  const hero = document.querySelector('.hero');
  const footer = document.querySelector('.footer');
  const pointer = { x: -9999, y: -9999 };
  let W = 0, H = 0, unitsPerPx = 1, small = false;
  let flight = null, nextAt = 0, armed = false, running = true, rollT = -1, waveT = 0;

  const resize = () => {
    W = window.innerWidth; H = window.innerHeight;
    small = W < 720;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    const visibleH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    unitsPerPx = visibleH / H;
    const heightPx = small ? 95 : 150;      // on-screen size of the avatar
    rig.scale.setScalar((heightPx * unitsPerPx) / 2.4);
  };
  resize();
  window.addEventListener('resize', resize);

  const toWorld = (px, py) => new THREE.Vector3((px - W / 2) * unitsPerPx, (H / 2 - py) * unitsPerPx, 0);
  const whiteArea = () => {
    const heroBottom = hero ? hero.getBoundingClientRect().bottom : 0;
    const footTop = footer ? footer.getBoundingClientRect().top : H;
    return heroBottom < H * 0.3 && footTop > H * 0.7;
  };

  const launch = (now) => {
    const ltr = Math.random() < 0.5;
    const margin = small ? 120 : 220;
    const y = H * (0.28 + Math.random() * 0.44);
    flight = {
      start: now,
      dur: (small ? 5200 : 6500) + Math.random() * 1500,
      from: { x: ltr ? -margin : W + margin, y: y + (Math.random() - 0.5) * 80 },
      to: { x: ltr ? W + margin : -margin, y: y + (Math.random() - 0.5) * 120 },
      dir: ltr ? 1 : -1,
      arc: (Math.random() - 0.5) * H * 0.18,
      phase: Math.random() * 6
    };
    rig.visible = true;
  };

  const schedule = (now, first) => {
    const base = small ? 30000 : 20000;
    nextAt = now + (first ? 1500 : base + Math.random() * 10000);
  };

  window.addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.x = pointer.y = -9999; });
  window.addEventListener('click', (e) => {
    if (!flight || e.target.closest('a, button')) return;
    const p = rig.userData.screen;
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < (small ? 60 : 90) && rollT < 0) rollT = 0;
  });

  let last = performance.now();
  const tick = (now) => {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const white = whiteArea();

    if (!flight) {
      if (white && !armed) { armed = true; schedule(now, true); }
      if (armed && white && now >= nextAt) launch(now);
    }

    if (flight) {
      let t = (now - flight.start) / flight.dur;
      if (t >= 1) {
        flight = null; rig.visible = false; rollT = -1;
        renderer.clear();
        schedule(now, false);
      } else {
        // ease in and out a little, with a gentle arc and bob
        const e = t < 0.5 ? 2 * t * t * 0.6 + t * 0.4 : 1 - (2 * (1 - t) * (1 - t) * 0.6 + (1 - t) * 0.4);
        const x = flight.from.x + (flight.to.x - flight.from.x) * e;
        const bob = Math.sin(now / 380 + flight.phase) * 10;
        const y = flight.from.y + (flight.to.y - flight.from.y) * e - Math.sin(Math.PI * t) * flight.arc + bob;
        rig.position.copy(toWorld(x, y));
        rig.userData.screen = { x, y };

        // face the direction of travel, bank with the bob, lean back as it slows
        const vy = Math.cos(now / 380 + flight.phase);
        rig.rotation.y = flight.dir > 0 ? 0.45 : Math.PI - 0.45;
        rig.rotation.z = 0.08 * vy;
        rig.rotation.x = 0.06 * vy;

        // wave when the cursor is close
        const near = Math.hypot(pointer.x - x, pointer.y - y) < (small ? 70 : 110);
        waveT = near ? waveT + dt : 0;
        parts.armR.rotation.z = near ? armRest + 1.1 + Math.sin(waveT * 14) * 0.35 : armRest;

        // barrel roll on click
        if (rollT >= 0) {
          rollT += dt / 0.9;
          const k = Math.min(1, rollT);
          roll.rotation.x = (1 - Math.pow(1 - k, 3)) * Math.PI * 2;
          if (rollT >= 1) { rollT = -1; roll.rotation.x = 0; }
        }

        // flickering rocket flames
        parts.flames.forEach((f, i) => {
          const fl = 0.85 + Math.random() * 0.3 + Math.sin(now / 40 + i) * 0.08;
          f.scale.set(fl, 0.9 + Math.random() * 0.2, 0.9 + Math.random() * 0.2);
        });
        renderer.render(scene, camera);
      }
    }
    requestAnimationFrame(tick);
  };

  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) { last = performance.now(); requestAnimationFrame(tick); }
  });
  requestAnimationFrame(tick);

  // exposed for testing previews
  return { launchNow: () => launch(performance.now()) };
}
