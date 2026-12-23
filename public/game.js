import * as THREE from '/three.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#8fd3ff');
scene.fog = new THREE.Fog('#8fd3ff', 40, 110);
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 200);
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

scene.add(new THREE.HemisphereLight('#ffffff', '#557755', 1.6));
const sun = new THREE.DirectionalLight('#fff3d0', 1.8);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 });
scene.add(sun, sun.target);

function box(w, h, d, color, x, y, z, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ----- Level: [x, y, z, width, depth, color, type, moveRange] -----
const LEVEL = [
  [0, 0, 0, 10, 10, '#4caf50'],
  [0, 0, -9, 4, 4, '#ffca28'],
  [0, 1, -15, 3, 3, '#ff7043'],
  [3, 2, -20, 3, 3, '#ab47bc'],
  [0, 2, -27, 7, 7, '#4caf50', 'check'],
  [0, 2, -35, 3, 3, '#29b6f6', 'move', 4],
  [0, 3, -41, 3, 3, '#29b6f6', 'move', -4],
  [0, 3, -50, 4, 10, '#e53935', 'lava'],
  [0, 4, -47, 2, 2, '#eceff1'],
  [0, 4, -53, 2, 2, '#eceff1'],
  [0, 4, -61, 7, 7, '#4caf50', 'check'],
  [-4, 5, -68, 2.5, 2.5, '#ff7043'],
  [0, 6, -73, 2, 2, '#ab47bc'],
  [4, 7, -78, 2, 2, '#ffca28'],
  [0, 7, -86, 8, 8, '#ffd700', 'finish']
];
const blocks = LEVEL.map(([x, y, z, w, d, color, type, range]) => {
  const mesh = box(w, 1, d, color, x, y - 0.5, z);
  return { mesh, w, d, type, range, baseX: x, dx: 0 };
});

const coins = [[0,1.2,-9],[3,3.2,-20],[0,3.2,-35],[0,5.2,-50],[-4,6.2,-68],[4,8.2,-78]].map(p => {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.15, 20),
    new THREE.MeshLambertMaterial({ color: '#ffd600', emissive: '#665500' }));
  c.rotation.x = Math.PI / 2;
  c.position.set(...p);
  scene.add(c);
  return c;
});

// ----- Blocky character (feet at y = 0) -----
const player = new THREE.Group();
scene.add(player);
box(0.9, 0.9, 0.5, '#1e88e5', 0, 1.15, 0, player);
box(0.6, 0.6, 0.6, '#ffcc80', 0, 1.9, 0, player);
box(0.1, 0.1, 0.05, '#14213d', -0.13, 1.95, 0.32, player);
box(0.1, 0.1, 0.05, '#14213d', 0.13, 1.95, 0.32, player);
function limb(x, y, color) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  player.add(pivot);
  box(0.35, 0.75, 0.4, color, 0, -0.35, 0, pivot);
  return pivot;
}
const limbs = [limb(-0.23, 0.72, '#37474f'), limb(0.23, 0.72, '#37474f'),
               limb(0.65, 1.55, '#ffcc80'), limb(-0.65, 1.55, '#ffcc80')];

// ----- Input -----
const keys = {};
let jumpPressed = false, restartPressed = false, padWas = [];
let yaw = 0, pitch = 0.4;
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) jumpPressed = true; }
  if (e.code === 'KeyR') restartPressed = true;
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const $ = id => document.getElementById(id);
const stick = { x: 0, z: 0, id: null };
let look = null;
function moveStick(e) {
  const r = $('stick').getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / 45, z = (e.clientY - r.top - r.height / 2) / 45;
  const len = Math.max(1, Math.hypot(x, z));
  stick.x = x / len; stick.z = z / len;
  $('knob').style.transform = `translate(${stick.x * 35}px, ${stick.z * 35}px)`;
}
function endStick(e) {
  if (e && e.pointerId !== stick.id) return;
  stick.x = stick.z = 0; stick.id = null; $('knob').style.transform = '';
}
$('stick').addEventListener('pointerdown', e => { stick.id = e.pointerId; $('stick').setPointerCapture(e.pointerId); moveStick(e); });
$('stick').addEventListener('pointermove', e => { if (e.pointerId === stick.id) moveStick(e); });
$('stick').addEventListener('pointerup', endStick);
$('stick').addEventListener('pointercancel', endStick);
$('jump').addEventListener('pointerdown', () => jumpPressed = true);
$('again').addEventListener('pointerdown', () => restartPressed = true);
const view = renderer.domElement;
view.addEventListener('pointerdown', e => { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', e => {
  if (look?.id !== e.pointerId) return;
  yaw -= (e.clientX - look.x) * 0.006; pitch += (e.clientY - look.y) * 0.004;
  look.x = e.clientX; look.y = e.clientY;
});
for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, e => { if (look?.id === e.pointerId) look = null; });

