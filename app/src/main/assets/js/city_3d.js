/**
 * ============================================================================
 * NUSAPURA: LIVING 3D ISOMETRIC CITY DIORAMA (360° ORBIT)
 * ============================================================================
 * Stylized low-poly animated coastal city built from the 5-kecamatan geography:
 *  1. Nusajaya   (West Coast - Teal)     : Waterfront homes & campus
 *  2. Sentral    (Center - Crimson)      : Balaikota dome, CBD skyscrapers, bridges
 *  3. Cakrawala  (East/SE - Amber)       : Industry & International Airport
 *  4. Bahari     (South Bay - Purple)    : Seaport cranes, ships & green islands
 *  5. Bukit Asri (North Hills - Green)   : Terraced hills, swaying forest & eco hub
 * ============================================================================
 */

const City3D = (function () {
  let isInitialized = false;
  let isOpen = false;
  let scene, camera, renderer, animFrameId, clock;
  let container, canvas;
  let raycaster, pointer;

  // 360° Orbit Camera State
  let orbit = {
    theta: 0.45,        // horizontal angle (radians)
    phi: 0.92,          // polar angle from vertical (radians)
    radius: 26,
    targetTheta: 0.45,
    targetPhi: 0.92,
    targetRadius: 26,
    center: { x: 0, y: 0.4, z: 0 },
    targetCenter: { x: 0, y: 0.4, z: 0 },
    autoRotate: true
  };

  let isDragging = false;
  let dragMoved = false;
  let lastPt = { x: 0, y: 0 };
  let pinchStartDist = 0;
  let pinchStartRadius = 26;

  // Lighting & Atmosphere
  let timeOfDay = 'day';
  let sunLight, ambientLight, hemiLight;
  let skyBgColors = { day: 0x7dd3fc, sunset: 0xfb923c, night: 0x0b1120 };
  let fogColors   = { day: 0xbae6fd, sunset: 0xfdba74, night: 0x0f172a };
  let buildingWindowMats = [];
  let nightGlowMeshes = [];

  // Animated World Elements
  let waterMesh = null;
  let waterBaseY = null;
  let clouds = [];
  let cars = [];
  let boats = [];
  let swayingTrees = [];
  let airplaneGroup = null;
  let planeAngle = 0;
  let flagMesh = null;

  // Dynamic City Growth
  let growthGroup = null;
  let lastGrowthSig = '';

  // Interactive District Hitboxes
  let districtHitboxes = [];
  let activeDistrictKey = null;

  const DISTRICT_FOCUS = {
    nusajaya:   { x: -6.2, y: 0.6, z: -0.6, theta: 0.95,  phi: 0.95, radius: 14 },
    sentral:    { x: -0.5, y: 1.4, z: -0.8, theta: 0.35,  phi: 0.92, radius: 13 },
    cakrawala:  { x: 6.2,  y: 0.7, z: 0.8,  theta: -0.65, phi: 0.92, radius: 15 },
    bahari:     { x: -1.4, y: 0.5, z: 6.0,  theta: 0.2,   phi: 0.98, radius: 15 },
    bukitasri:  { x: 1.6,  y: 1.8, z: -6.2, theta: -0.15, phi: 0.88, radius: 15 },
    overview:   { x: 0.0,  y: 0.4, z: 0.0,  theta: 0.45,  phi: 0.92, radius: 26 }
  };

  function getThree() {
    if (typeof THREE !== 'undefined') return THREE;
    if (typeof window !== 'undefined' && window.THREE) return window.THREE;
    return null;
  }

  function createWindowTexture(baseHex, seed) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 64, 128);
    const cols = 4, rows = 8, px = 6, py = 7;
    const w = (64 - px * (cols + 1)) / cols;
    const h = (128 - py * (rows + 1)) / rows;
    for (let r = 0; r < rows; r++) {
      for (let cl = 0; cl < cols; cl++) {
        const hVal = Math.abs(Math.sin((r * 19 + cl * 37 + seed * 11) * 1.3));
        ctx.fillStyle = hVal > 0.38 ? (hVal > 0.74 ? '#fef08a' : '#bae6fd') : '#1e293b';
        ctx.fillRect(px + cl * (w + px), py + r * (h + py), w, h);
      }
    }
    const THREE = getThree();
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createRunwayTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.moveTo(18, 32);
    ctx.lineTo(238, 32);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f8fafc';
    for (let y = 10; y <= 50; y += 10) {
      ctx.fillRect(6, y, 10, 4);
      ctx.fillRect(240, y, 10, 4);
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
    scene.fog = new THREE.FogExp2(fogColors.day, 0.014);

    camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / (container.clientHeight || 1),
      0.5,
      140
    );

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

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
    buildRoadsAndBridges(THREE);
    buildLivingVehicles(THREE);
    buildClouds(THREE);
    bindControls();

    setTimeOfDay('day');
    isInitialized = true;
  }

  function setupLighting(THREE) {
    hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x365314, 0.72);
    scene.add(hemiLight);

    ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(ambientLight);

    sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sunLight.position.set(16, 24, 14);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 65;
    const d = 16;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);
  }

  function buildOceanAndRiver(THREE) {
    // Animated low-poly coastal ocean
    const wGeo = new THREE.PlaneGeometry(78, 78, 28, 28);
    wGeo.rotateX(-Math.PI / 2);
    waterBaseY = new Float32Array(wGeo.attributes.position.array.length / 3);
    for (let i = 0; i < waterBaseY.length; i++) {
      waterBaseY[i] = wGeo.attributes.position.getY(i);
    }
    const wMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.22,
      metalness: 0.25,
      flatShading: true
    });
    waterMesh = new THREE.Mesh(wGeo, wMat);
    waterMesh.position.y = -0.22;
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);

    // Winding River slicing from North Hills (Bukit Asri) down to South Bay
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.18,
      metalness: 0.28,
      emissive: 0x0369a1,
      emissiveIntensity: 0.18
    });
    const riverPts = [
      [0.6, -10.0], [1.1, -7.2], [2.4, -4.4], [2.9, -1.5],
      [2.5, 1.5], [2.9, 4.4], [3.5, 7.6]
    ];
    for (let i = 0; i < riverPts.length - 1; i++) {
      const [x1, z1] = riverPts[i];
      const [x2, z2] = riverPts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1) + 0.5;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, len), riverMat);
      seg.position.set((x1 + x2) / 2, 0.06, (z1 + z2) / 2);
      seg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      scene.add(seg);
    }
  }

  function addDistrictPad(THREE, key, x, z, w, d, h, topColor, rimColor) {
    // Sandy base rim
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.6, 0.36, d + 0.6),
      new THREE.MeshStandardMaterial({ color: 0xe7d2a8, roughness: 0.9 })
    );
    base.position.set(x, -0.02, z);
    base.receiveShadow = true;
    scene.add(base);

    // District terraced landmass
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.85, flatShading: true })
    );
    pad.position.set(x, h / 2, z);
    pad.receiveShadow = true;
    pad.castShadow = true;
    pad.userData = { districtKey: key };
    scene.add(pad);
    districtHitboxes.push(pad);

    // Crisp colored district border strip for instant visual clarity
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.12, 0.07, d + 0.12),
      new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.5, emissive: rimColor, emissiveIntensity: 0.16 })
    );
    border.position.set(x, h - 0.03, z);
    scene.add(border);
    nightGlowMeshes.push({ mat: border.material, day: 0.14, night: 0.55 });
  }

  function buildIslandTerrainAndDistricts(THREE) {
    // Main coastal landmass matching the 5 kecamatan geography
    addDistrictPad(THREE, 'nusajaya',  -6.2, -0.8, 5.4, 7.6, 0.48, 0x2f8578, 0x14b8a6); // 1. Teal West
    addDistrictPad(THREE, 'sentral',   -0.5, -0.9, 5.2, 6.2, 0.62, 0x9b3b3b, 0xef4444); // 2. Red Center
    addDistrictPad(THREE, 'cakrawala',  6.5,  0.4, 5.6, 8.2, 0.52, 0xa87628, 0xf59e0b); // 3. Amber East
    addDistrictPad(THREE, 'bahari',    -1.6,  5.0, 6.6, 4.6, 0.44, 0x5b3e8f, 0x8b5cf6); // 4. Purple South
    addDistrictPad(THREE, 'bukitasri',  1.4, -6.4, 8.8, 4.8, 0.92, 0x2e7d32, 0x22c55e); // 5. Green North Hills

    // Small green bay islands (Kepulauan Bahari - West/South)
    const islMat = new THREE.MeshStandardMaterial({ color: 0x3b8e49, roughness: 0.85, flatShading: true });
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xe7d2a8, roughness: 0.9 });
    [[-8.2, 6.4, 1.35], [-6.0, 8.2, 1.0], [1.6, 8.9, 1.15], [4.6, 8.2, 0.9]].forEach(([ix, iz, r]) => {
      const sand = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r * 1.15, 0.28, 8), sandMat);
      sand.position.set(ix, -0.02, iz);
      scene.add(sand);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.92, 0.36, 7), islMat);
      top.position.set(ix, 0.22, iz);
      top.receiveShadow = true;
      top.castShadow = true;
      scene.add(top);
      spawnLowPolyTree(THREE, ix, 0.4, iz, 0.95);
    });
  }

  function spawnLowPolyTree(THREE, x, y, z, scale) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06 * scale, 0.08 * scale, 0.45 * scale, 5),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
    );
    trunk.position.y = 0.22 * scale;
    g.add(trunk);

    const crown1 = new THREE.Mesh(
      new THREE.ConeGeometry(0.36 * scale, 0.85 * scale, 6),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8, flatShading: true })
    );
    crown1.position.y = 0.72 * scale;
    crown1.castShadow = true;
    g.add(crown1);

    const crown2 = new THREE.Mesh(
      new THREE.ConeGeometry(0.26 * scale, 0.62 * scale, 6),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75, flatShading: true })
    );
    crown2.position.y = 1.08 * scale;
    g.add(crown2);

    g.position.set(x, y, z);
    g.userData = { phase: Math.random() * Math.PI * 2, sway: 0.028 + Math.random() * 0.018 };
    scene.add(g);
    swayingTrees.push(g);
  }

  function spawnSkyscraper(THREE, x, baseY, z, w, h, d, colorHex, seed, districtKey) {
    const tex = createWindowTexture(colorHex, seed);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xfff7ed,
      emissiveIntensity: 0.16,
      roughness: 0.35,
      metalness: 0.25
    });
    buildingWindowMats.push(mat);

    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, baseY + h / 2, z);
    b.castShadow = true;
    b.receiveShadow = true;
    b.userData = { districtKey };
    scene.add(b);
    districtHitboxes.push(b);

    // Roof cap detail
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.76, 0.14, d * 0.76),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
    );
    roof.position.set(x, baseY + h + 0.07, z);
    scene.add(roof);
  }

  function buildDistrictLandmarks(THREE) {
    // --- 1. NUSAJAYA (West Coastal Homes & Campus) ---
    const houseColors = [0xf8fafc, 0xfef3c7, 0xccfbf1, 0xe0f2fe];
    for (let i = 0; i < 9; i++) {
      const hx = -7.8 + (i % 3) * 1.45;
      const hz = -3.2 + Math.floor(i / 3) * 1.85;
      const hh = 0.55 + (i % 2) * 0.32;
      const hMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, hh, 0.9),
        new THREE.MeshStandardMaterial({ color: houseColors[i % houseColors.length], roughness: 0.7 })
      );
      hMesh.position.set(hx, 0.48 + hh / 2, hz);
      hMesh.castShadow = true;
      hMesh.userData = { districtKey: 'nusajaya' };
      scene.add(hMesh);
      districtHitboxes.push(hMesh);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 0.42, 4),
        new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? 0x0f766e : 0xc2410c, roughness: 0.75, flatShading: true })
      );
      roof.position.set(hx, 0.48 + hh + 0.21, hz);
      roof.rotation.y = Math.PI / 4;
      scene.add(roof);
    }
    spawnLowPolyTree(THREE, -5.2, 0.48, 2.0, 0.85);
    spawnLowPolyTree(THREE, -7.8, 0.48, 2.2, 0.9);

    // --- 2. SENTRAL (Balaikota Dome Landmark + CBD Skyscrapers) ---
    const hallBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.0, 1.5),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    hallBase.position.set(-0.5, 0.62 + 0.5, -0.8);
    hallBase.castShadow = true;
    hallBase.userData = { districtKey: 'sentral' };
    scene.add(hallBase);
    districtHitboxes.push(hallBase);

    const hallDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.8, flatShading: true })
    );
    hallDome.position.set(-0.5, 1.62, -0.8);
    scene.add(hallDome);

    // Waving Flag on Balaikota
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), new THREE.MeshStandardMaterial({ color: 0xfef08a }));
    pole.position.set(-0.5, 2.65, -0.8);
    scene.add(pole);
    flagMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.24, 0.03),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    flagMesh.position.set(-0.26, 3.08, -0.8);
    scene.add(flagMesh);

    // Surrounding Sentral Skyscrapers
    spawnSkyscraper(THREE, -2.0, 0.62, -2.6, 1.0, 3.2, 1.0, '#1e293b', 1, 'sentral');
    spawnSkyscraper(THREE,  0.9, 0.62, -2.5, 0.95, 2.7, 0.95, '#334155', 2, 'sentral');
    spawnSkyscraper(THREE,  1.1, 0.62,  0.9, 0.95, 2.2, 0.95, '#1e3a5f', 3, 'sentral');
    spawnSkyscraper(THREE, -2.1, 0.62,  0.8, 0.9,  2.5, 0.9,  '#293548', 4, 'sentral');

    // --- 3. CAKRAWALA (Industrial Corridor & SE Airport) ---
    for (let i = 0; i < 4; i++) {
      const fx = 5.0 + (i % 2) * 2.1;
      const fz = -2.3 + Math.floor(i / 2) * 1.9;
      const fact = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.85, 1.15),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xcbd5e1 : 0x94a3b8, roughness: 0.6 })
      );
      fact.position.set(fx, 0.52 + 0.425, fz);
      fact.castShadow = true;
      fact.userData = { districtKey: 'cakrawala' };
      scene.add(fact);
      districtHitboxes.push(fact);
    }
    // Airport Runway in SE Cakrawala
    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.05),
      new THREE.MeshStandardMaterial({ map: createRunwayTexture(), roughness: 0.8 })
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(6.4, 0.55, 2.95);
    runway.userData = { districtKey: 'cakrawala' };
    scene.add(runway);
    districtHitboxes.push(runway);

    // Airport Control Tower
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.3, 1.9, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
    );
    tower.position.set(4.5, 1.45, 2.0);
    scene.add(tower);
    const towerCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.25, 0.32, 8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4 })
    );
    towerCap.position.set(4.5, 2.48, 2.0);
    scene.add(towerCap);

    // --- 4. BAHARI (Seaport Pier, Cranes & Cargo Containers) ---
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.28, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 })
    );
    pier.position.set(-1.5, 0.22, 8.6);
    pier.receiveShadow = true;
    pier.userData = { districtKey: 'bahari' };
    scene.add(pier);
    districtHitboxes.push(pier);

    // Shipping containers
    [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981].forEach((cc, idx) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.34, 1.0),
        new THREE.MeshStandardMaterial({ color: cc, roughness: 0.55 })
      );
      box.position.set(-2.15 + (idx % 2) * 0.65, 0.53, 8.1 + Math.floor(idx / 2) * 1.15);
      box.castShadow = true;
      scene.add(box);
    });

    // Yellow Port Crane
    const cranePost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 0.18), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    cranePost.position.set(-0.6, 1.15, 8.9);
    scene.add(cranePost);
    const craneArm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.16), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    craneArm.position.set(-0.1, 1.9, 8.9);
    scene.add(craneArm);

    // Bahari waterfront towers
    spawnSkyscraper(THREE, -3.5, 0.44, 4.7, 0.9, 1.75, 0.9, '#312e81', 7, 'bahari');
    spawnSkyscraper(THREE,  0.3, 0.44, 4.8, 0.85, 1.5, 0.85, '#4c1d95', 8, 'bahari');

    // --- 5. BUKIT ASRI (Lush Terraced Hills & Forest) ---
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.88, flatShading: true });
    [[-1.4, -7.2, 2.2, 1.4], [2.4, -7.0, 2.6, 1.85], [4.4, -6.2, 1.8, 1.25]].forEach(([hx, hz, r, h]) => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), hillMat);
      hill.position.set(hx, 0.92 + h / 2 - 0.12, hz);
      hill.castShadow = true;
      hill.receiveShadow = true;
      hill.userData = { districtKey: 'bukitasri' };
      scene.add(hill);
      districtHitboxes.push(hill);
    });

    const treeCoords = [
      [-2.2, -5.6], [-0.4, -5.4], [1.2, -5.0], [3.2, -5.2], [4.6, -5.4],
      [-1.0, -7.4], [0.8, -6.8], [2.5, -6.1], [3.8, -7.2], [-2.0, -6.8]
    ];
    treeCoords.forEach(([tx, tz]) => spawnLowPolyTree(THREE, tx, 0.92, tz, 0.8 + Math.random() * 0.45));
  }

  function buildRoadsAndBridges(THREE) {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    // Main East-West arterial highway across Nusajaya - Sentral - Cakrawala
    const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.08, 0.72), roadMat);
    ewRoad.position.set(0.2, 0.65, 0.15);
    scene.add(ewRoad);

    // Bridge arches across river
    const archMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
    [-0.22, 0.52].forEach(az => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 0.08), archMat);
      rail.position.set(2.65, 0.8, az);
      scene.add(rail);
    });

    // North-South arterial road connecting Bukit Asri - Sentral - Bahari
    const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 12.2), roadMat);
    nsRoad.position.set(-0.6, 0.64, 0.2);
    scene.add(nsRoad);
  }

  function buildLivingVehicles(THREE) {
    // 1. Miniature Cars/Buses on arterial roads
    const carColors = [0xef4444, 0xfacc15, 0x38bdf8, 0xffffff, 0x22c55e];
    for (let i = 0; i < 6; i++) {
      const car = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.2, 0.24),
        new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], roughness: 0.35 })
      );
      const axis = i < 4 ? 'ew' : 'ns';
      car.userData = { axis, speed: (1.4 + (i % 3) * 0.55) * (i % 2 === 0 ? 1 : -1), pos: -6 + i * 2.4 };
      car.position.y = 0.78;
      if (axis === 'ns') car.rotation.y = Math.PI / 2;
      scene.add(car);
      cars.push(car);
    }

    // 2. Sailing Boats around Bahari islands
    [0xf8fafc, 0xf59e0b, 0x38bdf8].forEach((bc, idx) => {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(0.78, 0.2, 0.36),
        new THREE.MeshStandardMaterial({ color: bc, roughness: 0.45 })
      );
      boat.add(hull);
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.2, 0.26),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      cabin.position.set(-0.1, 0.18, 0);
      boat.add(cabin);
      boat.userData = { angle: idx * 2.1, rx: 5.8 + idx * 1.4, rz: 3.1 + idx * 0.6, speed: 0.16 + idx * 0.04 };
      scene.add(boat);
      boats.push(boat);
    });

    // 3. Animated Airplane circling Cakrawala Airport
    airplaneGroup = new THREE.Group();
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.05, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    fuselage.rotation.z = Math.PI / 2;
    airplaneGroup.add(fuselage);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 1.15), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
    airplaneGroup.add(wing);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.05), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    tail.position.set(-0.42, 0.14, 0);
    airplaneGroup.add(tail);
    const navLight = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    navLight.position.set(0.55, 0, 0);
    airplaneGroup.add(navLight);
    scene.add(airplaneGroup);
  }

  function buildClouds(THREE) {
    const cMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.85, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 + (p === 1 ? 0.28 : 0), 0), cMat);
        puff.position.set((p - 1) * 0.72, p === 1 ? 0.18 : 0, 0);
        cg.add(puff);
      }
      cg.position.set(-14 + i * 5.5, 6.2 + (i % 2) * 1.1, -9 + (i % 3) * 6);
      cg.userData = { speed: 0.35 + (i % 3) * 0.14 };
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

    // Rising ocean tide subtly reflects flood risk
    if (waterMesh) {
      waterMesh.position.y = (floodRisk != null && floodRisk > 65) ? -0.02 : -0.22;
    }

    const sig = `${pCount}_${gCount}`;
    if (sig === lastGrowthSig && growthGroup) return;
    lastGrowthSig = sig;
    if (growthGroup) scene.remove(growthGroup);
    growthGroup = new THREE.Group();

    // Dynamic gleaming expansion towers spawned by player projects
    for (let i = 0; i < pCount; i++) {
      const tx = -2.2 + (i % 4) * 1.45;
      const tz = -3.4 + Math.floor(i / 4) * 5.8;
      const th = 1.8 + (i % 3) * 0.65 + Math.min(1.2, pCount * 0.1);
      const tex = createWindowTexture('#0f2342', 90 + i * 13);
      const mat = new THREE.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: 0xfde68a, emissiveIntensity: 0.42, roughness: 0.3
      });
      buildingWindowMats.push(mat);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.68, th, 0.68), mat);
      tower.position.set(tx, 0.62 + th / 2, tz);
      tower.castShadow = true;
      growthGroup.add(tower);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 4), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      spire.position.set(tx, 0.62 + th + 0.21, tz);
      growthGroup.add(spire);
    }

    // Dynamic green trees from eco initiatives
    for (let j = 0; j < gCount; j++) {
      const gx = -7.2 + (j * 1.45);
      const gz = j % 2 === 0 ? -4.2 : 3.8;
      spawnLowPolyTree(THREE, gx, 0.55, gz, 0.8);
    }
    scene.add(growthGroup);
  }

  function setTimeOfDay(mode) {
    timeOfDay = mode;
    if (!scene || !sunLight || !ambientLight) return;
    scene.background = new (getThree().Color)(skyBgColors[mode] || skyBgColors.day);
    if (scene.fog) scene.fog.color.setHex(fogColors[mode] || fogColors.day);

    if (mode === 'day') {
      sunLight.position.set(16, 24, 14);
      sunLight.color.setHex(0xfffbeb);
      sunLight.intensity = 1.35;
      ambientLight.intensity = 0.35;
      buildingWindowMats.forEach(m => { m.emissiveIntensity = 0.14; });
      nightGlowMeshes.forEach(n => { n.mat.emissiveIntensity = n.day; });
      if (waterMesh) waterMesh.material.color.setHex(0x0284c7);
    } else if (mode === 'sunset') {
      sunLight.position.set(-18, 10, 12);
      sunLight.color.setHex(0xf97316);
      sunLight.intensity = 1.1;
      ambientLight.intensity = 0.3;
      buildingWindowMats.forEach(m => { m.emissiveIntensity = 0.48; });
      nightGlowMeshes.forEach(n => { n.mat.emissiveIntensity = 0.35; });
      if (waterMesh) waterMesh.material.color.setHex(0x0e7490);
    } else {
      sunLight.position.set(8, 18, -12);
      sunLight.color.setHex(0x93c5fd);
      sunLight.intensity = 0.42;
      ambientLight.intensity = 0.25;
      buildingWindowMats.forEach(m => { m.emissiveIntensity = 0.9; });
      nightGlowMeshes.forEach(n => { n.mat.emissiveIntensity = n.night; });
      if (waterMesh) waterMesh.material.color.setHex(0x082f49);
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
    orbit.targetRadius = Math.max(10, Math.min(38, orbit.targetRadius + delta));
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
      orbit.targetPhi = Math.max(0.45, Math.min(1.32, orbit.targetPhi - dy * 0.006));
      lastPt = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointerup', (e) => {
      if (isDragging && !dragMoved && isOpen) {
        handleTapPick(e.clientX, e.clientY);
      }
      isDragging = false;
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      zoomBy(e.deltaY * 0.015);
    }, { passive: false });

    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        pinchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        pinchStartRadius = orbit.targetRadius;
      }
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        orbit.targetRadius = Math.max(10, Math.min(38, pinchStartRadius * (pinchStartDist / d)));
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

    if (orbit.autoRotate && !isDragging) orbit.targetTheta += dt * 0.1;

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

    // Living Ocean Ripples
    if (waterMesh && waterBaseY) {
      const pos = waterMesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        pos.setY(i, waterBaseY[i] + Math.sin(vx * 0.35 + t * 1.4) * 0.07 + Math.cos(vz * 0.32 + t * 1.1) * 0.06);
      }
      pos.needsUpdate = true;
    }

    // Moving Cars
    cars.forEach(c => {
      c.userData.pos += c.userData.speed * dt;
      if (c.userData.pos > 6.5) c.userData.pos = -6.5;
      if (c.userData.pos < -6.5) c.userData.pos = 6.5;
      if (c.userData.axis === 'ew') {
        c.position.x = c.userData.pos;
        c.position.z = c.userData.speed > 0 ? 0.0 : 0.3;
      } else {
        c.position.z = c.userData.pos * 0.78;
        c.position.x = c.userData.speed > 0 ? -0.45 : -0.75;
      }
    });

    // Sailing Boats
    boats.forEach(b => {
      b.userData.angle += b.userData.speed * dt;
      const bx = -1.2 + Math.cos(b.userData.angle) * b.userData.rx;
      const bz = 9.2 + Math.sin(b.userData.angle) * b.userData.rz;
      b.position.set(bx, -0.04 + Math.sin(t * 2 + b.userData.angle) * 0.04, bz);
      b.rotation.y = -b.userData.angle;
    });

    // Orbiting Airplane over Cakrawala
    if (airplaneGroup) {
      planeAngle += dt * 0.36;
      const px = 4.0 + Math.cos(planeAngle) * 7.5;
      const pz = 2.0 + Math.sin(planeAngle) * 5.2;
      airplaneGroup.position.set(px, 4.4 + Math.sin(t * 1.5) * 0.18, pz);
      airplaneGroup.rotation.y = -planeAngle + Math.PI / 2;
      airplaneGroup.rotation.z = 0.18;
    }

    // Swaying Trees
    swayingTrees.forEach(tr => {
      tr.rotation.z = Math.sin(t * 1.7 + tr.userData.phase) * tr.userData.sway;
    });

    // Waving City Hall Flag
    if (flagMesh) {
      flagMesh.rotation.y = Math.sin(t * 4.5) * 0.25;
    }

    // Drifting Clouds
    clouds.forEach(cl => {
      cl.position.x += cl.userData.speed * dt;
      if (cl.position.x > 16) cl.position.x = -16;
    });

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
    if (modal) {
      modal.classList.remove('show');
      modal.style.display = 'none';
    }
    hideDioramaCard();
    isOpen = false;
  }

  return {
    init,
    open,
    close,
    focusPreset,
    zoomBy,
    setTimeOfDay,
    syncCityGrowth,
    syncGrowth,
    sitAtDesk: () => focusPreset('overview'),
    hideCard: hideDioramaCard,
    refreshCard: () => { if (activeDistrictKey) renderDioramaCard(activeDistrictKey); },
    isOpen: () => isOpen
  };
})();

// Backward-compatible global bindings so every existing button keeps working seamlessly
window.City3D = City3D;
window.Office3D = City3D;
function openOffice3dModal() { City3D.open(); }
function closeOffice3dModal() { City3D.close(); }
