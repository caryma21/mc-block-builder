import { BLOCK_MAP } from '../core/blocks';
import type {
  BiomeId,
  BlockId,
  LevelId,
  MobId,
  ObjectiveResult,
  PlacedMob,
  TimeOfDay,
  Vec3,
} from '../core/types';
import { VoxelGrid } from '../core/voxelGrid';
import {
  checkAxisSymmetry,
  checkBridgeSpan,
  checkCatGuardCoverage,
  checkEnclosedShelter,
  checkEndermanDoorway,
  checkFourCornerTowers,
  checkMoatAndWall,
  checkNetherPortalAndShield,
  checkPillarsAndRoof,
  checkTorchLighting,
  countBlocks,
} from './validators';

export interface ChapterDef {
  id: 1 | 2 | 3;
  titleZh: string;
  subtitleZh: string;
  icon: string;
  color: string;
}

export interface GhostBlock extends Vec3 {
  blockId: BlockId;
}

export interface LevelDef {
  id: LevelId;
  chapter: 1 | 2 | 3;
  title: string;
  hostMob: MobId;
  introZh: string;
  hintZh: string;
  gridSize: number;
  biome: BiomeId;
  initialTime: TimeOfDay;
  hasNightTest: boolean;
  testMobs?: MobId[];
  allowedBlocks: BlockId[];
  allowMobPlacement?: MobId[];
  torchPreviewOverlay?: boolean;
  portalOrigin?: { x: number; y: number; z: number; axis: 'x' | 'z' };
  blueprintPreview?: { front: string[]; side: string[] };
  unlocks: MobId[];
  buildInitialGrid(): VoxelGrid;
  initialMobs: PlacedMob[];
  ghostBlueprint: GhostBlock[];
  referenceMobs?: PlacedMob[];
  evaluate(grid: VoxelGrid, mobs: PlacedMob[]): ObjectiveResult[];
}

export const CHAPTERS: readonly ChapterDef[] = [
  {
    id: 1,
    titleZh: '第一章：小小空间建筑师',
    subtitleZh: '对称、拱桥与蓝图建房',
    icon: '🏡',
    color: '#22c55e',
  },
  {
    id: 2,
    titleZh: '第二章：怪物恶作剧大防线',
    subtitleZh: '用我的世界规则智斗苦力怕和末影人',
    icon: '🌙',
    color: '#8b5cf6',
  },
  {
    id: 3,
    titleZh: '第三章：奇幻材料规划师',
    subtitleZh: '预算配比、冰晶城堡与末影龙派对',
    icon: '🐉',
    color: '#f59e0b',
  },
] as const;

function makeBaseGrid(size: number, floorBlock: BlockId = 'grass'): VoxelGrid {
  const g = new VoxelGrid(size, size, 12);
  for (let x = 0; x < size; x++) {
    for (let z = 0; z < size; z++) {
      g.setInitial(x, 0, z, floorBlock, true);
    }
  }
  return g;
}

// =========================================================================
// Level 1: 小羊的遮雨凉亭
// =========================================================================
const l1Pillars: Array<[number, number]> = [
  [2, 2],
  [5, 2],
  [2, 5],
  [5, 5],
];
const l1Ghost: GhostBlock[] = [];
for (const [x, z] of l1Pillars) {
  l1Ghost.push({ x, y: 1, z, blockId: 'oak_log' });
  l1Ghost.push({ x, y: 2, z, blockId: 'oak_log' });
}
for (let x = 2; x <= 5; x++) {
  for (let z = 2; z <= 5; z++) {
    l1Ghost.push({ x, y: 3, z, blockId: 'oak_planks' });
  }
}

const level1: LevelDef = {
  id: 1,
  chapter: 1,
  title: '小羊的遮雨凉亭',
  hostMob: 'sheep',
  introZh: '下雨啦！帮小羊在 4 个木头标记点立起 2 格高木柱，再铺满屋顶吧！',
  hintZh: '先在 4 个深色圆木角上各叠 2 块木柱，再在高度第 3 层把 4×4 屋顶铺满。',
  gridSize: 8,
  biome: 'grass',
  initialTime: 'day',
  hasNightTest: false,
  allowedBlocks: ['oak_log', 'oak_planks', 'birch_planks', 'cherry_planks', 'flower'],
  unlocks: ['pig', 'chicken'],
  buildInitialGrid() {
    const g = makeBaseGrid(8, 'grass');
    for (const [x, z] of l1Pillars) {
      g.setInitial(x, 0, z, 'oak_log', true);
    }
    return g;
  },
  initialMobs: [{ id: 'l1_sheep', mobId: 'sheep', x: 3, y: 1, z: 3 }],
  ghostBlueprint: l1Ghost,
  evaluate(grid) {
    const res = checkPillarsAndRoof(grid, l1Pillars, 2, { minX: 2, maxX: 5, minZ: 2, maxZ: 5, y: 3 });
    return [
      { id: 'pillars', labelZh: '4 根木柱达到 2 格高', passed: res.pillarsOk },
      { id: 'roof', labelZh: '第 3 层铺满 4×4 屋顶', passed: res.roofOk },
    ];
  },
};

