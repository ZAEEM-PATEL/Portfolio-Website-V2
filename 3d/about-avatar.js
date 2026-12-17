// 3D Zaeem on his hoverboard beside the About photo.
// He follows the cursor with his head and body, and does a trick when clicked.
import * as THREE from './three.module.min.js';
import { RoomEnvironment } from './RoomEnvironment.js';
import { buildAvatar } from './avatar3d.js';

export function startAboutAvatar(canvas, { still = false } = {}) {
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

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.4, 6.6);
  camera.lookAt(0, 0.15, 0);

  const { group, parts } = buildAvatar();
  const rig = new THREE.Group();   // turns towards the cursor, hops during tricks
  const spin = new THREE.Group();  // rotates for tricks
  rig.add(spin); spin.add(group);
  group.position.y = -1.0;
  group.rotation.z = 0.12;
  scene.add(rig);

  const BASE_Y = 0.35;             // three-quarter view, board pointing to the right
  const headBase = parts.head.rotation.clone();
  rig.rotation.y = BASE_Y;

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(canvas);

  if (still) { renderer.render(scene, camera); return; }

  // ----- cursor following -----
  const look = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.4;
    aim.x = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.45)));
    aim.y = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.45)));
  }, { passive: true });

  // ----- tricks, taking turns -----
  const tricks = ['roll', 'kickflip', 'spin'];
  let trickIndex = 0, trick = null, trickT = 0;
  canvas.addEventListener('click', () => {
    if (trick) return;
    trick = tricks[trickIndex++ % tricks.length];
    trickT = 0;
  });

  const ease = (k) => 1 - Math.pow(1 - k, 3);
  let visible = true, running = false, last = performance.now();

  const tick = (now) => {
    if (!visible) { running = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    look.x += (aim.x - look.x) * Math.min(1, dt * 5);
    look.y += (aim.y - look.y) * Math.min(1, dt * 5);

    // gentle float on the board
    const float = Math.sin(now / 600) * 0.08;
    rig.position.y = float;

    // body turns a little, head turns more, towards the cursor
    rig.rotation.y = BASE_Y + look.x * 0.45;
    rig.rotation.x = look.y * 0.12;
    parts.head.rotation.y = headBase.y - 0.45 + look.x * 0.9;
    parts.head.rotation.x = headBase.x + look.y * 0.35;

    // trick animation
    spin.rotation.set(0, 0, 0);
    parts.board.rotation.x = 0;
    if (trick) {
      trickT += dt / 1.0;
      const k = Math.min(1, trickT);
      const hop = Math.sin(Math.PI * k) * 0.9;
      rig.position.y = float + hop;
      if (trick === 'roll') spin.rotation.x = ease(k) * Math.PI * 2;
      if (trick === 'kickflip') parts.board.rotation.x = ease(k) * Math.PI * 2;
      if (trick === 'spin') spin.rotation.y = ease(k) * Math.PI * 2;
      if (k >= 1) trick = null;
    }

    // flickering rocket flames
    parts.flames.forEach((f, i) => {
      const fl = 0.85 + Math.random() * 0.3 + Math.sin(now / 40 + i) * 0.08;
      f.scale.set(fl, 0.9 + Math.random() * 0.2, 0.9 + Math.random() * 0.2);
    });

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };

  const play = () => { if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting && !document.hidden; play(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; play(); });
  play();
}
