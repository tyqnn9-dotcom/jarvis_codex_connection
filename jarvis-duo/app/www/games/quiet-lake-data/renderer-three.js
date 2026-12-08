// AAA Hybrid 3D World Engine for Quiet Lake V0.2.41 (Three.js r187)
// Combines:
//  - True 3D sculpted heroes: lofted wooden clinker rowboat, dipping oars, straw-hat angler, sleeping ginger cat,
//    coiled hemp rope, glowing brass lantern (live PointLight), companion 3D otter, underwater fish schools
//  - Proper ACES + sRGB gamma-encoded translucent 3D Fresnel water + live Voronoi caustics + 16 3D GPU ripples
//  - Hand-painted Studio Ghibli 3D bathymetry lakebed (maps/<id>_sail.webp projected in 3D beneath real translucent water!)
//  - Grand curved Studio Ghibli 3D horizon cyclorama dome (maps/<id>_horizon.webp in Half-Fold seated-in-bow 3D view!)
//  - Unobstructed macro 3D 7-目 Chinese reed float + flexing C-curve 3D bamboo rod + wind-line harmonics + breaching 3D watercolor fish!

import { createStudioMaterials } from './three-materials.js';

export function createPondRenderer3D(canvas, MAPS, SPECIES, assets) {
  if (typeof THREE === 'undefined') return null;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xd6e8e0, 0.0045);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(38, 1.2, 0.12, 260);
  const mats = createStudioMaterials(THREE);

  // ===================== LIGHTS =====================
  const hemiLight = new THREE.HemisphereLight(0xeef8ff, 0x4c786c, 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4d8, 2.0);
  sunLight.position.set(18, 32, 16);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 110;
  sunLight.shadow.camera.left = -24;
  sunLight.shadow.camera.right = 24;
  sunLight.shadow.camera.top = 24;
  sunLight.shadow.camera.bottom = -24;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Per-biome luminous sunlit water palettes (sRGB artistic values converted properly inside shader!)
  const BIOME_PALETTE = {
    jiangnan:    { shallow: 0x52c4a8, deep: 0x1d6864, sky: 0xf7e3bc, fog: 0xdce6d6 },
    mountain:    { shallow: 0x4ad4bc, deep: 0x186e74, sky: 0xcbe8f6, fog: 0xcde8e4 },
    yangtze:     { shallow: 0x769fb0, deep: 0x2c4f66, sky: 0xdce4ee, fog: 0xcfdbe4 },
    north:       { shallow: 0x3c9ad6, deep: 0x12427a, sky: 0xcbe4f8, fog: 0xc4ddf0 },
    karst:       { shallow: 0x46d6b4, deep: 0x14706a, sky: 0xdff2e4, fog: 0xd0ece2 },
    lingnan:     { shallow: 0x74b868, deep: 0x2c603e, sky: 0xf2ebd0, fog: 0xd6e2c8 },
    plateau:     { shallow: 0x2ea6e6, deep: 0x0d4c94, sky: 0x6cb8f4, fog: 0xaed8f4 },
    yellowriver: { shallow: 0xd29c4c, deep: 0x7a5422, sky: 0xf8c88c, fog: 0xe6c8a2 },
    dongting:    { shallow: 0x62b49c, deep: 0x24585c, sky: 0xf4c4ac, fog: 0xe4cec4 },
  };

  // ===================== STUDIO GHIBLI TEXTURE CACHE =====================
  const imgTexCache = new Map();
  function getMapTexture(rel, onApply) {
    if (imgTexCache.has(rel)) {
      const t = imgTexCache.get(rel);
      if (onApply) onApply(t);
      return t;
    }
    const img = assets?.readyImg(rel, loaded => {
      const tex = new THREE.Texture(loaded);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      imgTexCache.set(rel, tex);
      if (onApply) onApply(tex);
    });
    if (img) {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      imgTexCache.set(rel, tex);
      if (onApply) onApply(tex);
      return tex;
    }
    return null;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  let curMap = MAPS[0];
  let colliders = [];

  function waterDepthMeters(wx, wz) {
    const map = curMap;
    let num = 0, den = 0;
    for (const z of map.zones) {
      const d2 = (wx - z.cx) * (wx - z.cx) + (wz - z.cz) * (wz - z.cz) + 18;
      const w = 1 / d2;
      num += z.baseDepth * w;
      den += w;
    }
    const base = den > 0 ? num / den : map.maxDepth * 0.45;
    const edgeR = Math.hypot(wx / (map.worldW * 0.48), wz / (map.worldH * 0.48));
    const shoreShallow = clamp(1 - Math.max(0, edgeR - 0.62) * 1.45, 0.25, 1.0);
    return clamp(Math.round(base * shoreShallow * 2) / 2, 1.0, map.maxDepth);
  }

  function bedElevation(wx, wz, map) {
    const rx = wx / (map.worldW * 0.49);
    const rz = wz / (map.worldH * 0.49);
    const r = Math.hypot(rx, rz);
    if (r < 0.86) {
      const d = waterDepthMeters(wx, wz);
      return -clamp(d * 0.16, 0.28, 2.2) + Math.sin(wx * 0.45) * Math.cos(wz * 0.45) * 0.08;
    }
    return -0.25 + clamp((r - 0.86) / 0.24, 0, 1) * 1.35;
  }

  // ===================== 1. STUDIO GHIBLI 3D BATHYMETRY LAKEBED (SAILING VIEW) =====================
  const bedUniforms = {
    uMap: { value: mats.tex.pebbleMap },
    uHasMap: { value: 0.0 },
    uTime: { value: 0 },
    uPhase: { value: 0 }, // 0 day, 1 dusk, 2 night
    uCausticCol: { value: new THREE.Color(0xeefcd2) },
  };

  let bedMesh = null;
  function buildLakebed(map) {
    if (bedMesh) { scene.remove(bedMesh); bedMesh.geometry.dispose(); }
    const W = map.worldW, H = map.worldH;
    const geo = new THREE.PlaneGeometry(W, H, 96, 76);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, bedElevation(pos.getX(i), pos.getZ(i), map));
    }
    geo.computeVertexNormals();

    const mat = new THREE.ShaderMaterial({
      uniforms: bedUniforms,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorld;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        precision highp float;
        varying vec2 vUv;
        varying vec3 vWorld;
        uniform sampler2D uMap;
        uniform float uHasMap, uTime, uPhase;
        uniform vec3 uCausticCol;

        float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float voronoi(vec2 p, float t){
          vec2 g=floor(p), f=fract(p);
          float d1=8.0, d2=8.0;
          for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
            vec2 o=vec2(float(x),float(y));
            float h=hash21(g+o);
            vec2 pt=o+0.5+0.36*sin(t*1.1+6.283*vec2(h,fract(h*19.7)));
            float d=length(pt-f);
            if(d<d1){ d2=d1; d1=d; } else if(d<d2){ d2=d; }
          }
          return smoothstep(0.16, 0.0, d2-d1);
        }

        void main() {
          // Subtle underwater refraction wobble strictly where riverbed is submerged!
          float subMask = smoothstep(0.05, -0.25, vWorld.y);
          vec2 wobble = vec2(sin(vWorld.x * 0.8 + uTime * 1.4), cos(vWorld.z * 0.9 - uTime * 1.1)) * 0.0022 * subMask;
          vec3 col = texture2D(uMap, clamp(vUv + wobble, 0.002, 0.998)).rgb;

          // Live animated golden-jade Voronoi caustics shimmering across submerged lakebed
          float c1 = voronoi(vWorld.xz * 0.44 + vec2(uTime * 0.14, -uTime * 0.10), uTime);
          float c2 = voronoi(vWorld.xz * 0.66 - vec2(uTime * 0.09, uTime * 0.12), uTime * 0.85);
          float caust = (c1 * 0.62 + c2 * 0.42) * subMask * exp(-max(0.0, -vWorld.y) * 0.35);
          float dayMul = uPhase > 1.5 ? 0.16 : (uPhase > 0.5 ? 0.68 : 1.0);
          col += uCausticCol * caust * 0.18 * dayMul;

          // Harmonious cinema day / golden-dusk / starry-night grading (in sRGB-ready output!)
          if (uPhase > 0.5 && uPhase < 1.5) {
            col = mix(col, col * vec3(1.14, 0.90, 0.72) + vec3(0.04, 0.015, 0.0), 0.38);
          } else if (uPhase >= 1.5) {
            col = col * vec3(0.36, 0.52, 0.82) + vec3(0.015, 0.032, 0.068);
          }
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    bedMesh = new THREE.Mesh(geo, mat);
    bedMesh.receiveShadow = true;
    scene.add(bedMesh);

    const targetId = map.id;
    getMapTexture(`maps/${targetId}_sail.webp`, tex => {
      if (curMap.id !== targetId) return;
      bedUniforms.uMap.value = tex;
      bedUniforms.uHasMap.value = 1.0;
    });
  }

  // ===================== 2. GRAND CURVED 3D STUDIO GHIBLI HORIZON CYCLORAMA (HALF-FOLD VIEW) =====================
  const cycUniforms = {
    uHorizon: { value: mats.tex.pebbleMap },
    uTime: { value: 0 },
    uPhase: { value: 0 },
    uOpacity: { value: 0.0 },
  };
  // Curved panoramic backdrop cylinder positioned smoothly in front of the boat during Half-Fold Focus!
  const cycGeo = new THREE.CylinderGeometry(36, 36, 34, 48, 1, true, Math.PI * 0.58, Math.PI * 0.84);
  const cycMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: cycUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        // Flip horizontal so painting reads naturally left-to-right on inside of arc
        vUv = vec2(1.0 - uv.x, uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D uHorizon;
      uniform float uTime, uPhase, uOpacity;
      void main() {
        // Sample upper 62% of the hand-painted horizon (sky, clouds, mountains, bridges, bamboo, lotus banks!)
        // while lower lake water blends smoothly into our REAL 3D rippling Fresnel water plane!
        vec2 huv = vec2(vUv.x, clamp(0.32 + vUv.y * 0.68, 0.01, 0.99));
        vec3 col = texture2D(uHorizon, huv).rgb;
        if (uPhase > 0.5 && uPhase < 1.5) {
          col = mix(col, col * vec3(1.15, 0.88, 0.72) + vec3(0.05, 0.02, 0.0), 0.36);
        } else if (uPhase >= 1.5) {
          col = col * vec3(0.34, 0.48, 0.78) + vec3(0.012, 0.028, 0.068);
        }
        // Soft fade at very bottom edge so it melds invisibly with the 3D water horizon
        float alpha = uOpacity * smoothstep(0.0, 0.14, vUv.y);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
  const cyclorama = new THREE.Mesh(cycGeo, cycMat);
  cyclorama.renderOrder = 0;
  scene.add(cyclorama);

  // Soft Painterly Sky Zenith Cap (visible above cyclorama & reflected in water)
  const skyDomeMat = new THREE.MeshBasicMaterial({ color: 0xbfe2eb, side: THREE.BackSide, depthWrite: false, fog: false });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(120, 20, 12), skyDomeMat);
  scene.add(skyDome);

  // ===================== 3. LUMINOUS GAMMA-CORRECTED 3D TRANSLUCENT FRESNEL WATER SURFACE =====================
  const MAX_RIPPLES = 16;
  const rippleUniformArr = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, 1, 0));
  const waterUniforms = {
    uTime: { value: 0 },
    uShallow: { value: new THREE.Color(0x52c4a8) },
    uDeep: { value: new THREE.Color(0x1d6864) },
    uSkyCol: { value: new THREE.Color(0xf7e3bc) },
    uSunDir: { value: new THREE.Vector3(0.35, 0.55, -0.75).normalize() },
    uSunCol: { value: new THREE.Color(0xfff4d0) },
    uPhase: { value: 0 },
    uHalfFocus: { value: 0 },
    uRipples: { value: rippleUniformArr },
    uBoatShadow: { value: new THREE.Vector4(0, 0, 0, 1) }, // boatX, boatZ, boatYaw, active
  };

  let waterMesh = null;
  function buildWaterPlane(map) {
    if (waterMesh) { scene.remove(waterMesh); waterMesh.geometry.dispose(); }
    const W = map.worldW + 64, H = map.worldH + 64;
    const geo = new THREE.PlaneGeometry(W, H, 120, 120);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: waterUniforms,
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorld;
        void main() {
          vec3 p = position;
          float w = sin(p.x * 0.55 + uTime * 1.45) * 0.026
                  + cos(p.z * 0.62 - uTime * 1.15) * 0.022
                  + sin((p.x + p.z) * 0.92 + uTime * 2.05) * 0.012;
          p.y += w;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        precision highp float;
        varying vec3 vWorld;
        uniform float uTime, uPhase, uHalfFocus;
        uniform vec3 uShallow, uDeep, uSkyCol, uSunDir, uSunCol;
        uniform vec4 uRipples[16];
        uniform vec4 uBoatShadow;

        void main() {
          // Multi-frequency organic wave normal
          float nx = cos(vWorld.x * 0.95 + uTime * 1.6) * 0.075
                   + sin((vWorld.x - vWorld.z) * 1.85 + uTime * 2.3) * 0.045;
          float nz = -sin(vWorld.z * 1.05 - uTime * 1.3) * 0.075
                   + cos((vWorld.x + vWorld.z) * 1.65 - uTime * 1.9) * 0.045;
          float foamRing = 0.0;

          for (int i = 0; i < 16; i++) {
            vec4 rp = uRipples[i];
            if (rp.w <= 0.001) continue;
            vec2 d = vWorld.xz - rp.xy;
            float dist = length(d);
            float targetR = rp.z * rp.w;
            float env = exp(-pow((dist - targetR) * 2.5, 2.0)) * (1.0 - rp.z) * (1.0 - rp.z);
            float osc = sin((dist - targetR) * 10.5) * env;
            vec2 dir = dist > 0.001 ? d / dist : vec2(0.0);
            nx += dir.x * osc * 0.28;
            nz += dir.y * osc * 0.28;
            foamRing += max(0.0, env * (0.55 + 0.45 * sin((dist - targetR) * 7.0)));
          }

          vec3 N = normalize(vec3(nx, 1.0, nz));
          vec3 V = normalize(cameraPosition - vWorld);
          float fresnel = pow(1.0 - max(0.0, dot(N, V)), 2.6);

          // Luminous Ghibli water color (properly bright sRGB values!)
          float distFromCam = length(cameraPosition.xz - vWorld.xz);
          float horizonFade = smoothstep(5.0, 32.0, distFromCam);
          vec3 baseWater = mix(uShallow, uDeep, 0.35 + 0.45 * clamp(sin(vWorld.x * 0.12) * 0.5 + 0.5, 0.0, 1.0));
          // Blend smoothly into warm glowing sky reflection toward distant horizon!
          vec3 col = mix(baseWater, uSkyCol, clamp(0.18 + fresnel * 0.68 + horizonFade * 0.35 * uHalfFocus, 0.0, 0.90));

          // Glittering sunlit water sparkles!
          vec3 H = normalize(normalize(uSunDir) + V);
          float spec = pow(max(0.0, dot(N, H)), 90.0) * 1.15 + pow(max(0.0, dot(N, H)), 18.0) * 0.22;
          col += uSunCol * spec * (uPhase > 1.5 ? 0.38 : 0.95);

          // Expanding white ripple rings
          col = mix(col, vec3(0.97, 0.99, 0.95), clamp(foamRing * 0.65, 0.0, 0.85));

          // Soft realistic 3D boat ambient-occlusion shadow projected right onto water surface!
          vec2 bd = vWorld.xz - uBoatShadow.xy;
          float c = cos(uBoatShadow.z), s = sin(uBoatShadow.z);
          vec2 localB = vec2(bd.x * c - bd.y * s, bd.x * s + bd.y * c);
          float boatAO = exp(-dot(localB / vec2(0.95, 2.15), localB / vec2(0.95, 2.15)) * 1.45);
          col *= (1.0 - boatAO * 0.34);

          // Time-of-day grading
          if (uPhase > 0.5 && uPhase < 1.5) {
            col = mix(col, col * vec3(1.12, 0.88, 0.72) + vec3(0.06, 0.02, 0.0), 0.34);
          } else if (uPhase >= 1.5) {
            col = col * vec3(0.36, 0.52, 0.84) + vec3(0.015, 0.032, 0.072);
          }

          // CRITICAL: Crystal-clear transparency in Sailing Mode (alpha ~0.26..0.52) so the Studio Ghibli
          // painted lakebed & sunlit caustics shine straight through! Richer reflective opacity in Half-Fold Focus!
          float sailAlpha = clamp(0.22 + fresnel * 0.34 + spec * 0.25 + foamRing * 0.45 + boatAO * 0.18, 0.18, 0.78);
          float focusAlpha = clamp(0.74 + fresnel * 0.22 + foamRing * 0.20, 0.68, 0.96);
          float alpha = mix(sailAlpha, focusAlpha, uHalfFocus);
          gl_FragColor = vec4(col, alpha);
        }`,
    });
    waterMesh = new THREE.Mesh(geo, mat);
    waterMesh.renderOrder = 2;
    scene.add(waterMesh);
  }

  // ===================== 4. HIGH-CRAFT SCULPTED 3D HERO CLINKER ROWBOAT =====================
  function buildLoftedHull(outer) {
    const stations = 24, segs = 14;
    const positions = [], uvs = [], indices = [];
    const halfLen = 2.15, maxBeam = outer ? 0.88 : 0.80;
    for (let i = 0; i <= stations; i++) {
      const u = i / stations;
      const z = (u - 0.5) * halfLen * 2;
      const beam = maxBeam * Math.pow(Math.sin(Math.pow(u, 0.78) * Math.PI), 0.72) * (0.36 + 0.64 * Math.sin(u * Math.PI * 0.85 + 0.25));
      const sheerY = 0.34 + Math.pow(Math.max(0, u - 0.55) / 0.45, 2) * 0.20 + Math.pow(Math.max(0, 0.25 - u) / 0.25, 2) * 0.08;
      const keelY = (outer ? -0.18 : -0.11) + Math.pow(Math.max(0, u - 0.7) / 0.3, 2) * 0.26;
      for (let j = 0; j <= segs; j++) {
        const v = j / segs;
        const a = (v - 0.5) * Math.PI;
        const x = Math.sin(a) * beam;
        const y = lerp(keelY, sheerY, Math.pow(Math.abs(Math.sin(a)), 1.35));
        positions.push(x, y, z);
        uvs.push(v, u * 2.5);
      }
    }
    const stride = segs + 1;
    for (let i = 0; i < stations; i++) {
      for (let j = 0; j < segs; j++) {
        const a = i * stride + j, b = a + 1, c = a + stride, d = c + 1;
        if (outer) indices.push(a, c, b, b, c, d);
        else indices.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }

  const boatGroup = new THREE.Group();
  scene.add(boatGroup);

  const outerHull = new THREE.Mesh(buildLoftedHull(true), mats.vermilion);
  outerHull.castShadow = true; outerHull.receiveShadow = true;
  boatGroup.add(outerHull);

  const innerHull = new THREE.Mesh(buildLoftedHull(false), mats.cedar);
  innerHull.receiveShadow = true;
  boatGroup.add(innerHull);

  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.05, 2.85), mats.cedar);
  floorDeck.position.set(0, -0.05, -0.10); floorDeck.receiveShadow = true;
  boatGroup.add(floorDeck);

  const bowBench = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 0.64), mats.cedar);
  bowBench.position.set(0, 0.27, 1.10); bowBench.castShadow = true; bowBench.receiveShadow = true;
  boatGroup.add(bowBench);
  const midBench = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.44), mats.cedar);
  midBench.position.set(0, 0.25, -0.04); midBench.castShadow = true;
  boatGroup.add(midBench);
  const sternBench = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 0.46), mats.cedar);
  sternBench.position.set(0, 0.26, -1.28);
  boatGroup.add(sternBench);

  // Subtle low wooden prow stem post (cleanly low so it NEVER blocks the 7-目 float!)
  const stemPost = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.20, 0.14), mats.cedarDark);
  stemPost.position.set(0, 0.48, 2.04);
  boatGroup.add(stemPost);

  // Coiled 3D Hemp Rope on Bow Thwart Left
  const ropeGroup = new THREE.Group();
  ropeGroup.position.set(-0.26, 0.33, 1.06);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14 - i * 0.032, 0.022, 7, 18), mats.rope);
    ring.rotation.x = Math.PI / 2; ring.position.y = i * 0.012;
    ropeGroup.add(ring);
  }
  boatGroup.add(ropeGroup);

  // Hanging 3D Antique Brass Oil Lantern + Live Warm PointLight (tucked slightly left-center!)
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(-0.02, 0.31, 1.24);
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.075, 12), mats.brass);
  lBase.position.y = 0.038; lanternGroup.add(lBase);
  const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.15, 12), mats.lanternGlow);
  lGlass.position.y = 0.15; lanternGroup.add(lGlass);
  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.075, 12), mats.brass);
  lCap.position.y = 0.26; lanternGroup.add(lCap);
  const lHoop = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.011, 6, 16, Math.PI), mats.brassDark);
  lHoop.position.y = 0.28; lanternGroup.add(lHoop);
  const lanternLight = new THREE.PointLight(0xffbe5e, 1.6, 10, 1.5);
  lanternLight.position.set(0, 0.24, 0);
  lanternGroup.add(lanternLight);
  boatGroup.add(lanternGroup);

  // Curled Sleeping 3D Ginger Tabby Cat beside Lantern!
  const catGroup = new THREE.Group();
  catGroup.position.set(0.24, 0.31, 1.06);
  const catMat = new THREE.MeshStandardMaterial({ color: 0xe29244, roughness: 0.86 });
  const catCream = new THREE.MeshStandardMaterial({ color: 0xf6d4a8, roughness: 0.88 });
  const catBody = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), catMat);
  catBody.scale.set(1.25, 0.68, 0.95); catBody.position.y = 0.07; catGroup.add(catBody);
  const catHead = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), catMat);
  catHead.position.set(-0.08, 0.11, 0.07); catGroup.add(catHead);
  for (const ex of [-0.04, 0.04]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.06, 4), catMat);
    ear.position.set(-0.08 + ex, 0.18, 0.07); catGroup.add(ear);
  }
  const catTail = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 6, 14, Math.PI * 1.15), catCream);
  catTail.rotation.x = Math.PI / 2; catTail.position.set(0.02, 0.04, 0.02); catGroup.add(catTail);
  boatGroup.add(catGroup);

  const boxMini = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.26), mats.mahogany);
  boxMini.position.set(-0.28, 0.06, -0.78); boxMini.rotation.y = 0.32;
  boatGroup.add(boxMini);
  const creelMini = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 10), mats.straw);
  creelMini.position.set(0.28, 0.08, -0.74);
  boatGroup.add(creelMini);

  // 3D Straw-Hat Angler (hidden automatically during Half-Fold Bow First-Person View)
  const anglerGroup = new THREE.Group();
  anglerGroup.position.set(0, 0.28, -0.06);
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x3b5c86, roughness: 0.84 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xeac09a, roughness: 0.76 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.32, 6, 10), coatMat);
  torso.position.y = 0.34; torso.castShadow = true; anglerGroup.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), skinMat);
  head.position.y = 0.66; anglerGroup.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.24, 20), mats.straw);
  hat.position.y = 0.80; hat.castShadow = true; anglerGroup.add(hat);
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.026, 6, 16), mats.vermilion);
  ribbon.rotation.x = Math.PI / 2; ribbon.position.y = 0.76; anglerGroup.add(ribbon);
  boatGroup.add(anglerGroup);

  // Dual Sculpted 3D Wooden Oars
  function makeOar(side) {
    const piv = new THREE.Group();
    piv.position.set(side * 0.78, 0.36, 0.02);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 2.35, 8), mats.cedar);
    shaft.rotation.z = Math.PI / 2; shaft.position.x = side * 0.72; shaft.castShadow = true;
    piv.add(shaft);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.032, 0.22), mats.cedar);
    blade.position.x = side * 1.94; piv.add(blade);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.225), mats.vermilion);
    tip.position.x = side * 2.26; piv.add(tip);
    return piv;
  }
  const oarL = makeOar(-1), oarR = makeOar(1);
  boatGroup.add(oarL, oarR);

  // 3D Companion Otter
  const otterGroup = new THREE.Group();
  const otterDark = new THREE.MeshStandardMaterial({ color: 0x6c4832, roughness: 0.82 });
  const otterBelly = new THREE.MeshStandardMaterial({ color: 0xe2ccae, roughness: 0.86 });
  const oBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.46, 6, 10), otterDark);
  oBody.rotation.x = Math.PI / 2; otterGroup.add(oBody);
  const oChest = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), otterBelly);
  oChest.scale.set(0.95, 0.68, 1.3); oChest.position.set(0, 0.07, 0.08); otterGroup.add(oChest);
  const oHead = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), otterDark);
  oHead.position.set(0, 0.09, 0.38); otterGroup.add(oHead);
  const oTail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 7), otterDark);
  oTail.rotation.x = -Math.PI / 2; oTail.position.set(0, -0.02, -0.46); otterGroup.add(oTail);
  scene.add(otterGroup);

  // ===================== 5. UNDERWATER 3D FISH SCHOOLS =====================
  let visibleFish = [];
  let curiousFish = null;
  const fishSchoolGroup = new THREE.Group();
  scene.add(fishSchoolGroup);

  function rebuildFishSchool(map) {
    while (fishSchoolGroup.children.length) {
      const m = fishSchoolGroup.children.pop();
      m.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    }
    visibleFish = [];
    curiousFish = null;
    const rng = mulberry32((map.seed || 100) + 55);
    const mapBit = 1 << map.idx;
    const pool = SPECIES.filter(s => (s.maps & mapBit) !== 0 && s.vis >= 0.38);
    const hw = map.worldW * 0.36, hh = map.worldH * 0.36;
    const fishMat = new THREE.MeshStandardMaterial({ color: 0x164246, roughness: 0.55 });
    for (let i = 0; i < 12; i++) {
      const sp = pool.length ? pool[Math.floor(rng() * pool.length)] : SPECIES[0];
      const g = new THREE.Group();
      const len = clamp(0.45 + (sp.cm[0] + sp.cm[1]) * 0.008, 0.45, 1.05);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.16 * len, 8, 6), fishMat);
      body.scale.set(0.60, 0.70, 2.3); g.add(body);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14 * len, 0.30 * len, 4), fishMat);
      tail.rotation.x = Math.PI / 2; tail.position.z = -0.44 * len; g.add(tail);
      const ang = rng() * Math.PI * 2, rad = 0.14 + rng() * 0.60;
      const fx = Math.cos(ang) * hw * rad, fz = Math.sin(ang) * hh * rad;
      g.position.set(fx, -0.24 - rng() * 0.18, fz);
      fishSchoolGroup.add(g);
      visibleFish.push({
        sp, mesh: g, tail,
        x: fx, z: fz, y: g.position.y,
        yaw: rng() * Math.PI * 2, spd: 0.45 + rng() * 0.65,
        phase: rng() * 6.28, turnT: 1.5 + rng() * 3.5,
        targetX: null, targetZ: null,
      });
    }
  }

  // ===================== 6. MACRO 3D 7-目 GRADUATED CHINESE REED FLOAT =====================
  const floatGroup = new THREE.Group();
  floatGroup.visible = false;
  const fStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.52, 8), mats.rattan);
  fStem.position.y = -0.62; floatGroup.add(fStem);
  const fBelly = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), new THREE.MeshStandardMaterial({ color: 0xf6e6be, roughness: 0.24 }));
  fBelly.scale.set(1, 2.5, 1); fBelly.position.y = -0.24; floatGroup.add(fBelly);
  const fCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 0.08, 12), mats.vermilion);
  fCollar.position.y = -0.04; floatGroup.add(fCollar);
  // 7 Bright Fluorescent Alternating Graduated Segments (7目!)
  const segH = 0.125;
  const muCols = [0xff4422, 0xddff28, 0xff4422, 0x3ae86a, 0xff4422, 0xddff28, 0xff4422];
  for (let i = 0; i < 7; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, segH * 0.84, 10), new THREE.MeshBasicMaterial({ color: muCols[i] }));
    seg.position.y = 0.05 + i * segH;
    floatGroup.add(seg);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, segH * 0.18, 10), new THREE.MeshBasicMaterial({ color: 0x161210 }));
    band.position.y = 0.05 + i * segH + segH * 0.48;
    floatGroup.add(band);
  }
  scene.add(floatGroup);

  // ===================== 7. DYNAMIC 3D FLEXING BAMBOO ROD, WIND-LINE & BREACHING WATERCOLOR FISH =====================
  const rodGroup = new THREE.Group();
  scene.add(rodGroup);
  let rodTube = null;
  const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const lineMat = new THREE.LineBasicMaterial({ color: 0xf8faf2, transparent: true, opacity: 0.88 });
  const fishingLine = new THREE.Line(lineGeo, lineMat);
  fishingLine.visible = false;
  scene.add(fishingLine);

  const windLineGeo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 18 }, () => new THREE.Vector3()));
  const windLineMat = new THREE.LineBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0.0 });
  const windLine = new THREE.Line(windLineGeo, windLineMat);
  windLine.visible = false;
  scene.add(windLine);

  const fightFishGeo = new THREE.PlaneGeometry(1.7, 1.0, 8, 1);
  const fightFishMat = new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.15, side: THREE.DoubleSide, roughness: 0.35 });
  const fightFishMesh = new THREE.Mesh(fightFishGeo, fightFishMat);
  fightFishMesh.visible = false;
  scene.add(fightFishMesh);
  let fightFishSpId = -1;
  const fishTexCache = new Map();

  const foamMat = new THREE.MeshBasicMaterial({ color: 0xf6fcfc, transparent: true, opacity: 0.0, depthWrite: false });
  const foamRingMesh = new THREE.Mesh(new THREE.CircleGeometry(1.15, 22), foamMat);
  foamRingMesh.rotation.x = -Math.PI / 2;
  foamRingMesh.position.y = 0.05;
  scene.add(foamRingMesh);

  const MAX_DROPS = 90;
  const dropGeo = new THREE.SphereGeometry(0.08, 6, 5);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xf6fcff, transparent: true, opacity: 0.88 });
  const dropInst = new THREE.InstancedMesh(dropGeo, dropMat, MAX_DROPS);
  dropInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < MAX_DROPS; i++) { dummy.scale.set(0, 0, 0); dummy.updateMatrix(); dropInst.setMatrixAt(i, dummy.matrix); }
  scene.add(dropInst);

  // ===================== MAP LOADER =====================
  function loadMap(idx) {
    curMap = MAPS[clamp(idx | 0, 0, MAPS.length - 1)];
    const targetId = curMap.id;
    assets?.preloadMap(targetId);
    buildLakebed(curMap);
    buildWaterPlane(curMap);
    rebuildFishSchool(curMap);

    // Subtle outer shore colliders so boat stays cleanly inside open water!
    colliders = [];
    const rng = mulberry32(curMap.seed || 1011);
    const hw = curMap.worldW * 0.44, hh = curMap.worldH * 0.44;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + rng() * 0.3;
      colliders.push({ x: Math.cos(a) * hw * 0.90, z: Math.sin(a) * hh * 0.90, r: 1.5 });
    }

    getMapTexture(`maps/${targetId}_horizon.webp`, tex => {
      if (curMap.id !== targetId) return;
      cycUniforms.uHorizon.value = tex;
    });
  }

  function attractNearestVisibleFish(bx, bz) {
    let best = null, bestD = 9.5;
    for (const f of visibleFish) {
      const d = Math.hypot(f.x - bx, f.z - bz);
      if (d < bestD) { bestD = d; best = f; }
    }
    curiousFish = best;
    if (best) { best.targetX = bx; best.targetZ = bz; }
    return best ? best.sp : null;
  }

  function clearCuriousFish() {
    if (curiousFish) { curiousFish.targetX = null; curiousFish.targetZ = null; }
    curiousFish = null;
  }

  const raycaster = new THREE.Raycaster();
  const waterPlaneMath = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function screenToWater(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return null;
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1));
    raycaster.setFromCamera(ndc, camera);
    const hit = new THREE.Vector3();
    return raycaster.ray.intersectPlane(waterPlaneMath, hit) ? { x: hit.x, z: hit.z } : null;
  }

  // ===================== PHASE LIGHTING & PALETTE =====================
  const camPos = new THREE.Vector3(0, 15, 11);
  const camLook = new THREE.Vector3(0, 0, 0);
  let focusBlend = 0;

  function applyPhaseLighting(phase, t) {
    const pal = BIOME_PALETTE[curMap.id] || BIOME_PALETTE.jiangnan;
    const isDusk = phase === 'dusk', isNight = phase === 'night';
    const phNum = isNight ? 2.0 : isDusk ? 1.0 : 0.0;
    bedUniforms.uPhase.value = phNum;
    cycUniforms.uPhase.value = phNum;
    waterUniforms.uPhase.value = phNum;

    waterUniforms.uShallow.value.setHex(pal.shallow);
    waterUniforms.uDeep.value.setHex(pal.deep);

    if (isNight) {
      waterUniforms.uSkyCol.value.setHex(0x28446c);
      waterUniforms.uSunCol.value.setHex(0xd8e8ff);
      waterUniforms.uSunDir.value.set(-0.32, 0.45, -0.82).normalize();
      skyDomeMat.color.setHex(0x14223a);
      fog.color.setHex(0x182840);
      sunLight.color.setHex(0xa8c6f2); sunLight.intensity = 0.85;
      hemiLight.color.setHex(0x5274a4); hemiLight.groundColor.setHex(0x182634); hemiLight.intensity = 0.72;
      lanternLight.intensity = 3.0 + Math.sin(t * 7.5) * 0.30;
    } else if (isDusk) {
      waterUniforms.uSkyCol.value.setHex(0xffc888);
      waterUniforms.uSunCol.value.setHex(0xffd284);
      waterUniforms.uSunDir.value.set(0.28, 0.25, -0.92).normalize();
      skyDomeMat.color.setHex(0xefa878);
      fog.color.setHex(0xdfae84);
      sunLight.color.setHex(0xffc27c); sunLight.intensity = 1.75;
      hemiLight.color.setHex(0xffdcb0); hemiLight.groundColor.setHex(0x463a30); hemiLight.intensity = 0.96;
      lanternLight.intensity = 2.2 + Math.sin(t * 7.5) * 0.22;
    } else {
      waterUniforms.uSkyCol.value.setHex(pal.sky);
      waterUniforms.uSunCol.value.setHex(0xfff5d4);
      waterUniforms.uSunDir.value.set(0.38, 0.56, -0.72).normalize();
      skyDomeMat.color.setHex(pal.sky);
      fog.color.setHex(pal.fog);
      sunLight.color.setHex(0xfff3d8); sunLight.intensity = 2.0;
      hemiLight.color.setHex(0xecf8ff); hemiLight.groundColor.setHex(0x4c786c); hemiLight.intensity = 1.15;
      lanternLight.intensity = 0.85 + Math.sin(t * 7.5) * 0.08;
    }
  }

  function render({ dt, t, phase, boat, duck, fishState, ripples, splashes, halfFoldFocus }) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const w = Math.floor(rect.width), h = Math.floor(rect.height);
    if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    bedUniforms.uTime.value = t;
    cycUniforms.uTime.value = t;
    waterUniforms.uTime.value = t;
    applyPhaseLighting(phase, t);

    // Update Hero 3D Rowboat, Sleeping Cat Breathing, Dual Oars & Shadow Anchor
    boatGroup.position.set(boat.x, boat.bobY, boat.z);
    boatGroup.rotation.set(boat.pitch, boat.yaw, boat.roll);
    catGroup.scale.y = 1 + Math.sin(t * 2.2) * 0.045;
    anglerGroup.visible = !halfFoldFocus;

    const sweep = Math.sin(boat.oarPhase) * 0.56 * boat.oarDeploy;
    const dip = Math.cos(boat.oarPhase) * 0.24 * boat.oarDeploy;
    const restRotY = lerp(1.15, 0.0, boat.oarDeploy);
    oarL.rotation.set(0, -restRotY + sweep + boat.oarSideBias * 0.15, dip - (1 - boat.oarDeploy) * 0.18);
    oarR.rotation.set(0, restRotY - sweep + boat.oarSideBias * 0.15, -dip + (1 - boat.oarDeploy) * 0.18);

    sunLight.position.set(boat.x + 18, 32, boat.z + 16);
    sunLight.target.position.set(boat.x, 0, boat.z);
    skyDome.position.set(boat.x, 0, boat.z);

    // Anchor curved Studio Ghibli Horizon Cyclorama straight ahead of the boat bow!
    cyclorama.position.set(boat.x, 8.8, boat.z);
    cyclorama.rotation.y = boat.yaw + Math.PI;

    // Update 3D Companion Otter
    const otterRelax = Math.sin(t * 0.35) > 0.35;
    otterGroup.position.set(duck.x, 0.03 + Math.sin(duck.phase) * 0.03, duck.z);
    otterGroup.rotation.set(0, duck.yaw, otterRelax ? Math.PI : Math.sin(duck.phase) * 0.08);
    oTail.rotation.y = Math.sin(duck.phase * 2.2) * 0.28;

    // Update Underwater 3D Visible Fish Schools
    const hw = curMap.worldW * 0.38, hh = curMap.worldH * 0.38;
    for (const f of visibleFish) {
      f.phase += dt * (4.2 + f.spd * 2.6);
      if (f.targetX != null) {
        const dx = f.targetX - f.x, dz = f.targetZ - f.z;
        if (Math.hypot(dx, dz) > 0.65) {
          const want = Math.atan2(dx, dz);
          let df = (want - f.yaw) % (Math.PI * 2);
          if (df > Math.PI) df -= Math.PI * 2;
          if (df < -Math.PI) df += Math.PI * 2;
          f.yaw += clamp(df * 2.2, -2, 2) * dt;
        }
      } else {
        f.turnT -= dt;
        if (f.turnT <= 0) { f.turnT = 2 + Math.random() * 4; f.yaw += (Math.random() - 0.5) * 1.6; }
        const bdx = f.x - boat.x, bdz = f.z - boat.z;
        if (Math.hypot(bdx, bdz) < 3.4 && boat.speed > 0.5) f.yaw = Math.atan2(bdx, bdz);
      }
      f.x = clamp(f.x + Math.sin(f.yaw) * f.spd * dt, -hw, hw);
      f.z = clamp(f.z + Math.cos(f.yaw) * f.spd * dt, -hh, hh);
      f.mesh.position.set(f.x, f.y, f.z);
      f.mesh.rotation.y = f.yaw;
      f.tail.rotation.y = Math.sin(f.phase) * 0.42;
    }

    // Update Water Ripple Uniforms + Boat Shadow Projection
    for (let i = 0; i < MAX_RIPPLES; i++) {
      const r = ripples[ripples.length - 1 - i];
      if (r) rippleUniformArr[i].set(r.x, r.z, r.age, Math.abs(r.maxR) * 1.15);
      else rippleUniformArr[i].set(0, 0, 1, 0);
    }
    waterUniforms.uBoatShadow.value.set(boat.x, boat.z, boat.yaw, 1.0);

    // Update 3D 7-目 Long-Tail Float, Dynamic C-Curve Bamboo Rod, Singing Wind-Line & Breaching Fish!
    const isWatch = fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite';
    const isCast = fishState.mode === 'casting';
    const isFight = fishState.mode === 'fighting';
    const isNet = fishState.mode === 'netting';
    const tension = isFight ? fishState.tension : 0;

    const fwdX = Math.sin(boat.yaw), fwdZ = Math.cos(boat.yaw);
    const rightX = Math.cos(boat.yaw), rightZ = -Math.sin(boat.yaw);

    floatGroup.visible = isWatch || isCast;
    if (floatGroup.visible) {
      // Gently offset float slightly starboard (+0.42m) so it ALWAYS clears the wooden bow stem post cleanly!
      const fx = fishState.bobX + rightX * 0.44;
      const fz = fishState.bobZ + rightZ * 0.44;
      floatGroup.position.set(fx, -0.36 + fishState.bobY * 0.56, fz);
      floatGroup.rotation.set(fishState.bobTiltX, 0, fishState.bobTiltZ + Math.sin(t * 2.0) * 0.02);
    }

    // Dynamic 3D C-Curve Bamboo Rod rising cleanly from starboard right of boat!
    const showRod = fishState.mode !== 'idle';
    fishingLine.visible = showRod;
    windLine.visible = isFight && tension > 0.48;
    if (rodTube) { rodGroup.remove(rodTube); rodTube.geometry.dispose(); rodTube = null; }

    if (showRod) {
      const bend = clamp(fishState.rodBend || 0.1, 0.05, 1.18);
      const lean = isFight ? fishState.runDir * (0.68 + tension * 0.78) : 0;
      const vibeX = isFight && tension > 0.35 ? Math.sin(t * 58) * tension * 0.068 : 0;
      const vibeY = isFight && tension > 0.35 ? Math.cos(t * 47) * tension * 0.056 : 0;

      const rootPt = new THREE.Vector3(
        boat.x + fwdX * 0.65 + rightX * 0.62,
        boat.bobY + 0.58,
        boat.z + fwdZ * 0.65 + rightZ * 0.62
      );
      const mid1 = new THREE.Vector3(
        boat.x + fwdX * 1.55 + rightX * (0.58 + lean * 0.25),
        boat.bobY + 1.62 - bend * 0.14,
        boat.z + fwdZ * 1.55 + rightZ * (0.58 + lean * 0.25)
      );
      const mid2 = new THREE.Vector3(
        boat.x + fwdX * 2.65 + rightX * (0.48 + lean * 0.72),
        boat.bobY + 2.25 - bend * 0.52,
        boat.z + fwdZ * 2.65 + rightZ * (0.48 + lean * 0.72)
      );
      const targetPt = (isFight || isNet)
        ? new THREE.Vector3(fishState.fightX, Math.max(-0.06, fishState.fightY), fishState.fightZ)
        : new THREE.Vector3(floatGroup.position.x, Math.max(0.02, floatGroup.position.y + 0.82), floatGroup.position.z);

      const tipPt = new THREE.Vector3(
        boat.x + fwdX * (3.35 - bend * 0.28) + rightX * (0.40 + lean * 1.05) + vibeX,
        boat.bobY + 2.35 - bend * 1.14 + vibeY,
        boat.z + fwdZ * (3.35 - bend * 0.28) + rightZ * (0.40 + lean * 1.05)
      );

      const rodCurve = new THREE.CubicBezierCurve3(rootPt, mid1, mid2, tipPt);
      rodTube = new THREE.Mesh(new THREE.TubeGeometry(rodCurve, 20, 0.024, 6, false), mats.bamboo);
      rodGroup.add(rodTube);

      const lineMid = tipPt.clone().lerp(targetPt, 0.5);
      lineMid.y -= isFight ? 0.02 : 0.20;
      const lineCurve = new THREE.QuadraticBezierCurve3(tipPt, lineMid, targetPt);
      lineGeo.setFromPoints(lineCurve.getPoints(16));
      lineMat.color.setHex(isFight && tension > 0.78 ? 0xffd2b0 : 0xf8faf2);

      if (windLine.visible) {
        const wPts = lineCurve.getPoints(17);
        const wAmp = (tension - 0.45) * 0.15;
        for (let i = 1; i < wPts.length - 1; i++) {
          const env = Math.sin((i / (wPts.length - 1)) * Math.PI);
          wPts[i].x += rightX * Math.sin(t * 72 + i * 1.3) * wAmp * env;
          wPts[i].y += Math.cos(t * 64 + i * 1.1) * wAmp * 0.5 * env;
        }
        windLineGeo.setFromPoints(wPts);
        windLineMat.opacity = clamp((tension - 0.45) * 1.35, 0, 0.80);
        windLineMat.color.setHex(tension > 0.78 ? 0xff7852 : 0xffe8a6);
      }
    }

    // 3D Breaching Hooked Watercolor Fish & Churning Foam Boil!
    if ((isFight || isNet) && fishState.activeSp) {
      const sp = fishState.activeSp;
      if (fightFishSpId !== sp.id) {
        fightFishSpId = sp.id;
        let tex = fishTexCache.get(sp.id);
        if (!tex && assets) {
          const img = assets.fishImg(sp.id, loadedImg => {
            const nt = new THREE.Texture(loadedImg);
            nt.colorSpace = THREE.SRGBColorSpace;
            nt.needsUpdate = true;
            fishTexCache.set(sp.id, nt);
            if (fightFishSpId === sp.id) { fightFishMat.map = nt; fightFishMat.needsUpdate = true; }
          });
          if (img) {
            tex = new THREE.Texture(img);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.needsUpdate = true;
            fishTexCache.set(sp.id, tex);
          }
        }
        if (tex) { fightFishMat.map = tex; fightFishMat.needsUpdate = true; }
      }
      fightFishMesh.visible = !!fightFishMat.map;
      const sc = clamp(0.68 + Math.pow(fishState.activeWeightKg, 0.24) * 0.46, 0.72, 2.25);
      fightFishMesh.scale.set(fishState.runDir > 0 ? -sc : sc, sc, sc);
      const breach = isNet ? 0.14 : (fishState.runDir !== 0 ? Math.abs(Math.sin(t * 9.5)) * 0.45 - 0.04 : 0.04);
      fightFishMesh.position.set(fishState.fightX, breach, fishState.fightZ);
      fightFishMesh.lookAt(camera.position.x, breach + 0.2, camera.position.z);
      fightFishMesh.rotation.z += isFight && fishState.runDir !== 0 ? Math.sin(t * 18) * 0.24 : Math.sin(t * 5) * 0.06;

      foamRingMesh.position.set(fishState.fightX, 0.05, fishState.fightZ);
      const fs = (0.78 + sc * 0.48) * (1 + Math.sin(t * 13) * 0.12);
      foamRingMesh.scale.set(fs, fs, 1);
      foamMat.opacity = isFight ? 0.56 + tension * 0.28 : 0.38;
    } else {
      fightFishMesh.visible = false;
      foamMat.opacity = 0;
    }

    for (let i = 0; i < MAX_DROPS; i++) {
      const s = splashes[i];
      if (s) {
        const a = Math.max(0, 1 - s.age / s.dur);
        dummy.position.set(s.x, Math.max(0.02, s.y), s.z);
        dummy.scale.setScalar(Math.max(0.01, s.size * 5.4 * a));
      } else {
        dummy.position.set(0, -10, 0);
        dummy.scale.setScalar(0.001);
      }
      dummy.updateMatrix();
      dropInst.setMatrixAt(i, dummy.matrix);
    }
    dropInst.instanceMatrix.needsUpdate = true;

    // ===================== SEAMLESS DUAL-POSTURE 3D CAMERA =====================
    focusBlend = lerp(focusBlend, halfFoldFocus ? 1 : 0, 1 - Math.exp(-dt * 5.8));
    waterUniforms.uHalfFocus.value = focusBlend;
    cycUniforms.uOpacity.value = smoothstep(0.25, 0.92, focusBlend);
    cyclorama.visible = focusBlend > 0.20;
    if (bedMesh) bedMesh.visible = focusBlend < 0.88;

    const shake = isFight && tension > 0.50 ? (tension - 0.50) * 0.14 * (fishState.runDir !== 0 ? 1.4 : 0.5) : 0;
    const shX = shake ? (Math.random() - 0.5) * shake : 0;
    const shY = shake ? (Math.random() - 0.5) * shake : 0;

    // Camera A: Sunlit overhead angled 3D miniature diorama showing the full painted lakebed through rippling 3D water!
    const sailPos = new THREE.Vector3(boat.x * 0.58 + boat.vx * 0.35, 23.5, boat.z * 0.58 + 13.5 + boat.vz * 0.25);
    const sailLook = new THREE.Vector3(boat.x * 0.72 + boat.vx * 0.25, -0.2, boat.z * 0.72 + boat.vz * 0.25);

    // Camera B: Seated-In-Boat Bow Camera looking slightly above bow post straight at 7-目 reed float & grand Ghibli horizon!
    const bowCamPos = new THREE.Vector3(
      boat.x - fwdX * 0.10 + shX,
      boat.bobY + 1.82 + shY,
      boat.z - fwdZ * 0.10
    );
    const focusTargetX = (isFight || isNet) ? fishState.fightX : (isWatch || isCast) ? floatGroup.position.x : (boat.x + fwdX * 5.6);
    const focusTargetZ = (isFight || isNet) ? fishState.fightZ : (isWatch || isCast) ? floatGroup.position.z : (boat.z + fwdZ * 5.6);
    const bowLook = new THREE.Vector3(
      lerp(boat.x + fwdX * 5.6, focusTargetX, 0.55),
      0.56,
      lerp(boat.z + fwdZ * 5.6, focusTargetZ, 0.55)
    );

    const targetPos = sailPos.lerp(bowCamPos, focusBlend);
    const targetLook = sailLook.lerp(bowLook, focusBlend);
    camPos.lerp(targetPos, 1 - Math.exp(-dt * 7.0));
    camLook.lerp(targetLook, 1 - Math.exp(-dt * 8.0));
    camera.position.copy(camPos);
    camera.fov = lerp(42, 47, focusBlend);
    camera.updateProjectionMatrix();
    camera.lookAt(camLook);

    renderer.render(scene, camera);
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  return {
    loadMap,
    getMap: () => curMap,
    getColliders: () => colliders,
    waterDepthMeters,
    screenToWater,
    attractNearestVisibleFish,
    clearCuriousFish,
    render,
  };
}
