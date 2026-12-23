/**
 * ============================================================================
 * NUSAPURA: ORGANIC LIVING 3D CITY DIORAMA (FINAL EDITION)
 * ============================================================================
 * Features:
 * - Single organic ExtrudeGeometry island landmass + curved beach + turquoise bay
 * - Smooth winding river + T-shaped seaport pier + lighthouse
 * - Unified road grid & central roundabout (every building sits cleanly in a lot)
 * - Non-boxy landmarks: Balaikota dome & colonnade, cylindrical glass tower,
 *   helipad setback skyscrapers, sawtooth factories, curved airport terminal,
 *   silos, soccer pitch, mountain lake, dense swaying forest
 * - Grounded contact AO shadow pads beneath buildings & trees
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
    radius: 26,
    targetTheta: 0.42,
    targetPhi: 0.90,
    targetRadius: 26,
    center: { x: 0, y: 0.6, z: 0 },
    targetCenter: { x: 0, y: 0.6, z: 0 },
    autoRotate: true
  };

  let isDragging = false;
  let dragMoved = false;
  let lastPt = { x: 0, y: 0 };
  let pinchStartDist = 0;
  let pinchStartRadius = 26;

  let sunLight, ambientLight, hemiLight;
  const skyBgColors = { day: 0x60a5fa, sunset: 0xf97316, night: 0x0b1120 };
  const fogColors   = { day: 0xbae6fd, sunset: 0xfdba74, night: 0x0f172a };
  let buildingWindowMats = [];
  let lampBulbs = [];
  let lighthouseBeam = null;

  let waterMesh = null;
  let waterBaseY = null;
  let foamRing = null;
  let clouds = [];
  let cars = [];
  let boats = [];
  let swayingTrees = [];
  let airplaneGroup = null;
  let planeAngle = 0;
  let flagMesh = null;
  let aoTexture = null;

  let growthGroup = null;
  let lastGrowthSig = '';
  let districtHitboxes = [];
  let activeDistrictKey = null;

  const DISTRICT_FOCUS = {
    nusajaya:  { x: -6.46, y: 0.7, z: -2.30, theta: 0.55,  phi: 0.85, radius: 13.0 },
    sentral:   { x:  0.00, y: 1.0, z: -1.15, theta: 0.20,  phi: 0.82, radius: 12.5 },
    cakrawala: { x:  6.46, y: 0.7, z: -1.53, theta: -0.45, phi: 0.84, radius: 13.5 },
    bahari:    { x: -0.34, y: 0.7, z:  3.44, theta: 0.15,  phi: 0.88, radius: 13.5 },
    bukitasri: { x:  2.38, y: 0.9, z: -6.12, theta: -0.15, phi: 0.82, radius: 13.5 },
    overview:  { x:  0.00, y: 0.5, z:  0.00, theta: 0.18,  phi: 0.78, radius: 29.0 }
  };

  function getThree() {
    if (typeof THREE !== 'undefined') return THREE;
    if (typeof window !== 'undefined' && window.THREE) return window.THREE;
    return null;
  }

  function createContactAOTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, 'rgba(15,23,42,0.45)');
    g.addColorStop(0.65, 'rgba(15,23,42,0.18)');
    g.addColorStop(1, 'rgba(15,23,42,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function addContactAO(THREE, x, y, z, r) {
    if (!aoTexture) aoTexture = createContactAOTexture(THREE);
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 2, r * 2),
      new THREE.MeshBasicMaterial({ map: aoTexture, transparent: true, depthWrite: false })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, y + 0.015, z);
    scene.add(pad);
  }

  function createGrassTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4ea854';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2400; i++) {
      const shade = i % 3 === 0 ? 'rgba(134,239,172,0.18)' : (i % 3 === 1 ? 'rgba(20,83,45,0.14)' : 'rgba(190,242,100,0.1)');
      ctx.fillStyle = shade;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 4 + Math.random() * 5, 4 + Math.random() * 5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.18, 0.18);
    return tex;
  }

  function createWindowTexture(baseHex, accentHex, seed) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 128, 256);
    const cols = 4, rows = 9, px = 10, py = 10;
    const w = (128 - px * (cols + 1)) / cols;
    const h = (256 - py * (rows + 1)) / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(4, py + r * (h + py) - 4, 120, 2);
      ctx.globalAlpha = 1;
      for (let cl = 0; cl < cols; cl++) {
        const hv = Math.abs(Math.sin((r * 17 + cl * 31 + seed * 13) * 1.41));
        ctx.fillStyle = hv > 0.34 ? (hv > 0.72 ? '#fef08a' : (hv > 0.5 ? '#e0f2fe' : '#7dd3fc')) : '#1e293b';
        ctx.fillRect(px + cl * (w + px), py + r * (h + py), w, h);
      }
    }
    const THREE = getThree();
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function createHelipadTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 128, 128);
    ctx.beginPath(); ctx.arc(64, 64, 46, 0, Math.PI * 2);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('H', 64, 67);
    return new THREE.CanvasTexture(c);
  }

  function createRunwayTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 3, 256, 2); ctx.fillRect(0, 59, 256, 2);
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
    ctx.beginPath(); ctx.moveTo(20, 32); ctx.lineTo(236, 32); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f8fafc';
    for (let y = 10; y <= 50; y += 10) { ctx.fillRect(6, y, 12, 4); ctx.fillRect(238, y, 12, 4); }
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
    scene.fog = new THREE.FogExp2(fogColors.day, 0.01);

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
    buildOcean(THREE);
    buildIllustratedMapBase(THREE);
    buildIllustratedDistrictAnchors(THREE);
    buildLivingVehicles(THREE);
    buildClouds(THREE);
    bindControls();

    setTimeOfDay('day');
    isInitialized = true;
  }

  function setupLighting(THREE) {
    hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x3b8e49, 0.88);
    scene.add(hemiLight);

    ambientLight = new THREE.AmbientLight(0xffffff, 0.34);
    scene.add(ambientLight);

    sunLight = new THREE.DirectionalLight(0xfffbeb, 1.5);
    sunLight.position.set(18, 29, 16);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 75;
    const d = 18;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0004;
    scene.add(sunLight);
  }

  function buildOcean(THREE) {
    const wGeo = new THREE.PlaneGeometry(92, 92, 32, 32);
    wGeo.rotateX(-Math.PI / 2);
    waterBaseY = new Float32Array(wGeo.attributes.position.array.length / 3);
    for (let i = 0; i < waterBaseY.length; i++) waterBaseY[i] = wGeo.attributes.position.getY(i);
    const wMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9, roughness: 0.18, metalness: 0.15, flatShading: true
    });
    waterMesh = new THREE.Mesh(wGeo, wMat);
    waterMesh.position.y = -0.22;
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);
  }

  function buildIllustratedMapBase(THREE) {
    const mapW = 34;
    const mapD = 19.125; // exact 16:9 matching nusapura_map_clean.jpg

    // Diorama plinth base underneath the illustrated map
    const baseGeo = new THREE.BoxGeometry(mapW + 0.7, 0.72, mapD + 0.7);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.18 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.set(0, 0.18, 0);
    base.receiveShadow = true;
    base.castShadow = true;
    scene.add(base);

    // Subtle brass trim frame around the diorama board
    const trimGeo = new THREE.BoxGeometry(mapW + 0.9, 0.14, mapD + 0.9);
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4a94f, roughness: 0.35, metalness: 0.6 });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.set(0, 0.49, 0);
    scene.add(trim);

    // Crisp illustrated territory texture (zero text, clean geography from reference)
    const mapMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.04
    });

    const loader = new THREE.TextureLoader();
    loader.load(
      'images/nusapura_map_clean.jpg?v=20261223',
      (tex) => {
        if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = renderer && renderer.capabilities ? renderer.capabilities.getMaxAnisotropy() : 4;
        mapMat.map = tex;
        mapMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Fallback lush texture if image fails to load
        mapMat.map = createGrassTexture(THREE);
        mapMat.needsUpdate = true;
      }
    );

    const mapPlane = new THREE.Mesh(new THREE.PlaneGeometry(mapW, mapD), mapMat);
    mapPlane.rotation.x = -Math.PI / 2;
    mapPlane.position.set(0, 0.57, 0);
    mapPlane.receiveShadow = true;
    scene.add(mapPlane);
  }

  function buildIllustratedDistrictAnchors(THREE) {
    // 1-to-1 coordinates mapped onto 34 x 19.125 nusapura_map_clean.jpg
    // x = (u - 0.5) * 34, z = (v - 0.5) * 19.125
    const districts = [
      { key: 'nusajaya',  x: -6.46, z: -2.30, w: 6.2, d: 5.6, color: 0x14b8a6 },
      { key: 'sentral',   x:  0.00, z: -1.15, w: 5.4, d: 4.8, color: 0xef4444 },
      { key: 'cakrawala', x:  6.46, z: -1.53, w: 6.2, d: 5.4, color: 0xf59e0b },
      { key: 'bahari',    x: -0.34, z:  3.44, w: 6.2, d: 4.4, color: 0x8b5cf6 },
      { key: 'bukitasri', x:  2.38, z: -6.12, w: 6.6, d: 4.0, color: 0x22c55e }
    ];

    districts.forEach((d) => {
      // Invisible click target matching each illustrated district
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(d.w, 0.4, d.d),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(d.x, 0.78, d.z);
      hit.userData = { districtKey: d.key };
      scene.add(hit);
      districtHitboxes.push(hit);

      // Subtle glowing territory anchor ring
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.15, 1.32, 32),
        new THREE.MeshBasicMaterial({ color: d.color, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(d.x, 0.60, d.z);
      scene.add(ring);

      // Compact beacon marker rising cleanly above district center
      const pin = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: d.color, emissive: d.color, emissiveIntensity: 0.45, roughness: 0.25 })
      );
      pin.position.set(d.x, 2.25, d.z);
      pin.userData = { districtKey: d.key, floatBaseY: 2.25, floatPhase: d.x * 0.5 + d.z * 0.3 };
      scene.add(pin);
      districtHitboxes.push(pin);
    });

    // Subtle scaled 3D skyline accents that POP out of the illustrated map without hiding it
    // Sentral CBD (Balaikota mini-dome + sleek skyscrapers)
    const domeBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.62, 0.95),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    domeBase.position.set(-0.25, 0.88, -1.2);
    domeBase.castShadow = true;
    scene.add(domeBase);
    const domeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.55 })
    );
    domeCap.position.set(-0.25, 1.19, -1.2);
    scene.add(domeCap);
    spawnTieredTower(THREE, 0.75, -1.45, 0.62, 1.55, 0.62, '#991b1b', '#fecaca', 6, 'sentral', false);
    spawnTieredTower(THREE, 1.35, -0.75, 0.52, 1.2, 0.52, '#7f1d1d', '#fde68a', 5, 'sentral', false);

    // Nusajaya waterfront towers
    spawnTieredTower(THREE, -6.9, -2.5, 0.62, 1.25, 0.62, '#0f766e', '#99f6e4', 5, 'nusajaya', false);
    spawnTieredTower(THREE, -5.8, -1.9, 0.54, 0.95, 0.54, '#115e59', '#5eead4', 4, 'nusajaya', false);

    // Cakrawala industrial & airport accents
    spawnTieredTower(THREE, 6.2, -1.9, 0.72, 1.1, 0.66, '#b45309', '#fde68a', 4, 'cakrawala', false);
    spawnTieredTower(THREE, 7.1, -1.1, 0.58, 0.85, 0.58, '#92400e', '#fbbf24', 3, 'cakrawala', false);
    // Airport mini control tower at southeastern runway
    const atc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 1.05, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    atc.position.set(7.8, 1.08, 4.7); atc.castShadow = true; scene.add(atc);
    const atcTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.3 })
    );
    atcTop.position.set(7.8, 1.65, 4.7); scene.add(atcTop);

    // Bahari T-pier port cranes
    [-0.95, 0.25].forEach(cx => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.14), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
      p.position.set(cx, 1.18, 6.55); scene.add(p);
      const a = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
      a.position.set(cx, 1.78, 6.75); a.rotation.y = Math.PI / 2; scene.add(a);
    });
    spawnTieredTower(THREE, -0.75, 3.3, 0.56, 0.92, 0.56, '#5b21b6', '#ddd6fe', 4, 'bahari', false);

    // Bukit Asri swaying forest clusters on the illustrated green hills
    [[1.3, -6.4], [2.2, -5.8], [3.3, -6.3], [4.1, -5.9], [0.5, -5.9], [3.0, -6.9], [1.9, -7.0]].forEach(([tx, tz]) => {
      spawnTree(THREE, tx, 0.57, tz, 0.58 + Math.random() * 0.28);
    });
  }

  function makeOrganicShape(THREE, pts, scale) {
    const s = scale || 1;
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0] * s, pts[0][1] * s);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const mx = ((prev[0] + cur[0]) / 2) * s;
      const my = ((prev[1] + cur[1]) / 2) * s;
      shape.quadraticCurveTo(prev[0] * s, prev[1] * s, mx, my);
    }
    const last = pts[pts.length - 1];
    shape.quadraticCurveTo(last[0] * s, last[1] * s, pts[0][0] * s, pts[0][1] * s);
    return shape;
  }

  function buildOrganicIsland(THREE) {
    // Organic coastline matching the 5-kecamatan Kota Nusapura geography
    const coastPts = [
      [-9.2, -1.8], [-8.4, -5.2], [-4.8, -8.2], [-0.2, -9.2], [4.6, -8.4],
      [8.2, -5.6],  [9.8, -1.2],  [9.6, 3.2],   [7.2, 5.4],   [3.6, 5.2],
      [1.2, 7.6],   [-2.8, 7.8],  [-5.6, 5.6],  [-7.8, 3.0]
    ];

    // 1. White animated sea-foam halo around shoreline
    const foamGeo = new THREE.ExtrudeGeometry(makeOrganicShape(THREE, coastPts, 1.075), { depth: 0.06, bevelEnabled: false });
    foamGeo.rotateX(Math.PI / 2);
    foamRing = new THREE.Mesh(foamGeo, new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65 }));
    foamRing.position.y = -0.10;
    scene.add(foamRing);

    // 2. Warm sandy beach shelf
    const sandGeo = new THREE.ExtrudeGeometry(makeOrganicShape(THREE, coastPts, 1.035), { depth: 0.34, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.14, bevelSegments: 2 });
    sandGeo.rotateX(Math.PI / 2);
    const sand = new THREE.Mesh(sandGeo, new THREE.MeshStandardMaterial({ color: 0xf4e4c1, roughness: 0.9 }));
    sand.position.y = 0.2;
    sand.receiveShadow = true;
    scene.add(sand);

    // 3. Single continuous lush grass island landmass
    const landGeo = new THREE.ExtrudeGeometry(makeOrganicShape(THREE, coastPts, 0.985), { depth: 0.56, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.1, bevelSegments: 2 });
    landGeo.rotateX(Math.PI / 2);
    const landMat = new THREE.MeshStandardMaterial({ map: createGrassTexture(THREE), roughness: 0.85 });
    const land = new THREE.Mesh(landGeo, landMat);
    land.position.y = 0.56;
    land.receiveShadow = true;
    land.castShadow = true;
    scene.add(land);

    // Invisible click zones per kecamatan (clean, no visible boxes!)
    const hitDefs = [
      ['nusajaya',  -5.8, -0.4, 5.2, 6.4],
      ['sentral',   -0.6, -0.6, 4.8, 5.8],
      ['cakrawala',  6.0,  0.4, 5.6, 7.6],
      ['bahari',    -1.6,  5.0, 6.2, 4.4],
      ['bukitasri',  0.8, -6.4, 8.8, 4.2]
    ];
    hitDefs.forEach(([key, x, z, w, d]) => {
      const h = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.2, d),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      h.position.set(x, 0.65, z);
      h.userData = { districtKey: key };
      scene.add(h);
      districtHitboxes.push(h);
    });

    // Subtle colored ground accent arcs / markers per district (not giant boxes!)
    [
      ['nusajaya', -5.9, -0.2, 0x14b8a6],
      ['sentral',  -0.6, -0.5, 0xef4444],
      ['cakrawala', 6.2,  0.4, 0xf59e0b],
      ['bahari',   -1.5,  5.2, 0x8b5cf6],
      ['bukitasri', 0.8, -6.0, 0x22c55e]
    ].forEach(([_, x, z, col]) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.9, 2.08, 24),
        new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.66, z);
      scene.add(ring);
    });

    // Organic green bay islands (Kepulauan Bahari) + Lighthouse on westernmost island
    const islMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.82, flatShading: true });
    const sMat = new THREE.MeshStandardMaterial({ color: 0xf4e4c1, roughness: 0.9 });
    [[-8.2, 6.2, 1.35], [-5.8, 8.5, 1.05], [2.4, 8.9, 1.2], [5.1, 8.0, 0.95]].forEach(([ix, iz, r], idx) => {
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 1.18, 0.28, 12), sMat);
      sh.position.set(ix, -0.02, iz);
      scene.add(sh);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.95, 0.38, 10), islMat);
      top.position.set(ix, 0.22, iz);
      top.castShadow = true; top.receiveShadow = true;
      scene.add(top);
      if (idx === 0) {
        // Red & white Lighthouse landmark!
        const lh1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.9, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        lh1.position.set(ix, 0.82, iz); lh1.castShadow = true; scene.add(lh1);
        const lh2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.42, 10), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
        lh2.position.set(ix, 1.48, iz); scene.add(lh2);
        const lhTop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        lhTop.position.set(ix, 1.78, iz); scene.add(lhTop);
        lighthouseBeam = new THREE.Mesh(
          new THREE.ConeGeometry(0.55, 2.2, 8, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
        );
        lighthouseBeam.position.set(ix + 1.0, 1.78, iz);
        lighthouseBeam.rotation.z = Math.PI / 2;
        scene.add(lighthouseBeam);
      } else {
        spawnTree(THREE, ix, 0.4, iz, 0.9);
        spawnTree(THREE, ix + 0.32, 0.4, iz - 0.22, 0.65);
      }
    });
  }

  function buildSmoothRiverAndLake(THREE) {
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8, roughness: 0.16, metalness: 0.2, emissive: 0x0284c7, emissiveIntensity: 0.18
    });
    // Smooth Catmull-Rom curved river slicing from Bukit Asri to South Bay
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.4, 0.60, -8.8),
      new THREE.Vector3(1.5, 0.60, -5.8),
      new THREE.Vector3(2.8, 0.60, -2.5),
      new THREE.Vector3(2.4, 0.60, 0.6),
      new THREE.Vector3(2.9, 0.60, 3.8),
      new THREE.Vector3(3.4, 0.60, 6.2)
    ]);
    const riverGeo = new THREE.TubeGeometry(curve, 36, 0.72, 8, false);
    riverGeo.scale(1, 0.08, 1);
    const river = new THREE.Mesh(riverGeo, waterMat);
    river.position.y = 0.60;
    scene.add(river);

    // Mountain Reservoir / Blue Lake in Bukit Asri
    const lake = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.2, 0.08, 18), waterMat);
    lake.position.set(-2.3, 0.63, -5.6);
    lake.scale.set(1.2, 1, 0.85);
    scene.add(lake);
  }

  function createRoadTexture(THREE, vertical) {
    const c = document.createElement('canvas');
    c.width = vertical ? 64 : 256;
    c.height = vertical ? 256 : 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2);
    }
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 14]);
    ctx.beginPath();
    if (vertical) { ctx.moveTo(32, 0); ctx.lineTo(32, 256); }
    else { ctx.moveTo(0, 32); ctx.lineTo(256, 32); }
    ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (vertical) tex.repeat.set(1, 5);
    else tex.repeat.set(6, 1);
    return tex;
  }

  function buildUnifiedRoadsAndRoundabout(THREE) {
    const roadTexH = createRoadTexture(THREE, false);
    const roadTexV = createRoadTexture(THREE, true);
    const roadMatH = new THREE.MeshStandardMaterial({ map: roadTexH, roughness: 0.86 });
    const roadMatV = new THREE.MeshStandardMaterial({ map: roadTexV, roughness: 0.86 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 });

    const addRoad = (x, z, w, d, isVertical) => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.05, d + 0.34), sidewalkMat);
      sw.position.set(x, 0.64, z); scene.add(sw);
      const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), isVertical ? roadMatV : roadMatH);
      r.position.set(x, 0.65, z); r.receiveShadow = true; scene.add(r);
    };

    // Main East-West Boulevard (Nusajaya ↔ Sentral ↔ Cakrawala)
    addRoad(0.1, 0.25, 16.0, 0.82, false);
    // Secondary North-South Arterial (Bukit Asri ↔ Sentral ↔ Bahari)
    addRoad(-0.6, 0.2, 0.78, 12.2, true);
    // West coastal street (Nusajaya)
    addRoad(-5.6, -0.4, 0.56, 7.6, true);
    // East industrial loop (Cakrawala)
    addRoad(6.2, -0.6, 0.56, 6.2, true);

    // Bridge rails where East-West Boulevard crosses the river
    const archMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    [-0.2, 0.7].forEach(az => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.3, 0.09), archMat);
      rail.position.set(2.45, 0.84, az); scene.add(rail);
    });

    // Central Roundabout & Blue Fountain in front of Balaikota
    const round = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.24, 0.09, 20), sidewalkMat);
    round.position.set(-0.6, 0.66, 0.25); scene.add(round);
    const grassIn = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.86, 0.12, 18), new THREE.MeshStandardMaterial({ color: 0x22c55e }));
    grassIn.position.set(-0.6, 0.68, 0.25); scene.add(grassIn);
    const fount = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.46, 0.18, 14),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.3 })
    );
    fount.position.set(-0.6, 0.74, 0.25); scene.add(fount);

    // Warm streetlamps along main boulevard
    const pMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 });
    [-6.6, -4.4, -2.4, 0.9, 3.9, 6.6].forEach(lx => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.76, 6), pMat);
      p.position.set(lx, 1.04, 0.82); scene.add(p);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      b.position.set(lx, 1.44, 0.82); scene.add(b);
      lampBulbs.push(b);
    });
  }

  function spawnTree(THREE, x, y, z, scale, parentGroup, isDynamic) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05 * scale, 0.07 * scale, 0.42 * scale, 5),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9 })
    );
    trunk.position.y = 0.21 * scale; g.add(trunk);
    const c1 = new THREE.Mesh(
      new THREE.ConeGeometry(0.36 * scale, 0.8 * scale, 6),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78, flatShading: true })
    );
    c1.position.y = 0.66 * scale; c1.castShadow = true; g.add(c1);
    const c2 = new THREE.Mesh(
      new THREE.ConeGeometry(0.25 * scale, 0.56 * scale, 6),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.72, flatShading: true })
    );
    c2.position.y = 0.98 * scale; g.add(c2);
    g.position.set(x, y, z);
    g.userData = { phase: Math.random() * Math.PI * 2, sway: 0.025 + Math.random() * 0.015, isDynamic: Boolean(isDynamic) };
    (parentGroup || scene).add(g);
    swayingTrees.push(g);
  }

  function spawnTieredTower(THREE, x, z, w, h, d, wallHex, accentHex, seed, districtKey, hasHelipad) {
    const baseY = 0.64;
    addContactAO(THREE, x, baseY, z, Math.max(w, d) * 0.88);
    const tex = createWindowTexture(wallHex, accentHex, seed);
    const mat = new THREE.MeshStandardMaterial({
      map: tex, emissiveMap: tex, emissive: 0xfff7ed, emissiveIntensity: 0.14, roughness: 0.28, metalness: 0.3
    });
    buildingWindowMats.push(mat);

    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, baseY + h / 2, z); b.castShadow = true; b.receiveShadow = true;
    b.userData = { districtKey }; scene.add(b); districtHitboxes.push(b);

    const t2h = h * 0.34;
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, t2h, d * 0.7), mat);
    t2.position.set(x, baseY + h + t2h / 2, z); t2.castShadow = true; scene.add(t2);

    const topY = baseY + h + t2h;
    if (hasHelipad) {
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.56, d * 0.56), new THREE.MeshBasicMaterial({ map: createHelipadTexture(THREE) }));
      pad.rotation.x = -Math.PI / 2; pad.position.set(x, topY + 0.02, z); scene.add(pad);
    } else {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.75, 6), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 }));
      spire.position.set(x, topY + 0.37, z); scene.add(spire);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      beacon.position.set(x, topY + 0.76, z); scene.add(beacon);
    }
  }

  function buildDistrictLandmarks(THREE) {
    // --- 1. NUSAJAYA (Tidy Coastal Lots + Soccer Pitch + Roadside Trees) ---
    const houseWalls = [0xffffff, 0xfef9c3, 0xe0f2fe, 0xf1f5f9];
    const roofColors = [0xea580c, 0x0d9488, 0xdc2626, 0x0284c7];
    const lotCoords = [
      [-7.2, -3.0], [-7.2, -1.4], [-7.2, 1.8], [-7.2, 3.2],
      [-4.2, -2.8], [-4.2, -1.2], [-4.2, 1.8], [-4.2, 3.2]
    ];
    lotCoords.forEach(([hx, hz], i) => {
      addContactAO(THREE, hx, 0.64, hz, 0.75);
      const hh = 0.5 + (i % 3) * 0.16;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.92, hh, 0.88), new THREE.MeshStandardMaterial({ color: houseWalls[i % houseWalls.length], roughness: 0.65 }));
      m.position.set(hx, 0.64 + hh / 2, hz); m.castShadow = true; m.receiveShadow = true;
      m.userData = { districtKey: 'nusajaya' }; scene.add(m); districtHitboxes.push(m);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.74, 0.42, 4), new THREE.MeshStandardMaterial({ color: roofColors[i % roofColors.length], roughness: 0.7, flatShading: true }));
      roof.position.set(hx, 0.64 + hh + 0.21, hz); roof.rotation.y = Math.PI / 4; roof.castShadow = true; scene.add(roof);
    });
    // Mini soccer field in Nusajaya
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.15), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 }));
    pitch.rotation.x = -Math.PI / 2; pitch.position.set(-5.6, 0.655, -2.4); scene.add(pitch);
    const pitchLine = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.26, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    pitchLine.rotation.x = -Math.PI / 2; pitchLine.position.set(-5.6, 0.662, -2.4); scene.add(pitchLine);
    spawnTree(THREE, -8.2, 0.64, 0.25, 0.8); spawnTree(THREE, -6.2, 0.64, 2.5, 0.75);

    // --- 2. SENTRAL (Balaikota Dome + Cylindrical Glass Tower + Tiered Towers) ---
    addContactAO(THREE, -0.6, 0.64, -1.5, 1.85);
    const hallBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.05, 1.45), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38 }));
    hallBase.position.set(-0.6, 0.64 + 0.525, -1.5); hallBase.castShadow = true;
    hallBase.userData = { districtKey: 'sentral' }; scene.add(hallBase); districtHitboxes.push(hallBase);
    // Classical front columns
    [-1.4, -1.0, -0.2, 0.2].forEach(cx => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.02, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
      col.position.set(cx, 1.15, -0.72); scene.add(col);
    });
    const hallDome = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.8, flatShading: true }));
    hallDome.position.set(-0.6, 1.69, -1.5); scene.add(hallDome);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), new THREE.MeshStandardMaterial({ color: 0xfef08a }));
    pole.position.set(-0.6, 2.68, -1.5); scene.add(pole);
    flagMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.03), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    flagMesh.position.set(-0.35, 3.08, -1.5); scene.add(flagMesh);

    // Cylindrical Landmark Glass Tower (distinct silhouette!)
    const cylTex = createWindowTexture('#0369a1', '#bae6fd', 42);
    const cylMat = new THREE.MeshStandardMaterial({ map: cylTex, emissiveMap: cylTex, emissive: 0xfff7ed, emissiveIntensity: 0.16, roughness: 0.22, metalness: 0.35 });
    buildingWindowMats.push(cylMat);
    const cylTower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 3.3, 16), cylMat);
    cylTower.position.set(1.05, 0.64 + 1.65, -2.0); cylTower.castShadow = true;
    cylTower.userData = { districtKey: 'sentral' }; scene.add(cylTower); districtHitboxes.push(cylTower);
    addContactAO(THREE, 1.05, 0.64, -2.0, 0.9);

    spawnTieredTower(THREE, -2.4, -2.3, 1.02, 2.6, 1.02, '#334155', '#38bdf8', 1, 'sentral', true);
    spawnTieredTower(THREE, -2.3,  1.6, 0.95, 2.1, 0.95, '#3b4a62', '#34d399', 4, 'sentral', true);
    spawnTieredTower(THREE,  0.95, 1.7, 0.92, 1.9, 0.92, '#1e3a5f', '#fbbf24', 2, 'sentral', false);

    // --- 3. CAKRAWALA (Sawtooth Factories, Silos & Curved Airport Terminal) ---
    [[4.6, -2.6], [4.6, -0.8], [7.8, -2.5]].forEach(([fx, fz]) => {
      addContactAO(THREE, fx, 0.64, fz, 1.0);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 1.15), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 }));
      body.position.set(fx, 0.64 + 0.36, fz); body.castShadow = true;
      body.userData = { districtKey: 'cakrawala' }; scene.add(body); districtHitboxes.push(body);
      // Sawtooth roof ridges
      [-0.36, 0.14].forEach(rx => {
        const saw = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.38, 3), new THREE.MeshStandardMaterial({ color: 0xf59e0b, flatShading: true }));
        saw.position.set(fx + rx, 0.64 + 0.9, fz); saw.scale.set(1, 1, 2.0); scene.add(saw);
      });
    });
    [[8.2, -0.9], [8.2, -0.1]].forEach(([sx, sz]) => {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.38, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.25 }));
      silo.position.set(sx, 0.64 + 0.69, sz); silo.castShadow = true; scene.add(silo);
    });
    // Airport apron + curved terminal + runway
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 2.5), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 }));
    apron.rotation.x = -Math.PI / 2; apron.position.set(6.4, 0.655, 2.95); scene.add(apron);
    const term = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 2.2, 12, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.25, metalness: 0.4 }));
    term.rotation.z = Math.PI / 2; term.rotation.y = Math.PI / 2; term.position.set(6.2, 0.66, 1.95); scene.add(term);
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.05), new THREE.MeshStandardMaterial({ map: createRunwayTexture(THREE), roughness: 0.8 }));
    runway.rotation.x = -Math.PI / 2; runway.position.set(6.4, 0.665, 3.2);
    runway.userData = { districtKey: 'cakrawala' }; scene.add(runway); districtHitboxes.push(runway);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.9, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    tower.position.set(4.3, 1.55, 2.0); tower.castShadow = true; scene.add(tower);
    const tCap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.24, 0.34, 10), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 }));
    tCap.position.set(4.3, 2.6, 2.0); scene.add(tCap);

    // --- 4. BAHARI (T-Shaped Seaport Pier, Dual Cranes, Containers) ---
    const pierStem = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.3, 3.4), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 }));
    pierStem.position.set(-1.5, 0.22, 8.2); pierStem.receiveShadow = true;
    pierStem.userData = { districtKey: 'bahari' }; scene.add(pierStem); districtHitboxes.push(pierStem);
    const pierHead = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.3, 1.35), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 }));
    pierHead.position.set(-1.5, 0.22, 9.8); pierHead.receiveShadow = true; scene.add(pierHead);
    [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0x8b5cf6].forEach((cc, i) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.92), new THREE.MeshStandardMaterial({ color: cc }));
      box.position.set(-2.9 + i * 0.72, 0.54, 9.8); box.castShadow = true; scene.add(box);
    });
    [-0.2, -2.8].forEach(cx => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.75, 0.18), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
      p.position.set(cx, 1.2, 9.8); scene.add(p);
      const a = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 0.16), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
      a.position.set(cx, 2.02, 10.1); a.rotation.y = Math.PI / 2; scene.add(a);
    });
    spawnTieredTower(THREE, -3.5, 4.4, 0.92, 1.5, 0.92, '#312e81', '#a78bfa', 7, 'bahari', false);
    spawnTieredTower(THREE,  0.3, 4.5, 0.88, 1.3, 0.88, '#4c1d95', '#38bdf8', 8, 'bahari', false);

    // --- 5. BUKIT ASRI (Layered Green Hills, Reservoir & Dense Swaying Forest) ---
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.84, flatShading: true });
    [[-0.8, -7.2, 2.2, 1.55], [2.6, -7.0, 2.7, 2.0], [5.2, -6.2, 1.9, 1.35]].forEach(([hx, hz, r, h]) => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), hillMat);
      hill.position.set(hx, 0.64 + h / 2 - 0.14, hz); hill.castShadow = true; hill.receiveShadow = true;
      hill.userData = { districtKey: 'bukitasri' }; scene.add(hill); districtHitboxes.push(hill);
    });
    const eco = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.62, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    eco.position.set(-0.6, 0.64 + 0.31, -5.0); eco.castShadow = true; scene.add(eco);
    [[-3.6, -5.2], [-3.2, -6.5], [-1.8, -7.0], [-0.2, -6.2], [1.8, -5.2], [3.2, -5.1], [4.5, -5.4],
     [0.8, -6.8], [2.5, -6.1], [3.9, -7.1], [5.3, -7.0], [-4.1, -6.0], [1.1, -5.0]].forEach(([tx, tz]) => {
      spawnTree(THREE, tx, 0.64, tz, 0.72 + Math.random() * 0.5);
    });
  }

  function buildLivingVehicles(THREE) {
    const carColors = [0xef4444, 0xfacc15, 0x38bdf8, 0xffffff, 0x22c55e, 0xf97316, 0xa855f7];
    for (let i = 0; i < 10; i++) {
      const car = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.24), new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], roughness: 0.35 }));
      const axis = i < 6 ? 'ew' : 'ns';
      car.userData = { axis, speed: (1.5 + (i % 3) * 0.45) * (i % 2 === 0 ? 1 : -1), pos: -7 + i * 1.6 };
      car.position.y = 0.78;
      if (axis === 'ns') car.rotation.y = Math.PI / 2;
      scene.add(car); cars.push(car);
    }

    [0xffffff, 0xf59e0b, 0x38bdf8].forEach((bc, idx) => {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.38), new THREE.MeshStandardMaterial({ color: bc, roughness: 0.4 }));
      boat.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.26), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      cabin.position.set(-0.1, 0.2, 0); boat.add(cabin);
      boat.userData = { angle: idx * 2.1, rx: 6.0 + idx * 1.3, rz: 3.0 + idx * 0.6, speed: 0.16 + idx * 0.04 };
      scene.add(boat); boats.push(boat);
    });

    airplaneGroup = new THREE.Group();
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 1.15, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    fuselage.rotation.z = Math.PI / 2; airplaneGroup.add(fuselage);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 1.25), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
    airplaneGroup.add(wing);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.05), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    tail.position.set(-0.46, 0.15, 0); airplaneGroup.add(tail);
    const nav = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    nav.position.set(0.6, 0, 0); airplaneGroup.add(nav);
    scene.add(airplaneGroup);
  }

  function buildClouds(THREE) {
    const cMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.88, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68 + (p === 1 ? 0.28 : 0), 0), cMat);
        puff.position.set((p - 1) * 0.72, p === 1 ? 0.18 : 0, 0); cg.add(puff);
      }
      cg.position.set(-14 + i * 5.5, 6.4 + (i % 2) * 1.1, -9 + (i % 3) * 6);
      cg.userData = { speed: 0.32 + (i % 3) * 0.14 };
      scene.add(cg); clouds.push(cg);
    }
  }

  function syncCityGrowth(projectsCount, greenCount, floodRisk) {
    if (!scene) return;
    const THREE = getThree(); if (!THREE) return;
    const pCount = Math.min(8, Math.max(0, projectsCount || 0));
    const gCount = Math.min(10, Math.max(0, greenCount || 0));
    if (waterMesh) waterMesh.position.y = (floodRisk != null && floodRisk > 65) ? -0.02 : -0.22;

    const sig = `${pCount}_${gCount}`;
    if (sig === lastGrowthSig && growthGroup) return;
    lastGrowthSig = sig;
    if (growthGroup) scene.remove(growthGroup);
    swayingTrees = swayingTrees.filter(tr => !(tr.userData && tr.userData.isDynamic));
    growthGroup = new THREE.Group();

    for (let i = 0; i < pCount; i++) {
      const tx = -2.0 + (i % 4) * 1.4;
      const tz = -3.8 + Math.floor(i / 4) * 6.4;
      const th = 1.9 + (i % 3) * 0.65;
      const tex = createWindowTexture('#1e3a5f', '#facc15', 90 + i * 13);
      const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xfde68a, emissiveIntensity: 0.42, roughness: 0.28 });
      buildingWindowMats.push(mat);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.66, th, 0.66), mat);
      tower.position.set(tx, 0.64 + th / 2, tz); tower.castShadow = true; growthGroup.add(tower);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.4, 4), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      spire.position.set(tx, 0.64 + th + 0.2, tz); growthGroup.add(spire);
    }
    for (let j = 0; j < gCount; j++) {
      spawnTree(THREE, -7.2 + (j * 1.4), 0.64, j % 2 === 0 ? -4.2 : 3.9, 0.78, growthGroup, true);
    }
    scene.add(growthGroup);
  }

  function setTimeOfDay(mode) {
    if (!scene || !sunLight || !ambientLight) return;
    scene.background = new (getThree().Color)(skyBgColors[mode] || skyBgColors.day);
    if (scene.fog) scene.fog.color.setHex(fogColors[mode] || fogColors.day);
    lampBulbs.forEach(b => { b.visible = (mode !== 'day'); });
    if (mode === 'day') {
      sunLight.position.set(18, 29, 16); sunLight.color.setHex(0xfffbeb); sunLight.intensity = 1.5; ambientLight.intensity = 0.34;
      buildingWindowMats.forEach(m => { m.emissiveIntensity = 0.14; });
      if (waterMesh) waterMesh.material.color.setHex(0x0ea5e9);
    } else if (mode === 'sunset') {
      sunLight.position.set(-18, 11, 12); sunLight.color.setHex(0xf97316); sunLight.intensity = 1.15; ambientLight.intensity = 0.32;
      buildingWindowMats.forEach(m => { m.emissiveIntensity = 0.52; });
      if (waterMesh) waterMesh.material.color.setHex(0x0284c7);
    } else {
      sunLight.position.set(8, 18, -12); sunLight.color.setHex(0x93c5fd); sunLight.intensity = 0.44; ambientLight.intensity = 0.25;
      buildingWindowMats.forEach(m => { m.emissiveIntensity = 0.92; });
      if (waterMesh) waterMesh.material.color.setHex(0x0c4a6e);
    }
  }

  function focusPreset(key) {
    const p = DISTRICT_FOCUS[key] || DISTRICT_FOCUS.overview;
    orbit.targetCenter = { x: p.x, y: p.y, z: p.z };
    orbit.targetTheta = p.theta; orbit.targetPhi = p.phi; orbit.targetRadius = p.radius;
    orbit.autoRotate = (key === 'overview');
    if (DISTRICT_FOCUS[key] && key !== 'overview') { activeDistrictKey = key; renderDioramaCard(key); }
    else hideDioramaCard();
  }

  function zoomBy(delta) { orbit.targetRadius = Math.max(9.5, Math.min(38, orbit.targetRadius + delta)); }

  function renderDioramaCard(distKey) {
    const card = document.getElementById('dioramaDistrictCard');
    if (!card || typeof NUSAPURA_DISTRICTS === 'undefined') return;
    const d = NUSAPURA_DISTRICTS[distKey]; if (!d) return;
    const mood = typeof getDistrictMoodScore === 'function' ? getDistrictMoodScore(distKey) : 68;
    const leftSidak = typeof getSidakLeft === 'function' ? getSidakLeft() : 3;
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
        <button class="iconBtn" ${leftSidak <= 0 ? 'disabled' : ''} onclick="runDistrictAction('${distKey}','blusukan');City3D.refreshCard();" style="font-size:11px;padding:6px 8px;background:rgba(255,255,255,0.09);color:#f8fafc;">🚶 Sidak (${leftSidak}/3)</button>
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
    canvas.addEventListener('pointerdown', (e) => { isDragging = true; dragMoved = false; lastPt = { x: e.clientX, y: e.clientY }; orbit.autoRotate = false; });
    window.addEventListener('pointermove', (e) => {
      if (!isDragging || !isOpen) return;
      const dx = e.clientX - lastPt.x, dy = e.clientY - lastPt.y;
      if (Math.hypot(dx, dy) > 4) dragMoved = true;
      orbit.targetTheta -= dx * 0.008;
      orbit.targetPhi = Math.max(0.42, Math.min(1.30, orbit.targetPhi - dy * 0.006));
      lastPt = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointerup', (e) => { if (isDragging && !dragMoved && isOpen) handleTapPick(e.clientX, e.clientY); isDragging = false; });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(e.deltaY * 0.015); }, { passive: false });
    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) { pinchStartDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); pinchStartRadius = orbit.targetRadius; }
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
    const w = container.clientWidth || window.innerWidth, h = container.clientHeight || 400;
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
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
      for (let i = 0; i < pos.count; i++) pos.setY(i, waterBaseY[i] + Math.sin(pos.getX(i) * 0.35 + t * 1.4) * 0.065 + Math.cos(pos.getZ(i) * 0.32 + t * 1.1) * 0.055);
      pos.needsUpdate = true;
    }
    if (foamRing) foamRing.material.opacity = 0.5 + Math.sin(t * 2.0) * 0.15;
    if (lighthouseBeam) lighthouseBeam.rotation.y = t * 1.4;

    cars.forEach(c => {
      c.userData.pos += c.userData.speed * dt;
      if (c.userData.pos > 7.4) c.userData.pos = -7.4;
      if (c.userData.pos < -7.4) c.userData.pos = 7.4;
      if (c.userData.axis === 'ew') { c.position.x = c.userData.pos; c.position.z = c.userData.speed > 0 ? 0.08 : 0.42; }
      else { c.position.z = c.userData.pos * 0.78; c.position.x = c.userData.speed > 0 ? -0.45 : -0.75; }
    });
    boats.forEach(b => {
      b.userData.angle += b.userData.speed * dt;
      b.position.set(-1.2 + Math.cos(b.userData.angle) * (b.userData.rx + 4.5), -0.02 + Math.sin(t * 2 + b.userData.angle) * 0.04, 12.2 + Math.sin(b.userData.angle) * 1.4);
      b.rotation.y = -b.userData.angle;
    });
    if (airplaneGroup) {
      planeAngle += dt * 0.36;
      airplaneGroup.position.set(4.0 + Math.cos(planeAngle) * 7.5, 4.5 + Math.sin(t * 1.5) * 0.18, 2.2 + Math.sin(planeAngle) * 5.2);
      airplaneGroup.rotation.y = -planeAngle + Math.PI / 2; airplaneGroup.rotation.z = 0.18;
    }
    swayingTrees.forEach(tr => { tr.rotation.z = Math.sin(t * 1.7 + tr.userData.phase) * tr.userData.sway; });
    districtHitboxes.forEach(obj => {
      if (obj.userData && obj.userData.floatBaseY !== undefined) {
        obj.position.y = obj.userData.floatBaseY + Math.sin(t * 2.4 + obj.userData.floatPhase) * 0.16;
        obj.rotation.y = t * 1.4 + obj.userData.floatPhase;
      }
    });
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
    const modal = document.getElementById('office3dModal'); if (!modal) return;
    modal.classList.add('show'); modal.style.display = 'flex';
    if (!isInitialized) init();
    if (!isInitialized) return;
    isOpen = true; onResize(); syncGrowth();
    if (!animFrameId) animate();
    if (typeof AudioManager !== 'undefined') AudioManager.playBgm('balaikota');
  }

  function close() {
    const modal = document.getElementById('office3dModal');
    if (modal) { modal.classList.remove('show'); modal.style.display = 'none'; }
    hideDioramaCard(); isOpen = false;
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
