import * as THREE from "three";

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/** Soft radial contact shadow decal texture */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(26, 12, 22, 0.55)");
  g.addColorStop(0.55, "rgba(26, 12, 22, 0.22)");
  g.addColorStop(1, "rgba(26, 12, 22, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft glowing circular bokeh / spark / star texture */
export function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,244,230,0.75)");
  g.addColorStop(1, "rgba(255,244,230,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural cobblestone / park path CanvasTexture */
export function createStonePathTexture(
  baseHex: string,
  stoneHex: string,
  wet = false
): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 6;
  const rw = size / cols;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (rw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = ((r * 13 + col * 29) % 15) - 7;
      ctx.fillStyle = stoneHex;
      ctx.globalAlpha = 0.72 + shade * 0.025;
      ctx.beginPath();
      ctx.roundRect(col * rw + off + 4, r * rh + 4, rw - 8, rh - 8, 8);
      ctx.fill();
      if (wet && (r + col) % 3 === 0) {
        ctx.fillStyle = "rgba(220,235,255,0.14)";
        ctx.fillRect(col * rw + off + 10, r * rh + 10, rw - 24, rh * 0.35);
      }
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

/** Procedural wooden plank texture for bridges and docks */
export function createWoodPlankTexture(dark = false): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = dark ? "#4B302A" : "#8A5E48";
  ctx.fillRect(0, 0, size, size);

  const planks = 8;
  const ph = size / planks;
  for (let i = 0; i < planks; i++) {
    ctx.fillStyle = i % 2 === 0 ? (dark ? "#5A3B32" : "#996A52") : dark ? "#4E332C" : "#805540";
    ctx.fillRect(0, i * ph + 2, size, ph - 4);
    ctx.strokeStyle = dark ? "rgba(28,16,12,0.45)" : "rgba(62,38,28,0.28)";
    ctx.lineWidth = 2;
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      ctx.moveTo(0, i * ph + 10 + g * 8);
      ctx.bezierCurveTo(
        size * 0.3,
        i * ph + 6 + g * 8,
        size * 0.7,
        i * ph + 16 + g * 8,
        size,
        i * ph + 10 + g * 8
      );
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  return tex;
}

export interface SkyDomeOptions {
  /** Normalized direction pointing toward the sun (activates realistic sun disc, Mie scatter & sunlit clouds) */
  sunDir?: THREE.Vector3;
  sunIntensity?: number;
  sunColor?: string;
  /** Cloud coverage 0..1 */
  clouds?: number;
  cloudTint?: string;
  cloudShadow?: string;
  /** Milky Way band strength 0..1 for night skies */
  milkyWay?: number;
  /** Normalized direction pointing toward the moon (activates atmospheric silver-blue scatter halo) */
  moonGlowDir?: THREE.Vector3;
  moonGlowStrength?: number;
}

/** Realistic atmospheric sky dome shader (daytime Rayleigh/Mie sun + volumetric fBM clouds, night Milky Way + multi-color circular twinkling stars) */
export function createAnimeSkyDome(
  topColor: string,
  midColor: string,
  horizonColor: string,
  starsStrength = 0.0,
  options: SkyDomeOptions = {}
): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
  const geo = new THREE.SphereGeometry(95, 32, 20);
  const sunDir = options.sunDir
    ? options.sunDir.clone().normalize()
    : new THREE.Vector3(0.35, 0.25, -0.9).normalize();
  const moonGlowDir = options.moonGlowDir
    ? options.moonGlowDir.clone().normalize()
    : new THREE.Vector3(0.0, 0.28, -0.96).normalize();

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(topColor) },
      uMid: { value: new THREE.Color(midColor) },
      uHorizon: { value: new THREE.Color(horizonColor) },
      uStars: { value: starsStrength },
      uTime: { value: 0 },
      uSunDir: { value: sunDir },
      uSunIntensity: { value: options.sunIntensity ?? 0.0 },
      uSunColor: { value: new THREE.Color(options.sunColor ?? "#FFF2D2") },
      uClouds: { value: options.clouds ?? 0.0 },
      uCloudTint: { value: new THREE.Color(options.cloudTint ?? "#FFFFFF") },
      uCloudShadow: { value: new THREE.Color(options.cloudShadow ?? "#A6B5CF") },
      uMilkyWay: { value: options.milkyWay ?? 0.0 },
      uMoonGlowDir: { value: moonGlowDir },
      uMoonGlowStrength: { value: options.moonGlowStrength ?? 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform float uStars;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uSunIntensity;
      uniform vec3 uSunColor;
      uniform float uClouds;
      uniform vec3 uCloudTint;
      uniform vec3 uCloudShadow;
      uniform float uMilkyWay;
      uniform vec3 uMoonGlowDir;
      uniform float uMoonGlowStrength;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      vec3 hash33(vec3 p) {
        p = fract(p * vec3(0.1031, 0.1030, 0.0973));
        p += dot(p, p.yxz + 33.33);
        return fract((p.xxy + p.yxx) * p.zyx);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm3(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 3; i++) {
          v += a * noise2(p);
          p = rot * p * 2.08 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return v;
      }

      // Smooth circular pinpoint starfield layer (no square pixel artifacts!)
      vec3 starLayer(vec3 dir, float scale, float density, float brightness, float twinkleSpeed) {
        vec3 p = dir * scale;
        vec3 id = floor(p);
        vec3 gv = fract(p) - 0.5;
        vec3 rnd = hash33(id);
        if (rnd.x < density) return vec3(0.0);

        vec3 offset = (rnd - 0.5) * 0.58;
        float d = length(gv - offset);
        float size = mix(0.045, 0.115, pow(rnd.y, 2.4));
        float core = smoothstep(size, 0.0, d);
        float halo = smoothstep(size * 2.8, 0.0, d) * 0.28;

        // Realistic blackbody star colors (blue-white, pure white, pale gold, soft amber)
        vec3 col = mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.99, 0.96), smoothstep(0.0, 0.45, rnd.z));
        col = mix(col, vec3(1.0, 0.84, 0.64), smoothstep(0.72, 1.0, rnd.z));

        float tw = 0.72 + 0.28 * sin(uTime * twinkleSpeed + rnd.x * 92.0 + rnd.y * 47.0);
        return col * (core + halo) * tw * brightness;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Smooth atmospheric gradient from horizon to zenith
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.34, h));
        col = mix(col, uTop, smoothstep(0.26, 0.92, h));

        // Night sky: Milky Way galactic band + multi-scale twinkling stars
        if (uStars > 0.01 && h > 0.0) {
          float horizonFade = smoothstep(0.015, 0.26, h);

          if (uMilkyWay > 0.01) {
            vec3 mwNormal = normalize(vec3(0.46, 0.52, -0.72));
            float distPlane = abs(dot(dir, mwNormal));
            float band = exp(-distPlane * distPlane * 16.0);
            vec2 mwUv = vec2(atan(dir.x, dir.z) * 2.8, dir.y * 4.5);
            float nebula = fbm3(mwUv * 1.4 + vec2(2.3, -1.7));
            float dust = fbm3(mwUv * 3.1 + vec2(-4.1, 1.2));
            float coreGlow = exp(-pow(distPlane, 2.0) * 9.0) * smoothstep(0.32, 0.78, nebula);
            float lane = smoothstep(0.48, 0.76, dust) * 0.48;
            vec3 mwColor = mix(vec3(0.26, 0.34, 0.62), vec3(0.84, 0.75, 0.88), nebula);
            col += mwColor * band * (coreGlow * 0.42 + 0.10) * (1.0 - lane) * uMilkyWay * horizonFade;
          }

          vec3 stars = vec3(0.0);
          stars += starLayer(dir, 54.0, 0.955, 1.05, 1.9);
          stars += starLayer(dir, 118.0, 0.915, 0.62, 2.7);
          stars += starLayer(dir, 185.0, 0.90, 0.32, 3.1);
          col += stars * uStars * horizonFade;
        }

        // Moonlight atmospheric scatter glow on night skies
        if (uMoonGlowStrength > 0.01) {
          float moonDot = max(dot(dir, normalize(uMoonGlowDir)), 0.0);
          vec3 mGlow = vec3(0.56, 0.72, 1.0) * pow(moonDot, 6.0) * 0.24
                     + vec3(0.84, 0.90, 1.0) * pow(moonDot, 38.0) * 0.34;
          col += mGlow * uMoonGlowStrength;
        }

        // Daytime Rayleigh/Mie solar glow + crisp Sun disc
        if (uSunIntensity > 0.01) {
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float wideHaze = pow(sunDot, 4.5) * 0.34;
          float mieHalo = pow(sunDot, 26.0) * 0.55;
          float corona = pow(sunDot, 240.0) * 0.95;
          float disc = smoothstep(0.9982, 0.99945, sunDot) * 2.1;
          // Warm golden-peach horizon band near the sun azimuth
          float horWarmth = pow(1.0 - h, 3.8) * pow(sunDot, 1.8) * 0.36;
          col += uSunColor * (wideHaze + mieHalo + corona + disc) * uSunIntensity;
          col += mix(uSunColor, vec3(1.0, 0.72, 0.48), 0.45) * horWarmth * uSunIntensity;
        }

        // Soft drifting fBM clouds (lit warmly by sun during day, silver-blue by moon at night)
        if (uClouds > 0.01 && dir.y > -0.02) {
          vec2 cloudUv = dir.xz / max(dir.y + 0.16, 0.16);
          float drift = uTime * 0.014;
          float c1 = fbm3(cloudUv * 0.72 + vec2(drift, drift * 0.4));
          float c2 = fbm3(cloudUv * 1.48 + vec2(-drift * 0.65, drift * 0.32) + vec2(4.2, 8.7));
          float density = c1 * 0.68 + c2 * 0.32;
          float thresh = mix(0.68, 0.32, uClouds);
          float mask = smoothstep(thresh, thresh + 0.28, density);
          mask *= smoothstep(0.0, 0.22, dir.y);

          vec3 lightDir = uSunIntensity > 0.05 ? normalize(uSunDir) : normalize(uMoonGlowDir);
          float forwardLit = pow(max(dot(dir, lightDir), 0.0), 3.2);
          float rim = smoothstep(0.18, 0.75, fbm3(cloudUv * 0.72 + vec2(drift + 0.09, drift * 0.4 + 0.05)) - density + 0.48);

          vec3 cCol = mix(uCloudShadow, uCloudTint, smoothstep(thresh, thresh + 0.36, density) * 0.75 + rim * 0.25);
          if (uSunIntensity > 0.05) {
            cCol += uSunColor * forwardLit * (0.48 + 0.45 * (1.0 - mask)) * uSunIntensity;
          } else if (uMoonGlowStrength > 0.01) {
            cCol += vec3(0.75, 0.86, 1.0) * forwardLit * 0.42 * uMoonGlowStrength;
          }
          col = mix(col, cCol, mask * (uClouds > 0.6 ? 0.88 : 0.72));
        }

        // Tiny dithering to prevent dark gradient banding
        col += (hash21(gl_FragCoord.xy) - 0.5) * 0.006;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, material: mat };
}

