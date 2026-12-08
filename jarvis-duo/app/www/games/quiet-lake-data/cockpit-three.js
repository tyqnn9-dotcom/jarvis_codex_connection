// Unified True 3D First-Person Wooden Boat Cockpit for Quiet Lake V0.2.41 (Three.js r187)
// Shares identical honey-cedar, vermilion lacquer, antique brass & lighting with the upper 3D lake scene!
// Features Raycaster 3D touch picking on: 5 wound spools in open mahogany tackle box, celadon millet jar,
// antique brass depth compass bezel (left/right tap), animated 3D bamboo rod + brass spinning reel, & 3D woven landing net!

import { createStudioMaterials } from './three-materials.js';

export function createBoatCockpit(canvas) {
  if (typeof THREE === 'undefined') return { render() {}, hitTest() { return null; } };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    return { render() {}, hitTest() { return null; } };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x163136);
  const camera = new THREE.PerspectiveCamera(42, 1.8, 0.1, 30);
  camera.position.set(0, 4.75, 1.35);
  camera.lookAt(0, 0.05, 0.12);

  const mats = createStudioMaterials(THREE);

  // Lighting synced with upper world time-of-day + warm bow lantern!
  const hemi = new THREE.HemisphereLight(0xfff4de, 0x3b2618, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe8c2, 1.45);
  sun.position.set(2.8, 5.5, 1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.camera.left = -3.6; sun.shadow.camera.right = 3.6;
  sun.shadow.camera.top = 3.2; sun.shadow.camera.bottom = -3.2;
  sun.shadow.bias = -0.001;
  scene.add(sun);
  const lanternPt = new THREE.PointLight(0xffba54, 2.2, 8.5, 1.4);
  lanternPt.position.set(0, 1.35, -1.95);
  scene.add(lanternPt);

  const boatRig = new THREE.Group();
  scene.add(boatRig);
  const pickables = [];

  // ===================== 1. 3D WOODEN BOAT INTERIOR FLOORBOARDS, RIBS & GUNWALES =====================
  const floor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 4.4), mats.cedar);
  floor.position.set(0, -0.06, 0.2);
  floor.receiveShadow = true;
  boatRig.add(floor);

  // Curved dark oak hull ribs across the cedar floorboards
  for (const rz of [-0.55, 0.35, 1.25]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.08, 0.12), mats.cedarDark);
    rib.position.set(0, 0.03, rz);
    rib.receiveShadow = true;
    boatRig.add(rib);
  }
  // Curved port & starboard vermilion gunwales framing the cockpit
  for (const side of [-1, 1]) {
    const railPts = [
      new THREE.Vector3(side * 1.92, 0.42, -1.95),
      new THREE.Vector3(side * 2.28, 0.46, -0.35),
      new THREE.Vector3(side * 2.34, 0.44, 1.05),
      new THREE.Vector3(side * 2.18, 0.40, 2.25),
    ];
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 18, 0.16, 8, false), mats.vermilion);
    rail.castShadow = true; rail.receiveShadow = true;
    boatRig.add(rail);
  }

  // Carved Cedar Thwart Bench cleanly below top floating pill strip (100% unobstructed!)
  const thwart = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.16, 0.82), mats.cedar);
  thwart.position.set(0, 0.32, -0.78);
  thwart.castShadow = true; thwart.receiveShadow = true;
  boatRig.add(thwart);

  // ===================== 2. ANTIQUE BRASS DEPTH COMPASS DIAL (ON THWART LEFT) =====================
  const dialCan = document.createElement('canvas');
  dialCan.width = 256; dialCan.height = 256;
  const dialCtx = dialCan.getContext('2d');
  const dialTex = new THREE.CanvasTexture(dialCan);
  dialTex.colorSpace = THREE.SRGBColorSpace;

  const dialGroup = new THREE.Group();
  dialGroup.position.set(-0.78, 0.41, -0.78);
  const dialBezel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.048, 10, 28), mats.brass);
  dialBezel.rotation.x = Math.PI / 2;
  dialBezel.castShadow = true;
  dialGroup.add(dialBezel);
  const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.30, 28), new THREE.MeshBasicMaterial({ map: dialTex }));
  dialFace.rotation.x = -Math.PI / 2;
  dialFace.position.y = 0.015;
  dialFace.userData = { hit: 'depth' };
  dialGroup.add(dialFace);
  pickables.push(dialFace);
  boatRig.add(dialGroup);

  // ===================== 3. RECESSED BRONZE TENSION & STAMINA GAUGE SLOT (ON THWART RIGHT) =====================
  const gaugeCan = document.createElement('canvas');
  gaugeCan.width = 384; gaugeCan.height = 96;
  const gaugeCtx = gaugeCan.getContext('2d');
  const gaugeTex = new THREE.CanvasTexture(gaugeCan);
  gaugeTex.colorSpace = THREE.SRGBColorSpace;

  const gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(0.68, 0.41, -0.78);
  const gaugeFrame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.42), mats.brassDark);
  gaugeGroup.add(gaugeFrame);
  const gaugeScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.32), new THREE.MeshBasicMaterial({ map: gaugeTex }));
  gaugeScreen.rotation.x = -Math.PI / 2;
  gaugeScreen.position.y = 0.036;
  gaugeGroup.add(gaugeScreen);
  boatRig.add(gaugeGroup);

  // ===================== 4. OPEN 3D MAHOGANY VELVET TACKLE BOX WITH 5 WOUND LINE SPOOLS =====================
  const SPOOL_COLS = [0xe8f0f6, 0x62cc9e, 0xf0b848, 0xdc6a3c, 0xf8d256];
  const SPOOL_NAMES = ['0.8', '2.0', '4.0', '6.0', '10'];
  const tackleBox = new THREE.Group();
  tackleBox.position.set(-1.12, 0.04, 0.56);
  tackleBox.rotation.y = 0.34;

  const tbBase = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.88), mats.mahogany);
  tbBase.position.y = 0.12; tbBase.castShadow = true; tbBase.receiveShadow = true;
  tackleBox.add(tbBase);
  const tbVelvet = new THREE.Mesh(new THREE.PlaneGeometry(1.30, 0.76), mats.velvet);
  tbVelvet.rotation.x = -Math.PI / 2; tbVelvet.position.y = 0.245;
  tackleBox.add(tbVelvet);
  // Open hinged lid angled backward showing green velvet interior
  const tbLid = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.84), mats.mahogany);
  tbLid.position.set(0, 0.52, -0.66); tbLid.rotation.x = 1.05; tbLid.castShadow = true;
  tackleBox.add(tbLid);
  const tbLidVelvet = new THREE.Mesh(new THREE.PlaneGeometry(1.30, 0.72), mats.velvet);
  tbLidVelvet.position.set(0, 0.50, -0.61); tbLidVelvet.rotation.x = -0.52;
  tackleBox.add(tbLidVelvet);

  // 5 Distinct 3D Wound Line Spools (each individually pickable via Raycaster!)
  const spoolMeshes = [];
  for (let i = 0; i < 5; i++) {
    const sg = new THREE.Group();
    sg.position.set(-0.48 + i * 0.24, 0.31, -0.05);
    const flangeT = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.025, 16), mats.cedar);
    flangeT.position.z = -0.11; flangeT.rotation.x = Math.PI / 2; sg.add(flangeT);
    const flangeB = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.025, 16), mats.cedar);
    flangeB.position.z = 0.11; flangeB.rotation.x = Math.PI / 2; sg.add(flangeB);
    const thread = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.088, 0.20, 16),
      new THREE.MeshStandardMaterial({ color: SPOOL_COLS[i], roughness: 0.36, metalness: 0.22 })
    );
    thread.rotation.x = Math.PI / 2;
    thread.castShadow = true;
    thread.userData = { hit: 'line', idx: i };
    sg.add(thread);
    pickables.push(thread);

    // Glowing active selection brass ring around selected spool!
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.125, 0.016, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xffe07a })
    );
    ring.rotation.x = Math.PI / 2; ring.position.y = -0.04; ring.visible = i === 1;
    sg.add(ring);

    // Crisp miniature label pill on wooden lip in front of each spool
    const lc = document.createElement('canvas'); lc.width = 64; lc.height = 32;
    const lg = lc.getContext('2d');
    lg.fillStyle = '#241509'; lg.fillRect(0, 0, 64, 32);
    lg.fillStyle = '#f6e4bc'; lg.font = 'bold 20px sans-serif'; lg.textAlign = 'center';
    lg.fillText(SPOOL_NAMES[i], 32, 23);
    const lTex = new THREE.CanvasTexture(lc); lTex.colorSpace = THREE.SRGBColorSpace;
    const lMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.095), new THREE.MeshBasicMaterial({ map: lTex }));
    lMesh.rotation.x = -Math.PI / 2; lMesh.position.set(0, -0.055, 0.22);
    lMesh.userData = { hit: 'line', idx: i };
    sg.add(lMesh);
    pickables.push(lMesh);

    tackleBox.add(sg);
    spoolMeshes.push({ group: sg, thread, ring });
  }
  boatRig.add(tackleBox);

  // ===================== 5. 3D GLAZED CELADON MILLET CHUM JAR (打窝罐) =====================
  const jarGroup = new THREE.Group();
  jarGroup.position.set(-0.08, 0.04, 0.22);
  const jarPts = [
    new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.32, 0.16), new THREE.Vector2(0.30, 0.34),
    new THREE.Vector2(0.21, 0.44), new THREE.Vector2(0.24, 0.48),
  ];
  const jarBody = new THREE.Mesh(new THREE.LatheGeometry(jarPts, 20), mats.celadon);
  jarBody.castShadow = true; jarBody.receiveShadow = true;
  jarBody.userData = { hit: 'chum' };
  jarGroup.add(jarBody);
  pickables.push(jarBody);

  const milletFill = new THREE.Mesh(new THREE.CircleGeometry(0.20, 18), mats.millet);
  milletFill.rotation.x = -Math.PI / 2; milletFill.position.y = 0.44;
  milletFill.userData = { hit: 'chum' };
  jarGroup.add(milletFill);
  pickables.push(milletFill);

  const jarGlow = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffd970 }));
  jarGlow.rotation.x = Math.PI / 2; jarGlow.position.y = 0.06; jarGlow.visible = false;
  jarGroup.add(jarGlow);
  boatRig.add(jarGroup);

  // ===================== 6. 3D CORK-AND-BAMBOO ROD BUTT + ANIMATED BRASS SPINNING REEL =====================
  const rodRig = new THREE.Group();
  rodRig.position.set(0.76, 0.26, 0.56);

  const corkGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.092, 0.92, 14), mats.cork);
  corkGrip.rotation.x = Math.PI / 2; corkGrip.position.z = 0.48; corkGrip.castShadow = true;
  rodRig.add(corkGrip);
  const reelSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.38, 14), mats.rattan);
  reelSeat.rotation.x = Math.PI / 2; reelSeat.position.z = -0.14;
  rodRig.add(reelSeat);
  const blankRod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.068, 1.55, 12), mats.bamboo);
  blankRod.rotation.x = Math.PI / 2; blankRod.position.z = -1.06; blankRod.castShadow = true;
  rodRig.add(blankRod);
  // Brass ferrules
  for (const fz of [0.02, -0.32, -0.82]) {
    const fer = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.06, 12), mats.brass);
    fer.rotation.x = Math.PI / 2; fer.position.z = fz; rodRig.add(fer);
  }
  // Antique Brass Spinning Reel Assembly!
  const reelGroup = new THREE.Group();
  reelGroup.position.set(0.28, 0.06, -0.12);
  const reelFoot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.08), mats.brassDark);
  reelFoot.position.x = -0.12; reelGroup.add(reelFoot);
  const reelSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.24, 18), mats.brass);
  reelSpool.rotation.x = Math.PI / 2; reelSpool.castShadow = true; reelGroup.add(reelSpool);
  const reelLine = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.17, 18), new THREE.MeshStandardMaterial({ color: 0xe8e2cc, roughness: 0.45 }));
  reelLine.rotation.x = Math.PI / 2; reelGroup.add(reelLine);
  // Animated Crank Arm + Walnut Knob
  const crankPivot = new THREE.Group();
  crankPivot.position.set(0.15, 0.02, 0.06);
  const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.05), mats.brass);
  crankArm.position.y = 0.11; crankPivot.add(crankArm);
  const crankKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.10, 10), mats.mahogany);
  crankKnob.rotation.z = Math.PI / 2; crankKnob.position.set(0.05, 0.22, 0); crankPivot.add(crankKnob);
  reelGroup.add(crankPivot);
  rodRig.add(reelGroup);
  boatRig.add(rodRig);

  // ===================== 7. 3D BENT-BAMBOO WOVEN LANDING NET (抄网) =====================
  const netRig = new THREE.Group();
  netRig.position.set(1.64, 0.16, 0.44);
  netRig.rotation.y = -0.12;

  const netHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.96, 10), mats.bamboo);
  netHandle.rotation.x = Math.PI / 2; netHandle.position.z = 0.62; netHandle.castShadow = true;
  netHandle.userData = { hit: 'net' };
  netRig.add(netHandle);
  pickables.push(netHandle);

  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.036, 10, 26), mats.bamboo);
  hoop.rotation.x = Math.PI / 2; hoop.scale.set(0.84, 1.18, 1); hoop.position.z = -0.26;
  hoop.castShadow = true;
  hoop.userData = { hit: 'net' };
  netRig.add(hoop);
  pickables.push(hoop);

  const meshSack = new THREE.Mesh(new THREE.SphereGeometry(0.39, 16, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), mats.netMesh);
  meshSack.scale.set(0.84, 0.85, 1.16); meshSack.position.set(0, 0.0, -0.26);
  meshSack.userData = { hit: 'net' };
  netRig.add(meshSack);
  pickables.push(meshSack);

  const netHalo = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.024, 8, 26), new THREE.MeshBasicMaterial({ color: 0xffe280 }));
  netHalo.rotation.x = Math.PI / 2; netHalo.scale.set(0.84, 1.18, 1); netHalo.position.set(0, 0.04, -0.26);
  netHalo.visible = false;
  netRig.add(netHalo);
  boatRig.add(netRig);

  // ===================== LIVE GAUGE TEXTURE PAINTERS =====================
  let lastDialKey = '';
  function paintDial(depthM, maxDepthM) {
    const key = `${depthM.toFixed(1)}/${maxDepthM}`;
    if (key === lastDialKey) return;
    lastDialKey = key;
    const g = dialCtx, s = 256, c = 128;
    const bg = g.createRadialGradient(c, c - 20, 8, c, c, 122);
    bg.addColorStop(0, '#2a3c38'); bg.addColorStop(1, '#101918');
    g.fillStyle = bg; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(238, 206, 140, 0.62)'; g.lineWidth = 4;
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI * 0.75 + (k / 8) * Math.PI * 1.5;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * 84, c + Math.sin(a) * 84);
      g.lineTo(c + Math.cos(a) * 108, c + Math.sin(a) * 108);
      g.stroke();
    }
    const r = Math.max(0, Math.min(1, depthM / Math.max(4, maxDepthM)));
    const na = Math.PI * 0.75 + r * Math.PI * 1.5;
    g.strokeStyle = '#ffd87a'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(na) * 82, c + Math.sin(na) * 82); g.stroke();
    g.fillStyle = '#ffd87a'; g.beginPath(); g.arc(c, c, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#faf0d8'; g.font = 'bold 42px -apple-system, sans-serif'; g.textAlign = 'center';
    g.fillText(`${depthM.toFixed(1)}m`, c, c + 68);
    g.fillStyle = 'rgba(246, 224, 174, 0.72)'; g.font = 'bold 34px sans-serif';
    g.fillText('−', 44, c + 12); g.fillText('+', 212, c + 12);
    dialTex.needsUpdate = true;
  }

  let lastGaugeTick = 0;
  function paintGauge(t, fishState) {
    if (t - lastGaugeTick < 0.06) return;
    lastGaugeTick = t;
    const g = gaugeCtx, W = 384, H = 96;
    g.fillStyle = '#15100b'; g.fillRect(0, 0, W, H);
    const isFight = fishState.mode === 'fighting';
    const isNet = fishState.mode === 'netting';
    const tension = isFight ? fishState.tension : 0;
    const pct = isFight ? Math.max(0.04, Math.min(1, tension)) : (fishState.mode === 'waiting' || fishState.mode === 'bite' ? 0.07 : 0);

    if (pct > 0) {
      const gr = g.createLinearGradient(12, 0, W - 12, 0);
      gr.addColorStop(0, '#5ad496'); gr.addColorStop(0.55, '#f2b844'); gr.addColorStop(1, '#ef3c2d');
      g.fillStyle = gr;
      g.fillRect(12, 12, (W - 24) * pct, isFight ? 38 : 72);
    }
    if (isFight) {
      const stam = Math.max(0, Math.min(1, fishState.stamina / Math.max(0.1, fishState.maxStamina)));
      g.fillStyle = '#4cb8d6';
      g.fillRect(12, 56, (W - 24) * stam, 26);
    }
    g.fillStyle = '#fff3d6';
    g.font = 'bold 28px -apple-system, sans-serif';
    g.textAlign = 'right';
    const lbl = isFight
      ? `张力 ${Math.round(tension * 100)}% · ${fishState.distance.toFixed(1)}m`
      : isNet ? '鱼已脱力 · 点抄网！'
      : (fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite') ? '静候观漂' : '船舱待命';
    g.fillText(lbl, W - 18, isFight ? 41 : 58);
    gaugeTex.needsUpdate = true;
  }

  // ===================== 3D RAYCASTER TOUCH PICKING =====================
  const raycaster = new THREE.Raycaster();
  function hitTest(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    if (r.width < 20 || r.height < 20) return null;
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1));
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (!hits.length) return null;
    const h = hits[0];
    const d = h.object.userData;
    if (d.hit === 'line') return { type: 'line', idx: d.idx };
    if (d.hit === 'chum') return { type: 'chum' };
    if (d.hit === 'net') return { type: 'net' };
    if (d.hit === 'depth') {
      const localPt = dialGroup.worldToLocal(h.point.clone());
      return { type: 'depth', delta: localPt.x < 0 ? -1 : 1 };
    }
    return null;
  }

  let reelSpin = 0;
  function render({ dt, t, phase, boat, fishState, lineIdx, deckPtr, depthM = 3.0, maxDepthM = 12.0 }) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const w = Math.floor(rect.width), h = Math.floor(rect.height);
    if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Adapt camera height gracefully between wide landscape & square portrait half-fold ratios!
      camera.position.set(0, camera.aspect > 1.55 ? 4.45 : 5.25, 1.25);
      camera.lookAt(0, 0.05, 0.14);
      camera.updateProjectionMatrix();
    }

    const isFight = fishState.mode === 'fighting';
    const isNet = fishState.mode === 'netting';
    const tension = isFight ? fishState.tension : 0;

    // Sync time-of-day warm lighting with upper 3D lake!
    if (phase === 'night') {
      scene.background.setHex(0x0b1626);
      sun.intensity = 0.55; hemi.intensity = 0.58;
      lanternPt.intensity = 3.2 + Math.sin(t * 7.5) * 0.35;
    } else if (phase === 'dusk') {
      scene.background.setHex(0x222024);
      sun.color.setHex(0xffbe74); sun.intensity = 1.25; hemi.intensity = 0.80;
      lanternPt.intensity = 2.4 + Math.sin(t * 7.5) * 0.25;
    } else {
      scene.background.setHex(0x18343a);
      sun.color.setHex(0xfff0d2); sun.intensity = 1.50; hemi.intensity = 0.96;
      lanternPt.intensity = 1.0 + Math.sin(t * 7.5) * 0.12;
    }

    // Gentle boat rocking synced with upper world waves
    boatRig.rotation.z = Math.sin(t * 1.15) * 0.018 + (boat.roll || 0) * 0.35;
    boatRig.rotation.x = Math.cos(t * 1.35) * 0.012;

    // Live brass gauges
    paintDial(depthM, maxDepthM);
    paintGauge(t, fishState);

    // Highlight active 3D line spool & celadon chum jar
    for (let i = 0; i < spoolMeshes.length; i++) {
      const active = i === lineIdx;
      spoolMeshes[i].ring.visible = active;
      if (active) spoolMeshes[i].thread.rotation.y += dt * 0.6;
    }
    jarGlow.visible = Date.now() < fishState.chumUntilMs;

    // Animate 3D bamboo rod butt & antique brass spinning reel!
    const dragX = deckPtr?.active ? Math.max(-0.55, Math.min(0.55, deckPtr.dx * 0.008)) : 0;
    const dragZ = deckPtr?.active ? Math.max(-0.42, Math.min(0.42, deckPtr.dy * 0.007)) : 0;
    const fightLean = isFight ? fishState.runDir * (0.22 + tension * 0.24) : 0;
    const vibeX = isFight && tension > 0.38 ? (Math.random() - 0.5) * tension * 0.09 : 0;
    const vibeZ = isFight && tension > 0.38 ? (Math.random() - 0.5) * tension * 0.07 : 0;

    rodRig.position.set(0.76 + dragX * 0.75 + vibeX, 0.26 + (deckPtr?.active ? 0.14 : 0), 0.56 + dragZ * 0.65 + vibeZ);
    rodRig.rotation.set(
      (deckPtr?.active ? Math.max(-0.35, Math.min(0.35, -dragZ * 0.6)) : 0) + (isFight ? -0.18 - tension * 0.16 : 0),
      -dragX * 0.55 - fightLean,
      -fightLean * 0.45
    );
    if (isFight && fishState.runDir === 0 && deckPtr?.active) reelSpin += dt * 16;
    else if (isFight && fishState.runDir !== 0) reelSpin -= dt * 10 * tension;
    else if (fishState.mode === 'casting') reelSpin += dt * 12;
    crankPivot.rotation.x = reelSpin;
    reelSpool.rotation.y = reelSpin * 0.5;

    // Animate 3D woven landing net readiness lift during netting!
    netHalo.visible = isNet;
    netRig.position.y = isNet ? 0.42 + Math.sin(t * 5.2) * 0.07 : 0.16;
    netRig.position.z = isNet ? 0.16 : 0.44;
    netRig.rotation.x = isNet ? -0.18 : 0;

    renderer.render(scene, camera);
  }

  return { render, hitTest };
}