// =========================================================================
// Level 2: 狐狸的对称小屋
// =========================================================================
const l2LeftBlocks: GhostBlock[] = [
  // Left wall x=2, z=3..6
  { x: 2, y: 1, z: 3, blockId: 'oak_planks' },
  { x: 2, y: 1, z: 4, blockId: 'oak_planks' },
  { x: 2, y: 1, z: 5, blockId: 'oak_planks' },
  { x: 2, y: 1, z: 6, blockId: 'oak_planks' },
  { x: 2, y: 2, z: 3, blockId: 'oak_planks' },
  { x: 2, y: 2, z: 4, blockId: 'glass' },
  { x: 2, y: 2, z: 5, blockId: 'glass' },
  { x: 2, y: 2, z: 6, blockId: 'oak_planks' },
  // Back wall left z=3, x=3..4
  { x: 3, y: 1, z: 3, blockId: 'oak_planks' },
  { x: 4, y: 1, z: 3, blockId: 'oak_planks' },
  { x: 3, y: 2, z: 3, blockId: 'oak_planks' },
  { x: 4, y: 2, z: 3, blockId: 'oak_planks' },
  // Front corner x=3, z=6
  { x: 3, y: 1, z: 6, blockId: 'oak_planks' },
  { x: 3, y: 2, z: 6, blockId: 'oak_planks' },
  // Stepped brick roof left half
  { x: 2, y: 3, z: 3, blockId: 'brick' },
  { x: 2, y: 3, z: 4, blockId: 'brick' },
  { x: 2, y: 3, z: 5, blockId: 'brick' },
  { x: 2, y: 3, z: 6, blockId: 'brick' },
  { x: 3, y: 3, z: 3, blockId: 'brick' },
  { x: 3, y: 3, z: 4, blockId: 'brick' },
  { x: 3, y: 3, z: 5, blockId: 'brick' },
  { x: 3, y: 3, z: 6, blockId: 'brick' },
  { x: 4, y: 4, z: 3, blockId: 'brick' },
  { x: 4, y: 4, z: 4, blockId: 'brick' },
  { x: 4, y: 4, z: 5, blockId: 'brick' },
  { x: 4, y: 4, z: 6, blockId: 'brick' },
];
const l2Ghost: GhostBlock[] = l2LeftBlocks.map((b) => ({
  x: 9 - b.x,
  y: b.y,
  z: b.z,
  blockId: b.blockId,
}));

const level2: LevelDef = {
  id: 2,
  chapter: 1,
  title: '狐狸的对称小屋',
  hostMob: 'fox',
  introZh: '左半边小屋已经搭好啦！请沿着中间白色中线，把右半边对称补全！',
  hintZh: '照着左边墙壁、玻璃窗和红砖屋顶的位置和方块种类，像照镜子一样搭在右边。',
  gridSize: 10,
  biome: 'grass',
  initialTime: 'day',
  hasNightTest: false,
  allowedBlocks: ['oak_planks', 'glass', 'brick', 'cherry_planks', 'flower'],
  unlocks: ['fox', 'rabbit'],
  buildInitialGrid() {
    const g = makeBaseGrid(10, 'grass');
    for (let z = 2; z <= 7; z++) {
      g.setInitial(4, 0, z, 'quartz', true);
      g.setInitial(5, 0, z, 'quartz', true);
    }
    for (const b of l2LeftBlocks) {
      g.setInitial(b.x, b.y, b.z, b.blockId, true);
    }
    return g;
  },
  initialMobs: [{ id: 'l2_fox', mobId: 'fox', x: 4, y: 1, z: 8 }],
  ghostBlueprint: l2Ghost,
  evaluate(grid) {
    const sym = checkAxisSymmetry(grid, 4.5, { minX: 2, maxX: 7, minZ: 3, maxZ: 6, minY: 1, maxY: 4 });
    return [
      {
        id: 'symmetry',
        labelZh: `右半边与左半边完全对称 (${sym.matched}/${sym.total})`,
        passed: sym.passed,
      },
    ];
  },
};

// =========================================================================
// Level 3: 美西螈的小拱桥
// =========================================================================
const l3Ghost: GhostBlock[] = [
  { x: 3, y: 1, z: 4, blockId: 'oak_planks' },
  { x: 3, y: 1, z: 5, blockId: 'oak_planks' },
  { x: 4, y: 2, z: 4, blockId: 'oak_planks' },
  { x: 4, y: 2, z: 5, blockId: 'oak_planks' },
  { x: 5, y: 2, z: 4, blockId: 'oak_planks' },
  { x: 5, y: 2, z: 5, blockId: 'oak_planks' },
  { x: 6, y: 1, z: 4, blockId: 'oak_planks' },
  { x: 6, y: 1, z: 5, blockId: 'oak_planks' },
];

