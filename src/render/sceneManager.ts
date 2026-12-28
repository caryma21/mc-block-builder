import * as THREE from 'three';
import { BLOCK_MAP } from '../core/blocks';
import { TouchStateMachine } from '../core/touchStateMachine';
import type { MobId, TimeOfDay, ToolMode, Vec3 } from '../core/types';
import type { VoxelEntry, VoxelGrid } from '../core/voxelGrid';
import { MobController } from '../characters/mobController';
import { buildMobRig } from '../characters/mobBuilder';
import type { KirbyAbilityDef } from '../characters/kirbyCopySystem';
import type { GhostBlock } from '../levels/levelData';
import { createBlockMesh } from './blockGeometry';
import { getBlockMaterials, updateWaterAnimation } from './blockTextures';
import {
  buildInstancedVoxelBatches,
  computePlacementTarget,
  computeThumbnailDimensions,
  disposeObject3DResources,
  getTimeOfDayLighting,
} from './sceneHelpers';

export interface SceneCallbacks {
  onTapPlace: (target: Vec3) => void;
  onTapBreak: (cell: Vec3) => void;
  onTapDoor: (cell: Vec3) => void;
  onTapPlaceMob: (cell: Vec3) => void;
  onTapExistingMob: (actorId: string, mobId: MobId) => void;
  onTapKirbyGround?: (cell: Vec3) => void;
  onHeroInhaleComplete?: (evt: { eatenMobId: MobId; ability: KirbyAbilityDef; x: number; y: number; z: number }) => void;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

// Shared cached geometries & materials (zero GPU leaks across rebuilds & 60 FPS InstancedMesh 100x100 rendering!)
const instancedCubeGeo = new THREE.BoxGeometry(1, 1, 1);
const instancedWaterGeo = new THREE.BoxGeometry(1, 0.88, 1);
const tempDummy = new THREE.Object3D();

const overlayTileGeo = new THREE.PlaneGeometry(0.92, 0.92);
const overlayLitMat = new THREE.MeshBasicMaterial({
  color: 0xffe066,
  transparent: true,
  opacity: 0.38,
  side: THREE.DoubleSide,
});
const overlayDarkMat = new THREE.MeshBasicMaterial({
  color: 0x4f46e5,
  transparent: true,
  opacity: 0.25,
  side: THREE.DoubleSide,
});
const ghostBoxGeo = new THREE.BoxGeometry(0.94, 0.94, 0.94);
const ghostMatCache = new Map<string, THREE.MeshBasicMaterial>();
const particleBoxGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
const particleMatCache = new Map<string, THREE.MeshBasicMaterial>();
const portalSwirlMat = new THREE.MeshBasicMaterial({
  color: 0xa855f7,
  transparent: true,
  opacity: 0.65,
});

function getGhostMat(colorHex: string): THREE.MeshBasicMaterial {
  let mat = ghostMatCache.get(colorHex);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.38,
    });
    ghostMatCache.set(colorHex, mat);
  }
  return mat;
}

function getParticleMat(colorHex: string): THREE.MeshBasicMaterial {
  let mat = particleMatCache.get(colorHex);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({ color: colorHex });
    particleMatCache.set(colorHex, mat);
  }
  return mat;
}

export class SceneManager {
  private container: HTMLElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(45, 1, 0.1, 750);

  private ambientLight = new THREE.AmbientLight(0xffffff, 0.78);
  private sunLight = new THREE.DirectionalLight(0xfff8e1, 1.05);
  private sunTarget = new THREE.Object3D();
  private voxelGroup = new THREE.Group();
  private lightGroup = new THREE.Group();
  private ghostGroup = new THREE.Group();
  private torchOverlayGroup = new THREE.Group();
  private portalGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private starsGroup = new THREE.Group();
  private previewMesh: THREE.LineSegments;

  private mobController = new MobController();
  private touchSM = new TouchStateMachine();
  private callbacks: SceneCallbacks;
  private grid: VoxelGrid | null = null;

  private toolMode: ToolMode = 'place';
  private sliceY: number | null = null;
  private timeOfDay: TimeOfDay = 'day';
  private torchOverlayEnabled = false;
  private portalOrigin: { x: number; y: number; z: number; axis: 'x' | 'z' } | null = null;
  private sunOffset = new THREE.Vector3(30, 56, 36);

