import * as THREE from 'three';
import { BLOCK_MAP } from '../core/blocks';
import type { VoxelEntry } from '../core/voxelGrid';
import { getBlockMaterials } from './blockTextures';

const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
const waterBoxGeo = new THREE.BoxGeometry(1, 0.88, 1);

export function createBlockMesh(entry: VoxelEntry): THREE.Object3D {
  const def = BLOCK_MAP[entry.blockId];
  const group = new THREE.Group();
  group.position.set(entry.x, entry.y, entry.z);
  group.userData.voxel = { x: entry.x, y: entry.y, z: entry.z, blockId: entry.blockId };

  if (def.shape === 'torch') {
    const stick = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.68, 0.16),
      new THREE.MeshLambertMaterial({ color: '#7a5228' }),
    );
    stick.position.set(0, -0.16, 0);
    const flame = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.24, 0.22),
      new THREE.MeshBasicMaterial({ color: '#ffd24c' }),
    );
    flame.position.set(0, 0.26, 0);
    flame.userData.isFlame = true;
    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.9, 0.55),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    group.add(stick, flame, hitbox);
  } else if (def.shape === 'flower') {
    const stem = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.46, 0.12),
      new THREE.MeshLambertMaterial({ color: '#3f992e' }),
    );
    stem.position.set(0, -0.26, 0);
    const petal = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.24, 0.42),
      new THREE.MeshLambertMaterial({ color: '#ff5c8a' }),
    );
    petal.position.set(0, 0.04, 0);
    const center = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.28, 0.18),
      new THREE.MeshLambertMaterial({ color: '#ffe047' }),
    );
    center.position.set(0, 0.06, 0);
    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.75, 0.6),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    group.add(stem, petal, center, hitbox);
  } else if (def.shape === 'door') {
    const mat = getBlockMaterials('oak_door');
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.0, 0.18), mat);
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
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 0.28), mat);
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 0.14), mat);
    bar1.position.y = 0.24;
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 0.14), mat);
    bar2.position.y = -0.14;
    const bar3 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 1.0), mat);
    bar3.position.y = 0.24;
    const bar4 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 1.0), mat);
    bar4.position.y = -0.14;
    post.castShadow = true;
    group.add(post, bar1, bar2, bar3, bar4);
  } else if (def.shape === 'bed') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.32, 0.92),
      new THREE.MeshLambertMaterial({ color: '#9e6b3b' }),
    );
    base.position.y = -0.34;
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(0.94, 0.26, 0.62),
      new THREE.MeshLambertMaterial({ color: '#e04242' }),
    );
    blanket.position.set(0, -0.06, 0.14);
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.26, 0.28),
      new THREE.MeshLambertMaterial({ color: '#f8f8f8' }),
    );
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