const level3: LevelDef = {
  id: 3,
  chapter: 1,
  title: '美西螈的小拱桥',
  hostMob: 'axolotl',
  introZh: '清澈的小河挡住了路！搭一座跨过河面、不堵住河水的阶梯小拱桥吧！',
  hintZh: '小技巧：可以先在河里临时垫一块木板方便往上搭桥面，等第 2 层桥面铺好后再拆掉底下垫的那块，河道就畅通啦！',
  gridSize: 10,
  biome: 'grass',
  initialTime: 'day',
  hasNightTest: false,
  allowedBlocks: ['oak_planks', 'cobblestone', 'brick', 'fence', 'torch'],
  unlocks: ['axolotl', 'cow', 'bee'],
  buildInitialGrid() {
    const g = makeBaseGrid(10, 'grass');
    for (let z = 0; z < 10; z++) {
      g.setInitial(4, 0, z, 'water', true);
      g.setInitial(5, 0, z, 'water', true);
    }
    // Path markers on left and right bank
    g.setInitial(2, 0, 4, 'sandstone', true);
    g.setInitial(2, 0, 5, 'sandstone', true);
    g.setInitial(7, 0, 4, 'sandstone', true);
    g.setInitial(7, 0, 5, 'sandstone', true);
    return g;
  },
  initialMobs: [
    { id: 'l3_axo1', mobId: 'axolotl', x: 4, y: 1, z: 2 },
    { id: 'l3_axo2', mobId: 'axolotl', x: 5, y: 1, z: 7 },
  ],
  ghostBlueprint: l3Ghost,
  evaluate(grid) {
    const br = checkBridgeSpan(grid, [4, 5], [3, 6], [2, 4], [7, 4]);
    return [
      { id: 'span', labelZh: '桥面横跨河面上方（高 ≥ 2 格）', passed: br.spansRiver },
      { id: 'clear', labelZh: '河道水面畅通不被方块堵死', passed: br.riverClear },
      { id: 'walk', labelZh: '两岸台阶连贯可以顺利走过河', passed: br.walkable },
    ];
  },
};

// =========================================================================
// Level 4: 村民的二层瞭望小屋
// =========================================================================
const l4Box = { minX: 2, maxX: 6, minZ: 2, maxZ: 6, wallMinY: 1, wallMaxY: 3, roofY: 4 };
const l4Ghost: GhostBlock[] = [];
for (let x = 2; x <= 6; x++) {
  for (let z = 2; z <= 6; z++) {
    l4Ghost.push({ x, y: 4, z, blockId: 'brick' });
    const isEdge = x === 2 || x === 6 || z === 2 || z === 6;
    if (!isEdge) continue;
    for (let y = 1; y <= 3; y++) {
      if (x === 4 && z === 6 && y === 1) {
        l4Ghost.push({ x, y, z, blockId: 'oak_door' });
      } else if (x === 4 && z === 6 && y === 2) {
        // Auto-placed door top half
      } else if (y === 2 && ((z === 6 && (x === 3 || x === 5)) || (x === 2 && z === 4))) {
        l4Ghost.push({ x, y, z, blockId: 'glass' });
      } else {
        l4Ghost.push({ x, y, z, blockId: 'oak_planks' });
      }
    }
  }
}

const level4: LevelDef = {
  id: 4,
  chapter: 1,
  title: '村民的瞭望小屋',
  hostMob: 'villager',
  introZh: '看着设计蓝图，在石砖地基上给村民盖一座带门、窗户和屋顶的舒适小屋！',
  hintZh: '围着 5×5 灰色地基砌 3 格高墙壁，装 1 扇橡木门和至少 2 块玻璃，再封上屋顶。',
  gridSize: 10,
  biome: 'grass',
  initialTime: 'day',
  hasNightTest: false,
  allowedBlocks: ['oak_planks', 'birch_planks', 'brick', 'glass', 'oak_door', 'torch', 'bed'],
  blueprintPreview: {
    front: ['🟥🟥🟥🟥🟥', '🟫🟫🟫🟫🟫', '🟫🟦🚪🟦🟫', '🟫🟫🚪🟫🟫'],
    side: ['🟥🟥🟥🟥🟥', '🟫🟫🟫🟫🟫', '🟫🟫🟦🟫🟫', '🟫🟫🟫🟫🟫'],
  },
  unlocks: ['villager', 'wandering_trader', 'wolf'],
  buildInitialGrid() {
    const g = makeBaseGrid(10, 'grass');
    for (let x = 2; x <= 6; x++) {
      for (let z = 2; z <= 6; z++) {
        g.setInitial(x, 0, z, 'cobblestone', true);
      }
    }
    return g;
  },
  initialMobs: [{ id: 'l4_villager', mobId: 'villager', x: 8, y: 1, z: 7 }],
  ghostBlueprint: l4Ghost,
  evaluate(grid) {
    const sh = checkEnclosedShelter(grid, l4Box);
    const glassCount = countBlocks(grid, (id) => BLOCK_MAP[id].isGlass);
    return [
      { id: 'walls', labelZh: '围墙封闭完整（3 格高）', passed: sh.wallsClosed },
      { id: 'roof', labelZh: '屋顶完全封顶', passed: sh.roofClosed },
      { id: 'door', labelZh: '安装至少 1 扇橡木门', passed: sh.doorCount >= 1 },
      { id: 'glass', labelZh: `安装至少 2 块玻璃窗 (${glassCount}/2)`, passed: glassCount >= 2 },
    ];
  },
};

// =========================================================================
// Level 5: 挡住 3 格高的末影人 (Chapter 2)
// =========================================================================
const l5Box = { minX: 2, maxX: 6, minZ: 2, maxZ: 6, wallMinY: 1, wallMaxY: 3, roofY: 4 };
const l5Missing: GhostBlock[] = [
  { x: 4, y: 3, z: 6, blockId: 'oak_planks' }, // Cap 3-high doorway down to 2-high!
  { x: 2, y: 2, z: 4, blockId: 'glass' }, // Seal side wall hole
  { x: 4, y: 4, z: 4, blockId: 'oak_planks' }, // Seal roof holes
  { x: 4, y: 4, z: 5, blockId: 'oak_planks' },
];