/** Generate high-resolution procedural lunar albedo + subtle crater relief CanvasTextures */
function createLunarTextures(): { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;

  const bc = document.createElement("canvas");
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext("2d")!;

  // Cool silver-ivory lunar regolith base
  ctx.fillStyle = "#DCDAD3";
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, size, size);

  // Subtle seeded PRNG
  let seed = 18473;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Large highland brightness mottling
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 35 + rand() * 85;
    const light = rand() > 0.48;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, light ? "rgba(246,244,238,0.18)" : "rgba(176,174,168,0.18)");
    g.addColorStop(1, "rgba(220,218,211,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Authentic near-side lunar maria (basaltic dark seas) placed around center face
  const maria: Array<[number, number, number, number, number]> = [
    [0.37, 0.36, 0.14, 0.12, 0.48], // Mare Imbrium
    [0.29, 0.50, 0.13, 0.19, 0.42], // Oceanus Procellarum
    [0.54, 0.37, 0.09, 0.08, 0.44], // Mare Serenitatis
    [0.62, 0.49, 0.11, 0.09, 0.46], // Mare Tranquillitatis
    [0.72, 0.42, 0.055, 0.05, 0.48], // Mare Crisium
    [0.69, 0.59, 0.09, 0.10, 0.40], // Mare Fecunditatis
    [0.44, 0.62, 0.11, 0.08, 0.38], // Mare Nubium
    [0.55, 0.56, 0.07, 0.06, 0.34], // Mare Nectaris
    [0.46, 0.48, 0.08, 0.06, 0.36], // Mare Vaporum / Sinus
  ];
  for (const [mx, my, rx, ry, alpha] of maria) {
    const cx = mx * size;
    const cy = my * size;
    const r = Math.max(rx, ry) * size;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
    const g = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r);
    g.addColorStop(0, `rgba(104,109,120,${alpha})`);
    g.addColorStop(0.55, `rgba(118,122,132,${alpha * 0.72})`);
    g.addColorStop(1, "rgba(130,132,140,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Irregular dark sub-lobes along mare borders
    for (let k = 0; k < 5; k++) {
      const lx = cx + (rand() - 0.5) * rx * size * 1.1;
      const ly = cy + (rand() - 0.5) * ry * size * 1.1;
      const lr = r * (0.28 + rand() * 0.36);
      const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, lr);
      lg.addColorStop(0, `rgba(98,103,115,${alpha * 0.45})`);
      lg.addColorStop(1, "rgba(110,114,122,0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Prominent bright ray craters (Tycho & Copernicus feel)
  const rayCraters: Array<[number, number, number]> = [
    [0.47, 0.78, 12], // Tycho
    [0.37, 0.50, 9],  // Copernicus
  ];
  for (const [rx, ry, cr] of rayCraters) {
    const cx = rx * size;
    const cy = ry * size;
    ctx.save();
    ctx.strokeStyle = "rgba(255,253,246,0.22)";
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rand() * 0.25;
      const len = 40 + rand() * 125;
      ctx.lineWidth = 1.2 + rand() * 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * cr * 0.8, cy + Math.sin(a) * cr * 0.8);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Layered realistic impact craters with rim highlight + recessed bowl
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + Math.pow(rand(), 2.2) * 18;
    const cg = ctx.createRadialGradient(x + r * 0.16, y + r * 0.16, r * 0.08, x, y, r);
    cg.addColorStop(0, "rgba(110,112,120,0.34)");
    cg.addColorStop(0.72, "rgba(148,148,150,0.16)");
    cg.addColorStop(0.92, "rgba(252,250,244,0.32)");
    cg.addColorStop(1, "rgba(220,218,211,0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bg = bctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    bg.addColorStop(0, "rgba(70,70,70,0.5)");
    bg.addColorStop(0.84, "rgba(195,195,195,0.45)");
    bg.addColorStop(1, "rgba(128,128,128,0)");
    bctx.fillStyle = bg;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  // Fine mineral grain across entire lunar surface
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const grain = (rand() - 0.5) * 14;
    d[i] = Math.min(255, Math.max(0, d[i] + grain));
    d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + grain));
    d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + grain));
  }
  ctx.putImageData(img, 0, 0);

  const albedo = new THREE.CanvasTexture(c);
  albedo.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(bc);
  return { albedo, bump };
}