  // Spherical orbit camera state
  private target = new THREE.Vector3(5, 1.5, 5);
  private theta = Math.PI * 0.25;
  private phi = Math.PI * 0.32;
  private radius = 16;

  private lastPointerPos = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;
  private lastPinchMid = { x: 0, y: 0 };
  private keysDown = new Set<string>();

  private raycaster = new THREE.Raycaster();
  private particles: Particle[] = [];
  private animFrameId = 0;
  private nightTestRafId = 0;
  private disposed = false;
  private lastFrameTime = 0;
  private elapsedSec = 0;
  private resizeObserver: ResizeObserver | null = null;
  private onContextMenu = (e: Event) => e.preventDefault();
  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keysDown.add(e.key.toLowerCase());
  };
  private onKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.key.toLowerCase());
  };

  constructor(callbacks: SceneCallbacks) {
    this.callbacks = callbacks;
    this.sunLight.target = this.sunTarget;
    this.scene.add(
      this.ambientLight,
      this.sunLight,
      this.sunTarget,
      this.voxelGroup,
      this.lightGroup,
      this.ghostGroup,
      this.torchOverlayGroup,
      this.portalGroup,
      this.mobController.group,
      this.fxGroup,
      this.starsGroup,
    );

    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 160;
    const d = 34;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;

    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03));
    this.previewMesh = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }),
    );
    this.previewMesh.visible = false;
    this.scene.add(this.previewMesh);

    this.buildStars();
    this.setTimeOfDay('day');
  }

  private buildStars(): void {
    const starGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfff8cc });
    for (let i = 0; i < 80; i++) {
      const m = new THREE.Mesh(starGeo, starMat);
      const ang = (i / 80) * Math.PI * 2 + (i % 7);
      const dist = 75 + (i % 6) * 14;
      m.position.set(50 + Math.cos(ang) * dist, 38 + (i % 8) * 5, 50 + Math.sin(ang) * dist);
      this.starsGroup.add(m);
    }
    this.starsGroup.visible = false;
  }

  mount(container: HTMLElement): void {
    this.disposed = false;
    this.container = container;
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    this.renderer = renderer;

    this.handleResize();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    const el = renderer.domElement;
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerup', this.onPointerUp);
    el.addEventListener('pointercancel', this.onPointerCancel);
    el.addEventListener('wheel', this.onWheel, { passive: false });
    el.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.animFrameId);
    cancelAnimationFrame(this.nightTestRafId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.keysDown.clear();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.clearVoxelMeshes();
    if (this.renderer) {
      const el = this.renderer.domElement;
      el.removeEventListener('pointerdown', this.onPointerDown);
      el.removeEventListener('pointermove', this.onPointerMove);
      el.removeEventListener('pointerup', this.onPointerUp);
      el.removeEventListener('pointercancel', this.onPointerCancel);
      el.removeEventListener('wheel', this.onWheel);
      el.removeEventListener('contextmenu', this.onContextMenu);
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer = null;
    }
    this.mobController.clear();
    this.container = null;
  }

  private clearVoxelMeshes(): void {
    for (const child of this.voxelGroup.children) {
      if (child instanceof THREE.InstancedMesh) {
        child.dispose();
      }
    }
    this.voxelGroup.clear();
  }

  private handleResize(): void {
    if (!this.container || !this.renderer) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  getMobController(): MobController {
    return this.mobController;
  }

  setToolMode(mode: ToolMode): void {
    this.toolMode = mode;
    this.previewMesh.visible = false;
  }

  setSliceY(sliceY: number | null): void {
    this.sliceY = sliceY;
    this.mobController.applySliceY(sliceY);
    if (this.grid) {
      this.syncGrid(this.grid);
    }
    this.previewMesh.visible = false;
  }

  setPortalOrigin(origin: { x: number; y: number; z: number; axis: 'x' | 'z' } | null): void {
    this.portalOrigin = origin;
    this.updatePortalEffect();
  }

  setTorchPreviewOverlay(enabled: boolean): void {
    this.torchOverlayEnabled = enabled;
    this.updateTorchOverlay();
  }

  private getMaxZoomRadius(): number {
    const maxDim = this.grid ? Math.max(this.grid.sizeX, this.grid.sizeZ) : 100;
    return Math.max(130, Math.round(maxDim * 1.45));
  }

  private updateFogForGrid(): void {
    const cfg = getTimeOfDayLighting(this.timeOfDay);
    const maxDim = this.grid ? Math.max(this.grid.sizeX, this.grid.sizeZ) : 100;
    const near = Math.max(110, Math.round(maxDim * 1.15));
    const far = Math.max(340, Math.round(maxDim * 3.6));
    this.scene.fog = new THREE.Fog(cfg.fogHex, near, far);
  }

  setTimeOfDay(time: TimeOfDay): void {
    this.timeOfDay = time;
    const cfg = getTimeOfDayLighting(time);
    this.scene.background = new THREE.Color(cfg.skyHex);
    this.updateFogForGrid();
    this.ambientLight.color.setHex(cfg.ambientColor);
    this.ambientLight.intensity = cfg.ambientIntensity;
    this.sunLight.color.setHex(cfg.sunColor);
    this.sunLight.intensity = cfg.sunIntensity;
    this.sunOffset.set(...cfg.sunPos);
    this.starsGroup.visible = cfg.starsVisible;
    this.syncSunToTarget();

    for (const child of this.lightGroup.children) {
      if (child instanceof THREE.PointLight) {
        child.intensity = cfg.pointLightIntensity;
      }
    }
  }

  private syncSunToTarget(): void {
    this.sunTarget.position.copy(this.target);
    this.sunLight.position.copy(this.target).add(this.sunOffset);
  }

  resetCamera(sizeX = 10, sizeZ = sizeX): void {
    const cx = (sizeX - 1) / 2;
    const cz = (sizeZ - 1) / 2;
    const maxDim = Math.max(sizeX, sizeZ);
    this.target.set(cx, maxDim >= 40 ? 2.4 : 1.4, cz);
    this.theta = maxDim >= 40 ? Math.PI * 0.14 : Math.PI * 0.25;
    this.phi = Math.PI * 0.32;
    this.radius = maxDim >= 40 ? 32 : Math.max(13, maxDim * 1.55);
    this.updateCamera();
  }

  shiftCameraTarget(dx: number, dz: number): void {
    this.target.x += dx;
    this.target.z += dz;
    this.updateCamera();
  }

  focusCameraAt(x: number, z: number, radius = 28): void {
    this.target.set(x, 2.2, z);
    this.radius = Math.max(8, Math.min(this.getMaxZoomRadius(), radius));
    this.phi = radius > 80 ? Math.PI * 0.26 : Math.PI * 0.32;
    this.updateCamera();
  }

  private updateCamera(): void {
    if (this.grid) {
      this.target.x = Math.max(-4, Math.min(this.grid.sizeX + 4, this.target.x));
      this.target.z = Math.max(-4, Math.min(this.grid.sizeZ + 4, this.target.z));
    }
    const sinPhi = Math.sin(this.phi);
    const x = this.target.x + this.radius * sinPhi * Math.sin(this.theta);
    const y = this.target.y + this.radius * Math.cos(this.phi);
    const z = this.target.z + this.radius * sinPhi * Math.cos(this.theta);
    this.camera.position.set(x, Math.max(1.2, y), z);
    this.camera.lookAt(this.target);
    this.syncSunToTarget();
  }

  syncGrid(grid: VoxelGrid): void {
    this.grid = grid;
    this.updateFogForGrid();
    this.clearVoxelMeshes();
    this.lightGroup.clear();

    const cfg = getTimeOfDayLighting(this.timeOfDay);
    const visibleEntries = grid.entries(this.sliceY);
    const { instancedByBlock, customEntries } = buildInstancedVoxelBatches(visibleEntries);

    // 1. High-performance InstancedMesh batches for all cube & water blocks (10,000+ voxels in ~20 draw calls!)
    for (const [blockId, list] of instancedByBlock.entries()) {
      const def = BLOCK_MAP[blockId];
      const isWater = def.shape === 'water';
      const geo = isWater ? instancedWaterGeo : instancedCubeGeo;
      const mat = getBlockMaterials(blockId);
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      im.castShadow = !def.transparent && !isWater;
      im.receiveShadow = true;
      im.userData.instanceVoxels = list;

      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        tempDummy.position.set(e.x, isWater ? e.y - 0.06 : e.y, e.z);
        tempDummy.rotation.set(0, 0, 0);
        tempDummy.scale.set(1, 1, 1);
        tempDummy.updateMatrix();
        im.setMatrixAt(i, tempDummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      this.voxelGroup.add(im);
    }

    // 2. Individual custom decorative meshes (doors, lanterns, flowers, cakes, enchanting tables, etc.)
    for (const entry of customEntries) {
      this.voxelGroup.add(createBlockMesh(entry));
    }

    // 3. Cap dynamic PointLights at 10 closest/first lights for mobile iPad GPU performance
    let pointLightCount = 0;
    for (const entry of visibleEntries) {
      if (BLOCK_MAP[entry.blockId].lightRadius > 0 && pointLightCount < 10) {
        const pl = new THREE.PointLight(0xffcf6b, cfg.pointLightIntensity, 9);
        pl.position.set(entry.x, entry.y + 0.45, entry.z);
        this.lightGroup.add(pl);
        pointLightCount++;
      }
    }

    this.updateTorchOverlay();
    this.updatePortalEffect();
  }

  private updateTorchOverlay(): void {
    this.torchOverlayGroup.clear();
    if (!this.torchOverlayEnabled || !this.grid) return;

    const lights = this.grid.entries().filter((e) => BLOCK_MAP[e.blockId].lightRadius > 0);
    for (let x = 1; x <= this.grid.sizeX - 2; x++) {
      for (let z = 1; z <= this.grid.sizeZ - 2; z++) {
        const isLit = lights.some((l) => Math.hypot(l.x - x, l.z - z) <= 3.01);
        const tile = new THREE.Mesh(overlayTileGeo, isLit ? overlayLitMat : overlayDarkMat);
        tile.rotation.x = -Math.PI / 2;
        tile.position.set(x, 0.52, z);
        this.torchOverlayGroup.add(tile);
      }
    }
  }

  private updatePortalEffect(): void {
    for (const child of this.portalGroup.children) {
      if (child instanceof THREE.Mesh) child.geometry.dispose();
    }
    this.portalGroup.clear();
    if (!this.portalOrigin || !this.grid) return;

    const { x: ox, y: oy, z: oz, axis } = this.portalOrigin;
    let valid = true;
    for (let w = 0; w < 4; w++) {
      for (let h = 0; h < 5; h++) {
        const px = axis === 'x' ? ox + w : ox;
        const py = oy + h;
        const pz = axis === 'z' ? oz + w : oz;
        const cell = this.grid.get(px, py, pz);
        const isFrame = w === 0 || w === 3 || h === 0 || h === 4;
        if (isFrame && cell?.blockId !== 'obsidian') valid = false;
        if (!isFrame && cell) valid = false;
      }
    }
    if (!valid) return;

    const swirl = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'x' ? 2 : 0.16, 3, axis === 'z' ? 2 : 0.16),
      portalSwirlMat,
    );
    swirl.position.set(axis === 'x' ? ox + 1.5 : ox, oy + 2, axis === 'z' ? oz + 1.5 : oz);
    this.portalGroup.add(swirl);
  }

  setGhostBlocks(blocks: GhostBlock[], visible: boolean): void {
    this.ghostGroup.clear();
    this.ghostGroup.visible = visible;
    if (!visible) return;

    for (const b of blocks) {
      const def = BLOCK_MAP[b.blockId];
      const m = new THREE.Mesh(ghostBoxGeo, getGhostMat(def.primaryColor));
      m.position.set(b.x, b.y, b.z);
      this.ghostGroup.add(m);
    }
  }

  spawnBreakParticles(x: number, y: number, z: number, colorHex: string): void {
    const mat = getParticleMat(colorHex);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(particleBoxGeo, mat);
      m.position.set(
        x + (Math.random() - 0.5) * 0.5,
        y + (Math.random() - 0.5) * 0.5,
        z + (Math.random() - 0.5) * 0.5,
      );
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 4,
        vy: 2 + Math.random() * 3,
        vz: (Math.random() - 0.5) * 4,
        life: 0.45,
        maxLife: 0.45,
      });
    }
  }

  spawnAbilityParticles(x: number, y: number, z: number, colors: string[], count = 22, upward = 3.2): void {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(particleBoxGeo, getParticleMat(colors[i % colors.length]));
      m.position.set(x + (Math.random() - 0.5) * 0.7, y + 0.5 + Math.random() * 0.6, z + (Math.random() - 0.5) * 0.7);
      this.fxGroup.add(m);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.2;
      this.particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: upward * (0.4 + Math.random() * 0.8),
        vz: Math.sin(ang) * spd,
        life: 0.75 + Math.random() * 0.35,
        maxLife: 1.0,
      });
    }
  }

  spawnFireworks(): void {
    const colors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#c084fc', '#ff8fab'];
    const cx = this.target.x;
    const cz = this.target.z;
    for (let burst = 0; burst < 3; burst++) {
      const bx = cx + (burst - 1) * 3.5;
      const by = 7.5 + (burst % 2) * 1.8;
      const bz = cz + (burst === 1 ? -1.5 : 1.5);
      for (let i = 0; i < 20; i++) {
        const m = new THREE.Mesh(particleBoxGeo, getParticleMat(colors[(i + burst) % colors.length]));
        m.position.set(bx, by, bz);
        this.fxGroup.add(m);
        const ang = Math.random() * Math.PI * 2;
        const elev = (Math.random() - 0.2) * Math.PI * 0.7;
        const speed = 3 + Math.random() * 4;
        this.particles.push({
          mesh: m,
          vx: Math.cos(ang) * Math.cos(elev) * speed,
          vy: Math.sin(elev) * speed + 2,
          vz: Math.sin(ang) * Math.cos(elev) * speed,
          life: 1.15,
          maxLife: 1.15,
        });
      }
    }
  }

  async playNightTestAnimation(mobs: MobId[], passed: boolean): Promise<void> {
    if (this.disposed) return;
    const prevTime = this.timeOfDay;
    this.setTimeOfDay('night');

    const tempGroup = new THREE.Group();
    this.scene.add(tempGroup);

    const cx = this.grid ? (this.grid.sizeX - 1) / 2 : this.target.x;
    const cz = this.grid ? (this.grid.sizeZ - 1) / 2 : this.target.z;

    const actors = mobs.map((mobId, idx) => {
      const rig = buildMobRig(mobId, false);
      const startX = cx + (idx - (mobs.length - 1) / 2) * 2.5;
      const startZ = cz + 4.8;
      rig.root.position.set(startX, 0.5, startZ);
      rig.root.rotation.y = Math.PI;
      tempGroup.add(rig.root);
      return { rig, startX, startZ };
    });

    await new Promise<void>((resolve) => {
      const startMs = performance.now();
      const durationMs = 1500;
      const cleanup = () => {
        this.scene.remove(tempGroup);
        disposeObject3DResources(tempGroup);
      };
      const step = () => {
        if (this.disposed) {
          cleanup();
          resolve();
          return;
        }
        const t = Math.min(1, (performance.now() - startMs) / durationMs);
        for (const a of actors) {
          if (t < 0.55) {
            const p = t / 0.55;
            a.rig.root.position.z = a.startZ - p * 2.2;
            a.rig.root.position.y = 0.5 + Math.abs(Math.sin(p * Math.PI * 4)) * 0.15;
          } else {
            const p = (t - 0.55) / 0.45;
            if (passed) {
              a.rig.root.rotation.y = 0;
              a.rig.root.position.z = a.startZ - 2.2 + p * 3.4;
              a.rig.root.position.y = 0.5 + Math.abs(Math.sin(p * Math.PI * 4)) * 0.25;
            } else {
              a.rig.root.position.y = 0.5 + Math.sin(p * Math.PI * 3) * 0.4;
            }
          }
        }
        if (t < 1) {
          this.nightTestRafId = requestAnimationFrame(step);
        } else {
          cleanup();
          if (!passed && !this.disposed) {
            this.setTimeOfDay(prevTime);
          }
          resolve();
        }
      };
      this.nightTestRafId = requestAnimationFrame(step);
    });
  }

  capturePhotoDataUrl(): string {
    if (!this.renderer) return '';
    const prevPreview = this.previewMesh.visible;
    const prevGhost = this.ghostGroup.visible;
    this.previewMesh.visible = false;
    this.ghostGroup.visible = false;
    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');
    this.previewMesh.visible = prevPreview;
    this.ghostGroup.visible = prevGhost;
    return dataUrl;
  }

  captureThumbnailDataUrl(maxWidth = 240): string {
    if (!this.renderer) return '';
    const prevPreview = this.previewMesh.visible;
    const prevGhost = this.ghostGroup.visible;
    this.previewMesh.visible = false;
    this.ghostGroup.visible = false;
    this.renderer.render(this.scene, this.camera);

    const src = this.renderer.domElement;
    const { width, height } = computeThumbnailDimensions(src.width, src.height, maxWidth);
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = width;
    thumbCanvas.height = height;
    const ctx = thumbCanvas.getContext('2d');
    let dataUrl = '';
    if (ctx) {
      ctx.drawImage(src, 0, 0, width, height);
      dataUrl = thumbCanvas.toDataURL('image/jpeg', 0.65);
    }

    this.previewMesh.visible = prevPreview;
    this.ghostGroup.visible = prevGhost;
    return dataUrl;
  }

  private getNDC(clientX: number, clientY: number): THREE.Vector2 | null {
    if (!this.renderer) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    return new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
  }

  private raycastVoxel(clientX: number, clientY: number): { cell: Vec3; normal: Vec3 } | null {
    const ndc = this.getNDC(clientX, clientY);
    if (!ndc) return null;
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.voxelGroup.children, true);
    for (const hit of hits) {
      let voxel: Vec3 | undefined;
      if (hit.instanceId !== undefined && Array.isArray(hit.object.userData.instanceVoxels)) {
        const entry = (hit.object.userData.instanceVoxels as VoxelEntry[])[hit.instanceId];
        if (entry) voxel = { x: entry.x, y: entry.y, z: entry.z };
      } else {
        voxel = hit.object.userData.voxel as Vec3 | undefined;
      }
      if (!voxel) continue;
      if (this.sliceY !== null && voxel.y > this.sliceY) continue;
      const normal = hit.face
        ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
        : new THREE.Vector3(0, 1, 0);
      return {
        cell: { x: voxel.x, y: voxel.y, z: voxel.z },
        normal: { x: Math.round(normal.x), y: Math.round(normal.y), z: Math.round(normal.z) },
      };
    }
    return null;
  }

  private raycastMob(clientX: number, clientY: number): { actorId: string; mobId: MobId } | null {
    const ndc = this.getNDC(clientX, clientY);
    if (!ndc) return null;
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.mobController.group.children, true);
    for (const hit of hits) {
      let visible = true;
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        if (!cur.visible) {
          visible = false;
          break;
        }
        cur = cur.parent;
      }
      if (!visible) continue;
      const actorId = hit.object.userData.actorId as string | undefined;
      const mobId = hit.object.userData.mobId as MobId | undefined;
      if (actorId && mobId) return { actorId, mobId };
    }
    return null;
  }

  private updatePreviewAt(clientX: number, clientY: number): void {
    if (this.toolMode === 'equip') {
      this.previewMesh.visible = false;
      return;
    }
    const hit = this.raycastVoxel(clientX, clientY);
    if (!hit) {
      this.previewMesh.visible = false;
      return;
    }
    if (this.toolMode === 'kirby') {
      this.previewMesh.position.set(hit.cell.x, hit.cell.y + 1, hit.cell.z);
      (this.previewMesh.material as THREE.LineBasicMaterial).color.setHex(0xff70a6);
      this.previewMesh.visible = true;
      return;
    }
    if (this.toolMode === 'place' || this.toolMode === 'mob') {
      const target = computePlacementTarget(hit.cell, hit.normal, this.sliceY);
      if (!target || (this.grid && !this.grid.inBounds(target.x, target.y, target.z))) {
        this.previewMesh.visible = false;
        return;
      }
      this.previewMesh.position.set(target.x, target.y, target.z);
      (this.previewMesh.material as THREE.LineBasicMaterial).color.setHex(
        this.toolMode === 'mob' ? 0x60a5fa : 0xffffff,
      );
      this.previewMesh.visible = true;
    } else if (this.toolMode === 'break') {
      this.previewMesh.position.set(hit.cell.x, hit.cell.y, hit.cell.z);
      (this.previewMesh.material as THREE.LineBasicMaterial).color.setHex(0xff5c5c);
      this.previewMesh.visible = true;
    }
  }

  private commitTapAt(clientX: number, clientY: number): void {
    this.previewMesh.visible = false;

    const mobHit = this.raycastMob(clientX, clientY);
    if (mobHit) {
      this.callbacks.onTapExistingMob(mobHit.actorId, mobHit.mobId);
      return;
    }

    if (this.toolMode === 'equip') return;

    const hit = this.raycastVoxel(clientX, clientY);
    if (!hit) return;

    if (this.toolMode === 'kirby') {
      this.callbacks.onTapKirbyGround?.(hit.cell);
      return;
    }

    if (this.toolMode === 'break') {
      this.callbacks.onTapBreak(hit.cell);
      return;
    }

    if (this.toolMode === 'place' && this.grid) {
      const existing = this.grid.get(hit.cell.x, hit.cell.y, hit.cell.z);
      if (existing?.blockId === 'oak_door') {
        this.callbacks.onTapDoor(hit.cell);
        return;
      }
    }

    const target = computePlacementTarget(hit.cell, hit.normal, this.sliceY);
    if (!target) return;

    if (this.toolMode === 'place') {
      this.callbacks.onTapPlace(target);
    } else if (this.toolMode === 'mob') {
      this.callbacks.onTapPlaceMob(target);
    }
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.renderer) return;
    this.renderer.domElement.setPointerCapture(e.pointerId);
    this.lastPointerPos.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const action = this.touchSM.onPointerDown(e.pointerId, e.clientX, e.clientY, performance.now());
    if (action.type === 'preview') {
      this.updatePreviewAt(action.x, action.y);
    } else if (action.type === 'pinch_start') {
      this.previewMesh.visible = false;
      const pts = this.touchSM.getActivePointers();
      if (pts.length >= 2) {
        this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.lastPinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (e.buttons === 0 && e.pointerType === 'mouse' && this.touchSM.getPhase() === 'idle') {
      this.updatePreviewAt(e.clientX, e.clientY);
      return;
    }

    const prev = this.lastPointerPos.get(e.pointerId);
    const action = this.touchSM.onPointerMove(e.pointerId, e.clientX, e.clientY, performance.now());

    if (action.type === 'orbit_start' || action.type === 'cancel_preview') {
      this.previewMesh.visible = false;
    }

    const phase = this.touchSM.getPhase();
    if (phase === 'orbiting' && prev) {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      if (e.buttons === 2) {
        // Desktop right-click drag pans across the 100x100 world!
        const panScale = Math.max(0.02, this.radius * 0.0018);
        const right = new THREE.Vector3(Math.cos(this.theta), 0, -Math.sin(this.theta));
        const forward = new THREE.Vector3(-Math.sin(this.theta), 0, -Math.cos(this.theta));
        this.target.addScaledVector(right, -dx * panScale);
        this.target.addScaledVector(forward, dy * panScale);
      } else {
        this.theta -= dx * 0.008;
        this.phi = Math.max(0.18, Math.min(Math.PI * 0.48, this.phi - dy * 0.008));
      }
      this.updateCamera();
    } else if (phase === 'pinching') {
      const pts = this.touchSM.getActivePointers();
      if (pts.length >= 2) {
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        if (this.lastPinchDist > 0) {
          const delta = dist - this.lastPinchDist;
          this.radius = Math.max(7, Math.min(this.getMaxZoomRadius(), this.radius - delta * Math.max(0.05, this.radius * 0.003)));
        }
        const panScale = Math.max(0.02, this.radius * 0.0018);
        const panDx = (mid.x - this.lastPinchMid.x) * panScale;
        const panDy = (mid.y - this.lastPinchMid.y) * panScale;
        const right = new THREE.Vector3(Math.cos(this.theta), 0, -Math.sin(this.theta));
        const forward = new THREE.Vector3(-Math.sin(this.theta), 0, -Math.cos(this.theta));
        this.target.addScaledVector(right, -panDx);
        this.target.addScaledVector(forward, panDy);
        this.lastPinchDist = dist;
        this.lastPinchMid = mid;
        this.updateCamera();
      }
    }

    this.lastPointerPos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.lastPointerPos.delete(e.pointerId);
    const action = this.touchSM.onPointerUp(e.pointerId, e.clientX, e.clientY, performance.now());
    if (action.type === 'commit') {
      this.commitTapAt(action.x, action.y);
    }
  };

  private onPointerCancel = (e: PointerEvent): void => {
    this.lastPointerPos.delete(e.pointerId);
    const action = this.touchSM.onPointerCancel(e.pointerId);
    if (action.type === 'cancel_preview') {
      this.previewMesh.visible = false;
    }
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const zoomStep = Math.max(0.02, this.radius * 0.0016);
    this.radius = Math.max(7, Math.min(this.getMaxZoomRadius(), this.radius + e.deltaY * zoomStep));
    this.updateCamera();
  };

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.animFrameId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    this.elapsedSec += dt;

    // Smooth WASD / arrow key exploration (steers Hero Kirby in kirby mode, or camera otherwise!)
    if (this.keysDown.size > 0) {
      const right = new THREE.Vector3(Math.cos(this.theta), 0, -Math.sin(this.theta));
      const forward = new THREE.Vector3(-Math.sin(this.theta), 0, -Math.cos(this.theta));
      const moveVec = new THREE.Vector3();
      if (this.keysDown.has('w') || this.keysDown.has('arrowup')) moveVec.add(forward);
      if (this.keysDown.has('s') || this.keysDown.has('arrowdown')) moveVec.sub(forward);
      if (this.keysDown.has('d') || this.keysDown.has('arrowright')) moveVec.add(right);
      if (this.keysDown.has('a') || this.keysDown.has('arrowleft')) moveVec.sub(right);

      if (moveVec.lengthSq() > 0.001) {
        moveVec.normalize();
        const hero = this.toolMode === 'kirby' ? this.mobController.getHeroKirby() : undefined;
        if (hero && this.grid) {
          const step = 7.5 * dt;
          this.mobController.commandHeroMoveTo(hero.x + moveVec.x * step * 2.2, hero.z + moveVec.z * step * 2.2, this.grid);
          this.target.x += (hero.x - this.target.x) * Math.min(1, dt * 6);
          this.target.z += (hero.z - this.target.z) * Math.min(1, dt * 6);
          this.updateCamera();
        } else {
          const moveSpeed = Math.max(12, this.radius * 0.65) * dt;
          this.target.addScaledVector(moveVec, moveSpeed);
          this.updateCamera();
        }
      }
    }

    const tickAction = this.touchSM.tick(now);
    if (tickAction.type === 'preview') {
      this.updatePreviewAt(tickAction.x, tickAction.y);
    }

    updateWaterAnimation(this.elapsedSec);
    const mobEvents = this.mobController.update(dt, this.grid ?? undefined);
    if (mobEvents.completedInhale) {
      const ev = mobEvents.completedInhale;
      this.spawnAbilityParticles(ev.x, ev.y, ev.z, ['#ff70a6', '#facc15', ev.ability.auraColor, '#38bdf8'], 32, 4.5);
      this.callbacks.onHeroInhaleComplete?.(ev);
    }

    this.voxelGroup.traverse((obj) => {
      if (obj.userData.isFlame) {
        const s = 0.92 + Math.sin(this.elapsedSec * 12 + obj.id) * 0.14;
        obj.scale.set(s, s, s);
      } else if (obj.userData.isFloatingBook) {
        obj.position.y = 0.46 + Math.sin(this.elapsedSec * 3.2 + obj.id) * 0.08;
        obj.rotation.y = this.elapsedSec * 1.4;
      }
    });

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.fxGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 9.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.05, ratio));
    }

    if (this.renderer) {
      this.renderer.render(this.scene, this.camera);
    }
  };
}
