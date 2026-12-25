import * as THREE from 'three';
import { BLOCK_MAP } from '../core/blocks';
import type { VoxelEntry } from '../core/voxelGrid';
import { getBlockMaterials } from './blockTextures';

// Shared static geometries & materials (prevents GPU leaks on grid rebuilds)
const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
const waterBoxGeo = new THREE.BoxGeometry(1, 0.88, 1);

const torchStickGeo = new THREE.BoxGeometry(0.16, 0.68, 0.16);
const torchStickMat = new THREE.MeshLambertMaterial({ color: '#7a5228' });
const torchFlameGeo = new THREE.BoxGeometry(0.22, 0.24, 0.22);
const torchFlameMat = new THREE.MeshBasicMaterial({ color: '#ffd24c' });
const torchHitboxGeo = new THREE.BoxGeometry(0.55, 0.9, 0.55);

const flowerStemGeo = new THREE.BoxGeometry(0.12, 0.46, 0.12);
const flowerStemMat = new THREE.MeshLambertMaterial({ color: '#3f992e' });
const flowerPetalGeo = new THREE.BoxGeometry(0.42, 0.24, 0.42);
const flowerPetalMat = new THREE.MeshLambertMaterial({ color: '#ff5c8a' });
const flowerCenterGeo = new THREE.BoxGeometry(0.18, 0.28, 0.18);
const flowerCenterMat = new THREE.MeshLambertMaterial({ color: '#ffe047' });
const flowerHitboxGeo = new THREE.BoxGeometry(0.6, 0.75, 0.6);

const invisibleHitboxMat = new THREE.MeshBasicMaterial({ visible: false });

const doorPanelGeo = new THREE.BoxGeometry(0.96, 1.0, 0.18);

const fencePostGeo = new THREE.BoxGeometry(0.28, 1.0, 0.28);
const fenceBarXGeo = new THREE.BoxGeometry(1.0, 0.16, 0.14);
const fenceBarZGeo = new THREE.BoxGeometry(0.14, 0.16, 1.0);

const bedBaseGeo = new THREE.BoxGeometry(0.92, 0.32, 0.92);
const bedBaseMat = new THREE.MeshLambertMaterial({ color: '#9e6b3b' });
const bedBlanketGeo = new THREE.BoxGeometry(0.94, 0.26, 0.62);
const bedBlanketMat = new THREE.MeshLambertMaterial({ color: '#e04242' });
const bedPillowGeo = new THREE.BoxGeometry(0.84, 0.26, 0.28);
const bedPillowMat = new THREE.MeshLambertMaterial({ color: '#f8f8f8' });

// New furniture shared geometries & materials
const enchBaseGeo = new THREE.BoxGeometry(0.96, 0.68, 0.96);
const enchBaseMat = new THREE.MeshLambertMaterial({ color: '#241436' });
const enchClothGeo = new THREE.BoxGeometry(0.98, 0.08, 0.98);
const enchClothMat = new THREE.MeshLambertMaterial({ color: '#dc2626' });
const enchBookGeo = new THREE.BoxGeometry(0.46, 0.12, 0.36);
const enchBookMat = new THREE.MeshLambertMaterial({ color: '#fef08a', emissive: '#a855f7', emissiveIntensity: 0.35 });

const chestBodyGeo = new THREE.BoxGeometry(0.88, 0.84, 0.88);
const chestBodyMat = new THREE.MeshLambertMaterial({ color: '#c28b3c' });
const chestBandGeo = new THREE.BoxGeometry(0.9, 0.08, 0.9);
const chestBandMat = new THREE.MeshLambertMaterial({ color: '#6e471a' });
const chestLatchGeo = new THREE.BoxGeometry(0.16, 0.22, 0.1);
const chestLatchMat = new THREE.MeshLambertMaterial({ color: '#facc15' });

const cakeSpongeGeo = new THREE.BoxGeometry(0.88, 0.36, 0.88);
const cakeSpongeMat = new THREE.MeshLambertMaterial({ color: '#d97706' });
const cakeFrostGeo = new THREE.BoxGeometry(0.9, 0.16, 0.9);
const cakeFrostMat = new THREE.MeshLambertMaterial({ color: '#fffbeb' });
const cakeCherryGeo = new THREE.BoxGeometry(0.14, 0.1, 0.14);
const cakeCherryMat = new THREE.MeshLambertMaterial({ color: '#ef4444' });

const lanternCapGeo = new THREE.BoxGeometry(0.5, 0.12, 0.5);
const lanternCapMat = new THREE.MeshLambertMaterial({ color: '#475569' });
const lanternGlowGeo = new THREE.BoxGeometry(0.42, 0.52, 0.42);
const lanternGlowMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
const lanternHitboxGeo = new THREE.BoxGeometry(0.62, 0.82, 0.62);

const carpetGeo = new THREE.BoxGeometry(1.0, 0.1, 1.0);
const carpetMat = new THREE.MeshLambertMaterial({ color: '#f9a8d4' });

