import * as THREE from "three";

export type CharacterActionName =
  | "idle"
  | "walk"
  | "wave"
  | "offerHand"
  | "dance"
  | "sit"
  | "holdLantern"
  | "holdUmbrella"
  | "celebrate";

export type FaceExpression = "neutral" | "smile" | "blush" | "happy" | "blink";

export interface AnimeCharacterRig {
  root: THREE.Group;
  skeleton: THREE.Skeleton;
  mixer: THREE.AnimationMixer;
  bones: {
    hips: THREE.Bone;
    spine: THREE.Bone;
    chest: THREE.Bone;
    neck: THREE.Bone;
    head: THREE.Bone;
    hairBack: THREE.Bone;
    hairBackTip: THREE.Bone;
    leftUpperArm: THREE.Bone;
    leftForearm: THREE.Bone;
    leftHand: THREE.Bone;
    rightUpperArm: THREE.Bone;
    rightForearm: THREE.Bone;
    rightHand: THREE.Bone;
    leftUpperLeg: THREE.Bone;
    leftLowerLeg: THREE.Bone;
    leftFoot: THREE.Bone;
    rightUpperLeg: THREE.Bone;
    rightLowerLeg: THREE.Bone;
    rightFoot: THREE.Bone;
    skirtFront?: THREE.Bone;
    skirtBack?: THREE.Bone;
    skirtLeft?: THREE.Bone;
    skirtRight?: THREE.Bone;
  };
  actions: Record<CharacterActionName, THREE.AnimationAction>;
  activeAction: CharacterActionName;
  playAction: (name: CharacterActionName, fadeSec?: number) => void;
  setExpression: (expr: FaceExpression) => void;
  update: (dt: number, elapsed: number, windStrength?: number) => void;
  dispose: () => void;
  isFemale: boolean;
}

const _q = new THREE.Quaternion();
const _euler = new THREE.Euler();

function quatArray(keyframes: Array<[number, number, number]>): number[] {
  const out: number[] = [];
  for (const [rx, ry, rz] of keyframes) {
    _euler.set(rx, ry, rz, "XYZ");
    _q.setFromEuler(_euler);
    out.push(_q.x, _q.y, _q.z, _q.w);
  }
  return out;
}

/** Paint a crisp anime face texture onto a CanvasTexture mapped to the front hemisphere of the head */
function createAnimeFaceTexture(
  isFemale: boolean,
  expression: FaceExpression
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Soft warm anime skin tone
  const skinGrad = ctx.createLinearGradient(0, 0, 0, h);
  skinGrad.addColorStop(0, isFemale ? "#FFF1E9" : "#FDEADF");
  skinGrad.addColorStop(1, isFemale ? "#F7D3C5" : "#F3CABB");
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, w, h);

  // SphereGeometry maps front center around u=0.5 (or rotated y=-PI/2 to align +Z)
  const cx = w * 0.5;
  const eyeY = h * 0.50;
  const eyeSep = isFemale ? 68 : 66;
  const blushAlpha =
    expression === "blush" || expression === "happy"
      ? 0.58
      : expression === "smile"
        ? 0.32
        : 0.18;

  // Soft rosy anime cheeks
  for (const side of [-1, 1]) {
    const bx = cx + side * (eyeSep + 20);
    const by = eyeY + 46;
    const grad = ctx.createRadialGradient(bx, by, 4, bx, by, 42);
    grad.addColorStop(0, `rgba(242, 130, 162, ${blushAlpha})`);
    grad.addColorStop(1, "rgba(242, 130, 162, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bx, by, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes
  const drawEye = (side: -1 | 1) => {
    const ex = cx + side * eyeSep;
    if (expression === "blink") {
      ctx.strokeStyle = "#2A1822";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - 28, eyeY + 6);
      ctx.quadraticCurveTo(ex, eyeY + 20, ex + 28, eyeY + 6);
      ctx.stroke();
      return;
    }

    if (expression === "happy" && isFemale) {
      ctx.strokeStyle = "#2A1822";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - 28, eyeY + 12);
      ctx.quadraticCurveTo(ex, eyeY - 22, ex + 28, eyeY + 12);
      ctx.stroke();
      return;
    }

    const ew = isFemale ? 31 : 27;
    const eh = isFemale ? 39 : 31;

    // Sclera
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, ew, eh, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich dark-brown / amber anime iris
    const irisGrad = ctx.createLinearGradient(0, eyeY - eh, 0, eyeY + eh);
    irisGrad.addColorStop(0, isFemale ? "#2D1A18" : "#2D1E1B");
    irisGrad.addColorStop(0.55, isFemale ? "#5F3728" : "#4A2E23");
    irisGrad.addColorStop(1, isFemale ? "#C48A4D" : "#B57E45");
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY + 2, ew * 0.78, eh * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = "#190E14";
    ctx.beginPath();
    ctx.ellipse(ex, eyeY + 2, ew * 0.36, eh * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Specular anime catchlights
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(ex - side * 8, eyeY - 12, 9, 10, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFEFF5";
    ctx.beginPath();
    ctx.arc(ex + side * 9, eyeY + 14, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Thick anime upper lash line
    ctx.strokeStyle = "#1C1219";
    ctx.lineWidth = isFemale ? 9 : 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(ex - ew - 4, eyeY - 4);
    ctx.quadraticCurveTo(ex, eyeY - eh - 8, ex + ew + 4, eyeY - 4);
    ctx.stroke();

    // Delicate eyebrows
    ctx.strokeStyle = "#1E1621";
    ctx.lineWidth = isFemale ? 4.5 : 5.5;
    ctx.beginPath();
    ctx.moveTo(ex - 26, eyeY - eh - 22);
    ctx.quadraticCurveTo(ex, eyeY - eh - 30, ex + 24, eyeY - eh - 20);
    ctx.stroke();
  };

  drawEye(-1);
  drawEye(1);

  // Subtle nose accent
  ctx.strokeStyle = "rgba(186, 126, 114, 0.65)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, eyeY + 54);
  ctx.lineTo(cx + 3, eyeY + 62);
  ctx.stroke();

  // Mouth
  const my = eyeY + 96;
  ctx.lineCap = "round";
  if (expression === "happy") {
    ctx.fillStyle = "#CC5D77";
    ctx.strokeStyle = "#8C3349";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 24, my - 4);
    ctx.quadraticCurveTo(cx, my + 30, cx + 24, my - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expression === "smile" || expression === "blush") {
    ctx.strokeStyle = "#A34A5D";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 20, my - 2);
    ctx.quadraticCurveTo(cx, my + 16, cx + 20, my - 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#A35664";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 14, my);
    ctx.quadraticCurveTo(cx, my + 7, cx + 14, my);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Build a real multi-bone SkinnedMesh pleated skirt for Hafsa */
function createSkinnedSkirt(
  hips: THREE.Bone,
  skirtFront: THREE.Bone,
  skirtBack: THREE.Bone,
  skirtLeft: THREE.Bone,
  skirtRight: THREE.Bone,
  mat: THREE.Material
): { mesh: THREE.SkinnedMesh; skeleton: THREE.Skeleton } {
  const radialSegs = 24;
  const heightSegs = 6;
  const height = 0.48;
  const geo = new THREE.CylinderGeometry(0.145, 0.38, height, radialSegs, heightSegs, true);
  // Shift so top rim sits at y=0 (attached to Hips), flowing down to y=-height
  geo.translate(0, -height * 0.5, 0);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, -y / height)); // 0 at waist, 1 at hem
    // Subtle scalloped chiffon pleats along lower hem
    const angle = Math.atan2(x, z);
    const ripple = t * 0.028 * Math.sin(angle * 8);
    pos.setX(i, x + Math.sin(angle) * ripple);
    pos.setZ(i, z + Math.cos(angle) * ripple);

    // Weight distribution across Hips (0) + 4 skirt flare bones (1..4)
    const wf = Math.max(0, Math.cos(angle)) * t;
    const wb = Math.max(0, -Math.cos(angle)) * t;
    const wl = Math.max(0, Math.sin(angle)) * t;
    const wr = Math.max(0, -Math.sin(angle)) * t;
    const sumSide = wf + wb + wl + wr;
    const wh = Math.max(0, 1 - t * 0.85);
    const total = wh + sumSide || 1;

    // Pick top 4 (Hips + up to 3 strongest side weights)
    if (Math.abs(z) >= Math.abs(x)) {
      const idxA = z >= 0 ? 1 : 2;
      const wA = (z >= 0 ? wf : wb) / total;
      const idxB = x >= 0 ? 3 : 4;
      const wB = (x >= 0 ? wl : wr) / total;
      skinIndices.push(0, idxA, idxB, 0);
      skinWeights.push(wh / total, wA, wB, 0);
    } else {
      const idxA = x >= 0 ? 3 : 4;
      const wA = (x >= 0 ? wl : wr) / total;
      const idxB = z >= 0 ? 1 : 2;
      const wB = (z >= 0 ? wf : wb) / total;
      skinIndices.push(0, idxA, idxB, 0);
      skinWeights.push(wh / total, wA, wB, 0);
    }
  }

  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.computeVertexNormals();

  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const bones = [hips, skirtFront, skirtBack, skirtLeft, skirtRight];
  const skeleton = new THREE.Skeleton(bones);
  mesh.bind(skeleton);
  return { mesh, skeleton };
}

/** Build a real multi-bone SkinnedMesh flowing back-hair drape for Hafsa */
function createSkinnedHairDrape(
  head: THREE.Bone,
  hairBack: THREE.Bone,
  hairBackTip: THREE.Bone,
  mat: THREE.Material
): { mesh: THREE.SkinnedMesh; skeleton: THREE.Skeleton } {
  const geo = new THREE.BoxGeometry(0.28, 0.56, 0.08, 4, 8, 1);
  // Top sits at hair pivot (0, 0, -0.09), flowing downward
  geo.translate(0, -0.28, 0);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, -y / 0.56));
    // Gentle anime taper & outward curve away from shoulders
    const widthScale = 1 - t * 0.22 + Math.sin(t * Math.PI) * 0.14;
    pos.setX(i, x * widthScale);
    pos.setZ(i, z - t * t * 0.08 - (1 - Math.abs(x) / 0.16) * 0.025);

    if (t < 0.35) {
      const w1 = t / 0.35;
      skinIndices.push(0, 1, 2, 0);
      skinWeights.push(1 - w1, w1, 0, 0);
    } else {
      const w2 = (t - 0.35) / 0.65;
      skinIndices.push(1, 2, 0, 0);
      skinWeights.push(1 - w2, w2, 0, 0);
    }
  }

  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.computeVertexNormals();

  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;

  const skeleton = new THREE.Skeleton([head, hairBack, hairBackTip]);
  mesh.bind(skeleton);
  return { mesh, skeleton };
}

