import * as THREE from "three";
import { createAnimeCharacter, type AnimeCharacterRig } from "./animeCharacter3D";
import {
  createAnimeSkyDome,
  createBirthdayCake3D,
  createContactShadowMesh,
  createContactShadowTexture,
  createFireworkSystem,
  createLanternMesh,
  createPetalSystem,
  createRealisticMoon,
  createRealisticSun,
  createReflectiveWater,
  createRomanticUmbrella,
  createSakuraTree,
  createShootingStar,
  createSoftGlowTexture,
  createStonePathTexture,
  createWoodPlankTexture,
} from "./sceneAssets3D";
import type { CinemaSceneId } from "../types";

export interface BuiltCinemaScene {
  scene: THREE.Scene;
  camPos: THREE.Vector3;
  camTarget: THREE.Vector3;
  update: (dt: number, elapsed: number, sceneTime: number) => void;
  triggerInteract: (elapsed: number) => void;
  setState?: (state: string) => void;
  dispose: () => void;
}

/** Shared lighting helper ensuring warm/cool contrast + tight shadow frustum */
function addThreePointRig(
  scene: THREE.Scene,
  keyColor: string,
  keyIntensity: number,
  keyPos: [number, number, number],
  hemiSky: string,
  hemiGround: string,
  hemiIntensity: number,
  rimColor: string,
  rimIntensity: number,
  rimPos: [number, number, number],
  isSoftwareGl: boolean
) {
  const hemi = new THREE.HemisphereLight(hemiSky, hemiGround, hemiIntensity);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(keyColor, keyIntensity);
  key.position.set(...keyPos);
  if (!isSoftwareGl) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 36;
    const d = 10;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
  }
  scene.add(key);

  const rim = new THREE.DirectionalLight(rimColor, rimIntensity);
  rim.position.set(...rimPos);
  scene.add(rim);
}

/** Bridge helper returning exact deck height Y along curved wooden bridge */
function bridgeHeightAt(x: number): number {
  const halfLen = 5.6;
  const t = THREE.MathUtils.clamp(x / halfLen, -1, 1);
  return 0.55 + Math.cos(t * Math.PI * 0.5) * 1.15;
}

