import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ChevronDown, ChevronUp, ArrowLeft, Sparkles, Sun, Moon, Flame } from "lucide-react";
import type { Language } from "../types";

interface RoseSanctuary3DProps {
  language: Language;
  onBack: () => void;
}

type LightingMood = "golden" | "twilight" | "candlelight";
type CameraPreset = "hero" | "wide" | "arch" | "overhead";

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number]; labelEn: string; labelAr: string }
> = {
  hero: {
    pos: [0.35, 2.05, 4.1],
    target: [0, 1.55, 0],
    labelEn: "Hero Rose",
    labelAr: "الوردة",
  },
  wide: {
    pos: [4.8, 3.1, 7.6],
    target: [0, 1.4, 0],
    labelEn: "Sanctuary",
    labelAr: "القاعة",
  },
  arch: {
    pos: [-3.9, 1.85, 4.5],
    target: [0, 1.75, -0.5],
    labelEn: "Rose Arch",
    labelAr: "قوس الورود",
  },
  overhead: {
    pos: [0.2, 6.2, 3.6],
    target: [0, 1.0, 0],
    labelEn: "Above",
    labelAr: "من الأعلى",
  },
};

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _dummy = new THREE.Object3D();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _color = new THREE.Color();

function createProceduralMarbleTexture(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d")!;

  ctx.fillStyle = "#f4eaee";
  ctx.fillRect(0, 0, size, size);

  // Subtle tile grid & soft blush marble veins
  for (let i = 0; i < 42; i++) {
    ctx.beginPath();
    ctx.strokeStyle =
      i % 3 === 0 ? "rgba(201, 164, 97, 0.16)" : "rgba(176, 128, 146, 0.14)";
    ctx.lineWidth = 0.8 + (i % 4) * 0.7;
    let x = (i * 37) % size;
    let y = 0;
    ctx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      x += Math.sin(s * 0.9 + i) * 18 + 9;
      y += size / 14;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Tile seams
  ctx.strokeStyle = "rgba(155, 118, 128, 0.18)";
  ctx.lineWidth = 2;
  for (let t = 0; t <= size; t += 128) {
    ctx.beginPath();
    ctx.moveTo(t, 0);
    ctx.lineTo(t, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, t);
    ctx.lineTo(size, t);
    ctx.stroke();
  }

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext("2d")!;
  rctx.fillStyle = "#3a3a3a";
  rctx.fillRect(0, 0, size, size);
  rctx.strokeStyle = "#8a8a8a";
  rctx.lineWidth = 4;
  for (let t = 0; t <= size; t += 128) {
    rctx.beginPath();
    rctx.moveTo(t, 0);
    rctx.lineTo(t, size);
    rctx.stroke();
    rctx.beginPath();
    rctx.moveTo(0, t);
    rctx.lineTo(size, t);
    rctx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 6);

  return { map, roughnessMap };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    12,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, "rgba(28, 12, 20, 0.55)");
  grad.addColorStop(0.5, "rgba(28, 12, 20, 0.22)");
  grad.addColorStop(1, "rgba(28, 12, 20, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build a sculpted crimson rose out of layered curved petals + curved stem + leaves */
function buildSculptedRose(): THREE.Group {
  const roseGroup = new THREE.Group();

  // Stem curve
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.03, 0.24, 0.01),
    new THREE.Vector3(-0.02, 0.52, -0.01),
    new THREE.Vector3(0.01, 0.78, 0),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 18, 0.018, 10, false);
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x2f5d3b,
    roughness: 0.72,
    metalness: 0.02,
  });
  const stemMesh = new THREE.Mesh(stemGeo, stemMat);
  stemMesh.castShadow = true;
  roseGroup.add(stemMesh);

  // Sculpted leaves
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.08, 0.08, 0.0, 0.22);
  leafShape.quadraticCurveTo(-0.08, 0.08, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x356942,
    roughness: 0.52,
    metalness: 0.04,
  });

  const leafLeft = new THREE.Mesh(leafGeo, leafMat);
  leafLeft.position.set(0.01, 0.34, 0.01);
  leafLeft.rotation.set(0.55, 0.2, 1.15);
  leafLeft.castShadow = true;
  roseGroup.add(leafLeft);

  const leafRight = new THREE.Mesh(leafGeo, leafMat);
  leafRight.position.set(-0.01, 0.44, -0.01);
  leafRight.rotation.set(0.45, -0.35, -1.1);
  leafRight.scale.setScalar(0.86);
  leafRight.castShadow = true;
  roseGroup.add(leafRight);

  // Rose blossom head pivoted at stem top
  const head = new THREE.Group();
  head.position.set(0.01, 0.8, 0);

  // Calyx / receptacle
  const calyxGeo = new THREE.ConeGeometry(0.075, 0.11, 10);
  calyxGeo.rotateX(Math.PI);
  const calyx = new THREE.Mesh(calyxGeo, stemMat);
  calyx.position.y = -0.03;
  head.add(calyx);

  // Curved sculpted petal geometry
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.bezierCurveTo(0.09, 0.03, 0.13, 0.15, 0.06, 0.24);
  petalShape.quadraticCurveTo(0, 0.28, -0.06, 0.24);
  petalShape.bezierCurveTo(-0.13, 0.15, -0.09, 0.03, 0, 0);
  const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
  });

  // Bend petal slightly outward for natural rose cup silhouette
  const posAttr = petalGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = Math.max(0, posAttr.getY(i));
    const pz = posAttr.getZ(i);
    const curveBack = px * px * 2.2 + Math.pow(py, 2.1) * 1.4;
    posAttr.setZ(i, pz - curveBack * 0.45);
  }
  posAttr.needsUpdate = true;
  petalGeo.computeVertexNormals();
  petalGeo.computeBoundingBox();
  petalGeo.computeBoundingSphere();

  const innerPetalMat = new THREE.MeshStandardMaterial({
    color: 0x8f1832,
    roughness: 0.68,
    metalness: 0.02,
    emissive: 0x3b0815,
    emissiveIntensity: 0.22,
  });
  const midPetalMat = new THREE.MeshStandardMaterial({
    color: 0xbd2649,
    roughness: 0.62,
    metalness: 0.03,
    emissive: 0x450b19,
    emissiveIntensity: 0.16,
  });
  const outerPetalMat = new THREE.MeshStandardMaterial({
    color: 0xd63c60,
    roughness: 0.58,
    metalness: 0.03,
  });

  // 3 concentric whorls of petals
  const whorls = [
    { count: 5, radius: 0.026, tilt: 0.22, scale: 0.58, y: 0.02, mat: innerPetalMat },
    { count: 6, radius: 0.048, tilt: 0.52, scale: 0.8, y: 0.01, mat: midPetalMat },
    { count: 7, radius: 0.072, tilt: 0.88, scale: 1.0, y: -0.005, mat: outerPetalMat },
  ];

  whorls.forEach((w, wi) => {
    for (let i = 0; i < w.count; i++) {
      const angle = (i / w.count) * Math.PI * 2 + wi * 0.55;
      const p = new THREE.Mesh(petalGeo, w.mat);
      p.position.set(Math.sin(angle) * w.radius, w.y, Math.cos(angle) * w.radius);
      p.rotation.order = "YXZ";
      p.rotation.y = angle;
      p.rotation.x = w.tilt;
      p.scale.setScalar(w.scale);
      p.castShadow = true;
      head.add(p);
    }
  });

  // Soft gold heart dewdrop inside rose center
  const budMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4cf84,
    metalness: 0.85,
    roughness: 0.16,
    clearcoat: 1.0,
  });
  const bud = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 12), budMat);
  bud.position.set(0, 0.11, 0);
  head.add(bud);

  roseGroup.add(head);
  return roseGroup;
}