/** Generate reusable skeletal AnimationClips driving the entire humanoid bone rig */
function createAnimationClips(baseHipY: number, isFemale: boolean): Record<CharacterActionName, THREE.AnimationClip> {
  const walkHip = [baseHipY, baseHipY + 0.032, baseHipY, baseHipY + 0.032, baseHipY];
  const clips: Record<CharacterActionName, THREE.AnimationClip> = {
    idle: new THREE.AnimationClip("idle", 3.2, [
      new THREE.VectorKeyframeTrack("Hips.position", [0, 1.6, 3.2], [
        0, baseHipY, 0,
        0, baseHipY + 0.014, 0,
        0, baseHipY, 0,
      ]),
      new THREE.QuaternionKeyframeTrack("Spine.quaternion", [0, 1.6, 3.2], quatArray([
        [0.02, 0, 0],
        [-0.02, 0.02, 0],
        [0.02, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("Head.quaternion", [0, 1.6, 3.2], quatArray([
        [0.02, -0.04, 0.02],
        [-0.02, 0.04, -0.02],
        [0.02, -0.04, 0.02],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperArm.quaternion", [0, 1.6, 3.2], quatArray([
        [0.04, 0, 0.14],
        [-0.04, 0, 0.18],
        [0.04, 0, 0.14],
      ])),
      new THREE.QuaternionKeyframeTrack("RightUpperArm.quaternion", [0, 1.6, 3.2], quatArray([
        [-0.04, 0, -0.14],
        [0.04, 0, -0.18],
        [-0.04, 0, -0.14],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperLeg.quaternion", [0, 3.2], quatArray([[0, 0, 0], [0, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("RightUpperLeg.quaternion", [0, 3.2], quatArray([[0, 0, 0], [0, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("LeftLowerLeg.quaternion", [0, 3.2], quatArray([[0, 0, 0], [0, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("RightLowerLeg.quaternion", [0, 3.2], quatArray([[0, 0, 0], [0, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("LeftForearm.quaternion", [0, 3.2], quatArray([[-0.18, 0, 0], [-0.18, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("RightForearm.quaternion", [0, 3.2], quatArray([[-0.18, 0, 0], [-0.18, 0, 0]])),
    ]),

    walk: new THREE.AnimationClip("walk", 1.12, [
      new THREE.VectorKeyframeTrack("Hips.position", [0, 0.28, 0.56, 0.84, 1.12], [
        0, walkHip[0], 0,
        0, walkHip[1], 0,
        0, walkHip[2], 0,
        0, walkHip[3], 0,
        0, walkHip[4], 0,
      ]),
      new THREE.QuaternionKeyframeTrack("Spine.quaternion", [0, 0.28, 0.56, 0.84, 1.12], quatArray([
        [0.04, -0.07, 0],
        [0.03, 0, 0.02],
        [0.04, 0.07, 0],
        [0.03, 0, -0.02],
        [0.04, -0.07, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("Head.quaternion", [0, 0.56, 1.12], quatArray([
        [-0.02, 0.04, 0],
        [-0.02, -0.04, 0],
        [-0.02, 0.04, 0],
      ])),
      // Legs swinging naturally with knee bends
      new THREE.QuaternionKeyframeTrack("LeftUpperLeg.quaternion", [0, 0.28, 0.56, 0.84, 1.12], quatArray([
        [-0.44, 0, 0],
        [0.02, 0, 0],
        [0.42, 0, 0],
        [-0.12, 0, 0],
        [-0.44, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("RightUpperLeg.quaternion", [0, 0.28, 0.56, 0.84, 1.12], quatArray([
        [0.42, 0, 0],
        [-0.12, 0, 0],
        [-0.44, 0, 0],
        [0.02, 0, 0],
        [0.42, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftLowerLeg.quaternion", [0, 0.28, 0.56, 0.84, 1.12], quatArray([
        [0.08, 0, 0],
        [0.05, 0, 0],
        [0.24, 0, 0],
        [0.54, 0, 0],
        [0.08, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("RightLowerLeg.quaternion", [0, 0.28, 0.56, 0.84, 1.12], quatArray([
        [0.24, 0, 0],
        [0.54, 0, 0],
        [0.08, 0, 0],
        [0.05, 0, 0],
        [0.24, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperArm.quaternion", [0, 0.56, 1.12], quatArray([
        [0.36, 0, 0.14],
        [-0.36, 0, 0.14],
        [0.36, 0, 0.14],
      ])),
      new THREE.QuaternionKeyframeTrack("RightUpperArm.quaternion", [0, 0.56, 1.12], quatArray([
        [-0.36, 0, -0.14],
        [0.36, 0, -0.14],
        [-0.36, 0, -0.14],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftForearm.quaternion", [0, 0.56, 1.12], quatArray([
        [-0.22, 0, 0],
        [-0.42, 0, 0],
        [-0.22, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("RightForearm.quaternion", [0, 0.56, 1.12], quatArray([
        [-0.42, 0, 0],
        [-0.22, 0, 0],
        [-0.42, 0, 0],
      ])),
    ]),

    wave: new THREE.AnimationClip("wave", 1.8, [
      new THREE.VectorKeyframeTrack("Hips.position", [0, 0.9, 1.8], [
        0, baseHipY, 0,
        0, baseHipY + 0.02, 0,
        0, baseHipY, 0,
      ]),
      new THREE.QuaternionKeyframeTrack("Spine.quaternion", [0, 0.9, 1.8], quatArray([
        [0, 0, -0.05],
        [0, 0, 0.05],
        [0, 0, -0.05],
      ])),
      new THREE.QuaternionKeyframeTrack("Head.quaternion", [0, 0.9, 1.8], quatArray([
        [-0.04, 0.08, -0.08],
        [-0.04, -0.04, 0.06],
        [-0.04, 0.08, -0.08],
      ])),
      new THREE.QuaternionKeyframeTrack("RightUpperArm.quaternion", [0, 0.45, 0.9, 1.35, 1.8], quatArray([
        [-0.2, 0, -2.35],
        [-0.2, 0, -2.55],
        [-0.2, 0, -2.2],
        [-0.2, 0, -2.55],
        [-0.2, 0, -2.35],
      ])),
      new THREE.QuaternionKeyframeTrack("RightForearm.quaternion", [0, 0.45, 0.9, 1.35, 1.8], quatArray([
        [0, 0, -0.25],
        [0, 0, 0.35],
        [0, 0, -0.35],
        [0, 0, 0.35],
        [0, 0, -0.25],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperArm.quaternion", [0, 1.8], quatArray([[0.05, 0, 0.18], [0.05, 0, 0.18]])),
      new THREE.QuaternionKeyframeTrack("LeftUpperLeg.quaternion", [0, 1.8], quatArray([[0, 0, 0], [0, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("RightUpperLeg.quaternion", [0, 1.8], quatArray([[0, 0, 0], [0, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("LeftLowerLeg.quaternion", [0, 1.8], quatArray([[0, 0, 0], [0, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("RightLowerLeg.quaternion", [0, 1.8], quatArray([[0, 0, 0], [0, 0, 0]])),
    ]),

    offerHand: new THREE.AnimationClip("offerHand", 2.4, [
      new THREE.VectorKeyframeTrack("Hips.position", [0, 2.4], [0, baseHipY - 0.02, 0, 0, baseHipY - 0.02, 0]),
      new THREE.QuaternionKeyframeTrack("Spine.quaternion", [0, 1.2, 2.4], quatArray([
        [0.18, 0, 0],
        [0.24, 0, 0],
        [0.18, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("Head.quaternion", [0, 1.2, 2.4], quatArray([
        [-0.12, 0, 0],
        [-0.16, 0.05, 0],
        [-0.12, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("RightUpperArm.quaternion", [0, 2.4], quatArray([
        [-1.02, 0.15, -0.15],
        [-1.02, 0.15, -0.15],
      ])),
      new THREE.QuaternionKeyframeTrack("RightForearm.quaternion", [0, 2.4], quatArray([
        [-0.35, 0, 0],
        [-0.35, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperArm.quaternion", [0, 2.4], quatArray([
        [0.25, 0, 0.18],
        [0.25, 0, 0.18],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperLeg.quaternion", [0, 2.4], quatArray([[-0.08, 0, 0], [-0.08, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("RightUpperLeg.quaternion", [0, 2.4], quatArray([[0.06, 0, 0], [0.06, 0, 0]])),
    ]),

    dance: new THREE.AnimationClip("dance", 2.4, [
      new THREE.VectorKeyframeTrack("Hips.position", [0, 0.6, 1.2, 1.8, 2.4], [
        0, baseHipY, 0,
        0, baseHipY + 0.025, 0,
        0, baseHipY, 0,
        0, baseHipY + 0.025, 0,
        0, baseHipY, 0,
      ]),
      new THREE.QuaternionKeyframeTrack("Spine.quaternion", [0, 0.6, 1.2, 1.8, 2.4], quatArray([
        [isFemale ? -0.04 : 0.08, -0.06, -0.05],
        [isFemale ? -0.02 : 0.06, 0, 0.05],
        [isFemale ? -0.04 : 0.08, 0.06, 0.05],
        [isFemale ? -0.02 : 0.06, 0, -0.05],
        [isFemale ? -0.04 : 0.08, -0.06, -0.05],
      ])),
      new THREE.QuaternionKeyframeTrack("Head.quaternion", [0, 1.2, 2.4], quatArray(
        isFemale
          ? [
              [-0.08, -0.08, 0.11],
              [-0.06, 0.06, 0.05],
              [-0.08, -0.08, 0.11],
            ]
          : [
              [0.09, 0.08, -0.09],
              [0.07, -0.06, -0.04],
              [0.09, 0.08, -0.09],
            ]
      )),
      // Complementary romantic close hold:
      // Boy: right arm wraps gently toward Hafsa's waist, left arm lifted holding her right hand.
      // Hafsa: left hand rests softly near his shoulder, right arm lifted in his left hand.
      new THREE.QuaternionKeyframeTrack("LeftUpperArm.quaternion", [0, 1.2, 2.4], quatArray(
        isFemale
          ? [
              [-1.26, 0.08, -0.14],
              [-1.32, 0.06, -0.12],
              [-1.26, 0.08, -0.14],
            ]
          : [
              [-1.12, -0.15, 0.42],
              [-1.18, -0.12, 0.36],
              [-1.12, -0.15, 0.42],
            ]
      )),
      new THREE.QuaternionKeyframeTrack("RightUpperArm.quaternion", [0, 1.2, 2.4], quatArray(
        isFemale
          ? [
              [-1.14, 0.14, -0.40],
              [-1.20, 0.10, -0.34],
              [-1.14, 0.14, -0.40],
            ]
          : [
              [-1.08, 0.14, 0.22],
              [-1.04, 0.12, 0.18],
              [-1.08, 0.14, 0.22],
            ]
      )),
      new THREE.QuaternionKeyframeTrack("LeftForearm.quaternion", [0, 2.4], quatArray(
        isFemale
          ? [[-0.58, -0.10, -0.18], [-0.58, -0.10, -0.18]]
          : [[-0.48, 0, -0.18], [-0.48, 0, -0.18]]
      )),
      new THREE.QuaternionKeyframeTrack("RightForearm.quaternion", [0, 2.4], quatArray(
        isFemale
          ? [[-0.46, 0, 0.16], [-0.46, 0, 0.16]]
          : [[-0.56, 0.24, 0.34], [-0.56, 0.24, 0.34]]
      )),
      new THREE.QuaternionKeyframeTrack("LeftUpperLeg.quaternion", [0, 0.6, 1.2, 1.8, 2.4], quatArray([
        [-0.12, 0, 0.05],
        [0.09, 0, 0.02],
        [-0.12, 0, 0.05],
        [0.09, 0, 0.02],
        [-0.12, 0, 0.05],
      ])),
      new THREE.QuaternionKeyframeTrack("RightUpperLeg.quaternion", [0, 0.6, 1.2, 1.8, 2.4], quatArray([
        [0.09, 0, -0.02],
        [-0.12, 0, -0.05],
        [0.09, 0, -0.02],
        [-0.12, 0, -0.05],
        [0.09, 0, -0.02],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftLowerLeg.quaternion", [0, 0.6, 1.2, 2.4], quatArray([
        [0.16, 0, 0],
        [0.04, 0, 0],
        [0.16, 0, 0],
        [0.16, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("RightLowerLeg.quaternion", [0, 0.6, 1.2, 2.4], quatArray([
        [0.04, 0, 0],
        [0.16, 0, 0],
        [0.04, 0, 0],
        [0.04, 0, 0],
      ])),
    ]),

    sit: new THREE.AnimationClip("sit", 3.2, [
      new THREE.VectorKeyframeTrack("Hips.position", [0, 1.6, 3.2], [
        0, 0.44, 0,
        0, 0.452, 0,
        0, 0.44, 0,
      ]),
      new THREE.QuaternionKeyframeTrack("Spine.quaternion", [0, 1.6, 3.2], quatArray([
        [-0.06, 0, 0],
        [-0.03, 0.02, 0],
        [-0.06, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("Head.quaternion", [0, 1.6, 3.2], quatArray([
        [-0.12, isFemale ? 0.14 : -0.14, 0],
        [-0.2, isFemale ? 0.08 : -0.08, 0],
        [-0.12, isFemale ? 0.14 : -0.14, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperLeg.quaternion", [0, 3.2], quatArray([
        [-1.48, 0.06, 0],
        [-1.48, 0.06, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("RightUpperLeg.quaternion", [0, 3.2], quatArray([
        [-1.48, -0.06, 0],
        [-1.48, -0.06, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftLowerLeg.quaternion", [0, 3.2], quatArray([
        [1.46, 0, 0],
        [1.46, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("RightLowerLeg.quaternion", [0, 3.2], quatArray([
        [1.46, 0, 0],
        [1.46, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperArm.quaternion", [0, 3.2], quatArray([
        [-0.38, 0, 0.15],
        [-0.38, 0, 0.15],
      ])),
      new THREE.QuaternionKeyframeTrack("RightUpperArm.quaternion", [0, 3.2], quatArray([
        [-0.38, 0, -0.15],
        [-0.38, 0, -0.15],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftForearm.quaternion", [0, 3.2], quatArray([
        [-0.78, 0, 0],
        [-0.78, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("RightForearm.quaternion", [0, 3.2], quatArray([
        [-0.78, 0, 0],
        [-0.78, 0, 0],
      ])),
    ]),

    holdLantern: new THREE.AnimationClip("holdLantern", 3.2, [
      new THREE.VectorKeyframeTrack("Hips.position", [0, 3.2], [0, 0.44, 0, 0, 0.44, 0]),
      new THREE.QuaternionKeyframeTrack("Spine.quaternion", [0, 1.6, 3.2], quatArray([
        [0.06, 0, 0],
        [-0.08, 0, 0],
        [0.06, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("Head.quaternion", [0, 1.6, 3.2], quatArray([
        [-0.05, 0, 0],
        [-0.38, 0, 0],
        [-0.05, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperLeg.quaternion", [0, 3.2], quatArray([[-1.48, 0.06, 0], [-1.48, 0.06, 0]])),
      new THREE.QuaternionKeyframeTrack("RightUpperLeg.quaternion", [0, 3.2], quatArray([[-1.48, -0.06, 0], [-1.48, -0.06, 0]])),
      new THREE.QuaternionKeyframeTrack("LeftLowerLeg.quaternion", [0, 3.2], quatArray([[1.46, 0, 0], [1.46, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("RightLowerLeg.quaternion", [0, 3.2], quatArray([[1.46, 0, 0], [1.46, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("LeftUpperArm.quaternion", [0, 1.6, 3.2], quatArray([
        [-0.85, 0.25, 0.1],
        [-1.35, 0.22, 0.1],
        [-0.85, 0.25, 0.1],
      ])),
      new THREE.QuaternionKeyframeTrack("RightUpperArm.quaternion", [0, 1.6, 3.2], quatArray([
        [-0.85, -0.25, -0.1],
        [-1.35, -0.22, -0.1],
        [-0.85, -0.25, -0.1],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftForearm.quaternion", [0, 1.6, 3.2], quatArray([
        [-0.65, 0, 0],
        [-0.25, 0, 0],
        [-0.65, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("RightForearm.quaternion", [0, 1.6, 3.2], quatArray([
        [-0.65, 0, 0],
        [-0.25, 0, 0],
        [-0.65, 0, 0],
      ])),
    ]),

    holdUmbrella: new THREE.AnimationClip("holdUmbrella", 1.12, [
      new THREE.VectorKeyframeTrack("Hips.position", [0, 0.28, 0.56, 0.84, 1.12], [
        0, walkHip[0], 0,
        0, walkHip[1], 0,
        0, walkHip[2], 0,
        0, walkHip[3], 0,
        0, walkHip[4], 0,
      ]),
      new THREE.QuaternionKeyframeTrack("Spine.quaternion", [0, 0.56, 1.12], quatArray([
        [0.03, 0, 0.02],
        [0.03, 0, -0.02],
        [0.03, 0, 0.02],
      ])),
      new THREE.QuaternionKeyframeTrack("RightUpperArm.quaternion", [0, 1.12], quatArray([
        [-0.78, 0, -0.22],
        [-0.78, 0, -0.22],
      ])),
      new THREE.QuaternionKeyframeTrack("RightForearm.quaternion", [0, 1.12], quatArray([
        [-1.35, 0, 0],
        [-1.35, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperArm.quaternion", [0, 0.56, 1.12], quatArray([
        [0.12, 0, 0.14],
        [-0.14, 0, 0.14],
        [0.12, 0, 0.14],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperLeg.quaternion", [0, 0.28, 0.56, 0.84, 1.12], quatArray([
        [-0.32, 0, 0],
        [0.02, 0, 0],
        [0.32, 0, 0],
        [-0.08, 0, 0],
        [-0.32, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("RightUpperLeg.quaternion", [0, 0.28, 0.56, 0.84, 1.12], quatArray([
        [0.32, 0, 0],
        [-0.08, 0, 0],
        [-0.32, 0, 0],
        [0.02, 0, 0],
        [0.32, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftLowerLeg.quaternion", [0, 0.56, 0.84, 1.12], quatArray([
        [0.06, 0, 0],
        [0.18, 0, 0],
        [0.42, 0, 0],
        [0.06, 0, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("RightLowerLeg.quaternion", [0, 0.28, 0.56, 1.12], quatArray([
        [0.42, 0, 0],
        [0.06, 0, 0],
        [0.18, 0, 0],
        [0.42, 0, 0],
      ])),
    ]),

    celebrate: new THREE.AnimationClip("celebrate", 1.35, [
      new THREE.VectorKeyframeTrack("Hips.position", [0, 0.34, 0.68, 1.02, 1.35], [
        0, baseHipY, 0,
        0, baseHipY + 0.08, 0,
        0, baseHipY, 0,
        0, baseHipY + 0.08, 0,
        0, baseHipY, 0,
      ]),
      new THREE.QuaternionKeyframeTrack("Head.quaternion", [0, 0.68, 1.35], quatArray([
        [-0.26, -0.06, 0],
        [-0.32, 0.06, 0],
        [-0.26, -0.06, 0],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperArm.quaternion", [0, 0.68, 1.35], quatArray([
        [-0.3, 0, 2.35],
        [-0.18, 0, 2.65],
        [-0.3, 0, 2.35],
      ])),
      new THREE.QuaternionKeyframeTrack("RightUpperArm.quaternion", [0, 0.68, 1.35], quatArray([
        [-0.3, 0, -2.35],
        [-0.18, 0, -2.65],
        [-0.3, 0, -2.35],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftForearm.quaternion", [0, 0.68, 1.35], quatArray([
        [0, 0, 0.25],
        [0, 0, -0.2],
        [0, 0, 0.25],
      ])),
      new THREE.QuaternionKeyframeTrack("RightForearm.quaternion", [0, 0.68, 1.35], quatArray([
        [0, 0, -0.25],
        [0, 0, 0.2],
        [0, 0, -0.25],
      ])),
      new THREE.QuaternionKeyframeTrack("LeftUpperLeg.quaternion", [0, 1.35], quatArray([[0, 0, 0], [0, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("RightUpperLeg.quaternion", [0, 1.35], quatArray([[0, 0, 0], [0, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("LeftLowerLeg.quaternion", [0, 1.35], quatArray([[0, 0, 0], [0, 0, 0]])),
      new THREE.QuaternionKeyframeTrack("RightLowerLeg.quaternion", [0, 1.35], quatArray([[0, 0, 0], [0, 0, 0]])),
    ]),
  };

  return clips;
}

/**
 * Creates a complete, articulated, skeletal 3D anime character (either Young Man or Hafsa).
 * Identical design, colors, hair, and outfit preserved across all 6 cinematic 3D scenes.
 */
export function createAnimeCharacter(role: "boy" | "hafsa"): AnimeCharacterRig {
  const isFemale = role === "hafsa";
  const scaleHeight = isFemale ? 0.94 : 1.0;
  const baseHipY = isFemale ? 0.81 : 0.86;

  const root = new THREE.Group();
  root.scale.setScalar(scaleHeight);

  // Materials (varied roughness & subtle sheen for crisp anime PBR look)
  const skinMat = new THREE.MeshStandardMaterial({
    color: isFemale ? "#FBE0D4" : "#F6D7C8",
    roughness: 0.72,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: "#1B1524",
    roughness: 0.42,
    metalness: 0.14,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: "#FFF8F6",
    roughness: 0.68,
    metalness: 0.04,
  });
  const pinkMat = new THREE.MeshStandardMaterial({
    color: isFemale ? "#F7C5D6" : "#EBA9BE",
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: "#B53856",
    roughness: 0.45,
    metalness: 0.06,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: "#D9B670",
    roughness: 0.25,
    metalness: 0.85,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: isFemale ? "#C23B5A" : "#3A232D",
    roughness: 0.34,
    metalness: 0.12,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: "#F3E9EC",
    roughness: 0.72,
    metalness: 0.0,
  });

  // Expression CanvasTextures (cached for instant zero-lag swaps)
  const faceTextures: Record<FaceExpression, THREE.CanvasTexture> = {
    neutral: createAnimeFaceTexture(isFemale, "neutral"),
    smile: createAnimeFaceTexture(isFemale, "smile"),
    blush: createAnimeFaceTexture(isFemale, "blush"),
    happy: createAnimeFaceTexture(isFemale, "happy"),
    blink: createAnimeFaceTexture(isFemale, "blink"),
  };
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTextures.smile,
    roughness: 0.74,
    metalness: 0.0,
  });

  // ---------------- FULL HUMANOID BONE HIERARCHY ----------------
  const hips = new THREE.Bone();
  hips.name = "Hips";
  hips.position.set(0, baseHipY, 0);
  root.add(hips);

  const spine = new THREE.Bone();
  spine.name = "Spine";
  spine.position.set(0, 0.11, 0);
  hips.add(spine);

  const chest = new THREE.Bone();
  chest.name = "Chest";
  chest.position.set(0, 0.17, 0);
  spine.add(chest);

  const neck = new THREE.Bone();
  neck.name = "Neck";
  neck.position.set(0, 0.15, 0);
  chest.add(neck);

  const head = new THREE.Bone();
  head.name = "Head";
  head.position.set(0, 0.12, 0);
  neck.add(head);

  const hairBack = new THREE.Bone();
  hairBack.name = "HairBack";
  hairBack.position.set(0, 0.0, -0.09);
  head.add(hairBack);

  const hairBackTip = new THREE.Bone();
  hairBackTip.name = "HairBackTip";
  hairBackTip.position.set(0, -0.28, -0.03);
  hairBack.add(hairBackTip);

  const shoulderX = isFemale ? 0.155 : 0.18;
  const leftUpperArm = new THREE.Bone();
  leftUpperArm.name = "LeftUpperArm";
  leftUpperArm.position.set(shoulderX, 0.11, 0);
  chest.add(leftUpperArm);

  const leftForearm = new THREE.Bone();
  leftForearm.name = "LeftForearm";
  leftForearm.position.set(0, -0.25, 0);
  leftUpperArm.add(leftForearm);

  const leftHand = new THREE.Bone();
  leftHand.name = "LeftHand";
  leftHand.position.set(0, -0.22, 0);
  leftForearm.add(leftHand);

  const rightUpperArm = new THREE.Bone();
  rightUpperArm.name = "RightUpperArm";
  rightUpperArm.position.set(-shoulderX, 0.11, 0);
  chest.add(rightUpperArm);

  const rightForearm = new THREE.Bone();
  rightForearm.name = "RightForearm";
  rightForearm.position.set(0, -0.25, 0);
  rightUpperArm.add(rightForearm);

  const rightHand = new THREE.Bone();
  rightHand.name = "RightHand";
  rightHand.position.set(0, -0.22, 0);
  rightForearm.add(rightHand);

  const hipLegX = isFemale ? 0.075 : 0.088;
  const leftUpperLeg = new THREE.Bone();
  leftUpperLeg.name = "LeftUpperLeg";
  leftUpperLeg.position.set(hipLegX, -0.02, 0);
  hips.add(leftUpperLeg);

  const leftLowerLeg = new THREE.Bone();
  leftLowerLeg.name = "LeftLowerLeg";
  leftLowerLeg.position.set(0, -0.40, 0);
  leftUpperLeg.add(leftLowerLeg);

  const leftFoot = new THREE.Bone();
  leftFoot.name = "LeftFoot";
  leftFoot.position.set(0, -0.39, 0.04);
  leftLowerLeg.add(leftFoot);

  const rightUpperLeg = new THREE.Bone();
  rightUpperLeg.name = "RightUpperLeg";
  rightUpperLeg.position.set(-hipLegX, -0.02, 0);
  hips.add(rightUpperLeg);

  const rightLowerLeg = new THREE.Bone();
  rightLowerLeg.name = "RightLowerLeg";
  rightLowerLeg.position.set(0, -0.40, 0);
  rightUpperLeg.add(rightLowerLeg);

  const rightFoot = new THREE.Bone();
  rightFoot.name = "RightFoot";
  rightFoot.position.set(0, -0.39, 0.04);
  rightLowerLeg.add(rightFoot);

  const disposables: Array<{ dispose: () => void }> = [
    skinMat, hairMat, jacketMat, pinkMat, tieMat, goldMat, shoeMat, pantsMat, faceMat,
    ...Object.values(faceTextures),
  ];
  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const mkMesh = (g: THREE.BufferGeometry, m: THREE.Material, cast = true) => {
    const mesh = new THREE.Mesh(regGeo(g), m);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    return mesh;
  };

  // ---------------- HEAD & ANIME HAIR ----------------
  const headMesh = mkMesh(new THREE.SphereGeometry(0.145, 22, 18), faceMat);
  // Rotate sphere so canvas center (u=0.5) faces straight forward (+Z)
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.position.set(0, 0.04, 0);
  headMesh.scale.set(0.95, 1.0, 0.92);
  head.add(headMesh);

  const neckMesh = mkMesh(new THREE.CylinderGeometry(0.044, 0.052, 0.13, 12), skinMat);
  neckMesh.position.set(0, 0.05, 0);
  neck.add(neckMesh);

  // Sculpted anime hair cap + bangs
  const hairCap = mkMesh(new THREE.SphereGeometry(0.155, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairCap.position.set(0, 0.06, -0.015);
  hairCap.scale.set(1.0, 1.02, 1.0);
  head.add(hairCap);

  // Back hair volume behind skull
  const hairSkullBack = mkMesh(new THREE.SphereGeometry(0.152, 16, 14), hairMat);
  hairSkullBack.position.set(0, 0.03, -0.06);
  hairSkullBack.scale.set(0.98, 0.95, 0.72);
  head.add(hairSkullBack);

  // Layered anime front bangs
  const bangAngles = [-0.52, -0.26, 0, 0.26, 0.52];
  for (let i = 0; i < bangAngles.length; i++) {
    const a = bangAngles[i];
    const bang = mkMesh(new THREE.ConeGeometry(0.042, isFemale ? 0.15 : 0.135, 6), hairMat);
    bang.position.set(Math.sin(a) * 0.125, 0.105 - (i % 2) * 0.01, Math.cos(a) * 0.122);
    bang.rotation.x = Math.PI - 0.18;
    bang.rotation.z = -a * 0.35;
    head.add(bang);
  }

  // Side framing hair locks
  for (const side of [-1, 1]) {
    const lock = mkMesh(
      new THREE.ConeGeometry(isFemale ? 0.038 : 0.032, isFemale ? 0.30 : 0.16, 7),
      hairMat
    );
    lock.position.set(side * 0.132, isFemale ? -0.04 : 0.02, 0.04);
    lock.rotation.x = Math.PI - 0.08;
    lock.rotation.z = side * 0.08;
    head.add(lock);
  }

  // Signature blush sakura hairpin for Hafsa
  if (isFemale) {
    const pinGroup = new THREE.Group();
    pinGroup.position.set(0.115, 0.125, 0.085);
    pinGroup.rotation.set(-0.2, 0.65, -0.2);
    const petalGeo = regGeo(new THREE.SphereGeometry(0.02, 8, 8));
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2;
      const pm = new THREE.Mesh(petalGeo, pinkMat);
      pm.position.set(Math.cos(ang) * 0.026, Math.sin(ang) * 0.026, 0);
      pm.scale.set(1, 0.72, 0.45);
      pinGroup.add(pm);
    }
    const center = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.012, 8, 8)), goldMat);
    pinGroup.add(center);
    head.add(pinGroup);
  } else {
    // Stylish anime ahoge / top hair strand for Young Man
    const tuft = mkMesh(new THREE.ConeGeometry(0.038, 0.11, 6), hairMat);
    tuft.position.set(0.02, 0.21, 0.02);
    tuft.rotation.set(0.4, 0, -0.55);
    head.add(tuft);
  }

  // Real SkinnedMesh long flowing back hair for Hafsa (or short layered nape hair for Young Man)
  let hairSkeleton: THREE.Skeleton | null = null;
  if (isFemale) {
    const hairSkinned = createSkinnedHairDrape(head, hairBack, hairBackTip, hairMat);
    hairSkinned.mesh.position.set(0, 0.0, -0.09);
    root.add(hairSkinned.mesh);
    disposables.push(hairSkinned.mesh.geometry);
    hairSkeleton = hairSkinned.skeleton;
  }

  // ---------------- TORSO & OUTFIT ----------------
  let skirtFront: THREE.Bone | undefined;
  let skirtBack: THREE.Bone | undefined;
  let skirtLeft: THREE.Bone | undefined;
  let skirtRight: THREE.Bone | undefined;
  let skirtSkeleton: THREE.Skeleton | null = null;

  if (isFemale) {
    // Fitted ivory bodice
    const bodice = mkMesh(new THREE.CylinderGeometry(0.118, 0.105, 0.28, 16), jacketMat);
    bodice.position.set(0, 0.02, 0);
    bodice.scale.set(1.06, 1, 0.8);
    chest.add(bodice);

    // Blush ribbon collar
    const collar = mkMesh(new THREE.TorusGeometry(0.068, 0.012, 8, 16), pinkMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.145, 0.005);
    chest.add(collar);

    // Gold waist sash & bow matching the book's exact Hafsa design
    const sash = mkMesh(new THREE.TorusGeometry(0.118, 0.016, 8, 20), goldMat);
    sash.rotation.x = Math.PI / 2;
    sash.scale.set(1.05, 0.82, 1);
    sash.position.set(0, 0.03, 0);
    spine.add(sash);

    const bowL = mkMesh(new THREE.ConeGeometry(0.034, 0.08, 6), goldMat);
    bowL.position.set(0.04, 0.03, 0.115);
    bowL.rotation.z = -Math.PI / 2 + 0.25;
    spine.add(bowL);
    const bowR = mkMesh(new THREE.ConeGeometry(0.034, 0.08, 6), goldMat);
    bowR.position.set(-0.04, 0.03, 0.115);
    bowR.rotation.z = Math.PI / 2 - 0.25;
    spine.add(bowR);

    // Real SkinnedMesh chiffon pleated skirt anchored to Hips + 4 Skirt bones
    skirtFront = new THREE.Bone();
    skirtFront.position.set(0, -0.02, 0.14);
    hips.add(skirtFront);
    skirtBack = new THREE.Bone();
    skirtBack.position.set(0, -0.02, -0.14);
    hips.add(skirtBack);
    skirtLeft = new THREE.Bone();
    skirtLeft.position.set(0.14, -0.02, 0);
    hips.add(skirtLeft);
    skirtRight = new THREE.Bone();
    skirtRight.position.set(-0.14, -0.02, 0);
    hips.add(skirtRight);

    const skirtSkinned = createSkinnedSkirt(hips, skirtFront, skirtBack, skirtLeft, skirtRight, pinkMat);
    root.add(skirtSkinned.mesh);
    disposables.push(skirtSkinned.mesh.geometry);
    skirtSkeleton = skirtSkinned.skeleton;

    // Ivory scalloped lace underskirt hem
    const hem = mkMesh(new THREE.TorusGeometry(0.365, 0.02, 8, 24), jacketMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.set(0, -0.45, 0);
    hips.add(hem);
  } else {
    // Young Man: tailored ivory jacket over blush-pink vest & deep crimson tie
    const jacket = mkMesh(new THREE.CylinderGeometry(0.16, 0.135, 0.34, 16), jacketMat);
    jacket.position.set(0, 0.0, 0);
    jacket.scale.set(1.06, 1, 0.72);
    chest.add(jacket);

    // Blush-pink inner vest
    const vest = mkMesh(new THREE.BoxGeometry(0.15, 0.30, 0.14), pinkMat);
    vest.position.set(0, 0.01, 0.055);
    chest.add(vest);

    // Crisp crimson tie
    const tie = mkMesh(new THREE.BoxGeometry(0.036, 0.22, 0.02), tieMat);
    tie.position.set(0, 0.02, 0.132);
    chest.add(tie);

    // Gold jacket buttons
    for (const by of [-0.04, -0.10]) {
      const btn = mkMesh(new THREE.SphereGeometry(0.011, 8, 8), goldMat);
      btn.position.set(0.042, by, 0.125);
      chest.add(btn);
    }

    // Jacket waist / coat tails
    const waist = mkMesh(new THREE.CylinderGeometry(0.132, 0.155, 0.18, 14), jacketMat);
    waist.scale.set(1.04, 1, 0.74);
    waist.position.set(0, 0.0, 0);
    hips.add(waist);
  }

  // ---------------- ARMS & HANDS ----------------
  const buildArm = (upper: THREE.Bone, fore: THREE.Bone, hand: THREE.Bone, isLeft: boolean) => {
    const sign = isLeft ? 1 : -1;
    // Shoulder cap / flutter sleeve
    if (isFemale) {
      const flutter = mkMesh(new THREE.ConeGeometry(0.072, 0.095, 10), jacketMat);
      flutter.position.set(sign * 0.015, -0.02, 0);
      flutter.rotation.z = sign * 0.25;
      upper.add(flutter);
    } else {
      const sh = mkMesh(new THREE.SphereGeometry(0.058, 10, 10), jacketMat);
      upper.add(sh);
    }
    const uGeo = new THREE.CylinderGeometry(isFemale ? 0.032 : 0.042, isFemale ? 0.028 : 0.038, 0.25, 10);
    const uMesh = mkMesh(uGeo, isFemale ? skinMat : jacketMat);
    uMesh.position.set(0, -0.125, 0);
    upper.add(uMesh);

    const fGeo = new THREE.CylinderGeometry(isFemale ? 0.027 : 0.036, isFemale ? 0.023 : 0.031, 0.22, 10);
    const fMesh = mkMesh(fGeo, isFemale ? skinMat : jacketMat);
    fMesh.position.set(0, -0.11, 0);
    fore.add(fMesh);

    if (!isFemale) {
      const cuff = mkMesh(new THREE.CylinderGeometry(0.034, 0.032, 0.035, 10), jacketMat);
      cuff.position.set(0, -0.21, 0);
      fore.add(cuff);
    }

    const palm = mkMesh(new THREE.SphereGeometry(isFemale ? 0.031 : 0.036, 10, 10), skinMat);
    palm.scale.set(0.85, 1.15, 0.72);
    palm.position.set(0, -0.02, 0.005);
    hand.add(palm);
  };

  buildArm(leftUpperArm, leftForearm, leftHand, true);
  buildArm(rightUpperArm, rightForearm, rightHand, false);

  // ---------------- LEGS & SHOES ----------------
  const buildLeg = (upper: THREE.Bone, lower: THREE.Bone, foot: THREE.Bone) => {
    const legMat = isFemale ? skinMat : pantsMat;
    const thigh = mkMesh(new THREE.CylinderGeometry(isFemale ? 0.048 : 0.058, isFemale ? 0.039 : 0.049, 0.40, 12), legMat);
    thigh.position.set(0, -0.20, 0);
    upper.add(thigh);

    const calf = mkMesh(new THREE.CylinderGeometry(isFemale ? 0.038 : 0.048, isFemale ? 0.030 : 0.040, 0.38, 12), legMat);
    calf.position.set(0, -0.19, 0);
    lower.add(calf);

    const shoe = mkMesh(new THREE.BoxGeometry(0.088, 0.068, 0.165), shoeMat);
    shoe.position.set(0, -0.015, 0.025);
    foot.add(shoe);
  };

  buildLeg(leftUpperLeg, leftLowerLeg, leftFoot);
  buildLeg(rightUpperLeg, rightLowerLeg, rightFoot);

  // Full skeleton list
  const boneList: THREE.Bone[] = [
    hips, spine, chest, neck, head, hairBack, hairBackTip,
    leftUpperArm, leftForearm, leftHand,
    rightUpperArm, rightForearm, rightHand,
    leftUpperLeg, leftLowerLeg, leftFoot,
    rightUpperLeg, rightLowerLeg, rightFoot,
  ];
  if (skirtFront && skirtBack && skirtLeft && skirtRight) {
    boneList.push(skirtFront, skirtBack, skirtLeft, skirtRight);
  }
  const skeleton = new THREE.Skeleton(boneList);

  // ---------------- ANIMATION MIXER & CLIPS ----------------
  const mixer = new THREE.AnimationMixer(root);
  const clipDefs = createAnimationClips(baseHipY, isFemale);
  const actions = {} as Record<CharacterActionName, THREE.AnimationAction>;

  (Object.keys(clipDefs) as CharacterActionName[]).forEach((name) => {
    const act = mixer.clipAction(clipDefs[name]);
    act.setLoop(THREE.LoopRepeat, Infinity);
    actions[name] = act;
  });

  let activeAction: CharacterActionName = "idle";
  actions.idle.play();

  let currentExpr: FaceExpression = "smile";
  let lastBlinkTime = Math.random() * 2.5;
  let blinkingUntil = 0;

  const playAction = (name: CharacterActionName, fadeSec = 0.4) => {
    if (name === activeAction) return;
    const prev = actions[activeAction];
    const next = actions[name];
    next.reset().setEffectiveWeight(1).fadeIn(fadeSec).play();
    prev.fadeOut(fadeSec);
    activeAction = name;
  };

  let lastElapsed = 0;

  const setExpression = (expr: FaceExpression) => {
    currentExpr = expr;
    if (lastElapsed >= blinkingUntil) {
      faceMat.map = faceTextures[expr];
      faceMat.needsUpdate = false;
    }
  };

  const update = (dt: number, elapsed: number, windStrength = 0.3) => {
    lastElapsed = elapsed;
    mixer.update(dt);

    // Subtle secondary spring-like hair motion on real bones
    hairBack.rotation.x = 0.14 + Math.sin(elapsed * 2.1) * 0.09 * (0.4 + windStrength);
    hairBack.rotation.z = Math.sin(elapsed * 1.45) * 0.08 * (0.5 + windStrength);
    hairBackTip.rotation.x = 0.08 + Math.sin(elapsed * 2.6 - 0.6) * 0.11 * (0.4 + windStrength);

    // Smooth secondary dress ruffle sway on Hafsa's SkinnedMesh skirt bones
    if (skirtFront && skirtBack && skirtLeft && skirtRight) {
      const swayAmp = activeAction === "dance" ? 0.14 : activeAction === "walk" ? 0.14 : 0.06;
      const sideAmp = activeAction === "dance" ? 0.24 : swayAmp * 0.85;
      skirtFront.rotation.x = -0.04 + Math.sin(elapsed * 3.1) * swayAmp * 0.55;
      skirtBack.rotation.x = -Math.sin(elapsed * 3.1 + 0.5) * (activeAction === "dance" ? 0.22 : swayAmp) - windStrength * 0.08;
      skirtLeft.rotation.z = -Math.cos(elapsed * 2.7) * sideAmp;
      skirtRight.rotation.z = Math.cos(elapsed * 2.7) * sideAmp;
    }

    // Automatic soft eye-blinking
    const now = elapsed;
    if (now - lastBlinkTime > 3.6 + (isFemale ? 0.3 : 0.9)) {
      lastBlinkTime = now;
      blinkingUntil = now + 0.15;
      faceMat.map = faceTextures.blink;
    } else if (now >= blinkingUntil && faceMat.map === faceTextures.blink) {
      faceMat.map = faceTextures[currentExpr];
    }
  };

  const dispose = () => {
    mixer.stopAllAction();
    mixer.uncacheRoot(root);
    hairSkeleton?.dispose();
    skirtSkeleton?.dispose();
    skeleton.dispose();
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    skeleton,
    mixer,
    bones: {
      hips, spine, chest, neck, head, hairBack, hairBackTip,
      leftUpperArm, leftForearm, leftHand,
      rightUpperArm, rightForearm, rightHand,
      leftUpperLeg, leftLowerLeg, leftFoot,
      rightUpperLeg, rightLowerLeg, rightFoot,
      skirtFront, skirtBack, skirtLeft, skirtRight,
    },
    actions,
    get activeAction() {
      return activeAction;
    },
    playAction,
    setExpression,
    update,
    dispose,
    isFemale,
  };
}
