// GPU WebGL2 Living Water Refraction, Real-Time Bathymetry Depth Shading, Voronoi Caustics & Perspective Ripples
// Renders expansive multi-zone lakes with visibly distinct shallow sunlit shoals vs deep abyssal trenches,
// plus dynamic depth-graded perspective reflections in Half-Fold fishing view!

export function createWaterFX() {
  const glCanvas = document.createElement('canvas');
  const gl = glCanvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: false });
  if (!gl) return null;

  const VS = `#version 300 es
  layout(location=0) in vec2 aPos;
  out vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }`;

  const FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;

  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uMode;       // 0.0 = overhead sailing map, 1.0 = eye-level half-fold horizon
  uniform float uPhase;      // 0.0 = day, 1.0 = dusk, 2.0 = night
  uniform vec4 uUvRect;      // (u0, v0, uSpan, vSpan) visible sub-window into uTex
  uniform vec4 uRipples[12]; // (x, y in screen UV 0..1, age 0..1, strength)
  uniform vec4 uFocal;       // (floatScreenU, floatScreenV, fightIntensity, depthNorm 0..1)
  uniform vec4 uZones[4];    // (zoneU, zoneV, depthNorm 0..1, activeFlag)
  uniform vec3 uCausticCol;
  uniform vec3 uDeepCol;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float voronoiCaustic(vec2 p, float t) {
    vec2 g = floor(p), f = fract(p);
    float d1 = 8.0, d2 = 8.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(float(x), float(y));
        float h = hash21(g + o);
        vec2 pt = o + 0.5 + 0.36 * sin(t * 0.85 + 6.2831 * vec2(h, fract(h * 17.3)));
        float d = length(pt - f);
        if (d < d1) { d2 = d1; d1 = d; }
        else if (d < d2) { d2 = d; }
      }
    }
    return smoothstep(0.14, 0.0, d2 - d1);
  }

  // Smooth inverse-distance lakebed bathymetry computed directly from the 4 real map zones!
  float sampleBathymetry(vec2 uv) {
    float num = 0.0, den = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 z = uZones[i];
      if (z.w < 0.5) continue;
      vec2 d = (uv - z.xy) * vec2(1.25, 1.0);
      float w = 1.0 / (dot(d, d) + 0.032);
      num += z.z * w;
      den += w;
    }
    float baseD = den > 0.0 ? num / den : 0.45;
    // Organic shoreline shallowing around the outer rim of the big lake
    vec2 ed = abs(uv - 0.5) * 2.0;
    float shore = 1.0 - smoothstep(0.68, 0.98, max(ed.x, ed.y));
    float n = (vnoise(uv * 9.0) - 0.5) * 0.10;
    return clamp(baseD * (0.28 + 0.72 * shore) + n, 0.0, 1.0);
  }

  void main() {
    vec2 suv = vec2(vUv.x, 1.0 - vUv.y);
    vec2 texUv = vec2(uUvRect.x + suv.x * uUvRect.z, uUvRect.y + suv.y * uUvRect.w);

    vec3 raw = texture(uTex, clamp(texUv, 0.001, 0.999)).rgb;
    float aspect = uRes.x / max(1.0, uRes.y);

    if (uMode < 0.5) {
      // ===== EXPANSIVE MULTI-ZONE SAILING MAP WITH REAL-TIME BATHYMETRY & LIVING WATER =====
      vec2 edgeD = abs(texUv - 0.5) * 2.0;
      float basin = 1.0 - smoothstep(0.66, 0.98, max(edgeD.x, edgeD.y));
      float warmWoodOrRed = smoothstep(0.12, 0.30, raw.r - raw.b) * (1.0 - smoothstep(0.45, 0.72, raw.g));
      float darkCanopy = smoothstep(0.05, 0.16, raw.g - max(raw.r, raw.b)) * (1.0 - smoothstep(0.24, 0.44, raw.b));
      float isWaterHue = smoothstep(0.15, 0.42, max(raw.b, (raw.g * 0.7 + raw.r * 0.3)));
      float waterMask = clamp(basin * (0.40 + 0.60 * isWaterHue) * (1.0 - darkCanopy * 0.80) * (1.0 - warmWoodOrRed * 0.55), 0.0, 1.0);

      // Real-time depth field (0 = shallow crystal shoal, 1 = deep dark abyssal trench)
      float depthF = sampleBathymetry(texUv);
      float shallowF = 1.0 - smoothstep(0.15, 0.62, depthF);
      float deepF = smoothstep(0.46, 0.92, depthF);

      // Multi-scale organic surface wave refraction (crisp even at high exploration zoom!)
      vec2 wp = texUv * vec2(32.0, 24.0);
      float nFlow = vnoise(wp * 0.52 + vec2(uTime * 0.16, -uTime * 0.12));
      float w1 = sin(wp.x * 1.2 + uTime * 1.22 + nFlow * 3.1);
      float w2 = cos(wp.y * 1.5 - uTime * 0.96 + nFlow * 2.7);
      vec2 disp = vec2(w1, w2) * 0.00125 * waterMask;

      float ripSpec = 0.0;
      for (int i = 0; i < 12; i++) {
        vec4 rp = uRipples[i];
        if (rp.w <= 0.001) continue;
        vec2 d = (suv - rp.xy) * vec2(aspect, 1.0);
        float dist = length(d);
        float targetR = rp.z * rp.w;
        float ring = exp(-pow((dist - targetR) * 32.0, 2.0)) * (1.0 - rp.z) * (1.0 - rp.z);
        float wave = sin((dist - targetR) * 80.0) * ring;
        vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);
        disp += dir * wave * 0.0032;
        ripSpec += max(0.0, wave) * 0.26;
      }

      vec3 col = texture(uTex, clamp(texUv + disp, 0.001, 0.999)).rgb;

      // High-frequency crisp riverbed micro-texture in shallow shoals (keeps zoomed lake razor-crisp!)
      float pebble = vnoise(texUv * vec2(140.0, 108.0) + disp * 25.0);
      float microGrain = (pebble - 0.5) * 0.075 * shallowF * waterMask;
      col += vec3(microGrain * 1.08, microGrain * 1.02, microGrain * 0.85);

      // Bathymetric color absorption: shallow zones glow crystal-luminous, deep trenches absorb into rich sapphire-emerald!
      col = mix(col, col * vec3(1.09, 1.07, 0.97) + uCausticCol * 0.035, shallowF * waterMask * 0.52);
      col = mix(col, mix(col * 0.52, uDeepCol, 0.42), deepF * waterMask * 0.72);

      // Subtle naturalistic drop-off contour shimmer where shallow shelves plunge into deep trenches
      float shelfLine = exp(-pow((depthF - 0.52) * 20.0, 2.0)) * waterMask;
      col += uCausticCol * shelfLine * 0.045;

      // Living Voronoi caustics — brightest in sunlit shallows, fading gracefully into deep abyss!
      vec2 cp = texUv * vec2(26.0, 19.0);
      float c1 = voronoiCaustic(cp + vec2(uTime * 0.11, -uTime * 0.08), uTime);
      float c2 = voronoiCaustic(cp * 1.45 - vec2(uTime * 0.08, uTime * 0.10), uTime * 0.82);
      float caustic = (c1 * 0.62 + c2 * 0.38) * waterMask * (0.28 + 0.88 * shallowF);

      // Subtle liquid sun-shimmer on wave crests
      float sparkN = vnoise(texUv * vec2(96.0, 72.0) + vec2(uTime * 0.65, -uTime * 0.45));
      float sparkN2 = vnoise(texUv * vec2(74.0, 56.0) - vec2(uTime * 0.40, uTime * 0.55));
      float sparkle = pow(clamp(sparkN * sparkN2 * 1.18, 0.0, 1.0), 5.0) * waterMask;

      float dapple = vnoise(texUv * vec2(6.5, 5.0) + vec2(uTime * 0.04, uTime * 0.025));
      float beam = pow(max(0.0, sin((suv.x * 1.65 - suv.y * 0.95) * 3.1 + uTime * 0.18)), 5.0);
      float dayMul = uPhase > 1.5 ? 0.16 : (uPhase > 0.5 ? 0.66 : 1.0);

      col *= 0.96 + 0.075 * dapple * dayMul;
      col += uCausticCol * caustic * 0.115 * dayMul;
      col += vec3(1.0, 0.98, 0.88) * sparkle * 0.16 * dayMul;
      col += vec3(0.98, 0.96, 0.88) * ripSpec * (uPhase > 1.5 ? 0.32 : 0.62);
      col += vec3(1.0, 0.94, 0.80) * beam * 0.036 * dayMul;

      if (uPhase > 0.5 && uPhase < 1.5) {
        col = mix(col, col * vec3(1.13, 0.91, 0.74) + vec3(0.055, 0.018, 0.0), 0.42);
      } else if (uPhase >= 1.5) {
        col = col * vec3(0.40, 0.55, 0.82) + vec3(0.012, 0.028, 0.062);
      }

      vec2 vc = suv - 0.5;
      col *= clamp(1.0 - dot(vc, vc) * 0.26, 0.82, 1.0);
      fragColor = vec4(col, 1.0);
    } else {
      // ===== HALF-FOLD EYE-LEVEL ZONE HORIZON LIVING WATER SHADER =====
      float waterMask = smoothstep(0.445, 0.515, suv.y);
      float depthFrac = clamp((suv.y - 0.44) / 0.56, 0.0, 1.0);
      float perspY = 1.0 / (0.15 + depthFrac * 1.42);

      float waveX = sin(suv.y * 40.0 * perspY + uTime * 1.9 + vnoise(vec2(suv.x * 8.5, suv.y * 15.0) + uTime * 0.28) * 2.6);
      float waveY = cos(suv.x * 20.0 + suv.y * 28.0 * perspY - uTime * 1.45);
      vec2 disp = vec2(waveX * 0.0040, waveY * 0.0012) * waterMask * (0.32 + 0.68 * depthFrac);

      vec2 fd = (suv - uFocal.xy) * vec2(aspect, 2.85);
      float fDist = length(fd);
      float fAmp = 0.0020 + uFocal.z * 0.0092;
      float fWave = sin(fDist * (56.0 - uFocal.z * 16.0) - uTime * (5.8 + uFocal.z * 7.5))
                  * exp(-fDist * (5.4 - uFocal.z * 2.2)) * waterMask;
      vec2 fDir = fDist > 0.0001 ? fd / fDist : vec2(0.0);
      disp += fDir * fWave * fAmp;

      vec3 col = texture(uTex, clamp(texUv + disp, 0.001, 0.999)).rgb;

      // Subtle zone-depth water richness: deeper spots darken water slightly toward uDeepCol!
      float spotDepth = clamp(uFocal.w, 0.0, 1.0);
      col = mix(col, mix(col * 0.82, uDeepCol * 1.25, 0.28), spotDepth * waterMask * depthFrac * 0.42);

      float sunCol = exp(-pow((suv.x - 0.50) * 3.0, 2.0));
      float glintN = vnoise(vec2(suv.x * 24.0 + uTime * 0.48, suv.y * 50.0 * perspY - uTime * 1.15));
      float glint = smoothstep(0.74, 0.93, glintN) * waterMask * (0.26 + 0.74 * sunCol);
      float dayMul = uPhase > 1.5 ? 0.30 : (uPhase > 0.5 ? 0.92 : 0.84);
      vec3 glintCol = uPhase > 1.5 ? vec3(0.74, 0.88, 1.0) : (uPhase > 0.5 ? vec3(1.0, 0.84, 0.52) : vec3(1.0, 0.97, 0.86));
      col += glintCol * glint * 0.22 * dayMul;
      col += vec3(0.96, 0.99, 0.95) * max(0.0, fWave) * (0.14 + uFocal.z * 0.34);

      float mist = exp(-pow((suv.y - 0.46) * 14.0, 2.0)) * (0.35 + 0.65 * sunCol);
      vec3 mistCol = uPhase > 1.5 ? vec3(0.22, 0.34, 0.56) : (uPhase > 0.5 ? vec3(1.0, 0.76, 0.48) : vec3(1.0, 0.96, 0.86));
      col += mistCol * mist * 0.08;

      if (uPhase > 0.5 && uPhase < 1.5) {
        col = mix(col, col * vec3(1.12, 0.90, 0.76) + vec3(0.045, 0.016, 0.0), 0.34);
      } else if (uPhase >= 1.5) {
        col = col * vec3(0.40, 0.55, 0.84) + vec3(0.012, 0.026, 0.064);
      }

      fragColor = vec4(col, 1.0);
    }
  }`;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('WaterFX shader compile failed:', gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }

  const vs = compile(gl.VERTEX_SHADER, VS);
  const fs = compile(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const loc = {
    uTex: gl.getUniformLocation(prog, 'uTex'),
    uRes: gl.getUniformLocation(prog, 'uRes'),
    uTime: gl.getUniformLocation(prog, 'uTime'),
    uMode: gl.getUniformLocation(prog, 'uMode'),
    uPhase: gl.getUniformLocation(prog, 'uPhase'),
    uUvRect: gl.getUniformLocation(prog, 'uUvRect'),
    uRipples: gl.getUniformLocation(prog, 'uRipples'),
    uFocal: gl.getUniformLocation(prog, 'uFocal'),
    uZones: gl.getUniformLocation(prog, 'uZones'),
    uCausticCol: gl.getUniformLocation(prog, 'uCausticCol'),
    uDeepCol: gl.getUniformLocation(prog, 'uDeepCol'),
  };

  const texCache = new WeakMap();
  const rippleBuf = new Float32Array(12 * 4);
  const zoneBuf = new Float32Array(4 * 4);

  function getTexture(img) {
    let tex = texCache.get(img);
    if (tex) return tex;
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    texCache.set(img, tex);
    return tex;
  }

  function renderTo(targetCtx, img, {
    W, H, t, mode, phase, uvRect,
    ripples = [],
    focal = [0.5, 0.58, 0, 0],
    zones = [],
    causticCol = [0.85, 0.98, 0.92],
    deepCol = [0.06, 0.22, 0.28],
  }) {
    if (!img || !img.complete || !img.naturalWidth) return false;
    const rw = Math.min(1280, Math.max(256, Math.round(W * Math.min(window.devicePixelRatio || 1, 1.5))));
    const rh = Math.min(1024, Math.max(192, Math.round(H * Math.min(window.devicePixelRatio || 1, 1.5))));
    if (glCanvas.width !== rw || glCanvas.height !== rh) {
      glCanvas.width = rw;
      glCanvas.height = rh;
    }

    gl.viewport(0, 0, rw, rh);
    gl.useProgram(prog);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, getTexture(img));
    gl.uniform1i(loc.uTex, 0);
    gl.uniform2f(loc.uRes, rw, rh);
    gl.uniform1f(loc.uTime, t);
    gl.uniform1f(loc.uMode, mode);
    gl.uniform1f(loc.uPhase, phase === 'night' ? 2.0 : phase === 'dusk' ? 1.0 : 0.0);
    gl.uniform4f(loc.uUvRect, uvRect[0], uvRect[1], uvRect[2], uvRect[3]);
    gl.uniform4f(loc.uFocal, focal[0], focal[1], focal[2], focal[3]);
    gl.uniform3f(loc.uCausticCol, causticCol[0], causticCol[1], causticCol[2]);
    gl.uniform3f(loc.uDeepCol, deepCol[0], deepCol[1], deepCol[2]);

    rippleBuf.fill(0);
    const n = Math.min(12, ripples.length);
    for (let i = 0; i < n; i++) {
      const r = ripples[i];
      rippleBuf[i * 4] = r[0];
      rippleBuf[i * 4 + 1] = r[1];
      rippleBuf[i * 4 + 2] = r[2];
      rippleBuf[i * 4 + 3] = r[3];
    }
    gl.uniform4fv(loc.uRipples, rippleBuf);

    zoneBuf.fill(0);
    const zn = Math.min(4, zones.length);
    for (let i = 0; i < zn; i++) {
      const z = zones[i];
      zoneBuf[i * 4] = z[0];
      zoneBuf[i * 4 + 1] = z[1];
      zoneBuf[i * 4 + 2] = z[2];
      zoneBuf[i * 4 + 3] = 1.0;
    }
    gl.uniform4fv(loc.uZones, zoneBuf);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    targetCtx.drawImage(glCanvas, 0, 0, W, H);
    return true;
  }

  return { renderTo };
}
