/****************************************************
 * Script.js
 * - Hujan nombor binari (Canvas 2D)
 * - Bunga api Three.js
 * - Cop Masa SHA-256
 * - Muzik Tahun Baru (fail audio dari URL)
 ****************************************************/

/* ===================== Binary Rain ===================== */
const binCanvas = document.getElementById('binaryRain');
const binCtx = binCanvas.getContext('2d');
let binW, binH, binCols;
const binFont = 14;
let binDrops = [];

function initBinaryRain() {
  binW = binCanvas.width = window.innerWidth;
  binH = binCanvas.height = window.innerHeight;
  binCols = Math.floor(binW / binFont);
  binDrops = Array(binCols).fill(1);
}

function drawBinaryRain() {
  // Trail effect
  binCtx.fillStyle = 'rgba(7, 11, 20, 0.12)';
  binCtx.fillRect(0, 0, binW, binH);

  binCtx.fillStyle = '#34d399';
  binCtx.font = binFont + 'px ui9-monospace, SFMono-Regular, monospace';

  for (let i = 0; i < binDrops.length; i++) {
    const txt = Math.random() > 0.5 ? '1' : '0';
    binCtx.fillText(txt, i * binFont, binDrops[i] * binFont);

    if (binDrops[i] * binFont > binH && Math.random() > 0.975) {
      binDrops[i] = 0;
    }
    binDrops[i]++;
  }
  requestAnimationFrame(drawBinaryRain);
}

window.addEventListener('resize', initBinaryRain);
initBinaryRain();
drawBinaryRain();

/* ===================== Three.js Fireworks ===================== */
let fireworksEnabled = false;
let fwScene, fwCamera, fwRenderer;
const fireworks = [];

(function initThreeFireworks() {
  const container = document.getElementById('fireworksContainer');
  fwScene = new THREE.Scene();

  fwCamera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  fwCamera.position.set(0, -18, 85);
  fwCamera.lookAt(0, 12, 0);

  fwRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  fwRenderer.setSize(window.innerWidth, window.innerHeight);
  fwRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(fwRenderer.domElement);

  window.addEventListener('resize', () => {
    fwCamera.aspect = window.innerWidth / window.innerHeight;
    fwCamera.updateProjectionMatrix();
    fwRenderer.setSize(window.innerWidth, window.innerHeight);
  });

  tickFireworks();
})();

