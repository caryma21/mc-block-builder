import * as THREE from 'three';
import type { MobId } from '../core/types';
import { MOB_MAP } from './roster';

// 8x8 pixel face patterns for iconic high-recognition faces
// Legend: '.' = head base, 'E' = eye, 'W' = white, 'K' = dark/black, 'A' = accent, 'M' = mouth/nose
const FACE_PATTERNS: Partial<Record<MobId, string[]>> = {
  creeper: [
    '.A..A...',
    '.KK..KK.',
    '.KK..KK.',
    '...KK...',
    '..KKKK..',
    '..KKKK..',
    '..K..K..',
    'A....A..',
  ],
  enderman: [
    '........',
    '........',
    '........',
    'WEW..WEW',
    '........',
    '........',
    '........',
    '........',
  ],
  steve: [
    'AAAAAAAA',
    'AAAAAAAA',
    'A......A',
    '.WE..EW.',
    '...MM...',
    '..AAAA..',
    '..A..A..',
    '..AAAA..',
  ],
  alex: [
    'AAAAAAAA',
    'AAA...AA',
    'AA.....A',
    '.WE..EW.',
    '........',
    '...MM...',
    '........',
    '........',
  ],
  zombie: [
    '........',
    '.A....A.',
    '........',
    '.KK..KK.',
    '...AA...',
    '..KKKK..',
    '........',
    '........',
  ],
  skeleton: [
    '........',
    '........',
    '.KK..KK.',
    '.KK..KK.',
    '...AA...',
    '.KKKKKK.',
    '........',
    '........',
  ],
  wither_skeleton: [
    '........',
    '........',
    '.EE..EE.',
    '.EE..EE.',
    '...KK...',
    '.KKKKKK.',
    '........',
    '........',
  ],
  cat: [
    '........',
    '........',
    '.EW..WE.',
    '.EW..WE.',
    '...KK...',
    '.WWKKWW.',
    '..WWWW..',
    '........',
  ],
  fox: [
    '........',
    '........',
    '.WE..EW.',
    '........',
    'WW.KK.WW',
    'WWWWWWWW',
    '..WWWW..',
    '........',
  ],
  panda: [
    '........',
    '.KK..KK.',
    '.KE..EK.',
    '.KK..KK.',
    '...KK...',
    '..K..K..',
    '...KK...',
    '........',
  ],
  axolotl: [
    '........',
    '........',
    '.K....K.',
    '........',
    '..A..A..',
    '...AA...',
    '........',
    '........',
  ],
  bee: [
    '........',
    '.KK..KK.',
    '.KE..EK.',
    '.KE..EK.',
    '........',
    '........',
    '........',
    '........',
  ],
  slime: [
    '........',
    '........',
    '.KK..KK.',
    '.KK..KK.',
    '........',
    '....K...',
    '........',
    '........',
  ],
  magma_cube: [
    '........',
    '........',
    '.EE..EE.',
    '.AA..AA.',
    '........',
    '..AAAA..',
    '........',
    '........',
  ],
  ghast: [
    '........',
    '.KK..KK.',
    '.AA..AA.',
    '.AA..AA.',
    '...KK...',
    '..KAAK..',
    '...KK...',
    '........',
  ],
  snow_golem: [
    '........',
    '.KK..KK.',
    '.K....K.',
    '...KK...',
    '.K.KK.K.',
    '..KKKK..',
    '........',
    '........',
  ],
  warden: [
    '........',
    '.AA..AA.',
    '........',
    '..AAAA..',
    '.AKKKKA.',
    '.AKKKKA.',
    '..AAAA..',
    '........',
  ],
  ender_dragon: [
    '........',
    '........',
    '.WE..EW.',
    '.WE..EW.',
    '........',
    '..KKKK..',
    '........',
    '........',
  ],
  wither: [
    '........',
    '........',
    '.EE..EE.',
    '........',
    '..KKKK..',
    '..K..K..',
    '........',
    '........',
  ],
  spider: [
    '........',
    'E.E..E.E',
    '.EE..EE.',
    '........',
    '..K..K..',
    '.KK..KK.',
    '........',
    '........',
  ],
  pig: [
    '........',
    '........',
    'WE....EW',
    '..AAAA..',
    '..KAAK..',
    '..AAAA..',
    '........',
    '........',
  ],
  sheep: [
    'WWWWWWWW',
    'W......W',
    '.WE..EW.',
    '........',
    '...MM...',
    '..MMMM..',
    '........',
    '........',
  ],
  kirby: [
    '........',
    '..W..W..',
    '..K..K..',
    '..E..E..',
    '.A.AA.A.',
    '........',
    '........',
    '........',
  ],
  kirby_star: [
    '........',
    '..W..W..',
    '..K..K..',
    '..E..E..',
    '.M.MM.M.',
    '........',
    '........',
    '........',
  ],
  kirby_creeper: [
    'AAAAAAAA',
    'A......A',
    '..W..W..',
    '..K..K..',
    '.M.KK.M.',
    '........',
    '........',
    '........',
  ],
  kirby_enderman: [
    'KKKKKKKK',
    '........',
    '.WE..EW.',
    '.WE..EW.',
    '.A.KK.A.',
    '........',
    '........',
    '........',
  ],
  kirby_axolotl: [
    '........',
    '..W..W..',
    '..K..K..',
    '..E..E..',
    '.A.AA.A.',
    '........',
    '........',
    '........',
  ],
  kirby_hypernova: [
    '..A..A..',
    '..W..W..',
    '..E..E..',
    '..K..K..',
    '.M.MM.M.',
    '........',
    '........',
    '........',
  ],
};

const DEFAULT_FACE: string[] = [
  '........',
  '........',
  '.WE..EW.',
  '........',
  '...MM...',
  '........',
  '........',
  '........',
];

const textureCache = new Map<MobId, THREE.Texture>();

export function createMobFaceCanvas(mobId: MobId): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const mob = MOB_MAP[mobId];
  const pattern = FACE_PATTERNS[mobId] ?? DEFAULT_FACE;
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = mob.palette.head;
  ctx.fillRect(0, 0, 16, 16);

  // Subtle Minecraft pixel noise
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 16; i += 4) {
    ctx.fillRect(i, (i * 3) % 16, 2, 2);
  }

  for (let row = 0; row < 8; row++) {
    const line = pattern[row];
    for (let col = 0; col < 8; col++) {
      const ch = line[col];
      if (ch === '.') continue;
      let color = mob.palette.head;
      if (ch === 'E') color = mob.palette.eye;
      else if (ch === 'W') color = '#ffffff';
      else if (ch === 'K') color = '#141418';
      else if (ch === 'A') color = mob.palette.accent;
      else if (ch === 'M') color = mob.palette.accent;
      ctx.fillStyle = color;
      ctx.fillRect(col * 2, row * 2, 2, 2);
    }
  }
  return canvas;
}

export function getMobFaceTexture(mobId: MobId): THREE.Texture | null {
  const existing = textureCache.get(mobId);
  if (existing) return existing;
  const canvas = createMobFaceCanvas(mobId);
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(mobId, tex);
  return tex;
}

const portraitCache = new Map<MobId, string>();

export function getMobPortraitDataUrl(mobId: MobId): string {
  const cached = portraitCache.get(mobId);
  if (cached !== undefined) return cached;
  const canvas = createMobFaceCanvas(mobId);
  if (!canvas) return '';
  const url = canvas.toDataURL('image/png');
  portraitCache.set(mobId, url);
  return url;
}