const dead = v => Math.abs(v) > 0.18 ? v : 0;
function readInput(dt) {
  let x = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  let z = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
  yaw += ((keys.KeyQ ? 1 : 0) - (keys.KeyE ? 1 : 0)) * 2.2 * dt;
  x += stick.x; z += stick.z;
  const pad = [...navigator.getGamepads()].find(Boolean);
  if (pad) {
    x += dead(pad.axes[0]); z += dead(pad.axes[1]);
    yaw -= dead(pad.axes[2] || 0) * 2.8 * dt;
    pitch += dead(pad.axes[3] || 0) * 1.8 * dt;
    const now = pad.buttons.map(b => b.pressed);
    if (now[0] && !padWas[0]) jumpPressed = true;
    if (now[9] && !padWas[9]) restartPressed = true;
    padWas = now;
  }
  pitch = THREE.MathUtils.clamp(pitch, 0.1, 1.2);
  const len = Math.max(1, Math.hypot(x, z));
  return { x: x / len, z: z / len };
}

// ----- Game state and physics -----
const pos = player.position;
const spawn = new THREE.Vector3();
let vy, ground, time, falls, score, done, walk = 0;
const hud = document.getElementById('hud'), msg = document.getElementById('msg');

function respawn() { pos.copy(spawn); vy = 0; ground = null; }
function restart() {
  spawn.set(0, 0, 2); time = falls = score = 0; done = false; yaw = 0;
  coins.forEach(c => c.visible = true);
  msg.hidden = true; player.rotation.y = Math.PI; respawn();
}

const R = 0.4, H = 2.2;
const overlaps = b => {
  const p = b.mesh.position, top = p.y + 0.5;
  return Math.abs(pos.x - p.x) < b.w / 2 + R && Math.abs(pos.z - p.z) < b.d / 2 + R &&
         pos.y < top - 0.001 && pos.y + H > top - 1;
};

function update(dt) {
  const input = readInput(dt);
  if (restartPressed) restart();
  if (!done) time += dt;

  for (const b of blocks) {
    if (b.type !== 'move') continue;
    const old = b.mesh.position.x;
    b.mesh.position.x = b.baseX + Math.sin(performance.now() / 1200) * b.range;
    b.dx = b.mesh.position.x - old;
  }
  if (ground) pos.x += ground.dx;

  const mx = (input.x * Math.cos(yaw) + input.z * Math.sin(yaw)) * 7 * dt;
  const mz = (input.z * Math.cos(yaw) - input.x * Math.sin(yaw)) * 7 * dt;
  for (const [axis, move] of [['x', mx], ['z', mz]]) {
    pos[axis] += move;
    if (blocks.some(overlaps)) pos[axis] -= move;
  }

  if (jumpPressed && ground) vy = 10;
  vy -= 25 * dt;
  pos.y += vy * dt;
  ground = null;
  for (const b of blocks) {
    if (!overlaps(b)) continue;
    const top = b.mesh.position.y + 0.5;
    if (vy <= 0) { pos.y = top; ground = b; } else pos.y = top - 1 - H;
    vy = 0;
  }
  jumpPressed = restartPressed = false;

  if (ground?.type === 'check') spawn.set(ground.mesh.position.x, pos.y, ground.mesh.position.z);
  if (ground?.type === 'finish' && !done) {
    done = true;
    msg.innerHTML = `You finished!<br>${time.toFixed(1)}s, ${score}/${coins.length} coins<br><small>Press R, Start or Restart to play again</small>`;
    msg.hidden = false;
  }
  if (ground?.type === 'lava' || pos.y < -12) { falls++; respawn(); }

  for (const c of coins) {
    c.rotation.z += dt * 3;
    if (c.visible && Math.hypot(pos.x - c.position.x, pos.y + 1 - c.position.y, pos.z - c.position.z) < 1.3) {
      c.visible = false; score++;
    }
  }

  const moving = input.x || input.z;
  if (moving) { player.rotation.y = Math.atan2(mx, mz); walk += dt * 12; }
  const swing = !ground ? 0.8 : moving ? Math.sin(walk) * 0.8 : 0;
  limbs.forEach((l, i) => l.rotation.x = i % 3 === 0 ? swing : -swing);

  camera.position.set(
    pos.x + Math.sin(yaw) * Math.cos(pitch) * 10,
    pos.y + 1.5 + Math.sin(pitch) * 10,
    pos.z + Math.cos(yaw) * Math.cos(pitch) * 10);
  camera.lookAt(pos.x, pos.y + 1.5, pos.z);
  sun.position.set(pos.x + 10, pos.y + 25, pos.z + 10);
  sun.target.position.copy(pos);
  hud.textContent = `Coins ${score}/${coins.length}   Falls ${falls}   Time ${time.toFixed(1)}s`;
}

restart();
window.started = true;
let last = performance.now();
renderer.setAnimationLoop(now => {
  update(THREE.MathUtils.clamp((now - last) / 1000, 0, 0.033));
  last = now;
  renderer.render(scene, camera);
});
