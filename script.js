const PARTICLE_COUNT = 14000;
const TEMPLATES = ["saturn", "heart", "flower", "fireworks", "galaxy"];
const PALETTES = [
  [0x7c5cff, 0x00e5ff, 0xff5ca8],
  [0xff3b7f, 0xff9e44, 0xffe66d],
  [0x22e584, 0x00b4d8, 0xc77dff],
  [0xffbe0b, 0xfb5607, 0xff006e],
  [0x4cc9f0, 0x4361ee, 0xf72585]
];

let currentTemplateIndex = 0;
let currentPaletteIndex = 0;

// Dynamic gesture/interaction targets
let targetExpansion = 1.0;
let currentExpansion = 1.0;
let targetRotX = 0.25;
let targetRotY = 0.0;
let pinchCooldown = 0;

// --- THREE.JS SETUP ---
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x06070d, 0.035);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.z = 7.5;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const positions = new Float32Array(PARTICLE_COUNT * 3);
const targetPositions = new Float32Array(PARTICLE_COUNT * 3);
const colors = new Float32Array(PARTICLE_COUNT * 3);
const targetColors = new Float32Array(PARTICLE_COUNT * 3);

const geometry = new THREE.BufferGeometry();
geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

const material = new THREE.PointsMaterial({
  size: 0.055,
  vertexColors: true,
  transparent: true,
  opacity: 0.9,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

const points = new THREE.Points(geometry, material);
scene.add(points);

// --- SHAPE GENERATORS ---
function generateShape(type) {
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    let x = 0, y = 0, z = 0;

    if (type === "saturn") {
      if (i < PARTICLE_COUNT * 0.45) {
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        const r = 1.45 * Math.cbrt(Math.random());
        x = r * Math.sin(phi) * Math.cos(theta);
        y = r * Math.cos(phi);
        z = r * Math.sin(phi) * Math.sin(theta);
      } else {
        const angle = Math.random() * Math.PI * 2;
        const radius = 2.0 + Math.random() * 1.8;
        x = Math.cos(angle) * radius;
        y = (Math.random() - 0.5) * 0.08;
        z = Math.sin(angle) * radius;

        const tilt = 0.42;
        const ty = y * Math.cos(tilt) - z * Math.sin(tilt);
        const tz = y * Math.sin(tilt) + z * Math.cos(tilt);
        y = ty;
        z = tz;
      }
    } else if (type === "heart") {
      const t = Math.random() * Math.PI * 2;
      const scale = 0.14 * Math.sqrt(Math.random());
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy =
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t);
      x = hx * scale;
      y = hy * scale + 0.3;
      z = (Math.random() - 0.5) * 1.4 * Math.sin(t);
    } else if (type === "flower") {
      const petals = 6;
      const theta = Math.random() * Math.PI * 2;
      const r = (0.6 + 1.9 * Math.abs(Math.cos(petals * theta * 0.5))) * Math.sqrt(Math.random());
      x = r * Math.cos(theta);
      y = r * Math.sin(theta);
      z = 0.65 * Math.sin(r * 2.2) + (Math.random() - 0.5) * 0.25;
    } else if (type === "fireworks") {
      const bursts = 5;
      const b = i % bursts;
      const centers = [
        [0, 0.8, 0],
        [-1.8, 1.4, -0.6],
        [1.9, 1.1, 0.5],
        [-1.2, -1.2, 0.8],
        [1.5, -1.0, -0.7]
      ];
      const [cx, cy, cz] = centers[b];
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const speed = Math.pow(Math.random(), 0.45) * 2.2;
      x = cx + speed * Math.sin(phi) * Math.cos(theta);
      y = cy + speed * Math.cos(phi);
      z = cz + speed * Math.sin(phi) * Math.sin(theta);
    } else if (type === "galaxy") {
      const arms = 4;
      const arm = i % arms;
      const radius = Math.pow(Math.random(), 0.7) * 3.6;
      const spin = radius * 1.35;
      const angle = (arm / arms) * Math.PI * 2 + spin + (Math.random() - 0.5) * 0.35;
      x = Math.cos(angle) * radius;
      y = (Math.random() - 0.5) * (0.45 / (1 + radius * 0.4));
      z = Math.sin(angle) * radius;
    }

    targetPositions[i3] = x;
    targetPositions[i3 + 1] = y;
    targetPositions[i3 + 2] = z;
  }
}

function applyPalette(paletteIndex) {
  const hexList = PALETTES[paletteIndex % PALETTES.length];
  const tempColor = new THREE.Color();
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    const hex = hexList[i % hexList.length];
    tempColor.setHex(hex);
    tempColor.offsetHSL((Math.random() - 0.5) * 0.04, 0, (Math.random() - 0.5) * 0.12);
    targetColors[i3] = tempColor.r;
    targetColors[i3 + 1] = tempColor.g;
    targetColors[i3 + 2] = tempColor.b;
  }
}

function setTemplate(index) {
  currentTemplateIndex = (index + TEMPLATES.length) % TEMPLATES.length;
  const name = TEMPLATES[currentTemplateIndex];
  generateShape(name);
  document.querySelectorAll("#template-buttons button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.template === name);
  });
}

function cycleColors() {
  currentPaletteIndex = (currentPaletteIndex + 1) % PALETTES.length;
  applyPalette(currentPaletteIndex);
}

// Initialize particles
setTemplate(0);
applyPalette(0);
positions.set(targetPositions);
colors.set(targetColors);

// --- UI & KEYBOARD / MOUSE FALLBACKS ---
document.querySelectorAll("#template-buttons button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const idx = TEMPLATES.indexOf(btn.dataset.template);
    if (idx !== -1) setTemplate(idx);
  });
});
document.getElementById("color-btn").addEventListener("click", cycleColors);

