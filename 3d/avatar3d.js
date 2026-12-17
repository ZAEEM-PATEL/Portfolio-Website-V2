// Builds a stylised 3D Zaeem on a silver hoverboard. Returns { group, parts }.
import * as THREE from './three.module.min.js';

export function buildAvatar() {
  const group = new THREE.Group();
  const parts = {};

  // ---------- materials ----------
  const skin = new THREE.MeshStandardMaterial({ color: 0x9c6140, roughness: 0.55 });
  const skinDark = new THREE.MeshStandardMaterial({ color: 0x945a3a, roughness: 0.6 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x2a1d16, roughness: 0.7 });
  const trousers = new THREE.MeshStandardMaterial({ color: 0x151b28, roughness: 0.75 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0x0a0d14, roughness: 0.35, metalness: 0.2 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14100d, roughness: 0.4 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });

  // checked blazer fabric, drawn on a small canvas
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#2b3240'; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = 'rgba(190,200,215,0.32)'; x.lineWidth = 2;
  for (let i = 0; i <= 128; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5, 4); tex.colorSpace = THREE.SRGBColorSpace;
  const blazer = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
  const lapel = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.7 });

  const metal = new THREE.MeshStandardMaterial({ color: 0xd7dde5, metalness: 1, roughness: 0.22 });
  const metalDark = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.35 });
  const glowBlue = new THREE.MeshBasicMaterial({ color: 0x60a5fa });
  const stripBlue = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 1.4 });

  const add = (parent, geo, mat, pos, rot, scale) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  // a capsule between two points
  const limb = (parent, a, b, r, mat) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 16), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    parent.add(m);
    return m;
  };

  // ---------- hoverboard ----------
  const board = new THREE.Group();
  group.add(board);
  add(board, new THREE.CapsuleGeometry(0.32, 2.3, 8, 24), metal, [0, 0, 0], [0, 0, Math.PI / 2], [0.3, 1, 1.3]);
  add(board, new THREE.CapsuleGeometry(0.025, 2.3, 4, 8), stripBlue, [0, 0, 0.405], [0, 0, Math.PI / 2]);
  add(board, new THREE.CapsuleGeometry(0.025, 2.3, 4, 8), stripBlue, [0, 0, -0.405], [0, 0, Math.PI / 2]);
  [-0.85, 0.85].forEach((px) => {
    add(board, new THREE.CylinderGeometry(0.16, 0.2, 0.12, 24), metalDark, [px, -0.14, 0]);
    add(board, new THREE.CylinderGeometry(0.13, 0.13, 0.02, 24), glowBlue, [px, -0.21, 0]);
  });
  const nose = add(board, new THREE.SphereGeometry(0.05, 16, 16), glowBlue, [1.42, 0, 0]);
  parts.board = board;

  // thruster glow and trail (soft, additive)
  const glowTex = (() => {
    const g = document.createElement('canvas'); g.width = g.height = 64;
    const gx = g.getContext('2d');
    const rg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(96,165,250,1)'); rg.addColorStop(1, 'rgba(96,165,250,0)');
    gx.fillStyle = rg; gx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(g);
  })();
  const glowMat = new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  [-0.85, 0.85].forEach((px) => { const s = new THREE.Sprite(glowMat); s.position.set(px, -0.32, 0); s.scale.set(1.1, 0.7, 1); board.add(s); });
  // rocket boosters on the tail, with flickering flames
  const rocketBody = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.9, roughness: 0.25 });
  const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.4 });
  const flameOuter = new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
  const flameInner = new THREE.MeshBasicMaterial({ color: 0xfff7d6, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const flameGlow = new THREE.SpriteMaterial({ map: glowTex, color: 0xfb923c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const flames = [];
  [0.2, -0.2].forEach((rz) => {
    const rocket = new THREE.Group();
    rocket.position.set(-1.12, 0.12, rz);
    board.add(rocket);
    add(rocket, new THREE.CapsuleGeometry(0.11, 0.42, 8, 20), rocketBody, [0, 0, 0], [0, 0, Math.PI / 2]);
    add(rocket, new THREE.CylinderGeometry(0.115, 0.115, 0.05, 20), stripBlue, [0.08, 0, 0], [0, 0, Math.PI / 2]);
    add(rocket, new THREE.ConeGeometry(0.06, 0.14, 4), stripBlue, [0.0, 0.14, 0], [0, 0, 0.6]);
    add(rocket, new THREE.CylinderGeometry(0.1, 0.075, 0.12, 20), nozzleMat, [-0.36, 0, 0], [0, 0, Math.PI / 2]);
    const flame = new THREE.Group();
    flame.position.set(-0.42, 0, 0);
    rocket.add(flame);
    add(flame, new THREE.ConeGeometry(0.11, 1.05, 20, 1, true), flameOuter, [-0.52, 0, 0], [0, 0, Math.PI / 2]);
    add(flame, new THREE.ConeGeometry(0.06, 0.55, 16, 1, true), flameInner, [-0.27, 0, 0], [0, 0, Math.PI / 2]);
    const g = new THREE.Sprite(flameGlow); g.position.set(-0.25, 0, 0); g.scale.set(1.0, 0.6, 1); flame.add(g);
    flames.push(flame);
  });
  parts.flames = flames;
  const trail = flames[0];
  parts.trail = trail;

  // ---------- body (stands on the board, faces the viewer, turned slightly towards travel) ----------
  const body = new THREE.Group();
  body.position.y = 0.1;
  group.add(body);
  parts.body = body;

  // legs: deep surf crouch, front knee driving forward, back leg stretched behind
  limb(body, [0.5, 0.12, 0.06], [0.6, 0.5, 0.08], 0.12, trousers);
  limb(body, [0.6, 0.5, 0.08], [0.08, 0.64, 0.03], 0.135, trousers);
  limb(body, [-0.72, 0.12, -0.06], [-0.42, 0.36, -0.05], 0.12, trousers);
  limb(body, [-0.42, 0.34, -0.05], [-0.06, 0.62, -0.02], 0.135, trousers);
  add(body, new THREE.CapsuleGeometry(0.1, 0.22, 6, 12), shoe, [0.55, 0.07, 0.08], [0, 0, Math.PI / 2], [1, 1, 1.15]);
  add(body, new THREE.CapsuleGeometry(0.1, 0.22, 6, 12), shoe, [-0.74, 0.07, -0.06], [0, 0, Math.PI / 2 + 0.25], [1, 1, 1.15]);

  // torso: blazer
  const torso = new THREE.Group();
  torso.position.set(0.02, 0.62, 0);
  torso.rotation.set(0, -0.25, -0.55); // leaning forward into the ride, chest turned to the viewer
  body.add(torso);
  add(torso, new THREE.CapsuleGeometry(0.33, 0.4, 10, 24), blazer, [0, 0.4, 0], null, [1.05, 1, 0.7]);
  // shirt V and lapels on the front
  const v = new THREE.Shape(); v.moveTo(-0.11, 0.78); v.lineTo(0.11, 0.78); v.lineTo(0, 0.42); v.closePath();
  add(torso, new THREE.ShapeGeometry(v), shirt, [0, 0, 0.245]);
  const l1 = new THREE.Shape(); l1.moveTo(-0.11, 0.78); l1.lineTo(-0.22, 0.6); l1.lineTo(-0.01, 0.4); l1.closePath();
  const l2 = new THREE.Shape(); l2.moveTo(0.11, 0.78); l2.lineTo(0.22, 0.6); l2.lineTo(0.01, 0.4); l2.closePath();
  add(torso, new THREE.ShapeGeometry(l1), lapel, [0, 0, 0.25]);
  add(torso, new THREE.ShapeGeometry(l2), lapel, [0, 0, 0.25]);
  add(torso, new THREE.SphereGeometry(0.025, 10, 10), dark, [0, 0.3, 0.25]);
  add(torso, new THREE.SphereGeometry(0.025, 10, 10), dark, [0, 0.18, 0.245]);
  parts.torso = torso;

  // arms: leading arm reaches out ahead, back arm trails low for balance
  const armL = new THREE.Group(); armL.position.set(-0.32, 0.72, 0); torso.add(armL);
  limb(armL, [0, 0, 0], [-0.36, -0.28, -0.04], 0.1, blazer);
  limb(armL, [-0.36, -0.28, -0.04], [-0.58, -0.6, -0.02], 0.09, blazer);
  add(armL, new THREE.SphereGeometry(0.1, 16, 16), skin, [-0.64, -0.7, -0.01]);
  const armR = new THREE.Group(); armR.position.set(0.32, 0.72, 0); torso.add(armR);
  limb(armR, [0, 0, 0], [0.42, 0.12, 0.12], 0.1, blazer);
  limb(armR, [0.42, 0.12, 0.12], [0.84, 0.26, 0.22], 0.09, blazer);
  add(armR, new THREE.CylinderGeometry(0.085, 0.085, 0.06, 16), shirt, [0.9, 0.28, 0.23], [0, 0, Math.PI / 2 + 0.3]);
  add(armR, new THREE.SphereGeometry(0.1, 16, 16), skin, [0.97, 0.3, 0.24]);
  parts.armL = armL; parts.armR = armR;

  // neck and head
  add(torso, new THREE.CylinderGeometry(0.09, 0.1, 0.2, 16), skinDark, [0, 0.9, 0]);
  const head = new THREE.Group();
  head.position.set(0, 1.3, 0.02);
  head.rotation.set(0, 0.45, 0.45); // looking ahead, along the board
  torso.add(head);
  parts.head = head;
  add(head, new THREE.SphereGeometry(0.4, 40, 32), skin, [0, 0, 0], null, [0.94, 1.04, 0.95]);
  add(head, new THREE.SphereGeometry(0.08, 16, 16), skinDark, [-0.37, -0.02, 0], null, [0.6, 1, 0.8]);
  add(head, new THREE.SphereGeometry(0.08, 16, 16), skinDark, [0.37, -0.02, 0], null, [0.6, 1, 0.8]);
  // eyes
  [-0.13, 0.13].forEach((ex) => {
    add(head, new THREE.SphereGeometry(0.07, 20, 20), white, [ex, 0.04, 0.33], null, [1, 1.15, 0.6]);
    add(head, new THREE.SphereGeometry(0.042, 16, 16), dark, [ex + 0.008, 0.035, 0.37]);
    add(head, new THREE.SphereGeometry(0.012, 8, 8), white, [ex + 0.022, 0.055, 0.405]);
    add(head, new THREE.CapsuleGeometry(0.022, 0.1, 4, 8), hair, [ex, 0.15, 0.34], [0, 0, Math.PI / 2 + (ex < 0 ? -0.12 : 0.12)]);
  });
  // nose and smile
  add(head, new THREE.SphereGeometry(0.05, 16, 16), skinDark, [0, -0.05, 0.38], null, [0.9, 0.8, 0.9]);
  const smile = add(head, new THREE.TorusGeometry(0.085, 0.018, 10, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0x5b3424, roughness: 0.5 }), [0, -0.14, 0.345], [0, 0, Math.PI]);
  const teeth = new THREE.Shape(); teeth.absarc(0, 0, 0.075, Math.PI, 2 * Math.PI, false); teeth.closePath();
  add(head, new THREE.ShapeGeometry(teeth, 16), shirt, [0, -0.14, 0.357]);
  // cheeks
  const blush = new THREE.MeshStandardMaterial({ color: 0xe08c7a, transparent: true, opacity: 0.35, roughness: 0.8 });
  add(head, new THREE.SphereGeometry(0.06, 12, 12), blush, [-0.22, -0.08, 0.3], null, [1, 0.6, 0.4]);
  add(head, new THREE.SphereGeometry(0.06, 12, 12), blush, [0.22, -0.08, 0.3], null, [1, 0.6, 0.4]);

  // hair: full on top, swept up at the front
  const hairBits = [
    [0, 0.26, -0.04, 0.37, [1.08, 0.62, 1.05]],
    [0, 0.33, 0.12, 0.27, [1.15, 0.75, 0.95]],
    [-0.16, 0.36, 0.2, 0.17, [1.1, 1, 1]],
    [0.05, 0.43, 0.24, 0.17, [1.3, 1.05, 1]],
    [0.2, 0.38, 0.2, 0.15, [1.1, 1, 1]],
    [-0.3, 0.12, 0.0, 0.14, [0.7, 1.4, 1.5]],
    [0.3, 0.12, 0.0, 0.14, [0.7, 1.4, 1.5]],
    [0, 0.18, -0.22, 0.3, [1.1, 0.9, 0.8]],
  ];
  hairBits.forEach(([hx, hy, hz, r, sc]) => add(head, new THREE.SphereGeometry(r, 24, 20), hair, [hx, hy, hz], null, sc));

  return { group, parts };
}