const level5: LevelDef = {
  id: 5,
  chapter: 2,
  title: '挡住 3 格高的末影人',
  hostMob: 'steve',
  introZh: '末影人身高 3 格，史蒂夫身高 2 格！修好屋顶缺口，并把门洞改成 2 格高安全门吧！',
  hintZh: '把正门最上面第 3 格封住，再补上左边墙洞和屋顶的 2 个洞，末影人就钻不进来啦！',
  gridSize: 10,
  biome: 'grass',
  initialTime: 'dusk',
  hasNightTest: true,
  testMobs: ['enderman'],
  allowedBlocks: ['oak_planks', 'cobblestone', 'glass', 'oak_door', 'torch'],
  unlocks: ['zombie', 'skeleton'],
  buildInitialGrid() {
    const g = makeBaseGrid(10, 'grass');
    const skip = new Set([
      '4,1,6',
      '4,2,6',
      '4,3,6',
      '2,2,4',
      '4,4,4',
      '4,4,5',
    ]);
    for (let x = 2; x <= 6; x++) {
      for (let z = 2; z <= 6; z++) {
        if (!skip.has(`${x},4,${z}`)) {
          g.setInitial(x, 4, z, 'oak_planks', true);
        }
        const isEdge = x === 2 || x === 6 || z === 2 || z === 6;
        if (!isEdge) continue;
        for (let y = 1; y <= 3; y++) {
          if (!skip.has(`${x},${y},${z}`)) {
            g.setInitial(x, y, z, y === 2 && (x === 3 || x === 5) && z === 6 ? 'glass' : 'oak_planks', true);
          }
        }
      }
    }
    return g;
  },
  initialMobs: [
    { id: 'l5_steve', mobId: 'steve', x: 4, y: 1, z: 4, heldItem: 'diamond_sword' },
    { id: 'l5_ender', mobId: 'enderman', x: 4, y: 1, z: 8 },
  ],
  ghostBlueprint: l5Missing,
  evaluate(grid) {
    const res = checkEndermanDoorway(grid, l5Box);
    return [
      { id: 'roof', labelZh: '屋顶完全封好没有漏洞', passed: res.roofClosed },
      { id: 'steve', labelZh: '留出 2 格高门洞（史蒂夫能进出）', passed: res.steveCanEnter },
      { id: 'enderman', labelZh: '3 格高的末影人被挡在门外', passed: res.endermanBlocked },
    ];
  },
};

// =========================================================================
// Level 6: 苦力怕最怕小猫 (Chapter 2)
// =========================================================================
const l6Spawns: Array<[number, number]> = [
  [0, 2],
  [0, 7],
];
const l6Targets: Array<[number, number]> = [
  [8, 4],
  [8, 5],
];
const l6Ghost: GhostBlock[] = [
  { x: 4, y: 1, z: 2, blockId: 'fence' },
  { x: 4, y: 1, z: 3, blockId: 'fence' },
];
const l6RefMobs: PlacedMob[] = [
  { id: 'ref_cat1', mobId: 'cat', x: 5, y: 1, z: 6 },
  { id: 'ref_cat2', mobId: 'cat', x: 5, y: 1, z: 7 },
];

const level6: LevelDef = {
  id: 6,
  chapter: 2,
  title: '苦力怕最怕小猫',
  hostMob: 'cat',
  introZh: '调皮苦力怕要靠近小屋了！用木栅栏封住上方缺口，再点「放角色」派 2 只小猫守住下方路口！',
  hintZh: '先用木栅栏堵住上边 2 格宽的通道，再切到「🐾放角色」在下方路口旁边放 2 只小猫。',
  gridSize: 10,
  biome: 'grass',
  initialTime: 'dusk',
  hasNightTest: true,
  testMobs: ['creeper'],
  allowedBlocks: ['fence', 'oak_planks', 'flower', 'torch'],
  allowMobPlacement: ['cat'],
  unlocks: ['spider', 'slime', 'panda'],
  buildInitialGrid() {
    const g = makeBaseGrid(10, 'grass');
    // Divider wall at x=4 leaving gaps at z=2..3 and z=6..7
    for (let z = 0; z < 10; z++) {
      if (z === 2 || z === 3 || z === 6 || z === 7) continue;
      g.setInitial(4, 1, z, 'cobblestone', true);
      g.setInitial(4, 2, z, 'cobblestone', true);
    }
    // Cute cottage backdrop at x=8..9, z=3..6
    for (let z = 3; z <= 6; z++) {
      g.setInitial(9, 1, z, 'oak_planks', true);
      g.setInitial(9, 2, z, 'oak_planks', true);
      g.setInitial(9, 3, z, 'brick', true);
      g.setInitial(8, 3, z, 'brick', true);
    }
    return g;
  },
  initialMobs: [{ id: 'l6_creeper', mobId: 'creeper', x: 1, y: 1, z: 7 }],
  ghostBlueprint: l6Ghost,
  referenceMobs: l6RefMobs,
  evaluate(grid, mobs) {
    const res = checkCatGuardCoverage(grid, mobs, l6Spawns, l6Targets, 3);
    return [
      { id: 'cats', labelZh: `派出至少 2 只小猫站岗 (${res.catsPlaced}/2)`, passed: res.catsPlaced >= 2 },
      { id: 'guard', labelZh: '所有通向小屋的路线都被防住', passed: res.allPathsProtected },
    ];
  },
};