/** Procedural soft atmospheric moonlight 22-degree ice halo ring texture */
function createMoonHaloTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const half = size / 2;
  const g = ctx.createRadialGradient(half, half, half * 0.16, half, half, half);
  g.addColorStop(0, "rgba(255,248,228,0.88)");
  g.addColorStop(0.24, "rgba(218,230,255,0.42)");
  g.addColorStop(0.52, "rgba(130,165,235,0.14)");
  g.addColorStop(0.74, "rgba(175,200,255,0.09)");
  g.addColorStop(0.79, "rgba(220,234,255,0.13)");
  g.addColorStop(0.84, "rgba(130,165,235,0.04)");
  g.addColorStop(1, "rgba(100,135,215,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Photorealistic procedural 3D Moon with lunar maria, craters, Lommel-Seeliger shading, limb darkening & atmospheric halo */
export function createRealisticMoon(
  radius = 4.0,
  options: { phaseAngle?: number; haloScale?: number; haloOpacity?: number; tint?: string } = {}
): { group: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const { albedo, bump } = createLunarTextures();
  const haloTex = createMoonHaloTexture();
  disposables.push(albedo, bump, haloTex);

  // Align light vector for realistic full/gibbous/crescent lunar phase
  const phase = options.phaseAngle ?? 0.12;
  const lightDir = new THREE.Vector3(Math.sin(phase), 0.16, Math.cos(phase)).normalize();

  const geo = new THREE.SphereGeometry(radius, 36, 24);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: albedo },
      uBump: { value: bump },
      uLightDir: { value: lightDir },
      uTint: { value: new THREE.Color(options.tint ?? "#FFF5E2") },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform sampler2D uBump;
      uniform vec3 uLightDir;
      uniform vec3 uTint;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        // Center near-side maria texture nicely toward camera hemisphere
        vec2 mUv = vec2(vUv.x * 1.1 - 0.05, vUv.y * 1.08 - 0.04);
        vec3 tex = texture2D(uMap, clamp(mUv, 0.0, 1.0)).rgb;
        float relief = (texture2D(uBump, clamp(mUv, 0.0, 1.0)).r - 0.5) * 0.45;

        vec3 n = normalize(vNormalView);
        vec3 l = normalize(uLightDir);
        float ndl = dot(n, l) + relief * 0.25;
        float mu = max(dot(n, normalize(vViewDir)), 0.0);

        // Lommel-Seeliger + soft limb darkening for authentic lunar disc radiance
        float terminator = smoothstep(-0.18, 0.42, ndl);
        float limb = pow(mu, 0.28);
        vec3 lit = tex * uTint * (0.42 + 0.92 * terminator) * (0.76 + 0.34 * limb);

        // Subtle cool-indigo earthshine on the shadow crescent
        vec3 earthshine = tex * vec3(0.14, 0.20, 0.34) * (1.0 - terminator) * 0.85;
        vec3 col = lit + earthshine;

        // Soft outer feather at very rim to blend smoothly into night sky
        float edgeGlow = smoothstep(0.0, 0.16, mu);
        col = mix(vec3(0.75, 0.84, 1.0) * 0.55, col, edgeGlow);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  disposables.push(geo, mat);

  const sphere = new THREE.Mesh(geo, mat);
  // Orient front of UV map toward +Z viewer
  sphere.rotation.y = -Math.PI * 0.5;
  group.add(sphere);

  // Soft wide corona + 22° moonlight halo sprite
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    color: "#B4CEFF",
    transparent: true,
    opacity: options.haloOpacity ?? 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(haloMat);
  const halo = new THREE.Sprite(haloMat);
  const hs = options.haloScale ?? radius * 5.2;
  halo.scale.set(hs, hs, 1);
  halo.position.z = -radius * 0.35;
  group.add(halo);

  return { group, disposables };
}

