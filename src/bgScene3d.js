import * as THREE from 'three';

function createGlowTexture(innerColor, outerColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, outerColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRuneCubeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Matte obsidian stone base
  ctx.fillStyle = '#141826';
  ctx.fillRect(0, 0, 256, 256);

  // Crisp beveled frame
  ctx.strokeStyle = '#252c44';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 232, 232);

  ctx.strokeStyle = '#0c0f18';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 208, 208);

  // Electric Gemini sky-cyan rune glyph
  ctx.strokeStyle = '#7cc4ff';
  ctx.shadowColor = '#7cc4ff';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(128, 54);
  ctx.lineTo(128, 202);
  ctx.moveTo(54, 128);
  ctx.lineTo(202, 128);
  ctx.moveTo(86, 86);
  ctx.lineTo(170, 170);
  ctx.moveTo(170, 86);
  ctx.lineTo(86, 170);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function initBgScene(canvas) {
  if (!canvas) return { destroy() {} };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return { destroy() {} };
  }

  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    52,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    120
  );
  camera.position.set(0, 0, 18);

  // Gemini Neon ambient & accent lighting
  const ambient = new THREE.AmbientLight(0x8bb6ff, 0.85);
  scene.add(ambient);

  const violetLight = new THREE.PointLight(0xa78bfa, 3.0, 35);
  violetLight.position.set(-7, 6, 8);
  scene.add(violetLight);

  const skyLight = new THREE.PointLight(0x7cc4ff, 3.0, 32);
  skyLight.position.set(7, 2, 10);
  scene.add(skyLight);

  // Twin Celestial Moons (Sky & Violet Neon)
  const moonsGroup = new THREE.Group();
  const skyMoon = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xcbe7ff })
  );
  skyMoon.position.set(-6.4, 6.0, -14);
  moonsGroup.add(skyMoon);

  const skyHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture('rgba(124, 196, 255, 0.72)', 'rgba(124, 196, 255, 0.14)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  skyHalo.scale.set(7.2, 7.2, 1);
  skyHalo.position.copy(skyMoon.position);
  moonsGroup.add(skyHalo);

  const violetMoon = new THREE.Mesh(
    new THREE.SphereGeometry(0.54, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xd7c7ff })
  );
  violetMoon.position.set(-3.7, 7.2, -15);
  moonsGroup.add(violetMoon);

  const violetHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture('rgba(167, 139, 250, 0.65)', 'rgba(167, 139, 250, 0.14)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  violetHalo.scale.set(4.5, 4.5, 1);
  violetHalo.position.copy(violetMoon.position);
  moonsGroup.add(violetHalo);
  scene.add(moonsGroup);

  // Floating Ancient Ruin Rune Cube + Orbiting Neon Rings
  const artifactGroup = new THREE.Group();
  const runeTex = createRuneCubeTexture();
  const cubeMat = new THREE.MeshStandardMaterial({
    map: runeTex,
    emissive: new THREE.Color(0x7cc4ff),
    emissiveMap: runeTex,
    emissiveIntensity: 0.75,
    roughness: 0.38,
    metalness: 0.3,
  });
  const runeCube = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.48, 1.48), cubeMat);
  artifactGroup.add(runeCube);

  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.52, 0.024, 10, 64),
    new THREE.MeshBasicMaterial({ color: 0x7cc4ff, transparent: true, opacity: 0.45 })
  );
  ring1.rotation.x = Math.PI * 0.35;
  artifactGroup.add(ring1);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.9, 0.02, 10, 64),
    new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.35 })
  );
  ring2.rotation.y = Math.PI * 0.28;
  artifactGroup.add(ring2);

  const shardGeo = new THREE.OctahedronGeometry(0.15, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0xcce8ff,
    emissive: 0x7cc4ff,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const shards = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(shardGeo, shardMat);
    artifactGroup.add(s);
    shards.push({ mesh: s, angle: (i / 4) * Math.PI * 2, radius: 2.2, speed: 0.55 + i * 0.08 });
  }
  artifactGroup.position.set(5.4, 2.2, -3.5);
  scene.add(artifactGroup);

  // Starlight / Firefly Particle Swarm (Gemini Sky & Crisp White)
  const fireflyCount = 120;
  const ffPositions = new Float32Array(fireflyCount * 3);
  const ffBase = [];
  for (let i = 0; i < fireflyCount; i++) {
    const x = (Math.random() - 0.5) * 28;
    const y = (Math.random() - 0.5) * 18;
    const z = (Math.random() - 0.5) * 12 - 1;
    ffPositions[i * 3] = x;
    ffPositions[i * 3 + 1] = y;
    ffPositions[i * 3 + 2] = z;
    ffBase.push({
      x,
      y,
      z,
      speed: 0.35 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      amp: 0.3 + Math.random() * 0.55,
    });
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
  const ffMat = new THREE.PointsMaterial({
    size: 0.38,
    map: createGlowTexture('rgba(238, 241, 247, 1)', 'rgba(124, 196, 255, 0.38)'),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.85,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  scene.add(fireflies);

  // Drifting Violet-Tinted Starlight Petals (InstancedMesh)
  const petalCount = 44;
  const petalGeo = new THREE.PlaneGeometry(0.2, 0.13);
  const petalMat = new THREE.MeshBasicMaterial({
    color: 0xc4b5fd,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.62,
  });
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalData = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < petalCount; i++) {
    const data = {
      x: (Math.random() - 0.5) * 26,
      y: (Math.random() - 0.5) * 18,
      z: (Math.random() - 0.5) * 10,
      fallSpeed: 0.42 + Math.random() * 0.5,
      sway: 0.45 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 2.0,
    };
    petalData.push(data);
    dummy.position.set(data.x, data.y, data.z);
    dummy.rotation.set(data.phase, data.phase * 0.7, 0.4);
    dummy.updateMatrix();
    petals.setMatrixAt(i, dummy.matrix);
  }
  petals.instanceMatrix.needsUpdate = true;
  scene.add(petals);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let scrollRatio = 0;

  function onPointerMove(e) {
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    pointer.tx = (cx / Math.max(1, window.innerWidth) - 0.5) * 2;
    pointer.ty = -(cy / Math.max(1, window.innerHeight) - 0.5) * 2;
  }

  function onScroll() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollRatio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  }

  function onResize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);

    if (w < 720) {
      artifactGroup.position.set(2.4, 4.2, -6.0);
      artifactGroup.scale.setScalar(0.72);
    } else {
      artifactGroup.position.set(5.4, 2.2, -3.8);
      artifactGroup.scale.setScalar(1.0);
    }
    if (reducedMotion) {
      renderer.render(scene, camera);
    }
  }

  window.addEventListener('resize', onResize);
  onResize();

  if (reducedMotion) {
    shards.forEach((s) => {
      s.mesh.position.set(Math.cos(s.angle) * s.radius, 0.25, Math.sin(s.angle) * s.radius);
    });
    renderer.render(scene, camera);
    return {
      destroy() {
        window.removeEventListener('resize', onResize);
        renderer.dispose();
      },
    };
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('touchmove', onPointerMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      lastTime = now;
      return;
    }
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;

    camera.position.x = pointer.x * 0.85;
    camera.position.y = pointer.y * 0.5 - scrollRatio * 2.0;
    camera.lookAt(0, -scrollRatio * 1.3, 0);

    moonsGroup.position.y = scrollRatio * 2.2;

    runeCube.rotation.x = elapsed * 0.3 + pointer.y * 0.22;
    runeCube.rotation.y = elapsed * 0.42 + pointer.x * 0.3;
    ring1.rotation.z = elapsed * 0.36;
    ring2.rotation.x = elapsed * 0.28;
    shards.forEach((s) => {
      const a = s.angle + elapsed * s.speed;
      s.mesh.position.set(Math.cos(a) * s.radius, Math.sin(a * 1.3) * 0.6, Math.sin(a) * s.radius);
      s.mesh.rotation.y = elapsed * 1.4;
    });

    const posAttr = ffGeo.attributes.position;
    const pxWorld = pointer.x * 10;
    const pyWorld = pointer.y * 6;
    for (let i = 0; i < fireflyCount; i++) {
      const b = ffBase[i];
      let fx = b.x + Math.sin(elapsed * b.speed + b.phase) * b.amp;
      let fy = b.y + Math.cos(elapsed * (b.speed * 0.85) + b.phase) * b.amp;
      const dx = pxWorld - fx;
      const dy = pyWorld - fy;
      const distSq = dx * dx + dy * dy;
      if (distSq < 18 && distSq > 0.05) {
        const pull = (1 - distSq / 18) * 0.42;
        fx += dx * pull;
        fy += dy * pull;
      }
      posAttr.array[i * 3] = fx;
      posAttr.array[i * 3 + 1] = fy;
    }
    posAttr.needsUpdate = true;

    for (let i = 0; i < petalCount; i++) {
      const p = petalData[i];
      p.y -= p.fallSpeed * dt;
      p.x += Math.sin(elapsed * p.sway + p.phase) * 0.42 * dt;
      if (p.y < -10) {
        p.y = 10;
        p.x = (Math.random() - 0.5) * 26;
      }
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(
        elapsed * p.rotSpeed + p.phase,
        elapsed * p.rotSpeed * 0.8,
        Math.sin(elapsed + p.phase) * 0.6
      );
      dummy.updateMatrix();
      petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  return {
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    },
  };
}
