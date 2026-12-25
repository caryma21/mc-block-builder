import * as THREE from 'three';
import { BLOCK_MAP } from '../core/blocks';
import type { BlockId } from '../core/types';

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function makeCanvas16(draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  draw(ctx);
  return canvas;
}

function drawNoiseFill(
  ctx: CanvasRenderingContext2D,
  base: string,
  alt: string,
  seed: number,
  density = 0.25,
): void {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const h = hash2d(x, y, seed);
      if (h < density) {
        ctx.fillStyle = alt;
        ctx.fillRect(x, y, 1, 1);
      } else if (h > 0.85) {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function drawPlanks(ctx: CanvasRenderingContext2D, base: string, line: string, seed: number): void {
  drawNoiseFill(ctx, base, line, seed, 0.12);
  ctx.fillStyle = line;
  for (const row of [0, 4, 8, 12]) {
    ctx.fillRect(0, row, 16, 1);
  }
  ctx.fillRect(7, 1, 1, 3);
  ctx.fillRect(13, 5, 1, 3);
  ctx.fillRect(4, 9, 1, 3);
  ctx.fillRect(10, 13, 1, 3);
}

function drawGlass(ctx: CanvasRenderingContext2D, tint: string, border: string): void {
  ctx.clearRect(0, 0, 16, 16);
  ctx.fillStyle = tint;
  ctx.globalAlpha = 0.42;
  ctx.fillRect(1, 1, 14, 14);
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = border;
  ctx.fillRect(0, 0, 16, 1);
  ctx.fillRect(0, 15, 16, 1);
  ctx.fillRect(0, 0, 1, 16);
  ctx.fillRect(15, 0, 1, 16);
  // Diagonal sparkle streaks
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(3, 3, 2, 1);
  ctx.fillRect(4, 4, 1, 2);
  ctx.fillRect(10, 10, 2, 1);
  ctx.fillRect(11, 11, 1, 1);
  ctx.globalAlpha = 1;
}

function makeTexture(canvas: HTMLCanvasElement, wrapRepeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (wrapRepeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  return tex;
}

function createBlockFaceCanvas(blockId: BlockId, face: 'top' | 'side' | 'bottom' = 'side'): HTMLCanvasElement {
  const def = BLOCK_MAP[blockId];
  return makeCanvas16((ctx) => {
    switch (blockId) {
      case 'grass': {
        if (face === 'top') {
          drawNoiseFill(ctx, '#5ea832', '#4c8f26', 1, 0.35);
        } else if (face === 'bottom') {
          drawNoiseFill(ctx, '#8b5e3c', '#6d472b', 2, 0.3);
        } else {
          drawNoiseFill(ctx, '#8b5e3c', '#6d472b', 3, 0.28);
          ctx.fillStyle = '#5ea832';
          ctx.fillRect(0, 0, 16, 4);
          for (let x = 0; x < 16; x++) {
            const drop = 4 + Math.floor(hash2d(x, 1, 9) * 3);
            ctx.fillStyle = x % 2 === 0 ? '#5ea832' : '#4a8e24';
            ctx.fillRect(x, 3, 1, drop - 2);
          }
        }
        break;
      }
      case 'dirt':
        drawNoiseFill(ctx, '#8b5e3c', '#694328', 4, 0.32);
        break;
      case 'oak_log':
        if (face === 'top' || face === 'bottom') {
          ctx.fillStyle = '#6b4c2a';
          ctx.fillRect(0, 0, 16, 16);
          ctx.fillStyle = '#bfa074';
          ctx.fillRect(2, 2, 12, 12);
          ctx.fillStyle = '#9c7d52';
          ctx.fillRect(4, 4, 8, 8);
          ctx.fillStyle = '#bfa074';
          ctx.fillRect(6, 6, 4, 4);
        } else {
          drawNoiseFill(ctx, '#6b4c2a', '#4f361c', 5, 0.3);
          ctx.fillStyle = '#543b20';
          for (const x of [2, 6, 10, 14]) ctx.fillRect(x, 0, 1, 16);
        }
        break;
      case 'oak_planks':
        drawPlanks(ctx, '#c29b61', '#997540', 6);
        break;
      case 'birch_planks':
        drawPlanks(ctx, '#e2d5ab', '#c2b280', 7);
        break;
      case 'cherry_planks':
        drawPlanks(ctx, '#f5bac9', '#d48fa1', 8);
        break;
      case 'cobblestone':
        drawNoiseFill(ctx, '#8c8c8c', '#626262', 9, 0.38);
        ctx.fillStyle = '#525252';
        ctx.fillRect(0, 5, 16, 1);
        ctx.fillRect(0, 11, 16, 1);
        ctx.fillRect(6, 0, 1, 5);
        ctx.fillRect(11, 6, 1, 5);
        ctx.fillRect(4, 12, 1, 4);
        break;
      case 'mossy_stone':
        drawNoiseFill(ctx, '#808a7e', '#457a34', 10, 0.4);
        ctx.fillStyle = '#525252';
        ctx.fillRect(0, 6, 16, 1);
        ctx.fillRect(8, 0, 1, 16);
        break;
      case 'brick':
        ctx.fillStyle = '#d9d2c5';
        ctx.fillRect(0, 0, 16, 16);
        for (let row = 0; row < 4; row++) {
          const offset = (row % 2) * 4;
          for (let col = -1; col < 3; col++) {
            ctx.fillStyle = (row + col) % 2 === 0 ? '#b34b39' : '#9e3e2e';
            ctx.fillRect(col * 8 + offset + 1, row * 4 + 1, 7, 3);
          }
        }
        break;
      case 'quartz':
        drawNoiseFill(ctx, '#f5f0ea', '#e3dcd2', 11, 0.14);
        ctx.strokeStyle = '#d6cec2';
        ctx.strokeRect(0.5, 0.5, 15, 15);
        break;
      case 'snow':
        drawNoiseFill(ctx, '#f2faff', '#d8eefc', 12, 0.18);
        break;
      case 'ice':
        drawGlass(ctx, '#7ecbff', '#d6f0ff');
        break;
      case 'obsidian':
        drawNoiseFill(ctx, '#201130', '#4f287d', 13, 0.28);
        ctx.fillStyle = '#12081c';
        ctx.fillRect(3, 4, 3, 2);
        ctx.fillRect(10, 10, 3, 3);
        break;
      case 'sandstone':
        drawNoiseFill(ctx, '#e8d59b', '#cfb672', 14, 0.25);
        if (face === 'side') {
          ctx.fillStyle = '#d6be7a';
          ctx.fillRect(0, 3, 16, 2);
          ctx.fillRect(0, 11, 16, 1);
        }
        break;
      case 'glass':
        drawGlass(ctx, '#d4f2ff', '#a8d5eb');
        break;
      case 'pink_glass':
        drawGlass(ctx, '#ff8fc0', '#ff69ab');
        break;
      case 'blue_glass':
        drawGlass(ctx, '#5eb2ff', '#3891eb');
        break;
      case 'bookshelf':
        if (face === 'top' || face === 'bottom') {
          drawPlanks(ctx, '#c29b61', '#997540', 15);
        } else {
          ctx.fillStyle = '#b58d52';
          ctx.fillRect(0, 0, 16, 16);
          ctx.fillStyle = '#3d2a16';
          ctx.fillRect(1, 2, 14, 5);
          ctx.fillRect(1, 9, 14, 5);
          const bookColors = ['#d94848', '#3c8ce0', '#48b85c', '#e6b83c', '#9c54d4', '#e07a3c'];
          for (let i = 0; i < 6; i++) {
            ctx.fillStyle = bookColors[i % bookColors.length];
            ctx.fillRect(2 + i * 2, 3, 2, 4);
            ctx.fillStyle = bookColors[(i + 3) % bookColors.length];
            ctx.fillRect(2 + i * 2, 10, 2, 4);
          }
        }
        break;
      case 'redstone_lamp':
        drawNoiseFill(ctx, '#ffd26e', '#e09638', 16, 0.22);
        ctx.fillStyle = '#7d4d25';
        ctx.fillRect(0, 0, 16, 2);
        ctx.fillRect(0, 14, 16, 2);
        ctx.fillRect(0, 0, 2, 16);
        ctx.fillRect(14, 0, 2, 16);
        ctx.fillStyle = '#fff5c2';
        ctx.fillRect(5, 5, 6, 6);
        break;
      case 'glowstone':
        drawNoiseFill(ctx, '#ffe278', '#c48329', 17, 0.35);
        ctx.fillStyle = '#fff7cc';
        ctx.fillRect(3, 3, 4, 4);
        ctx.fillRect(9, 8, 4, 4);
        break;
      case 'water':
        drawNoiseFill(ctx, '#308ce6', '#5cb5ff', 18, 0.35);
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fillRect(2, 4, 6, 1);
        ctx.fillRect(8, 11, 5, 1);
        break;
      case 'oak_leaves':
        drawNoiseFill(ctx, '#3e8c2b', '#275e1a', 19, 0.45);
        break;
      case 'cherry_leaves':
        drawNoiseFill(ctx, '#ffb3cd', '#f279a4', 20, 0.35);
        ctx.fillStyle = '#ffe6ef';
        ctx.fillRect(3, 4, 2, 2);
        ctx.fillRect(10, 10, 2, 2);
        break;
      case 'oak_door':
        drawPlanks(ctx, '#a87440', '#6b4623', 21);
        ctx.fillStyle = '#523418';
        ctx.fillRect(3, 2, 4, 4);
        ctx.fillRect(9, 2, 4, 4);
        ctx.fillStyle = '#e6c24c';
        ctx.fillRect(12, 9, 2, 2);
        break;
      case 'fence':
        drawPlanks(ctx, '#b98d55', '#8a6234', 22);
        break;
      case 'bed':
        ctx.fillStyle = '#e04242';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#f8f8f8';
        ctx.fillRect(0, 0, 16, 5);
        break;
      case 'torch':
        ctx.fillStyle = '#202636';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#8c5e32';
        ctx.fillRect(7, 6, 2, 9);
        ctx.fillStyle = '#ff981a';
        ctx.fillRect(6, 3, 4, 4);
        ctx.fillStyle = '#fff066';
        ctx.fillRect(7, 4, 2, 2);
        break;
      case 'flower':
        ctx.fillStyle = '#8ad158';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#3c8f2b';
        ctx.fillRect(7, 8, 2, 7);
        ctx.fillStyle = '#ff5c8a';
        ctx.fillRect(5, 3, 6, 6);
        ctx.fillStyle = '#ffe047';
        ctx.fillRect(7, 5, 2, 2);
        break;
      case 'crafting_table':
        if (face === 'top') {
          ctx.fillStyle = '#7a5228';
          ctx.fillRect(0, 0, 16, 16);
          ctx.fillStyle = '#d9b77c';
          for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
              ctx.fillRect(1 + c * 5, 1 + r * 5, 4, 4);
            }
          }
        } else {
          drawPlanks(ctx, '#c29b61', '#7a5228', 24);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(3, 5, 3, 6);
          ctx.fillStyle = '#475569';
          ctx.fillRect(10, 4, 2, 7);
        }
        break;
      case 'furnace':
        drawNoiseFill(ctx, '#8c8c8c', '#636363', 25, 0.35);
        if (face === 'side') {
          ctx.fillStyle = '#262626';
          ctx.fillRect(3, 3, 10, 4);
          ctx.fillRect(3, 9, 10, 5);
          ctx.fillStyle = '#ff7b1a';
          ctx.fillRect(4, 10, 8, 3);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(6, 11, 4, 2);
        }
        break;
      case 'enchanting_table':
        ctx.fillStyle = '#241436';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(2, 2, 12, 12);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(2, 2, 2, 2);
        ctx.fillRect(12, 2, 2, 2);
        ctx.fillRect(2, 12, 2, 2);
        ctx.fillRect(12, 12, 2, 2);
        break;
      case 'chest':
        ctx.fillStyle = '#6e471a';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#c28b3c';
        ctx.fillRect(1, 1, 14, 14);
        ctx.fillStyle = '#6e471a';
        ctx.fillRect(0, 6, 16, 2);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(6, 5, 4, 4);
        break;
      case 'cake':
        ctx.fillStyle = '#d97706';
        ctx.fillRect(0, 7, 16, 9);
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(0, 2, 16, 6);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(3, 3, 3, 2);
        ctx.fillRect(10, 4, 3, 2);
        break;
      case 'lantern':
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#475569';
        ctx.fillRect(4, 2, 8, 12);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(5, 4, 6, 8);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(6, 6, 4, 4);
        break;
      case 'pink_carpet':
        drawNoiseFill(ctx, '#f9a8d4', '#f472b6', 26, 0.3);
        ctx.strokeStyle = '#fbcfe8';
        ctx.strokeRect(1.5, 1.5, 13, 13);
        break;
      default:
        drawNoiseFill(ctx, def.primaryColor, def.secondaryColor, 99, 0.2);
    }
  });
}

const materialCache = new Map<BlockId, THREE.Material | THREE.Material[]>();
const iconCache = new Map<BlockId, string>();
let waterTextureRef: THREE.CanvasTexture | null = null;

export function getBlockMaterials(blockId: BlockId): THREE.Material | THREE.Material[] {
  const cached = materialCache.get(blockId);
  if (cached) return cached;

  const def = BLOCK_MAP[blockId];
  const isEmissive = def.lightRadius > 0;
  const emissiveColor = isEmissive ? new THREE.Color(def.primaryColor) : new THREE.Color(0x000000);
  const emissiveIntensity = isEmissive ? 0.55 : 0;

  // Graceful fallback in headless Node environments without DOM canvas
  if (typeof document === 'undefined') {
    const mat = new THREE.MeshLambertMaterial({
      color: def.primaryColor,
      transparent: def.transparent,
      opacity: def.isWater ? 0.78 : def.isGlass || blockId === 'ice' ? 0.82 : 1,
      emissive: emissiveColor,
      emissiveIntensity,
    });
    materialCache.set(blockId, mat);
    return mat;
  }

  if (blockId === 'grass' || blockId === 'oak_log' || blockId === 'bookshelf' || blockId === 'crafting_table') {
    const topTex = makeTexture(createBlockFaceCanvas(blockId, 'top'));
    const sideTex = makeTexture(createBlockFaceCanvas(blockId, 'side'));
    const botTex = makeTexture(createBlockFaceCanvas(blockId, 'bottom'));
    const topMat = new THREE.MeshLambertMaterial({ map: topTex });
    const sideMat = new THREE.MeshLambertMaterial({ map: sideTex });
    const botMat = new THREE.MeshLambertMaterial({ map: botTex });
    // +x, -x, +y, -y, +z, -z
    const mats = [sideMat, sideMat, topMat, botMat, sideMat, sideMat];
    materialCache.set(blockId, mats);
    return mats;
  }

  const isWater = blockId === 'water';
  const tex = makeTexture(createBlockFaceCanvas(blockId, 'side'), isWater);
  if (isWater) waterTextureRef = tex;

  const mat = new THREE.MeshLambertMaterial({
    map: tex,
    transparent: def.transparent,
    opacity: isWater ? 0.78 : def.isGlass || blockId === 'ice' ? 0.82 : 1,
    emissive: emissiveColor,
    emissiveIntensity,
  });
  materialCache.set(blockId, mat);
  return mat;
}

export function updateWaterAnimation(timeSec: number): void {
  if (waterTextureRef) {
    waterTextureRef.offset.x = (timeSec * 0.12) % 1;
    waterTextureRef.offset.y = Math.sin(timeSec * 0.8) * 0.05;
  }
}

export function getBlockIconDataUrl(blockId: BlockId): string {
  const existing = iconCache.get(blockId);
  if (existing) return existing;
  if (typeof document === 'undefined') return '';
  const canvas = createBlockFaceCanvas(blockId, blockId === 'grass' ? 'side' : 'side');
  const url = canvas.toDataURL('image/png');
  iconCache.set(blockId, url);
  return url;
}