export function createBlockMesh(entry: VoxelEntry): THREE.Object3D {
  const def = BLOCK_MAP[entry.blockId];
  const group = new THREE.Group();
  group.position.set(entry.x, entry.y, entry.z);
  group.userData.voxel = { x: entry.x, y: entry.y, z: entry.z, blockId: entry.blockId };

  if (def.shape === 'torch') {
    const stick = new THREE.Mesh(torchStickGeo, torchStickMat);
    stick.position.set(0, -0.16, 0);
    const flame = new THREE.Mesh(torchFlameGeo, torchFlameMat);
    flame.position.set(0, 0.26, 0);
    flame.userData.isFlame = true;
    const hitbox = new THREE.Mesh(torchHitboxGeo, invisibleHitboxMat);
    group.add(stick, flame, hitbox);
  } else if (def.shape === 'flower') {
    const stem = new THREE.Mesh(flowerStemGeo, flowerStemMat);
    stem.position.set(0, -0.26, 0);
    const petal = new THREE.Mesh(flowerPetalGeo, flowerPetalMat);
    petal.position.set(0, 0.04, 0);
    const center = new THREE.Mesh(flowerCenterGeo, flowerCenterMat);
    center.position.set(0, 0.06, 0);
    const hitbox = new THREE.Mesh(flowerHitboxGeo, invisibleHitboxMat);
    group.add(stem, petal, center, hitbox);
  } else if (def.shape === 'door') {
    const mat = getBlockMaterials('oak_door');
    const panel = new THREE.Mesh(doorPanelGeo, mat);
    if (entry.doorAxis === 'z') {
      panel.rotation.y = Math.PI / 2;
    }
    if (entry.doorOpen) {
      panel.rotation.y += Math.PI / 2.2;
      if (entry.doorAxis === 'z') {
        panel.position.set(0.32, 0, -0.32);
      } else {
        panel.position.set(0.32, 0, 0.32);
      }
    }
    panel.castShadow = true;
    panel.receiveShadow = true;
    group.add(panel);
  } else if (def.shape === 'fence') {
    const mat = getBlockMaterials('fence');
    const post = new THREE.Mesh(fencePostGeo, mat);
    const bar1 = new THREE.Mesh(fenceBarXGeo, mat);
    bar1.position.y = 0.24;
    const bar2 = new THREE.Mesh(fenceBarXGeo, mat);
    bar2.position.y = -0.14;
    const bar3 = new THREE.Mesh(fenceBarZGeo, mat);
    bar3.position.y = 0.24;
    const bar4 = new THREE.Mesh(fenceBarZGeo, mat);
    bar4.position.y = -0.14;
    post.castShadow = true;
    group.add(post, bar1, bar2, bar3, bar4);
  } else if (def.shape === 'bed') {
    const base = new THREE.Mesh(bedBaseGeo, bedBaseMat);
    base.position.y = -0.34;
    const blanket = new THREE.Mesh(bedBlanketGeo, bedBlanketMat);
    blanket.position.set(0, -0.06, 0.14);
    const pillow = new THREE.Mesh(bedPillowGeo, bedPillowMat);
    pillow.position.set(0, -0.04, -0.3);
    base.castShadow = true;
    blanket.castShadow = true;
    group.add(base, blanket, pillow);
  } else if (def.shape === 'enchanting') {
    const base = new THREE.Mesh(enchBaseGeo, enchBaseMat);
    base.position.y = -0.16;
    const cloth = new THREE.Mesh(enchClothGeo, enchClothMat);
    cloth.position.y = 0.2;
    const book = new THREE.Mesh(enchBookGeo, enchBookMat);
    book.position.y = 0.46;
    book.userData.isFloatingBook = true;
    base.castShadow = true;
    group.add(base, cloth, book);
  } else if (def.shape === 'chest') {
    const body = new THREE.Mesh(chestBodyGeo, chestBodyMat);
    body.position.y = -0.08;
    const band = new THREE.Mesh(chestBandGeo, chestBandMat);
    band.position.y = 0.04;
    const latch = new THREE.Mesh(chestLatchGeo, chestLatchMat);
    latch.position.set(0, 0.04, 0.44);
    body.castShadow = true;
    group.add(body, band, latch);
  } else if (def.shape === 'cake') {
    const sponge = new THREE.Mesh(cakeSpongeGeo, cakeSpongeMat);
    sponge.position.y = -0.32;
    const frost = new THREE.Mesh(cakeFrostGeo, cakeFrostMat);
    frost.position.y = -0.06;
    sponge.castShadow = true;
    group.add(sponge, frost);
    for (const [cx, cz] of [
      [-0.24, -0.22],
      [0.22, -0.18],
      [-0.14, 0.22],
      [0.24, 0.2],
      [0, 0],
    ]) {
      const ch = new THREE.Mesh(cakeCherryGeo, cakeCherryMat);
      ch.position.set(cx, 0.05, cz);
      group.add(ch);
    }
  } else if (def.shape === 'lantern') {
    const bot = new THREE.Mesh(lanternCapGeo, lanternCapMat);
    bot.position.y = -0.44;
    const glow = new THREE.Mesh(lanternGlowGeo, lanternGlowMat);
    glow.position.y = -0.12;
    const top = new THREE.Mesh(lanternCapGeo, lanternCapMat);
    top.position.y = 0.2;
    const hitbox = new THREE.Mesh(lanternHitboxGeo, invisibleHitboxMat);
    group.add(bot, glow, top, hitbox);
  } else if (def.shape === 'carpet') {
    const rug = new THREE.Mesh(carpetGeo, carpetMat);
    rug.position.y = -0.45;
    rug.receiveShadow = true;
    group.add(rug);
  } else if (def.shape === 'water') {
    const mesh = new THREE.Mesh(waterBoxGeo, getBlockMaterials('water'));
    mesh.position.y = -0.06;
    mesh.receiveShadow = true;
    group.add(mesh);
  } else {
    const mesh = new THREE.Mesh(unitBoxGeo, getBlockMaterials(entry.blockId));
    mesh.castShadow = !def.transparent;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  group.traverse((obj) => {
    obj.userData.voxel = { x: entry.x, y: entry.y, z: entry.z, blockId: entry.blockId };
  });

  return group;
}
