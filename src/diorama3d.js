import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export function initDiorama3d(canvas) {
  if (!canvas) {
    return { setLightingMode() {}, toggleAutoRotate() { return false; }, resetCamera() {}, destroy() {} };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return { setLightingMode() {}, toggleAutoRotate() { return false; }, resetCamera() {}, destroy() {} };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  const DEFAULT_CAM_POS = new THREE.Vector3(7.6, 5.4, 8.4);
  camera.position.copy(DEFAULT_CAM_POS);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.05;
  controls.minPolarAngle = 0.42;
  controls.maxPolarAngle = 1.32;
  controls.target.set(0, 0.4, 0);
  controls.update();

  // Lights
  const hemiLight = new THREE.HemisphereLight(0x9fc2ff, 0x1a2038, 1.05);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xc2dcff, 1.55);
  dirLight.position.set(6, 10, 5);
  scene.add(dirLight);

  const cottageGlow = new THREE.PointLight(0xffb44c, 2.4, 6.5);
  cottageGlow.position.set(-1.3, 1.3, 1.2);
  scene.add(cottageGlow);

  const ruinGlow = new THREE.PointLight(0x4ff3ff, 2.2, 5.5);
  ruinGlow.position.set(1.85, 1.45, 1.65);
  scene.add(ruinGlow);

  const island = new THREE.Group();
  scene.add(island);

  // 1. Floating Island Base (Earthy rock underside + emerald grass plateau)
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x4b4158, roughness: 0.92, flatShading: true });
  const rockBase = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 1.35, 2.1, 7), rockMat);
  rockBase.position.y = -1.1;
  island.add(rockBase);

  const rockTip = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.25, 7), rockMat);
  rockTip.rotation.x = Math.PI;
  rockTip.position.y = -2.7;
  island.add(rockTip);

  const grassMat = new THREE.MeshStandardMaterial({ color: 0x439c58, roughness: 0.85, flatShading: true });
  const grassTop = new THREE.Mesh(new THREE.CylinderGeometry(3.95, 3.85, 0.34, 8), grassMat);
  grassTop.position.y = 0.08;
  island.add(grassTop);

  // Dirt courtyard cross-path
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.92 });
  const pathEW = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.06, 0.72), pathMat);
  pathEW.position.set(0, 0.26, 0.25);
  island.add(pathEW);

  const pathNS = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 5.2), pathMat);
  pathNS.position.set(0, 0.26, 0.15);
  island.add(pathNS);

  // 2. Cozy Sanctuary Cottage (NW Quadrant)
  const cottage = new THREE.Group();
  cottage.position.set(-1.55, 0.25, -1.2);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xeed9b7, roughness: 0.8 });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.3), wallMat);
  walls.position.y = 0.5;
  cottage.add(walls);

  const roofMat = new THREE.MeshStandardMaterial({ color: 0xb8523b, roughness: 0.78, flatShading: true });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.85, 4), roofMat);
  roof.rotation.y = Math.PI * 0.25;
  roof.position.y = 1.42;
  cottage.add(roof);

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.65, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x6f7385, roughness: 0.9 })
  );
  chimney.position.set(0.45, 1.48, -0.25);
  cottage.add(chimney);

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffd26b,
    emissive: 0xffa733,
    emissiveIntensity: 1.5,
  });
  const winFront = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), windowMat);
  winFront.position.set(0.38, 0.56, 0.66);
  cottage.add(winFront);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.56, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x6b3e22, roughness: 0.85 })
  );
  door.position.set(-0.26, 0.28, 0.65);
  cottage.add(door);
  island.add(cottage);

  // Chimney smoke puffs
  const smokeGroup = new THREE.Group();
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xd8e3ff, transparent: true, opacity: 0.55 });
  const smokes = [];
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11 + i * 0.025, 10, 10), smokeMat);
    smokeGroup.add(puff);
    smokes.push({ mesh: puff, offset: i * 0.25 });
  }
  smokeGroup.position.set(-1.1, 2.08, -1.45);
  island.add(smokeGroup);

  // 3. Blossoming Sakura Tree (NE Quadrant)
  const sakura = new THREE.Group();
  sakura.position.set(1.75, 0.25, -1.35);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.22, 1.15, 7),
    new THREE.MeshStandardMaterial({ color: 0x5d3a24, roughness: 0.92 })
  );
  trunk.position.y = 0.58;
  sakura.add(trunk);

  const blossomMat = new THREE.MeshStandardMaterial({
    color: 0xffa7cb,
    emissive: 0x45142b,
    emissiveIntensity: 0.25,
    roughness: 0.72,
    flatShading: true,
  });
  [
    [0, 1.45, 0, 0.82],
    [-0.45, 1.25, 0.28, 0.56],
    [0.48, 1.28, -0.22, 0.58],
    [0.12, 1.72, -0.18, 0.52],
  ].forEach(([x, y, z, r]) => {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), blossomMat);
    puff.position.set(x, y, z);
    sakura.add(puff);
  });
  island.add(sakura);

  // 4. Shimmering Sanctuary Water Pool + Swimming Koi (SW Quadrant)
  const pool = new THREE.Group();
  pool.position.set(-1.6, 0.28, 1.45);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.14, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0x7c849b, roughness: 0.88, flatShading: true })
  );
  rim.rotation.x = Math.PI * 0.5;
  pool.add(rim);

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x35b8ff,
    emissive: 0x0b4c7a,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.2,
  });
  const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.08, 18), waterMat);
  waterDisc.position.y = -0.02;
  pool.add(waterDisc);

  const koi1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xff8c3b, emissive: 0xaa3b00, emissiveIntensity: 0.4 })
  );
  koi1.scale.set(1.8, 0.7, 0.9);
  pool.add(koi1);

  const koi2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe074, emissive: 0x996600, emissiveIntensity: 0.35 })
  );
  koi2.scale.set(1.7, 0.7, 0.9);
  pool.add(koi2);
  island.add(pool);

  // 5. Miniature Crop Patch + Hovering Ancient Rune Cube (SE Quadrant)
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.95 });
  const cropBeds = new THREE.Group();
  cropBeds.position.set(1.45, 0.27, 1.2);
  for (let row = 0; row < 2; row++) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.45), soilMat);
    bed.position.set(0, 0, row * 0.68 - 0.34);
    cropBeds.add(bed);
    for (let col = -2; col <= 2; col++) {
      const stalk = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.34, 5),
        new THREE.MeshStandardMaterial({
          color: row === 0 ? 0xf7c948 : 0xff627a,
          emissive: row === 0 ? 0x553b00 : 0x3f0a15,
          emissiveIntensity: 0.25,
          flatShading: true,
        })
      );
      stalk.position.set(col * 0.28, 0.2, row * 0.68 - 0.34);
      cropBeds.add(stalk);
    }
  }
  island.add(cropBeds);

  // Ancient Ruin Pedestal + Floating Rune Cube
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.4, 0.3, 6),
    new THREE.MeshStandardMaterial({ color: 0x626b87, roughness: 0.85 })
  );
  pedestal.position.set(2.35, 0.4, 2.05);
  island.add(pedestal);

  const miniCube = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.38, 0.38),
    new THREE.MeshStandardMaterial({
      color: 0x42e8ff,
      emissive: 0x25d4ff,
      emissiveIntensity: 1.2,
      roughness: 0.25,
    })
  );
  miniCube.position.set(2.35, 0.95, 2.05);
  island.add(miniCube);

  // Resize helper matched to container
  function resizeToContainer() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = Math.max(240, parent.clientWidth);
    const h = Math.max(260, parent.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', resizeToContainer);
  resizeToContainer();

  // Lighting Mode Transition (Moonlit Night <-> Sunny Spring)
  let targetMode = 'night';
  let nightBlend = 1.0;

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

    const goal = targetMode === 'night' ? 1.0 : 0.0;
    nightBlend += (goal - nightBlend) * 0.08;

    // Interpolate lighting between Sunny Spring (0) and Moonlit Night (1)
    hemiLight.color.setHex(0xfff1d0).lerp(new THREE.Color(0x9fc2ff), nightBlend);
    hemiLight.intensity = THREE.MathUtils.lerp(1.45, 1.0, nightBlend);
    dirLight.color.setHex(0xffe6a8).lerp(new THREE.Color(0xbcd6ff), nightBlend);
    dirLight.intensity = THREE.MathUtils.lerp(2.1, 1.35, nightBlend);
    cottageGlow.intensity = THREE.MathUtils.lerp(0.4, 2.7, nightBlend);
    windowMat.emissiveIntensity = THREE.MathUtils.lerp(0.25, 1.65, nightBlend);
    ruinGlow.intensity = THREE.MathUtils.lerp(0.9, 2.3, nightBlend);

    // Gentle floating bob of the whole sanctuary island
    island.position.y = Math.sin(elapsed * 1.1) * 0.14;

    // Chimney smoke rise
    smokes.forEach((s) => {
      const t = (elapsed * 0.45 + s.offset) % 1.0;
      s.mesh.position.set(Math.sin(t * 5) * 0.08, t * 1.15, Math.cos(t * 4) * 0.06);
      const scale = 0.65 + t * 0.85;
      s.mesh.scale.setScalar(scale);
    });

    // Koi swimming in pool
    koi1.position.set(Math.cos(elapsed * 1.3) * 0.44, 0.04, Math.sin(elapsed * 1.3) * 0.44);
    koi1.rotation.y = -elapsed * 1.3;
    koi2.position.set(Math.cos(-elapsed * 1.0 + 2.1) * 0.3, 0.04, Math.sin(-elapsed * 1.0 + 2.1) * 0.3);
    koi2.rotation.y = elapsed * 1.0;

    // Floating cyan rune cube
    miniCube.position.y = 0.95 + Math.sin(elapsed * 2.2) * 0.1;
    miniCube.rotation.y = elapsed * 0.9;
    miniCube.rotation.x = Math.sin(elapsed * 1.1) * 0.2;

    controls.update();
    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  return {
    setLightingMode(mode) {
      targetMode = mode === 'day' ? 'day' : 'night';
    },
    toggleAutoRotate() {
      controls.autoRotate = !controls.autoRotate;
      return controls.autoRotate;
    },
    resetCamera() {
      camera.position.copy(DEFAULT_CAM_POS);
      controls.target.set(0, 0.4, 0);
      controls.update();
    },
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeToContainer);
      controls.dispose();
      renderer.dispose();
    },
  };
}