// =========================================================================
// Level 7: 火把照亮整个院子 (Chapter 2)
// =========================================================================
const l7Yard: Array<[number, number]> = [];
for (let x = 1; x <= 6; x++) {
  for (let z = 1; z <= 6; z++) {
    l7Yard.push([x, z]);
  }
}
const l7Ghost: GhostBlock[] = [
  { x: 2, y: 1, z: 2, blockId: 'torch' },
  { x: 5, y: 1, z: 2, blockId: 'torch' },
  { x: 2, y: 1, z: 5, blockId: 'torch' },
  { x: 5, y: 1, z: 5, blockId: 'torch' },
];

const level7: LevelDef = {
  id: 7,
  chapter: 2,
  title: '火把照亮整个院子',
  hostMob: 'iron_golem',
  introZh: '天黑前，只用最多 4 根火把（每根照亮周围 3 格），让院子每一块草地都亮起来！',
  hintZh: '把 4 根火把均匀摆在院子四个象限的中心位置，就能覆盖全部草地不留死角！',
  gridSize: 8,
  biome: 'grass',
  initialTime: 'night',
  hasNightTest: true,
  testMobs: ['zombie', 'skeleton'],
  allowedBlocks: ['torch'],
  torchPreviewOverlay: true,
  unlocks: ['witch', 'drowned', 'iron_golem'],
  buildInitialGrid() {
    const g = makeBaseGrid(8, 'grass');
    for (let i = 0; i < 8; i++) {
      g.setInitial(i, 1, 0, 'fence', true);
      g.setInitial(i, 1, 7, 'fence', true);
      if (i > 0 && i < 7) {
        g.setInitial(0, 1, i, 'fence', true);
        g.setInitial(7, 1, i, 'fence', true);
      }
    }
    return g;
  },
  initialMobs: [{ id: 'l7_steve', mobId: 'steve', x: 3, y: 1, z: 3, heldItem: 'lantern' }],
  ghostBlueprint: l7Ghost,
  evaluate(grid) {
    const lit = checkTorchLighting(grid, l7Yard, 4, 3);
    return [
      {
        id: 'budget',
        labelZh: `火把数量不超过 4 根 (已用 ${lit.torchesUsed}/4)`,
        passed: lit.withinBudget && lit.torchesUsed > 0,
      },
      {
        id: 'coverage',
        labelZh: `院子草地全部照亮 (${lit.litCount}/${lit.totalCells})`,
        passed: lit.allLit,
      },
    ];
  },
};

// =========================================================================
// Level 8: 护城河大防御 (Chapter 2)
// =========================================================================
const l8MoatSlots: Array<[number, number]> = [];
const l8InnerRing: Array<[number, number]> = [];
for (let i = 2; i <= 7; i++) {
  l8MoatSlots.push([i, 2], [i, 7]);
}
for (let z = 3; z <= 6; z++) {
  l8MoatSlots.push([2, z], [7, z]);
}
for (let i = 3; i <= 6; i++) {
  l8InnerRing.push([i, 3], [i, 6]);
}
for (let z = 4; z <= 5; z++) {
  l8InnerRing.push([3, z], [6, z]);
}
const l8Ghost: GhostBlock[] = [
  ...l8MoatSlots.map(([x, z]) => ({ x, y: 0, z, blockId: 'water' as BlockId })),
  ...l8InnerRing.map(([x, z]) => ({ x, y: 2, z, blockId: 'cobblestone' as BlockId })),
];

const level8: LevelDef = {
  id: 8,
  chapter: 2,
  title: '护城河大防御',
  hostMob: 'snow_golem',
  introZh: '末影人怕水，僵尸跳不过 2 格高墙！把外圈河槽填满水，再把内圈石墙加高到 2 格！',
  hintZh: '先选「水方块」把外圈挖好的槽位全部倒满水，再用「圆石」把内圈石墙再叠高一层。',
  gridSize: 10,
  biome: 'grass',
  initialTime: 'dusk',
  hasNightTest: true,
  testMobs: ['enderman', 'zombie'],
  allowedBlocks: ['water', 'cobblestone', 'mossy_stone', 'torch'],
  unlocks: ['phantom', 'allay', 'snow_golem'],
  buildInitialGrid() {
    const g = makeBaseGrid(10, 'grass');
    // Carve moat trench at y=0
    for (const [x, z] of l8MoatSlots) {
      g.clearInitial(x, 0, z);
    }
    // Pre-build 1st layer of inner cobblestone wall
    for (const [x, z] of l8InnerRing) {
      g.setInitial(x, 1, z, 'cobblestone', true);
    }
    return g;
  },
  initialMobs: [
    { id: 'l8_ender', mobId: 'enderman', x: 0, y: 1, z: 4 },
    { id: 'l8_zombie', mobId: 'zombie', x: 9, y: 1, z: 5 },
  ],
  ghostBlueprint: l8Ghost,
  evaluate(grid) {
    const res = checkMoatAndWall(grid, l8MoatSlots, l8InnerRing);
    return [
      { id: 'moat', labelZh: '外圈护城河全部填满水方块', passed: res.moatFilled },
      { id: 'wall', labelZh: '内圈石墙全部加高到 2 格', passed: res.wallTwoHigh },
    ];
  },
};

