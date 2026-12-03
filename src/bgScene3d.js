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

  // Stone cube base
  ctx.fillStyle = '#2b3248';
  ctx.fillRect(0, 0, 256, 256);

  // Beveled stone frame
  ctx.strokeStyle = '#475275';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 232, 232);

  ctx.strokeStyle = '#181e30';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 208, 208);

  // Glowing cyan rune glyph
  ctx.strokeStyle = '#6cf7ff';
  ctx.shadowColor = '#40e8ff';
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

  // Lighting for the floating rune cube & petals
  const ambient = new THREE.AmbientLight(0x8fa8ff, 0.9);
  scene.add(ambient);

  const goldLight = new THREE.PointLight(0xffcf6b, 3.2, 35);
  goldLight.position.set(-7, 6, 8);
  scene.add(goldLight);

  const cyanLight = new THREE.PointLight(0x52f2ff, 2.8, 30);
  cyanLight.position.set(7, 2, 10);
  scene.add(cyanLight);

  // Twin Celestial Moons (backdrop depth)
  const moonsGroup = new THREE.Group();
  const goldMoonMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
  const goldMoon = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 24), goldMoonMat);
  goldMoon.position.set(-6.5, 6.2, -14);
  moonsGroup.add(goldMoon);

  const goldHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture('rgba(255, 224, 130, 0.75)', 'rgba(244, 184, 68, 0.16)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  goldHalo.scale.set(7.5, 7.5, 1);
  goldHalo.position.copy(goldMoon.position);
  moonsGroup.add(goldHalo);

  const veilMoon = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xaaf7ff })
  );
  veilMoon.position.set(-3.8, 7.4, -15);
  moonsGroup.add(veilMoon);

  const veilHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture('rgba(130, 245, 255, 0.65)', 'rgba(82, 242, 255, 0.14)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  veilHalo.scale.set(4.5, 4.5, 1);
  veilHalo.position.copy(veilMoon.position);
  moonsGroup.add(veilHalo);
  scene.add(moonsGroup);

  // Floating Ancient Ruin Rune Cube + Orbiting Veil Rings
  const artifactGroup = new THREE.Group();
  const runeTex = createRuneCubeTexture();
  const cubeMat = new THREE.MeshStandardMaterial({
    map: runeTex,
    emissive: new THREE.Color(0x1bd4e8),
    emissiveMap: runeTex,
    emissiveIntensity: 0.65,
    roughness: 0.42,
    metalness: 0.25,
  });
  const runeCube = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.55, 1.55), cubeMat);
  artifactGroup.add(runeCube);

  const ringMat1 = new THREE.MeshBasicMaterial({
    color: 0x64f4ff,
    transparent: true,
    opacity: 0.42,
  });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.025, 10, 64), ringMat1);
  ring1.rotation.x = Math.PI * 0.35;
  artifactGroup.add(ring1);

  const ringMat2 = new THREE.MeshBasicMaterial({
    color: 0xffd26a,
    transparent: true,
    opacity: 0.32,
  });
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.02, 10, 64), ringMat2);
  ring2.rotation.y = Math.PI * 0.28;
  artifactGroup.add(ring2);

  // Small orbiting crystal shards
  const shardGeo = new THREE.OctahedronGeometry(0.16, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0x9ef9ff,
    emissive: 0x35e4ff,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const shards = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(shardGeo, shardMat);
    artifactGroup.add(s);
    shards.push({ mesh: s, angle: (i / 4) * Math.PI * 2, radius: 2.25, speed: 0.6 + i * 0.08 });
  }
  artifactGroup.position.set(5.4, 2.2, -3.5);
  scene.add(artifactGroup);

  // Interactive 3D Golden Firefly Swarm
  const fireflyCount = 135;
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
      speed: 0.4 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      amp: 0.35 + Math.random() * 0.6,
    });
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
  const ffMat = new THREE.PointsMaterial({
    size: 0.42,
    map: createGlowTexture('rgba(255, 245, 190, 1)', 'rgba(244, 184, 68, 0.35)'),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.92,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  scene.add(fireflies);

  // Drifting 3D Sakura Petals (InstancedMesh)
  const petalCount = 52;
  const petalGeo = new THREE.PlaneGeometry(0.22, 0.14);
  const petalMat = new THREE.MeshBasicMaterial({
    color: 0xffb7d5,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
  });
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalData = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < petalCount; i++) {
    petalData.push({
      x: (Math.random() - 0.5) * 26,
      y: (Math.random() - 0.5) * 18,
      z: (Math.random() - 0.5) * 10,
      fallSpeed: 0.45 + Math.random() * 0.55,
      sway: 0.5 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 2.2,
    });
  }
  scene.add(petals);

  // Pointer & Scroll State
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

    // Reposition rune cube nicely for narrow mobile vs wide desktop
    if (w < 680) {
      artifactGroup.position.set(2.5, 4.1, -5.5);
      artifactGroup.scale.setScalar(0.75);
    } else {
      artifactGroup.position.set(5.4, 2.2, -3.5);
      artifactGroup.scale.setScalar(1.0);
    }
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('touchmove', onPointerMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  onResize();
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

    // Gentle camera parallax with pointer & scroll
    camera.position.x = pointer.x * 0.9;
    camera.position.y = pointer.y * 0.55 - scrollRatio * 2.2;
    camera.lookAt(0, -scrollRatio * 1.4, 0);

    // Moons parallax
    moonsGroup.position.y = scrollRatio * 2.4;

    // Rune cube & orbiting shards
    runeCube.rotation.x = elapsed * 0.32 + pointer.y * 0.25;
    runeCube.rotation.y = elapsed * 0.45 + pointer.x * 0.35;
    ring1.rotation.z = elapsed * 0.4;
    ring2.rotation.x = elapsed * 0.32;
    artifactGroup.position.y += Math.sin(elapsed * 1.4) * 0.0025;
    shards.forEach((s) => {
      const a = s.angle + elapsed * s.speed;
      s.mesh.position.set(Math.cos(a) * s.radius, Math.sin(a * 1.3) * 0.65, Math.sin(a) * s.radius);
      s.mesh.rotation.y = elapsed * 1.5;
    });

    // Fireflies organic drift + gentle cursor attraction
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
        const pull = (1 - distSq / 18) * 0.45;
        fx += dx * pull;
        fy += dy * pull;
      }
      posAttr.array[i * 3] = fx;
      posAttr.array[i * 3 + 1] = fy;
    }
    posAttr.needsUpdate = true;

    // Sakura petals gentle snowfall
    for (let i = 0; i < petalCount; i++) {
      const p = petalData[i];
      p.y -= p.fallSpeed * dt;
      p.x += Math.sin(elapsed * p.sway + p.phase) * 0.45 * dt;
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
