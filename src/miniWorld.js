// Moonveil Sanctuary — Browser-Based Playable World Demo
// Uses real WorldConfig tilemap atlases (moonveil_grassland_tileset.png,
// harvest_moon_path_16.png, harvest_moon_world_border.png), Y-sorted buildings,
// 7-slot Blessed tool & seed hotbar, Virtual Joystick, and global WASD/Space/E controls.

const COLS = 24;
const ROWS = 16;
const TILE = 16;
const VIEW_W = 288; // 18 tiles visible horizontally
const VIEW_H = 192; // 12 tiles visible vertically
const SCALE = 3; // 864 x 576 crisp pixel canvas

const HOTBAR_SLOTS = [
  { id: 'hoe', label: 'Blessed Hoe', kind: 'tool', icon: 'sprites/items/blessed_hoe.png' },
  { id: 'water', label: 'Blessed Watering Can', kind: 'tool', icon: 'sprites/items/blessed_watering_can.png' },
  { id: 'turnip', label: 'Turnip Seeds', kind: 'seed', icon: 'sprites/items/turnip_seed.png' },
  { id: 'strawberry', label: 'Strawberry Seeds', kind: 'seed', icon: 'sprites/items/strawberry_seed.png' },
  { id: 'pineapple', label: 'Pineapple Seeds', kind: 'seed', icon: 'sprites/items/pineapple_seed.png' },
  { id: 'corn', label: 'Corn Seeds', kind: 'seed', icon: 'sprites/items/corn_seed.png' },
  { id: 'sickle', label: 'Blessed Sickle', kind: 'tool', icon: 'sprites/items/blessed_sickle.png' },
];

const CROPS = {
  turnip: { label: 'Turnip', price: 65, mutBonus: 45 },
  strawberry: { label: 'Strawberry', price: 110, mutBonus: 70 },
  pineapple: { label: 'Pineapple', price: 160, mutBonus: 95 },
  corn: { label: 'Corn', price: 95, mutBonus: 60 },
};

const WEATHER_MUTATIONS = {
  sunny: { name: 'Golden', color: '#ffd97d' },
  rain: { name: 'Wet', color: '#7cc4ff' },
  storm: { name: 'Shocked', color: '#64f4ff' },
  frost: { name: 'Chilled', color: '#c4b5fd' },
};

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function loadSprite(src) {
  const img = new Image();
  img.src = src;
  return img;
}

