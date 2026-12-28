import * as THREE from 'three';
import type { MobDef, MobId } from '../core/types';
import { buildItemRig } from '../items/itemBuilder';
import type { ItemId } from '../items/itemGuide';
import { disposeObject3DResources } from '../render/sceneHelpers';
import { KIRBY_ABILITY_MAP, type KirbyAbilityId } from './kirbyCopySystem';
import { MOB_MAP } from './roster';
import { getMobFaceTexture } from './mobTextures';

export interface MobRig {
  root: THREE.Group;
  head?: THREE.Object3D;
  limbs: THREE.Object3D[];
  wings?: THREE.Object3D[];
  orbitals?: THREE.Object3D[];
  inhaleMouth?: THREE.Object3D;
  heroHalo?: THREE.Object3D;
  handAnchor: THREE.Group;
  heldItem?: ItemId;
  mobId: MobId;
  heightBlocks: number;
}

function makeSolidMat(color: string, opts?: { transparent?: boolean; opacity?: number; emissive?: string }): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({
    color,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
    emissive: opts?.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts?.emissive ? 0.45 : 0,
  });
}

function makeHeadMesh(
  w: number,
  h: number,
  d: number,
  mob: MobDef,
  headless: boolean,
): THREE.Mesh {
  const baseMat = makeSolidMat(mob.palette.head);
  const faceTex = headless ? null : getMobFaceTexture(mob.id);
  const frontMat = faceTex
    ? new THREE.MeshLambertMaterial({
        map: faceTex,
        emissive:
          mob.id === 'enderman' || mob.id === 'warden' || mob.id === 'ender_dragon'
            ? new THREE.Color(mob.palette.eye)
            : new THREE.Color(0x000000),
        emissiveIntensity:
          mob.id === 'enderman' || mob.id === 'warden' || mob.id === 'ender_dragon' ? 0.15 : 0,
      })
    : baseMat;
  // BoxGeometry material order: +x, -x, +y, -y, +z (front), -z
  const mats = [baseMat, baseMat, baseMat, baseMat, frontMat, baseMat];
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeBox(w: number, h: number, d: number, color: string, opts?: { transparent?: boolean; opacity?: number; emissive?: string }): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeSolidMat(color, opts));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildHumanoid(mob: MobDef, headless: boolean): MobRig {
  const root = new THREE.Group();
  const limbs: THREE.Object3D[] = [];
  const scale = mob.heightBlocks / 2;

  const isBulky = mob.id === 'iron_golem' || mob.id === 'warden';
  const isThin = mob.id === 'skeleton' || mob.id === 'wither_skeleton';
  const bodyW = isBulky ? 0.78 : isThin ? 0.42 : 0.5;
  const bodyH = 0.72 * scale;
  const bodyD = isBulky ? 0.46 : 0.28;
  const legH = 0.72 * scale;
  const legW = isBulky ? 0.24 : isThin ? 0.12 : 0.2;
  const headSize = isBulky ? 0.52 : 0.48;

  // Legs
  const leftLeg = makeBox(legW, legH, legW, mob.palette.limb);
  leftLeg.position.set(-bodyW * 0.27, legH / 2, 0);
  const rightLeg = makeBox(legW, legH, legW, mob.palette.limb);
  rightLeg.position.set(bodyW * 0.27, legH / 2, 0);
  root.add(leftLeg, rightLeg);
  limbs.push(leftLeg, rightLeg);

  // Body
  const body = makeBox(bodyW, bodyH, bodyD, mob.palette.body);
  body.position.set(0, legH + bodyH / 2, 0);
  root.add(body);

  // Warden glowing sculk chest
  if (mob.id === 'warden') {
    const heart = makeBox(0.36, 0.34, 0.06, mob.palette.accent, { emissive: mob.palette.accent });
    heart.position.set(0, legH + bodyH * 0.55, bodyD / 2 + 0.02);
    root.add(heart);
  }

  // Arms
  const armW = isBulky ? 0.22 : isThin ? 0.11 : 0.18;
  const armH = isBulky ? 0.95 * scale : 0.68 * scale;
  const leftArm = makeBox(armW, armH, armW, mob.palette.body);
  const rightArm = makeBox(armW, armH, armW, mob.palette.body);
  const armY = legH + bodyH - armH / 2;
  if (mob.id === 'zombie' || mob.id === 'drowned') {
    leftArm.rotation.x = -Math.PI / 2.2;
    rightArm.rotation.x = -Math.PI / 2.2;
    leftArm.position.set(-(bodyW / 2 + armW / 2), legH + bodyH - 0.14, 0.26);
    rightArm.position.set(bodyW / 2 + armW / 2, legH + bodyH - 0.14, 0.26);
  } else {
    leftArm.position.set(-(bodyW / 2 + armW / 2), armY, 0);
    rightArm.position.set(bodyW / 2 + armW / 2, armY, 0);
  }
  root.add(leftArm, rightArm);
  limbs.push(leftArm, rightArm);

  // Head
  const head = makeHeadMesh(headSize, headSize, headSize, mob, headless);
  head.position.set(0, legH + bodyH + headSize / 2, 0);
  root.add(head);

  // Iconic accessories
  if (mob.id === 'villager' || mob.id === 'wandering_trader' || mob.id === 'witch') {
    const nose = makeBox(0.12, 0.2, 0.12, mob.palette.head);
    nose.position.set(0, -0.06, headSize / 2 + 0.05);
    head.add(nose);
  }
  if (mob.id === 'witch') {
    const brim = makeBox(0.68, 0.08, 0.68, mob.palette.accent);
    brim.position.set(0, headSize / 2 + 0.03, 0);
    const cone = makeBox(0.38, 0.36, 0.38, mob.palette.accent);
    cone.position.set(0, headSize / 2 + 0.24, -0.04);
    head.add(brim, cone);
  }
  if (mob.id === 'warden') {
    const hornL = makeBox(0.14, 0.32, 0.08, mob.palette.accent, { emissive: mob.palette.accent });
    hornL.position.set(-headSize * 0.56, 0.16, 0);
    const hornR = makeBox(0.14, 0.32, 0.08, mob.palette.accent, { emissive: mob.palette.accent });
    hornR.position.set(headSize * 0.56, 0.16, 0);
    head.add(hornL, hornR);
  }
  if (mob.id === 'piglin' || mob.id === 'zombified_piglin') {
    const earL = makeBox(0.08, 0.22, 0.14, mob.palette.head);
    earL.position.set(-headSize / 2 - 0.04, 0.06, 0);
    earL.rotation.z = 0.25;
    const earR = makeBox(0.08, 0.22, 0.14, mob.palette.head);
    earR.position.set(headSize / 2 + 0.04, 0.06, 0);
    earR.rotation.z = -0.25;
    head.add(earL, earR);
  }
  if (mob.id === 'snow_golem') {
    const torsoLow = makeBox(0.66, 0.56, 0.66, mob.palette.body);
    torsoLow.position.set(0, 0.28, 0);
    root.add(torsoLow);
  }

  const handAnchor = new THREE.Group();
  handAnchor.position.set(0, -armH * 0.42, 0.2);
  handAnchor.rotation.x = 0.45;
  rightArm.add(handAnchor);

  return { root, head, limbs, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
}

function buildQuadruped(mob: MobDef, headless: boolean): MobRig {
  const root = new THREE.Group();
  const limbs: THREE.Object3D[] = [];

  // Special case: Creeper (tall green stalk + 4 stubby feet + iconic head!)
  if (mob.id === 'creeper') {
    const footH = 0.42;
    const footCoords: Array<[number, number]> = [
      [-0.16, 0.22],
      [0.16, 0.22],
      [-0.16, -0.22],
      [0.16, -0.22],
    ];
    for (const [fx, fz] of footCoords) {
      const foot = makeBox(0.24, footH, 0.24, mob.palette.limb);
      foot.position.set(fx, footH / 2, fz);
      root.add(foot);
      limbs.push(foot);
    }
    const body = makeBox(0.5, 0.96, 0.34, mob.palette.body);
    body.position.set(0, footH + 0.48, 0);
    root.add(body);

    const head = makeHeadMesh(0.56, 0.56, 0.56, mob, headless);
    head.position.set(0, footH + 0.96 + 0.28, 0);
    const handAnchor = new THREE.Group();
    handAnchor.position.set(0.38, footH + 0.65, 0.26);
    root.add(head, handAnchor);
    return { root, head, limbs, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
  }

  // Special case: Spider (low flat body + 8 angled legs)
  if (mob.id === 'spider') {
    const abdomen = makeBox(0.68, 0.42, 0.72, mob.palette.body);
    abdomen.position.set(0, 0.38, -0.22);
    const head = makeHeadMesh(0.46, 0.38, 0.46, mob, headless);
    head.position.set(0, 0.36, 0.34);
    const handAnchor = new THREE.Group();
    handAnchor.position.set(0.35, 0.45, 0.45);
    root.add(abdomen, head, handAnchor);
    for (let side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const leg = makeBox(0.64, 0.09, 0.09, mob.palette.limb);
        leg.position.set(side * 0.48, 0.22, -0.28 + i * 0.2);
        leg.rotation.z = side * -0.42;
        root.add(leg);
        limbs.push(leg);
      }
    }
    return { root, head, limbs, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
  }

  // Special case: Chicken (tiny white body + beak + wattle + 2 yellow legs)
  if (mob.id === 'chicken') {
    const legL = makeBox(0.08, 0.24, 0.08, mob.palette.limb);
    legL.position.set(-0.1, 0.12, 0);
    const legR = makeBox(0.08, 0.24, 0.08, mob.palette.limb);
    legR.position.set(0.1, 0.12, 0);
    const body = makeBox(0.38, 0.34, 0.46, mob.palette.body);
    body.position.set(0, 0.4, 0);
    const head = makeHeadMesh(0.28, 0.32, 0.26, mob, headless);
    head.position.set(0, 0.64, 0.22);
    const beak = makeBox(0.16, 0.08, 0.14, mob.palette.limb);
    beak.position.set(0, -0.02, 0.18);
    const wattle = makeBox(0.08, 0.08, 0.06, mob.palette.accent);
    wattle.position.set(0, -0.1, 0.15);
    head.add(beak, wattle);
    const handAnchor = new THREE.Group();
    handAnchor.position.set(0.28, 0.48, 0.2);
    root.add(legL, legR, body, head, handAnchor);
    limbs.push(legL, legR);
    return { root, head, limbs, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
  }

  // Standard cute quadruped (cat, wolf, sheep, pig, cow, fox, panda, axolotl, rabbit)
  const isSmall = mob.heightBlocks < 0.85;
  const legH = isSmall ? 0.22 : 0.42;
  const legW = isSmall ? 0.11 : 0.18;
  const bodyW = isSmall ? 0.34 : 0.56;
  const bodyH = isSmall ? 0.28 : 0.48;
  const bodyD = isSmall ? 0.62 : 0.84;
  const headW = isSmall ? 0.32 : 0.46;
  const headH = isSmall ? 0.28 : 0.44;

  const legOffsets: Array<[number, number]> = [
    [-bodyW * 0.35, bodyD * 0.35],
    [bodyW * 0.35, bodyD * 0.35],
    [-bodyW * 0.35, -bodyD * 0.35],
    [bodyW * 0.35, -bodyD * 0.35],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = makeBox(legW, legH, legW, mob.palette.limb);
    leg.position.set(lx, legH / 2, lz);
    root.add(leg);
    limbs.push(leg);
  }

  const body = makeBox(bodyW, bodyH, bodyD, mob.palette.body);
  body.position.set(0, legH + bodyH / 2, 0);
  root.add(body);

  const head = makeHeadMesh(headW, headH, headW * 0.9, mob, headless);
  head.position.set(0, legH + bodyH * 0.78, bodyD / 2 + headW * 0.34);
  root.add(head);

  // Ears, tails, gills
  if (mob.id === 'cat' || mob.id === 'fox' || mob.id === 'wolf') {
    const earL = makeBox(0.08, 0.12, 0.08, mob.palette.head);
    earL.position.set(-headW * 0.32, headH / 2 + 0.05, 0);
    const earR = makeBox(0.08, 0.12, 0.08, mob.palette.head);
    earR.position.set(headW * 0.32, headH / 2 + 0.05, 0);
    head.add(earL, earR);

    const tail = makeBox(0.11, 0.11, 0.42, mob.id === 'fox' ? mob.palette.accent : mob.palette.body);
    tail.position.set(0, legH + bodyH * 0.72, -bodyD / 2 - 0.18);
    tail.rotation.x = 0.45;
    root.add(tail);
    limbs.push(tail);
  }
  if (mob.id === 'rabbit') {
    const earL = makeBox(0.08, 0.28, 0.06, mob.palette.head);
    earL.position.set(-0.08, headH / 2 + 0.13, -0.02);
    const earR = makeBox(0.08, 0.28, 0.06, mob.palette.head);
    earR.position.set(0.08, headH / 2 + 0.13, -0.02);
    head.add(earL, earR);
  }
  if (mob.id === 'axolotl') {
    // 6 iconic pink external gills!
    for (const side of [-1, 1]) {
      for (const gy of [-0.08, 0.02, 0.1]) {
        const gill = makeBox(0.14, 0.06, 0.04, mob.palette.accent);
        gill.position.set(side * (headW / 2 + 0.06), gy, -0.02);
        head.add(gill);
      }
    }
    const tail = makeBox(0.08, 0.18, 0.48, mob.palette.accent);
    tail.position.set(0, legH + bodyH * 0.5, -bodyD / 2 - 0.22);
    root.add(tail);
  }
  if (mob.id === 'panda') {
    const earL = makeBox(0.12, 0.12, 0.08, mob.palette.accent);
    earL.position.set(-headW * 0.38, headH / 2 + 0.04, 0);
    const earR = makeBox(0.12, 0.12, 0.08, mob.palette.accent);
    earR.position.set(headW * 0.38, headH / 2 + 0.04, 0);
    head.add(earL, earR);
  }

  const handAnchor = new THREE.Group();
  handAnchor.position.set(bodyW * 0.62, legH + bodyH * 0.62, bodyD * 0.35);
  root.add(handAnchor);

  return { root, head, limbs, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
}

function buildTallOrFloat(mob: MobDef, headless: boolean): MobRig {
  const root = new THREE.Group();
  const limbs: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  const orbitals: THREE.Object3D[] = [];

  if (mob.id === 'enderman') {
    // Iconic 3-block tall slender Enderman holding a cute grass block!
    const legH = 1.5;
    const legL = makeBox(0.14, legH, 0.14, mob.palette.limb);
    legL.position.set(-0.14, legH / 2, 0);
    const legR = makeBox(0.14, legH, 0.14, mob.palette.limb);
    legR.position.set(0.14, legH / 2, 0);
    const body = makeBox(0.46, 0.85, 0.24, mob.palette.body);
    body.position.set(0, legH + 0.425, 0);
    const head = makeHeadMesh(0.5, 0.5, 0.5, mob, headless);
    head.position.set(0, legH + 0.85 + 0.25, 0); // total height = 2.85 blocks!

    const armL = makeBox(0.12, 1.35, 0.12, mob.palette.limb);
    armL.position.set(-0.3, legH + 0.55, 0.24);
    armL.rotation.x = -0.5;
    const armR = makeBox(0.12, 1.35, 0.12, mob.palette.limb);
    armR.position.set(0.3, legH + 0.55, 0.24);
    armR.rotation.x = -0.5;

    // Cute held grass cube in hands
    const heldGrass = makeBox(0.36, 0.36, 0.36, '#5ea832');
    heldGrass.position.set(0, legH + 0.28, 0.52);

    const handAnchor = new THREE.Group();
    handAnchor.position.set(0.12, -0.52, 0.22);
    armR.add(handAnchor);

    root.add(legL, legR, body, head, armL, armR, heldGrass);
    limbs.push(legL, legR, armL, armR);
    return { root, head, limbs, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
  }

  if (mob.id === 'slime' || mob.id === 'magma_cube') {
    const outer = makeBox(
      0.92,
      0.92,
      0.92,
      mob.palette.body,
      mob.id === 'slime' ? { transparent: true, opacity: 0.72 } : undefined,
    );
    outer.position.set(0, 0.46, 0);
    const core = makeHeadMesh(0.68, 0.68, 0.68, mob, headless);
    core.position.set(0, 0.46, 0.04);
    const handAnchor = new THREE.Group();
    handAnchor.position.set(0.55, 0.52, 0.25);
    root.add(outer, core, handAnchor);
    return { root, head: core, limbs, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
  }

  if (mob.id === 'bee') {
    const body = makeHeadMesh(0.48, 0.44, 0.66, mob, headless);
    body.position.set(0, 0.75, 0);
    // Dark bee stripes
    const stripe = makeBox(0.5, 0.46, 0.14, mob.palette.accent);
    stripe.position.set(0, 0, -0.08);
    body.add(stripe);

    const wingL = makeBox(0.46, 0.04, 0.28, mob.palette.limb, { transparent: true, opacity: 0.75 });
    wingL.position.set(-0.34, 0.98, 0);
    const wingR = makeBox(0.46, 0.04, 0.28, mob.palette.limb, { transparent: true, opacity: 0.75 });
    wingR.position.set(0.34, 0.98, 0);
    const handAnchor = new THREE.Group();
    handAnchor.position.set(0.32, 0.66, 0.28);
    root.add(body, wingL, wingR, handAnchor);
    wings.push(wingL, wingR);
    return { root, head: body, limbs, wings, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
  }

  if (mob.id === 'allay' || mob.id === 'phantom') {
    const isPhantom = mob.id === 'phantom';
    const body = makeBox(isPhantom ? 0.42 : 0.34, isPhantom ? 0.22 : 0.42, isPhantom ? 0.76 : 0.24, mob.palette.body, {
      emissive: mob.id === 'allay' ? mob.palette.body : undefined,
    });
    body.position.set(0, 0.95, 0);
    const head = makeHeadMesh(isPhantom ? 0.38 : 0.36, isPhantom ? 0.24 : 0.36, 0.36, mob, headless);
    head.position.set(0, isPhantom ? 0.96 : 1.32, isPhantom ? 0.46 : 0);

    const wingW = isPhantom ? 0.78 : 0.42;
    const wingL = makeBox(wingW, 0.06, isPhantom ? 0.48 : 0.24, mob.palette.accent, { transparent: true, opacity: 0.85 });
    wingL.position.set(-(wingW / 2 + 0.14), 1.05, 0);
    const wingR = makeBox(wingW, 0.06, isPhantom ? 0.48 : 0.24, mob.palette.accent, { transparent: true, opacity: 0.85 });
    wingR.position.set(wingW / 2 + 0.14, 1.05, 0);
    const handAnchor = new THREE.Group();
    handAnchor.position.set(0.28, 0.9, 0.3);
    root.add(body, head, wingL, wingR, handAnchor);
    wings.push(wingL, wingR);
    return { root, head, limbs, wings, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
  }

  if (mob.id === 'blaze') {
    const head = makeHeadMesh(0.5, 0.5, 0.5, mob, headless);
    head.position.set(0, 1.4, 0);
    const core = makeBox(0.24, 0.8, 0.24, mob.palette.body, { emissive: mob.palette.accent });
    core.position.set(0, 0.85, 0);
    const handAnchor = new THREE.Group();
    handAnchor.position.set(0.52, 1.15, 0.22);
    root.add(head, core, handAnchor);

    for (let i = 0; i < 6; i++) {
      const rod = makeBox(0.1, 0.52, 0.1, mob.palette.limb, { emissive: mob.palette.body });
      const ang = (i / 6) * Math.PI * 2;
      rod.position.set(Math.cos(ang) * 0.45, 0.75 + (i % 2) * 0.28, Math.sin(ang) * 0.45);
      root.add(rod);
      orbitals.push(rod);
    }
    return { root, head, limbs, orbitals, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
  }

  // Ghast
  const head = makeHeadMesh(1.35, 1.35, 1.35, mob, headless);
  head.position.set(0, 1.55, 0);
  const handAnchor = new THREE.Group();
  handAnchor.position.set(0.85, 1.25, 0.45);
  root.add(head, handAnchor);
  for (let gx = -1; gx <= 1; gx++) {
    for (let gz = -1; gz <= 1; gz++) {
      const tentacle = makeBox(0.14, 0.68, 0.14, mob.palette.limb);
      tentacle.position.set(gx * 0.36, 0.58, gz * 0.36);
      root.add(tentacle);
      limbs.push(tentacle);
    }
  }
  return { root, head, limbs, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
}

function buildBoss(mob: MobDef, headless: boolean): MobRig {
  const root = new THREE.Group();
  const limbs: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];

  if (mob.id === 'wither') {
    const spine = makeBox(0.28, 1.1, 0.24, mob.palette.body);
    spine.position.set(0, 1.05, 0);
    const bar = makeBox(1.25, 0.22, 0.24, mob.palette.body);
    bar.position.set(0, 1.52, 0);
    const headMid = makeHeadMesh(0.48, 0.48, 0.48, mob, headless);
    headMid.position.set(0, 1.88, 0.05);
    const headL = makeHeadMesh(0.38, 0.38, 0.38, mob, headless);
    headL.position.set(-0.56, 1.72, 0.05);
    const headR = makeHeadMesh(0.38, 0.38, 0.38, mob, headless);
    headR.position.set(0.56, 1.72, 0.05);
    const handAnchor = new THREE.Group();
    handAnchor.position.set(0.76, 1.35, 0.32);
    root.add(spine, bar, headMid, headL, headR, handAnchor);
    return { root, head: headMid, limbs, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
  }

  // Ender Dragon! Majestic dark voxel dragon with horns, snout, wings, segmented tail
  const body = makeBox(0.86, 0.68, 1.45, mob.palette.body);
  body.position.set(0, 1.45, 0);
  const neck = makeBox(0.42, 0.42, 0.6, mob.palette.body);
  neck.position.set(0, 1.68, 0.92);
  const head = makeHeadMesh(0.58, 0.52, 0.64, mob, headless);
  head.position.set(0, 1.78, 1.42);
  const snout = makeBox(0.44, 0.28, 0.42, mob.palette.head);
  snout.position.set(0, -0.06, 0.42);
  const hornL = makeBox(0.1, 0.26, 0.14, mob.palette.limb);
  hornL.position.set(-0.2, 0.32, -0.1);
  const hornR = makeBox(0.1, 0.26, 0.14, mob.palette.limb);
  hornR.position.set(0.2, 0.32, -0.1);
  head.add(snout, hornL, hornR);

  // Dorsal spine ridges
  for (let i = 0; i < 4; i++) {
    const spike = makeBox(0.12, 0.22, 0.18, mob.palette.accent, { emissive: mob.palette.accent });
    spike.position.set(0, 1.88, -0.45 + i * 0.32);
    root.add(spike);
  }

  // Articulated Wings
  const wingL = new THREE.Group();
  wingL.position.set(-0.42, 1.68, 0.1);
  const wingLMesh = makeBox(1.55, 0.08, 0.95, mob.palette.limb);
  wingLMesh.position.set(-0.78, 0, -0.1);
  wingL.add(wingLMesh);

  const wingR = new THREE.Group();
  wingR.position.set(0.42, 1.68, 0.1);
  const wingRMesh = makeBox(1.55, 0.08, 0.95, mob.palette.limb);
  wingRMesh.position.set(0.78, 0, -0.1);
  wingR.add(wingRMesh);
  wings.push(wingL, wingR);

  // Tail segments
  for (let i = 0; i < 4; i++) {
    const seg = makeBox(0.32 - i * 0.05, 0.28 - i * 0.04, 0.4, mob.palette.body);
    seg.position.set(0, 1.4 - i * 0.05, -0.88 - i * 0.38);
    root.add(seg);
    limbs.push(seg);
  }

  const handAnchor = new THREE.Group();
  handAnchor.position.set(0.68, 1.4, 0.95);
  root.add(body, neck, head, wingL, wingR, handAnchor);
  return { root, head, limbs, wings, handAnchor, mobId: mob.id, heightBlocks: mob.heightBlocks };
}

function buildKirby(mob: MobDef, headless: boolean): MobRig {
  const root = new THREE.Group();
  const limbs: THREE.Object3D[] = [];
  const orbitals: THREE.Object3D[] = [];

  const yOffset = mob.id === 'kirby_star' ? 0.34 : 0;

  // Big iconic red Kirby shoes!
  const footL = makeBox(0.32, 0.2, 0.44, '#e63946');
  footL.position.set(-0.26, yOffset + 0.1, 0.08);
  const footR = makeBox(0.32, 0.2, 0.44, '#e63946');
  footR.position.set(0.26, yOffset + 0.1, 0.08);
  root.add(footL, footR);
  limbs.push(footL, footR);

  // Plump round-voxel pink Kirby body (with adorable pixel face on front!)
  const body = makeHeadMesh(0.88, 0.86, 0.86, { ...mob, palette: { ...mob.palette, head: mob.palette.body } }, headless);
  body.position.set(0, yOffset + 0.62, 0);
  root.add(body);

  // Cute stubby pink waving arms!
  const armL = makeBox(0.24, 0.26, 0.26, mob.palette.body);
  armL.position.set(-0.54, yOffset + 0.68, 0.06);
  armL.rotation.z = 0.4;
  const armR = makeBox(0.24, 0.26, 0.26, mob.palette.body);
  armR.position.set(0.54, yOffset + 0.68, 0.06);
  armR.rotation.z = -0.4;
  root.add(armL, armR);
  limbs.push(armL, armR);

  // Variant signature copy-ability hats / Warp Star!
  if (mob.id === 'kirby_star') {
    // Glowing 3D Golden Warp Star under Kirby's feet!
    const starCore = makeBox(0.95, 0.18, 0.95, '#facc15', { emissive: '#f59e0b' });
    starCore.position.set(0, 0.14, 0);
    const starDiag = makeBox(0.95, 0.18, 0.95, '#fde047', { emissive: '#facc15' });
    starDiag.position.set(0, 0.14, 0);
    starDiag.rotation.y = Math.PI / 4;
    root.add(starCore, starDiag);
  } else if (mob.id === 'kirby_creeper') {
    // Cute green Creeper hoodie cap!
    const cap = makeBox(0.94, 0.26, 0.92, '#56c750');
    cap.position.set(0, yOffset + 1.08, 0);
    const brim = makeBox(0.32, 0.14, 0.14, '#2f7a2b');
    brim.position.set(0, yOffset + 1.24, 0.1);
    root.add(cap, brim);
  } else if (mob.id === 'kirby_enderman') {
    // Dark Enderman crown + floating mini grass block!
    const hood = makeBox(0.94, 0.24, 0.92, '#1e1b29', { emissive: '#c084fc' });
    hood.position.set(0, yOffset + 1.08, 0);
    const miniGrass = makeBox(0.28, 0.28, 0.28, '#5ea832');
    miniGrass.position.set(0, yOffset + 0.56, 0.62);
    root.add(hood, miniGrass);
  } else if (mob.id === 'kirby_axolotl') {
    // 6 fluttering pink axolotl gills!
    for (const side of [-1, 1]) {
      for (const gy of [-0.14, 0.04, 0.22]) {
        const gill = makeBox(0.22, 0.09, 0.08, '#e84a90');
        gill.position.set(side * 0.54, yOffset + 0.78 + gy, -0.04);
        root.add(gill);
      }
    }
    const tail = makeBox(0.14, 0.24, 0.42, '#ff8fab');
    tail.position.set(0, yOffset + 0.42, -0.58);
    root.add(tail);
  } else if (mob.id === 'kirby_hypernova') {
    // Orbiting rainbow stars around Hypernova Kirby!
    const rainbow = ['#ff595e', '#ffca3a', '#8ac926', '#38bdf8', '#c084fc', '#ff8fab'];
    for (let i = 0; i < 6; i++) {
      const star = makeBox(0.16, 0.16, 0.16, rainbow[i], { emissive: rainbow[i] });
      const ang = (i / 6) * Math.PI * 2;
      star.position.set(Math.cos(ang) * 0.65, yOffset + 0.85, Math.sin(ang) * 0.65);
      root.add(star);
      orbitals.push(star);
    }
  }

  const handAnchor = new THREE.Group();
  handAnchor.position.set(0.14, 0.02, 0.2);
  armR.add(handAnchor);

  return {
    root,
    head: body,
    limbs,
    orbitals: orbitals.length > 0 ? orbitals : undefined,
    handAnchor,
    mobId: mob.id,
    heightBlocks: mob.heightBlocks,
  };
}

export function attachHeldItemToRig(rig: MobRig, itemId: ItemId | null, headless = false): void {
  for (const child of [...rig.handAnchor.children]) {
    rig.handAnchor.remove(child);
    disposeObject3DResources(child);
  }
  if (!itemId) {
    rig.heldItem = undefined;
    return;
  }

  const itemRig = buildItemRig(itemId, headless);
  const scale = rig.heightBlocks < 1 ? 0.38 : rig.heightBlocks > 2.5 ? 0.68 : 0.52;
  itemRig.root.scale.setScalar(scale);
  itemRig.root.position.set(0, -0.15 * scale, 0);
  itemRig.root.traverse((obj) => {
    obj.userData.actorId = rig.root.userData.actorId;
    obj.userData.mobId = rig.mobId;
  });
  rig.handAnchor.add(itemRig.root);
  rig.heldItem = itemId;
}

export function buildMobRig(mobId: MobId, headless = false): MobRig {
  const mob = MOB_MAP[mobId];
  let rig: MobRig;
  switch (mob.template) {
    case 'humanoid':
      rig = buildHumanoid(mob, headless);
      break;
    case 'quadruped':
      rig = buildQuadruped(mob, headless);
      break;
    case 'tall_float':
      rig = buildTallOrFloat(mob, headless);
      break;
    case 'boss':
      rig = buildBoss(mob, headless);
      break;
    case 'kirby':
      rig = buildKirby(mob, headless);
      break;
  }
  rig.root.userData.mobId = mobId;
  return rig;
}

export function buildKirbyHeroRig(abilityId: KirbyAbilityId | null, headless = false): MobRig {
  const ability = abilityId ? KIRBY_ABILITY_MAP[abilityId] : null;
  const baseMob = MOB_MAP[ability ? ability.baseMobVisual : 'kirby'];
  const effectiveMob: MobDef = ability
    ? {
        ...baseMob,
        palette: {
          ...baseMob.palette,
          body: ability.bodyColor,
          accent: ability.accentColor,
        },
      }
    : baseMob;

  const rig = buildKirby(effectiveMob, headless);
  const root = rig.root;
  const yBase = effectiveMob.id === 'kirby_star' ? 0.34 : 0;

  // Golden protagonist star halo under Hero Kirby's feet!
  const haloGroup = new THREE.Group();
  const haloColor = ability ? ability.auraColor : '#facc15';
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const dot = makeBox(0.18, 0.05, 0.18, haloColor, { emissive: haloColor });
    dot.position.set(Math.cos(ang) * 0.72, 0.05, Math.sin(ang) * 0.72);
    haloGroup.add(dot);
  }
  root.add(haloGroup);
  rig.heroHalo = haloGroup;

  // Wide-open inhale mouth (hidden until Kirby starts inhaling!)
  const mouthGroup = new THREE.Group();
  const mouthDark = makeBox(0.52, 0.46, 0.14, '#7f1d1d', { emissive: '#ef4444' });
  mouthDark.position.set(0, yBase + 0.54, 0.44);
  const swirlRing = makeBox(0.7, 0.62, 0.06, '#fff1f2', { transparent: true, opacity: 0.72, emissive: '#fbcfe8' });
  swirlRing.position.set(0, yBase + 0.54, 0.54);
  mouthGroup.add(mouthDark, swirlRing);
  mouthGroup.visible = false;
  root.add(mouthGroup);
  rig.inhaleMouth = mouthGroup;

  // Signature 3D copy-ability costume additions!
  if (!ability) {
    // Little golden protagonist star crown on default Hero Kirby
    const crown = makeBox(0.28, 0.16, 0.28, '#facc15', { emissive: '#f59e0b' });
    crown.position.set(0, yBase + 1.12, 0);
    crown.rotation.y = Math.PI / 4;
    root.add(crown);
  } else {
    const orbitals = rig.orbitals ? [...rig.orbitals] : [];
    const wings: THREE.Object3D[] = [];

    if (ability.id === 'dragon') {
      // Dragon horns + articulated black/purple wings!
      const hornL = makeBox(0.14, 0.28, 0.14, '#4c1d95', { emissive: '#a855f7' });
      hornL.position.set(-0.28, yBase + 1.16, -0.05);
      const hornR = makeBox(0.14, 0.28, 0.14, '#4c1d95', { emissive: '#a855f7' });
      hornR.position.set(0.28, yBase + 1.16, -0.05);
      const wingL = new THREE.Group();
      wingL.position.set(-0.44, yBase + 0.78, -0.2);
      const wingLMesh = makeBox(0.95, 0.08, 0.65, '#312e81', { emissive: '#7c3aed' });
      wingLMesh.position.set(-0.48, 0, -0.06);
      wingL.add(wingLMesh);
      const wingR = new THREE.Group();
      wingR.position.set(0.44, yBase + 0.78, -0.2);
      const wingRMesh = makeBox(0.95, 0.08, 0.65, '#312e81', { emissive: '#7c3aed' });
      wingRMesh.position.set(0.48, 0, -0.06);
      wingR.add(wingRMesh);
      root.add(hornL, hornR, wingL, wingR);
      wings.push(wingL, wingR);
    } else if (ability.id === 'fire') {
      // Flame crown + 4 orbiting blaze rods!
      const flame1 = makeBox(0.54, 0.34, 0.54, '#f97316', { emissive: '#ef4444' });
      flame1.position.set(0, yBase + 1.18, 0);
      const flame2 = makeBox(0.28, 0.28, 0.28, '#fde047', { emissive: '#facc15' });
      flame2.position.set(0, yBase + 1.42, 0);
      root.add(flame1, flame2);
      for (let i = 0; i < 4; i++) {
        const rod = makeBox(0.12, 0.42, 0.12, '#facc15', { emissive: '#f97316' });
        const ang = (i / 4) * Math.PI * 2;
        rod.position.set(Math.cos(ang) * 0.68, yBase + 0.72, Math.sin(ang) * 0.68);
        root.add(rod);
        orbitals.push(rod);
      }
    } else if (ability.id === 'ice') {
      // Crystalline ice crown!
      const brim = makeBox(0.84, 0.16, 0.84, '#bae6fd', { emissive: '#38bdf8' });
      brim.position.set(0, yBase + 1.08, 0);
      for (const sx of [-0.26, 0, 0.26]) {
        const spike = makeBox(0.14, 0.32, 0.14, '#e0f2fe', { emissive: '#38bdf8' });
        spike.position.set(sx, yBase + 1.28, 0.18);
        root.add(spike);
      }
      root.add(brim);
    } else if (ability.id === 'sword' || ability.id === 'archer') {
      // Classic Link-style Kirby knight/archer cap!
      const capColor = ability.id === 'sword' ? '#2563eb' : '#16a34a';
      const bandColor = '#facc15';
      const band = makeBox(0.92, 0.14, 0.92, bandColor, { emissive: '#f59e0b' });
      band.position.set(0, yBase + 1.04, 0);
      const cone = makeBox(0.62, 0.34, 0.72, capColor);
      cone.position.set(0, yBase + 1.24, -0.1);
      const tail = makeBox(0.32, 0.24, 0.42, capColor);
      tail.position.set(0, yBase + 1.18, -0.52);
      root.add(band, cone, tail);
    } else if (ability.id === 'giant') {
      // Metallic Iron-Golem shoulder pads & crown!
      const padL = makeBox(0.32, 0.26, 0.42, '#cbd5e1');
      padL.position.set(-0.56, yBase + 0.92, 0);
      const padR = makeBox(0.32, 0.26, 0.42, '#cbd5e1');
      padR.position.set(0.56, yBase + 0.92, 0);
      const crest = makeBox(0.46, 0.22, 0.46, '#facc15', { emissive: '#f59e0b' });
      crest.position.set(0, yBase + 1.14, 0);
      root.add(padL, padR, crest);
    } else if (ability.id === 'speed') {
      // Cute perked animal ears!
      const earL = makeBox(0.2, 0.32, 0.18, '#f59e0b');
      earL.position.set(-0.28, yBase + 1.18, 0.08);
      const earR = makeBox(0.2, 0.32, 0.18, '#f59e0b');
      earR.position.set(0.28, yBase + 1.18, 0.08);
      root.add(earL, earR);
    } else if (ability.id === 'fly_nature') {
      // Translucent fairy wings + pink flower crown!
      const wingL = new THREE.Group();
      wingL.position.set(-0.4, yBase + 0.78, -0.24);
      const wingLMesh = makeBox(0.68, 0.06, 0.48, '#e0f2fe', { transparent: true, opacity: 0.72, emissive: '#bae6fd' });
      wingLMesh.position.set(-0.34, 0, 0);
      wingL.add(wingLMesh);
      const wingR = new THREE.Group();
      wingR.position.set(0.4, yBase + 0.78, -0.24);
      const wingRMesh = makeBox(0.68, 0.06, 0.48, '#e0f2fe', { transparent: true, opacity: 0.72, emissive: '#bae6fd' });
      wingRMesh.position.set(0.34, 0, 0);
      wingR.add(wingRMesh);
      const flower = makeBox(0.32, 0.16, 0.32, '#f472b6', { emissive: '#fb7185' });
      flower.position.set(0, yBase + 1.12, 0.12);
      root.add(wingL, wingR, flower);
      wings.push(wingL, wingR);
    } else if (ability.id === 'magic') {
      // Pointy purple wizard/witch hat!
      const brim = makeBox(1.12, 0.1, 1.12, '#6d28d9');
      brim.position.set(0, yBase + 1.06, 0);
      const mid = makeBox(0.66, 0.34, 0.66, '#7c3aed');
      mid.position.set(0, yBase + 1.28, -0.04);
      const tip = makeBox(0.34, 0.32, 0.34, '#a855f7', { emissive: '#c084fc' });
      tip.position.set(0, yBase + 1.54, -0.1);
      root.add(brim, mid, tip);
    } else if (ability.id === 'bounce') {
      // Bouncy jelly slime crown!
      const jelly = makeBox(0.72, 0.28, 0.72, '#4ade80', { transparent: true, opacity: 0.75, emissive: '#22c55e' });
      jelly.position.set(0, yBase + 1.14, 0);
      root.add(jelly);
    } else if (ability.id === 'hypernova') {
      // 6 Rainbow stars orbiting Warp Star Kirby!
      const rainbow = ['#ff595e', '#ffca3a', '#8ac926', '#38bdf8', '#c084fc', '#ff8fab'];
      for (let i = 0; i < 6; i++) {
        const star = makeBox(0.18, 0.18, 0.18, rainbow[i], { emissive: rainbow[i] });
        const ang = (i / 6) * Math.PI * 2;
        star.position.set(Math.cos(ang) * 0.72, yBase + 0.92, Math.sin(ang) * 0.72);
        root.add(star);
        orbitals.push(star);
      }
    }

    if (orbitals.length > 0) rig.orbitals = orbitals;
    if (wings.length > 0) rig.wings = wings;
    if (ability.heldItem) {
      attachHeldItemToRig(rig, ability.heldItem, headless);
    }
    root.scale.setScalar(ability.scaleMult);
  }

  rig.mobId = 'kirby';
  rig.root.userData.mobId = 'kirby';
  return rig;
}
