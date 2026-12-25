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
      panel.position.set(0.32, 0, 0.32);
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
