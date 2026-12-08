// 静湖垂钓 v5 — Studio Painterly WebGL2 Renderer (Slackwater / RAEA Aesthetic)
// Features: TEXTURE_2D_ARRAY Hand-Painted PBR + Mikkelsen Bump Mapping, True Smooth Normals,
// Dual-Layer Voronoi Caustics, Hairline Ripples + Golden Sun-Glint Bokeh, WebGL2 Bloom Post-Process,
// 9 Radically Distinct Regional Chinese Biomes, Slackwater Clinker Boat + River Otter,
// 7-目 Waterline-Occluded Vertical Float, and 26-Segment Nonlinear Fighting Rod Flex.

import { createPaintedAtlas } from './textures.js';

export function createPondRenderer3D(canvas, MAPS, SPECIES) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const angleDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  function hexToRgb01(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function hash2(x, z) { const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); }
  function noise2(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    return lerp(lerp(hash2(ix, iz), hash2(ix + 1, iz), ux), lerp(hash2(ix, iz + 1), hash2(ix + 1, iz + 1), ux), uz);
  }
  function fbm2(x, z) {
    return noise2(x, z) * 0.55 + noise2(x * 2.13 + 7.1, z * 2.13 - 3.4) * 0.30 + noise2(x * 4.3 - 2.2, z * 4.3 + 5.6) * 0.15;
  }

  const M4 = {
    create: () => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
    mul(out, a, b) {
      const r = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let row = 0; row < 4; row++) {
        r[c * 4 + row] = a[row] * b[c * 4] + a[4 + row] * b[c * 4 + 1] + a[8 + row] * b[c * 4 + 2] + a[12 + row] * b[c * 4 + 3];
      }
      out.set(r); return out;
    },
    perspective(out, fovy, aspect, near, far) {
      const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
      out.fill(0); out[0] = f / aspect; out[5] = f; out[10] = (far + near) * nf; out[11] = -1; out[14] = 2 * far * near * nf; return out;
    },
    ortho(out, l, r, b, t, n, f) {
      out.fill(0); out[0] = 2 / (r - l); out[5] = 2 / (t - b); out[10] = -2 / (f - n);
      out[12] = -(r + l) / (r - l); out[13] = -(t + b) / (t - b); out[14] = -(f + n) / (f - n); out[15] = 1; return out;
    },
    lookAt(out, eye, center, up) {
      let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
      let zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
      let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
      let xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
      out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
      out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
      out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
      out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
      out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
      out[15] = 1; return out;
    },
    trs(out, tx, ty, tz, rx, ry, rz, sx, sy, sz) {
      const cx = Math.cos(rx), sxr = Math.sin(rx), cy = Math.cos(ry), syr = Math.sin(ry), cz = Math.cos(rz), szr = Math.sin(rz);
      out[0] = (cy * cz + syr * sxr * szr) * sx; out[1] = (cx * szr) * sx; out[2] = (cy * sxr * szr - cz * syr) * sx; out[3] = 0;
      out[4] = (cz * syr * sxr - cy * szr) * sy; out[5] = (cx * cz) * sy; out[6] = (cy * cz * sxr + syr * szr) * sy; out[7] = 0;
      out[8] = (cx * syr) * sz; out[9] = (-sxr) * sz; out[10] = (cy * cx) * sz; out[11] = 0;
      out[12] = tx; out[13] = ty; out[14] = tz; out[15] = 1; return out;
    },
    invert(out, m) {
      const inv = new Float32Array(16);
      inv[0] = m[5]*m[10]*m[15] - m[5]*m[11]*m[14] - m[9]*m[6]*m[15] + m[9]*m[7]*m[14] + m[13]*m[6]*m[11] - m[13]*m[7]*m[10];
      inv[4] = -m[4]*m[10]*m[15] + m[4]*m[11]*m[14] + m[8]*m[6]*m[15] - m[8]*m[7]*m[14] - m[12]*m[6]*m[11] + m[12]*m[7]*m[10];
      inv[8] = m[4]*m[9]*m[15] - m[4]*m[11]*m[13] - m[8]*m[5]*m[15] + m[8]*m[7]*m[13] + m[12]*m[5]*m[11] - m[12]*m[7]*m[9];
      inv[12] = -m[4]*m[9]*m[14] + m[4]*m[10]*m[13] + m[8]*m[5]*m[14] - m[8]*m[6]*m[13] - m[12]*m[5]*m[10] + m[12]*m[6]*m[9];
      inv[1] = -m[1]*m[10]*m[15] + m[1]*m[11]*m[14] + m[9]*m[2]*m[15] - m[9]*m[3]*m[14] - m[13]*m[2]*m[11] + m[13]*m[3]*m[10];
      inv[5] = m[0]*m[10]*m[15] - m[0]*m[11]*m[14] - m[8]*m[2]*m[15] + m[8]*m[3]*m[14] + m[12]*m[2]*m[11] - m[12]*m[3]*m[10];
      inv[9] = -m[0]*m[9]*m[15] + m[0]*m[11]*m[13] + m[8]*m[1]*m[15] - m[8]*m[3]*m[13] - m[12]*m[1]*m[11] + m[12]*m[3]*m[9];
      inv[13] = m[0]*m[9]*m[14] - m[0]*m[10]*m[13] - m[8]*m[1]*m[14] + m[8]*m[2]*m[13] + m[12]*m[1]*m[10] - m[12]*m[2]*m[9];
      inv[2] = m[1]*m[6]*m[15] - m[1]*m[7]*m[14] - m[5]*m[2]*m[15] + m[5]*m[3]*m[14] + m[13]*m[2]*m[7] - m[13]*m[3]*m[6];
      inv[6] = -m[0]*m[6]*m[15] + m[0]*m[7]*m[14] + m[4]*m[2]*m[15] - m[4]*m[3]*m[14] - m[12]*m[2]*m[7] + m[12]*m[3]*m[6];
      inv[10] = m[0]*m[5]*m[15] - m[0]*m[7]*m[13] - m[4]*m[1]*m[15] + m[4]*m[3]*m[13] + m[12]*m[1]*m[7] - m[12]*m[3]*m[5];
      inv[14] = -m[0]*m[5]*m[14] + m[0]*m[6]*m[13] + m[4]*m[1]*m[14] - m[4]*m[2]*m[13] - m[12]*m[1]*m[6] + m[12]*m[2]*m[5];
      inv[3] = -m[1]*m[6]*m[11] + m[1]*m[7]*m[10] + m[5]*m[2]*m[11] - m[5]*m[3]*m[10] - m[9]*m[2]*m[7] + m[9]*m[3]*m[6];
      inv[7] = m[0]*m[6]*m[11] - m[0]*m[7]*m[10] - m[4]*m[2]*m[11] + m[4]*m[3]*m[10] + m[8]*m[2]*m[7] - m[8]*m[3]*m[6];
      inv[11] = -m[0]*m[5]*m[11] + m[0]*m[7]*m[9] + m[4]*m[1]*m[11] - m[4]*m[3]*m[9] - m[8]*m[1]*m[7] + m[8]*m[3]*m[5];
      inv[15] = m[0]*m[5]*m[10] - m[0]*m[6]*m[9] - m[4]*m[1]*m[10] + m[4]*m[2]*m[9] + m[8]*m[1]*m[6] - m[8]*m[2]*m[5];
      let det = m[0]*inv[0] + m[1]*inv[4] + m[2]*inv[8] + m[3]*inv[12];
      if (!det) return null;
      det = 1 / det;
      for (let i = 0; i < 16; i++) out[i] = inv[i] * det;
      return out;
    },
    transformPoint(m, x, y, z) {
      const w = m[3] * x + m[7] * y + m[11] * z + m[15] || 1;
      return [
        (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
        (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
        (m[2] * x + m[6] * y + m[10] * z + m[14]) / w,
      ];
    },
  };

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  function createProgram(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  // ===================== SHADERS (PBR TEXTURE ARRAY + VORONOI CAUSTICS + BLOOM POST) =====================
  const SHADOW_VS = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNorm;
    layout(location=2) in vec3 aColor;
    layout(location=3) in vec3 aMeta;
    layout(location=4) in vec3 aUv;
    uniform mat4 uLightVP, uModel;
    uniform float uTime;
    uniform vec4 uAnim;
    void main() {
      vec3 p = aPos;
      if (aMeta.z > 1.5 && aMeta.z < 2.5) {
        p.x += sin(uTime * 1.55 + p.x * 0.58 + p.z * 0.52 + aMeta.y * 6.28) * aMeta.y * 0.22;
        p.z += cos(uTime * 1.25 + p.x * 0.42) * aMeta.y * 0.13;
      } else if (aMeta.z > 2.5 && aMeta.z < 3.5) {
        float flex = clamp((0.45 - p.z) * 1.18, 0.0, 1.45);
        p.x += sin(uTime * uAnim.x + uAnim.z - p.z * 4.6) * uAnim.y * flex * flex;
      }
      gl_Position = uLightVP * uModel * vec4(p, 1.0);
    }`;
  const SHADOW_FS = `#version 300 es
    precision mediump float;
    void main() {}`;

  const SOLID_VS = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNorm;
    layout(location=2) in vec3 aColor;
    layout(location=3) in vec3 aMeta;
    layout(location=4) in vec3 aUv;
    uniform mat4 uVP, uModel, uLightVP;
    uniform float uTime;
    uniform vec4 uAnim;
    out vec3 vWorld, vNorm, vColor, vMeta, vUv;
    out vec4 vLightSpace;
    void main() {
      vec3 p = aPos, n = aNorm;
      if (aMeta.z > 1.5 && aMeta.z < 2.5) {
        p.x += sin(uTime * 1.55 + p.x * 0.58 + p.z * 0.52 + aMeta.y * 6.28) * aMeta.y * 0.22;
        p.z += cos(uTime * 1.25 + p.x * 0.42) * aMeta.y * 0.13;
      } else if (aMeta.z > 2.5 && aMeta.z < 3.5) {
        float flex = clamp((0.45 - p.z) * 1.18, 0.0, 1.45);
        float ph = uTime * uAnim.x + uAnim.z - p.z * 4.6;
        p.x += sin(ph) * uAnim.y * flex * flex;
        n.x -= cos(ph) * uAnim.y * 0.9 * flex;
      }
      vec4 wp = uModel * vec4(p, 1.0);
      vWorld = wp.xyz; vNorm = normalize(mat3(uModel) * n);
      vColor = aColor; vMeta = aMeta; vUv = aUv; vLightSpace = uLightVP * wp;
      gl_Position = uVP * wp;
    }`;

  // Output linear HDR * 0.45 into sceneFbo so Bloom pass captures true lantern/glint luminance cleanly!
  const SOLID_FS = `#version 300 es
    precision highp float;
    in vec3 vWorld, vNorm, vColor, vMeta, vUv;
    in vec4 vLightSpace;
    uniform sampler2D uShadowMap;
    uniform highp sampler2DArray uTexArr;
    uniform highp sampler2DArray uBumpArr;
    uniform vec3 uCamPos, uSunDir, uSunCol, uSkyCol, uGroundCol, uWaterDeep, uWaterShallow, uLanternPos, uTint;
    uniform float uLanternInt, uCaustics, uTime, uGlow;
    uniform vec2 uWorldSpan;
    out vec4 fragColor;

    vec2 hash22(vec2 p) {
      p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
      return fract(sin(p) * 43758.5453);
    }
    // Authentic dual-layer Voronoi cellular water caustics (Slackwater sunlit web look!)
    float voronoiEdge(vec2 x, float t) {
      vec2 n = floor(x), f = fract(x);
      float md1 = 8.0, md2 = 8.0;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash22(n + g);
        o = 0.5 + 0.42 * sin(t * 0.95 + 6.2831 * o);
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < md1) { md2 = md1; md1 = d; }
        else if (d < md2) { md2 = d; }
      }
      float edge = sqrt(md2) - sqrt(md1);
      return pow(clamp(1.0 - smoothstep(0.0, 0.24, edge), 0.0, 1.0), 2.1);
    }
    float causticsPattern(vec2 p, float t) {
      float c1 = voronoiEdge(p * 0.62 + vec2(t * 0.14, -t * 0.10), t);
      float c2 = voronoiEdge(p * 0.92 - vec2(t * 0.11, t * 0.15) + 3.7, t * 1.15);
      return clamp(c1 * 0.78 + c2 * 0.62 + c1 * c2 * 0.85, 0.0, 1.55);
    }
    float calcShadow(vec4 ls, vec3 N, vec3 L) {
      vec3 proj = ls.xyz / ls.w * 0.5 + 0.5;
      if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.995) return 1.0;
      float bias = max(0.0044 * (1.0 - dot(N, L)), 0.0020);
      vec2 texel = vec2(1.0 / 1024.0);
      float occ = 0.0;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
        occ += (proj.z - bias > texture(uShadowMap, proj.xy + vec2(x, y) * texel * 1.55).r) ? 0.0 : 1.0;
      }
      return occ / 9.0;
    }

    void main() {
      vec3 N = normalize(vNorm), V = normalize(uCamPos - vWorld), L = normalize(uSunDir);
      vec3 base = pow(max(vColor * uTint, vec3(0.002)), vec3(2.2));
      float rough = clamp(vMeta.x, 0.08, 0.98);
      float texAo = 1.0;

      // Sample painted PBR Texture2DArray + silky pre-baked smooth tangent normal map (ZERO 2x2 dFdx pixel blocks!)
      if (vUv.z > -0.5) {
        vec2 uv = vMeta.z > 0.5 && vMeta.z < 1.5 ? vWorld.xz * 0.20 : vUv.xy;
        float layer = clamp(floor(vUv.z + 0.5), 0.0, 7.0);
        vec3 texRgb = texture(uTexArr, vec3(uv, layer)).rgb;
        vec4 nrm = texture(uBumpArr, vec3(uv, layer));
        base *= pow(max(texRgb, vec3(0.01)), vec3(1.85)) * 1.06;
        rough = mix(rough, nrm.b, 0.50);
        texAo = mix(0.82, 1.04, nrm.a);
        vec2 nm = (nrm.rg * 2.0 - 1.0) * 0.36;
        vec3 upRef = abs(N.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 T = normalize(cross(upRef, N));
        vec3 B = cross(N, T);
        N = normalize(N + T * nm.x + B * nm.y);
      }

      if (vMeta.z > 3.5) {
        vec3 em = base * (1.28 + uLanternInt * 1.45) * (0.94 + 0.06 * sin(uTime * 4.5));
        fragColor = vec4(clamp(em * 0.45, 0.0, 1.0), 1.0);
        return;
      }

      float sh = calcShadow(vLightSpace, N, L);
      float wrap = clamp((dot(N, L) + 0.34) / 1.34, 0.0, 1.0);
      vec3 hemi = mix(uGroundCol, uSkyCol, N.y * 0.5 + 0.5);
      vec3 diffuse = base * texAo * (hemi * 0.88 + uSunCol * wrap * (0.24 + 0.76 * sh));
      vec3 H = normalize(L + V);
      float shin = mix(84.0, 12.0, rough);
      diffuse += uSunCol * pow(max(dot(N, H), 0.0), shin) * (1.0 - rough) * 0.38 * sh;
      // Soft painterly warm rim highlight
      diffuse += mix(uSkyCol, uSunCol, 0.38) * pow(1.0 - max(dot(N, V), 0.0), 3.1) * 0.19 * (vWorld.y > -0.05 ? 1.0 : 0.28);

      // Warm golden oil-lantern point light on boat + nearby water/boulders!
      vec3 toLamp = uLanternPos - vWorld;
      float lDist = length(toLamp);
      float lAtten = uLanternInt / (1.0 + 0.18 * lDist * lDist + 0.08 * lDist);
      float lWrap = clamp((dot(N, toLamp / max(lDist, 0.001)) + 0.50) / 1.50, 0.0, 1.0);
      diffuse += base * vec3(1.0, 0.62, 0.22) * lWrap * lAtten * 1.65;
      if (uGlow > 0.01) diffuse += base * uGlow * (0.42 + 0.96 * clamp(uLanternInt * 0.48, 0.0, 1.0));

      // Underwater Beer-Lambert optics + organic Voronoi sunlit caustic webs tapering softly into deep velvet water!
      if (vWorld.y < 0.02) {
        float depth = max(0.0, -vWorld.y);
        float cVal = causticsPattern(vWorld.xz + L.xz * depth * 0.55, uTime);
        float cMask = exp(-depth * 0.72) * max(N.y * 0.75 + 0.25, 0.0) * (0.20 + 0.80 * sh);
        diffuse += uSunCol * vec3(0.78, 1.0, 0.86) * cVal * cMask * uCaustics * 0.30;
        bool isFish = (vMeta.z > 2.5 && vMeta.z < 3.5);
        vec3 transmit = exp(-depth * (isFish ? vec3(0.22, 0.11, 0.09) : vec3(0.50, 0.20, 0.14)));
        vec3 waterCol = mix(uWaterShallow, uWaterDeep, smoothstep(0.14, 2.25, depth));
        float fogAmt = 1.0 - exp(-depth * (isFish ? 0.22 : 0.44));
        diffuse = mix(diffuse * transmit, waterCol * (0.88 + 0.14 * cVal * exp(-depth * 0.55) * uCaustics), fogAmt);
      }

      float edgeDist = length(vWorld.xz / max(uWorldSpan * 0.52, vec2(10.0)));
      diffuse = mix(diffuse, uWaterDeep * 0.68, smoothstep(0.84, 1.18, edgeDist) * 0.82);
      fragColor = vec4(clamp(diffuse * 0.45, 0.0, 1.0), 1.0);
    }`;

  const WATER_VS = `#version 300 es
    precision highp float;
    layout(location=0) in vec2 aXZ;
    uniform mat4 uVP;
    uniform vec2 uCenter;
    uniform float uTime;
    out vec3 vWorld;
    void main() {
      vec2 xz = aXZ + uCenter;
      float h = sin(xz.x * 0.75 + uTime * 1.15) * 0.015 + cos(xz.y * 0.88 - uTime * 0.94) * 0.013;
      vec3 wp = vec3(xz.x, h, xz.y);
      vWorld = wp;
      gl_Position = uVP * vec4(wp, 1.0);
    }`;

  const WATER_FS = `#version 300 es
    precision highp float;
    in vec3 vWorld;
    uniform float uTime, uLanternInt, uSpecBoost, uFlowSpeed;
    uniform vec3 uCamPos, uSunDir, uSunCol, uSkyCol, uWaterDeep, uWaterShallow, uWaterSpec, uLanternPos;
    uniform vec4 uBoat, uRange, uAim, uRipples[24];
    uniform int uRippleCount;
    out vec4 fragColor;

    float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vnoise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
    }
    // Non-orthogonal rotated capillary waves (eliminates grid specular -> pure organic Slackwater liquid sparkles!)
    float waveH(vec2 p, float t) {
      vec2 flow = vec2(t * uFlowSpeed, -t * uFlowSpeed * 0.35);
      vec2 q = p + flow;
      float w = sin(dot(q, vec2(1.18, 0.74)) + t * 1.12) * 0.016;
      w += sin(dot(q, vec2(-0.62, 1.42)) - t * 0.96) * 0.014;
      w += sin(dot(q, vec2(1.94, -1.28)) + t * 1.48) * 0.008;
      vec2 r1 = vec2(q.x * 0.80 - q.y * 0.60, q.x * 0.60 + q.y * 0.80);
      vec2 r2 = vec2(q.x * 0.36 + q.y * 0.93, -q.x * 0.93 + q.y * 0.36);
      w += (vnoise(r1 * 2.15 + vec2(t * 0.42, -t * 0.31)) - 0.5) * 0.026;
      w += (vnoise(r2 * 5.20 - vec2(t * 0.56, t * 0.47)) - 0.5) * 0.014;
      return w;
    }

    void main() {
      vec2 p = vWorld.xz;
      float eps = 0.065;
      float hC = waveH(p, uTime);
      vec2 grad = vec2((waveH(p + vec2(eps, 0.0), uTime) - hC) / eps, (waveH(p + vec2(0.0, eps), uTime) - hC) / eps);

      // Hairline crisp concentric water ripples (3 fine echoing rings per splash/oar/bobber/fish!)
      float ripFoam = 0.0;
      for (int i = 0; i < 24; i++) {
        if (i >= uRippleCount) break;
        vec4 rp = uRipples[i];
        float age = rp.z;
        if (age <= 0.0 || age >= 1.0) continue;
        vec2 dv = p - rp.xy;
        float dist = length(dv), rMax = abs(rp.w), rad = age * rMax;
        float env = (1.0 - age) * (1.0 - age) * smoothstep(0.0, 0.05, age);
        for (int k = 0; k < 3; k++) {
          float kr = rad - float(k) * 0.24;
          if (kr < 0.04) continue;
          float d = dist - kr;
          float kFade = (1.0 - float(k) * 0.28);
          float hair = exp(-d * d * 240.0) * env * kFade;
          ripFoam += hair * (rp.w < 0.0 ? 0.62 : 0.42);
          grad += (dv / max(dist, 0.02)) * (-d * 2.4) * exp(-d * d * 95.0) * env * kFade * 0.45;
        }
      }

      // Contoured elliptical hairline ripples hugging the rowboat hull (exact Slackwater signature!)
      vec2 relB = p - uBoat.xy;
      vec2 bLoc = vec2(relB.x * uBoat.z - relB.y * uBoat.w, relB.x * uBoat.w + relB.y * uBoat.z);
      float hullEll = length(vec2(bLoc.x / 0.84, bLoc.y / 1.62));
      float hullWave1 = exp(-pow((hullEll - 1.08 - fract(uTime * 0.32) * 0.55) * 14.0, 2.0)) * (1.0 - fract(uTime * 0.32));
      float hullWave2 = exp(-pow((hullEll - 1.08 - fract(uTime * 0.32 + 0.5) * 0.55) * 14.0, 2.0)) * (1.0 - fract(uTime * 0.32 + 0.5));
      float hullRim = smoothstep(0.96, 1.03, hullEll) * (1.0 - smoothstep(1.03, 1.14, hullEll)) * 0.34;
      ripFoam += (hullWave1 + hullWave2) * 0.26 * smoothstep(0.95, 1.05, hullEll) + hullRim;

      vec3 N = normalize(vec3(-grad.x * 1.15, 1.0, -grad.y * 1.15));
      vec3 V = normalize(uCamPos - vWorld), L = normalize(uSunDir), H = normalize(L + V);
      float fres = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 4.2);

      // Painterly sparkling sun-glint bokeh (crisp organic diamond glints dancing across rotated micro-ripples!)
      vec2 rp1 = vec2(p.x * 0.76 - p.y * 0.65, p.x * 0.65 + p.y * 0.76);
      float micro = vnoise(rp1 * 4.8 + vec2(uTime * 0.85, -uTime * 0.62)) * vnoise(p * 7.6 - vec2(uTime * 0.64, uTime * 0.78));
      float glintSharp = pow(max(dot(N, H), 0.0), 135.0) * smoothstep(0.18, 0.56, micro) * 2.85;
      float glintSoft = pow(max(dot(N, H), 0.0), 28.0) * 0.26;
      vec3 sunGlint = uWaterSpec * (glintSharp + glintSoft) * uSpecBoost;

      // Warm shimmering golden oil-lantern reflection across the ripples near boat prow!
      vec3 toLamp = uLanternPos - vWorld;
      float lDist = length(toLamp);
      vec3 HL = normalize(normalize(toLamp) + V);
      float lampSpec = pow(max(dot(N, HL), 0.0), 34.0) * (1.0 + micro * 0.85);
      float lampPool = uLanternInt / (1.0 + 0.32 * lDist * lDist);
      vec3 lampGlow = vec3(1.0, 0.68, 0.24) * lampPool * (0.28 + lampSpec * 1.75);

      // Boat-perimeter cast range ring (subtle ivory guide when clamped)
      float bDist = length(relB);
      float rRing = 0.0;
      if (uRange.z > 0.01) {
        float ang = atan(relB.y, relB.x);
        float dash = smoothstep(-0.1, 0.15, sin(ang * 28.0 + uTime * 1.8));
        rRing = smoothstep(0.11, 0.02, abs(bDist - uRange.y)) * (0.45 + 0.55 * dash) * uRange.z;
      }
      float aimMark = uAim.z > 0.01 ? smoothstep(0.12, 0.02, abs(length(p - uAim.xy) - 0.32)) * uAim.z : 0.0;

      vec3 waterBase = mix(uWaterShallow, uWaterDeep, clamp(0.28 + fres * 0.68, 0.0, 1.0));
      vec3 skyRefl = mix(waterBase, uSkyCol * 1.05, fres * 0.64);
      vec3 col = skyRefl + sunGlint + lampGlow;
      col += mix(vec3(0.95, 0.98, 0.96), uWaterSpec, 0.35) * clamp(ripFoam, 0.0, 0.95) * 0.62;
      col += mix(vec3(0.96, 0.92, 0.72), vec3(1.0, 0.56, 0.38), uRange.w) * rRing * 0.72;
      col += vec3(0.98, 0.96, 0.84) * aimMark * 0.65;

      float alpha = clamp(0.18 + fres * 0.44 + ripFoam * 0.38 + (glintSharp * 0.45 + glintSoft * 0.28) * uSpecBoost + lampPool * 0.18 + rRing * 0.5 + aimMark * 0.45, 0.16, 0.93);
      fragColor = vec4(clamp(col * 0.45, 0.0, 1.0), alpha);
    }`;

  const PART_VS = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec4 aCol;
    layout(location=2) in float aSize;
    uniform mat4 uVP;
    uniform float uDpr;
    out vec4 vCol;
    void main() {
      vec4 clip = uVP * vec4(aPos, 1.0);
      gl_Position = clip;
      gl_PointSize = clamp((aSize * 210.0 * uDpr) / max(clip.w, 0.5), 2.0, 96.0);
      vCol = aCol;
    }`;
  const PART_FS = `#version 300 es
    precision highp float;
    in vec4 vCol;
    out vec4 fragColor;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0;
      if (d > 1.0) discard;
      float soft = pow(1.0 - d, 2.2);
      fragColor = vec4(vCol.rgb * soft * 0.65, vCol.a * soft);
    }`;

  // Full-Screen Bloom Extract/Blur + ACES Filmic Warm Post-Process Pass!
  const FULL_VS = `#version 300 es
    precision highp float;
    out vec2 vUv;
    void main() {
      vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
      vUv = p * 0.5 + 0.5;
      gl_Position = vec4(p, 0.0, 1.0);
    }`;
  const BLOOM_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uSrc;
    uniform vec2 uTexel;
    uniform int uPass; // 0=extract, 1=blurH, 2=blurV
    out vec4 fragColor;
    void main() {
      if (uPass == 0) {
        vec3 c = texture(uSrc, vUv).rgb * (1.0 / 0.45);
        float lum = dot(c, vec3(0.299, 0.587, 0.114));
        float k = smoothstep(0.92, 1.55, lum);
        fragColor = vec4(c * k * 0.45, 1.0);
        return;
      }
      vec2 dir = (uPass == 1) ? vec2(uTexel.x, 0.0) : vec2(0.0, uTexel.y);
      vec3 acc = texture(uSrc, vUv).rgb * 0.227027;
      acc += (texture(uSrc, vUv + dir * 1.3846).rgb + texture(uSrc, vUv - dir * 1.3846).rgb) * 0.316216;
      acc += (texture(uSrc, vUv + dir * 3.2307).rgb + texture(uSrc, vUv - dir * 3.2307).rgb) * 0.070270;
      fragColor = vec4(acc, 1.0);
    }`;
  const POST_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uScene;
    uniform sampler2D uBloom;
    uniform float uBloomStr;
    uniform vec3 uGrade;
    out vec4 fragColor;
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main() {
      vec3 hdr = texture(uScene, vUv).rgb * (1.0 / 0.45);
      vec3 blm = texture(uBloom, vUv).rgb * (1.0 / 0.45);
      vec3 col = (hdr + blm * uBloomStr) * uGrade;
      // Gentle cozy diorama corner vignette (exact Slackwater warmth!)
      vec2 centered = vUv * 2.0 - 1.0;
      float vig = 1.0 - dot(centered * vec2(0.85, 0.95), centered * vec2(0.85, 0.95)) * 0.15;
      col *= clamp(vig, 0.78, 1.0);
      fragColor = vec4(pow(aces(col), vec3(1.0 / 2.2)), 1.0);
    }`;

  const shadowProg = createProgram(SHADOW_VS, SHADOW_FS);
  const solidProg = createProgram(SOLID_VS, SOLID_FS);
  const waterProg = createProgram(WATER_VS, WATER_FS);
  const partProg = createProgram(PART_VS, PART_FS);
  const bloomProg = createProgram(FULL_VS, BLOOM_FS);
  const postProg = createProgram(FULL_VS, POST_FS);

  const uLoc = (p, names) => Object.fromEntries(names.map(n => [n, gl.getUniformLocation(p, n)]));
  const uSh = uLoc(shadowProg, ['uLightVP', 'uModel', 'uTime', 'uAnim']);
  const uSo = uLoc(solidProg, ['uVP', 'uModel', 'uLightVP', 'uShadowMap', 'uTexArr', 'uBumpArr', 'uTime', 'uCamPos', 'uSunDir', 'uSunCol', 'uSkyCol', 'uGroundCol', 'uWaterDeep', 'uWaterShallow', 'uLanternPos', 'uLanternInt', 'uCaustics', 'uTint', 'uAnim', 'uGlow', 'uWorldSpan']);
  const uWa = uLoc(waterProg, ['uVP', 'uCenter', 'uTime', 'uCamPos', 'uSunDir', 'uSunCol', 'uSkyCol', 'uWaterDeep', 'uWaterShallow', 'uWaterSpec', 'uLanternPos', 'uLanternInt', 'uSpecBoost', 'uFlowSpeed', 'uBoat', 'uRange', 'uAim', 'uRipples', 'uRippleCount']);
  const uPa = uLoc(partProg, ['uVP', 'uDpr']);
  const uBl = uLoc(bloomProg, ['uSrc', 'uTexel', 'uPass']);
  const uPo = uLoc(postProg, ['uScene', 'uBloom', 'uBloomStr', 'uGrade']);

  // Bake our 8-layer 256x256 hand-painted PBR Texture & Bump Arrays!
  const atlas = createPaintedAtlas(gl);

  // Shadow map FBO
  const SHADOW_SIZE = 1024;
  const shadowTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const shadowFbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // Offscreen Scene FBO + Quarter-Res Ping-Pong Bloom FBOs
  function makeColorTex(w, h) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  let fboW = 0, fboH = 0, bloomW = 0, bloomH = 0;
  let sceneFbo = null, sceneTex = null, sceneDepth = null;
  let bloomFboA = null, bloomTexA = null, bloomFboB = null, bloomTexB = null;
  const emptyVao = gl.createVertexArray();

  function ensurePostFbos(w, h) {
    if (fboW === w && fboH === h && sceneFbo) return;
    if (sceneFbo) {
      gl.deleteFramebuffer(sceneFbo); gl.deleteTexture(sceneTex); gl.deleteRenderbuffer(sceneDepth);
      gl.deleteFramebuffer(bloomFboA); gl.deleteTexture(bloomTexA);
      gl.deleteFramebuffer(bloomFboB); gl.deleteTexture(bloomTexB);
    }
    fboW = w; fboH = h;
    bloomW = Math.max(4, w >> 2); bloomH = Math.max(4, h >> 2);
    sceneTex = makeColorTex(w, h);
    sceneDepth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, sceneDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    sceneFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, sceneDepth);

    bloomTexA = makeColorTex(bloomW, bloomH);
    bloomFboA = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFboA);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomTexA, 0);

    bloomTexB = makeColorTex(bloomW, bloomH);
    bloomFboB = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFboB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomTexB, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // ===================== SMOOTH-SHADED TEXTURED MESH BUILDER (15 FLOATS = 60B/VERT) =====================
  class MeshBuilder {
    constructor() { this.data = []; }
    pushV(p, n, col, meta, uv) {
      this.data.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], meta[0], meta[1], meta[2], uv[0], uv[1], uv[2]);
    }
    addTri(a, b, c, ca, meta = [0.7, 0, 0], cb = ca, cc = ca, uvA = [0, 0, -1], uvB = [1, 0, -1], uvC = [0, 1, -1], na = null, nb = null, nc = null) {
      let fn = na;
      if (!na || !nb || !nc) {
        const ux = b[0]-a[0], uy = b[1]-a[1], uz = b[2]-a[2], vx = c[0]-a[0], vy = c[1]-a[1], vz = c[2]-a[2];
        let nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx;
        const l = Math.hypot(nx, ny, nz) || 1;
        fn = [nx/l, ny/l, nz/l];
      }
      this.pushV(a, na || fn, ca, meta, uvA);
      this.pushV(b, nb || fn, cb, meta, uvB);
      this.pushV(c, nc || fn, cc, meta, uvC);
    }
    addQuad(a, b, c, d, col, meta = [0.7, 0, 0], tex = -1, uScale = 1, vScale = 1, na = null, nb = null, nc = null, nd = null) {
      this.addTri(a, b, c, col, meta, col, col, [0, 0, tex], [uScale, 0, tex], [uScale, vScale, tex], na, nb, nc);
      this.addTri(a, c, d, col, meta, col, col, [0, 0, tex], [uScale, vScale, tex], [0, vScale, tex], na, nc, nd);
    }
    addBox(cx, cy, cz, sx, sy, sz, col, meta = [0.7, 0, 0], tex = -1, uSc = 1) {
      const hx = sx*0.5, hy = sy*0.5, hz = sz*0.5;
      const v000=[cx-hx,cy-hy,cz-hz], v100=[cx+hx,cy-hy,cz-hz], v010=[cx-hx,cy+hy,cz-hz], v110=[cx+hx,cy+hy,cz-hz];
      const v001=[cx-hx,cy-hy,cz+hz], v101=[cx+hx,cy-hy,cz+hz], v011=[cx-hx,cy+hy,cz+hz], v111=[cx+hx,cy+hy,cz+hz];
      const top = [Math.min(1, col[0]*1.07), Math.min(1, col[1]*1.07), Math.min(1, col[2]*1.07)];
      const bot = [col[0]*0.78, col[1]*0.78, col[2]*0.78];
      this.addQuad(v011, v111, v110, v010, top, meta, tex, uSc, uSc);
      this.addQuad(v000, v100, v101, v001, bot, meta, tex, uSc, uSc);
      this.addQuad(v001, v101, v111, v011, col, meta, tex, uSc, uSc);
      this.addQuad(v100, v000, v010, v110, col, meta, tex, uSc, uSc);
      this.addQuad(v101, v100, v110, v111, col, meta, tex, uSc, uSc);
      this.addQuad(v000, v001, v011, v010, col, meta, tex, uSc, uSc);
    }
    // Smooth-shaded cylinder/cone with radial normals & seamless UVs!
    addCylinder(cx, y0, y1, cz, r0, r1, segs, col, meta = [0.68, 0, 0], tex = -1, capTop = true, capBot = true, vTile = 1) {
      const dy = y1 - y0, dr = r0 - r1, sl = Math.hypot(dy, dr) || 1;
      const ny = dr / sl, nr = dy / sl;
      for (let i = 0; i < segs; i++) {
        const u0 = i / segs, u1 = (i + 1) / segs;
        const a0 = u0 * Math.PI * 2, a1 = u1 * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const p00 = [cx + c0*r0, y0, cz + s0*r0], p10 = [cx + c1*r0, y0, cz + s1*r0];
        const p01 = [cx + c0*r1, y1, cz + s0*r1], p11 = [cx + c1*r1, y1, cz + s1*r1];
        const n0 = [c0*nr, ny, s0*nr], n1 = [c1*nr, ny, s1*nr];
        this.addTri(p00, p01, p11, col, meta, col, col, [u0*2, 0, tex], [u0*2, vTile, tex], [u1*2, vTile, tex], n0, n0, n1);
        this.addTri(p00, p11, p10, col, meta, col, col, [u0*2, 0, tex], [u1*2, vTile, tex], [u1*2, 0, tex], n0, n1, n1);
        if (capTop && r1 > 0.001) this.addTri([cx, y1, cz], p11, p01, col, meta, col, col, [0.5, 0.5, tex], [0.5+c1*0.5, 0.5+s1*0.5, tex], [0.5+c0*0.5, 0.5+s0*0.5, tex], [0,1,0], [0,1,0], [0,1,0]);
        if (capBot && r0 > 0.001) this.addTri([cx, y0, cz], p00, p10, col, meta, col, col, [0.5, 0.5, tex], [0.5+c0*0.5, 0.5+s0*0.5, tex], [0.5+c1*0.5, 0.5+s1*0.5, tex], [0,-1,0], [0,-1,0], [0,-1,0]);
      }
    }
    // Smooth-shaded organic displaced sphere/boulder with averaged area-weighted vertex normals!
    addSmoothSphere(cx, cy, cz, rx, ry, rz, stacks, slices, colFn, meta = [0.7, 0, 0], tex = -1, dispFn = null, uvSc = 2) {
      const grid = [], nGrid = [];
      for (let i = 0; i <= stacks; i++) {
        const phi = (i / stacks) * Math.PI, sp = Math.sin(phi), cp = Math.cos(phi);
        const row = [], nRow = [];
        for (let j = 0; j <= slices; j++) {
          const th = (j / slices) * Math.PI * 2;
          const dx = sp * Math.cos(th), dy = cp, dz = sp * Math.sin(th);
          const sc = dispFn ? dispFn(dx, dy, dz) : 1;
          row.push([cx + dx * rx * sc, cy + dy * ry * sc, cz + dz * rz * sc]);
          nRow.push([0, 0, 0]);
        }
        grid.push(row); nGrid.push(nRow);
      }
      // Accumulate smooth vertex normals across all incident triangles
      const accN = (ia, ja, ib, jb, ic, jc) => {
        const a = grid[ia][ja], b = grid[ib][jb], c = grid[ic][jc];
        const ux = b[0]-a[0], uy = b[1]-a[1], uz = b[2]-a[2];
        const vx = c[0]-a[0], vy = c[1]-a[1], vz = c[2]-a[2];
        const nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx;
        for (const [ii, jj] of [[ia,ja],[ib,jb],[ic,jc]]) {
          nGrid[ii][jj][0] += nx; nGrid[ii][jj][1] += ny; nGrid[ii][jj][2] += nz;
        }
      };
      for (let i = 0; i < stacks; i++) for (let j = 0; j < slices; j++) {
        if (i < stacks - 1) accN(i, j, i+1, j+1, i+1, j);
        if (i > 0) accN(i, j, i, j+1, i+1, j+1);
      }
      // Stitch seam j=0 & j=slices so normals wrap seamlessly!
      for (let i = 0; i <= stacks; i++) {
        const sx = nGrid[i][0][0] + nGrid[i][slices][0], sy = nGrid[i][0][1] + nGrid[i][slices][1], sz = nGrid[i][0][2] + nGrid[i][slices][2];
        nGrid[i][0] = [sx, sy, sz]; nGrid[i][slices] = [sx, sy, sz];
        for (let j = 0; j <= slices; j++) {
          const n = nGrid[i][j], l = Math.hypot(n[0], n[1], n[2]) || 1;
          n[0] /= l; n[1] /= l; n[2] /= l;
        }
      }
      for (let i = 0; i < stacks; i++) for (let j = 0; j < slices; j++) {
        const a = grid[i][j], b = grid[i+1][j], c = grid[i+1][j+1], d = grid[i][j+1];
        const na = nGrid[i][j], nb = nGrid[i+1][j], nc = nGrid[i+1][j+1], nd = nGrid[i][j+1];
        const u0 = (j / slices) * uvSc, u1 = ((j + 1) / slices) * uvSc;
        const v0 = (i / stacks) * uvSc * 0.65, v1 = ((i + 1) / stacks) * uvSc * 0.65;
        const cA = typeof colFn === 'function' ? colFn(a, na) : colFn;
        const cB = typeof colFn === 'function' ? colFn(b, nb) : colFn;
        const cC = typeof colFn === 'function' ? colFn(c, nc) : colFn;
        const cD = typeof colFn === 'function' ? colFn(d, nd) : colFn;
        if (i < stacks - 1) this.addTri(a, c, b, cA, meta, cC, cB, [u0, v0, tex], [u1, v1, tex], [u0, v1, tex], na, nc, nb);
        if (i > 0) this.addTri(a, d, c, cA, meta, cD, cC, [u0, v0, tex], [u1, v0, tex], [u1, v1, tex], na, nd, nc);
      }
    }
    build() {
      const arr = new Float32Array(this.data);
      const vao = gl.createVertexArray(), vbo = gl.createBuffer();
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      const stride = 60;
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, stride, 36);
      gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, stride, 48);
      gl.bindVertexArray(null);
      return { vao, vbo, count: arr.length / 15 };
    }
  }

  function destroyMesh(m) {
    if (!m) return;
    gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.vbo);
  }

  // ===================== SLACKWATER-GRADE HERO 3D ASSETS =====================
  function buildBoatMesh() {
    const mb = new MeshBuilder();
    const N = 22;
    const zPos = [], halfW = [], botW = [], sheerY = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N; // 0=stern(-1.44) .. 1=bow(+1.56)
      zPos.push(-1.44 + u * 3.00);
      // Graceful classic rowboat planform (blunt transom stern, plump midship, tapered proud bow)
      const w = u < 0.14 ? lerp(0.50, 0.72, u / 0.14) : Math.sin(Math.pow(1 - u, 0.72) * Math.PI * 0.92 + 0.12) * 0.80;
      halfW.push(Math.max(0.05, w));
      botW.push(Math.max(0.03, w * 0.74));
      // Elegant upward sheer sweep toward bow & stern!
      sheerY.push(0.38 + Math.pow(Math.max(0, u - 0.55) / 0.45, 2) * 0.24 + Math.pow(Math.max(0, 0.25 - u) / 0.25, 2) * 0.08);
    }
    const hullOut = [0.76, 0.24, 0.14], hullStripe = [0.92, 0.85, 0.70], woodIn = [0.64, 0.42, 0.22], woodDark = [0.38, 0.22, 0.11], oakTrim = [0.34, 0.19, 0.10];
    for (let i = 0; i < N; i++) {
      const z0 = zPos[i], z1 = zPos[i+1], w0 = halfW[i], w1 = halfW[i+1], b0 = botW[i], b1 = botW[i+1], y0 = sheerY[i], y1 = sheerY[i+1];
      const m0 = y0 * 0.68, m1 = y1 * 0.68, mw0 = lerp(b0, w0, 0.82), mw1 = lerp(b1, w1, 0.82);
      const s0 = y0 * 0.84, s1 = y1 * 0.84, sw0 = lerp(b0, w0, 0.92), sw1 = lerp(b1, w1, 0.92);
      // Floorboards inside & outer bottom
      mb.addQuad([-b0, 0.04, z0], [b0, 0.04, z0], [b1, 0.04, z1], [-b1, 0.04, z1], woodIn, [0.58, 0, 0], 0, 1.5, 0.6);
      mb.addQuad([-b0, -0.04, z0], [-b1, -0.04, z1], [b1, -0.04, z1], [b0, -0.04, z0], woodDark, [0.7, 0, 0], 0, 1, 0.5);
      for (const s of [-1, 1]) {
        const ob0 = [s*b0, -0.03, z0], ob1 = [s*b1, -0.03, z1];
        const om0 = [s*mw0, m0, z0], om1 = [s*mw1, m1, z1];
        const os0 = [s*sw0, s0, z0], os1 = [s*sw1, s1, z1];
        const ot0 = [s*w0, y0, z0], ot1 = [s*w1, y1, z1];
        const it0 = [s*(w0-0.065), y0, z0], it1 = [s*(w1-0.065), y1, z1];
        const ib0 = [s*(b0-0.04), 0.05, z0], ib1 = [s*(b1-0.04), 0.05, z1];
        if (s > 0) {
          mb.addQuad(ob0, ob1, om1, om0, hullOut, [0.46, 0, 0], 0, 0.5, 0.7);
          mb.addQuad(om0, om1, os1, os0, hullStripe, [0.40, 0, 0], -1);
          mb.addQuad(os0, os1, ot1, ot0, hullOut, [0.44, 0, 0], 0, 0.5, 0.4);
          mb.addQuad(ot0, ot1, it1, it0, oakTrim, [0.40, 0, 0], 0, 0.5, 0.3);
          mb.addQuad(it0, it1, ib1, ib0, woodIn, [0.60, 0, 0], 0, 0.6, 0.7);
        } else {
          mb.addQuad(ob0, om0, om1, ob1, hullOut, [0.46, 0, 0], 0, 0.5, 0.7);
          mb.addQuad(om0, os0, os1, om1, hullStripe, [0.40, 0, 0], -1);
          mb.addQuad(os0, ot0, ot1, os1, hullOut, [0.44, 0, 0], 0, 0.5, 0.4);
          mb.addQuad(ot0, it0, it1, ot1, oakTrim, [0.40, 0, 0], 0, 0.5, 0.3);
          mb.addQuad(it0, ib0, ib1, it1, woodIn, [0.60, 0, 0], 0, 0.6, 0.7);
        }
      }
    }
    // Stern transom board
    mb.addQuad([-halfW[0], sheerY[0], zPos[0]], [halfW[0], sheerY[0], zPos[0]], [botW[0], -0.02, zPos[0]], [-botW[0], -0.02, zPos[0]], hullOut, [0.46, 0, 0], 0, 1, 1);
    mb.addQuad([-halfW[0]+0.06, sheerY[0]-0.02, zPos[0]+0.05], [-botW[0]+0.04, 0.05, zPos[0]+0.05], [botW[0]-0.04, 0.05, zPos[0]+0.05], [halfW[0]-0.06, sheerY[0]-0.02, zPos[0]+0.05], woodIn, [0.6, 0, 0], 0, 1, 1);

    // 7 Carved Cedar Interior Hull Ribs (Slackwater cozy wooden craftsmanship!)
    for (let r = 2; r < N - 2; r += 3) {
      const zr = zPos[r], wr = botW[r] - 0.04;
      mb.addBox(0, 0.065, zr, wr * 1.92, 0.042, 0.055, woodDark, [0.62, 0, 0], 0);
    }
    // Rich varnished warm cedar wooden bench seats (stern, center rower thwart, bow foredeck)
    mb.addBox(0, 0.29, -0.08, 1.38, 0.055, 0.36, [0.68, 0.44, 0.24], [0.54, 0, 0], 0, 1.2);
    mb.addBox(0, 0.30, -1.04, 1.06, 0.055, 0.34, [0.65, 0.42, 0.22], [0.54, 0, 0], 0, 1.0);
    mb.addBox(0, 0.34, 0.94, 0.94, 0.055, 0.48, [0.67, 0.43, 0.23], [0.54, 0, 0], 0, 1.0);

    // Cozy Onboard Props: Woven Bamboo Creel Basket + Mahogany Tackle Box + Coiled Hemp Rope!
    mb.addCylinder(-0.34, 0.06, 0.34, -0.62, 0.16, 0.19, 12, [0.86, 0.72, 0.44], [0.72, 0, 0], 4);
    mb.addCylinder(-0.34, 0.33, 0.37, -0.62, 0.19, 0.17, 12, [0.56, 0.36, 0.18], [0.55, 0, 0], 0);
    // Mahogany tackle chest with brass clasp
    mb.addBox(0.32, 0.17, -0.58, 0.32, 0.20, 0.22, [0.54, 0.24, 0.15], [0.44, 0, 0], 0);
    mb.addBox(0.32, 0.28, -0.58, 0.33, 0.035, 0.23, [0.66, 0.32, 0.18], [0.40, 0, 0], 0);
    mb.addBox(0.32, 0.22, -0.465, 0.07, 0.04, 0.02, [0.92, 0.76, 0.32], [0.22, 0, 0]);
    // Coiled rope on foredeck
    mb.addCylinder(0.22, 0.37, 0.43, 1.02, 0.13, 0.13, 12, [0.88, 0.79, 0.56], [0.82, 0, 0], 4);
    mb.addCylinder(0.22, 0.37, 0.44, 1.02, 0.055, 0.055, 8, [0.46, 0.32, 0.18], [0.7, 0, 0]);
    // Brass oarlocks
    for (const s of [-1, 1]) mb.addCylinder(s * 0.76, 0.39, 0.48, 0.06, 0.028, 0.028, 8, [0.90, 0.74, 0.32], [0.22, 0, 0]);

    // Iconic Slackwater Prow Brass Oil Lantern hanging from curved wrought-iron davit!
    mb.addCylinder(0, 0.52, 0.96, 1.44, 0.026, 0.020, 8, [0.18, 0.18, 0.20], [0.35, 0, 0]);
    mb.addBox(0, 0.96, 1.54, 0.035, 0.035, 0.24, [0.18, 0.18, 0.20], [0.35, 0, 0]);
    mb.addCylinder(0, 0.87, 0.96, 1.62, 0.012, 0.012, 6, [0.84, 0.66, 0.24], [0.24, 0, 0]);
    mb.addCylinder(0, 0.84, 0.89, 1.62, 0.11, 0.04, 10, [0.82, 0.60, 0.20], [0.25, 0, 0]);
    mb.addCylinder(0, 0.68, 0.84, 1.62, 0.095, 0.095, 12, [1.0, 0.82, 0.38], [0.10, 0, 4], 7); // Glowing warm glass!
    mb.addCylinder(0, 0.63, 0.68, 1.62, 0.105, 0.105, 10, [0.74, 0.52, 0.18], [0.28, 0, 0]);
    return mb.build();
  }

  function buildOarMesh() {
    const mb = new MeshBuilder();
    mb.addCylinder(0, 0.0, 0.0, 0, 0.01, 0.01, 4, [0.82, 0.64, 0.38], [0.5, 0, 0]); // dummy skipped below
    const mb2 = new MeshBuilder();
    mb2.addBox(0.55, 0, 0, 1.24, 0.058, 0.058, [0.80, 0.60, 0.36], [0.54, 0, 0], 0);
    mb2.addBox(1.36, 0, 0, 0.48, 0.034, 0.17, [0.86, 0.40, 0.20], [0.48, 0, 0], 0);
    mb2.addBox(-0.14, 0, 0, 0.24, 0.068, 0.068, [0.52, 0.34, 0.20], [0.60, 0, 0], 0);
    return mb2.build();
  }

  function buildAnglerMesh() {
    const mb = new MeshBuilder();
    // Smooth cozy indigo linen jacket + rounded shoulders + folded legs
    mb.addSmoothSphere(0, 0.56, -0.08, 0.23, 0.25, 0.20, 10, 14, [0.22, 0.37, 0.56], [0.76, 0, 0], 7, null, 2);
    mb.addSmoothSphere(-0.14, 0.35, 0.12, 0.11, 0.09, 0.20, 8, 10, [0.28, 0.32, 0.38], [0.78, 0, 0], 7);
    mb.addSmoothSphere(0.14, 0.35, 0.12, 0.11, 0.09, 0.20, 8, 10, [0.28, 0.32, 0.38], [0.78, 0, 0], 7);
    mb.addSmoothSphere(-0.22, 0.56, 0.06, 0.085, 0.12, 0.14, 8, 10, [0.24, 0.40, 0.58], [0.76, 0, 0], 7);
    mb.addSmoothSphere(0.22, 0.56, 0.09, 0.085, 0.12, 0.16, 8, 10, [0.24, 0.40, 0.58], [0.76, 0, 0], 7);
    // Scarf & warm head
    mb.addCylinder(0, 0.72, 0.79, -0.06, 0.13, 0.12, 12, [0.84, 0.34, 0.24], [0.74, 0, 0], 7);
    mb.addSmoothSphere(0, 0.87, -0.05, 0.145, 0.15, 0.145, 10, 14, [0.95, 0.80, 0.66], [0.62, 0, 0]);
    // Iconic Hand-Woven Broad Straw Hat (Tile 4 woven straw!) with terracotta ribbon!
    mb.addCylinder(0, 0.94, 1.00, -0.05, 0.44, 0.22, 22, [0.94, 0.82, 0.48], [0.76, 0, 0], 4);
    mb.addCylinder(0, 0.98, 1.04, -0.05, 0.225, 0.215, 18, [0.76, 0.30, 0.20], [0.70, 0, 0], 7);
    mb.addCylinder(0, 1.02, 1.15, -0.05, 0.21, 0.14, 18, [0.92, 0.79, 0.45], [0.76, 0, 0], 4);
    mb.addSmoothSphere(0, 1.14, -0.05, 0.14, 0.06, 0.14, 6, 14, [0.92, 0.79, 0.45], [0.76, 0, 0], 4);
    return mb.build();
  }

  function buildCatMesh() {
    const mb = new MeshBuilder();
    const fur = [0.95, 0.62, 0.26], belly = [0.99, 0.93, 0.80];
    mb.addSmoothSphere(0, 0.11, 0, 0.155, 0.115, 0.185, 10, 14, fur, [0.78, 0, 0]);
    mb.addSmoothSphere(0, 0.22, 0.13, 0.11, 0.105, 0.11, 10, 14, fur, [0.76, 0, 0]);
    mb.addSmoothSphere(0, 0.19, 0.21, 0.06, 0.048, 0.048, 6, 10, belly, [0.74, 0, 0]);
    for (const s of [-1, 1]) mb.addCylinder(s*0.072, 0.28, 0.36, 0.12, 0.04, 0.008, 6, fur, [0.76, 0, 0]);
    mb.addCylinder(0, 0.10, 0.22, -0.17, 0.032, 0.022, 8, [0.82, 0.46, 0.18], [0.78, 0, 0]);
    return mb.build();
  }

  // Adorable Slackwater Swimming River Otter Companion (小水獭!)
  function buildOtterMesh() {
    const mb = new MeshBuilder();
    const coat = [0.46, 0.30, 0.19], chest = [0.85, 0.76, 0.62], nose = [0.14, 0.11, 0.10];
    // Sleek smooth-shaded otter torso floating slightly on water
    mb.addSmoothSphere(0, 0.04, 0.02, 0.17, 0.115, 0.32, 10, 14, (p) => p[1] > 0.07 ? chest : coat, [0.58, 0, 0]);
    // Cute round otter head lifted joyfully above ripples
    mb.addSmoothSphere(0, 0.11, 0.30, 0.135, 0.115, 0.14, 10, 14, coat, [0.56, 0, 0]);
    mb.addSmoothSphere(0, 0.10, 0.40, 0.085, 0.068, 0.065, 8, 10, chest, [0.62, 0, 0]);
    mb.addSmoothSphere(0, 0.13, 0.455, 0.028, 0.022, 0.022, 6, 8, nose, [0.22, 0, 0]);
    for (const s of [-1, 1]) {
      mb.addSmoothSphere(s*0.095, 0.185, 0.27, 0.036, 0.036, 0.028, 6, 8, coat, [0.6, 0, 0]); // round ears
      mb.addSmoothSphere(s*0.068, 0.15, 0.39, 0.020, 0.020, 0.018, 6, 8, nose, [0.15, 0, 0]);  // shiny dark eyes
      mb.addSmoothSphere(s*0.16, 0.04, 0.14, 0.055, 0.032, 0.09, 6, 8, coat, [0.6, 0, 0]);     // front paws
      mb.addSmoothSphere(s*0.15, 0.02, -0.22, 0.065, 0.030, 0.11, 6, 8, coat, [0.6, 0, 0]);    // paddling hind paws
    }
    // Sleek tapering otter tail trailing in the water
    mb.addSmoothSphere(0, 0.01, -0.44, 0.085, 0.055, 0.24, 8, 10, coat, [0.56, 0, 0]);
    return mb.build();
  }

  // Smooth Iridescent Fish Mesh (Tile 6 fish scales!)
  function buildFishMesh() {
    const mb = new MeshBuilder();
    const meta = [0.26, 0, 3];
    mb.addSmoothSphere(0, 0, 0.08, 0.15, 0.20, 0.56, 10, 14, (p) => p[1] < -0.05 ? [1.0, 0.98, 0.94] : [0.96, 0.96, 0.98], meta, 6, (dx, dy, dz) => 1 + (dz < 0 ? dz * 0.18 : 0), 2.2);
    const finC = [0.96, 0.88, 0.74];
    mb.addTri([0, 0.04, -0.42], [0, 0.26, -0.82], [0, 0, -0.62], finC, meta);
    mb.addTri([0, 0, -0.62], [0, 0.26, -0.82], [0, 0.04, -0.42], finC, meta);
    mb.addTri([0, -0.04, -0.42], [0, 0, -0.62], [0, -0.26, -0.82], finC, meta);
    mb.addTri([0, -0.26, -0.82], [0, 0, -0.62], [0, -0.04, -0.42], finC, meta);
    mb.addTri([0, 0.18, 0.18], [0, 0.36, -0.14], [0, 0.12, -0.24], finC, meta);
    mb.addTri([0, 0.12, -0.24], [0, 0.36, -0.14], [0, 0.18, 0.18], finC, meta);
    return mb.build();
  }

  // Authentic 7-目 Long-Tail Vertical Reed Float (smooth 14-seg, waterline-occluded!)
  function buildBobberMesh() {
    const mb = new MeshBuilder();
    mb.addCylinder(0, -1.06, -0.74, 0, 0.011, 0.013, 8, [0.22, 0.22, 0.24], [0.55, 0, 0]);
    mb.addCylinder(0, -0.74, -0.60, 0, 0.016, 0.090, 14, [0.95, 0.89, 0.76], [0.30, 0, 0], 7);
    mb.addCylinder(0, -0.60, -0.51, 0, 0.090, 0.036, 14, [0.84, 0.24, 0.16], [0.26, 0, 0]);
    const muCols = [
      [0.20, 0.88, 0.44], [1.00, 0.88, 0.16], [1.00, 0.24, 0.16],
      [1.00, 0.88, 0.16], [1.00, 0.24, 0.16], [0.22, 0.92, 0.46], [1.00, 0.26, 0.14],
    ];
    const startY = -0.51, step = 0.17;
    for (let i = 0; i < 7; i++) {
      const y0 = startY + i * step, y1 = y0 + step - 0.026, r = 0.036 - i * 0.0012;
      mb.addCylinder(0, y0, y1, 0, r, r, 12, muCols[i], [0.14, 0, 0]);
      mb.addCylinder(0, y1, y0 + step, 0, r * 1.06, r * 1.06, 12, [0.08, 0.08, 0.10], [0.5, 0, 0]);
    }
    mb.addSmoothSphere(0, startY + 7 * step + 0.026, 0, 0.042, 0.042, 0.042, 8, 12, [1.0, 0.30, 0.14], [0.12, 0, 0]);
    return mb.build();
  }

  function buildWaterGrid() {
    const segs = 72, span = 50, verts = [];
    for (let iz = 0; iz < segs; iz++) {
      const z0 = (iz / segs - 0.5) * span, z1 = ((iz + 1) / segs - 0.5) * span;
      for (let ix = 0; ix < segs; ix++) {
        const x0 = (ix / segs - 0.5) * span, x1 = ((ix + 1) / segs - 0.5) * span;
        verts.push(x0, z0, x0, z1, x1, z1, x0, z0, x1, z1, x1, z0);
      }
    }
    const arr = new Float32Array(verts);
    const vao = gl.createVertexArray(), vbo = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return { vao, count: arr.length / 2 };
  }

  function createDynamicMesh(maxVerts) {
    const vao = gl.createVertexArray(), vbo = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, maxVerts * 60, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 60, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 60, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 60, 24);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 60, 36);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, 60, 48);
    gl.bindVertexArray(null);
    return { vao, vbo, count: 0 };
  }

  const MAX_PARTICLES = 240;
  const partData = new Float32Array(MAX_PARTICLES * 8);
  const partVao = gl.createVertexArray(), partVbo = gl.createBuffer();
  gl.bindVertexArray(partVao); gl.bindBuffer(gl.ARRAY_BUFFER, partVbo);
  gl.bufferData(gl.ARRAY_BUFFER, partData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
  gl.bindVertexArray(null);

  const boatMesh = buildBoatMesh();
  const oarMesh = buildOarMesh();
  const anglerMesh = buildAnglerMesh();
  const catMesh = buildCatMesh();
  const otterMesh = buildOtterMesh();
  const fishMesh = buildFishMesh();
  const bobberMesh = buildBobberMesh();
  const waterGrid = buildWaterGrid();
  const rodLineMesh = createDynamicMesh(1600);

  // ===================== 9 DISTINCT REGIONAL BIOME WORLD BUILDER =====================
  let activeMap = MAPS[0];
  let worldMesh = null, floraMesh = null, liliesMesh = null, landmarkMesh = null;
  let colliders = [], ambientMotes = [], swimFish = [];

  function bedHeightForMap(map, x, z) {
    const hw = map.worldW * 0.5, hh = map.worldH * 0.5;
    const edge = Math.hypot(x / (hw * 0.94), z / (hh * 0.94));
    const basin = -1.78 + smoothstep(0.58, 1.12, edge) * 1.32;
    const n = (fbm2(x * 0.13 + map.seed * 0.01, z * 0.13 - map.seed * 0.007) - 0.5) * 0.92;
    let zoneShift = 0;
    for (const zObj of map.zones) {
      const w = Math.exp(-((x - zObj.cx) ** 2 + (z - zObj.cz) ** 2) / 96);
      zoneShift += w * (0.35 - (zObj.baseDepth / map.maxDepth) * 0.85);
    }
    return clamp(basin + n + zoneShift, -2.6, -0.22);
  }

  function waterDepthMeters(x, z) {
    const map = activeMap;
    let wSum = 0.01, dSum = map.maxDepth * 0.35 * 0.01;
    for (const zObj of map.zones) {
      const w = 1 / (1 + ((x - zObj.cx) ** 2 + (z - zObj.cz) ** 2) / 72);
      wSum += w; dSum += w * zObj.baseDepth;
    }
    const bh = bedHeightForMap(map, x, z);
    const localScale = smoothstep(-0.22, -2.3, bh);
    const meters = lerp(1.0, dSum / wSum, 0.35 + 0.65 * localScale);
    return clamp(Math.round(meters * 2) / 2, 1.0, map.maxDepth);
  }

  // Helper: Lush multi-scale veined lotus pad (Tile 3 radial UV!) + multi-ring sculpted lotus blossom
  function addVeinedLilyPad(mb, lx, lz, rad, rot, shade, hasFlower, rng) {
    const segs = 18, y = 0.022;
    const padC = [0.24 + shade * 0.18, 0.50 + shade * 0.22, 0.22 + shade * 0.08];
    const ctrC = [0.46 + shade * 0.14, 0.62 + shade * 0.16, 0.26];
    const notch = 0.22;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs, t1 = (s + 1) / segs;
      const a0 = rot + notch + t0 * (Math.PI * 2 - notch * 2);
      const a1 = rot + notch + t1 * (Math.PI * 2 - notch * 2);
      const r0 = rad * (0.94 + 0.06 * Math.sin(t0 * Math.PI * 6));
      const r1 = rad * (0.94 + 0.06 * Math.sin(t1 * Math.PI * 6));
      const p0 = [lx + Math.cos(a0) * r0, y + 0.018, lz + Math.sin(a0) * r0];
      const p1 = [lx + Math.cos(a1) * r1, y + 0.018, lz + Math.sin(a1) * r1];
      mb.addTri([lx, y, lz], p1, p0, ctrC, [0.42, 0, 0], padC, padC, [0.02, t0, 3], [0.98, t1, 3], [0.98, t0, 3], [0,1,0], [0,1,0], [0,1,0]);
    }
    if (hasFlower) {
      const pOut = rng() > 0.35 ? [0.98, 0.64, 0.72] : [0.99, 0.94, 0.86];
      const pIn = [1.0, 0.96, 0.93];
      for (let ring = 0; ring < 2; ring++) {
        const cnt = ring === 0 ? 9 : 6, ps = ring === 0 ? 0.24 : 0.15, tilt = ring === 0 ? 0.55 : 0.22;
        for (let k = 0; k < cnt; k++) {
          const a = rot + (k / cnt) * Math.PI * 2 + ring * 0.4;
          const ca = Math.cos(a), sa = Math.sin(a), px = -sa * ps * 0.42, pz = ca * ps * 0.42;
          const base = [lx + ca*0.03, y + 0.03, lz + sa*0.03];
          const mL = [lx + ca*ps*(0.65+tilt*0.28) - px, y + ps*(0.46-tilt*0.18), lz + sa*ps*(0.65+tilt*0.28) - pz];
          const mR = [lx + ca*ps*(0.65+tilt*0.28) + px, y + ps*(0.46-tilt*0.18), lz + sa*ps*(0.65+tilt*0.28) + pz];
          const tip = [lx + ca*ps*(1.12+tilt*0.42), y + ps*(0.68-tilt*0.32), lz + sa*ps*(1.12+tilt*0.42)];
          mb.addTri(base, mR, mL, ring === 0 ? pOut : pIn, [0.38, 0, 0]);
          mb.addTri(mL, mR, tip, pIn, [0.38, 0, 0]);
          mb.addTri(base, mL, mR, ring === 0 ? pOut : pIn, [0.38, 0, 0]);
          mb.addTri(mR, mL, tip, pIn, [0.38, 0, 0]);
        }
      }
      mb.addSmoothSphere(lx, y + 0.09, lz, 0.072, 0.058, 0.072, 6, 8, [1.0, 0.84, 0.24], [0.4, 0, 0]);
    }
  }

  function loadMap(mapIdx) {
    activeMap = MAPS[mapIdx] || MAPS[0];
    destroyMesh(worldMesh); destroyMesh(floraMesh); destroyMesh(liliesMesh); destroyMesh(landmarkMesh);
    colliders = []; ambientMotes = []; swimFish = [];

    const rng = makeRng(activeMap.seed);
    const W = activeMap.worldW, H = activeMap.worldH;
    const style = activeMap.floraStyle || 'lotus';
    const { sand: bS, moss: bM, deep: bD } = activeMap.bedColors;

    // 1. Painterly Pebbled Lakebed (Tile 2 sand & river pebbles!) + Smooth Sculpted Boulders (Tile 1!)
    const mbW = new MeshBuilder();
    const nx = 44, nz = 38, pts = [], nBed = [];
    for (let iz = 0; iz <= nz; iz++) {
      const row = [], nr = [];
      for (let ix = 0; ix <= nx; ix++) {
        const x = (ix / nx - 0.5) * W, z = (iz / nz - 0.5) * H;
        row.push([x, bedHeightForMap(activeMap, x, z), z]);
        const hx = bedHeightForMap(activeMap, x + 0.4, z) - bedHeightForMap(activeMap, x - 0.4, z);
        const hz = bedHeightForMap(activeMap, x, z + 0.4) - bedHeightForMap(activeMap, x, z - 0.4);
        const l = Math.hypot(-hx, 0.8, -hz) || 1;
        nr.push([-hx / l, 0.8 / l, -hz / l]);
      }
      pts.push(row); nBed.push(nr);
    }
    const bedCol = (x, y, z) => {
      const k = smoothstep(-2.35, -0.35, y), g = fbm2(x * 0.42, z * 0.42), m = smoothstep(0.46, 0.72, fbm2(x * 0.24 + 5.2, z * 0.24 - 3.1));
      const sh = [lerp(bS[0], bM[0], m * 0.75), lerp(bS[1], bM[1], m * 0.75), lerp(bS[2], bM[2], m * 0.75)];
      return [
        lerp(bD[0], sh[0], k) * (0.86 + g * 0.28),
        lerp(bD[1], sh[1], k) * (0.86 + g * 0.28),
        lerp(bD[2], sh[2], k) * (0.86 + g * 0.28),
      ];
    };
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      const a = pts[iz][ix], b = pts[iz+1][ix], c = pts[iz+1][ix+1], d = pts[iz][ix+1];
      const na = nBed[iz][ix], nb = nBed[iz+1][ix], nc = nBed[iz+1][ix+1], nd = nBed[iz][ix+1];
      const ca = bedCol(a[0],a[1],a[2]), cb = bedCol(b[0],b[1],b[2]), cc = bedCol(c[0],c[1],c[2]), cd = bedCol(d[0],d[1],d[2]);
      mbW.addTri(a, b, c, ca, [0.88, 0, 1], cb, cc, [0,0,2], [0,1,2], [1,1,2], na, nb, nc);
      mbW.addTri(a, c, d, ca, [0.88, 0, 1], cc, cd, [0,0,2], [1,1,2], [1,0,2], na, nc, nd);
    }

    // Emergent shore boulders + 2 signature foreground scenic islands clearly framed beside the boat!
    const boulders = [];
    const heroIslands = [
      { x: -5.9 + (rng() - 0.5) * 0.7, z: -1.7 + (rng() - 0.5) * 0.7 },
      { x: 6.1 + (rng() - 0.5) * 0.7,  z: -1.2 + (rng() - 0.5) * 0.7 },
    ];
    for (const hi of heroIslands) {
      const sc = activeMap.rockScale * 1.18;
      boulders.push({ x: hi.x, z: hi.z, rx: sc * 1.18, ry: sc * 0.84, rz: sc * 1.04, emerge: true });
      colliders.push({ x: hi.x, z: hi.z, r: sc * 1.08 + 0.68 });
    }
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + rng() * 0.3;
      const x = Math.cos(ang) * (W * 0.38 + (rng() - 0.5) * 3.8);
      const z = Math.sin(ang) * (H * 0.38 + (rng() - 0.5) * 3.8);
      const sc = activeMap.rockScale * (1.42 + rng() * 0.85);
      boulders.push({ x, z, rx: sc * 1.22, ry: sc * 0.92, rz: sc * 1.06, emerge: true });
      colliders.push({ x, z, r: sc * 1.12 + 0.65 });
    }
    for (let i = 0; i < 4; i++) {
      const zObj = activeMap.zones[i];
      const x = zObj.cx + (rng() - 0.5) * 4.8, z = zObj.cz + (rng() - 0.5) * 3.8;
      if (Math.hypot(x, z) > 4.4) {
        const sc = activeMap.rockScale * (1.18 + rng() * 0.5);
        boulders.push({ x, z, rx: sc * 1.15, ry: sc * 0.82, rz: sc, emerge: i % 2 === 1 });
        if (i % 2 === 1) colliders.push({ x, z, r: sc * 1.08 + 0.65 });
      }
    }
    // Rich underwater mossy boulder clusters (exact Slackwater submerged rock richness!)
    for (let i = 0; i < 62; i++) {
      const x = (rng() - 0.5) * (W * 0.86), z = (rng() - 0.5) * (H * 0.86);
      if (Math.hypot(x, z) < 2.2) continue;
      const sc = (0.48 + rng() * 1.32) * activeMap.rockScale;
      boulders.push({ x, z, rx: sc * (0.9 + rng() * 0.48), ry: sc * 0.48, rz: sc * (0.85 + rng() * 0.42), emerge: false });
    }

    const rockToneFor = idx => {
      if (style === 'karst') return idx % 2 === 0 ? [0.74, 0.72, 0.64] : [0.64, 0.66, 0.59];
      if (style === 'alpine') return idx % 2 === 0 ? [0.34, 0.38, 0.44] : [0.40, 0.43, 0.46];
      if (style === 'tropic') return idx % 2 === 0 ? [0.76, 0.38, 0.25] : [0.66, 0.34, 0.24]; // Rich Danxia terracotta!
      if (style === 'plateau') return idx % 2 === 0 ? [0.78, 0.77, 0.74] : [0.68, 0.70, 0.68]; // Snow-pale granite!
      if (style === 'yellowriver') return idx % 2 === 0 ? [0.78, 0.64, 0.38] : [0.68, 0.54, 0.32]; // Golden loess sandbar!
      if (style === 'stream') return idx % 2 === 0 ? [0.56, 0.54, 0.46] : [0.46, 0.50, 0.44];
      return idx % 3 === 0 ? [0.58, 0.52, 0.40] : idx % 3 === 1 ? [0.48, 0.52, 0.42] : [0.64, 0.54, 0.38];
    };
    const emergentIslands = [];
    boulders.forEach((bk, idx) => {
      if (bk.emerge) emergentIslands.push(bk);
      const by = bedHeightForMap(activeMap, bk.x, bk.z);
      const isTallKarst = style === 'karst' && bk.emerge;
      const isFlatBar = style === 'yellowriver' && bk.emerge;
      const ryScale = isTallKarst ? 1.48 : isFlatBar ? 0.50 : 0.82;
      const cy = bk.emerge ? Math.max(by + bk.ry * (isTallKarst ? 0.90 : 0.52), isTallKarst ? 0.22 : -0.22) : Math.min(by + bk.ry * 0.32, -0.52);
      const seed = idx * 3.17 + activeMap.idx * 13;
      const disp = (dx, dy, dz) => 0.92 + Math.sin(dx*2.9+seed)*Math.cos(dz*2.6-seed)*0.16 + Math.sin((dx+dy)*4.8+seed)*0.08 - (dy > 0.28 && !isTallKarst ? 0.16*(dy-0.28) : 0);
      const rTone = rockToneFor(idx);
      const mossCap = style === 'plateau' ? [0.90, 0.93, 0.95] : style === 'yellowriver' ? [0.84, 0.72, 0.42] : style === 'tropic' ? [0.34, 0.54, 0.24] : [0.32, 0.52, 0.25];
      // High-subdivision SMOOTH sculpted boulders with painted rock texture (Tile 1)!
      const stacks = bk.emerge ? 10 : 7, slices = bk.emerge ? 14 : 10;
      mbW.addSmoothSphere(bk.x, cy, bk.z, bk.rx, bk.ry * ryScale, bk.rz, stacks, slices, (p, n) => {
        const moss = smoothstep(0.42, 0.86, n[1]) * (bk.emerge && p[1] > -0.04 ? 0.72 : 0.46);
        const wet = smoothstep(-0.25, 0.12, p[1]);
        const dim = lerp(0.84, 1.04, wet);
        return [lerp(rTone[0], mossCap[0], moss) * dim, lerp(rTone[1], mossCap[1], moss) * dim, lerp(rTone[2], mossCap[2], moss) * dim];
      }, [0.76, 0, 0], 1, disp, 2.4);
    });
    worldMesh = mbW.build();

    // 2. Dense Swaying Underwater Aquatic Plants, Coral-Like Tubers & Emergent Reeds (exact Slackwater flora!)
    const mbF = new MeshBuilder();
    const kelpCount = Math.round(155 * activeMap.reedDensity);
    for (let i = 0; i < kelpCount; i++) {
      const fx = (rng() - 0.5) * W * 0.84, fz = (rng() - 0.5) * H * 0.84;
      if (Math.hypot(fx, fz) < 2.0) continue;
      const fy = bedHeightForMap(activeMap, fx, fz);
      const blades = 4 + Math.floor(rng() * 4);
      const palette = rng();
      const cB = palette > 0.76 ? [0.56, 0.44, 0.20] : palette > 0.52 ? [0.24, 0.44, 0.34] : [0.18, 0.46, 0.26];
      const cT = palette > 0.76 ? [0.84, 0.66, 0.28] : palette > 0.52 ? [0.42, 0.68, 0.50] : [0.42, 0.72, 0.38];
      for (let b = 0; b < blades; b++) {
        const ang = (b / blades) * Math.PI * 2 + rng() * 0.7;
        const len = Math.min(Math.max(0.48, -fy - 0.14), 0.60 + rng() * 0.88);
        const w = 0.08 + rng() * 0.055, lean = 0.18 + rng() * 0.24;
        const cx = Math.cos(ang), cz = Math.sin(ang), px = -cz * w, pz = cx * w;
        const p0L = [fx-px, fy, fz-pz], p0R = [fx+px, fy, fz+pz];
        const midX = fx + cx*lean*0.5, midZ = fz + cz*lean*0.5;
        const p1L = [midX-px*0.72, fy+len*0.54, midZ-pz*0.72], p1R = [midX+px*0.72, fy+len*0.54, midZ+pz*0.72];
        const tip = [fx+cx*lean, fy+len, fz+cz*lean];
        mbF.addTri(p0L, p0R, p1R, cB, [0.68, 0.35, 2], cB, cT); mbF.addTri(p0L, p1R, p1L, cB, [0.68, 0.35, 2], cT, cT);
        mbF.addTri(p1L, p1R, tip, cT, [0.68, 0.85, 2], cT, cT); mbF.addTri(p1R, p1L, tip, cT, [0.68, 0.85, 2], cT, cT);
      }
    }
    // Tall Swaying Emergent Reeds (+ feathery white/gold plumes on Dongting Marsh & Yellow River!)
    const reedClusters = Math.round((style === 'marsh' || style === 'yellowriver' ? 24 : 15) * activeMap.reedDensity);
    for (let r = 0; r < reedClusters; r++) {
      const ang = (r / reedClusters) * Math.PI * 2 + rng() * 0.4;
      const distFac = r < 4 && (style === 'marsh' || style === 'yellowriver') ? 0.22 : 0.34;
      const rx = Math.cos(ang) * (W * distFac + (rng()-0.5)*4.2), rz = Math.sin(ang) * (H * distFac + (rng()-0.5)*4.2);
      if (Math.hypot(rx, rz) < 4.0) continue;
      for (let s = 0; s < 7; s++) {
        const sx = rx + (rng()-0.5)*2.0, sz = rz + (rng()-0.5)*2.0, by = bedHeightForMap(activeMap, sx, sz);
        const h = 0.72 + rng() * 0.88, a = rng() * Math.PI * 2, dx = Math.cos(a) * 0.05, dz = Math.sin(a) * 0.05;
        const tip = [sx + Math.cos(a) * 0.25, h, sz + Math.sin(a) * 0.25];
        const cB = style === 'yellowriver' ? [0.58, 0.48, 0.24] : [0.24, 0.44, 0.22];
        const cT = style === 'marsh' ? [0.92, 0.90, 0.82] : style === 'yellowriver' ? [0.88, 0.76, 0.42] : [0.58, 0.68, 0.34];
        mbF.addTri([sx-dx, by, sz-dz], [sx+dx, by, sz+dz], tip, cB, [0.76, 0.95, 2], cB, cT);
        mbF.addTri([sx+dx, by, sz+dz], [sx-dx, by, sz-dz], tip, cB, [0.76, 0.95, 2], cB, cT);
        if ((style === 'marsh' || style === 'yellowriver') && s % 2 === 0) {
          mbF.addSmoothSphere(tip[0], tip[1] - 0.06, tip[2], 0.075, 0.18, 0.075, 5, 6, style === 'marsh' ? [0.95, 0.94, 0.89] : [0.90, 0.78, 0.46], [0.85, 0.95, 2]);
        }
      }
    }
    floraMesh = mbF.build();

    // 3A. Lush Multi-Scale Veined Lily Pads, Lotus Blossoms, Maple Leaves & Water Chestnuts!
    const mbL = new MeshBuilder();
    if (activeMap.lilyDensity > 0) {
      const clusters = Math.round(16 * activeMap.lilyDensity);
      for (let c = 0; c < clusters; c++) {
        const ang = (c / clusters) * Math.PI * 2 + rng() * 0.55;
        const dist = c < 3 ? 3.8 + rng() * 2.4 : 5.2 + rng() * Math.min(W, H) * 0.28;
        const cx = Math.cos(ang) * dist, cz = Math.sin(ang) * dist;
        if (Math.hypot(cx, cz) < 2.8) continue;
        const pads = 4 + Math.floor(rng() * 5);
        for (let p = 0; p < pads; p++) {
          const lx = cx + (rng() - 0.5) * 3.0, lz = cz + (rng() - 0.5) * 3.0;
          // Keep immediate forward cast window right off boat prow open so 7-目 float sits cleanly in clear water!
          if (Math.hypot(lx - 2.6, lz - 3.6) < 2.1) continue;
          const rad = (0.24 + rng() * 0.48) * (style === 'tropic' ? 1.18 : 1.0);
          addVeinedLilyPad(mbL, lx, lz, rad, rng() * Math.PI * 2, rng(), p === 0 && rng() > 0.28 && (style === 'lotus' || style === 'tropic' || style === 'karst'), rng);
        }
      }
    }
    // Floating fallen maple leaves for 浙皖清溪山涧!
    if (style === 'stream') {
      for (let i = 0; i < 65; i++) {
        const lx = (rng() - 0.5) * W * 0.74, lz = (rng() - 0.5) * H * 0.74, rot = rng() * Math.PI * 2;
        const cL = i % 3 === 0 ? [0.90, 0.28, 0.16] : i % 3 === 1 ? [0.96, 0.56, 0.16] : [0.84, 0.22, 0.20];
        const r = 0.16 + rng() * 0.14;
        for (let k = 0; k < 5; k++) {
          const a = rot + k * 1.25;
          mbL.addTri([lx, 0.025, lz], [lx + Math.cos(a + 0.35)*r*0.48, 0.028, lz + Math.sin(a + 0.35)*r*0.48], [lx + Math.cos(a)*r, 0.032, lz + Math.sin(a)*r], cL, [0.46, 0, 0]);
        }
      }
    }
    // Floating emerald water-chestnut rosettes (菱角叶) for 洞庭芦苇云泽!
    if (style === 'marsh') {
      for (let i = 0; i < 42; i++) {
        const lx = (rng() - 0.5) * W * 0.66, lz = (rng() - 0.5) * H * 0.66;
        if (Math.hypot(lx, lz) < 2.6) continue;
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2 + rng() * 0.2;
          const r = 0.20 + rng() * 0.10;
          mbL.addTri([lx, 0.026, lz], [lx + Math.cos(a-0.38)*r, 0.028, lz + Math.sin(a-0.38)*r], [lx + Math.cos(a+0.38)*r, 0.028, lz + Math.sin(a+0.38)*r], [0.24, 0.54, 0.26], [0.45, 0, 0]);
        }
      }
    }
    liliesMesh = mbL.build();

    // 3B. BESPOKE HIGH-DETAIL 3D REGIONAL BIOME LANDMARKS (Radically Distinct Across All 9 Maps!)
    const mbM = new MeshBuilder();
    const spots = emergentIslands.length ? emergentIslands : [{ x: -6, z: -2, rx: 1.5, ry: 1.0, rz: 1.5 }];

    if (style === 'lotus') {
      // 江南荷塘湿地: Timber boardwalk pier pilings with glowing warm red-gold lanterns + draped weeping willow boughs!
      const pierPts = [[-5.6, -2.0], [5.8, -1.6], [-8.8, -6.2], [8.6, 5.4], [-9.2, 5.2]];
      for (const [px, pz] of pierPts) {
        mbM.addCylinder(px, -1.2, 1.48, pz, 0.13, 0.11, 10, [0.46, 0.30, 0.18], [0.76, 0, 0], 7);
        mbM.addCylinder(px + 0.52, -1.2, 1.18, pz + 0.14, 0.11, 0.095, 10, [0.44, 0.28, 0.16], [0.76, 0, 0], 7);
        mbM.addBox(px + 0.26, 0.84, pz + 0.07, 0.82, 0.07, 0.12, [0.54, 0.36, 0.22], [0.72, 0, 0], 0);
        // Hanging glowing Jiangnan paper lantern!
        mbM.addBox(px + 0.22, 1.44, pz, 0.52, 0.045, 0.045, [0.34, 0.22, 0.14], [0.6, 0, 0]);
        mbM.addSmoothSphere(px + 0.42, 1.24, pz, 0.14, 0.17, 0.14, 8, 12, [1.0, 0.54, 0.24], [0.12, 0, 4], 7);
        mbM.addCylinder(px + 0.42, 1.38, 1.43, pz, 0.10, 0.06, 8, [0.22, 0.16, 0.14], [0.5, 0, 0]);
      }
      // Weeping willow tree overhanging hero island 0!
      const wi = spots[0];
      mbM.addCylinder(wi.x - 0.3, 0.2, 2.2, wi.z - 0.2, 0.26, 0.15, 10, [0.42, 0.30, 0.20], [0.80, 0, 0], 7);
      mbM.addSmoothSphere(wi.x - 0.1, 2.45, wi.z - 0.1, 1.55, 0.88, 1.45, 10, 14, [0.34, 0.62, 0.30], [0.74, 0.35, 2], 5, null, 2.6);
      for (let v = 0; v < 10; v++) {
        const a = (v / 10) * Math.PI * 2;
        const vx = wi.x - 0.1 + Math.cos(a) * 1.15, vz = wi.z - 0.1 + Math.sin(a) * 1.05;
        mbM.addCylinder(vx, 0.38, 2.05, vz, 0.022, 0.032, 6, [0.44, 0.70, 0.32], [0.78, 0.85, 2]);
      }
    } else if (style === 'stream') {
      // 浙皖清溪山涧: Overhanging gnarled Huizhou autumn red-maple trees (Tile 5 foliage!) + mossy sunken logs!
      for (let i = 0; i < Math.min(8, spots.length); i++) {
        const isl = spots[i];
        mbM.addCylinder(isl.x, 0.25, 1.95, isl.z, 0.22, 0.12, 10, [0.38, 0.26, 0.18], [0.82, 0, 0], 7);
        const leafC = i % 2 === 0 ? [0.88, 0.30, 0.18] : [0.94, 0.56, 0.18];
        mbM.addSmoothSphere(isl.x + 0.15, 2.15, isl.z, 1.35, 0.78, 1.25, 10, 14, leafC, [0.72, 0.3, 2], 5, null, 2.8);
        mbM.addSmoothSphere(isl.x - 0.65, 1.80, isl.z + 0.45, 0.85, 0.56, 0.80, 8, 12, [0.95, 0.46, 0.18], [0.72, 0.35, 2], 5, null, 2.4);
      }
      // Sunken mossy driftwood logs in crystal creek
      for (const [lx, lz] of [[-3.8, 2.2], [4.2, 2.6], [-2.5, -5.2]]) {
        mbM.addBox(lx, 0.08, lz, 2.4, 0.22, 0.24, [0.42, 0.30, 0.20], [0.82, 0, 0], 7);
        mbM.addSmoothSphere(lx + 0.4, 0.20, lz, 0.38, 0.12, 0.22, 6, 8, [0.30, 0.56, 0.24], [0.78, 0, 0], 5);
      }
    } else if (style === 'river') {
      // 长江烟波大江: Tall red-and-white Yangtze navigation channel beacon towers with glowing harbor lamp + weathered jetty pilings!
      const beacons = [[-5.9, -1.8], [6.2, -1.4], [-10.5, 6.2], [11.0, -7.0]];
      for (let i = 0; i < beacons.length; i++) {
        const [bx, bz] = beacons[i];
        for (let seg = 0; seg < 4; seg++) {
          const col = seg % 2 === 0 ? [0.88, 0.26, 0.20] : [0.95, 0.94, 0.90];
          mbM.addCylinder(bx, -0.6 + seg * 0.68, 0.08 + seg * 0.68, bz, 0.26 - seg * 0.04, 0.22 - seg * 0.04, 10, col, [0.52, 0, 0], 7);
        }
        mbM.addSmoothSphere(bx, 2.30, bz, 0.16, 0.16, 0.16, 8, 10, i % 2 === 0 ? [1.0, 0.78, 0.28] : [0.38, 0.96, 0.68], [0.10, 0, 4]);
      }
    } else if (style === 'alpine') {
      // 北国冷湖松林: Multi-tiered lush textured northern spruce & snow-frosted cedar trees + bleached pine driftwood!
      for (let i = 0; i < Math.min(10, spots.length); i++) {
        const isl = spots[i];
        const trees = i < 4 ? 2 : 1;
        for (let ti = 0; ti < trees; ti++) {
          const tx = isl.x + (ti - 0.35) * 0.82, tz = isl.z + (ti * 0.5 - 0.22) * 0.70;
          const th = 2.2 + rng() * 1.25;
          mbM.addCylinder(tx, 0.1, 0.35 + th * 0.40, tz, 0.16, 0.09, 8, [0.38, 0.25, 0.16], [0.84, 0, 0], 7);
          for (let tier = 0; tier < 4; tier++) {
            const y0 = 0.42 + th * (0.18 + tier * 0.20), y1 = y0 + th * 0.34;
            const r0 = (1.06 - tier * 0.21) * (0.85 + rng() * 0.22);
            const col = tier === 3 ? [0.28, 0.50, 0.38] : tier === 0 ? [0.14, 0.30, 0.24] : [0.19, 0.40, 0.30];
            mbM.addCylinder(tx, y0, y1, tz, r0, 0.06, 12, col, [0.76, 0.15, 2], 5);
          }
        }
      }
    } else if (style === 'karst') {
      // 西南喀斯特秘潭: Iconic sculpted fluted Guilin karst limestone pinnacles crowned with Ghibli jade foliage & hanging emerald vines!
      for (let i = 0; i < Math.min(9, spots.length); i++) {
        const isl = spots[i];
        const ph = 2.0 + rng() * 1.5;
        mbM.addCylinder(isl.x, -0.3, ph, isl.z, isl.rx * 0.62, isl.rx * 0.24, 14, [0.74, 0.72, 0.65], [0.76, 0, 0], 1);
        mbM.addSmoothSphere(isl.x, ph + 0.12, isl.z, isl.rx * 0.48, 0.42, isl.rz * 0.46, 8, 12, [0.26, 0.56, 0.32], [0.74, 0, 0], 5, null, 2.4);
        // Secondary twin karst needle peak!
        if (i < 5) {
          mbM.addCylinder(isl.x + 0.85, -0.3, ph * 0.68, isl.z - 0.55, isl.rx * 0.38, isl.rx * 0.14, 12, [0.68, 0.68, 0.60], [0.78, 0, 0], 1);
          mbM.addSmoothSphere(isl.x + 0.85, ph * 0.70, isl.z - 0.55, isl.rx * 0.26, 0.24, isl.rz * 0.26, 6, 10, [0.30, 0.58, 0.34], [0.74, 0, 0], 5);
        }
        // Hanging green karst vines
        for (let v = 0; v < 4; v++) {
          const a = (v / 4) * Math.PI * 2 + i;
          mbM.addCylinder(isl.x + Math.cos(a) * isl.rx * 0.36, 0.3, ph, isl.z + Math.sin(a) * isl.rz * 0.36, 0.022, 0.025, 5, [0.28, 0.56, 0.28], [0.8, 0.7, 2]);
        }
      }
    } else if (style === 'tropic') {
      // 岭南榕溪暖水: Ancient gnarled banyan trees with lush multi-lobe painted foliage canopy (Tile 5!) + hanging aerial root curtains over Danxia red rock!
      for (let i = 0; i < Math.min(8, spots.length); i++) {
        const isl = spots[i];
        mbM.addCylinder(isl.x, 0.15, 1.85, isl.z, 0.34, 0.20, 12, [0.40, 0.28, 0.20], [0.82, 0, 0], 7);
        mbM.addSmoothSphere(isl.x, 2.15, isl.z, 1.55, 0.76, 1.48, 10, 14, [0.22, 0.50, 0.24], [0.74, 0.25, 2], 5, null, 2.8);
        mbM.addSmoothSphere(isl.x + 0.72, 1.92, isl.z + 0.36, 0.92, 0.58, 0.88, 8, 12, [0.28, 0.56, 0.26], [0.74, 0.3, 2], 5, null, 2.2);
        mbM.addSmoothSphere(isl.x - 0.68, 1.98, isl.z - 0.32, 0.88, 0.54, 0.86, 8, 12, [0.26, 0.54, 0.25], [0.74, 0.3, 2], 5, null, 2.2);
        for (let r = 0; r < 7; r++) {
          const a = (r / 7) * Math.PI * 2;
          mbM.addCylinder(isl.x + Math.cos(a) * 0.95, -0.15, 1.82, isl.z + Math.sin(a) * 0.90, 0.030, 0.042, 6, [0.42, 0.30, 0.20], [0.84, 0.35, 2], 7);
        }
      }
    } else if (style === 'plateau') {
      // 青藏高原圣湖: Carved Tibetan mani-stone cairns + catenary 5-color fluttering prayer flag garlands!
      const flagCols = [[0.20, 0.54, 0.92], [0.97, 0.97, 0.95], [0.90, 0.26, 0.22], [0.22, 0.70, 0.38], [0.98, 0.80, 0.20]];
      for (let i = 0; i < Math.min(8, spots.length); i++) {
        const isl = spots[i];
        // Stacked smooth mani-stone cairn
        for (let st = 0; st < 5; st++) {
          const sr = 0.48 - st * 0.085;
          mbM.addSmoothSphere(isl.x, 0.40 + st * 0.18, isl.z, sr * 1.24, 0.125, sr, 7, 10, st % 2 === 0 ? [0.84, 0.83, 0.79] : [0.70, 0.69, 0.66], [0.78, 0, 0], 1);
        }
        // Two wooden prayer-flag poles with catenary string of 7 fluttering linen flags (Tile 7)!
        const p1x = isl.x - 0.55, p1z = isl.z - 0.35, p2x = isl.x + 1.05, p2z = isl.z + 0.38;
        mbM.addCylinder(p1x, 0.1, 2.48, p1z, 0.04, 0.026, 8, [0.48, 0.32, 0.20], [0.76, 0, 0], 7);
        mbM.addCylinder(p2x, 0.1, 1.98, p2z, 0.036, 0.024, 8, [0.48, 0.32, 0.20], [0.76, 0, 0], 7);
        for (let fi = 0; fi < 7; fi++) {
          const u = (fi + 0.5) / 7;
          const fx = lerp(p1x, p2x, u), fz = lerp(p1z, p2z, u);
          const fy = lerp(2.34, 1.88, u) - Math.sin(u * Math.PI) * 0.24;
          mbM.addBox(fx, fy, fz, 0.21, 0.25, 0.022, flagCols[fi % 5], [0.64, 0.85, 2], 7);
        }
      }
    } else if (style === 'yellowriver') {
      // 黄河古渡沙洲: Weathered ancient ferry timber jetty deck + hemp-wrapped heavy mooring bollards!
      const ptsYR = [[-5.7, -1.7], [5.9, -1.3], [-9.0, 5.2], [8.8, -6.4]];
      for (const [bx, bz] of ptsYR) {
        // Golden sandbar crown + timber plank jetty
        mbM.addCylinder(bx, -0.3, 0.22, bz, 1.75, 1.42, 14, [0.84, 0.72, 0.42], [0.88, 0, 0], 2);
        mbM.addBox(bx, 0.30, bz, 1.55, 0.12, 1.05, [0.58, 0.40, 0.24], [0.74, 0, 0], 0, 2);
        for (let k = -1; k <= 1; k++) {
          mbM.addCylinder(bx + k * 0.46, -0.4, 1.24 + (k === 0 ? 0.22 : 0), bz + (k % 2) * 0.18, 0.13, 0.115, 10, [0.44, 0.30, 0.19], [0.80, 0, 0], 7);
          mbM.addCylinder(bx + k * 0.46, 0.84, 0.98, bz + (k % 2) * 0.18, 0.135, 0.135, 10, [0.86, 0.76, 0.52], [0.86, 0, 0], 4);
        }
      }
    } else if (style === 'marsh') {
      // 洞庭芦苇云泽: Authentic traditional Dongting bamboo fish-weir fences (竹簖) standing clearly in open shallows + arched reed blinds!
      const weirs = [[-3.8, -3.2, 0.32], [4.2, -2.8, -0.36], [-8.8, 4.8, 0.7], [8.9, -5.6, -0.6]];
      for (const [wx, wz, yaw] of weirs) {
        const ca = Math.cos(yaw), sa = Math.sin(yaw);
        for (let k = -2; k <= 2; k++) {
          mbM.addCylinder(wx + ca * k * 0.56, -0.6, 1.56 + (k % 2) * 0.16, wz + sa * k * 0.56, 0.062, 0.048, 8, [0.76, 0.68, 0.36], [0.58, 0, 0], 7);
        }
        for (const hy of [0.58, 1.12]) {
          mbM.addBox(wx, hy, wz, 2.55, 0.062, 0.065, [0.80, 0.72, 0.40], [0.58, 0, 0], 7);
        }
        // Subtle woven bamboo net slats between poles
        for (let n = -3; n <= 3; n++) {
          mbM.addCylinder(wx + ca * n * 0.32, 0.0, 1.12, wz + sa * n * 0.32, 0.018, 0.018, 5, [0.68, 0.60, 0.32], [0.7, 0, 0]);
        }
      }
    }
    landmarkMesh = mbM.build();

    // 4. Biome-Specific Ambient Floating Particles (fireflies, cherry/maple leaves, reed fluff, alpine mist, sun motes!)
    const moteCols = {
      lotus: [1.0, 0.92, 0.52], stream: [0.98, 0.46, 0.22], river: [0.86, 0.94, 0.98],
      alpine: [0.86, 0.95, 1.0], karst: [0.88, 1.0, 0.78], tropic: [1.0, 0.88, 0.36],
      plateau: [0.94, 0.98, 1.0], yellowriver: [1.0, 0.86, 0.48], marsh: [0.98, 0.98, 0.94],
    };
    const mc = moteCols[style] || [1.0, 0.9, 0.46];
    for (let i = 0; i < 42; i++) {
      ambientMotes.push({
        bx: (rng() - 0.5) * W * 0.72, by: 0.45 + rng() * 1.95, bz: (rng() - 0.5) * H * 0.72,
        ph: rng() * Math.PI * 2, sp: 0.55 + rng() * 0.95, col: mc,
        dayShow: style === 'stream' || style === 'marsh' || style === 'plateau' || style === 'yellowriver' || style === 'alpine',
      });
    }

    // 5. Vibrant Visible Swimming Fish Schools (true biome species + Slackwater koi/golden shimmer!)
    const mapBit = 1 << activeMap.idx;
    const visPool = SPECIES.filter(s => (s.maps & mapBit) !== 0 && s.vis >= 0.45);
    const pool = visPool.length ? visPool : SPECIES.filter(s => (s.maps & mapBit) !== 0);
    for (let i = 0; i < 28; i++) {
      const sp = pool[Math.floor(rng() * pool.length)];
      const a = rng() * Math.PI * 2, dist = 2.4 + rng() * (Math.min(W, H) * 0.34);
      const x = Math.cos(a) * dist, z = Math.sin(a) * dist;
      const sc = clamp(0.32 + (sp.cm[0] / 72) * 0.62 + rng() * 0.24, 0.30, 1.12);
      const baseRgb = hexToRgb01(sp.c[0]);
      // Subtle warm golden-vermilion koi glints in sunlit lotus/tropic ponds (Slackwater vitality!)
      const warmKoi = (style === 'lotus' || style === 'tropic' || style === 'stream') && i % 4 === 0;
      const rgb = warmKoi ? [0.96, 0.46, 0.18] : baseRgb;
      swimFish.push({
        sp, x, z, y: -0.34 - rng() * 0.48,
        homeX: x, homeZ: z, yaw: rng() * Math.PI * 2, targetYaw: rng() * Math.PI * 2,
        speed: 0.42 + rng() * 0.68, turnTimer: 1 + rng() * 3.5, phase: rng() * Math.PI * 2,
        scale: sc, rgb, curious: false,
      });
    }
  }

  // ===================== LIGHTING PALETTES (SLACKWATER GOLDEN-HOUR WARMTH!) =====================
  const BASE_LIGHT = {
    day:   { sunDir: [0.56, 0.78, -0.36], sunCol: [1.38, 1.24, 1.00], skyCol: [0.52, 0.72, 0.84], groundCol: [0.22, 0.32, 0.26], waterSpec: [1.32, 1.20, 0.92], caustics: 1.22, lantern: 0.65, specBoost: 1.08, fireflies: 0.0, bloom: 0.34, grade: [1.03, 1.01, 0.98] },
    dusk:  { sunDir: [0.78, 0.32, -0.52], sunCol: [1.62, 0.84, 0.42], skyCol: [0.46, 0.34, 0.48], groundCol: [0.18, 0.14, 0.18], waterSpec: [1.65, 1.02, 0.46], caustics: 0.68, lantern: 3.60, specBoost: 1.48, fireflies: 0.78, bloom: 0.56, grade: [1.08, 0.98, 0.90] },
    night: { sunDir: [0.40, 0.72, -0.57], sunCol: [0.40, 0.56, 0.92], skyCol: [0.06, 0.11, 0.23], groundCol: [0.02, 0.04, 0.09], waterSpec: [0.46, 0.66, 1.04], caustics: 0.18, lantern: 5.20, specBoost: 0.68, fireflies: 1.0, bloom: 0.72, grade: [0.96, 0.99, 1.06] },
  };
  const curLight = {
    sunDir: [...BASE_LIGHT.day.sunDir], sunCol: [...BASE_LIGHT.day.sunCol], skyCol: [...BASE_LIGHT.day.skyCol], groundCol: [...BASE_LIGHT.day.groundCol],
    waterDeep: [...MAPS[0].waterTint.dayDeep], waterShallow: [...MAPS[0].waterTint.dayShallow], waterSpec: [...BASE_LIGHT.day.waterSpec],
    caustics: 1.22, lantern: 0.65, specBoost: 1.08, fireflies: 0, bloom: 0.34, grade: [1.03, 1.01, 0.98],
  };

  const cam = { tx: 0, ty: 0, tz: 0, px: 0, py: 11.4, pz: 8.8, fov: 35, view: M4.create(), proj: M4.create(), vp: M4.create(), invVp: M4.create() };
  const tmpM = M4.create(), boatM = M4.create(), childM = M4.create(), lightV = M4.create(), lightP = M4.create(), lightVP = M4.create(), idM = M4.create();
  const rippleUniform = new Float32Array(24 * 4);
  let dpr = 1;

  function screenToWater(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = 1 - ((clientY - rect.top) / rect.height) * 2;
    const pNear = M4.transformPoint(cam.invVp, nx, ny, -1), pFar = M4.transformPoint(cam.invVp, nx, ny, 1);
    const dy = pFar[1] - pNear[1];
    if (Math.abs(dy) < 1e-5) return null;
    const t = -pNear[1] / dy;
    if (t < 0) return null;
    return { x: pNear[0] + (pFar[0] - pNear[0]) * t, z: pNear[2] + (pFar[2] - pNear[2]) * t };
  }

  // ===================== 26-SEGMENT NONLINEAR CANTILEVER FIGHTING ROD & SINGING LINE =====================
  function updateRodAndLine(boat, fishState, boatMat, halfFoldFocus = false, t = 0) {
    const handW = M4.transformPoint(boatMat, 0.22, 0.50, 0.14);
    const isFighting = fishState.mode === 'fighting' || fishState.mode === 'netting';
    const aimYaw = fishState.mode !== 'idle' ? fishState.castDirYaw : boat.yaw;
    const dirX = Math.sin(aimYaw), dirZ = Math.cos(aimYaw), sideX = dirZ, sideZ = -dirX;
    const showRod = boat.oarDeploy < 0.72 || fishState.mode !== 'idle';
    const rodLen = showRod ? (isFighting ? 2.65 : 2.35) * (1 - boat.oarDeploy * 0.45) : 0;
    const mb = new MeshBuilder();

    if (rodLen > 0.2) {
      const segs = 24, pts = [];
      const tension = isFighting ? clamp(fishState.tension, 0.18, 1.15) : 0;
      const bend = isFighting ? (0.48 + tension * 1.12) : fishState.rodBend;
      // Lateral pull toward surging fish + rapid high-tension elastic rod-tip shudder!
      const surgeSide = isFighting ? fishState.runDir * (0.42 + tension * 0.58) : 0;
      const shudder = isFighting ? Math.sin(t * 42) * tension * tension * 0.085 : 0;
      const heave = isFighting ? Math.sin(t * 9.5) * tension * 0.14 : 0;

      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const u2 = u * u, u3 = u2 * u;
        // Dramatic nonlinear cantilever C-curve arc: rod butt lifts high, mid-shaft bows strongly, tip arcs down toward water!
        const lift = isFighting ? 1.52 : 1.08;
        const archDrop = (bend * 1.38 + heave) * u3 + bend * 0.34 * u2;
        const forward = u * rodLen * (1.0 - bend * 0.18 * u2);
        const lat = (surgeSide + shudder) * u3;
        pts.push([
          handW[0] + dirX * forward + sideX * lat,
          handW[1] + u * lift - archDrop,
          handW[2] + dirZ * forward + sideZ * lat,
        ]);
      }

      for (let i = 0; i < segs; i++) {
        const a = pts[i], b = pts[i+1];
        const r = lerp(0.030, 0.008, i / segs);
        // Cork grip at butt, dark bamboo node rings every 4 segments, golden-amber varnished bamboo shaft!
        const col = i < 2 ? [0.78, 0.62, 0.40] : (i % 4 === 0 ? [0.34, 0.20, 0.10] : [0.84, 0.66, 0.34]);
        mb.addQuad([a[0]-sideX*r, a[1]-r*0.5, a[2]-sideZ*r], [a[0]+sideX*r, a[1]+r*0.5, a[2]+sideZ*r], [b[0]+sideX*r, b[1]+r*0.5, b[2]+sideZ*r], [b[0]-sideX*r, b[1]-r*0.5, b[2]-sideZ*r], col, [0.32, 0, 0]);
        mb.addQuad([a[0], a[1]+r, a[2]], [a[0], a[1]-r, a[2]], [b[0], b[1]-r, b[2]], [b[0], b[1]+r, b[2]], col, [0.32, 0, 0]);
      }

      if (fishState.mode !== 'idle' && fishState.mode !== 'caught') {
        const tipW = pts[segs];
        const endP = isFighting
          ? [fishState.fightX, Math.max(-0.08, fishState.fightY + 0.06), fishState.fightZ]
          : [fishState.bobX, Math.min(0.02, fishState.bobY + 0.02), fishState.bobZ];
        const lSegs = 14, lPts = [];
        const isFloatMode = fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite';
        const slack = isFloatMode ? 0.26 : isFighting ? Math.max(0.0, (1.0 - tension) * 0.10) : 0.04;
        // High-frequency singing line vibration when tension > 55%!
        const lineVib = isFighting && tension > 0.55 ? Math.sin(t * 78) * (tension - 0.50) * 0.024 : 0;
        for (let i = 0; i <= lSegs; i++) {
          const u = i / lSegs;
          const vib = Math.sin(u * Math.PI) * lineVib;
          lPts.push([
            lerp(tipW[0], endP[0], u) + sideX * vib,
            lerp(tipW[1], endP[1], u) - Math.sin(u * Math.PI) * slack,
            lerp(tipW[2], endP[2], u) + sideZ * vib,
          ]);
        }
        const lw = (fishState.lineThickness || 0.011) * (halfFoldFocus ? 0.36 : 0.85) * (isFighting && tension > 0.72 ? 1.25 : 1.0);
        // Line gleams warm gold-crimson when singing under extreme fight strain!
        const lCol = isFighting && tension > 0.76 ? [1.0, 0.44, 0.28] : isFighting && tension > 0.52 ? [1.0, 0.88, 0.56] : [0.96, 0.96, 0.94];
        for (let i = 0; i < lSegs; i++) {
          const a = lPts[i], b = lPts[i+1];
          mb.addQuad([a[0]-sideX*lw, a[1], a[2]-sideZ*lw], [a[0]+sideX*lw, a[1], a[2]+sideZ*lw], [b[0]+sideX*lw, b[1], b[2]+sideZ*lw], [b[0]-sideX*lw, b[1], b[2]-sideZ*lw], lCol, [0.1, 0, 4]);
        }
      }
    }
    const arr = new Float32Array(mb.data);
    gl.bindBuffer(gl.ARRAY_BUFFER, rodLineMesh.vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr);
    rodLineMesh.count = arr.length / 15;
  }

  function drawMeshShadow(mesh, model, anim = [0,0,0,0]) {
    gl.uniformMatrix4fv(uSh.uModel, false, model); gl.uniform4fv(uSh.uAnim, anim);
    gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }
  function drawMeshSolid(mesh, model, tint = [1,1,1], anim = [0,0,0,0], glow = 0) {
    gl.uniformMatrix4fv(uSo.uModel, false, model); gl.uniform3fv(uSo.uTint, tint);
    gl.uniform4fv(uSo.uAnim, anim); gl.uniform1f(uSo.uGlow, glow);
    gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  // ===================== MAIN RENDER FRAME (WITH BLOOM POST-PROCESSING!) =====================
  function render(state) {
    const { dt, t, phase, boat, duck, fishState, ripples, splashes, halfFoldFocus } = state;
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.floor(rect.width * dpr)), h = Math.max(2, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ensurePostFbos(w, h);

    // Smooth lighting & biome water optics blend
    const bp = BASE_LIGHT[phase] || BASE_LIGHT.day;
    const wt = activeMap.waterTint;
    const tDeep = phase === 'day' ? wt.dayDeep : phase === 'dusk' ? wt.duskDeep : wt.nightDeep;
    const tShal = phase === 'day' ? wt.dayShallow : phase === 'dusk' ? wt.duskShallow : wt.nightShallow;
    const bl = 1 - Math.exp(-dt * 2.6);
    for (let i = 0; i < 3; i++) {
      curLight.sunDir[i] = lerp(curLight.sunDir[i], bp.sunDir[i], bl);
      curLight.sunCol[i] = lerp(curLight.sunCol[i], bp.sunCol[i], bl);
      curLight.skyCol[i] = lerp(curLight.skyCol[i], bp.skyCol[i], bl);
      curLight.groundCol[i] = lerp(curLight.groundCol[i], bp.groundCol[i], bl);
      curLight.waterSpec[i] = lerp(curLight.waterSpec[i], bp.waterSpec[i], bl);
      curLight.waterDeep[i] = lerp(curLight.waterDeep[i], tDeep[i], bl);
      curLight.waterShallow[i] = lerp(curLight.waterShallow[i], tShal[i], bl);
      curLight.grade[i] = lerp(curLight.grade[i], bp.grade[i], bl);
    }
    curLight.caustics = lerp(curLight.caustics, bp.caustics, bl);
    curLight.lantern = lerp(curLight.lantern, bp.lantern, bl);
    curLight.specBoost = lerp(curLight.specBoost, bp.specBoost, bl);
    curLight.fireflies = lerp(curLight.fireflies, bp.fireflies, bl);
    curLight.bloom = lerp(curLight.bloom, bp.bloom, bl);

    // Camera: Sail Diorama vs Half-Fold 7-目 Float Focus vs Dramatic Rod-Bend Fighting Framing!
    const camF = 1 - Math.exp(-dt * 5.0);
    if (halfFoldFocus) {
      const isFight = fishState.mode === 'fighting' || fishState.mode === 'netting';
      const dirX = Math.sin(fishState.mode !== 'idle' ? fishState.castDirYaw : boat.yaw);
      const dirZ = Math.cos(fishState.mode !== 'idle' ? fishState.castDirYaw : boat.yaw);
      if (isFight) {
        // Dynamic fighting camera frames BOTH deeply bent rod + straining boat AND surging thrashing fish!
        const fx = lerp(boat.x + dirX * 1.6, fishState.fightX, 0.48);
        const fz = lerp(boat.z + dirZ * 1.6, fishState.fightZ, 0.48);
        const shake = fishState.tension > 0.68 ? (fishState.tension - 0.65) * 0.14 : 0;
        cam.tx = lerp(cam.tx, fx + Math.sin(t * 47) * shake, camF);
        cam.ty = lerp(cam.ty, 0.34, camF);
        cam.tz = lerp(cam.tz, fz + Math.cos(t * 53) * shake, camF);
        cam.px = lerp(cam.px, boat.x - dirX * 1.6 + dirZ * 3.85, camF);
        cam.py = lerp(cam.py, 2.35, camF);
        cam.pz = lerp(cam.pz, boat.z - dirZ * 1.6 - dirX * 3.85, camF);
        cam.fov = lerp(cam.fov, 38 + fishState.tension * 4, camF);
      } else {
        const fx = fishState.mode !== 'idle' ? fishState.bobX : boat.x + Math.sin(boat.yaw) * 3.8;
        const fz = fishState.mode !== 'idle' ? fishState.bobZ : boat.z + Math.cos(boat.yaw) * 3.8;
        cam.tx = lerp(cam.tx, fx, camF);
        cam.ty = lerp(cam.ty, 0.22, camF);
        cam.tz = lerp(cam.tz, fz, camF);
        cam.px = lerp(cam.px, fx - dirX * 3.25 + dirZ * 1.55, camF);
        cam.py = lerp(cam.py, 1.44, camF);
        cam.pz = lerp(cam.pz, fz - dirZ * 3.25 - dirX * 1.55, camF);
        cam.fov = lerp(cam.fov, 30, camF);
      }
    } else {
      const lookX = boat.x + boat.vx * 0.55, lookZ = boat.z + boat.vz * 0.55;
      cam.tx = lerp(cam.tx, lookX, camF);
      cam.ty = lerp(cam.ty, 0.0, camF);
      cam.tz = lerp(cam.tz, lookZ, camF);
      cam.px = lerp(cam.px, cam.tx, camF);
      cam.py = lerp(cam.py, 11.4, camF);
      cam.pz = lerp(cam.pz, cam.tz + 8.8, camF);
      cam.fov = lerp(cam.fov, 35, camF);
    }

    M4.perspective(cam.proj, (cam.fov * Math.PI) / 180, w / Math.max(1, h), 0.35, 95);
    M4.lookAt(cam.view, [cam.px, cam.py, cam.pz], [cam.tx, cam.ty, cam.tz], [0, 1, 0]);
    M4.mul(cam.vp, cam.proj, cam.view);
    M4.invert(cam.invVp, cam.vp);

    // Update visible swimming fish AI
    const hw = activeMap.worldW * 0.44, hh = activeMap.worldH * 0.44;
    for (const f of swimFish) {
      let spd = f.speed;
      if (f.curious && (fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite')) {
        const tx = fishState.bobX - f.x, tz = fishState.bobZ - f.z;
        f.targetYaw = Math.atan2(tx, tz);
        spd = Math.hypot(tx, tz) > 0.45 ? 1.55 : 0.22;
      } else {
        f.turnTimer -= dt;
        if (f.turnTimer <= 0) {
          f.turnTimer = 2.0 + Math.random() * 3.6;
          f.targetYaw = Math.hypot(f.x - f.homeX, f.z - f.homeZ) > 9.5
            ? Math.atan2(f.homeX - f.x, f.homeZ - f.z) + (Math.random() - 0.5) * 0.9
            : f.yaw + (Math.random() - 0.5) * 1.6;
        }
      }
      f.yaw += angleDiff(f.yaw, f.targetYaw) * dt * 2.2;
      f.x = clamp(f.x + Math.sin(f.yaw) * spd * dt, -hw, hw);
      f.z = clamp(f.z + Math.cos(f.yaw) * spd * dt, -hh, hh);
      const minY = bedHeightForMap(activeMap, f.x, f.z) + 0.28;
      f.y = clamp(f.y, Math.min(minY, -0.32), -0.24);
    }

    // Hero transforms (boat rocks subtly with fighting strain!)
    const fightRock = fishState.mode === 'fighting' ? Math.sin(t * 8) * fishState.tension * 0.055 : 0;
    M4.trs(boatM, boat.x, boat.bobY, boat.z, boat.pitch + fightRock * 0.5, boat.yaw, boat.roll + fightRock, 1, 1, 1);
    const lanternW = M4.transformPoint(boatM, 0, 0.76, 1.62);
    const oarMats = [-1, 1].map(side => {
      const ph = boat.oarPhase + (side === 1 ? 0 : boat.oarSideBias * 0.45);
      const yaw = lerp(side * 1.46, side * Math.sin(ph) * 0.56, boat.oarDeploy);
      const roll = lerp(side * -0.04, side * (Math.cos(ph) * 0.24 - 0.16), boat.oarDeploy);
      const loc = M4.create();
      if (side === 1) M4.trs(loc, 0.72, 0.40, 0.06, 0, yaw, roll, 1, 1, 1);
      else M4.trs(loc, -0.72, 0.40, 0.06, 0, Math.PI + yaw, -roll, 1, 1, 1);
      const world = M4.create(); M4.mul(world, boatM, loc); return world;
    });

    const anglerYaw = fishState.mode !== 'idle' ? clamp(angleDiff(boat.yaw, fishState.castDirYaw), -1.1, 1.1) * 0.65 : 0;
    const anglerLean = fishState.mode === 'fighting' ? -0.18 * fishState.tension : boat.oarDeploy * Math.sin(boat.oarPhase) * 0.14;
    M4.trs(tmpM, 0, 0.06, -0.10, anglerLean, anglerYaw, fishState.mode === 'fighting' ? -fishState.runDir * 0.09 : 0, 1, 1, 1);
    const anglerM = M4.create(); M4.mul(anglerM, boatM, tmpM);

    const catPerk = fishState.mode === 'fighting' || fishState.mode === 'netting' ? 0.12 : 0;
    const catYaw = fishState.mode !== 'idle' ? clamp(angleDiff(boat.yaw, fishState.castDirYaw), -1.2, 1.2) : Math.sin(t * 0.6) * 0.18;
    M4.trs(tmpM, -0.16, 0.36 + catPerk, 0.94, -catPerk * 0.7, catYaw, 0, 1, 1, 1);
    const catM = M4.create(); M4.mul(catM, boatM, tmpM);

    // River Otter companion swims smoothly beside the boat!
    const otterM = M4.create();
    M4.trs(otterM, duck.x, Math.sin(t * 2.3 + duck.phase) * 0.025, duck.z, Math.sin(duck.phase) * 0.06, duck.yaw, Math.cos(duck.phase) * 0.08, 1.05, 1.05, 1.05);
    updateRodAndLine(boat, fishState, boatM, halfFoldFocus, t);

    const ld = curLight.sunDir, lLen = Math.hypot(ld[0], ld[1], ld[2]) || 1;
    const lx = ld[0]/lLen, ly = ld[1]/lLen, lz = ld[2]/lLen;
    M4.lookAt(lightV, [cam.tx + lx*22, ly*22, cam.tz + lz*22], [cam.tx, -0.5, cam.tz], [0, 1, 0]);
    M4.ortho(lightP, -18, 18, -18, 18, 2, 58);
    M4.mul(lightVP, lightP, lightV);

    // PASS 1: Shadow Map
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(shadowProg);
    gl.uniformMatrix4fv(uSh.uLightVP, false, lightVP); gl.uniform1f(uSh.uTime, t);
    drawMeshShadow(worldMesh, idM); drawMeshShadow(floraMesh, idM);
    if (liliesMesh.count > 0) drawMeshShadow(liliesMesh, idM);
    if (landmarkMesh) drawMeshShadow(landmarkMesh, idM);
    drawMeshShadow(boatMesh, boatM); drawMeshShadow(anglerMesh, anglerM); drawMeshShadow(catMesh, catM);
    drawMeshShadow(oarMesh, oarMats[0]); drawMeshShadow(oarMesh, oarMats[1]); drawMeshShadow(otterMesh, otterM);
    for (const f of swimFish) {
      M4.trs(childM, f.x, f.y, f.z, 0, f.yaw, 0, f.scale, f.scale, f.scale);
      drawMeshShadow(fishMesh, childM, [5.5 + f.speed * 2.2, 0.11, f.phase, 0]);
    }

    // PASS 2: Underwater Solid World + 7-目 Waterline-Occluded Float -> Offscreen sceneFbo!
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
    gl.viewport(0, 0, w, h);
    gl.clearColor(curLight.waterDeep[0] * 0.45, curLight.waterDeep[1] * 0.45, curLight.waterDeep[2] * 0.45, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(solidProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, atlas.albedo);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, atlas.bump);
    gl.uniform1i(uSo.uShadowMap, 0); gl.uniform1i(uSo.uTexArr, 1); gl.uniform1i(uSo.uBumpArr, 2);
    gl.uniformMatrix4fv(uSo.uVP, false, cam.vp); gl.uniformMatrix4fv(uSo.uLightVP, false, lightVP);
    gl.uniform1f(uSo.uTime, t); gl.uniform3f(uSo.uCamPos, cam.px, cam.py, cam.pz); gl.uniform3f(uSo.uSunDir, lx, ly, lz);
    gl.uniform3fv(uSo.uSunCol, curLight.sunCol); gl.uniform3fv(uSo.uSkyCol, curLight.skyCol); gl.uniform3fv(uSo.uGroundCol, curLight.groundCol);
    gl.uniform3fv(uSo.uWaterDeep, curLight.waterDeep); gl.uniform3fv(uSo.uWaterShallow, curLight.waterShallow);
    gl.uniform3fv(uSo.uLanternPos, lanternW); gl.uniform1f(uSo.uLanternInt, curLight.lantern); gl.uniform1f(uSo.uCaustics, curLight.caustics);
    gl.uniform2f(uSo.uWorldSpan, activeMap.worldW, activeMap.worldH);

    drawMeshSolid(worldMesh, idM);
    drawMeshSolid(floraMesh, idM);
    for (const f of swimFish) {
      M4.trs(childM, f.x, f.y, f.z, 0, f.yaw, 0, f.scale, f.scale, f.scale);
      drawMeshSolid(fishMesh, childM, f.rgb, [5.5 + f.speed * 2.2, 0.11, f.phase, 0], 0);
    }
    if (fishState.mode === 'casting' || fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite') {
      const rx = (fishState.bobTiltX || 0) + Math.sin(t * 2.6) * 0.020;
      const rz = (fishState.bobTiltZ || 0) + Math.cos(t * 2.2) * 0.020;
      M4.trs(childM, fishState.bobX, fishState.bobY, fishState.bobZ, rx, 0, rz, 1, 1, 1);
      drawMeshSolid(bobberMesh, childM, [1, 1, 1], [0, 0, 0, 0], curLight.lantern > 1.2 ? 0.95 : 0.22);
    }

    // PASS 3: Translucent Glassy Water Surface (Hairline Ripples + Golden Sun-Glint Bokeh!)
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.useProgram(waterProg);
    gl.uniformMatrix4fv(uWa.uVP, false, cam.vp); gl.uniform2f(uWa.uCenter, cam.tx, cam.tz); gl.uniform1f(uWa.uTime, t);
    gl.uniform3f(uWa.uCamPos, cam.px, cam.py, cam.pz); gl.uniform3f(uWa.uSunDir, lx, ly, lz);
    gl.uniform3fv(uWa.uSunCol, curLight.sunCol); gl.uniform3fv(uWa.uSkyCol, curLight.skyCol);
    gl.uniform3fv(uWa.uWaterDeep, curLight.waterDeep); gl.uniform3fv(uWa.uWaterShallow, curLight.waterShallow);
    gl.uniform3fv(uWa.uWaterSpec, curLight.waterSpec); gl.uniform3fv(uWa.uLanternPos, lanternW);
    gl.uniform1f(uWa.uLanternInt, curLight.lantern); gl.uniform1f(uWa.uSpecBoost, curLight.specBoost);
    const flowSpd = activeMap.floraStyle === 'river' || activeMap.floraStyle === 'yellowriver' ? 0.65 : activeMap.floraStyle === 'stream' ? 0.52 : 0.14;
    gl.uniform1f(uWa.uFlowSpeed, flowSpd);
    gl.uniform4f(uWa.uBoat, boat.x, boat.z, Math.cos(boat.yaw), Math.sin(boat.yaw));
    gl.uniform4f(uWa.uRange, 2.2, 7.4, fishState.rangeRingAlpha, fishState.rangeRingPulse);
    gl.uniform4f(uWa.uAim, fishState.aimX, fishState.aimZ, fishState.aimActive ? 0.92 : 0.0, 0.0);
    const rCount = Math.min(24, ripples.length);
    for (let i = 0; i < rCount; i++) {
      const rp = ripples[i];
      rippleUniform[i*4] = rp.x; rippleUniform[i*4+1] = rp.z; rippleUniform[i*4+2] = rp.age; rippleUniform[i*4+3] = rp.maxR;
    }
    gl.uniform4fv(uWa.uRipples, rippleUniform); gl.uniform1i(uWa.uRippleCount, rCount);
    gl.bindVertexArray(waterGrid.vao); gl.drawArrays(gl.TRIANGLES, 0, waterGrid.count);
    gl.depthMask(true);

    // PASS 4: Above-Water Hero Boat, Otter, Veined Lilies, Regional Landmarks, Fighting Rod & Breaching Fish!
    gl.disable(gl.BLEND); gl.useProgram(solidProg);
    if (liliesMesh.count > 0) drawMeshSolid(liliesMesh, idM);
    if (landmarkMesh) drawMeshSolid(landmarkMesh, idM);
    drawMeshSolid(boatMesh, boatM); drawMeshSolid(anglerMesh, anglerM); drawMeshSolid(catMesh, catM);
    drawMeshSolid(oarMesh, oarMats[0]); drawMeshSolid(oarMesh, oarMats[1]); drawMeshSolid(otterMesh, otterM);
    if (rodLineMesh.count > 0) drawMeshSolid(rodLineMesh, idM);

    if ((fishState.mode === 'fighting' || fishState.mode === 'netting') && fishState.activeSp) {
      const sp = fishState.activeSp;
      const sc = clamp(0.62 + (fishState.activeCm / 85) * 1.05, 0.56, 1.90);
      const thrash = fishState.mode === 'fighting' ? (16.0 + fishState.tension * 10.0) : 8.5;
      // Dramatic surfacing breach & roll when fish fights!
      const breach = fishState.mode === 'fighting' && fishState.runDir !== 0 ? Math.max(0, Math.sin(t * 7.5)) * 0.14 : 0;
      M4.trs(childM, fishState.fightX, fishState.fightY + breach, fishState.fightZ, -0.18 - breach * 0.8, fishState.fightYaw, Math.sin(t * 14) * 0.28, sc, sc, sc);
      drawMeshSolid(fishMesh, childM, hexToRgb01(sp.c[0]), [thrash, 0.22, 0, 0], 0);
    }

    // PASS 5: Additive Warm Lantern Halo, Biome Drifting Motes, Fireflies & Fighting Foam Splashes!
    let pCount = 0;
    const pushPart = (x, y, z, r, g, b, a, sz) => {
      if (pCount >= MAX_PARTICLES) return;
      const o = pCount * 8;
      partData[o]=x; partData[o+1]=y; partData[o+2]=z; partData[o+3]=r; partData[o+4]=g; partData[o+5]=b; partData[o+6]=a; partData[o+7]=sz;
      pCount++;
    };
    const ha = clamp(curLight.lantern * 0.12, 0.06, 0.42) * (0.94 + 0.06 * Math.sin(t * 4.5));
    pushPart(lanternW[0], lanternW[1], lanternW[2], 1.0, 0.64, 0.18, ha, 0.92 + curLight.lantern * 0.12);
    pushPart(lanternW[0], lanternW[1], lanternW[2], 1.0, 0.88, 0.48, ha * 0.78, 0.34);

    for (const m of ambientMotes) {
      const alpha = m.dayShow ? Math.max(0.32, curLight.fireflies * 0.85) : curLight.fireflies * 0.90;
      if (alpha < 0.05) continue;
      const pulse = 0.52 + 0.48 * Math.sin(t * 2.0 * m.sp + m.ph);
      pushPart(
        m.bx + Math.sin(t * 0.42 * m.sp + m.ph) * 1.35,
        m.by + Math.cos(t * 0.58 * m.sp + m.ph) * 0.30,
        m.bz + Math.cos(t * 0.38 * m.sp + m.ph * 1.4) * 1.35,
        m.col[0], m.col[1], m.col[2], alpha * pulse, 0.30 + pulse * 0.22
      );
    }
    for (const s of splashes) pushPart(s.x, s.y, s.z, 0.94, 0.98, 1.0, (1 - s.age / s.dur) * 0.92, s.size);

    if (pCount > 0) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
      gl.useProgram(partProg); gl.uniformMatrix4fv(uPa.uVP, false, cam.vp); gl.uniform1f(uPa.uDpr, dpr);
      gl.bindVertexArray(partVao); gl.bindBuffer(gl.ARRAY_BUFFER, partVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, partData.subarray(0, pCount * 8));
      gl.drawArrays(gl.POINTS, 0, pCount); gl.depthMask(true);
    }

    // PASS 6: Quarter-Res Separable Bloom + ACES Filmic Warm Post-Processing Composite!
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.bindVertexArray(emptyVao);
    gl.useProgram(bloomProg);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(uBl.uSrc, 0);

    // 6a: Extract bright highlights -> bloomFboA
    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFboA);
    gl.viewport(0, 0, bloomW, bloomH);
    gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.uniform2f(uBl.uTexel, 1 / w, 1 / h); gl.uniform1i(uBl.uPass, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 6b: Blur H -> bloomFboB
    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFboB);
    gl.bindTexture(gl.TEXTURE_2D, bloomTexA);
    gl.uniform2f(uBl.uTexel, 1.4 / bloomW, 1.4 / bloomH); gl.uniform1i(uBl.uPass, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 6c: Blur V -> bloomFboA
    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFboA);
    gl.bindTexture(gl.TEXTURE_2D, bloomTexB);
    gl.uniform1i(uBl.uPass, 2);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 6d: Composite onto screen with ACES filmic tone-mapping + warm painterly vignette!
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(postProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloomTexA);
    gl.uniform1i(uPo.uScene, 0); gl.uniform1i(uPo.uBloom, 1);
    gl.uniform1f(uPo.uBloomStr, curLight.bloom);
    gl.uniform3fv(uPo.uGrade, curLight.grade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function attractNearestVisibleFish(bx, bz) {
    let best = null, bestD = 9.0;
    for (const f of swimFish) {
      f.curious = false;
      const d = Math.hypot(f.x - bx, f.z - bz);
      if (d < bestD) { bestD = d; best = f; }
    }
    if (best) { best.curious = true; return best.sp; }
    return null;
  }
  function clearCuriousFish() { for (const f of swimFish) f.curious = false; }

  return {
    loadMap,
    getMap: () => activeMap,
    getColliders: () => colliders,
    waterDepthMeters,
    screenToWater,
    attractNearestVisibleFish,
    clearCuriousFish,
    render,
  };
}
