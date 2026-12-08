// Shared Hand-Painted Procedural PBR Textures & Stylized Ghibli Materials for Quiet Lake V0.2.41
// Used by BOTH the 3D Lake World (renderer-three.js) and the 3D First-Person Boat Cockpit (cockpit-three.js)
// so upper bow and lower cockpit share 100% cohesive honey-cedar wood, vermilion lacquer, brass, and lighting!

export function createStudioMaterials(THREE) {
  function makeCanvasTex(size, drawFn, repeatX = 1, repeatY = 1, srgb = true) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const g = c.getContext('2d');
    drawFn(g, size);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (srgb && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  // 1. Warm Honey-Cedar Boat Plank Texture + Matching Wood Grain Bump Map
  const cedarMap = makeCanvasTex(512, (g, s) => {
    g.fillStyle = '#9c6334';
    g.fillRect(0, 0, s, s);
    const planks = 6;
    const pw = s / planks;
    for (let p = 0; p < planks; p++) {
      const x0 = p * pw;
      const tone = (p % 3 - 1) * 10;
      const gr = g.createLinearGradient(x0, 0, x0 + pw, 0);
      gr.addColorStop(0, `rgb(${136 + tone}, ${82 + tone}, ${42 + tone})`);
      gr.addColorStop(0.5, `rgb(${168 + tone}, ${106 + tone}, ${56 + tone})`);
      gr.addColorStop(1, `rgb(${130 + tone}, ${78 + tone}, ${38 + tone})`);
      g.fillStyle = gr;
      g.fillRect(x0, 0, pw, s);
      // Hand-painted organic wood fibers
      for (let i = 0; i < 42; i++) {
        const fx = x0 + 4 + ((i * 37 + p * 19) % (pw - 8));
        g.strokeStyle = i % 2 === 0 ? 'rgba(72,38,14,0.18)' : 'rgba(246,198,128,0.12)';
        g.lineWidth = 1.2 + (i % 3) * 0.6;
        g.beginPath();
        g.moveTo(fx, 0);
        g.bezierCurveTo(fx + Math.sin(i) * 5, s * 0.33, fx - Math.cos(i) * 5, s * 0.66, fx, s);
        g.stroke();
      }
      // Dark caulked plank seam + subtle brass nails
      g.fillStyle = 'rgba(34, 18, 8, 0.72)';
      g.fillRect(x0, 0, 3, s);
      g.fillStyle = 'rgba(255, 224, 168, 0.14)';
      g.fillRect(x0 + 3, 0, 1.5, s);
    }
  }, 1, 1, true);

  const cedarBump = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, s, s);
    const pw = s / 6;
    for (let p = 0; p < 6; p++) {
      const x0 = p * pw;
      g.fillStyle = '#202020';
      g.fillRect(x0, 0, 2.5, s);
      for (let i = 0; i < 24; i++) {
        g.strokeStyle = i % 2 ? 'rgba(220,220,220,0.22)' : 'rgba(40,40,40,0.22)';
        g.beginPath();
        g.moveTo(x0 + 4 + (i * 17) % (pw - 8), 0);
        g.lineTo(x0 + 4 + ((i * 17 + 5) % (pw - 8)), s);
        g.stroke();
      }
    }
  }, 1, 1, false);

  // 2. Hand-Brushed Vermilion Lacquer Timber Texture
  const vermilionMap = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#a43622';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(66,18,10,0.16)' : 'rgba(232,118,68,0.14)';
      g.fillRect(0, (i * 17) % s, s, 2 + (i % 4));
    }
  }, 1, 1, true);

  // 3. Woven Golden Bamboo / Straw Weave Texture
  const strawMap = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#d4aa64';
    g.fillRect(0, 0, s, s);
    const step = 12;
    for (let y = 0; y < s; y += step) {
      for (let x = 0; x < s; x += step) {
        const alt = ((x / step) + (y / step)) % 2 === 0;
        g.fillStyle = alt ? '#e4bf7c' : '#b88b46';
        g.fillRect(x + 1, y + 1, step - 2, step - 2);
        g.fillStyle = 'rgba(72,46,16,0.22)';
        g.fillRect(x, y, step, 1.2);
      }
    }
  }, 2, 2, true);

  // 4. Riverbed Pebbles, Sand & Moss Texture (for sculpted 3D bathymetry!)
  const pebbleMap = makeCanvasTex(512, (g, s) => {
    g.fillStyle = '#9c8f6e';
    g.fillRect(0, 0, s, s);
    // Subtle organic sand mottling
    for (let i = 0; i < 420; i++) {
      const x = (i * 137.5) % s, y = (i * 223.1) % s;
      const r = 6 + (i % 15);
      g.fillStyle = i % 3 === 0 ? 'rgba(182,168,128,0.28)' : i % 3 === 1 ? 'rgba(96,112,86,0.24)' : 'rgba(128,118,92,0.26)';
      g.beginPath(); g.ellipse(x, y, r * 1.25, r * 0.85, (i * 0.7) % Math.PI, 0, Math.PI * 2); g.fill();
    }
    // Smooth rounded river pebbles with sunlit tops and shaded rims
    for (let i = 0; i < 240; i++) {
      const x = (i * 191.3 + 23) % s, y = (i * 317.7 + 41) % s;
      const rx = 5 + (i % 10) * 1.1, ry = rx * (0.68 + (i % 4) * 0.08);
      const ang = (i * 1.3) % Math.PI;
      const shades = ['#7d8272', '#a89c80', '#6a7468', '#b8aa88', '#897e68', '#5e6d62'];
      g.save();
      g.translate(x, y); g.rotate(ang);
      g.fillStyle = 'rgba(28,34,26,0.30)';
      g.beginPath(); g.ellipse(1.5, 2, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = shades[i % shades.length];
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,250,232,0.18)';
      g.beginPath(); g.ellipse(-rx * 0.25, -ry * 0.25, rx * 0.45, ry * 0.35, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  }, 6, 6, true);

  // 5. Cork Rod Grip Texture
  const corkMap = makeCanvasTex(128, (g, s) => {
    g.fillStyle = '#c89b64';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = i % 2 ? 'rgba(92,58,28,0.28)' : 'rgba(248,220,174,0.24)';
      g.fillRect((i * 47) % s, (i * 83) % s, 3 + (i % 5), 2 + (i % 3));
    }
  }, 1, 2, true);

  // 6. Woven Cream Mesh Alpha Texture for 3D Landing Net Sack!
  const netAlpha = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, s, s);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 4.5;
    const step = 24;
    for (let i = -s; i < s * 2; i += step) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke();
      g.beginPath(); g.moveTo(i + s, 0); g.lineTo(i, s); g.stroke();
    }
  }, 2, 2, false);

  // 7. Soft Painterly Foliage Cluster Alpha Texture (for lush non-primitive tree canopies!)
  const leafAlpha = makeCanvasTex(256, (g, s) => {
    g.clearRect(0, 0, s, s);
    const cx = s * 0.5, cy = s * 0.5;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + (i % 3) * 0.15;
      const dist = (i % 4) * 18 + 14;
      const lx = cx + Math.cos(a) * dist;
      const ly = cy + Math.sin(a) * dist;
      g.save();
      g.translate(lx, ly); g.rotate(a);
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(0, 0, 32, 18, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  }, 1, 1, false);

  // 8. Golden Millet Grain Texture for Celadon Chum Jar
  const milletMap = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#c8922c';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 480; i++) {
      const x = (i * 67.3) % s, y = (i * 113.7) % s;
      g.fillStyle = i % 3 === 0 ? '#f4cf6a' : i % 3 === 1 ? '#dca338' : '#a8741c';
      g.beginPath(); g.arc(x, y, 3.2 + (i % 3), 0, Math.PI * 2); g.fill();
    }
  }, 1, 1, true);

  return {
    tex: { cedarMap, cedarBump, vermilionMap, strawMap, pebbleMap, corkMap, netAlpha, leafAlpha, milletMap },
    cedar: new THREE.MeshStandardMaterial({ map: cedarMap, bumpMap: cedarBump, bumpScale: 0.03, roughness: 0.72, metalness: 0.04 }),
    cedarDark: new THREE.MeshStandardMaterial({ map: cedarMap, bumpMap: cedarBump, bumpScale: 0.03, color: 0xb68d68, roughness: 0.78, metalness: 0.04 }),
    vermilion: new THREE.MeshStandardMaterial({ map: vermilionMap, roughness: 0.52, metalness: 0.08 }),
    mahogany: new THREE.MeshStandardMaterial({ color: 0x5c2d18, bumpMap: cedarBump, bumpScale: 0.02, roughness: 0.45, metalness: 0.08 }),
    velvet: new THREE.MeshStandardMaterial({ color: 0x16422c, roughness: 0.94, metalness: 0.0 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd8a84e, roughness: 0.28, metalness: 0.84 }),
    brassDark: new THREE.MeshStandardMaterial({ color: 0x86652c, roughness: 0.42, metalness: 0.76 }),
    celadon: new THREE.MeshStandardMaterial({ color: 0x9ec4bc, roughness: 0.18, metalness: 0.06 }),
    millet: new THREE.MeshStandardMaterial({ map: milletMap, roughness: 0.75, metalness: 0.02 }),
    straw: new THREE.MeshStandardMaterial({ map: strawMap, roughness: 0.85, metalness: 0.02 }),
    cork: new THREE.MeshStandardMaterial({ map: corkMap, roughness: 0.88, metalness: 0.02 }),
    bamboo: new THREE.MeshStandardMaterial({ color: 0xc99648, roughness: 0.36, metalness: 0.08 }),
    rattan: new THREE.MeshStandardMaterial({ color: 0x3c2110, roughness: 0.75, metalness: 0.05 }),
    rope: new THREE.MeshStandardMaterial({ color: 0xc7a872, roughness: 0.92, metalness: 0.0 }),
    netMesh: new THREE.MeshStandardMaterial({ color: 0xe6d6b5, alphaMap: netAlpha, transparent: true, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.88 }),
    lanternGlow: new THREE.MeshStandardMaterial({ color: 0xfff0b8, emissive: 0xffb844, emissiveIntensity: 2.2, roughness: 0.2 }),
  };
}
