/**
 * ============================================================================
 * NUSAPURA: CRISP MINIATURE 3D CITY DIORAMA (360° ORBIT)
 * ============================================================================
 * Bright, crisp Pocket City / SimCity-style animated 3D coastal diorama built
 * from the 5-kecamatan geography:
 *  1. Nusajaya   (West Coast - Teal accents)    : Pitched-roof homes & campus
 *  2. Sentral    (Center - Crimson accents)     : Balaikota dome, plaza, CBD towers
 *  3. Cakrawala  (East/SE - Amber accents)      : Industry, silos & Airport
 *  4. Bahari     (South Bay - Purple accents)   : Seaport cranes, cargo & islands
 *  5. Bukit Asri (North Hills - Green accents)  : Bright terraced hills & forest
 * ============================================================================
 */

const City3D = (function () {
  let isInitialized = false;
  let isOpen = false;
  let scene, camera, renderer, animFrameId, clock;
  let container, canvas;
  let raycaster, pointer;

  let orbit = {
    theta: 0.42,
    phi: 0.90,
    radius: 25,
    targetTheta: 0.42,
    targetPhi: 0.90,
    targetRadius: 25,
    center: { x: 0, y: 0.5, z: 0 },
    targetCenter: { x: 0, y: 0.5, z: 0 },
    autoRotate: true
  };

  let isDragging = false;
  let dragMoved = false;
  let lastPt = { x: 0, y: 0 };
  let pinchStartDist = 0;
  let pinchStartRadius = 25;

  let sunLight, ambientLight, hemiLight;
  const skyBgColors = { day: 0x60a5fa, sunset: 0xf97316, night: 0x0b1120 };
  const fogColors   = { day: 0xbae6fd, sunset: 0xfdba74, night: 0x0f172a };
  let buildingWindowMats = [];
  let nightGlowMeshes = [];
  let lampBulbs = [];

  let waterMesh = null;
  let waterBaseY = null;
  let foamMeshes = [];
  let clouds = [];
  let cars = [];
  let boats = [];
  let swayingTrees = [];
  let airplaneGroup = null;
  let planeAngle = 0;
  let flagMesh = null;

  let growthGroup = null;
  let lastGrowthSig = '';
  let districtHitboxes = [];
  let activeDistrictKey = null;

  const DISTRICT_FOCUS = {
    nusajaya:  { x: -6.2, y: 0.6, z: -0.6, theta: 0.95,  phi: 0.92, radius: 13.5 },
    sentral:   { x: -0.5, y: 1.5, z: -0.8, theta: 0.35,  phi: 0.90, radius: 12.5 },
    cakrawala: { x: 6.4,  y: 0.7, z: 0.8,  theta: -0.65, phi: 0.90, radius: 14.5 },
    bahari:    { x: -1.4, y: 0.5, z: 5.8,  theta: 0.22,  phi: 0.96, radius: 14.5 },
    bukitasri: { x: 1.4,  y: 1.6, z: -6.2, theta: -0.15, phi: 0.86, radius: 14.5 },
    overview:  { x: 0.0,  y: 0.5, z: 0.0,  theta: 0.42,  phi: 0.90, radius: 25 }
  };

  function getThree() {
    if (typeof THREE !== 'undefined') return THREE;
    if (typeof window !== 'undefined' && window.THREE) return window.THREE;
    return null;
  }

  /* ==================== CRISP 512px PROCEDURAL TEXTURES ==================== */
  function createDistrictGridTexture(grassHex, sidewalkHex, roadHex, accentHex, density) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    // Fresh bright grass/base
    ctx.fillStyle = grassHex;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle grass variation speckles
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
    }

    // Crisp city-block road grid with sidewalks & dashed markings
    const step = density === 'dense' ? 128 : (density === 'port' ? 170 : 128);
    const rw = density === 'park' ? 22 : 34;

    // Sidewalks
    ctx.fillStyle = sidewalkHex;
    for (let p = 0; p <= 512; p += step) {
      ctx.fillRect(p - rw / 2 - 8, 0, rw + 16, 512);
      ctx.fillRect(0, p - rw / 2 - 8, 512, rw + 16);
    }
    // Asphalt roads
    ctx.fillStyle = roadHex;
    for (let p = 0; p <= 512; p += step) {
      ctx.fillRect(p - rw / 2, 0, rw, 512);
      ctx.fillRect(0, p - rw / 2, 512, rw);
    }
    // Crisp white lane dashes
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 12]);
    for (let p = 0; p <= 512; p += step) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(512, p); ctx.stroke();
    }
    ctx.setLineDash([]);

    // Zebra crosswalk stripes near intersections
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    for (let x = step; x < 512; x += step) {
      for (let y = step; y < 512; y += step) {
        for (let s = -10; s <= 10; s += 7) {
          ctx.fillRect(x + s - 1, y - rw / 2 - 6, 3, 5);
          ctx.fillRect(x + s - 1, y + rw / 2 + 1, 3, 5);
        }
      }
    }

    // Subtle district border line
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 502);

    const THREE = getThree();
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function createWindowTexture(baseHex, accentHex, seed, bright) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 128, 256);

    // Subtle vertical facade stripes
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, 0, 14, 256);
    ctx.fillRect(114, 0, 14, 256);

    const cols = 4, rows = 9, px = 10, py = 10;
    const w = (128 - px * (cols + 1)) / cols;
    const h = (256 - py * (rows + 1)) / rows;
    for (let r = 0; r < rows; r++) {
      // Floor band accent
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(4, py + r * (h + py) - 4, 120, 2);
      ctx.globalAlpha = 1;
      for (let cl = 0; cl < cols; cl++) {
        const hv = Math.abs(Math.sin((r * 17 + cl * 31 + seed * 13) * 1.41));
        if (hv > (bright ? 0.28 : 0.42)) {
          ctx.fillStyle = hv > 0.72 ? '#fef08a' : (hv > 0.5 ? '#e0f2fe' : '#7dd3fc');
        } else {
          ctx.fillStyle = '#1e293b';
        }
        ctx.fillRect(px + cl * (w + px), py + r * (h + py), w, h);
      }
    }
    const THREE = getThree();
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function createHelipadTexture() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 128, 128);
    ctx.beginPath();
    ctx.arc(64, 64, 46, 0, Math.PI * 2);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', 64, 67);
    const THREE = getThree();
    return new THREE.CanvasTexture(c);
  }

  function createRunwayTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 3, 256, 2);
    ctx.fillRect(0, 59, 256, 2);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 10]);
    ctx.beginPath(); ctx.moveTo(20, 32); ctx.lineTo(236, 32); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f8fafc';
    for (let y = 10; y <= 50; y += 10) {
      ctx.fillRect(6, y, 12, 4);
      ctx.fillRect(238, y, 12, 4);
    }
    const THREE = getThree();
    return new THREE.CanvasTexture(c);
  }

  function init() {
    if (isInitialized) return;
    const THREE = getThree();
    if (!THREE) return;
    container = document.getElementById('office3dContainer');
    if (!container) return;

    clock = new THREE.Clock();
    raycaster = new THREE.Raycaster();
    pointer = new THREE.Vector2();

    scene = new THREE.Scene();
    scene.background = new THREE.Color(skyBgColors.day);
    scene.fog = new THREE.FogExp2(fogColors.day, 0.011);

    camera = new THREE.PerspectiveCamera(40, container.clientWidth / (container.clientHeight || 1), 0.5, 140);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(canvas);

    setupLighting(THREE);
    buildOceanAndRiver(THREE);
    buildIslandTerrainAndDistricts(THREE);
    buildDistrictLandmarks(THREE);
    buildRoadsBridgesAndLamps(THREE);
    buildLivingVehicles(THREE);
    buildClouds(THREE);
    bindControls();

    setTimeOfDay('day');
    isInitialized = true;
  }

  function setupLighting(THREE) {
    hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x4ade80, 0.85);
    scene.add(hemiLight);

    ambientLight = new THREE.AmbientLight(0xffffff, 0.36);
    scene.add(ambientLight);

    sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    sunLight.position.set(18, 28, 16);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 72;
    const d = 17;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0004;
    scene.add(sunLight);
  }

  function buildOceanAndRiver(THREE) {
    // Crystal turquoise animated ocean
    const wGeo = new THREE.PlaneGeometry(82, 82, 30, 30);
    wGeo.rotateX(-Math.PI / 2);
    waterBaseY = new Float32Array(wGeo.attributes.position.array.length / 3);
    for (let i = 0; i < waterBaseY.length; i++) {
      waterBaseY[i] = wGeo.attributes.position.getY(i);
    }
    const wMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.18,
      metalness: 0.16,
      flatShading: true
    });
    waterMesh = new THREE.Mesh(wGeo, wMat);
    waterMesh.position.y = -0.22;
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);

    // Winding crisp turquoise river
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.16,
      metalness: 0.2,
      emissive: 0x0284c7,
      emissiveIntensity: 0.16
    });
    const riverPts = [
      [0.6, -10.0], [1.1, -7.2], [2.4, -4.4], [2.9, -1.5],
      [2.5, 1.5], [2.9, 4.4], [3.5, 7.6]
    ];
    for (let i = 0; i < riverPts.length - 1; i++) {
      const [x1, z1] = riverPts[i];
      const [x2, z2] = riverPts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1) + 0.55;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, len), riverMat);
      seg.position.set((x1 + x2) / 2, 0.08, (z1 + z2) / 2);
      seg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      scene.add(seg);
    }
  }

  function addDistrictPad(THREE, key, x, z, w, d, h, grassHex, accentHex, density) {
    // Shallow white sea-foam ring around shoreline
    const foam = new THREE.Mesh(
      new THREE.BoxGeometry(w + 1.15, 0.06, d + 1.15),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65 })
    );
    foam.position.set(x, -0.14, z);
    scene.add(foam);
    foamMeshes.push(foam);

    // Warm cream sandy beach rim
    const sand = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.65, 0.36, d + 0.65),
      new THREE.MeshStandardMaterial({ color: 0xf5e6c8, roughness: 0.9 })
    );
    sand.position.set(x, -0.02, z);
    sand.receiveShadow = true;
    scene.add(sand);

    // Crisp city-block road-grid textured landmass
    const tex = createDistrictGridTexture(grassHex, '#e2e8f0', '#475569', accentHex, density);
    const sideMat = new THREE.MeshStandardMaterial({ color: 0xb59b76, roughness: 0.9 });
    const topMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 });
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    pad.position.set(x, h / 2, z);
    pad.receiveShadow = true;
    pad.castShadow = true;
    pad.userData = { districtKey: key };
    scene.add(pad);
    districtHitboxes.push(pad);

    // Crisp glowing district rim accent
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.14, 0.06, d + 0.14),
      new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.22, roughness: 0.4 })
    );
    rim.position.set(x, h - 0.02, z);
    scene.add(rim);
    nightGlowMeshes.push({ mat: rim.material, day: 0.18, night: 0.65 });
  }

  function buildIslandTerrainAndDistricts(THREE) {
    // Bright SimCity / Pocket City natural palettes with subtle district identities
    addDistrictPad(THREE, 'nusajaya',  -6.2, -0.8, 5.4, 7.6, 0.48, '#5bb974', '#14b8a6', 'normal');
    addDistrictPad(THREE, 'sentral',   -0.5, -0.9, 5.2, 6.2, 0.62, '#94a3b8', '#ef4444', 'dense');
    addDistrictPad(THREE, 'cakrawala',  6.5,  0.4, 5.6, 8.2, 0.52, '#a8b878', '#f59e0b', 'port');
    addDistrictPad(THREE, 'bahari',    -1.6,  5.0, 6.6, 4.6, 0.44, '#8db596', '#8b5cf6', 'port');
    addDistrictPad(THREE, 'bukitasri',  1.4, -6.4, 8.8, 4.8, 0.88, '#4ade80', '#16a34a', 'park');

    // Turquoise-rimmed bay islands (Kepulauan Bahari)
    const islMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.82, flatShading: true });
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xf5e6c8, roughness: 0.9 });
    [[-8.4, 6.5, 1.35], [-6.0, 8.4, 1.05], [1.6, 9.0, 1.15], [4.7, 8.3, 0.95]].forEach(([ix, iz, r]) => {
      const foam = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 1.18, r * 1.24, 0.05, 12),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65 })
      );
      foam.position.set(ix, -0.14, iz);
      scene.add(foam);
      foamMeshes.push(foam);

      const sand = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 1.12, 0.28, 10), sandMat);
      sand.position.set(ix, -0.02, iz);
      scene.add(sand);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.92, 0.36, 9), islMat);
      top.position.set(ix, 0.22, iz);
      top.receiveShadow = true;
      top.castShadow = true;
      scene.add(top);
      spawnLowPolyTree(THREE, ix, 0.4, iz, 0.95);
      spawnLowPolyTree(THREE, ix + 0.38, 0.4, iz - 0.25, 0.68);
    });
  }

  function spawnLowPolyTree(THREE, x, y, z, scale) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05 * scale, 0.07 * scale, 0.42 * scale, 5),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9 })
    );
    trunk.position.y = 0.21 * scale;
    g.add(trunk);

    const c1 = new THREE.Mesh(
      new THREE.ConeGeometry(0.34 * scale, 0.78 * scale, 6),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78, flatShading: true })
    );
    c1.position.y = 0.66 * scale;
    c1.castShadow = true;
    g.add(c1);

    const c2 = new THREE.Mesh(
      new THREE.ConeGeometry(0.24 * scale, 0.56 * scale, 6),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.72, flatShading: true })
    );
    c2.position.y = 0.98 * scale;
    g.add(c2);

    g.position.set(x, y, z);
    g.userData = { phase: Math.random() * Math.PI * 2, sway: 0.025 + Math.random() * 0.015 };
    scene.add(g);
    swayingTrees.push(g);
  }

  function spawnTieredSkyscraper(THREE, x, baseY, z, w, h, d, wallHex, accentHex, seed, districtKey, hasHelipad) {
    const tex = createWindowTexture(wallHex, accentHex, seed, true);
    const mat = new THREE.MeshStandardMaterial({
      map: tex, emissiveMap: tex, emissive: 0xfff7ed, emissiveIntensity: 0.14,
      roughness: 0.3, metalness: 0.28
    });
    buildingWindowMats.push(mat);

    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, baseY + h / 2, z);
    b.castShadow = true;
    b.receiveShadow = true;
    b.userData = { districtKey };
    scene.add(b);
    districtHitboxes.push(b);

    // Upper setback tier (much richer silhouette than a single box!)
    const t2h = h * 0.34;
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, t2h, d * 0.72), mat);
    t2.position.set(x, baseY + h + t2h / 2, z);
    t2.castShadow = true;
    scene.add(t2);

    const topY = baseY + h + t2h;
    if (hasHelipad) {
      const pad = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.58, d * 0.58),
        new THREE.MeshBasicMaterial({ map: createHelipadTexture() })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(x, topY + 0.02, z);
      scene.add(pad);
    } else {
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.045, 0.75, 6),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 })
      );
      spire.position.set(x, topY + 0.37, z);
      scene.add(spire);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      beacon.position.set(x, topY + 0.76, z);
      scene.add(beacon);
    }
  }

  function buildDistrictLandmarks(THREE) {
    // --- 1. NUSAJAYA (Cozy Terracotta & Teal Residential Blocks) ---
    const houseWalls = [0xffffff, 0xfef9c3, 0xe0f2fe, 0xf1f5f9];
    const roofColors = [0xea580c, 0x0d9488, 0xdc2626, 0x0284c7];
    for (let i = 0; i < 12; i++) {
      const hx = -8.0 + (i % 3) * 1.48;
      const hz = -3.7 + Math.floor(i / 3) * 1.85;
      const hh = 0.52 + (i % 3) * 0.18;
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, hh, 0.92),
        new THREE.MeshStandardMaterial({ color: houseWalls[i % houseWalls.length], roughness: 0.65 })
      );
      m.position.set(hx, 0.48 + hh / 2, hz);
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData = { districtKey: 'nusajaya' };
      scene.add(m);
      districtHitboxes.push(m);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(0.76, 0.42, 4),
        new THREE.MeshStandardMaterial({ color: roofColors[i % roofColors.length], roughness: 0.7, flatShading: true })
      );
      roof.position.set(hx, 0.48 + hh + 0.21, hz);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      scene.add(roof);
    }
    spawnLowPolyTree(THREE, -4.7, 0.48, -2.5, 0.75);
    spawnLowPolyTree(THREE, -4.7, 0.48, 2.2, 0.85);
    spawnLowPolyTree(THREE, -8.1, 0.48, 2.5, 0.85);

    // --- 2. SENTRAL (Grand Balaikota Plaza + Tiered Glass Skyscrapers) ---
    // Ceremonial plaza & blue fountain in front of City Hall
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.2, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 })
    );
    plaza.position.set(-0.5, 0.66, 0.65);
    scene.add(plaza);
    const fountain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.5, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, emissive: 0x0284c7, emissiveIntensity: 0.25 })
    );
    fountain.position.set(-0.5, 0.72, 0.65);
    scene.add(fountain);

    const hallBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.05, 1.55),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    hallBase.position.set(-0.5, 0.62 + 0.525, -0.95);
    hallBase.castShadow = true;
    hallBase.userData = { districtKey: 'sentral' };
    scene.add(hallBase);
    districtHitboxes.push(hallBase);

    const hallDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.7, 14, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.78, flatShading: true })
    );
    hallDome.position.set(-0.5, 1.68, -0.95);
    scene.add(hallDome);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 6), new THREE.MeshStandardMaterial({ color: 0xfef08a }));
    pole.position.set(-0.5, 2.7, -0.95);
    scene.add(pole);
    flagMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.03), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    flagMesh.position.set(-0.24, 3.12, -0.95);
    scene.add(flagMesh);

    // Multi-tiered crisp glass towers
    spawnTieredSkyscraper(THREE, -2.0, 0.62, -2.6, 1.05, 2.8, 1.05, '#334155', '#38bdf8', 1, 'sentral', true);
    spawnTieredSkyscraper(THREE,  0.95, 0.62, -2.5, 0.98, 2.4, 0.98, '#1e3a5f', '#fbbf24', 2, 'sentral', false);
    spawnTieredSkyscraper(THREE,  1.15, 0.62,  1.05, 0.96, 1.9, 0.96, '#475569', '#60a5fa', 3, 'sentral', false);
    spawnTieredSkyscraper(THREE, -2.1, 0.62,  1.05, 0.92, 2.1, 0.92, '#3b4a62', '#34d399', 4, 'sentral', true);

    // --- 3. CAKRAWALA (Industrial Silos, Modern Halls & Concrete Airport) ---
    for (let i = 0; i < 4; i++) {
      const fx = 5.1 + (i % 2) * 2.15;
      const fz = -2.4 + Math.floor(i / 2) * 1.95;
      const hall = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.85, 1.2),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xf1f5f9 : 0xe2e8f0, roughness: 0.55 })
      );
      hall.position.set(fx, 0.52 + 0.425, fz);
      hall.castShadow = true;
      hall.userData = { districtKey: 'cakrawala' };
      scene.add(hall);
      districtHitboxes.push(hall);
      const roofTrim = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.14, 1.25),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
      );
      roofTrim.position.set(fx, 0.52 + 0.92, fz);
      scene.add(roofTrim);
    }
    // White cylindrical industrial silos
    [[8.4, -2.4], [8.4, -1.6]].forEach(([sx, sz]) => {
      const silo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 1.35, 12),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.3 })
      );
      silo.position.set(sx, 0.52 + 0.675, sz);
      silo.castShadow = true;
      scene.add(silo);
    });

    // Concrete Airport Apron + Runway
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(5.1, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(6.5, 0.535, 2.85);
    scene.add(apron);

    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 1.05),
      new THREE.MeshStandardMaterial({ map: createRunwayTexture(), roughness: 0.8 })
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(6.5, 0.555, 2.95);
    runway.userData = { districtKey: 'cakrawala' };
    scene.add(runway);
    districtHitboxes.push(runway);

    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.3, 1.95, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    );
    tower.position.set(4.5, 1.48, 2.0);
    tower.castShadow = true;
    scene.add(tower);
    const towerCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.25, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 })
    );
    towerCap.position.set(4.5, 2.55, 2.0);
    scene.add(towerCap);

    // --- 4. BAHARI (Concrete Seaport, Stacked Containers & Dual Cranes) ---
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 0.3, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 })
    );
    pier.position.set(-1.5, 0.22, 8.7);
    pier.receiveShadow = true;
    pier.userData = { districtKey: 'bahari' };
    scene.add(pier);
    districtHitboxes.push(pier);

    [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0x8b5cf6, 0xf43f5e].forEach((cc, idx) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.34, 0.96),
        new THREE.MeshStandardMaterial({ color: cc, roughness: 0.5 })
      );
      box.position.set(-2.3 + (idx % 3) * 0.68, 0.54 + (idx >= 3 ? 0.35 : 0), 8.2 + (idx % 2) * 1.15);
      box.castShadow = true;
      scene.add(box);
    });

    [-0.5, -2.5].forEach(cx => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.7, 0.18), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
      post.position.set(cx, 1.18, 9.1);
      scene.add(post);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.16), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
      arm.position.set(cx + (cx < -1 ? -0.4 : 0.4), 1.95, 9.1);
      scene.add(arm);
    });

    spawnTieredSkyscraper(THREE, -3.6, 0.44, 4.7, 0.92, 1.55, 0.92, '#312e81', '#a78bfa', 7, 'bahari', false);
    spawnTieredSkyscraper(THREE,  0.35, 0.44, 4.8, 0.88, 1.35, 0.88, '#4c1d95', '#38bdf8', 8, 'bahari', false);

    // --- 5. BUKIT ASRI (Lush Bright Hills & Dense Swaying Forest) ---
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.84, flatShading: true });
    [[-1.6, -7.2, 2.3, 1.45], [2.4, -7.0, 2.7, 1.9], [4.6, -6.2, 1.9, 1.3]].forEach(([hx, hz, r, h]) => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), hillMat);
      hill.position.set(hx, 0.88 + h / 2 - 0.14, hz);
      hill.castShadow = true;
      hill.receiveShadow = true;
      hill.userData = { districtKey: 'bukitasri' };
      scene.add(hill);
      districtHitboxes.push(hill);
    });

    // Eco Research Pavilion
    const eco = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.72, 0.62, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    eco.position.set(0.3, 0.88 + 0.31, -5.2);
    eco.castShadow = true;
    scene.add(eco);

    const treeCoords = [
      [-2.5, -5.5], [-1.2, -5.2], [1.6, -5.0], [2.9, -5.2], [4.3, -5.3],
      [-1.0, -7.4], [0.8, -6.7], [2.5, -6.0], [3.9, -7.1], [-2.1, -6.7],
      [5.1, -7.0], [-2.8, -6.4]
    ];
    treeCoords.forEach(([tx, tz]) => spawnLowPolyTree(THREE, tx, 0.88, tz, 0.75 + Math.random() * 0.48));
  }

  function buildRoadsBridgesAndLamps(THREE) {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.09, 0.76), roadMat);
    ewRoad.position.set(0.2, 0.65, 0.15);
    scene.add(ewRoad);

    const archMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    [-0.26, 0.56].forEach(az => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 0.09), archMat);
      rail.position.set(2.65, 0.82, az);
      scene.add(rail);
    });

    const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 12.6), roadMat);
    nsRoad.position.set(-0.6, 0.64, 0.2);
    scene.add(nsRoad);

    // Boulevard streetlamps glowing warm at sunset/night
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 });
    [-5.5, -3.2, -1.2, 1.2, 4.4, 7.2].forEach(lx => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.78, 6), poleMat);
      p.position.set(lx, 1.05, 0.68);
      scene.add(p);
      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), bulbMat);
      bulb.position.set(lx, 1.46, 0.68);
      scene.add(bulb);
      lampBulbs.push(bulb);
    });
  }

  function buildLivingVehicles(THREE) {
    const carColors = [0xef4444, 0xfacc15, 0x38bdf8, 0xffffff, 0x22c55e, 0xf97316, 0xa855f7];
    for (let i = 0; i < 10; i++) {
      const car = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.2, 0.24),
        new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], roughness: 0.35 })
      );
      const axis = i < 6 ? 'ew' : 'ns';
      car.userData = { axis, speed: (1.5 + (i % 3) * 0.5) * (i % 2 === 0 ? 1 : -1), pos: -7 + i * 1.6 };
      car.position.y = 0.78;
      if (axis === 'ns') car.rotation.y = Math.PI / 2;
      scene.add(car);
      cars.push(car);
    }

    [0xffffff, 0xf59e0b, 0x38bdf8].forEach((bc, idx) => {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.38), new THREE.MeshStandardMaterial({ color: bc, roughness: 0.4 }));
      boat.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.26), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      cabin.position.set(-0.1, 0.2, 0);
      boat.add(cabin);
      boat.userData = { angle: idx * 2.1, rx: 5.8 + idx * 1.4, rz: 3.1 + idx * 0.6, speed: 0.16 + idx * 0.04 };
      scene.add(boat);
      boats.push(boat);
    });

    airplaneGroup = new THREE.Group();
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 1.15, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    fuselage.rotation.z = Math.PI / 2;
    airplaneGroup.add(fuselage);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 1.25), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
    airplaneGroup.add(wing);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.05), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    tail.position.set(-0.46, 0.15, 0);
    airplaneGroup.add(tail);
    const navLight = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    navLight.position.set(0.6, 0, 0);
    airplaneGroup.add(navLight);
    scene.add(airplaneGroup);
  }

  function buildClouds(THREE) {
    const cMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.88, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68 + (p === 1 ? 0.28 : 0), 0), cMat);
        puff.position.set((p - 1) * 0.72, p === 1 ? 0.18 : 0, 0);
        cg.add(puff);
      }
      cg.position.set(-14 + i * 5.5, 6.4 + (i % 2) * 1.1, -9 + (i % 3) * 6);
      cg.userData = { speed: 0.32 + (i % 3) * 0.14 };
      scene.add(cg);
      clouds.push(cg);
    }
  }

  function syncCityGrowth(projectsCount, greenCount, floodRisk) {
    if (!scene) return;
    const THREE = getThree();
    if (!THREE) return;
    const pCount = Math.min(8, Math.max(0, projectsCount || 0));
    const gCount = Math.min(10, Math.max(0, greenCount || 0));

    if (waterMesh) {
      waterMesh.position.y = (floodRisk != null && floodRisk > 65) ? -0.02 : -0.22;
    }

    const sig = `${pCount}_${gCount}`;
    if (sig === lastGrowthSig && growthGroup) return;
    lastGrowthSig = sig;
    if (growthGroup) scene.remove(growthGroup);
    growthGroup = new THREE.Group();

    for (let i = 0; i < pCount; i++) {
      const tx = -2.2 + (i % 4) * 1.45;
      const tz = -3.4 + Math.floor(i / 4) * 5.8;
      const th = 1.9 + (i % 3) * 0.65 + Math.min(1.2, pCount * 0.1);
      const tex = createWindowTexture('#1e3a5f', '#facc15', 90 + i * 13, true);
      const mat = new THREE.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: 0xfde68a, emissiveIntensity: 0.42, roughness: 0.28
      });
      buildingWindowMats.push(mat);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.7, th, 0.7), mat);
      tower.position.set(tx, 0.62 + th / 2, tz);
      tower.castShadow = true;
      growthGroup.add(tower);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 4), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      spire.position.set(tx, 0.62 + th + 0.21, tz);
      growthGroup.add(spire);
    }

    for (let j = 0; j < gCount; j++) {
      const gx = -7.2 + (j * 1.45);
      const gz = j % 2 === 0 ? -4.2 : 3.8;
      spawnLowPolyTree(THREE, gx, 0.55, gz, 0.8);
    }
    scene.add(growthGroup);
  }

  function setTimeOfDay(mode) {
    if (!scene || !sunLight || !ambientLight) return;
    scene.background = new (getThree().Color)(skyBgColors[mode] || skyBgColors.day);
    if (scene.fog) scene.fog.color.setHex(fogColors[mode] || fogColors.day);

    lampBulbs.forEach(b => { b.visible = (mode !== 'day'); });

    if (mode === 'day') {
      sunLight.position.set(18, 28, 16);
      sunLight.color.setHex(0xfffbeb);
      sunLight.intensity = 1.45;
      ambientLight.intensity = 0.36;
      buildingWindowMats.forEach(m => { m.emissiveIntensity = 0.14; });
      nightGlowMeshes.forEach(n => { n.mat.emissiveIntensity = n.day; });
      if (waterMesh) waterMesh.material.color.setHex(0x0ea5e9);
    } else if (mode === 'sunset') {
      sunLight.position.set(-18, 11, 12);
      sunLight.color.setHex(0xf97316);
      sunLight.intensity = 1.15;
      ambientLight.intensity = 0.32;
      buildingWindowMats.forEach(m => { m.emissiveIntensity = 0.52; });
      nightGlowMeshes.forEach(n => { n.mat.emissiveIntensity = 0.38; });
      if (waterMesh) waterMesh.material.color.setHex(0x0284c7);
    } else {
      sunLight.position.set(8, 18, -12);
      sunLight.color.setHex(0x93c5fd);
      sunLight.intensity = 0.44;
      ambientLight.intensity = 0.25;
      buildingWindowMats.forEach(m => { m.emissiveIntensity = 0.92; });
      nightGlowMeshes.forEach(n => { n.mat.emissiveIntensity = n.night; });
      if (waterMesh) waterMesh.material.color.setHex(0x0c4a6e);
    }
  }

  function focusPreset(key) {
    const p = DISTRICT_FOCUS[key] || DISTRICT_FOCUS.overview;
    orbit.targetCenter = { x: p.x, y: p.y, z: p.z };
    orbit.targetTheta = p.theta;
    orbit.targetPhi = p.phi;
    orbit.targetRadius = p.radius;
    orbit.autoRotate = (key === 'overview');
    if (DISTRICT_FOCUS[key] && key !== 'overview') {
      activeDistrictKey = key;
      renderDioramaCard(key);
    } else {
      hideDioramaCard();
    }
  }

  function zoomBy(delta) {
    orbit.targetRadius = Math.max(9.5, Math.min(38, orbit.targetRadius + delta));
  }

  function renderDioramaCard(distKey) {
    const card = document.getElementById('dioramaDistrictCard');
    if (!card || typeof NUSAPURA_DISTRICTS === 'undefined') return;
    const d = NUSAPURA_DISTRICTS[distKey];
    if (!d) return;
    const mood = typeof getDistrictMoodScore === 'function' ? getDistrictMoodScore(distKey) : 68;
    card.style.display = 'block';
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="width:24px;height:24px;border-radius:7px;background:${d.color};color:#fff;font-weight:900;font-size:12px;display:inline-flex;align-items:center;justify-content:center;">${d.num}</span>
          <div>
            <div style="font-size:13.5px;font-weight:900;color:#fff;">${d.name}</div>
            <div style="font-size:10.5px;color:#cbd5e1;">${d.pop} • Kepuasan <b style="color:${mood >= 65 ? '#6ee7b7' : '#fde047'};">${mood}%</b></div>
          </div>
        </div>
        <button onclick="City3D.hideCard()" style="background:rgba(255,255,255,0.1);border:none;color:#fff;width:26px;height:26px;border-radius:7px;cursor:pointer;">✕</button>
      </div>
      <div style="font-size:11px;color:#fef3c7;font-style:italic;margin-bottom:8px;">${d.quote}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
        <button class="iconBtn" onclick="runDistrictAction('${distKey}','blusukan');City3D.refreshCard();" style="font-size:11px;padding:6px 8px;background:rgba(255,255,255,0.09);color:#f8fafc;">🚶 Sidak (+4%)</button>
        <button class="iconBtn" onclick="runDistrictAction('${distKey}','project');City3D.refreshCard();City3D.syncGrowth();" style="font-size:11px;padding:6px 8px;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;border-color:#60a5fa;font-weight:800;">🏗️ Proyek (-0.1T)</button>
      </div>
    `;
  }

  function hideDioramaCard() {
    activeDistrictKey = null;
    const card = document.getElementById('dioramaDistrictCard');
    if (card) card.style.display = 'none';
  }

  function bindControls() {
    if (!canvas) return;
    canvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      dragMoved = false;
      lastPt = { x: e.clientX, y: e.clientY };
      orbit.autoRotate = false;
    });
    window.addEventListener('pointermove', (e) => {
      if (!isDragging || !isOpen) return;
      const dx = e.clientX - lastPt.x;
      const dy = e.clientY - lastPt.y;
      if (Math.hypot(dx, dy) > 4) dragMoved = true;
      orbit.targetTheta -= dx * 0.008;
      orbit.targetPhi = Math.max(0.42, Math.min(1.30, orbit.targetPhi - dy * 0.006));
      lastPt = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointerup', (e) => {
      if (isDragging && !dragMoved && isOpen) handleTapPick(e.clientX, e.clientY);
      isDragging = false;
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      zoomBy(e.deltaY * 0.015);
    }, { passive: false });
    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        pinchStartDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        pinchStartRadius = orbit.targetRadius;
      }
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        orbit.targetRadius = Math.max(9.5, Math.min(38, pinchStartRadius * (pinchStartDist / d)));
      }
    }, { passive: true });
    window.addEventListener('resize', onResize);
  }

  function handleTapPick(clientX, clientY) {
    if (!raycaster || !camera || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(districtHitboxes, false);
    if (hits.length > 0 && hits[0].object.userData.districtKey) {
      if (typeof AudioManager !== 'undefined') AudioManager.playSfx('sfx_stempel');
      focusPreset(hits[0].object.userData.districtKey);
    }
  }

  function onResize() {
    if (!renderer || !camera || !container) return;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || 400;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function animate() {
    if (!renderer || !scene || !camera) return;
    animFrameId = requestAnimationFrame(animate);
    const dt = Math.min(clock ? clock.getDelta() : 0.016, 0.08);
    const t = clock ? clock.getElapsedTime() : 0;

    if (orbit.autoRotate && !isDragging) orbit.targetTheta += dt * 0.09;

    orbit.theta += (orbit.targetTheta - orbit.theta) * 0.12;
    orbit.phi += (orbit.targetPhi - orbit.phi) * 0.12;
    orbit.radius += (orbit.targetRadius - orbit.radius) * 0.12;
    orbit.center.x += (orbit.targetCenter.x - orbit.center.x) * 0.12;
    orbit.center.y += (orbit.targetCenter.y - orbit.center.y) * 0.12;
    orbit.center.z += (orbit.targetCenter.z - orbit.center.z) * 0.12;

    camera.position.set(
      orbit.center.x + orbit.radius * Math.sin(orbit.phi) * Math.sin(orbit.theta),
      orbit.center.y + orbit.radius * Math.cos(orbit.phi),
      orbit.center.z + orbit.radius * Math.sin(orbit.phi) * Math.cos(orbit.theta)
    );
    camera.lookAt(orbit.center.x, orbit.center.y, orbit.center.z);

    if (waterMesh && waterBaseY) {
      const pos = waterMesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, waterBaseY[i] + Math.sin(pos.getX(i) * 0.35 + t * 1.4) * 0.065 + Math.cos(pos.getZ(i) * 0.32 + t * 1.1) * 0.055);
      }
      pos.needsUpdate = true;
    }

    // Gentle white sea-foam pulse
    foamMeshes.forEach((fm, idx) => {
      fm.material.opacity = 0.48 + Math.sin(t * 2.0 + idx) * 0.16;
    });

    cars.forEach(c => {
      c.userData.pos += c.userData.speed * dt;
      if (c.userData.pos > 7.2) c.userData.pos = -7.2;
      if (c.userData.pos < -7.2) c.userData.pos = 7.2;
      if (c.userData.axis === 'ew') {
        c.position.x = c.userData.pos;
        c.position.z = c.userData.speed > 0 ? 0.0 : 0.3;
      } else {
        c.position.z = c.userData.pos * 0.78;
        c.position.x = c.userData.speed > 0 ? -0.45 : -0.75;
      }
    });

    boats.forEach(b => {
      b.userData.angle += b.userData.speed * dt;
      b.position.set(-1.2 + Math.cos(b.userData.angle) * b.userData.rx, -0.04 + Math.sin(t * 2 + b.userData.angle) * 0.04, 9.2 + Math.sin(b.userData.angle) * b.userData.rz);
      b.rotation.y = -b.userData.angle;
    });

    if (airplaneGroup) {
      planeAngle += dt * 0.36;
      airplaneGroup.position.set(4.0 + Math.cos(planeAngle) * 7.5, 4.4 + Math.sin(t * 1.5) * 0.18, 2.0 + Math.sin(planeAngle) * 5.2);
      airplaneGroup.rotation.y = -planeAngle + Math.PI / 2;
      airplaneGroup.rotation.z = 0.18;
    }

    swayingTrees.forEach(tr => { tr.rotation.z = Math.sin(t * 1.7 + tr.userData.phase) * tr.userData.sway; });
    if (flagMesh) flagMesh.rotation.y = Math.sin(t * 4.5) * 0.25;
    clouds.forEach(cl => { cl.position.x += cl.userData.speed * dt; if (cl.position.x > 16) cl.position.x = -16; });

    renderer.render(scene, camera);
  }

  function syncStatusHeader() {
    if (typeof state === 'undefined') return;
    const nameEl = document.getElementById('office3dMayorName');
    const termEl = document.getElementById('office3dTermYear');
    const apbdEl = document.getElementById('office3dApbd');
    const satEl = document.getElementById('office3dSat');
    if (nameEl) nameEl.textContent = state.mayorCandidate ? state.mayorCandidate.name : 'Walikota Nusapura';
    if (termEl) termEl.textContent = `Tahun ke-${state.year || 1}`;
    if (apbdEl) apbdEl.textContent = `Rp ${(state.apbd || 0).toFixed(1)} T`;
    if (satEl) satEl.textContent = `${state.sat != null ? state.sat : 68}%`;
  }

  function syncGrowth() {
    if (typeof state === 'undefined') return;
    syncCityGrowth(state.cityProjectsCount || 0, state.cityGreenCount || 0, (state.stats && state.stats.flood) || 50);
    syncStatusHeader();
  }

  function open() {
    const modal = document.getElementById('office3dModal');
    if (!modal) return;
    modal.classList.add('show');
    modal.style.display = 'flex';
    if (!isInitialized) init();
    if (!isInitialized) return;
    isOpen = true;
    onResize();
    syncGrowth();
    if (!animFrameId) animate();
    if (typeof AudioManager !== 'undefined') AudioManager.playBgm('balaikota');
  }

  function close() {
    const modal = document.getElementById('office3dModal');
    if (modal) { modal.classList.remove('show'); modal.style.display = 'none'; }
    hideDioramaCard();
    isOpen = false;
  }

  return {
    init, open, close, focusPreset, zoomBy, setTimeOfDay,
    syncCityGrowth, syncGrowth,
    sitAtDesk: () => focusPreset('overview'),
    hideCard: hideDioramaCard,
    refreshCard: () => { if (activeDistrictKey) renderDioramaCard(activeDistrictKey); },
    isOpen: () => isOpen
  };
})();

window.City3D = City3D;
window.Office3D = City3D;
function openOffice3dModal() { City3D.open(); }
function closeOffice3dModal() { City3D.close(); }