window.addEventListener("keydown", (e) => {
  if (e.key >= "1" && e.key <= "5") setTemplate(Number(e.key) - 1);
  if (e.key.toLowerCase() === "c") cycleColors();
  if (e.key === "ArrowUp") targetExpansion = Math.min(2.2, targetExpansion + 0.15);
  if (e.key === "ArrowDown") targetExpansion = Math.max(0.35, targetExpansion - 0.15);
});

let isDragging = false;
let prevX = 0, prevY = 0;
window.addEventListener("mousedown", (e) => {
  if (e.target.closest("#hud")) return;
  isDragging = true;
  prevX = e.clientX;
  prevY = e.clientY;
});
window.addEventListener("mousemove", (e) => {
  if (!isDragging) return;
  targetRotY += (e.clientX - prevX) * 0.008;
  targetRotX += (e.clientY - prevY) * 0.008;
  prevX = e.clientX;
  prevY = e.clientY;
});
window.addEventListener("mouseup", () => {
  isDragging = false;
});
window.addEventListener("wheel", (e) => {
  targetExpansion = Math.min(2.2, Math.max(0.35, targetExpansion + e.deltaY * -0.001));
});

// --- MEDIAPIPE HAND TRACKING ---
const videoEl = document.getElementById("video");
const statusEl = document.getElementById("status");
let mpCamera = null;
let cameraEnabled = true;

const hands = new Hands({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.65,
  minTrackingConfidence: 0.6
});

hands.onResults((results) => {
  if (pinchCooldown > 0) pinchCooldown--;

  if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
    statusEl.textContent = "No hand detected — show hand or use controls";
    return;
  }

  const lm = results.multiHandLandmarks[0];
  const wrist = lm[0];
  const thumbTip = lm[4];
  const indexTip = lm[8];
  const middleTip = lm[12];
  const ringTip = lm[16];
  const pinkyTip = lm[20];

  const palmX = (lm[9].x - 0.5) * 2;
  const palmY = (lm[9].y - 0.5) * 2;
  targetRotY = palmX * 2.2;
  targetRotX = palmY * 1.4;

  const tips = [thumbTip, indexTip, middleTip, ringTip, pinkyTip];
  const avgDist =
    tips.reduce((acc, p) => acc + Math.hypot(p.x - wrist.x, p.y - wrist.y), 0) / tips.length;

  const normalizedSpread = THREE.MathUtils.clamp((avgDist - 0.2) / 0.35, 0, 1);
  targetExpansion = THREE.MathUtils.lerp(0.42, 1.85, normalizedSpread);

  const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
  if (pinchDist < 0.045 && pinchCooldown === 0) {
    setTemplate(currentTemplateIndex + 1);
    cycleColors();
    pinchCooldown = 35;
  }

  const gestureLabel =
    pinchDist < 0.045
      ? "Pinch (Switch)"
      : normalizedSpread > 0.65
      ? "Open Palm (Expand)"
      : normalizedSpread < 0.25
      ? "Fist (Contract)"
      : "Tracking Hand";

  statusEl.textContent = `${gestureLabel} • Shape: ${TEMPLATES[currentTemplateIndex].toUpperCase()}`;
});

async function startCamera() {
  try {
    mpCamera = new Camera(videoEl, {
      onFrame: async () => {
        if (cameraEnabled) await hands.send({ image: videoEl });
      },
      width: 320,
      height: 240
    });
    await mpCamera.start();
    cameraEnabled = true;
    statusEl.textContent = "Camera active — show your hand";
  } catch (err) {
    cameraEnabled = false;
    statusEl.textContent = "Camera unavailable — using mouse/button controls";
  }
}

document.getElementById("toggle-cam-btn").addEventListener("click", async () => {
  if (!cameraEnabled) {
    await startCamera();
  } else {
    cameraEnabled = false;
    if (videoEl.srcObject) {
      videoEl.srcObject.getTracks().forEach((t) => t.stop());
      videoEl.srcObject = null;
    }
    statusEl.textContent = "Camera paused — using mouse/button controls";
  }
});

startCamera();

// --- ANIMATION LOOP ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();

  currentExpansion = THREE.MathUtils.lerp(currentExpansion, targetExpansion, 0.08);
  points.rotation.x = THREE.MathUtils.lerp(points.rotation.x, targetRotX, 0.07);
  points.rotation.y = THREE.MathUtils.lerp(points.rotation.y, targetRotY + elapsed * 0.08, 0.07);

  const posAttr = geometry.attributes.position;
  const colAttr = geometry.attributes.color;

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    const wave = Math.sin(elapsed * 2.0 + i * 0.05) * 0.025;
    const tx = targetPositions[i3] * currentExpansion + wave;
    const ty = targetPositions[i3 + 1] * currentExpansion + wave;
    const tz = targetPositions[i3 + 2] * currentExpansion + wave;

    positions[i3] += (tx - positions[i3]) * 0.07;
    positions[i3 + 1] += (ty - positions[i3 + 1]) * 0.07;
    positions[i3 + 2] += (tz - positions[i3 + 2]) * 0.07;

    colors[i3] += (targetColors[i3] - colors[i3]) * 0.06;
    colors[i3 + 1] += (targetColors[i3 + 1] - colors[i3 + 1]) * 0.06;
    colors[i3 + 2] += (targetColors[i3 + 2] - colors[i3 + 2]) * 0.06;
  }

  posAttr.needsUpdate = true;
  colAttr.needsUpdate = true;

  renderer.render(scene, camera);
}

animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});