/** Procedural multi-ring solar corona & subtle sunbeams sprite texture for daytime scenes */
function createSunFlareTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const half = size / 2;

  // Radiant golden solar core + corona
  const g = ctx.createRadialGradient(half, half, 2, half, half, half);
  g.addColorStop(0, "rgba(255,255,248,1)");
  g.addColorStop(0.10, "rgba(255,244,200,0.92)");
  g.addColorStop(0.28, "rgba(255,212,135,0.42)");
  g.addColorStop(0.60, "rgba(255,190,120,0.10)");
  g.addColorStop(1, "rgba(255,180,110,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Subtle delicate diffraction rays
  ctx.save();
  ctx.translate(half, half);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    const rg = ctx.createLinearGradient(0, 0, half * 0.92, 0);
    rg.addColorStop(0, "rgba(255,248,220,0.28)");
    rg.addColorStop(1, "rgba(255,220,160,0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, -2.5);
    ctx.lineTo(half * 0.92, 0);
    ctx.lineTo(0, 2.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Visible glowing golden sun sprite aligned cleanly with the atmospheric sky shader sun */
export function createRealisticSun(
  sunDir: THREE.Vector3,
  distance = 62,
  scale = 26
): { sprite: THREE.Sprite; disposables: Array<{ dispose: () => void }> } {
  const tex = createSunFlareTexture();
  const mat = new THREE.SpriteMaterial({
    map: tex,
    color: "#FFF4DC",
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.position.copy(sunDir).normalize().multiplyScalar(distance);
  sprite.scale.set(scale, scale, 1);
  return { sprite, disposables: [tex, mat] };
}

/** Lightweight periodic shooting star streaking smoothly across clear night skies */
export function createShootingStar(): {
  mesh: THREE.Mesh;
  update: (elapsed: number) => void;
  disposables: Array<{ dispose: () => void }>;
} {
  const geo = new THREE.PlaneGeometry(8.5, 0.22);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uAlpha: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uAlpha;
      varying vec2 vUv;
      void main() {
        float trail = pow(clamp(vUv.x, 0.0, 1.0), 2.4);
        float core = exp(-pow((vUv.y - 0.5) * 7.0, 2.0));
        vec3 col = mix(vec3(0.70, 0.84, 1.0), vec3(1.0, 0.98, 0.92), trail);
        gl_FragColor = vec4(col, trail * core * uAlpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.z = -0.36;
  mesh.frustumCulled = false;

  const period = 9.5;
  const update = (elapsed: number) => {
    const cycle = elapsed % period;
    const active = cycle < 1.35;
    if (!active) {
      mat.uniforms.uAlpha.value = 0;
      return;
    }
    const p = cycle / 1.35;
    const seed = Math.floor(elapsed / period);
    const startX = -18 + ((seed * 13.7) % 18);
    const startY = 18 + ((seed * 7.3) % 8);
    const startZ = -40;
    mesh.position.set(
      startX + p * 26,
      startY - p * 9.8,
      startZ
    );
    mat.uniforms.uAlpha.value = Math.sin(p * Math.PI) * 0.95;
  };

  return { mesh, update, disposables: [geo, mat] };
}

/** Animated reflective water plane GLSL shader (reflects moonlight, lanterns & ripples) */
export function createReflectiveWater(
  width: number,
  depth: number,
  deepColor: string,
  skyGlowColor: string,
  moonColor: string
): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
  const geo = new THREE.PlaneGeometry(width, depth, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(deepColor) },
      uGlow: { value: new THREE.Color(skyGlowColor) },
      uMoon: { value: new THREE.Color(moonColor) },
      uMoonDir: { value: new THREE.Vector3(0, 0.32, -1).normalize() },
      uRippleBoost: { value: 1.0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uGlow;
      uniform vec3 uMoon;
      uniform vec3 uMoonDir;
      uniform float uRippleBoost;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      void main() {
        vec2 p = vWorldPos.xz;
        float w1 = sin(p.x * 1.6 + uTime * 1.4) * cos(p.y * 1.2 - uTime * 1.1);
        float w2 = sin(p.x * 3.1 - p.y * 2.4 + uTime * 2.1);
        float ripple = (w1 * 0.6 + w2 * 0.4) * 0.08 * uRippleBoost;

        vec3 N = normalize(vec3(ripple, 1.0, ripple * 0.85));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

        vec3 base = mix(uDeep, uGlow, fresnel * 0.72 + 0.12);

        // Shimmering moon/lantern reflection path
        vec3 R = reflect(-V, N);
        float spec = pow(max(dot(R, uMoonDir), 0.0), 42.0);
        float streak = pow(max(dot(normalize(vec3(R.x * 1.9, max(R.y, 0.01), R.z)), uMoonDir), 0.0), 22.0);
        base += uMoon * (spec * 1.35 + streak * 0.55);

        // Soft circular ripple glint rings
        float distFade = smoothstep(42.0, 4.0, length(p));
        base *= (0.6 + 0.4 * distFade);
        gl_FragColor = vec4(base, 0.94);
      }
    `,
    transparent: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, material: mat };
}

/** Composite sculpted Sakura Tree using curved TubeGeometry trunk + InstancedMesh blossom canopy */
export function createSakuraTree(
  height = 4.6,
  seed = 1,
  blossomCount = 90
): { group: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const barkMat = new THREE.MeshStandardMaterial({
    color: "#573B3C",
    roughness: 0.92,
    metalness: 0.0,
  });
  disposables.push(barkMat);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(Math.sin(seed) * 0.25, height * 0.32, Math.cos(seed) * 0.18),
    new THREE.Vector3(-Math.sin(seed) * 0.35, height * 0.65, Math.sin(seed * 1.7) * 0.25),
    new THREE.Vector3(Math.cos(seed) * 0.2, height * 0.88, -Math.cos(seed) * 0.18),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 12, 0.22, 8, false);
  // Taper trunk upward
  const tp = trunkGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tp.count; i++) {
    const y = tp.getY(i);
    const t = Math.min(1, Math.max(0, y / height));
    const center = curve.getPointAt(t);
    const sc = 1.15 - t * 0.68;
    tp.setXYZ(
      i,
      center.x + (tp.getX(i) - center.x) * sc,
      y,
      center.z + (tp.getZ(i) - center.z) * sc
    );
  }
  trunkGeo.computeVertexNormals();
  disposables.push(trunkGeo);

  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Secondary arching branches
  const branchCenters: THREE.Vector3[] = [];
  for (let b = 0; b < 4; b++) {
    const ang = (b / 4) * Math.PI * 2 + seed * 0.7;
    const base = curve.getPointAt(0.55 + (b % 2) * 0.18);
    const tip = new THREE.Vector3(
      base.x + Math.cos(ang) * (1.25 + (b % 2) * 0.45),
      base.y + 0.75 + (b % 3) * 0.25,
      base.z + Math.sin(ang) * (1.25 + (b % 2) * 0.45)
    );
    branchCenters.push(tip);
    const bCurve = new THREE.CatmullRomCurve3([
      base,
      new THREE.Vector3((base.x + tip.x) * 0.5, base.y + 0.52, (base.z + tip.z) * 0.5),
      tip,
    ]);
    const bGeo = new THREE.TubeGeometry(bCurve, 6, 0.08, 6, false);
    disposables.push(bGeo);
    const bm = new THREE.Mesh(bGeo, barkMat);
    bm.castShadow = true;
    group.add(bm);
  }
  branchCenters.push(curve.getPointAt(0.95));

  // Instanced cherry blossom canopy puffs
  const puffGeo = new THREE.IcosahedronGeometry(0.42, 1);
  const puffMat = new THREE.MeshStandardMaterial({
    color: "#FFFFFF",
    roughness: 0.78,
    metalness: 0.0,
  });
  disposables.push(puffGeo, puffMat);

  const puffs = new THREE.InstancedMesh(puffGeo, puffMat, blossomCount);
  puffs.castShadow = false;
  puffs.receiveShadow = true;
  const palette = ["#FFD6E3", "#FFC0D3", "#FFF0F5", "#F8A8C2", "#FFE6EE"];

  for (let i = 0; i < blossomCount; i++) {
    const c = branchCenters[i % branchCenters.length];
    const r1 = ((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1;
    const r2 = ((Math.sin(i * 93.9898 + seed * 19.133) * 28473.1234) % 1 + 1) % 1;
    const r3 = ((Math.sin(i * 41.1234 + seed * 53.721) * 19374.5812) % 1 + 1) % 1;

    const theta = r1 * Math.PI * 2;
    const rad = Math.pow(r2, 0.55) * 1.15;
    _dummy.position.set(
      c.x + Math.cos(theta) * rad,
      c.y + (r3 - 0.32) * 0.95,
      c.z + Math.sin(theta) * rad
    );
    const sc = 0.65 + r3 * 0.78;
    _dummy.scale.set(sc * 1.18, sc * 0.85, sc);
    _dummy.rotation.set(r1 * 2, r2 * 2, r3 * 2);
    _dummy.updateMatrix();
    puffs.setMatrixAt(i, _dummy.matrix);
    _color.set(palette[i % palette.length]);
    puffs.setColorAt(i, _color);
  }
  puffs.instanceMatrix.needsUpdate = true;
  if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
  puffs.computeBoundingSphere();
  group.add(puffs);

  return { group, disposables };
}

/** Instanced falling cherry blossom petals (zero per-frame allocations) */
export function createPetalSystem(
  count: number,
  spread = 14,
  height = 8,
  colorHex = "#FFC2D6"
): {
  mesh: THREE.InstancedMesh;
  update: (dt: number, elapsed: number, gustBoost: number) => void;
  dispose: () => void;
} {
  const geo = new THREE.PlaneGeometry(0.11, 0.08);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const data = Array.from({ length: count }, (_, i) => ({
    x: (Math.random() - 0.5) * spread,
    y: Math.random() * height,
    z: (Math.random() - 0.5) * spread,
    speed: 0.48 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
    sway: 0.4 + Math.random() * 0.6,
    shade: i % 3,
  }));
  const colors = ["#FFD6E3", "#FFC0D3", "#FFF2F6"];
  for (let i = 0; i < count; i++) {
    _color.set(colors[data[i].shade]);
    mesh.setColorAt(i, _color);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const update = (dt: number, elapsed: number, gustBoost: number) => {
    for (let i = 0; i < count; i++) {
      const p = data[i];
      p.y -= p.speed * dt * (1 + gustBoost * 0.5);
      p.x += (Math.sin(elapsed * 1.1 + p.phase) * p.sway + gustBoost * 1.6) * dt;
      if (p.y < 0.04) {
        p.y = height;
        p.x = (Math.random() - 0.5) * spread;
        p.z = (Math.random() - 0.5) * spread;
      }
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(
        elapsed * 1.4 + p.phase,
        elapsed * 1.1 + p.phase * 0.5,
        elapsed * 0.9
      );
      _dummy.scale.setScalar(0.85 + (i % 4) * 0.12);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  return {
    mesh,
    update,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/** Composite warm glowing Japanese paper sky lantern */
export function createLanternMesh(
  glowColor = "#FFD38A"
): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  flame: THREE.Mesh;
  flameMat: THREE.MeshBasicMaterial;
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const bodyGeo = new THREE.CylinderGeometry(0.14, 0.10, 0.30, 12);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: "#FFF2D4",
    emissive: glowColor,
    emissiveIntensity: 1.8,
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const rimGeo = new THREE.TorusGeometry(0.105, 0.012, 6, 12);
  const rimMat = new THREE.MeshStandardMaterial({
    color: "#B88A44",
    roughness: 0.35,
    metalness: 0.75,
  });
  const flameGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const flameMat = new THREE.MeshBasicMaterial({ color: "#FFF8D2" });

  disposables.push(bodyGeo, bodyMat, rimGeo, rimMat, flameGeo, flameMat);

  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.15;
  group.add(body);

  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.01;
  group.add(rim);

  const flame = new THREE.Mesh(flameGeo, flameMat);
  flame.position.y = 0.05;
  group.add(flame);

  return { group, bodyMat, flame, flameMat, disposables };
}

/** Composite romantic transparent-blush umbrella (pivoted at handle grip point!) */
export function createRomanticUmbrella(): {
  group: THREE.Group;
  canopy: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const canopy = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const woodMat = new THREE.MeshStandardMaterial({ color: "#6E4438", roughness: 0.55, metalness: 0.1 });
  const goldMat = new THREE.MeshStandardMaterial({ color: "#D9B670", roughness: 0.25, metalness: 0.85 });
  const clothMat = new THREE.MeshPhysicalMaterial({
    color: "#FAD4E2",
    roughness: 0.32,
    metalness: 0.0,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  disposables.push(woodMat, goldMat, clothMat);

  // J-curved wooden handle starting near origin (attached to hand bone!)
  const shaftGeo = new THREE.CylinderGeometry(0.016, 0.016, 1.05, 8);
  disposables.push(shaftGeo);
  const shaft = new THREE.Mesh(shaftGeo, goldMat);
  shaft.position.set(0, 0.45, 0);
  group.add(shaft);

  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.06, 0),
    new THREE.Vector3(0, -0.14, 0),
    new THREE.Vector3(0.055, -0.17, 0),
    new THREE.Vector3(0.09, -0.11, 0),
  ]);
  const handleGeo = new THREE.TubeGeometry(handleCurve, 10, 0.02, 6, false);
  disposables.push(handleGeo);
  group.add(new THREE.Mesh(handleGeo, woodMat));

  // Curved scalloped dome canopy
  canopy.position.set(0, 0.96, 0);
  const domeGeo = new THREE.SphereGeometry(0.76, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.44);
  disposables.push(domeGeo);
  const dome = new THREE.Mesh(domeGeo, clothMat);
  dome.scale.set(1, 0.56, 1);
  dome.position.y = -0.26;
  dome.castShadow = true;
  canopy.add(dome);

  const trimGeo = new THREE.TorusGeometry(0.73, 0.016, 6, 18);
  disposables.push(trimGeo);
  const trim = new THREE.Mesh(trimGeo, goldMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = -0.18;
  canopy.add(trim);

  const tipGeo = new THREE.ConeGeometry(0.024, 0.14, 8);
  disposables.push(tipGeo);
  const tip = new THREE.Mesh(tipGeo, goldMat);
  tip.position.y = 0.21;
  canopy.add(tip);

  group.add(canopy);

  return {
    group,
    canopy,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Composite pink & white multi-tier Birthday Cake with glowing flickering candles */
export function createBirthdayCake3D(): {
  group: THREE.Group;
  update: (elapsed: number) => void;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const flames: THREE.Mesh[] = [];

  const goldMat = new THREE.MeshStandardMaterial({ color: "#D9B670", roughness: 0.24, metalness: 0.85 });
  const ivoryMat = new THREE.MeshStandardMaterial({ color: "#FFF8F5", roughness: 0.55 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: "#F4B4C7", roughness: 0.52 });
  const roseMat = new THREE.MeshStandardMaterial({ color: "#C23B5A", roughness: 0.65 });
  const flameMat = new THREE.MeshBasicMaterial({ color: "#FFD26A" });
  disposables.push(goldMat, ivoryMat, pinkMat, roseMat, flameMat);

  const add = (g: THREE.BufferGeometry, m: THREE.Material, y: number, x = 0, z = 0) => {
    disposables.push(g);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Clothed round table base
  const clothMat = new THREE.MeshStandardMaterial({ color: "#FFF0F5", roughness: 0.8 });
  disposables.push(clothMat);
  add(new THREE.CylinderGeometry(0.68, 0.78, 0.82, 20), clothMat, 0.41);
  add(new THREE.TorusGeometry(0.7, 0.025, 8, 24), goldMat, 0.81).rotation.x = Math.PI / 2;

  // Gold scalloped stand
  add(new THREE.CylinderGeometry(0.42, 0.40, 0.04, 20), goldMat, 0.86);
  add(new THREE.CylinderGeometry(0.12, 0.20, 0.12, 14), goldMat, 0.82);

  // Bottom blush pink tier
  add(new THREE.CylinderGeometry(0.36, 0.37, 0.26, 22), pinkMat, 1.01);
  add(new THREE.TorusGeometry(0.365, 0.028, 8, 22), ivoryMat, 1.13).rotation.x = Math.PI / 2;

  // Top ivory tier
  add(new THREE.CylinderGeometry(0.24, 0.25, 0.21, 20), ivoryMat, 1.24);
  add(new THREE.TorusGeometry(0.245, 0.022, 8, 20), pinkMat, 1.34).rotation.x = Math.PI / 2;

  // Mini crimson roses around rim
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    add(new THREE.SphereGeometry(0.036, 8, 8), roseMat, 1.16, Math.cos(a) * 0.28, Math.sin(a) * 0.28);
  }

  // 5 flickering birthday candles
  const candleGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.18, 8);
  const flameGeo = new THREE.SphereGeometry(0.024, 8, 8);
  disposables.push(candleGeo, flameGeo);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const rad = i === 0 ? 0 : 0.11;
    const cx = Math.cos(a) * rad;
    const cz = Math.sin(a) * rad;
    const cMesh = new THREE.Mesh(candleGeo, i % 2 === 0 ? ivoryMat : pinkMat);
    cMesh.position.set(cx, 1.43, cz);
    group.add(cMesh);

    const fMesh = new THREE.Mesh(flameGeo, flameMat);
    fMesh.position.set(cx, 1.545, cz);
    fMesh.scale.set(0.75, 1.45, 0.75);
    group.add(fMesh);
    flames.push(fMesh);
  }

  // Warm local candlelight
  const light = new THREE.PointLight("#FFCB80", 2.4, 5.5, 1.5);
  light.position.set(0, 1.65, 0);
  group.add(light);

  const update = (elapsed: number) => {
    flames.forEach((f, i) => {
      const s = 1 + Math.sin(elapsed * 11 + i * 1.7) * 0.16;
      f.scale.set(0.75, 1.45 * s, 0.75);
      f.position.x += Math.sin(elapsed * 15 + i) * 0.0002;
    });
    light.intensity = 2.2 + Math.sin(elapsed * 9) * 0.35;
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Smooth 3D Firework burst manager using THREE.Points (super fast on mobile GPUs!) */
export interface FireworkSystem {
  group: THREE.Group;
  spawnBurst: (x?: number, y?: number, z?: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

export function createFireworkSystem(
  onBurstSound?: () => void
): FireworkSystem {
  const group = new THREE.Group();
  const glowTex = createSoftGlowTexture();
  const PALETTES = [
    ["#FF7CA3", "#FFD6E3", "#FFF6E5"],
    ["#FFD278", "#FFF0B8", "#FF9A6A"],
    ["#B8C8FF", "#F5B8DA", "#FFFFFF"],
    ["#FF5E8E", "#EBD08B", "#FFD3E1"],
  ];

  interface Burst {
    points: THREE.Points;
    vel: Float32Array;
    age: number;
    life: number;
    mat: THREE.PointsMaterial;
  }

  const bursts: Burst[] = [];

  const spawnBurst = (bx?: number, by?: number, bz?: number) => {
    const count = 90;
    const positions = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const cx = bx ?? (Math.random() - 0.5) * 14;
    const cy = by ?? 5.5 + Math.random() * 4.2;
    const cz = bz ?? -8 - Math.random() * 8;

    for (let i = 0; i < count; i++) {
      positions[i * 3] = cx;
      positions[i * 3 + 1] = cy;
      positions[i * 3 + 2] = cz;

      const u = Math.random();
      const v = Math.random();
      const theta = u * 2 * Math.PI;
      const phi = Math.acos(2 * v - 1);
      const speed = 2.6 + Math.random() * 2.8;

      vel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      vel[i * 3 + 1] = Math.cos(phi) * speed;
      vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      _color.set(pal[i % pal.length]);
      colors[i * 3] = _color.r;
      colors[i * 3 + 1] = _color.g;
      colors[i * 3 + 2] = _color.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.42,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    group.add(points);
    bursts.push({ points, vel, age: 0, life: 2.3 + Math.random() * 0.7, mat });
    onBurstSound?.();
  };

  let timer = 0.6;
  const update = (dt: number) => {
    timer -= dt;
    if (timer <= 0 && bursts.length < 5) {
      spawnBurst();
      timer = 1.15 + Math.random() * 0.8;
    }
    for (let b = bursts.length - 1; b >= 0; b--) {
      const burst = bursts[b];
      burst.age += dt;
      const pos = burst.points.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += burst.vel[i] * dt;
        arr[i + 1] += burst.vel[i + 1] * dt;
        arr[i + 2] += burst.vel[i + 2] * dt;
        burst.vel[i] *= 0.985;
        burst.vel[i + 1] = burst.vel[i + 1] * 0.985 - 2.1 * dt;
        burst.vel[i + 2] *= 0.985;
      }
      pos.needsUpdate = true;
      burst.mat.opacity = Math.max(0, 1 - burst.age / burst.life);
      if (burst.age >= burst.life) {
        group.remove(burst.points);
        burst.points.geometry.dispose();
        burst.mat.dispose();
        bursts.splice(b, 1);
      }
    }
  };

  const dispose = () => {
    bursts.forEach((b) => {
      b.points.geometry.dispose();
      b.mat.dispose();
      group.remove(b.points);
    });
    bursts.length = 0;
    glowTex.dispose();
  };

  return { group, spawnBurst, update, dispose };
}

/** Add soft contact shadow mesh beneath any ground actor */
export function createContactShadowMesh(
  tex: THREE.CanvasTexture,
  radius = 0.55
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.012;
  return mesh;
}