// =========================================================================
// Level 9: 蜜蜂的玻璃温室 (Chapter 3)
// =========================================================================
const l9Box = { minX: 3, maxX: 6, minZ: 3, maxZ: 6, wallMinY: 1, wallMaxY: 2, roofY: 3 };
const l9Corners: Array<[number, number]> = [
  [3, 3],
  [6, 3],
  [3, 6],
  [6, 6],
];
const l9Ghost: GhostBlock[] = [];
// Walls between corners (4 sides × 2 cols × 2 high = 16 slots; 1 door takes 2 slots = 1 user block -> 15 user blocks)
for (let x = 3; x <= 6; x++) {
  for (let z = 3; z <= 6; z++) {
    l9Ghost.push({ x, y: 3, z, blockId: 'glass' }); // 16 roof glass
    const isCorner = (x === 3 || x === 6) && (z === 3 || z === 6);
    const isEdge = x === 3 || x === 6 || z === 3 || z === 6;
    if (!isEdge || isCorner) continue;
    if (x === 4 && z === 6) {
      l9Ghost.push({ x, y: 1, z, blockId: 'oak_door' });
    } else {
      l9Ghost.push({ x, y: 1, z, blockId: 'cherry_planks' });
      l9Ghost.push({ x, y: 2, z, blockId: 'glass' });
    }
  }
}
// 4 flowers inside -> total 15 + 16 + 4 = 35 <= 36!
l9Ghost.push(
  { x: 4, y: 1, z: 4, blockId: 'flower' },
  { x: 5, y: 1, z: 4, blockId: 'flower' },
  { x: 4, y: 1, z: 5, blockId: 'flower' },
  { x: 5, y: 1, z: 5, blockId: 'flower' },
);

const level9: LevelDef = {
  id: 9,
  chapter: 3,
  title: '蜜蜂的玻璃温室',
  hostMob: 'bee',
  introZh: '总方块不超过 36 块！帮小蜜蜂在 4 根木柱间建封闭温室：≥6 块玻璃、≥4 朵小花、1 扇门！',
  hintZh: '在 4 根角柱之间围上 2 格高墙壁（留 1 扇门）、盖满玻璃屋顶，再在屋里种 4 朵小花，刚好 35 块！',
  gridSize: 10,
  biome: 'cherry',
  initialTime: 'day',
  hasNightTest: false,
  allowedBlocks: ['glass', 'pink_glass', 'cherry_planks', 'oak_planks', 'oak_door', 'flower'],
  unlocks: ['piglin', 'zombified_piglin', 'magma_cube'],
  buildInitialGrid() {
    const g = makeBaseGrid(10, 'grass');
    for (const [x, z] of l9Corners) {
      g.setInitial(x, 1, z, 'oak_log', true);
      g.setInitial(x, 2, z, 'oak_log', true);
    }
    return g;
  },
  initialMobs: [{ id: 'l9_bee', mobId: 'bee', x: 4, y: 2, z: 8 }],
  ghostBlueprint: l9Ghost,
  evaluate(grid) {
    const sh = checkEnclosedShelter(grid, l9Box);
    const used = grid.userBlockCount();
    const glassCount = countBlocks(grid, (id) => BLOCK_MAP[id].isGlass);
    const flowerCount = countBlocks(grid, (id) => BLOCK_MAP[id].isFlower);
    return [
      { id: 'enclosed', labelZh: '温室四壁与屋顶封闭完整', passed: sh.wallsClosed && sh.roofClosed },
      { id: 'budget', labelZh: `总用料不超过 36 块 (已用 ${used}/36)`, passed: used > 0 && used <= 36 },
      { id: 'glass', labelZh: `至少 6 块玻璃采光 (${glassCount}/6)`, passed: glassCount >= 6 },
      { id: 'flower', labelZh: `至少 4 朵小花 (${flowerCount}/4)`, passed: flowerCount >= 4 },
      { id: 'door', labelZh: '安装 1 扇橡木门', passed: sh.doorCount >= 1 },
    ];
  },
};

// =========================================================================
// Level 10: 雪傀儡的冰晶城堡 (Chapter 3)
// =========================================================================
const l10Corners: Array<[number, number]> = [
  [2, 2],
  [7, 2],
  [2, 7],
  [7, 7],
];
const l10Ghost: GhostBlock[] = [];
for (const [x, z] of l10Corners) {
  l10Ghost.push(
    { x, y: 1, z, blockId: 'snow' },
    { x, y: 2, z, blockId: 'ice' },
    { x, y: 3, z, blockId: 'ice' },
    { x, y: 4, z, blockId: 'quartz' },
  );
}