class Rocket {
  constructor(scene) {
    this.scene = scene;
    this.exploded = false;
    this.dead = false;

    this.x = (Math.random() - 0.5) * 70;
    this.y = -35;
    this.z = (Math.random() - 0.5) * 30;
    this.targetY = 12 + Math.random() * 22;
    this.speed = 0.9 + Math.random() * 0.8;

    this.hue = Math.random();
    this.color = new THREE.Color().setHSL(this.hue, 1.0, 0.65);

    // Roket meninggalkan jejak titik cahaya
    this.trailMax = 25;
    this.trail = [];
    this.rocketGeo = new THREE.BufferGeometry();
    this.rocketPos = new Float32Array(this.trailMax * 3);
    this.rocketGeo.setAttribute('position', new THREE.BufferAttribute(this.rocketPos, 3));
    this.rocketMat = new THREE.PointsMaterial({
      color: this.color,
      size: 2.4,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.rocket = new THREE.Points(this.rocketGeo, this.rocketMat);
    this.scene.add(this.rocket);
  }

  update() {
    if (this.dead) return;

    if (!this.exploded) {
      this.y += this.speed;
      this.trail.push({ x: this.x, y: this.y, z: this.z });
      if (this.trail.length > this.trailMax) this.trail.shift();

      for (let i = 0; i < this.trailMax; i++) {
        const p = this.trail[i] || this.trail[this.trail.length - 1] || { x: this.x, y: this.y, z: this.z };
        this.rocketPos[i * 3] = p.x;
        this.rocketPos[i * 3 + 1] = p.y;
        this.rocketPos[i * 3 + 2] = p.z;
      }
      this.rocketGeo.attributes.position.needsUpdate = true;

      if (this.y >= this.targetY) {
        this.explode();
      }
    } else if (this.explosion) {
      this.updateExplosion();
    }
  }

  explode() {
    this.exploded = true;
    this.scene.remove(this.rocket);
    this.rocketGeo.dispose();
    this.rocketMat.dispose();

    const count = 240;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const life = new Float32Array(count);
    this.velocities = [];

    for (let i = 0; i < count; i++) {
      pos[i * 3] = this.x;
      pos[i * 3 + 1] = this.y;
      pos[i * 3 + 2] = this.z;

      // Letupan sfera + sedikit hala rawak untuk kesan "kilauan"
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 0.18 + Math.random() * 0.48;
      this.velocities.push({
        x: speed * Math.sin(phi) * Math.cos(theta),
        y: speed * Math.sin(phi) * Math.sin(theta),
        z: speed * Math.cos(phi)
      });

      const c = new THREE.Color().setHSL(
        this.hue + (Math.random() - 0.5) * 0.14,
        0.9 + Math.random() * 0.1,
        0.5 + Math.random() * 0.35
      );
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      life[i] = 1.0;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.explosionMat = new THREE.PointsMaterial({
      size: 1.7,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.explosion = new THREE.Points(geo, this.explosionMat);
    this.explosionLife = life;
    this.scene.add(this.explosion);
  }

  updateExplosion() {
    const positions = this.explosion.geometry.attributes.position.array;
    let anyAlive = false;
    let totalLife = 0;

    for (let i = 0; i < this.velocities.length; i++) {
      if (this.explosionLife[i] <= 0) continue;

      this.explosionLife[i] -= 0.008 + Math.random() * 0.005;

      positions[i * 3] += this.velocities[i].x;
      positions[i * 3 + 1] += this.velocities[i].y;
      positions[i * 3 + 2] += this.velocities[i].z;

      this.velocities[i].y -= 0.012;  // graviti
      this.velocities[i].x *= 0.965;  // seretan udara
      this.velocities[i].y *= 0.965;
      this.velocities[i].z *= 0.965;

      if (this.explosionLife[i] > 0) anyAlive = true;
      totalLife += Math.max(0, this.explosionLife[i]);
    }

    this.explosion.geometry.attributes.position.needsUpdate = true;
    this.explosionMat.opacity = Math.max(0, totalLife / this.velocities.length);

    if (!anyAlive) {
      this.scene.remove(this.explosion);
      this.explosion.geometry.dispose();
      this.explosionMat.dispose();
      this.dead = true;
    }
  }
}

function tickFireworks() {
  requestAnimationFrame(tickFireworks);

  if (fireworksEnabled && Math.random() < 0.04) {
    fireworks.push(new Rocket(fwScene));
  }

  for (let i = fireworks.length - 1; i >= 0; i--) {
    fireworks[i].update();
    if (fireworks[i].dead) {
      fireworks.splice(i, 1);
    }
  }

  fwRenderer.render(fwScene, fwCamera);
}

/* ===================== Seal Button ===================== */
document.getElementById('sealBtn').addEventListener('click', async () => {
  const box = document.getElementById('hashOutput');
  const now = new Date().toISOString();
  const msg = `Selamat Tahun Baru 2027 | Cosmic ID PQC-Ready | ${now}`;
  const data = new TextEncoder().encode(msg);
  const buf = await crypto.subtle.digest('SHA-256', data);
  const arr = Array.from(new Uint8Array(buf));
  const hex = arr.map(b => b.toString(16).padStart(2, '0')).join('');

  box.style.display = 'block';
  box.innerHTML =
    `<strong>✔ Cop Masa SHA-256 Dijana (Local-First)</strong><br>` +
    `Masa: ${now}<br>Hash: ${hex}`;
});

/* ===================== Fireworks Toggle ===================== */
const fwBtn = document.getElementById('fireworkBtn');
fwBtn.addEventListener('click', () => {
  fireworksEnabled = !fireworksEnabled;
  fwBtn.classList.toggle('active', fireworksEnabled);
  fwBtn.textContent = fireworksEnabled ? '🎆 Bunga Api Aktif' : '🎆 Toggle Bunga Api';
});

/* ===================== Music Player (audio URL) ===================== */
class NewYearMusic {
  constructor() {
    this.audio = new Audio(
      'https://raw.githubusercontent.com/Lilmoki91/selamat_tahun_baru_2027/main/assets/tahun%20baru%202027'
    );
    this.audio.loop = true;
    this.audio.preload = 'auto';
    this.playing = false;
  }

  start() {
    this.audio.currentTime = 0;
    const playPromise = this.audio.play();
    if (playPromise) playPromise.catch(() => {});
    this.playing = true;
  }

  stop() {
    this.audio.pause();
    this.audio.currentTime = 0;
    this.playing = false;
  }

  toggle() {
    this.playing ? this.stop() : this.start();
    return this.playing;
  }
}

const music = new NewYearMusic();
const muBtn = document.getElementById('musicBtn');
muBtn.addEventListener('click', () => {
  const on = music.toggle();
  muBtn.classList.toggle('active', on);
  muBtn.textContent = on ? '🎵 Henti Muzik' : '🎵 Muzik Tahun Baru';
});