export function RoseSanctuary3D({ language, onBack }: RoseSanctuary3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [mood, setMood] = useState<LightingMood>("golden");
  const [preset, setPreset] = useState<CameraPreset>("hero");
  const [showDome, setShowDome] = useState(true);
  const [petalBoost, setPetalBoost] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const moodRef = useRef<LightingMood>(mood);
  const showDomeRef = useRef<boolean>(showDome);
  const petalBoostRef = useRef<boolean>(petalBoost);
  const transitionActiveRef = useRef<boolean>(false);
  const desiredCamPosRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.hero.pos));
  const desiredTargetRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.hero.target));

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    showDomeRef.current = showDome;
  }, [showDome]);

  useEffect(() => {
    petalBoostRef.current = petalBoost;
  }, [petalBoost]);

  const applyCameraPreset = (nextPreset: CameraPreset) => {
    setPreset(nextPreset);
    const p = CAMERA_PRESETS[nextPreset];
    desiredCamPosRef.current.set(...p.pos);
    desiredTargetRef.current.set(...p.target);
    transitionActiveRef.current = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      if (!gl) return true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x281622);
    scene.fog = new THREE.FogExp2(0x281622, 0.045);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 80);
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    // Studio environment map for metallic & glass reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Lighting rig: warm key + cool hemi + soft rose rim
    const keyLight = new THREE.DirectionalLight(0xffdfb0, 2.35);
    keyLight.position.set(5, 7.5, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xf6c9dc, 0x3b2434, 0.85);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xff8fab, 1.1);
    rimLight.position.set(-4, 4, -5);
    scene.add(rimLight);

    const roseGlow = new THREE.PointLight(0xffa96b, 2.4, 8, 2);
    roseGlow.position.set(0, 1.9, 0.4);
    scene.add(roseGlow);

    // Floor with procedural marble CanvasTexture
    const { map: marbleMap, roughnessMap: marbleRough } = createProceduralMarbleTexture();
    marbleMap.anisotropy = maxAniso;
    marbleRough.anisotropy = maxAniso;

    const floorGeo = new THREE.CircleGeometry(18, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: marbleMap,
      roughnessMap: marbleRough,
      roughness: 0.34,
      metalness: 0.06,
      color: 0xeedee4,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    scene.add(floor);

    // Raised circular sanctuary dais (offset Y >= 0.02 to prevent Z-fighting)
    const daisGroup = new THREE.Group();
    const daisMat = new THREE.MeshStandardMaterial({
      color: 0xfff3f6,
      roughness: 0.28,
      metalness: 0.08,
    });
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4b06b,
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 0.8,
    });
    const daisStep = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.75, 0.1, 48), daisMat);
    daisStep.position.y = 0.05;
    daisStep.receiveShadow = true;
    daisGroup.add(daisStep);

    const daisTrim = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.025, 12, 64), goldMat);
    daisTrim.rotation.x = Math.PI / 2;
    daisTrim.position.y = 0.1;
    daisGroup.add(daisTrim);
    scene.add(daisGroup);

    // Contact shadow beneath pedestal
    const contactTex = createContactShadowTexture();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 1.7),
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.105;
    scene.add(contactShadow);

    // Composite Marble Pedestal + Eternal Crimson Rose
    const pedestalGroup = new THREE.Group();
    pedestalGroup.position.y = 0.1;

    const pedProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.46, 0),
      new THREE.Vector2(0.46, 0.07),
      new THREE.Vector2(0.36, 0.14),
      new THREE.Vector2(0.24, 0.2),
      new THREE.Vector2(0.2, 0.56),
      new THREE.Vector2(0.23, 0.9),
      new THREE.Vector2(0.38, 0.98),
      new THREE.Vector2(0.44, 1.05),
      new THREE.Vector2(0.44, 1.11),
      new THREE.Vector2(0, 1.11),
    ];
    const pedGeo = new THREE.LatheGeometry(pedProfile, 36);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0xfbf4f6,
      roughness: 0.3,
      metalness: 0.05,
    });
    const pedMesh = new THREE.Mesh(pedGeo, pedMat);
    pedMesh.castShadow = true;
    pedMesh.receiveShadow = true;
    pedestalGroup.add(pedMesh);

    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.018, 12, 48), goldMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = 1.08;
    pedestalGroup.add(collarRing);

    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.02, 12, 48), goldMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.04;
    pedestalGroup.add(baseRing);

    // Velvet crimson cushion pad on top of pedestal
    const cushionMat = new THREE.MeshStandardMaterial({
      color: 0x4b1224,
      roughness: 0.92,
      metalness: 0.0,
    });
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.05, 32), cushionMat);
    cushion.position.y = 1.135;
    pedestalGroup.add(cushion);

    // Hero rotating sculpted rose
    const roseHero = buildSculptedRose();
    roseHero.position.y = 1.17;
    roseHero.scale.setScalar(1.05);
    pedestalGroup.add(roseHero);

    // Optional protective glass bell dome
    const domeGroup = new THREE.Group();
    domeGroup.position.y = 1.16;
    const domeMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff5f8,
      metalness: 0,
      roughness: 0.06,
      ior: 1.5,
      clearcoat: 1.0,
      transmission: isSoftwareGl ? 0 : 0.82,
      thickness: 0.14,
      transparent: true,
      opacity: isSoftwareGl ? 0.24 : 0.96,
      depthWrite: false,
    });
    const domeCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.84, 36, 1, true),
      domeMat
    );
    domeCyl.position.y = 0.42;
    domeCyl.renderOrder = 6;
    domeGroup.add(domeCyl);

    const domeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      domeMat
    );
    domeCap.position.y = 0.84;
    domeCap.renderOrder = 6;
    domeGroup.add(domeCap);

    const domeFinial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 16), goldMat);
    domeFinial.position.y = 1.21;
    domeGroup.add(domeFinial);
    pedestalGroup.add(domeGroup);

    scene.add(pedestalGroup);

    // Curved Rose Arches framing the sanctuary
    const archMat = new THREE.MeshStandardMaterial({
      color: 0xc9a461,
      metalness: 0.82,
      roughness: 0.26,
    });

    const blossomPositions: Array<[number, number, number]> = [];
    const buildRoseArch = (zPos: number, radius: number) => {
      const arch = new THREE.Group();
      arch.position.z = zPos;

      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const a = Math.PI * (1 - t);
        pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * (radius * 1.05) + 0.55, 0));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.045, 10, false);
      const archMesh = new THREE.Mesh(tubeGeo, archMat);
      archMesh.castShadow = true;
      arch.add(archMesh);

      // Left & right pillar bases
      [-radius, radius].forEach((x) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.6, 12), archMat);
        pillar.position.set(x, 0.3, 0);
        pillar.castShadow = true;
        arch.add(pillar);
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 16), pedMat);
        plinth.position.set(x, 0.07, 0);
        arch.add(plinth);
      });

      // Sample arch blossoms
      for (let i = 0; i < 40; i++) {
        const t = i / 39;
        const p = curve.getPoint(t);
        const jitterX = Math.sin(i * 13.7) * 0.16;
        const jitterY = Math.cos(i * 9.3) * 0.16;
        const jitterZ = Math.sin(i * 5.1) * 0.18;
        blossomPositions.push([p.x + jitterX, p.y + jitterY, zPos + jitterZ]);
      }
      scene.add(arch);
    };

    buildRoseArch(-2.2, 2.75);
    buildRoseArch(-4.3, 3.35);

    // Instanced roses along arches
    const archRoseGeo = new THREE.DodecahedronGeometry(0.12, 1);
    const archRoseMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.6,
      metalness: 0.04,
    });
    const archRoses = new THREE.InstancedMesh(archRoseGeo, archRoseMat, blossomPositions.length);
    const palette = [0xc23b5a, 0xd85a78, 0xf6c5d2, 0x9b2242];
    blossomPositions.forEach((pos, idx) => {
      _dummy.position.set(pos[0], pos[1], pos[2]);
      _dummy.rotation.set(idx * 0.3, idx * 0.7, idx * 0.5);
      const s = 0.78 + ((idx * 19) % 10) * 0.05;
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      archRoses.setMatrixAt(idx, _dummy.matrix);
      _color.setHex(palette[idx % palette.length]);
      archRoses.setColorAt(idx, _color);
    });
    archRoses.instanceMatrix.needsUpdate = true;
    if (archRoses.instanceColor) archRoses.instanceColor.needsUpdate = true;
    archRoses.computeBoundingSphere();
    scene.add(archRoses);

    // 4 Golden Candle Lanterns flanking the sanctuary
    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: 0xffe4ad,
      emissive: 0xffa64d,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    });
    const lanternCoords: Array<[number, number]> = [
      [-2.1, 1.5],
      [2.1, 1.5],
      [-2.9, -1.2],
      [2.9, -1.2],
    ];
    lanternCoords.forEach(([lx, lz]) => {
      const lGroup = new THREE.Group();
      lGroup.position.set(lx, 0, lz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 12), archMat);
      base.position.y = 0.05;
      lGroup.add(base);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.05, 10), archMat);
      rod.position.y = 0.55;
      lGroup.add(rod);
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 6), lanternGlassMat);
      cage.position.y = 1.22;
      lGroup.add(cage);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 6), archMat);
      cap.position.y = 1.48;
      lGroup.add(cap);
      scene.add(lGroup);
    });

    // Instanced falling sakura & crimson petals (160 petals)
    const petalCount = 160;
    const fallPetalGeo = new THREE.PlaneGeometry(0.12, 0.085, 2, 1);
    const pPos = fallPetalGeo.attributes.position;
    pPos.setZ(0, 0.015);
    pPos.setZ(2, 0.015);
    fallPetalGeo.computeVertexNormals();
    const fallPetalMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const fallingPetals = new THREE.InstancedMesh(fallPetalGeo, fallPetalMat, petalCount);
    fallingPetals.frustumCulled = false;

    const petalSeeds = Array.from({ length: petalCount }, (_, i) => {
      const seed = (i * 7919 + 104729) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 13 + 31) % 233280) / 233280;
      const r3 = ((seed * 29 + 7) % 233280) / 233280;
      _color.setHex(i % 3 === 0 ? 0xc23b5a : i % 3 === 1 ? 0xf8c6d4 : 0xffe6ee);
      fallingPetals.setColorAt(i, _color);
      return {
        x: (r1 - 0.5) * 11,
        y: r2 * 7.5,
        z: (r3 - 0.5) * 9,
        speed: 0.45 + r1 * 0.65,
        phase: r2 * Math.PI * 2,
        rotSpeed: 0.8 + r3 * 1.4,
      };
    });
    if (fallingPetals.instanceColor) fallingPetals.instanceColor.needsUpdate = true;
    scene.add(fallingPetals);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 1.9;
    controls.maxDistance = 13;
    controls.update();

    const cancelTransition = () => {
      transitionActiveRef.current = false;
    };
    controls.addEventListener("start", cancelTransition);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;

      // Update mood lighting smoothly
      const targetMood = moodRef.current;
      const bgTarget =
        targetMood === "golden" ? 0x2d1b22 : targetMood === "twilight" ? 0x191326 : 0x1a0e12;
      _color.setHex(bgTarget);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(_color, 1 - Math.exp(-3 * dt));
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(_color, 1 - Math.exp(-3 * dt));
      }
      keyLight.intensity = THREE.MathUtils.damp(
        keyLight.intensity,
        targetMood === "golden" ? 2.4 : targetMood === "twilight" ? 1.1 : 0.75,
        3.5,
        dt
      );
      keyLight.color.lerp(
        _color.setHex(targetMood === "golden" ? 0xffdfb0 : targetMood === "twilight" ? 0xd9c2ff : 0xffaa66),
        1 - Math.exp(-3 * dt)
      );
      roseGlow.intensity = THREE.MathUtils.damp(
        roseGlow.intensity,
        targetMood === "candlelight" ? 3.8 : 2.3,
        3.5,
        dt
      );

      // Rotate hero rose gracefully
      roseHero.rotation.y = elapsed * 0.32;
      roseHero.position.y = 1.17 + Math.sin(elapsed * 1.4) * 0.025;
      domeGroup.visible = showDomeRef.current;

      // Update falling petals
      const speedMult = petalBoostRef.current ? 1.0 : 0.38;
      for (let i = 0; i < petalCount; i++) {
        const s = petalSeeds[i];
        s.y -= s.speed * speedMult * dt;
        if (s.y < 0.04) {
          s.y = 7.4;
        }
        const swayX = Math.sin(elapsed * 0.9 + s.phase) * 0.45;
        const swayZ = Math.cos(elapsed * 0.7 + s.phase) * 0.35;
        _dummy.position.set(s.x + swayX, s.y, s.z + swayZ);
        _dummy.rotation.set(
          elapsed * s.rotSpeed + s.phase,
          elapsed * s.rotSpeed * 0.8,
          s.phase
        );
        _dummy.scale.setScalar(petalBoostRef.current ? 1.05 : 0.82);
        _dummy.updateMatrix();
        fallingPetals.setMatrixAt(i, _dummy.matrix);
      }
      fallingPetals.instanceMatrix.needsUpdate = true;

      // Damped camera preset transitions
      if (transitionActiveRef.current) {
        _targetPos.copy(desiredCamPosRef.current);
        _targetLook.copy(desiredTargetRef.current);
        const alpha = 1 - Math.exp(-4.5 * dt);
        camera.position.lerp(_targetPos, alpha);
        controls.target.lerp(_targetLook, alpha);
        if (
          camera.position.distanceTo(_targetPos) < 0.03 &&
          controls.target.distanceTo(_targetLook) < 0.03
        ) {
          transitionActiveRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener("resize", onResize);
      controls.removeEventListener("start", cancelTransition);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      controls.dispose();
      marbleMap.dispose();
      marbleRough.dispose();
      contactTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const isAr = language === "ar";

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#281622]">
      {/* Isolated stable WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="fixed inset-0 flex items-center justify-center bg-[#281622] text-[#FDF8F9] z-40">
          <p className="text-base font-medium">
            {isAr ? "جارٍ استعادة المشهد ثلاثي الأبعاد..." : "Restoring the 3D rose sanctuary..."}
          </p>
        </div>
      )}

      {/* Minimal top-left title overlay */}
      <div className="pointer-events-none fixed top-5 left-5 right-5 flex items-center justify-between z-30">
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#1d111a]/88 border border-[#e5cea0]/30 text-[#fff6f8] text-sm font-medium hover:bg-[#2c1a27] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`} />
            <span>{isAr ? "العودة للقصة" : "Back to Story"}</span>
          </button>
          <div className="hidden sm:block pl-1">
            <h2 className="font-display text-2xl font-semibold text-[#fff6f8] leading-none">
              {isAr ? "حديقة الوردة الأبدية" : "The Eternal Rose Sanctuary"}
            </h2>
            <p className="text-xs text-[#e5cea0] mt-1">
              {isAr ? "اسحب للدوران · قرّب للاستكشاف" : "Drag to orbit · Scroll to zoom"}
            </p>
          </div>
        </div>
      </div>

      {/* Collapsible bottom dock (solid/rgba surface, no backdrop-filter over WebGL) */}
      <div
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,760px)] transition-transform duration-300 ${
          dockOpen ? "translate-y-0" : "translate-y-[calc(100%-36px)]"
        }`}
      >
        <div className="flex justify-center">
          <button
            onClick={() => setDockOpen((v) => !v)}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-t-xl bg-[#1d111a]/92 border border-b-0 border-[#e5cea0]/30 text-[#e5cea0] text-xs font-medium hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? (isAr ? "إخفاء الأدوات" : "Hide Controls") : (isAr ? "إظهار الأدوات" : "Show Controls")}</span>
          </button>
        </div>

        <div className="rounded-2xl bg-[#1d111a]/92 border border-[#e5cea0]/30 px-4 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-3">
          {/* Camera presets */}
          <div className="flex items-center gap-1 bg-[#2c1a27] p-1 rounded-xl">
            {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => {
              const active = preset === key;
              return (
                <button
                  key={key}
                  onClick={() => applyCameraPreset(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#C23B5A] text-white"
                      : "text-[#f2dce2] hover:bg-white/10"
                  }`}
                >
                  {isAr ? CAMERA_PRESETS[key].labelAr : CAMERA_PRESETS[key].labelEn}
                </button>
              );
            })}
          </div>

          {/* Lighting moods */}
          <div className="flex items-center gap-1 bg-[#2c1a27] p-1 rounded-xl">
            <button
              onClick={() => setMood("golden")}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mood === "golden" ? "bg-[#c9a461] text-[#1f1218]" : "text-[#f2dce2] hover:bg-white/10"
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>{isAr ? "ذهبي" : "Golden"}</span>
            </button>
            <button
              onClick={() => setMood("twilight")}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mood === "twilight" ? "bg-[#c9a461] text-[#1f1218]" : "text-[#f2dce2] hover:bg-white/10"
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>{isAr ? "مسائي" : "Twilight"}</span>
            </button>
            <button
              onClick={() => setMood("candlelight")}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mood === "candlelight" ? "bg-[#c9a461] text-[#1f1218]" : "text-[#f2dce2] hover:bg-white/10"
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{isAr ? "شموع" : "Candles"}</span>
            </button>
          </div>

          {/* Dome & petals toggles */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowDome((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                showDome
                  ? "border-[#e5cea0]/60 bg-[#e5cea0]/15 text-[#fff6e5]"
                  : "border-white/15 text-[#d7bcc5] hover:text-white"
              }`}
            >
              {isAr ? "القبة الزجاجية" : "Glass Dome"}
            </button>
            <button
              onClick={() => setPetalBoost((v) => !v)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                petalBoost
                  ? "border-[#e7b1c3]/60 bg-[#C23B5A]/30 text-white"
                  : "border-white/15 text-[#d7bcc5] hover:text-white"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? "البتلات" : "Petals"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