const level10: LevelDef = {
  id: 10,
  chapter: 3,
  title: '雪傀儡的冰晶城堡',
  hostMob: 'snow_golem',
  introZh: '在冰雪城墙的 4 个角上，搭出 4 座一样高（至少 4 格高）的对称冰晶角塔！',
  hintZh: '在城墙 4 个角点上各叠 4 格高方块，并且至少使用 8 块闪亮冰块装饰！',
  gridSize: 10,
  biome: 'snow',
  initialTime: 'day',
  hasNightTest: false,
  allowedBlocks: ['ice', 'snow', 'quartz', 'blue_glass', 'glowstone'],
  unlocks: ['blaze', 'ghast', 'wither_skeleton'],
  buildInitialGrid() {
    const g = makeBaseGrid(10, 'snow');
    // Connecting starter snow castle walls between corners
    for (let i = 3; i <= 6; i++) {
      g.setInitial(i, 1, 2, 'snow', true);
      g.setInitial(i, 2, 2, 'snow', true);
      g.setInitial(i, 1, 7, 'snow', true);
      if (i !== 4 && i !== 5) g.setInitial(i, 2, 7, 'snow', true);
      g.setInitial(2, 1, i, 'snow', true);
      g.setInitial(2, 2, i, 'snow', true);
      g.setInitial(7, 1, i, 'snow', true);
      g.setInitial(7, 2, i, 'snow', true);
    }
    return g;
  },
  initialMobs: [{ id: 'l10_snow', mobId: 'snow_golem', x: 4, y: 1, z: 4 }],
  ghostBlueprint: l10Ghost,
  evaluate(grid) {
    const tw = checkFourCornerTowers(grid, l10Corners, 4);
    const iceCount = countBlocks(grid, (id) => id === 'ice');
    return [
      { id: 'towers', labelZh: '4 座角塔高度均 ≥ 4 格', passed: tw.towersOk },
      { id: 'sym', labelZh: '4 座角塔高度保持对称一致', passed: tw.symmetryOk },
      { id: 'ice', labelZh: `至少使用 8 块冰块 (${iceCount}/8)`, passed: iceCount >= 8 },
    ];
  },
};

// =========================================================================
// Level 11: 点燃下界传送门 (Chapter 3)
// =========================================================================
const l11Origin = { x: 3, y: 1, z: 3, axis: 'x' as const };
const l11Shield: Array<[number, number]> = [
  [3, 6],
  [4, 6],
  [5, 6],
  [6, 6],
];
const l11Ghost: GhostBlock[] = [
  // Left & right obsidian uprights (bottom row y=1 already fixed!)
  { x: 3, y: 2, z: 3, blockId: 'obsidian' },
  { x: 3, y: 3, z: 3, blockId: 'obsidian' },
  { x: 3, y: 4, z: 3, blockId: 'obsidian' },
  { x: 6, y: 2, z: 3, blockId: 'obsidian' },
  { x: 6, y: 3, z: 3, blockId: 'obsidian' },
  { x: 6, y: 4, z: 3, blockId: 'obsidian' },
  // Top bar y=5
  { x: 3, y: 5, z: 3, blockId: 'obsidian' },
  { x: 4, y: 5, z: 3, blockId: 'obsidian' },
  { x: 5, y: 5, z: 3, blockId: 'obsidian' },
  { x: 6, y: 5, z: 3, blockId: 'obsidian' },
  // Front cobblestone shield wall at z=6, height 2
  ...l11Shield.flatMap(([x, z]) => [
    { x, y: 1, z, blockId: 'cobblestone' as BlockId },
    { x, y: 2, z, blockId: 'cobblestone' as BlockId },
  ]),
];

const level11: LevelDef = {
  id: 11,
  chapter: 3,
  title: '点燃下界传送门',
  hostMob: 'piglin',
  introZh: '按经典 4 宽 × 5 高尺寸搭好黑曜石传送门（中间留空），再在前面建 2 格高圆石墙挡住恶魂火球！',
  hintZh: '在底部 4 块黑曜石两边向上搭到第 5 层再封顶，中间留出 2×3 空洞；前方灰色标记处砌 2 格高圆石墙。',
  gridSize: 10,
  biome: 'grass',
  initialTime: 'dusk',
  hasNightTest: true,
  testMobs: ['ghast'],
  portalOrigin: l11Origin,
  allowedBlocks: ['obsidian', 'cobblestone', 'glowstone', 'torch'],
  unlocks: ['warden', 'wither'],
  buildInitialGrid() {
    const g = makeBaseGrid(10, 'sandstone');
    // Fixed obsidian base row (4 wide)
    for (let x = 3; x <= 6; x++) {
      g.setInitial(x, 1, 3, 'obsidian', true);
    }
    // Shield markers on ground
    for (const [x, z] of l11Shield) {
      g.setInitial(x, 0, z, 'cobblestone', true);
    }
    return g;
  },
  initialMobs: [
    { id: 'l11_piglin', mobId: 'piglin', x: 2, y: 1, z: 5 },
    { id: 'l11_ghast', mobId: 'ghast', x: 4, y: 3, z: 8 },
  ],
  ghostBlueprint: l11Ghost,
  evaluate(grid) {
    const res = checkNetherPortalAndShield(grid, l11Origin, l11Shield);
    return [
      { id: 'portal', labelZh: '黑曜石传送门框准确 4 宽 × 5 高（中间留空）', passed: res.portalValid },
      { id: 'shield', labelZh: '前方圆石护墙达到 2 格高', passed: res.shieldValid },
    ];
  },
};