export function buildCinemaScene(
  id: CinemaSceneId,
  isSoftwareGl: boolean,
  onFireworkSound?: () => void
): BuiltCinemaScene {
  const scene = new THREE.Scene();
  const disposables: Array<{ dispose: () => void }> = [];
  const camPos = new THREE.Vector3(0, 2.2, 6.2);
  const camTarget = new THREE.Vector3(0, 1.15, 0);

  const shadowTex = createContactShadowTexture();
  disposables.push(shadowTex);

  const boy: AnimeCharacterRig = createAnimeCharacter("boy");
  const hafsa: AnimeCharacterRig = createAnimeCharacter("hafsa");
  scene.add(boy.root, hafsa.root);

  const boyShadow = createContactShadowMesh(shadowTex, 0.45);
  const hafsaShadow = createContactShadowMesh(shadowTex, 0.44);
  boy.root.add(boyShadow);
  hafsa.root.add(hafsaShadow);

  const reg = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };
  const regList = (list: Array<{ dispose: () => void }>) => list.forEach((d) => disposables.push(d));

  let updateImpl: (dt: number, elapsed: number, sceneTime: number) => void = () => {};
  let interactImpl: (elapsed: number) => void = () => {};
  let setStateImpl: ((state: string) => void) | undefined = undefined;

  if (id === "sakura") {
    // Realistic bright daytime sky with warm Mie solar scattering, crisp golden sun & sunlit drifting clouds
    const sunDir = new THREE.Vector3(0.30, 0.24, -0.92).normalize();
    scene.fog = new THREE.FogExp2("#ECDDE3", 0.017);
    const sky = createAnimeSkyDome("#2C6ED1", "#7EB8F0", "#FFE5CC", 0.0, {
      sunDir,
      sunIntensity: 1.18,
      sunColor: "#FFF1CF",
      clouds: 0.44,
      cloudTint: "#FFFDF9",
      cloudShadow: "#A9BDD6",
    });
    scene.add(sky.mesh);
    reg(sky.mesh.geometry);
    reg(sky.material);

    const sunFlare = createRealisticSun(sunDir, 62, 24);
    scene.add(sunFlare.sprite);
    regList(sunFlare.disposables);

    addThreePointRig(
      scene,
      "#FFE5B8", 2.45, [11, 11, -14],
      "#FFEBF2", "#8E6F78", 1.2,
      "#FFF3DC", 1.15, [2, 6, 10],
      isSoftwareGl
    );

    // Meadow ground + soft stone blossom walkway
    const grassMat = reg(new THREE.MeshStandardMaterial({ color: "#9EC29A", roughness: 0.92 }));
    const ground = new THREE.Mesh(reg(new THREE.CircleGeometry(42, 32)), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const pathTex = reg(createStonePathTexture("#EAD2DA", "#F8ECEF", false));
    const pathMat = reg(new THREE.MeshStandardMaterial({ map: pathTex, roughness: 0.78 }));
    const walkway = new THREE.Mesh(reg(new THREE.PlaneGeometry(3.6, 26)), pathMat);
    walkway.rotation.x = -Math.PI / 2;
    walkway.position.y = 0.02;
    walkway.receiveShadow = true;
    scene.add(walkway);

    // Row of sculpted sakura trees framing a natural blossom avenue
    const treeCoords: Array<[number, number, number, number]> = [
      [-3.4, -2.5, 4.9, 1.2], [3.6, -2.0, 5.1, 2.3],
      [-3.8, 2.2, 4.5, 3.4], [3.8, 2.8, 4.8, 4.1],
      [-4.6, -7.2, 5.4, 5.2], [4.5, -7.0, 5.2, 6.4],
      [-1.8, -10.5, 5.0, 7.1], [2.4, -10.2, 4.9, 8.2],
    ];
    for (const [x, z, h, seed] of treeCoords) {
      const t = createSakuraTree(h, seed, isSoftwareGl ? 65 : 95);
      t.group.position.set(x, 0, z);
      scene.add(t.group);
      regList(t.disposables);
    }

    // Romantic wooden park bench beside the path
    const woodMat = reg(new THREE.MeshStandardMaterial({ color: "#8C5D47", roughness: 0.76 }));
    const ironMat = reg(new THREE.MeshStandardMaterial({ color: "#3D2B31", roughness: 0.4, metalness: 0.7 }));
    const bench = new THREE.Group();
    bench.position.set(2.2, 0, -1.0);
    bench.rotation.y = -0.35;
    const seat = new THREE.Mesh(reg(new THREE.BoxGeometry(1.5, 0.08, 0.48)), woodMat);
    seat.position.y = 0.44;
    const back = new THREE.Mesh(reg(new THREE.BoxGeometry(1.5, 0.42, 0.06)), woodMat);
    back.position.set(0, 0.72, -0.22);
    back.rotation.x = -0.14;
    for (const lx of [-0.62, 0.62]) {
      const leg = new THREE.Mesh(reg(new THREE.BoxGeometry(0.08, 0.44, 0.44)), ironMat);
      leg.position.set(lx, 0.22, 0);
      bench.add(leg);
    }
    bench.add(seat, back);
    scene.add(bench);

    // Floating cherry blossom petals
    const petals = createPetalSystem(isSoftwareGl ? 120 : 240, 14, 7.5);
    scene.add(petals.mesh);
    disposables.push(petals);

    let gustBoost = 0;
    let sakuraState: "asking" | "refused" | "accepted" = "asking";
    let walkStartElapsed = 0;
    let walkZ = 0.2;
    let currentBx = -2.9;
    let currentHx = 2.9;

    setStateImpl = (nextState: string) => {
      if (nextState === "accepted" && sakuraState !== "accepted") {
        sakuraState = "accepted";
        walkStartElapsed = 0;
        gustBoost = 3.0;
      } else if (nextState === "refused") {
        sakuraState = "refused";
      } else if (nextState === "asking") {
        sakuraState = "asking";
        walkStartElapsed = 0;
        walkZ = 0.2;
      }
    };

    interactImpl = () => {
      gustBoost = 2.6;
    };

    updateImpl = (dt, elapsed, t) => {
      sky.material.uniforms.uTime.value = elapsed;
      gustBoost = Math.max(0, gustBoost - dt * 1.0);
      petals.update(dt, elapsed, gustBoost);

      if (sakuraState === "accepted") {
        // Accepted! Move smoothly side-by-side and stroll happily down the sakura avenue together
        walkStartElapsed += dt;
        currentBx = THREE.MathUtils.lerp(currentBx, -0.31, dt * 2.6);
        currentHx = THREE.MathUtils.lerp(currentHx, 0.31, dt * 2.6);

        // Stroll gracefully down the avenue and loop gently so it never leaves the park
        walkZ = 0.2 - Math.min(walkStartElapsed, 10) * 0.72;
        if (walkZ < -6.8) {
          walkZ = 0.8;
          walkStartElapsed = 0.6;
        }

        boy.root.position.set(currentBx, 0, walkZ);
        hafsa.root.position.set(currentHx, 0, walkZ);
        boy.root.rotation.y = Math.PI - 0.08;
        hafsa.root.rotation.y = Math.PI + 0.08;

        boy.playAction("walk", 0.4);
        hafsa.playAction("walk", 0.4);
        boy.setExpression("happy");
        hafsa.setExpression(walkStartElapsed > 2.2 ? "blush" : "happy");

        boy.update(dt, elapsed, 0.55 + gustBoost * 0.45);
        hafsa.update(dt, elapsed, 0.65 + gustBoost * 0.45);

        // Warm cinematic camera gliding softly in front of them as they walk together
        const orbitA = Math.sin(walkStartElapsed * 0.28) * 0.35;
        camPos.set(
          Math.sin(orbitA) * 3.4,
          1.62 + Math.sin(elapsed * 0.35) * 0.12,
          walkZ - 3.35
        );
        camTarget.set(0, 1.08, walkZ + 0.1);
        return;
      }

      if (t < 4.2) {
        // Initial entrance: walking toward each other beneath the cherry blossoms
        const walkPhase = Math.min(1, t / 4.2);
        const ease = walkPhase * walkPhase * (3 - 2 * walkPhase);
        currentBx = THREE.MathUtils.lerp(-2.9, -0.62, ease);
        currentHx = THREE.MathUtils.lerp(2.9, 0.62, ease);
        boy.root.position.set(currentBx, 0, 0.2);
        hafsa.root.position.set(currentHx, 0, 0.2);
        boy.root.rotation.y = Math.PI / 2;
        hafsa.root.rotation.y = -Math.PI / 2;

        boy.playAction("walk", 0.35);
        hafsa.playAction("walk", 0.35);
        boy.setExpression("smile");
        hafsa.setExpression("smile");
      } else if (sakuraState === "refused") {
        // Shy gentle reaction if she declines at first
        currentBx = THREE.MathUtils.lerp(currentBx, -0.82, dt * 2.4);
        currentHx = THREE.MathUtils.lerp(currentHx, 0.72, dt * 2.4);
        boy.root.position.set(currentBx, 0, 0.2);
        hafsa.root.position.set(currentHx, 0, 0.2);
        boy.root.rotation.y = Math.PI / 2 - 0.16;
        hafsa.root.rotation.y = -Math.PI / 2 + 0.28;

        boy.playAction("idle", 0.45);
        hafsa.playAction("idle", 0.45);
        boy.setExpression("neutral");
        hafsa.setExpression("blush");
      } else {
        // Met face-to-face! He waves warmly and asks her to go for a walk
        currentBx = THREE.MathUtils.lerp(currentBx, -0.62, dt * 2.8);
        currentHx = THREE.MathUtils.lerp(currentHx, 0.62, dt * 2.8);
        boy.root.position.set(currentBx, 0, 0.2);
        hafsa.root.position.set(currentHx, 0, 0.2);
        boy.root.rotation.y = Math.PI / 2 - 0.12;
        hafsa.root.rotation.y = -Math.PI / 2 + 0.12;

        if (t < 6.4) {
          boy.playAction("wave", 0.45);
          hafsa.playAction("wave", 0.45);
          boy.setExpression("smile");
          hafsa.setExpression("happy");
        } else {
          boy.playAction("offerHand", 0.45);
          hafsa.playAction("idle", 0.45);
          boy.setExpression("smile");
          hafsa.setExpression("blush");
        }
      }

      boy.update(dt, elapsed, 0.45 + gustBoost * 0.4);
      hafsa.update(dt, elapsed, 0.55 + gustBoost * 0.4);

      const orbitA = Math.sin(t * 0.22) * 0.45;
      const dist = t < 4.2 ? 6.0 : 4.0 + Math.sin(t * 0.18) * 0.3;
      camPos.set(Math.sin(orbitA) * dist, 1.8 + Math.sin(t * 0.25) * 0.16, Math.cos(orbitA) * dist);
      camTarget.set(0, 1.12, 0.15);
    };
  } else if (id === "moonlight") {
    const moonPos = new THREE.Vector3(0, 12.5, -46);
    const moonDir = moonPos.clone().normalize();
    scene.fog = new THREE.FogExp2("#0B142B", 0.021);
    const sky = createAnimeSkyDome("#04091A", "#0F1D40", "#243963", 1.45, {
      milkyWay: 0.72,
      clouds: 0.34,
      cloudTint: "#5B74A3",
      cloudShadow: "#14203C",
      moonGlowDir: moonDir,
      moonGlowStrength: 1.05,
    });
    scene.add(sky.mesh);
    reg(sky.mesh.geometry);
    reg(sky.material);

    addThreePointRig(
      scene,
      "#C8DAFF", 1.9, [0, 12, -16],
      "#6F8FD6", "#161B2E", 0.95,
      "#FFD59E", 1.1, [4, 4, 6],
      isSoftwareGl
    );

    // Photorealistic 3D Full Moon with lunar maria, craters & atmospheric halo
    const moon = createRealisticMoon(4.2, {
      phaseAngle: 0.14,
      haloScale: 24,
      haloOpacity: 0.65,
      tint: "#FFF6E6",
    });
    moon.group.position.copy(moonPos);
    scene.add(moon.group);
    regList(moon.disposables);

    const shootingStar = createShootingStar();
    scene.add(shootingStar.mesh);
    regList(shootingStar.disposables);

    // Reflective shimmering river below bridge aligned with real moon direction
    const water = createReflectiveWater(80, 60, "#0A142D", "#2B467C", "#FFEFC8");
    water.material.uniforms.uMoonDir.value.copy(moonDir);
    water.mesh.position.y = -0.05;
    scene.add(water.mesh);
    reg(water.mesh.geometry);
    reg(water.material);

    // Arched romantic wooden bridge
    const woodTex = reg(createWoodPlankTexture(true));
    const woodMat = reg(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.65 }));
    const railMat = reg(new THREE.MeshStandardMaterial({ color: "#4D312C", roughness: 0.55 }));
    const goldMat = reg(new THREE.MeshStandardMaterial({ color: "#E2C07A", roughness: 0.28, metalness: 0.85 }));

    const bridgeGroup = new THREE.Group();
    const segs = 22;
    const halfLen = 5.6;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const x = THREE.MathUtils.lerp(-halfLen, halfLen, t0);
      const y = bridgeHeightAt(x);
      const slope = Math.atan2(bridgeHeightAt(x + 0.15) - bridgeHeightAt(x - 0.15), 0.3);
      const plank = new THREE.Mesh(reg(new THREE.BoxGeometry(0.62, 0.14, 2.9)), woodMat);
      plank.position.set(x, y - 0.07, 0);
      plank.rotation.z = slope;
      plank.receiveShadow = true;
      bridgeGroup.add(plank);
    }
    // Bridge posts & glowing warm lanterns on both sides
    for (const side of [-1.32, 1.32]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 16; i++) {
        const x = THREE.MathUtils.lerp(-halfLen, halfLen, i / 16);
        pts.push(new THREE.Vector3(x, bridgeHeightAt(x) + 0.92, side));
      }
      const railGeo = reg(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.055, 8, false));
      bridgeGroup.add(new THREE.Mesh(railGeo, railMat));

      for (const px of [-4.6, -2.3, 0, 2.3, 4.6]) {
        const py = bridgeHeightAt(px);
        const post = new THREE.Mesh(reg(new THREE.BoxGeometry(0.12, 1.05, 0.12)), railMat);
        post.position.set(px, py + 0.5, side);
        bridgeGroup.add(post);

        if (px === -4.6 || px === 0 || px === 4.6) {
          const cap = new THREE.Mesh(reg(new THREE.BoxGeometry(0.22, 0.06, 0.22)), goldMat);
          cap.position.set(px, py + 1.06, side);
          bridgeGroup.add(cap);
          const l = createLanternMesh("#FFD180");
          l.group.scale.setScalar(0.82);
          l.group.position.set(px, py + 1.08, side);
          bridgeGroup.add(l.group);
          regList(l.disposables);
        }
      }
    }
    scene.add(bridgeGroup);

    const bridgeLight = new THREE.PointLight("#FFCB80", 2.2, 9, 1.4);
    bridgeLight.position.set(0, 2.9, 0.6);
    scene.add(bridgeLight);

    // Distant silhouette banks
    const bankMat = reg(new THREE.MeshStandardMaterial({ color: "#141D35", roughness: 0.95 }));
    for (const bx of [-10, 10]) {
      const bank = new THREE.Mesh(reg(new THREE.BoxGeometry(10, 1.1, 24)), bankMat);
      bank.position.set(bx, 0.1, -1.5);
      scene.add(bank);
    }

    let rippleBoost = 1.0;
    interactImpl = () => {
      rippleBoost = 2.8;
    };

    updateImpl = (dt, elapsed, t) => {
      rippleBoost = THREE.MathUtils.lerp(rippleBoost, 1.0, dt * 1.4);
      sky.material.uniforms.uTime.value = elapsed;
      shootingStar.update(elapsed);
      water.material.uniforms.uTime.value = elapsed;
      water.material.uniforms.uRippleBoost.value = rippleBoost;

      // Couple walks gracefully across the arched bridge side-by-side
      const prog = (t % 18) / 18;
      const walkX = THREE.MathUtils.lerp(-3.8, 3.8, prog);
      const y = bridgeHeightAt(walkX);
      const slope = Math.atan2(bridgeHeightAt(walkX + 0.12) - bridgeHeightAt(walkX - 0.12), 0.24);

      boy.root.position.set(walkX, y, -0.34);
      hafsa.root.position.set(walkX + 0.05, y, 0.34);
      boy.root.rotation.set(0, Math.PI / 2, slope * 0.15);
      hafsa.root.rotation.set(0, Math.PI / 2, slope * 0.15);

      boy.playAction("walk", 0.35);
      hafsa.playAction("walk", 0.35);
      boy.setExpression("smile");
      hafsa.setExpression("blush");
      boy.update(dt, elapsed, 0.4);
      hafsa.update(dt, elapsed, 0.5);

      camPos.set(walkX + Math.sin(t * 0.22) * 1.4, y + 1.9, 5.1);
      camTarget.set(walkX + 0.3, y + 1.05, 0);
    };
  } else if (id === "dance") {
    scene.fog = new THREE.FogExp2("#382034", 0.025);
    const danceMoonPos = new THREE.Vector3(16, 16, -46);
    const danceMoonDir = danceMoonPos.clone().normalize();
    // Realistic Mediterranean Italian twilight sky with fading dusk sun, Milky Way & crescent moon
    const sky = createAnimeSkyDome("#0A102E", "#3B284E", "#C46D52", 1.15, {
      sunDir: new THREE.Vector3(-0.55, 0.03, -0.83).normalize(),
      sunIntensity: 0.42,
      sunColor: "#FFB584",
      milkyWay: 0.42,
      clouds: 0.34,
      cloudTint: "#C48B8E",
      cloudShadow: "#2D213C",
      moonGlowDir: danceMoonDir,
      moonGlowStrength: 0.72,
    });
    scene.add(sky.mesh);
    reg(sky.mesh.geometry);
    reg(sky.material);

    const danceMoon = createRealisticMoon(2.4, {
      phaseAngle: 0.85,
      haloScale: 13,
      haloOpacity: 0.46,
      tint: "#FFF2D8",
    });
    danceMoon.group.position.copy(danceMoonPos);
    scene.add(danceMoon.group);
    regList(danceMoon.disposables);

    addThreePointRig(
      scene,
      "#FFD59E", 2.55, [5, 10, 6],
      "#F0A88A", "#2C181C", 1.05,
      "#B8C8FF", 1.25, [-6, 6, -5],
      isSoftwareGl
    );

    // Warm Italian travertine cobblestone piazza floor
    const piazzaTex = reg(createStonePathTexture("#C7A384", "#E6CDB5", false));
    piazzaTex.repeat.set(5, 5);
    const floorMat = reg(new THREE.MeshStandardMaterial({
      map: piazzaTex,
      roughness: 0.62,
      metalness: 0.05,
    }));
    const floor = new THREE.Mesh(reg(new THREE.CylinderGeometry(7.2, 7.6, 0.36, 40)), floorMat);
    floor.position.y = -0.18;
    floor.receiveShadow = true;
    scene.add(floor);

    // Inlaid Tuscan terracotta & champagne-gold central dance medallion
    const terracottaMat = reg(new THREE.MeshStandardMaterial({ color: "#B85A43", roughness: 0.58 }));
    const marbleMat = reg(new THREE.MeshStandardMaterial({ color: "#F6EAE0", roughness: 0.34, metalness: 0.08 }));
    const goldMat = reg(new THREE.MeshStandardMaterial({ color: "#DFBA72", roughness: 0.24, metalness: 0.85 }));

    const medallion = new THREE.Mesh(reg(new THREE.CylinderGeometry(2.85, 2.85, 0.02, 36)), marbleMat);
    medallion.position.y = 0.01;
    medallion.receiveShadow = true;
    scene.add(medallion);

    const terraRing = new THREE.Mesh(reg(new THREE.RingGeometry(2.35, 2.82, 36)), terracottaMat);
    terraRing.rotation.x = -Math.PI / 2;
    terraRing.position.y = 0.022;
    scene.add(terraRing);

    const goldRing = new THREE.Mesh(reg(new THREE.TorusGeometry(2.86, 0.042, 8, 48)), goldMat);
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 0.026;
    scene.add(goldRing);

    // Warm Italian stucco villa arched colonnade curving behind the piazza
    const stuccoMat = reg(new THREE.MeshStandardMaterial({ color: "#EBD1B3", roughness: 0.84 }));
    const warmWindowMat = reg(new THREE.MeshStandardMaterial({
      color: "#FFE3A6",
      emissive: "#FFAA44",
      emissiveIntensity: 0.85,
      roughness: 0.4,
    }));
    const shutterMat = reg(new THREE.MeshStandardMaterial({ color: "#3D6348", roughness: 0.72 }));
    const roofTileMat = reg(new THREE.MeshStandardMaterial({ color: "#B14E38", roughness: 0.78 }));
    const bougainvilleaMat = reg(new THREE.MeshStandardMaterial({ color: "#D64F7B", roughness: 0.82 }));
    const vineLeafMat = reg(new THREE.MeshStandardMaterial({ color: "#3E6B42", roughness: 0.86 }));
    const cypressMat = reg(new THREE.MeshStandardMaterial({ color: "#274734", roughness: 0.9 }));

    const villaRadius = 6.2;
    const archGeo = reg(new THREE.TorusGeometry(1.15, 0.22, 8, 18, Math.PI));
    const pillarGeo = reg(new THREE.CylinderGeometry(0.18, 0.22, 2.75, 12));
    const wallTopGeo = reg(new THREE.BoxGeometry(2.9, 2.4, 0.48));
    const corniceGeo = reg(new THREE.BoxGeometry(3.1, 0.22, 0.68));
    const winGeo = reg(new THREE.BoxGeometry(0.68, 1.05, 0.08));
    const shutterGeo = reg(new THREE.BoxGeometry(0.24, 1.05, 0.10));
    const blossomGeo = reg(new THREE.DodecahedronGeometry(0.22, 0));

    // 7 Italian arched villa bays wrapping cleanly behind & beside the dance floor
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i - 3) * 0.42;
      const vx = Math.sin(a) * villaRadius;
      const vz = Math.cos(a) * villaRadius;
      const bay = new THREE.Group();
      bay.position.set(vx, 0, vz);
      bay.lookAt(0, 0, 0);

      // Left & right colonnade pillars
      for (const px of [-1.15, 1.15]) {
        const p = new THREE.Mesh(pillarGeo, stuccoMat);
        p.position.set(px, 1.375, 0);
        p.castShadow = true;
        bay.add(p);
      }

      // Classical curved Roman archway
      const arch = new THREE.Mesh(archGeo, stuccoMat);
      arch.position.set(0, 2.75, 0);
      bay.add(arch);

      // Upper warm stucco facade + glowing shuttered Italian window
      const upper = new THREE.Mesh(wallTopGeo, stuccoMat);
      upper.position.set(0, 4.95, -0.05);
      bay.add(upper);

      const cornice = new THREE.Mesh(corniceGeo, roofTileMat);
      cornice.position.set(0, 6.22, 0.04);
      bay.add(cornice);

      const midTrim = new THREE.Mesh(corniceGeo, roofTileMat);
      midTrim.scale.set(1, 0.55, 0.85);
      midTrim.position.set(0, 3.82, 0.06);
      bay.add(midTrim);

      const win = new THREE.Mesh(winGeo, warmWindowMat);
      win.position.set(0, 4.95, 0.21);
      bay.add(win);

      for (const sx of [-0.47, 0.47]) {
        const sh = new THREE.Mesh(shutterGeo, shutterMat);
        sh.position.set(sx, 4.95, 0.22);
        bay.add(sh);
      }

      // Hanging pink/magenta bougainvillea blooms along the archway
      for (let b = 0; b < 5; b++) {
        const ang = (b / 4) * Math.PI;
        const fl = new THREE.Mesh(blossomGeo, b % 2 === 0 ? bougainvilleaMat : vineLeafMat);
        fl.position.set(Math.cos(ang) * 1.12, 2.75 + Math.sin(ang) * 1.12, 0.25);
        fl.scale.setScalar(0.85 + (b % 2) * 0.28);
        bay.add(fl);
      }

      scene.add(bay);
    }

    // Mediterranean cypress trees framing the Italian piazza skyline
    const cypressTrunkGeo = reg(new THREE.CylinderGeometry(0.10, 0.14, 1.2, 6));
    const cypressCrownGeo = reg(new THREE.ConeGeometry(0.58, 4.6, 8));
    const cypressPositions: Array<[number, number, number]> = [
      [-6.8, -5.2, 1.0],
      [6.8, -5.0, 1.12],
      [-5.6, -7.8, 1.25],
      [5.5, -7.6, 1.18],
      [-1.4, -8.5, 1.3],
      [1.8, -8.2, 1.22],
    ];
    for (const [cx, cz, sc] of cypressPositions) {
      const cy = new THREE.Group();
      const tr = new THREE.Mesh(cypressTrunkGeo, terracottaMat);
      tr.position.y = 0.6;
      const cr = new THREE.Mesh(cypressCrownGeo, cypressMat);
      cr.position.y = 3.2;
      cy.add(tr, cr);
      cy.position.set(cx, 0, cz);
      cy.scale.setScalar(sc);
      scene.add(cy);
    }

    // Wrought-iron piazza string-light posts + warm Italian café festoon lights overhead!
    const ironPostMat = reg(new THREE.MeshStandardMaterial({ color: "#262028", roughness: 0.36, metalness: 0.85 }));
    const bulbGeo = reg(new THREE.SphereGeometry(0.065, 8, 8));
    const bulbMat = reg(new THREE.MeshBasicMaterial({ color: "#FFE59E" }));
    const postPts: THREE.Vector3[] = [];
    const postCount = 6;
    for (let i = 0; i < postCount; i++) {
      const a = (i / postCount) * Math.PI * 2 + 0.3;
      const px = Math.cos(a) * 4.55;
      const pz = Math.sin(a) * 4.55;
      const post = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.055, 0.085, 3.85, 8)), ironPostMat);
      post.position.set(px, 1.925, pz);
      post.castShadow = true;
      scene.add(post);

      const lamp = createLanternMesh("#FFD885");
      lamp.group.scale.setScalar(0.68);
      lamp.group.position.set(px, 3.85, pz);
      scene.add(lamp.group);
      regList(lamp.disposables);

      postPts.push(new THREE.Vector3(px, 3.72, pz));
    }

    // Crisscrossing catenary festoon light strands glowing right above the dancing couple
    const stringPairs: Array<[number, number]> = [
      [0, 3], [1, 4], [2, 5],
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0],
    ];
    for (const [iA, iB] of stringPairs) {
      const pA = postPts[iA];
      const pB = postPts[iB];
      const mid = pA.clone().lerp(pB, 0.5);
      mid.y -= iA % 3 === (iB % 3) ? 0.45 : 0.32;
      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
      const wire = new THREE.Mesh(reg(new THREE.TubeGeometry(curve, 12, 0.012, 4, false)), ironPostMat);
      scene.add(wire);
      const bulbsOnStrand = 7;
      for (let k = 1; k < bulbsOnStrand; k++) {
        const bp = curve.getPoint(k / bulbsOnStrand);
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.copy(bp);
        bulb.position.y -= 0.06;
        scene.add(bulb);
      }
    }

    // Floating warm golden piazza firefly/sparkle motes
    const sparkleCount = 120;
    const sPos = new Float32Array(sparkleCount * 3);
    for (let i = 0; i < sparkleCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.0 + Math.random() * 4.2;
      sPos[i * 3] = Math.cos(a) * r;
      sPos[i * 3 + 1] = 0.45 + Math.random() * 3.5;
      sPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const sGeo = reg(new THREE.BufferGeometry());
    sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
    const sTex = reg(createSoftGlowTexture());
    const sMat = reg(new THREE.PointsMaterial({
      size: 0.22,
      map: sTex,
      color: "#FFE099",
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sparkles = new THREE.Points(sGeo, sMat);
    scene.add(sparkles);

    const spot = new THREE.PointLight("#FFD29B", 3.1, 13, 1.2);
    spot.position.set(0, 4.1, 0);
    scene.add(spot);

    let danceBoost = 0;
    let danceState: "asking" | "refused" | "accepted" = "asking";
    let acceptElapsed = 0;
    let currentSep = 0.72;
    let currentSideOffset = 0;
    let currentCamDist = 4.65;
    let currentCamY = 1.95;

    setStateImpl = (nextState: string) => {
      if (nextState === "accepted" && danceState !== "accepted") {
        danceState = "accepted";
        acceptElapsed = 0;
        danceBoost = 2.6;
      } else if (nextState === "refused") {
        danceState = "refused";
        danceBoost = 0;
      } else if (nextState === "asking") {
        danceState = "asking";
        acceptElapsed = 0;
        currentSep = 0.72;
        currentSideOffset = 0;
      }
    };

    interactImpl = () => {
      danceBoost = 2.2;
    };

    updateImpl = (dt, elapsed, t) => {
      danceBoost = Math.max(0, danceBoost - dt * 0.85);
      sky.material.uniforms.uTime.value = elapsed;
      sparkles.rotation.y += dt * (danceState === "accepted" ? 0.42 + danceBoost * 0.35 : 0.16);
      spot.intensity =
        (danceState === "accepted" ? 3.5 : 2.7) +
        Math.sin(elapsed * 2.6) * 0.32 +
        danceBoost * 0.7;

      if (danceState === "asking") {
        currentSep = THREE.MathUtils.lerp(currentSep, 0.72, dt * 3.0);
        currentSideOffset = THREE.MathUtils.lerp(currentSideOffset, 0, dt * 3.0);
        boy.root.position.set(-currentSep, 0, 0);
        hafsa.root.position.set(currentSep, 0, 0);
        boy.root.rotation.set(0, Math.PI / 2, 0);
        hafsa.root.rotation.set(0, -Math.PI / 2, 0);
        boy.playAction("offerHand", 0.38);
        hafsa.playAction("idle", 0.38);
        boy.setExpression("smile");
        hafsa.setExpression("blush");

        currentCamDist = THREE.MathUtils.lerp(currentCamDist, 4.45, dt * 2.4);
        currentCamY = THREE.MathUtils.lerp(currentCamY, 1.85, dt * 2.4);
        const camA = Math.sin(t * 0.22) * 0.42;
        camPos.set(
          Math.sin(camA) * currentCamDist,
          currentCamY + Math.sin(t * 0.35) * 0.12,
          Math.cos(camA) * currentCamDist
        );
        camTarget.set(0, 1.12, 0);
      } else if (danceState === "refused") {
        currentSep = THREE.MathUtils.lerp(currentSep, 0.84, dt * 2.4);
        currentSideOffset = THREE.MathUtils.lerp(currentSideOffset, 0, dt * 2.4);
        boy.root.position.set(-currentSep, 0, 0);
        hafsa.root.position.set(currentSep, 0, 0);
        boy.root.rotation.set(0, Math.PI / 2 - 0.18, 0);
        hafsa.root.rotation.set(0, -Math.PI / 2 + 0.32, 0);
        boy.playAction("idle", 0.45);
        hafsa.playAction("idle", 0.45);
        boy.setExpression("neutral");
        hafsa.setExpression("blush");

        currentCamDist = THREE.MathUtils.lerp(currentCamDist, 4.65, dt * 2.0);
        currentCamY = THREE.MathUtils.lerp(currentCamY, 1.9, dt * 2.0);
        const camA = Math.sin(t * 0.16) * 0.3;
        camPos.set(
          Math.sin(camA) * currentCamDist,
          currentCamY,
          Math.cos(camA) * currentCamDist
        );
        camTarget.set(0, 1.12, 0);
      } else {
        // Accepted! Close-hold romantic Italian waltz beneath the warm piazza string lights
        acceptElapsed += dt;
        const approachDone = acceptElapsed > 1.3;

        // Subtle romantic Italian dip/lean-out flourish every 8.5 seconds!
        const dipCycle = (acceptElapsed - 2.6) % 8.5;
        const dipWeight =
          acceptElapsed > 2.6 && dipCycle >= 0 && dipCycle < 2.2
            ? Math.sin((dipCycle / 2.2) * Math.PI)
            : 0;

        currentSep = THREE.MathUtils.lerp(currentSep, 0.245 + dipWeight * 0.08, dt * 2.6);
        currentSideOffset = THREE.MathUtils.lerp(currentSideOffset, 0.048, dt * 2.6);

        const dtDance = Math.max(0, acceptElapsed - 0.4);
        // Slightly livelier romantic Italian 3/4 rhythm
        const waltzAngle = dtDance * 0.68 + Math.sin(dtDance * 1.45) * 0.09;
        const orbitR = 0.62;
        const centerX = Math.sin(dtDance * 0.30) * orbitR;
        const centerZ = Math.cos(dtDance * 0.30) * orbitR - 0.25;

        const dirX = Math.cos(waltzAngle);
        const dirZ = Math.sin(waltzAngle);
        const perpX = -dirZ;
        const perpZ = dirX;

        const bx = centerX + dirX * currentSep + perpX * currentSideOffset;
        const bz = centerZ + dirZ * currentSep + perpZ * currentSideOffset;
        const hx = centerX - dirX * currentSep - perpX * currentSideOffset;
        const hz = centerZ - dirZ * currentSep - perpZ * currentSideOffset;

        boy.root.position.set(bx, 0, bz);
        hafsa.root.position.set(hx, 0, hz);
        boy.root.lookAt(hx, 0, hz);
        hafsa.root.lookAt(bx, 0, bz);

        // Apply gentle Italian romantic dip tilt right inside local Z/X axes
        if (dipWeight > 0.01) {
          boy.root.rotateX(dipWeight * 0.14);
          hafsa.root.rotateX(-dipWeight * 0.26);
        }

        if (approachDone) {
          boy.playAction("dance", 0.5);
          hafsa.playAction("dance", 0.5);
        } else {
          boy.playAction("walk", 0.3);
          hafsa.playAction("walk", 0.3);
        }
        boy.setExpression("smile");
        hafsa.setExpression(dipWeight > 0.25 || acceptElapsed > 2.0 ? "happy" : "blush");

        // Closer intimate cinematic camera slowly circling beneath the glowing Italian arches
        currentCamDist = THREE.MathUtils.lerp(currentCamDist, 2.85, dt * 1.4);
        currentCamY = THREE.MathUtils.lerp(currentCamY, 1.58, dt * 1.4);
        const camA = acceptElapsed * 0.34;
        camPos.set(
          centerX + Math.sin(camA) * currentCamDist,
          currentCamY + Math.sin(acceptElapsed * 0.45) * 0.14,
          centerZ + Math.cos(camA) * currentCamDist
        );
        camTarget.set(centerX, 1.15, centerZ);
      }

      boy.update(dt, elapsed, danceState === "accepted" ? 0.72 : 0.35);
      hafsa.update(dt, elapsed, danceState === "accepted" ? 1.05 + danceBoost * 0.45 : 0.4);
    };
  } else if (id === "wish") {
    const wishMoonPos = new THREE.Vector3(-14, 19, -46);
    const wishMoonDir = wishMoonPos.clone().normalize();
    scene.fog = new THREE.FogExp2("#101430", 0.021);
    const sky = createAnimeSkyDome("#030614", "#0D1536", "#2E2759", 1.75, {
      milkyWay: 0.95,
      clouds: 0.22,
      cloudTint: "#4F6491",
      cloudShadow: "#101730",
      moonGlowDir: wishMoonDir,
      moonGlowStrength: 0.85,
    });
    scene.add(sky.mesh);
    reg(sky.mesh.geometry);
    reg(sky.material);

    const wishMoon = createRealisticMoon(3.2, {
      phaseAngle: 0.62,
      haloScale: 18,
      haloOpacity: 0.56,
      tint: "#F4F6FF",
    });
    wishMoon.group.position.copy(wishMoonPos);
    scene.add(wishMoon.group);
    regList(wishMoon.disposables);

    const wishShootingStar = createShootingStar();
    scene.add(wishShootingStar.mesh);
    regList(wishShootingStar.disposables);

    addThreePointRig(
      scene,
      "#FFD18C", 2.0, [0, 5, 4],
      "#6B7AC2", "#1B1633", 0.9,
      "#9CB6FF", 1.1, [-6, 6, -8],
      isSoftwareGl
    );

    // Reflective serene twilight lake
    const lake = createReflectiveWater(90, 90, "#0C1530", "#312C59", "#FFD38A");
    lake.mesh.position.y = -0.02;
    scene.add(lake.mesh);
    reg(lake.mesh.geometry);
    reg(lake.material);

    // Wooden dock pier extending out over the lake
    const woodTex = reg(createWoodPlankTexture(true));
    const dockMat = reg(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 }));
    const dock = new THREE.Mesh(reg(new THREE.BoxGeometry(3.2, 0.16, 4.4)), dockMat);
    dock.position.set(0, 0.08, 1.3);
    dock.receiveShadow = true;
    scene.add(dock);

    // Crafted romantic lakeside bench ("korsi") seated firmly on dock top (y = 0.16)
    // Exact seat height puts thighs cleanly on the cushion (hips bone is at y = 0.60 while sitting)
    const benchGroup = new THREE.Group();
    const benchWoodMat = reg(new THREE.MeshStandardMaterial({ color: "#7B4E37", map: woodTex, roughness: 0.64 }));
    const ironMat = reg(new THREE.MeshStandardMaterial({ color: "#2A2330", roughness: 0.38, metalness: 0.82 }));
    const cushionMat = reg(new THREE.MeshStandardMaterial({ color: "#F2B8CB", roughness: 0.9 }));
    const brassMat = reg(new THREE.MeshStandardMaterial({ color: "#D9B46B", roughness: 0.28, metalness: 0.86 }));

    const benchW = 1.78;
    // 4 seat slats (top surface at y = 0.50)
    const slatGeo = reg(new THREE.BoxGeometry(benchW, 0.045, 0.105));
    for (let s = 0; s < 4; s++) {
      const slat = new THREE.Mesh(slatGeo, benchWoodMat);
      slat.position.set(0, 0.478, -0.30 + s * 0.125);
      slat.castShadow = true;
      slat.receiveShadow = true;
      benchGroup.add(slat);
    }

    // Soft blush seat cushion resting snugly on the wooden bench slats
    const cushion = new THREE.Mesh(reg(new THREE.BoxGeometry(benchW - 0.16, 0.038, 0.46)), cushionMat);
    cushion.position.set(0, 0.515, -0.11);
    cushion.receiveShadow = true;
    benchGroup.add(cushion);

    // Tilted wooden backrest slats (+Z side, behind the seated couple facing the lake)
    const backGroup = new THREE.Group();
    backGroup.position.set(0, 0.50, 0.13);
    backGroup.rotation.x = 0.16;
    const backSlatGeo = reg(new THREE.BoxGeometry(benchW, 0.085, 0.035));
    for (let b = 0; b < 3; b++) {
      const bs = new THREE.Mesh(backSlatGeo, benchWoodMat);
      bs.position.set(0, 0.18 + b * 0.125, 0);
      bs.castShadow = true;
      backGroup.add(bs);
    }
    // Backrest support posts
    const postGeo = reg(new THREE.BoxGeometry(0.05, 0.52, 0.05));
    for (const px of [-benchW / 2 + 0.08, benchW / 2 - 0.08]) {
      const post = new THREE.Mesh(postGeo, ironMat);
      post.position.set(px, 0.24, 0.01);
      post.castShadow = true;
      backGroup.add(post);
      const finial = new THREE.Mesh(reg(new THREE.SphereGeometry(0.036, 10, 10)), brassMat);
      finial.position.set(px, 0.52, 0.01);
      backGroup.add(finial);
    }
    benchGroup.add(backGroup);

    // Wrought-iron bench legs & curved armrests grounded cleanly on the dock (y = 0.16)
    const legGeo = reg(new THREE.BoxGeometry(0.055, 0.34, 0.055));
    const sideBarGeo = reg(new THREE.BoxGeometry(0.045, 0.045, 0.50));
    const armGeo = reg(new THREE.BoxGeometry(0.06, 0.038, 0.48));
    const armPostGeo = reg(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 8));
    for (const sx of [-benchW / 2 + 0.08, benchW / 2 - 0.08]) {
      const frontLeg = new THREE.Mesh(legGeo, ironMat);
      frontLeg.position.set(sx, 0.33, -0.31);
      frontLeg.castShadow = true;
      benchGroup.add(frontLeg);

      const backLeg = new THREE.Mesh(legGeo, ironMat);
      backLeg.position.set(sx, 0.33, 0.10);
      backLeg.castShadow = true;
      benchGroup.add(backLeg);

      const rail = new THREE.Mesh(sideBarGeo, ironMat);
      rail.position.set(sx, 0.45, -0.105);
      benchGroup.add(rail);

      const armPost = new THREE.Mesh(armPostGeo, ironMat);
      armPost.position.set(sx, 0.59, -0.28);
      benchGroup.add(armPost);

      const arm = new THREE.Mesh(armGeo, benchWoodMat);
      arm.position.set(sx, 0.70, -0.08);
      arm.castShadow = true;
      benchGroup.add(arm);
    }
    // Lower iron cross brace between left & right legs
    const brace = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.018, 0.018, benchW - 0.16, 8)), ironMat);
    brace.rotation.z = Math.PI / 2;
    brace.position.set(0, 0.26, -0.105);
    benchGroup.add(brace);

    scene.add(benchGroup);

    // Two shoreline lanterns casting warm golden glow symmetrically flanking the bench
    for (const lx of [-1.25, 1.25]) {
      const sl = createLanternMesh("#FFCF82");
      sl.group.position.set(lx, 0.16, -0.65);
      scene.add(sl.group);
      regList(sl.disposables);
    }
    const dockLight = new THREE.PointLight("#FFCB7A", 2.4, 8, 1.3);
    dockLight.position.set(0, 0.9, -0.4);
    scene.add(dockLight);

    // Floating rising sky lanterns!
    const lanterns: Array<{ mesh: THREE.Group; speed: number; phase: number; drift: number }> = [];
    const lanternCount = isSoftwareGl ? 18 : 30;
    for (let i = 0; i < lanternCount; i++) {
      const l = createLanternMesh(i % 2 === 0 ? "#FFD27D" : "#FFB49A");
      l.group.position.set(
        (Math.random() - 0.5) * 14,
        0.5 + Math.random() * 9.5,
        -2.5 - Math.random() * 14
      );
      scene.add(l.group);
      regList(l.disposables);
      lanterns.push({
        mesh: l.group,
        speed: 0.42 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
        drift: 0.2 + Math.random() * 0.25,
      });
    }

    // Hero sky lantern: starts unlit matte cream paper, gets lit with a glowing match, turns bright golden yellow, and is released!
    const heroLantern = createLanternMesh("#FFD026");
    heroLantern.group.scale.setScalar(1.42);
    const unlitPaperColor = new THREE.Color("#E8DFCF");
    const warmAmberColor = new THREE.Color("#FFB833");
    const litYellowColor = new THREE.Color("#FFF294");
    const litEmissiveColor = new THREE.Color("#FFD024");
    heroLantern.bodyMat.color.copy(unlitPaperColor);
    heroLantern.bodyMat.emissive.copy(litEmissiveColor);
    heroLantern.bodyMat.emissiveIntensity = 0;
    heroLantern.flame.visible = false;
    scene.add(heroLantern.group);
    regList(heroLantern.disposables);

    // Warm dynamic point light inside the hero lantern so yellow glow illuminates their faces & bench as it lights up
    const heroLight = new THREE.PointLight("#FFD238", 0, 7.5, 1.35);
    heroLantern.group.add(heroLight);
    heroLight.position.set(0, 0.16, 0);

    // Slender wooden lighting match/taper with live flickering flame tip
    const matchGroup = new THREE.Group();
    const stickGeo = reg(new THREE.CylinderGeometry(0.008, 0.01, 0.24, 6));
    const stickMat = reg(new THREE.MeshStandardMaterial({ color: "#B88B5B", roughness: 0.78 }));
    const stickMesh = new THREE.Mesh(stickGeo, stickMat);
    stickMesh.rotation.z = Math.PI * 0.36;
    matchGroup.add(stickMesh);

    const mFlameGeo = reg(new THREE.SphereGeometry(0.03, 8, 8));
    const mFlameMat = reg(new THREE.MeshBasicMaterial({ color: "#FFDD55" }));
    const mFlame = new THREE.Mesh(mFlameGeo, mFlameMat);
    mFlame.position.set(-0.11, 0.055, 0);
    mFlame.scale.set(0.85, 1.45, 0.85);
    matchGroup.add(mFlame);

    const matchLight = new THREE.PointLight("#FFAA33", 0, 3.2, 1.6);
    matchLight.position.copy(mFlame.position);
    matchGroup.add(matchLight);
    matchGroup.visible = false;
    scene.add(matchGroup);

    // Golden sparks bursting as the lantern ignites and trailing softly as it rises
    const sparkCount = 42;
    const sparkPositions = new Float32Array(sparkCount * 3);
    const sparkSeeds: number[] = [];
    for (let i = 0; i < sparkCount; i++) {
      sparkSeeds.push(Math.random() * Math.PI * 2);
      sparkPositions[i * 3] = 0;
      sparkPositions[i * 3 + 1] = -10;
      sparkPositions[i * 3 + 2] = 0;
    }
    const sparkGeo = reg(new THREE.BufferGeometry());
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPositions, 3));
    const sparkTex = reg(createSoftGlowTexture());
    const sparkMat = reg(
      new THREE.PointsMaterial({
        size: 0.14,
        map: sparkTex,
        color: "#FFE169",
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    scene.add(sparkPoints);

    let extraLaunch = 0;
    let cycleOffset = 0;
    let lastSceneTime = 0;
    const cycleLen = 16.0;

    interactImpl = () => {
      extraLaunch = 2.0;
      // Replay the lighting → yellow glow → release ceremony cleanly on tap (already seated on bench)
      cycleOffset = lastSceneTime;
      const target = lanterns[Math.floor(Math.random() * lanterns.length)];
      target.mesh.position.set((Math.random() - 0.5) * 1.4, 1.25, -0.8);
    };

    updateImpl = (dt, elapsed, t) => {
      lastSceneTime = t;
      extraLaunch = Math.max(0, extraLaunch - dt);
      sky.material.uniforms.uTime.value = elapsed;
      wishShootingStar.update(elapsed);
      lake.material.uniforms.uTime.value = elapsed;

      for (const l of lanterns) {
        l.mesh.position.y += l.speed * dt * (1 + extraLaunch * 0.25);
        l.mesh.position.x += Math.sin(elapsed * 0.6 + l.phase) * l.drift * dt;
        l.mesh.rotation.y += dt * 0.25;
        if (l.mesh.position.y > 12.5) {
          l.mesh.position.y = 0.4;
          l.mesh.position.x = (Math.random() - 0.5) * 14;
          l.mesh.position.z = -2.5 - Math.random() * 12;
        }
      }

      const flicker = 0.92 + Math.sin(elapsed * 18.0) * 0.08 + Math.sin(elapsed * 31.0) * 0.05;

      // Initial entrance: Boy & Hafsa walk gracefully around the side of the bench and sit down on it (0 → 2.4s)
      if (t < 2.4) {
        const wt = THREE.MathUtils.clamp(t / 1.9, 0, 1);
        const easeW = 1 - Math.pow(1 - wt, 3);
        const bx = THREE.MathUtils.lerp(-0.95, -0.38, easeW);
        const hx = THREE.MathUtils.lerp(0.95, 0.38, easeW);
        const bz = THREE.MathUtils.lerp(-1.25, -0.14, easeW);
        const hz = THREE.MathUtils.lerp(-1.25, -0.14, easeW);

        boy.root.position.set(bx, 0.16, bz);
        hafsa.root.position.set(hx, 0.16, hz);

        if (wt < 0.85) {
          // Walking onto the pier toward the bench
          boy.root.rotation.y = THREE.MathUtils.lerp(0.35, Math.PI - 0.22, easeW);
          hafsa.root.rotation.y = THREE.MathUtils.lerp(-0.35, Math.PI + 0.22, easeW);
          boy.playAction("walk", 0.3);
          hafsa.playAction("walk", 0.3);
        } else {
          // Turning to face the lake and settling gently down onto the bench cushion
          boy.root.rotation.y = Math.PI - 0.22;
          hafsa.root.rotation.y = Math.PI + 0.22;
          boy.playAction("sit", 0.45);
          hafsa.playAction("sit", 0.45);
        }
        boy.setExpression("smile");
        hafsa.setExpression("happy");

        matchGroup.visible = false;
        matchLight.intensity = 0;
        heroLantern.group.position.set(0, 0.54, -0.11);
        heroLantern.bodyMat.color.copy(unlitPaperColor);
        heroLantern.bodyMat.emissiveIntensity = 0;
        heroLantern.flame.visible = false;
        heroLight.intensity = 0;
        sparkMat.opacity = 0;

        boy.update(dt, elapsed, 0.4);
        hafsa.update(dt, elapsed, 0.45);

        const angle = Math.PI + Math.sin(t * 0.2) * 0.35;
        camPos.set(Math.sin(angle) * 4.2, 1.85, Math.cos(angle) * 4.2 - 0.2);
        camTarget.set(0, 0.88, -0.25);
        return;
      }

      // Seated firmly side-by-side on the wooden lakeside bench facing out toward the lake (-Z)
      boy.root.position.set(-0.38, 0.16, -0.14);
      hafsa.root.position.set(0.38, 0.16, -0.14);
      boy.root.rotation.y = Math.PI - 0.22;
      hafsa.root.rotation.y = Math.PI + 0.22;

      const phase = (((t - 2.4 - cycleOffset) % cycleLen) + cycleLen) % cycleLen;

      // 0.0 - 2.2s: Holding unlit cream paper lantern while seated on the bench
      // 2.2 - 5.2s: Boy brings glowing match under the lantern to light it
      // 3.1 - 5.3s: Lantern blooms from cream → amber → radiant glowing yellow
      // 5.2 - 8.2s: Holding the bright yellow lantern together happily
      // 8.2 - 16.0s: Releasing it smoothly up into the starry night sky
      let glowFactor = 0;
      let lanternY = 0.72;
      let lanternZ = -0.60;
      let lanternX = 0;
      let sparksActive = 0;

      if (phase < 2.2) {
        glowFactor = 0;
        lanternY = 0.72 + Math.sin(elapsed * 1.4) * 0.018;
        matchGroup.visible = false;
        matchLight.intensity = 0;
        boy.playAction("holdLantern", 0.45);
        hafsa.playAction("holdLantern", 0.45);
        boy.setExpression("smile");
        hafsa.setExpression("smile");
      } else if (phase < 5.2) {
        const lt = (phase - 2.2) / 3.0;
        const approach = THREE.MathUtils.clamp(lt / 0.35, 0, 1);
        const ignite = THREE.MathUtils.clamp((phase - 3.1) / 2.2, 0, 1);
        glowFactor = ignite * ignite * (3 - 2 * ignite);
        sparksActive = THREE.MathUtils.clamp((phase - 3.0) / 0.8, 0, 1);

        lanternY = 0.72 + glowFactor * 0.08 + Math.sin(elapsed * 1.8) * 0.018;
        matchGroup.visible = true;
        const pullBack = lt > 0.82 ? (lt - 0.82) / 0.18 : 0;
        matchGroup.position.set(
          THREE.MathUtils.lerp(-0.24, 0.09, approach) - pullBack * 0.22,
          THREE.MathUtils.lerp(0.68, 0.74, approach) - pullBack * 0.08,
          THREE.MathUtils.lerp(-0.42, -0.58, approach) + pullBack * 0.14
        );
        mFlame.scale.set(0.85 * flicker, 1.55 * flicker, 0.85 * flicker);
        matchLight.intensity = 1.9 * flicker * (1 - pullBack);

        boy.playAction("holdLantern", 0.4);
        hafsa.playAction("holdLantern", 0.4);
        boy.setExpression(ignite > 0.3 ? "happy" : "smile");
        hafsa.setExpression(ignite > 0.25 ? "blush" : "smile");
      } else if (phase < 8.2) {
        matchGroup.visible = false;
        matchLight.intensity = 0;
        glowFactor = 1.0;
        sparksActive = 0.65;
        const liftT = (phase - 5.2) / 3.0;
        lanternY = THREE.MathUtils.lerp(0.80, 1.14, liftT) + Math.sin(elapsed * 1.6) * 0.025;
        lanternZ = THREE.MathUtils.lerp(-0.60, -0.68, liftT);

        boy.playAction("holdLantern", 0.45);
        hafsa.playAction("holdLantern", 0.45);
        boy.setExpression("happy");
        hafsa.setExpression("happy");
      } else {
        matchGroup.visible = false;
        matchLight.intensity = 0;
        glowFactor = 1.0;
        sparksActive = 0.5;
        const rise = phase - 8.2;
        lanternX = Math.sin(rise * 0.55) * 0.55;
        lanternY = 1.14 + rise * 0.78;
        lanternZ = -0.68 - rise * 0.46;

        boy.playAction(rise < 1.6 ? "holdLantern" : "sit", 0.55);
        hafsa.playAction(rise < 1.6 ? "holdLantern" : "sit", 0.55);
        boy.setExpression("smile");
        hafsa.setExpression("happy");
      }

      heroLantern.group.position.set(lanternX, lanternY, lanternZ);
      heroLantern.group.rotation.y = Math.sin(elapsed * 0.7) * 0.25;

      // Smooth cream → amber → radiant glowing yellow paper transition!
      if (glowFactor <= 0.005) {
        heroLantern.bodyMat.color.copy(unlitPaperColor);
        heroLantern.bodyMat.emissiveIntensity = 0;
        heroLantern.flame.visible = false;
        heroLight.intensity = 0;
      } else {
        if (glowFactor < 0.5) {
          heroLantern.bodyMat.color.lerpColors(unlitPaperColor, warmAmberColor, glowFactor * 2);
        } else {
          heroLantern.bodyMat.color.lerpColors(warmAmberColor, litYellowColor, (glowFactor - 0.5) * 2);
        }
        heroLantern.bodyMat.emissive.copy(litEmissiveColor);
        heroLantern.bodyMat.emissiveIntensity = glowFactor * 2.45 * flicker;
        heroLantern.flame.visible = true;
        heroLantern.flame.scale.setScalar(THREE.MathUtils.lerp(0.25, 1.45, glowFactor) * flicker);
        heroLight.intensity = glowFactor * 5.0 * flicker;
      }

      // Animate golden ignition sparks & rising embers around the hero lantern
      const spAttr = sparkGeo.getAttribute("position") as THREE.BufferAttribute;
      const spArr = spAttr.array as Float32Array;
      for (let i = 0; i < sparkCount; i++) {
        if (sparksActive <= 0.01) {
          spArr[i * 3 + 1] = -10;
        } else {
          const life = (elapsed * 1.15 + sparkSeeds[i]) % 1.0;
          const spread = (0.08 + life * 0.36) * (phase < 8.2 ? 1.0 : 0.75);
          const ang = sparkSeeds[i] * 3.1 + elapsed * 1.6;
          spArr[i * 3] = lanternX + Math.cos(ang) * spread;
          spArr[i * 3 + 1] = lanternY + (phase < 8.2 ? 0.05 + life * 0.72 : -life * 0.65);
          spArr[i * 3 + 2] = lanternZ + Math.sin(ang) * spread;
        }
      }
      spAttr.needsUpdate = true;
      sparkMat.opacity = 0.85 * sparksActive;

      boy.update(dt, elapsed, 0.35);
      hafsa.update(dt, elapsed, 0.4);

      const isClosePhase = phase < 8.2;
      if (isClosePhase) {
        // Close front-view over the lake so their faces, bench, match flame, and golden lantern glow are crystal clear
        const targetDist = 3.25;
        const targetCamY = 1.42;
        const angle = Math.PI + Math.sin(t * 0.18) * 0.30;
        camPos.set(
          Math.sin(angle) * targetDist,
          targetCamY + Math.sin(t * 0.25) * 0.08,
          Math.cos(angle) * targetDist - 0.35
        );
        camTarget.set(0, 0.96, -0.45);
      } else {
        // Released! Arc gracefully around the side of the bench behind & low so the camera tilts UP into the starry sky
        const riseT = THREE.MathUtils.clamp((phase - 8.2) / 3.0, 0, 1);
        const easeRise = riseT * riseT * (3 - 2 * riseT);
        const arcAngle = Math.PI + easeRise * Math.PI;
        const arcDist = THREE.MathUtils.lerp(3.25, 3.05, easeRise);
        const swayX = Math.sin(t * 0.18) * 0.55 * easeRise;
        camPos.set(
          Math.sin(arcAngle) * arcDist + swayX,
          THREE.MathUtils.lerp(1.42, 0.92, easeRise),
          Math.cos(arcAngle) * arcDist - 0.15
        );
        camTarget.set(
          lanternX * 0.55,
          THREE.MathUtils.lerp(1.0, Math.min(5.2, lanternY * 0.85), easeRise),
          THREE.MathUtils.lerp(-0.6, Math.max(-5.5, lanternZ * 0.85), easeRise)
        );
      }
    };
  } else if (id === "umbrella") {
    scene.fog = new THREE.FogExp2("#1C2740", 0.032);
    const sky = createAnimeSkyDome("#0C1426", "#1B2844", "#394662", 0.08, {
      clouds: 0.88,
      cloudTint: "#4C5C7D",
      cloudShadow: "#141D32",
      moonGlowDir: new THREE.Vector3(-0.22, 0.36, -0.9).normalize(),
      moonGlowStrength: 0.48,
    });
    scene.add(sky.mesh);
    reg(sky.mesh.geometry);
    reg(sky.material);

    addThreePointRig(
      scene,
      "#FFD7A6", 1.9, [6, 8, 5],
      "#8AA8DB", "#202330", 1.05,
      "#FFB3CC", 1.1, [-5, 4, -4],
      isSoftwareGl
    );

    // Wet reflective rain-slick cobblestone street
    const roadTex = reg(createStonePathTexture("#283044", "#3E4A66", true));
    const roadMat = reg(new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.18,
      metalness: 0.35,
    }));
    const road = new THREE.Mesh(reg(new THREE.PlaneGeometry(14, 48)), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    scene.add(road);

    // Glowing city storefronts & streetlamps lining both sides
    const buildingMat = reg(new THREE.MeshStandardMaterial({ color: "#222A3E", roughness: 0.85 }));
    const winWarmMat = reg(new THREE.MeshBasicMaterial({ color: "#FFCF8C" }));
    const winPinkMat = reg(new THREE.MeshBasicMaterial({ color: "#F7B2C8" }));
    const lampMat = reg(new THREE.MeshStandardMaterial({ color: "#332E38", roughness: 0.4, metalness: 0.7 }));

    for (let z = -16; z <= 12; z += 5.2) {
      for (const side of [-1, 1]) {
        const b = new THREE.Mesh(reg(new THREE.BoxGeometry(3.4, 6 + ((Math.abs(z) * 3) % 4), 4.2)), buildingMat);
        b.position.set(side * 6.2, 3, z);
        scene.add(b);

        const win = new THREE.Mesh(
          reg(new THREE.PlaneGeometry(1.8, 1.3)),
          (Math.abs(Math.round(z)) % 2 === 0 ? winWarmMat : winPinkMat)
        );
        win.position.set(side * 4.48, 1.5, z);
        win.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(win);

        // Warm streetlamp
        const pole = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.055, 0.075, 4.2, 8)), lampMat);
        pole.position.set(side * 3.1, 2.1, z);
        scene.add(pole);
        const bulb = new THREE.Mesh(
          reg(new THREE.SphereGeometry(0.22, 10, 10)),
          reg(new THREE.MeshBasicMaterial({ color: "#FFE3A6" }))
        );
        bulb.position.set(side * 2.85, 4.1, z);
        scene.add(bulb);
      }
    }

    const warmStreetLight = new THREE.PointLight("#FFCB80", 2.6, 12, 1.4);
    warmStreetLight.position.set(-2.5, 3.6, 0.5);
    scene.add(warmStreetLight);

    // Romantic transparent-blush umbrella anchored to Boy's right hand and leaned over Hafsa!
    const umbrella = createRomanticUmbrella();
    scene.add(umbrella.group);
    disposables.push(umbrella);
    const _handWorldPos = new THREE.Vector3();
    const _hafsaHeadPos = new THREE.Vector3();
    const _umbrellaTarget = new THREE.Vector3();
    const _umbrellaDir = new THREE.Vector3();
    const _upAxis = new THREE.Vector3(0, 1, 0);

    // Falling shimmering rain streaks (fast THREE.LineSegments!)
    const rainCount = isSoftwareGl ? 240 : 420;
    const rainPositions = new Float32Array(rainCount * 6);
    const rainSpeeds = new Float32Array(rainCount);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 14;
      const ry = Math.random() * 10;
      const rz = (Math.random() - 0.5) * 18;
      rainSpeeds[i] = 10 + Math.random() * 5;
      rainPositions[i * 6] = rx;
      rainPositions[i * 6 + 1] = ry;
      rainPositions[i * 6 + 2] = rz;
      rainPositions[i * 6 + 3] = rx - 0.08;
      rainPositions[i * 6 + 4] = ry - 0.45;
      rainPositions[i * 6 + 5] = rz;
    }
    const rainGeo = reg(new THREE.BufferGeometry());
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = reg(new THREE.LineBasicMaterial({
      color: "#C4DCFF",
      transparent: true,
      opacity: 0.48,
    }));
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.frustumCulled = false;
    scene.add(rainLines);

    let rainSparkle = 0;
    interactImpl = () => {
      rainSparkle = 1.6;
    };

    updateImpl = (dt, elapsed, t) => {
      sky.material.uniforms.uTime.value = elapsed;
      rainSparkle = Math.max(0, rainSparkle - dt);

      // Update rain streaks
      const rp = rainGeo.attributes.position as THREE.BufferAttribute;
      const arr = rp.array as Float32Array;
      for (let i = 0; i < rainCount; i++) {
        const sp = rainSpeeds[i] * (1 + rainSparkle * 0.4);
        arr[i * 6 + 1] -= sp * dt;
        arr[i * 6 + 4] -= sp * dt;
        if (arr[i * 6 + 1] < 0) {
          const rx = (Math.random() - 0.5) * 14;
          const ry = 9 + Math.random() * 2;
          const rz = (Math.random() - 0.5) * 18;
          arr[i * 6] = rx;
          arr[i * 6 + 1] = ry;
          arr[i * 6 + 2] = rz;
          arr[i * 6 + 3] = rx - 0.08;
          arr[i * 6 + 4] = ry - 0.45;
          arr[i * 6 + 5] = rz;
        }
      }
      rp.needsUpdate = true;

      // Animate umbrella opening smoothly over the first 2.5 seconds!
      const openT = THREE.MathUtils.clamp((t - 0.4) / 2.0, 0, 1);
      const easeOpen = 1 - Math.pow(1 - openT, 3);
      umbrella.canopy.scale.set(
        THREE.MathUtils.lerp(0.15, 1.04, easeOpen),
        THREE.MathUtils.lerp(0.35, 1.0, easeOpen),
        THREE.MathUtils.lerp(0.15, 1.04, easeOpen)
      );

      // Hafsa walks closely on the boy's right side so his umbrella shelters her first
      const zWalk = Math.sin(t * 0.18) * 1.4 - (t % 20) * 0.08;
      boy.root.position.set(0.28, 0, zWalk);
      hafsa.root.position.set(-0.24, 0, zWalk + 0.04);
      boy.root.rotation.y = -0.14;
      hafsa.root.rotation.y = 0.18;

      boy.playAction("holdUmbrella", 0.35);
      hafsa.playAction("walk", 0.35);
      boy.setExpression("smile");
      hafsa.setExpression("blush");
      boy.update(dt, elapsed, 0.7);
      hafsa.update(dt, elapsed, 0.75);

      // Lock handle grip inside the boy's right hand and lean canopy directly over Hafsa's head
      boy.root.updateMatrixWorld(true);
      hafsa.root.updateMatrixWorld(true);
      boy.bones.rightHand.getWorldPosition(_handWorldPos);
      hafsa.bones.head.getWorldPosition(_hafsaHeadPos);
      umbrella.group.position.copy(_handWorldPos);
      const shelterBiasX = THREE.MathUtils.lerp(0.06, -0.04, easeOpen) + Math.sin(t * 1.8) * 0.015;
      _umbrellaTarget.set(
        _hafsaHeadPos.x + shelterBiasX,
        _hafsaHeadPos.y + 0.62,
        _hafsaHeadPos.z + 0.04
      );
      _umbrellaDir.subVectors(_umbrellaTarget, _handWorldPos).normalize();
      umbrella.group.quaternion.setFromUnitVectors(_upAxis, _umbrellaDir);

      camPos.set(Math.sin(t * 0.2) * 1.45, 1.58, zWalk + 4.75);
      camTarget.set(-0.02, 1.24, zWalk);
    };
  } else {
    // 6. Birthday Fireworks — Grand Finale!
    const fwMoonPos = new THREE.Vector3(-17, 17, -48);
    const fwMoonDir = fwMoonPos.clone().normalize();
    scene.fog = new THREE.FogExp2("#100E24", 0.016);
    const sky = createAnimeSkyDome("#030512", "#0D0E2E", "#2C1B40", 1.55, {
      milkyWay: 0.78,
      clouds: 0.18,
      cloudTint: "#4E5580",
      cloudShadow: "#12112B",
      moonGlowDir: fwMoonDir,
      moonGlowStrength: 0.72,
    });
    scene.add(sky.mesh);
    reg(sky.mesh.geometry);
    reg(sky.material);

    const fwMoon = createRealisticMoon(2.8, {
      phaseAngle: 0.28,
      haloScale: 15,
      haloOpacity: 0.5,
      tint: "#FFF6E6",
    });
    fwMoon.group.position.copy(fwMoonPos);
    scene.add(fwMoon.group);
    regList(fwMoon.disposables);

    const fwShootingStar = createShootingStar();
    scene.add(fwShootingStar.mesh);
    regList(fwShootingStar.disposables);

    addThreePointRig(
      scene,
      "#FFE0AC", 2.0, [4, 7, 5],
      "#EBA5C6", "#21162B", 0.95,
      "#A6C0FF", 1.15, [-5, 5, -6],
      isSoftwareGl
    );

    // Rooftop marble celebration terrace
    const terrace = new THREE.Mesh(
      reg(new THREE.CylinderGeometry(7.2, 7.6, 0.4, 36)),
      reg(new THREE.MeshStandardMaterial({ color: "#EFE2E8", roughness: 0.42, metalness: 0.08 }))
    );
    terrace.position.y = -0.2;
    terrace.receiveShadow = true;
    scene.add(terrace);

    const railMat = reg(new THREE.MeshStandardMaterial({ color: "#DFBA72", roughness: 0.26, metalness: 0.85 }));
    const rail = new THREE.Mesh(reg(new THREE.TorusGeometry(6.8, 0.05, 8, 48)), railMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 0.85;
    scene.add(rail);

    // Pink & white multi-tier Birthday Cake at center
    const cake = createBirthdayCake3D();
    cake.group.position.set(0, 0, 0);
    scene.add(cake.group);
    disposables.push(cake);

    // Drifting festive balloons flanking the terrace
    const balloonColors = ["#F4A8C0", "#FFF4F7", "#E5C47E", "#C23B5A"];
    const balloons: Array<{ mesh: THREE.Group; phase: number; baseY: number }> = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const g = new THREE.Group();
      const bGeo = reg(new THREE.SphereGeometry(0.28, 12, 12));
      const bMat = reg(new THREE.MeshStandardMaterial({
        color: balloonColors[i % balloonColors.length],
        roughness: 0.35,
        metalness: 0.1,
      }));
      const bm = new THREE.Mesh(bGeo, bMat);
      bm.scale.set(0.9, 1.12, 0.9);
      g.add(bm);
      g.position.set(Math.cos(a) * 3.8, 2.3 + (i % 3) * 0.4, Math.sin(a) * 3.0 - 0.8);
      scene.add(g);
      balloons.push({ mesh: g, phase: i * 1.1, baseY: g.position.y });
    }

    // 3D Fireworks System!
    const fireworks = createFireworkSystem(onFireworkSound);
    scene.add(fireworks.group);
    disposables.push(fireworks);

    // Launch a celebratory burst immediately
    fireworks.spawnBurst(-3.5, 6.2, -9);
    fireworks.spawnBurst(3.8, 7.0, -11);

    interactImpl = () => {
      fireworks.spawnBurst((Math.random() - 0.5) * 9, 5.8 + Math.random() * 2.5, -8 - Math.random() * 4);
      fireworks.spawnBurst((Math.random() - 0.5) * 9, 6.4 + Math.random() * 2.5, -10 - Math.random() * 4);
    };

    updateImpl = (dt, elapsed, t) => {
      sky.material.uniforms.uTime.value = elapsed;
      fwShootingStar.update(elapsed);
      cake.update(elapsed);
      fireworks.update(dt);

      for (const b of balloons) {
        b.mesh.position.y = b.baseY + Math.sin(elapsed * 1.4 + b.phase) * 0.22;
      }

      boy.root.position.set(-1.18, 0, -0.15);
      hafsa.root.position.set(1.18, 0, -0.15);
      boy.root.rotation.y = 0.35;
      hafsa.root.rotation.y = -0.35;

      boy.playAction("celebrate", 0.45);
      hafsa.playAction("celebrate", 0.45);
      boy.setExpression("happy");
      hafsa.setExpression("happy");
      boy.update(dt, elapsed, 0.55);
      hafsa.update(dt, elapsed, 0.7);

      const angle = Math.sin(t * 0.16) * 0.42;
      camPos.set(Math.sin(angle) * 6.4, 2.15 + Math.sin(t * 0.2) * 0.2, Math.cos(angle) * 6.4);
      camTarget.set(0, 2.35, -2.6);
    };
  }

  return {
    scene,
    camPos,
    camTarget,
    update: updateImpl,
    triggerInteract: interactImpl,
    setState: setStateImpl,
    dispose: () => {
      boy.dispose();
      hafsa.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