export function initMiniWorld(els) {
  const {
    canvas,
    stageWrap,
    dayBadgeEl,
    dayDateEl,
    clockEl,
    energyBarEl,
    goldEl,
    posReadoutEl,
    hotbarBtns,
    hotbarLabelEl,
    waterFillEl,
    joystickZone,
    joystickKnob,
    useBtn,
    useIconEl,
    interactBtn,
    seedInput,
    newSeedBtn,
    weatherBtns,
    fullscreenBtn,
    statusEl,
  } = els;

  if (!canvas) return { destroy() {} };
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_W * SCALE;
  canvas.height = VIEW_H * SCALE;
  ctx.imageSmoothingEnabled = false;

  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const sprites = {
    grassland: loadSprite('sprites/tileset_grassland.png'),
    pathAtlas: loadSprite('sprites/tileset_path.png'),
    borderAtlas: loadSprite('sprites/tileset_border.png'),
    fenceAtlas: loadSprite('sprites/fence_autotile.png'),
    soilTilled: loadSprite('sprites/soil_tilled.png'),
    soilWatered: loadSprite('sprites/soil_watered.png'),
    tent: loadSprite('sprites/tent.png'),
    campfire: loadSprite('sprites/campfire.png'),
    workbench: loadSprite('sprites/workbench.png'),
    chest: loadSprite('sprites/chest.png'),
    waterPool: loadSprite('sprites/water_pool.png'),
    sakuraTree: loadSprite('sprites/sakura_tree.png'),
    torchPost: loadSprite('sprites/torch_post.png'),
    teddyGold: loadSprite('sprites/teddy_gold.png'),
    playerDown: loadSprite('sprites/player_down.png'),
    playerUp: loadSprite('sprites/player_up.png'),
    playerLeft: loadSprite('sprites/player_left.png'),
    playerRight: loadSprite('sprites/player_right.png'),
    crops: {
      turnip: [0, 1, 2].map((i) => loadSprite(`sprites/crop_turnip_${i}.png`)),
      strawberry: [0, 1, 2].map((i) => loadSprite(`sprites/crop_strawberry_${i}.png`)),
      pineapple: [0, 1, 2].map((i) => loadSprite(`sprites/crop_pineapple_${i}.png`)),
      corn: [0, 1, 2].map((i) => loadSprite(`sprites/crop_corn_${i}.png`)),
    },
  };

  const state = {
    seed: 446212,
    day: 1,
    energy: 100,
    maxEnergy: 100,
    waterLevel: 150,
    maxWater: 150,
    gold: 250,
    harvests: 0,
    mutationsCollected: 0,
    slotIndex: 6, // default Blessed Sickle / Harvest so user can harvest immediately or press 1-7
    weather: 'sunny',
    campfireLit: true,
    flashTimer: 0,
    grid: new Map(), // "x,y" -> cell state
    fences: new Set(),
    pond: new Set(),
    solid: new Set(),
    deco: [],
    grassVariant: new Map(),
    player: {
      x: 11.5,
      y: 7.2,
      dir: 'down',
      walkFrame: 0,
      walkTimer: 0,
      moving: false,
      target: null, // { tx, ty, interact }
    },
    camX: 0,
    camY: 0,
    popups: [],
    raindrops: Array.from({ length: 48 }, () => ({
      x: Math.random() * VIEW_W,
      y: Math.random() * VIEW_H,
      speed: 95 + Math.random() * 55,
    })),
    petals: Array.from({ length: 16 }, () => ({
      x: 16.5 * TILE + Math.random() * 48,
      y: 2.2 * TILE + Math.random() * 48,
      phase: Math.random() * Math.PI * 2,
    })),
    embers: Array.from({ length: 8 }, (_, i) => ({ offset: i / 8 })),
    joyVec: { x: 0, y: 0 },
  };

  function key(x, y) {
    return `${x},${y}`;
  }

  function addPopup(wx, wy, text, color = '#eef1f7') {
    state.popups.push({ x: wx, y: wy, text, color, life: 1.5 });
  }

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function syncHud() {
    if (dayBadgeEl) dayBadgeEl.textContent = WEEKDAYS[(state.day - 1) % 7];
    if (dayDateEl) dayDateEl.textContent = `SPR ${state.day}`;
    if (clockEl) clockEl.textContent = '09:00';
    if (energyBarEl) energyBarEl.style.width = `${Math.max(0, Math.min(100, (state.energy / state.maxEnergy) * 100))}%`;
    if (goldEl) goldEl.textContent = `${state.gold}g`;
    if (waterFillEl) waterFillEl.style.width = `${Math.max(0, Math.min(100, (state.waterLevel / state.maxWater) * 100))}%`;
    if (seedInput) seedInput.value = String(state.seed);
    if (posReadoutEl) {
      posReadoutEl.textContent = `Tile (${Math.floor(state.player.x)}, ${Math.floor(state.player.y)})`;
    }
  }

  function selectSlot(idx) {
    state.slotIndex = Math.max(0, Math.min(HOTBAR_SLOTS.length - 1, idx));
    const slot = HOTBAR_SLOTS[state.slotIndex];
    hotbarBtns.forEach((b, i) => b.classList.toggle('active', i === state.slotIndex));
    if (hotbarLabelEl) hotbarLabelEl.textContent = slot.label;
    if (useIconEl) useIconEl.src = slot.icon;
  }

  function buildWorldFromSeed(seedNum) {
    const cleanSeed = Math.max(1, Math.min(9999999, Math.floor(Number(seedNum) || 446212)));
    state.seed = cleanSeed;
    state.day = 1;
    state.energy = 100;
    state.waterLevel = 150;
    state.gold = 250;
    state.harvests = 0;
    state.mutationsCollected = 0;
    state.grid.clear();
    state.fences.clear();
    state.pond.clear();
    state.solid.clear();
    state.deco = [];
    state.grassVariant.clear();
    state.popups = [];
    state.player.x = 11.5;
    state.player.y = 7.2;
    state.player.dir = 'down';
    state.player.target = null;

    const rng = mulberry32(cleanSeed);

    // Outer forest border ring (solid)
    for (let x = 0; x < COLS; x++) {
      state.solid.add(key(x, 0));
      state.solid.add(key(x, ROWS - 1));
    }
    for (let y = 0; y < ROWS; y++) {
      state.solid.add(key(0, y));
      state.solid.add(key(COLS - 1, y));
    }

    // Grass variants matching WorldConfig.TILE_PLAINS_VARIANTS
    const variants = [
      [1, 1],
      [1, 1],
      [5, 2],
      [5, 3],
    ];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        state.grassVariant.set(key(x, y), variants[Math.floor(rng() * variants.length)]);
      }
    }

    // Natural 3x3 autotiled pond in SE corner (19..21, 10..12)
    for (let py = 10; py <= 12; py++) {
      for (let px = 19; px <= 21; px++) {
        state.pond.add(key(px, py));
        state.solid.add(key(px, py));
      }
    }

    // Solid building footprints:
    // Tent (4..7, 2..3), Campfire (9, 5), Workbench (4, 5), Chest (8, 5),
    // Water Pool (13..15, 2..3), Sakura (17..18, 2..3), Torches (9, 6) & (13, 6), Teddy (13, 5)
    for (let x = 4; x <= 7; x++) for (let y = 2; y <= 3; y++) state.solid.add(key(x, y));
    for (let x = 13; x <= 15; x++) for (let y = 2; y <= 3; y++) state.solid.add(key(x, y));
    for (let x = 17; x <= 18; x++) for (let y = 2; y <= 3; y++) state.solid.add(key(x, y));
    state.solid.add(key(9, 4));
    state.solid.add(key(4, 5));
    state.solid.add(key(8, 5));
    state.solid.add(key(9, 6));
    state.solid.add(key(13, 6));
    state.solid.add(key(13, 5));

    // Dirt Cross-Pathway (x = 11..12 vertical, y = 7..8 horizontal)
    for (let x = 4; x <= 19; x++) {
      state.grid.set(key(x, 7), { path: true });
      state.grid.set(key(x, 8), { path: true });
    }
    for (let y = 3; y <= 13; y++) {
      state.grid.set(key(11, y), { path: true });
      state.grid.set(key(12, y), { path: true });
    }

    // Autotiled Wooden Fence perimeter framing crop beds
    for (let fx = 3; fx <= 18; fx++) {
      if (fx >= 10 && fx <= 13) continue;
      state.fences.add(key(fx, 13));
      state.solid.add(key(fx, 13));
    }
    for (let fy = 10; fy <= 13; fy++) {
      state.fences.add(key(3, fy));
      state.solid.add(key(3, fy));
      state.fences.add(key(18, fy));
      state.solid.add(key(18, fy));
    }

    // Seeded meadow wildflowers & pebbles
    for (let y = 1; y < ROWS - 1; y++) {
      for (let x = 1; x < COLS - 1; x++) {
        if (state.solid.has(key(x, y)) || state.grid.has(key(x, y))) continue;
        if (y >= 9 && y <= 12 && ((x >= 5 && x <= 9) || (x >= 14 && x <= 17))) continue;
        const r = rng();
        if (r < 0.14) {
          state.deco.push({ x, y, kind: r < 0.09 ? 'flower' : 'pebble', hue: rng() > 0.5 ? '#ffd97d' : '#a78bfa' });
        }
      }
    }

    // Preset seeded crop beds (5..9, 10..12 and 14..17, 10..12)
    const cropPool = ['turnip', 'strawberry', 'pineapple', 'corn'];
    const westBeds = [];
    const eastBeds = [];
    for (let y = 10; y <= 12; y++) {
      for (let x = 5; x <= 9; x++) westBeds.push([x, y]);
      for (let x = 14; x <= 17; x++) eastBeds.push([x, y]);
    }

    westBeds.forEach(([x, y], idx) => {
      const crop = cropPool[(idx + Math.floor(rng() * 4)) % cropPool.length];
      const growth = idx < 5 ? 100 : rng() > 0.45 ? 60 : 20;
      const cell = { tilled: true, watered: true, crop, growth, mutation: null };
      if (idx === 1) {
        cell.crop = 'strawberry';
        cell.growth = 100;
        cell.mutation = 'Golden';
      }
      state.grid.set(key(x, y), cell);
    });

    eastBeds.forEach(([x, y], idx) => {
      const crop = cropPool[(idx + 2 + Math.floor(rng() * 4)) % cropPool.length];
      const growth = idx < 4 ? 100 : rng() > 0.4 ? 60 : 20;
      const cell = {
        tilled: true,
        watered: state.weather === 'rain' || state.weather === 'storm' || rng() > 0.35,
        crop,
        growth,
        mutation: null,
      };
      if (idx === 2) {
        cell.crop = 'pineapple';
        cell.growth = 100;
        cell.mutation = 'Shocked';
      }
      state.grid.set(key(x, y), cell);
    });

    selectSlot(state.slotIndex);
    syncHud();
    setStatus(`Seed #${cleanSeed} active. Move with WASD or the on-screen Joystick, Use (Space), Interact (E).`);
  }

  function applyWeather(newWeather) {
    state.weather = newWeather;
    weatherBtns.forEach((b) => {
      const active = b.dataset.weather === newWeather;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    if (newWeather === 'rain' || newWeather === 'storm') {
      for (const cell of state.grid.values()) {
        if (cell.tilled) cell.watered = true;
      }
      setStatus(
        newWeather === 'storm'
          ? 'Astral Storm active: crops auto-watered with Shocked mutation chance.'
          : 'Rain active: crops auto-watered with Wet mutation chance.'
      );
    } else if (newWeather === 'frost') {
      setStatus('Frost Mist active: Campfire radiates warmth. Watered crops can turn Chilled.');
    } else {
      setStatus('Sunny Spring: watered crops can shimmer Golden at dawn.');
    }
  }

  function restInTent() {
    state.day += 1;
    state.energy = state.maxEnergy;
    let grownCount = 0;
    let mutCount = 0;
    const rng = mulberry32(state.seed + state.day * 97);
    const mutInfo = WEATHER_MUTATIONS[state.weather];

    for (const cell of state.grid.values()) {
      if (cell.tilled && cell.crop) {
        if (cell.watered && cell.growth < 100) {
          cell.growth = Math.min(100, cell.growth + 50);
          grownCount++;
          if (cell.growth >= 100 && !cell.mutation && rng() < 0.4) {
            cell.mutation = mutInfo.name;
            mutCount++;
          }
        }
        cell.watered = state.weather === 'rain' || state.weather === 'storm';
      }
    }

    addPopup(5.8 * TILE, 2.2 * TILE, `Day ${state.day} Dawn!`, '#7cc4ff');
    syncHud();
    setStatus(
      `Rested in Explorer Tent to Day ${state.day}. ${grownCount} crop(s) grew${mutCount ? `, ${mutCount} mutated (${mutInfo.name})!` : '.'}`
    );
  }

  function getFacedTile() {
    const px = Math.floor(state.player.x);
    const py = Math.floor(state.player.y);
    const offsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const [dx, dy] = offsets[state.player.dir] || [0, 1];
    return [px + dx, py + dy];
  }

  function getNearbyInteractable() {
    const px = Math.floor(state.player.x);
    const py = Math.floor(state.player.y);
    const [fx, fy] = getFacedTile();

    if ((fx >= 4 && fx <= 7 && fy >= 2 && fy <= 3) || (px >= 3 && px <= 8 && py >= 1 && py <= 4)) {
      return { kind: 'tent', label: 'Rest in Tent', tx: 5.5, ty: 2.0 };
    }
    if ((fx === 9 && fy === 4) || Math.hypot(state.player.x - 9.5, state.player.y - 4.5) < 1.8) {
      return { kind: 'campfire', label: 'Campfire', tx: 9.5, ty: 4.0 };
    }
    if ((fx === 8 && fy === 5) || Math.hypot(state.player.x - 8.5, state.player.y - 5.5) < 1.7) {
      return { kind: 'chest', label: 'Storage Chest', tx: 8.5, ty: 5.0 };
    }
    if ((fx === 4 && fy === 5) || Math.hypot(state.player.x - 4.5, state.player.y - 5.5) < 1.7) {
      return { kind: 'workbench', label: 'Workbench', tx: 4.5, ty: 5.0 };
    }
    if ((fx >= 13 && fx <= 15 && fy >= 2 && fy <= 3) || state.pond.has(key(fx, fy))) {
      return { kind: 'water', label: 'Refill Can', tx: fx + 0.5, ty: fy };
    }
    const fCell = state.grid.get(key(fx, fy));
    if (fCell && fCell.crop && fCell.growth >= 100) {
      return { kind: 'harvest', label: 'Harvest', tx: fx + 0.5, ty: fy };
    }
    return null;
  }

  function harvestCell(tx, ty, cell) {
    const def = CROPS[cell.crop];
    const earned = def.price + (cell.mutation ? def.mutBonus : 0);
    state.gold += earned;
    state.harvests += 1;
    if (cell.mutation) state.mutationsCollected += 1;
    const mutLabel = cell.mutation ? `${cell.mutation} ` : '';
    addPopup((tx + 0.5) * TILE, ty * TILE, `+${earned}g ${mutLabel}${def.label}`, cell.mutation ? '#64f4ff' : '#ffd97d');
    setStatus(`Harvested ${mutLabel}${def.label} for +${earned}g!`);
    cell.crop = null;
    cell.growth = 0;
    cell.mutation = null;
    syncHud();
  }

  function doInteract() {
    const target = getNearbyInteractable();
    if (!target) {
      const [fx, fy] = getFacedTile();
      const c = state.grid.get(key(fx, fy));
      if (c && c.crop && c.growth < 100) {
        setStatus(`${CROPS[c.crop].label} is ${c.growth}% grown. Water it and Rest in the Explorer Tent.`);
      } else {
        setStatus('Walk near the Explorer Tent, Campfire, Chest, Water Pool, or a ripe crop to interact.');
      }
      return;
    }
    if (target.kind === 'tent') restInTent();
    else if (target.kind === 'campfire') {
      state.campfireLit = !state.campfireLit;
      addPopup(9.5 * TILE, 4 * TILE, state.campfireLit ? 'Campfire stoked!' : 'Embers banked', '#ffd97d');
      setStatus(state.campfireLit ? 'Campfire lit: radiating cozy warmth.' : 'Campfire banked.');
    } else if (target.kind === 'chest') {
      addPopup(8.5 * TILE, 5 * TILE, `${state.harvests} stored`, '#7cc4ff');
      setStatus(`Storage Chest: ${state.harvests} crop(s) harvested (${state.mutationsCollected} mutated), ${state.gold}g.`);
    } else if (target.kind === 'workbench') {
      addPopup(4.5 * TILE, 5 * TILE, 'Workbench ready!', '#a78bfa');
      setStatus('Artisan Workbench: upgrade tools & craft buildings in the full Android game.');
    } else if (target.kind === 'water') {
      state.waterLevel = state.maxWater;
      addPopup(target.tx * TILE, target.ty * TILE, 'Water refilled!', '#7cc4ff');
      setStatus('Blessed Watering Can refilled (150/150).');
      syncHud();
    } else if (target.kind === 'harvest') {
      const [fx, fy] = getFacedTile();
      const c = state.grid.get(key(fx, fy));
      if (c && c.crop && c.growth >= 100) harvestCell(fx, fy, c);
    }
  }

  function doUseEquipped(txOverride = null, tyOverride = null) {
    const [tx, ty] = txOverride !== null ? [txOverride, tyOverride] : getFacedTile();
    if (tx <= 0 || tx >= COLS - 1 || ty <= 0 || ty >= ROWS - 1) return;
    if (state.pond.has(key(tx, ty)) || (tx >= 13 && tx <= 15 && ty >= 2 && ty <= 3)) {
      state.waterLevel = state.maxWater;
      addPopup((tx + 0.5) * TILE, ty * TILE, 'Water refilled!', '#7cc4ff');
      syncHud();
      return;
    }
    if (state.solid.has(key(tx, ty))) return;

    const k = key(tx, ty);
    const cell = state.grid.get(k);
    if (cell && cell.path) return;

    const slot = HOTBAR_SLOTS[state.slotIndex];
    if (cell && cell.crop && cell.growth >= 100 && (slot.id === 'sickle' || slot.id === 'hoe' || slot.id === 'water')) {
      harvestCell(tx, ty, cell);
      return;
    }

    if (slot.id === 'hoe') {
      if (state.energy < 2) {
        setStatus('Low energy! Rest in the Explorer Tent.');
        return;
      }
      if (!cell) {
        state.energy -= 2;
        state.grid.set(k, {
          tilled: true,
          watered: state.weather === 'rain' || state.weather === 'storm',
          crop: null,
          growth: 0,
          mutation: null,
        });
        addPopup((tx + 0.5) * TILE, ty * TILE, 'Tilled!', '#c29b61');
        setStatus('Soil tilled! Select a seed packet (keys 3-6) to plant.');
        syncHud();
      }
    } else if (slot.id === 'water') {
      if (!cell || !cell.tilled) {
        setStatus('Aim at tilled soil to water.');
        return;
      }
      if (state.waterLevel <= 0) {
        setStatus('Watering Can empty! Refill at the Water Pool or Pond.');
        return;
      }
      state.waterLevel = Math.max(0, state.waterLevel - 2);
      cell.watered = true;
      addPopup((tx + 0.5) * TILE, ty * TILE, 'Watered', '#7cc4ff');
      setStatus('Watered soil! Rest in the Explorer Tent to advance crop growth.');
      syncHud();
    } else if (slot.kind === 'seed') {
      if (!cell || !cell.tilled) {
        setStatus('Use the Blessed Hoe (key 1) to till grass first.');
        return;
      }
      if (cell.crop) {
        setStatus(`Already growing ${CROPS[cell.crop].label} (${cell.growth}%).`);
        return;
      }
      cell.crop = slot.id;
      cell.growth = 0;
      cell.mutation = null;
      addPopup((tx + 0.5) * TILE, ty * TILE, `Planted ${CROPS[slot.id].label}`, '#6ee7b7');
      setStatus(`Planted ${CROPS[slot.id].label}. Water it and Rest in the Tent.`);
    } else if (slot.id === 'sickle') {
      if (cell && cell.crop && cell.growth < 100) {
        setStatus(`${CROPS[cell.crop].label} is ${cell.growth}% grown.`);
      } else {
        setStatus('Face a ripe crop to harvest, or switch hotbar slots (1-7).');
      }
    }
  }

  // Global window keyboard controls (instant WASD / 1-7 / Space / E without requiring canvas click first)
  const heldKeys = new Set();
  let demoEngaged = false;

  function isTypingInForm(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  function onKeyDown(e) {
    if (isTypingInForm(document.activeElement)) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '7') {
      selectSlot(Number(k) - 1);
      return;
    }
    if (['w', 'a', 's', 'd'].includes(k)) {
      heldKeys.add(k);
      demoEngaged = true;
      return;
    }
    if (demoEngaged && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault();
      heldKeys.add(k);
      return;
    }
    if (k === 'e') {
      doInteract();
      return;
    }
    if (demoEngaged && k === ' ') {
      e.preventDefault();
      doUseEquipped();
    }
  }

  function onKeyUp(e) {
    heldKeys.delete(e.key.toLowerCase());
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Virtual Touch/Mouse Joystick
  if (joystickZone && joystickKnob) {
    let joyPointerId = null;
    const maxDist = 26;

    const updateJoystick = (clientX, clientY) => {
      const rect = joystickZone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxDist) {
        dx = (dx / dist) * maxDist;
        dy = (dy / dist) * maxDist;
      }
      joystickKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      state.joyVec.x = dist > 5 ? dx / maxDist : 0;
      state.joyVec.y = dist > 5 ? dy / maxDist : 0;
    };

    const resetJoystick = () => {
      joyPointerId = null;
      joystickKnob.style.transform = 'translate(0px, 0px)';
      state.joyVec.x = 0;
      state.joyVec.y = 0;
    };

    joystickZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      demoEngaged = true;
      joyPointerId = e.pointerId;
      joystickZone.setPointerCapture(e.pointerId);
      updateJoystick(e.clientX, e.clientY);
    });
    joystickZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== joyPointerId) return;
      updateJoystick(e.clientX, e.clientY);
    });
    joystickZone.addEventListener('pointerup', (e) => {
      if (e.pointerId === joyPointerId) resetJoystick();
    });
    joystickZone.addEventListener('pointercancel', resetJoystick);
  }

  // Canvas tap-to-walk / tap-to-act
  canvas.addEventListener('pointerdown', (e) => {
    demoEngaged = true;
    canvas.focus({ preventScroll: true });
    const rect = canvas.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * VIEW_W + state.camX;
    const wy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * VIEW_H + state.camY;
    const tx = Math.floor(wx / TILE);
    const ty = Math.floor(wy / TILE);
    if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return;

    const dx = tx + 0.5 - state.player.x;
    const dy = ty + 0.5 - state.player.y;
    if (Math.abs(dx) > Math.abs(dy)) state.player.dir = dx >= 0 ? 'right' : 'left';
    else state.player.dir = dy >= 0 ? 'down' : 'up';

    // Direct tent/campfire/chest/ripe-crop/within-reach interaction
    if (tx >= 4 && tx <= 7 && ty >= 2 && ty <= 3) {
      restInTent();
      return;
    }
    const cell = state.grid.get(key(tx, ty));
    if (cell && cell.crop && cell.growth >= 100 && Math.hypot(dx, dy) <= 2.6) {
      harvestCell(tx, ty, cell);
      return;
    }
    if (Math.hypot(dx, dy) <= 1.8) {
      doUseEquipped(tx, ty);
      return;
    }
    // Otherwise walk smoothly toward tapped tile
    state.player.target = { x: tx + 0.5, y: ty + 0.5, tx, ty };
  });

  hotbarBtns.forEach((b, i) => b.addEventListener('click', () => selectSlot(i)));
  if (useBtn) useBtn.addEventListener('click', () => doUseEquipped());
  if (interactBtn) interactBtn.addEventListener('click', () => doInteract());
  weatherBtns.forEach((b) => b.addEventListener('click', () => applyWeather(b.dataset.weather)));

  if (newSeedBtn) {
    newSeedBtn.addEventListener('click', () => buildWorldFromSeed(Math.floor(100000 + Math.random() * 899999)));
  }
  if (seedInput) {
    seedInput.addEventListener('change', () => buildWorldFromSeed(seedInput.value));
  }
  if (fullscreenBtn && stageWrap) {
    fullscreenBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) stageWrap.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });
  }

  function tryMove(dx, dy, dt) {
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
      state.player.moving = false;
      state.player.walkFrame = 0;
      return;
    }
    state.player.moving = true;
    const len = Math.hypot(dx, dy);
    const speed = 4.6;
    const stepX = (dx / len) * speed * dt;
    const stepY = (dy / len) * speed * dt;
    const curCell = state.grid.get(key(Math.floor(state.player.x), Math.floor(state.player.y)));
    const mult = curCell && curCell.path ? 1.2 : 1.0;

    const candX = Math.max(1.2, Math.min(COLS - 1.2, state.player.x + stepX * mult));
    const candY = Math.max(1.2, Math.min(ROWS - 1.2, state.player.y + stepY * mult));

    if (!state.solid.has(key(Math.floor(candX), Math.floor(state.player.y)))) state.player.x = candX;
    if (!state.solid.has(key(Math.floor(state.player.x), Math.floor(candY)))) state.player.y = candY;

    if (Math.abs(dx) >= Math.abs(dy)) state.player.dir = dx > 0 ? 'right' : 'left';
    else state.player.dir = dy > 0 ? 'down' : 'up';

    state.player.walkTimer += dt;
    if (state.player.walkTimer >= 0.14) {
      state.player.walkTimer = 0;
      state.player.walkFrame = (state.player.walkFrame + 1) % 4;
    }
  }

  function drawAtlasTile(img, ax, ay, dx, dy) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    ctx.drawImage(img, ax * TILE, ay * TILE, TILE, TILE, dx, dy, TILE, TILE);
  }

  function getPathAtlasCoord(x, y) {
    const has = (nx, ny) => Boolean(state.grid.get(key(nx, ny))?.path);
    const n = has(x, y - 1);
    const s = has(x, y + 1);
    const w = has(x - 1, y);
    const e = has(x + 1, y);
    const col = !w ? 0 : !e ? 2 : 1;
    const row = !n ? 0 : !s ? 2 : 1;
    return [col, row];
  }

  function getWaterAtlasCoord(x, y) {
    const n = state.pond.has(key(x, y - 1));
    const s = state.pond.has(key(x, y + 1));
    const w = state.pond.has(key(x - 1, y));
    const e = state.pond.has(key(x + 1, y));
    if (n && s && w && e) return [3, 2];
    const col = !w ? 0 : !e ? 2 : 1;
    const row = !n ? 0 : !s ? 2 : 1;
    return [col, row];
  }

  function getBorderAtlasCoord(x, y) {
    if (x === 0 && y === 0) return [0, 0];
    if (x === COLS - 1 && y === 0) return [3, 0];
    if (x === 0 && y === ROWS - 1) return [0, 2];
    if (x === COLS - 1 && y === ROWS - 1) return [3, 2];
    if (y === 0) return [x % 2 === 0 ? 1 : 2, 0];
    if (y === ROWS - 1) return [x % 2 === 0 ? 1 : 2, 2];
    if (x === 0) return [4, 1];
    if (x === COLS - 1) return [4, 2];
    return [0, 3];
  }

  function render(elapsed, dt) {
    // Follow camera smoothly clamped to world bounds
    const targetCamX = Math.max(0, Math.min(COLS * TILE - VIEW_W, state.player.x * TILE - VIEW_W / 2));
    const targetCamY = Math.max(0, Math.min(ROWS * TILE - VIEW_H, state.player.y * TILE - VIEW_H / 2));
    state.camX += (targetCamX - state.camX) * 0.16;
    state.camY += (targetCamY - state.camY) * 0.16;

    ctx.save();
    ctx.scale(SCALE, SCALE);
    ctx.translate(-Math.round(state.camX), -Math.round(state.camY));
    ctx.imageSmoothingEnabled = false;

    // 1. Real Grassland Tilemap + Border + Autotiled Pond + Dirt Pathways + Soil
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const px = x * TILE;
        const py = y * TILE;
        const gv = state.grassVariant.get(key(x, y)) || [1, 1];
        drawAtlasTile(sprites.grassland, gv[0], gv[1], px, py);

        if (x === 0 || x === COLS - 1 || y === 0 || y === ROWS - 1) {
          const [bx, by] = getBorderAtlasCoord(x, y);
          drawAtlasTile(sprites.borderAtlas, bx, by, px, py);
          continue;
        }

        if (state.pond.has(key(x, y))) {
          const [wx, wy] = getWaterAtlasCoord(x, y);
          drawAtlasTile(sprites.grassland, wx, wy, px, py);
          continue;
        }

        const cell = state.grid.get(key(x, y));
        if (cell) {
          if (cell.path) {
            const [ax, ay] = getPathAtlasCoord(x, y);
            drawAtlasTile(sprites.pathAtlas, ax, ay, px, py);
          } else if (cell.tilled) {
            const img = cell.watered ? sprites.soilWatered : sprites.soilTilled;
            if (img.complete && img.naturalWidth > 0) ctx.drawImage(img, px, py, TILE, TILE);
          }
        }
      }
    }

    // 2. Meadow flowers & pebbles
    for (const d of state.deco) {
      const cx = d.x * TILE + 8;
      const cy = d.y * TILE + 8;
      if (d.kind === 'flower') {
        ctx.fillStyle = '#3b8c4e';
        ctx.fillRect(cx - 1, cy, 2, 3);
        ctx.fillStyle = d.hue;
        ctx.fillRect(cx - 2, cy - 2, 4, 3);
      } else {
        ctx.fillStyle = '#8b95ad';
        ctx.fillRect(cx - 2, cy, 4, 2);
      }
    }

    // 3. Faced-tile reticle
    const [fx, fy] = getFacedTile();
    if (fx > 0 && fx < COLS - 1 && fy > 0 && fy < ROWS - 1) {
      ctx.strokeStyle = 'rgba(124, 196, 255, 0.85)';
      ctx.lineWidth = 1;
      ctx.strokeRect(fx * TILE + 0.5, fy * TILE + 0.5, TILE - 1, TILE - 1);
    }

    // 4. Y-Sorted Drawables (Buildings, Fences, Crops, Player)
    const drawables = [];

    // Explorer Tent
    drawables.push({
      sortY: 4 * TILE,
      draw: () => {
        if (sprites.tent.complete && sprites.tent.naturalWidth > 0) {
          ctx.drawImage(sprites.tent, 4 * TILE - 4, 1.2 * TILE, 4 * TILE + 8, 2.8 * TILE);
        }
      },
    });

    // Workbench, Chest, Teddy, Torches
    drawables.push({
      sortY: 6 * TILE,
      draw: () => {
        if (sprites.workbench.complete) ctx.drawImage(sprites.workbench, 4 * TILE, 4.7 * TILE, 20, 18);
      },
    });
    drawables.push({
      sortY: 6 * TILE,
      draw: () => {
        if (sprites.chest.complete) ctx.drawImage(sprites.chest, 8 * TILE, 4.9 * TILE, 16, 15);
      },
    });
    drawables.push({
      sortY: 6 * TILE,
      draw: () => {
        if (sprites.teddyGold.complete) ctx.drawImage(sprites.teddyGold, 13 * TILE, 4.7 * TILE, 16, 18);
      },
    });
    [
      [9, 6],
      [13, 6],
    ].forEach(([tx, ty]) => {
      drawables.push({
        sortY: (ty + 1) * TILE,
        draw: () => {
          if (sprites.torchPost.complete) ctx.drawImage(sprites.torchPost, tx * TILE - 1, ty * TILE - 8, 18, 24);
        },
      });
    });

    // Sanctuary Water Pool + animated ripples & koi
    drawables.push({
      sortY: 4 * TILE,
      draw: () => {
        if (sprites.waterPool.complete) ctx.drawImage(sprites.waterPool, 13 * TILE, 1.8 * TILE, 3.2 * TILE, 2.4 * TILE);
        const pulse = (Math.sin(elapsed * 3) + 1) * 0.5;
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.28 + pulse * 0.28})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(14.6 * TILE, 3.0 * TILE, 4 + pulse * 3, 2 + pulse * 1.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ff8c3b';
        ctx.fillRect(14.6 * TILE + Math.cos(elapsed * 2) * 5, 3.0 * TILE + Math.sin(elapsed * 2) * 3, 2, 2);
      },
    });

    // Sakura Tree
    drawables.push({
      sortY: 4 * TILE,
      draw: () => {
        if (sprites.sakuraTree.complete) ctx.drawImage(sprites.sakuraTree, 16.8 * TILE, 1.0 * TILE, 2.5 * TILE, 3.1 * TILE);
      },
    });

    // Campfire + Warmth Aura
    drawables.push({
      sortY: 5 * TILE,
      draw: () => {
        if (sprites.campfire.complete) ctx.drawImage(sprites.campfire, 8.85 * TILE, 3.85 * TILE, 20, 20);
        if (state.campfireLit) {
          const flicker = 0.14 + Math.sin(elapsed * 11) * 0.04;
          const grad = ctx.createRadialGradient(9.5 * TILE, 4.4 * TILE, 2, 9.5 * TILE, 4.4 * TILE, 26);
          grad.addColorStop(0, `rgba(255, 190, 80, ${flicker + 0.18})`);
          grad.addColorStop(1, 'rgba(255, 140, 40, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(9.5 * TILE, 4.4 * TILE, 26, 0, Math.PI * 2);
          ctx.fill();
          for (const em of state.embers) {
            const t = (elapsed * 0.8 + em.offset) % 1;
            ctx.fillStyle = `rgba(255, 217, 125, ${1 - t})`;
            ctx.fillRect(9.5 * TILE + Math.sin(elapsed * 4 + em.offset * 10) * 3, 4.3 * TILE - t * 14, 1.2, 1.2);
          }
        }
      },
    });

    // Autotiled Wooden Fences
    for (const fKey of state.fences) {
      const [fx0, fy0] = fKey.split(',').map(Number);
      const mask =
        (state.fences.has(key(fx0, fy0 - 1)) ? 1 : 0) |
        (state.fences.has(key(fx0 + 1, fy0)) ? 2 : 0) |
        (state.fences.has(key(fx0, fy0 + 1)) ? 4 : 0) |
        (state.fences.has(key(fx0 - 1, fy0)) ? 8 : 0);
      drawables.push({
        sortY: (fy0 + 1) * TILE,
        draw: () => {
          if (sprites.fenceAtlas.complete && sprites.fenceAtlas.naturalWidth > 0) {
            ctx.drawImage(sprites.fenceAtlas, mask * 16, 0, 16, 24, fx0 * TILE, fy0 * TILE - 8, 16, 24);
          }
        },
      });
    }

    // Crops
    for (const [k, cell] of state.grid.entries()) {
      if (!cell.crop) continue;
      const [cx, cy] = k.split(',').map(Number);
      const stageIdx = cell.growth >= 100 ? 2 : cell.growth >= 50 ? 1 : 0;
      const cropImg = sprites.crops[cell.crop]?.[stageIdx];
      drawables.push({
        sortY: (cy + 1) * TILE,
        draw: () => {
          if (cropImg && cropImg.complete) ctx.drawImage(cropImg, cx * TILE, cy * TILE - 3, TILE, TILE + 3);
          if (cell.mutation) {
            const mutColor =
              cell.mutation === 'Golden'
                ? '#ffd97d'
                : cell.mutation === 'Shocked'
                  ? '#64f4ff'
                  : cell.mutation === 'Chilled'
                    ? '#c4b5fd'
                    : '#7cc4ff';
            const sparkY = cy * TILE + 2 + Math.sin(elapsed * 5 + cx) * 2;
            ctx.fillStyle = mutColor;
            ctx.fillRect(cx * TILE + 11, sparkY, 2.5, 2.5);
            ctx.fillRect(cx * TILE + 3, cy * TILE + 10, 2, 2);
          }
        },
      });
    }

    // Player
    drawables.push({
      sortY: state.player.y * TILE + 2,
      draw: () => {
        const dirMap = {
          down: sprites.playerDown,
          up: sprites.playerUp,
          left: sprites.playerLeft,
          right: sprites.playerRight,
        };
        const pImg = dirMap[state.player.dir] || sprites.playerDown;
        if (pImg && pImg.complete && pImg.naturalWidth > 0) {
          const fw = pImg.naturalWidth / 4;
          const fh = pImg.naturalHeight;
          const frame = state.player.moving ? state.player.walkFrame : 0;
          const dw = 14;
          const dh = Math.round((fh / fw) * dw);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
          ctx.beginPath();
          ctx.ellipse(state.player.x * TILE, state.player.y * TILE + 2, 5, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(pImg, frame * fw, 0, fw, fh, state.player.x * TILE - dw / 2, state.player.y * TILE - dh + 3, dw, dh);
        }
      },
    });

    drawables.sort((a, b) => a.sortY - b.sortY);
    for (const d of drawables) d.draw();

    // 5. Sakura Petals
    ctx.fillStyle = 'rgba(255, 183, 213, 0.85)';
    for (const p of state.petals) {
      p.y += 9 * dt;
      p.x -= 4 * dt;
      if (p.y > 4.5 * TILE) {
        p.y = 1.3 * TILE;
        p.x = 16.8 * TILE + Math.random() * 34;
      }
      ctx.fillRect(p.x + Math.sin(elapsed * 2 + p.phase) * 2, p.y, 1.8, 1.2);
    }

    // 6. Floating In-World [E] Action Hint
    const nearby = getNearbyInteractable();
    if (interactBtn) interactBtn.classList.toggle('pulse-ready', Boolean(nearby));
    if (nearby) {
      const hx = nearby.tx * TILE;
      const hy = nearby.ty * TILE - 4;
      const txt = `[E] ${nearby.label}`;
      ctx.font = 'bold 5.5px Inter, sans-serif';
      const w = ctx.measureText(txt).width + 8;
      ctx.fillStyle = 'rgba(246, 235, 212, 0.94)';
      ctx.fillRect(hx - w / 2, hy - 8, w, 9);
      ctx.strokeStyle = '#8b5a2b';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(hx - w / 2, hy - 8, w, 9);
      ctx.fillStyle = '#2d1a0b';
      ctx.textAlign = 'center';
      ctx.fillText(txt, hx, hy - 1.8);
    }

    // 7. Floating World Popups
    ctx.font = 'bold 5.5px Inter, sans-serif';
    ctx.textAlign = 'center';
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y -= 9 * dt;
      pop.life -= dt;
      if (pop.life <= 0) {
        state.popups.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.min(1, pop.life * 1.4);
      ctx.fillStyle = '#08090e';
      ctx.fillText(pop.text, pop.x + 0.5, pop.y + 0.5);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // 8. Screen-Space Weather Overlays
    ctx.save();
    ctx.scale(SCALE, SCALE);
    if (state.weather === 'rain' || state.weather === 'storm') {
      ctx.fillStyle = state.weather === 'storm' ? 'rgba(10, 18, 42, 0.24)' : 'rgba(14, 24, 52, 0.14)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.strokeStyle = 'rgba(124, 196, 255, 0.58)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (const r of state.raindrops) {
        r.y += r.speed * dt;
        r.x -= 22 * dt;
        if (r.y > VIEW_H) {
          r.y = 0;
          r.x = Math.random() * VIEW_W;
        }
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - 1.5, r.y + 4.5);
      }
      ctx.stroke();
      if (state.weather === 'storm' && !reducedMotion) {
        state.flashTimer -= dt;
        if (state.flashTimer <= -4.2) state.flashTimer = 0.12;
        if (state.flashTimer > 0) {
          ctx.fillStyle = 'rgba(200, 242, 255, 0.28)';
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        }
      }
    } else if (state.weather === 'frost') {
      ctx.fillStyle = 'rgba(167, 139, 250, 0.14)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    ctx.restore();
  }

  buildWorldFromSeed(446212);

  let rafId = 0;
  let last = performance.now();
  let elapsed = 0;

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) {
      last = now;
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;

    let dx = state.joyVec.x;
    let dy = state.joyVec.y;
    if (heldKeys.has('w') || heldKeys.has('arrowup')) dy -= 1;
    if (heldKeys.has('s') || heldKeys.has('arrowdown')) dy += 1;
    if (heldKeys.has('a') || heldKeys.has('arrowleft')) dx -= 1;
    if (heldKeys.has('d') || heldKeys.has('arrowright')) dx += 1;

    if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
      state.player.target = null;
      tryMove(dx, dy, dt);
    } else if (state.player.target) {
      const tx = state.player.target.x - state.player.x;
      const ty = state.player.target.y - state.player.y;
      if (Math.hypot(tx, ty) < 1.1) {
        const tgt = state.player.target;
        state.player.target = null;
        tryMove(0, 0, dt);
        doUseEquipped(tgt.tx, tgt.ty);
      } else {
        tryMove(tx, ty, dt);
      }
    } else {
      tryMove(0, 0, dt);
    }

    if (posReadoutEl) {
      posReadoutEl.textContent = `Tile (${Math.floor(state.player.x)}, ${Math.floor(state.player.y)})`;
    }
    render(elapsed, dt);
  }

  rafId = requestAnimationFrame(tick);

  return {
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };
}