// =========================================================================
// Level 12: 末影龙的星空派对城堡 (终极毕业关)
// =========================================================================
const l12Ghost: GhostBlock[] = [];
// 4x4 roof at y=4 over x=4..7, z=4..7
for (let x = 4; x <= 7; x++) {
  for (let z = 4; z <= 7; z++) {
    l12Ghost.push({ x, y: 4, z, blockId: 'quartz' });
  }
}
// 4 colored glass windows + 4 lights
l12Ghost.push(
  { x: 5, y: 2, z: 7, blockId: 'pink_glass' },
  { x: 6, y: 2, z: 7, blockId: 'blue_glass' },
  { x: 4, y: 2, z: 5, blockId: 'pink_glass' },
  { x: 7, y: 2, z: 5, blockId: 'blue_glass' },
  { x: 3, y: 1, z: 8, blockId: 'redstone_lamp' },
  { x: 8, y: 1, z: 8, blockId: 'redstone_lamp' },
  { x: 3, y: 1, z: 3, blockId: 'glowstone' },
  { x: 8, y: 1, z: 3, blockId: 'glowstone' },
);
const l12RefMobs: PlacedMob[] = [
  { id: 'ref_p1', mobId: 'cat', x: 4, y: 1, z: 9 },
  { id: 'ref_p2', mobId: 'fox', x: 6, y: 1, z: 9 },
  { id: 'ref_p3', mobId: 'allay', x: 8, y: 2, z: 9 },
];

const level12: LevelDef = {
  id: 12,
  chapter: 3,
  title: '末影龙的星空派对城堡',
  hostMob: 'alex',
  introZh: '终极毕业大挑战！为主厅封上屋顶，装点 4 块彩色玻璃和 4 处灯光，再邀请 3 位伙伴来参加星空派对吧！',
  hintZh: '在 4 根石英柱顶上铺满 4×4 屋顶，放 4 块粉/蓝玻璃和 4 个灯光，再切「🐾放角色」请 3 位伙伴进院子！',
  gridSize: 12,
  biome: 'cherry',
  initialTime: 'night',
  hasNightTest: false,
  allowedBlocks: [
    'quartz',
    'cherry_planks',
    'pink_glass',
    'blue_glass',
    'torch',
    'redstone_lamp',
    'glowstone',
    'flower',
    'oak_door',
    'cherry_leaves',
  ],
  allowMobPlacement: ['steve', 'alex', 'cat', 'sheep', 'fox', 'panda', 'axolotl', 'bee', 'allay', 'creeper', 'enderman', 'iron_golem'],
  unlocks: ['ender_dragon'],
  buildInitialGrid() {
    const g = makeBaseGrid(12, 'grass');
    // Festive floor plaza
    for (let x = 3; x <= 8; x++) {
      for (let z = 3; z <= 8; z++) {
        g.setInitial(x, 0, z, (x + z) % 2 === 0 ? 'quartz' : 'cherry_planks', true);
      }
    }
    // 4 tall hall corner pillars at (4,4), (7,4), (4,7), (7,7)
    for (const [x, z] of [
      [4, 4],
      [7, 4],
      [4, 7],
      [7, 7],
    ]) {
      for (let y = 1; y <= 3; y++) {
        g.setInitial(x, y, z, 'quartz', true);
      }
    }
    return g;
  },
  initialMobs: [{ id: 'l12_alex', mobId: 'alex', x: 5, y: 1, z: 10, heldItem: 'diamond_pickaxe' }],
  ghostBlueprint: l12Ghost,
  referenceMobs: l12RefMobs,
  evaluate(grid, mobs) {
    let roofOk = true;
    for (let x = 4; x <= 7; x++) {
      for (let z = 4; z <= 7; z++) {
        const c = grid.get(x, 4, z);
        if (!c || !BLOCK_MAP[c.blockId].solid) {
          roofOk = false;
          break;
        }
      }
    }
    const lights = countBlocks(grid, (id) => BLOCK_MAP[id].lightRadius > 0);
    const coloredGlass = countBlocks(grid, (id) => BLOCK_MAP[id].isColoredGlass);
    const invited = mobs.filter((m) => m.id !== 'l12_alex').length;
    return [
      { id: 'roof', labelZh: '主厅顶部铺满 4×4 星空屋顶', passed: roofOk },
      { id: 'lights', labelZh: `布置至少 4 处照明灯光 (${lights}/4)`, passed: lights >= 4 },
      { id: 'glass', labelZh: `装饰至少 4 块彩色玻璃 (${coloredGlass}/4)`, passed: coloredGlass >= 4 },
      { id: 'guests', labelZh: `邀请至少 3 位伙伴来院子 (${invited}/3)`, passed: invited >= 3 },
    ];
  },
};

export const LEVELS: readonly LevelDef[] = [
  level1,
  level2,
  level3,
  level4,
  level5,
  level6,
  level7,
  level8,
  level9,
  level10,
  level11,
  level12,
] as const;

export function getLevelById(id: LevelId): LevelDef {
  const found = LEVELS.find((l) => l.id === id);
  if (!found) {
    throw new Error(`Unknown level id: ${id}`);
  }
  return found;
}
