import { BLOCK_MAP } from '../core/blocks';
import type { BlockId, PlacedMob } from '../core/types';
import type { VoxelGrid } from '../core/voxelGrid';

export function countBlocks(
  grid: VoxelGrid,
  predicate: (blockId: BlockId, x: number, y: number, z: number) => boolean,
): number {
  let count = 0;
  for (const e of grid.entries()) {
    if (e.fixed) continue;
    if (e.blockId === 'oak_door' && e.doorHalf === 'top') continue;
    if (predicate(e.blockId, e.x, e.y, e.z)) count++;
  }
  return count;
}

export function checkPillarsAndRoof(
  grid: VoxelGrid,
  pillars: Array<[number, number]>,
  pillarHeight: number,
  roofBounds: { minX: number; maxX: number; minZ: number; maxZ: number; y: number },
): { pillarsOk: boolean; roofOk: boolean } {
  let pillarsOk = true;
  for (const [x, z] of pillars) {
    for (let y = 1; y <= pillarHeight; y++) {
      const cell = grid.get(x, y, z);
      if (!cell || !BLOCK_MAP[cell.blockId].solid) {
        pillarsOk = false;
        break;
      }
    }
  }

  let roofOk = true;
  for (let x = roofBounds.minX; x <= roofBounds.maxX; x++) {
    for (let z = roofBounds.minZ; z <= roofBounds.maxZ; z++) {
      const cell = grid.get(x, roofBounds.y, z);
      if (!cell || !BLOCK_MAP[cell.blockId].solid) {
        roofOk = false;
        break;
      }
    }
  }

  return { pillarsOk, roofOk };
}

export function checkAxisSymmetry(
  grid: VoxelGrid,
  axisX: number,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number },
): { matched: number; total: number; passed: boolean } {
  let total = 0;
  let matched = 0;
  for (let x = bounds.minX; x <= bounds.maxX; x++) {
    if (x >= axisX) continue;
    const mirrorX = Math.round(axisX * 2 - x);
    for (let y = bounds.minY; y <= bounds.maxY; y++) {
      for (let z = bounds.minZ; z <= bounds.maxZ; z++) {
        const left = grid.get(x, y, z);
        const right = grid.get(mirrorX, y, z);
        if (!left && !right) continue;
        total++;
        if (left && right && left.blockId === right.blockId) {
          matched++;
        }
      }
    }
  }
  return { matched, total, passed: total > 0 && matched === total };
}

function getWalkableSurfaceY(grid: VoxelGrid, x: number, z: number): number | null {
  for (let y = grid.maxY; y >= 0; y--) {
    const cell = grid.get(x, y, z);
    if (!cell) continue;
    const def = BLOCK_MAP[cell.blockId];
    if (def.isWater) return null;
    if (!def.solid) continue;
    return y;
  }
  return null;
}

export function checkBridgeSpan(
  grid: VoxelGrid,
  riverXRange: [number, number],
  zRange: [number, number],
  leftStart: [number, number],
  rightEnd: [number, number],
): { spansRiver: boolean; riverClear: boolean; walkable: boolean } {
  let spansRiver = false;
  let riverClear = true;

  for (let z = zRange[0]; z <= zRange[1]; z++) {
    let rowSpans = true;
    for (let rx = riverXRange[0]; rx <= riverXRange[1]; rx++) {
      // Water channel at y=1 must remain open (not blocked by solid)
      const low = grid.get(rx, 1, z);
      if (low && BLOCK_MAP[low.blockId].solid) {
        riverClear = false;
      }
      // Must have a solid bridge deck at y >= 2 over river
      let hasDeck = false;
      for (let y = 2; y <= 5; y++) {
        const deck = grid.get(rx, y, z);
        if (deck && BLOCK_MAP[deck.blockId].solid) {
          hasDeck = true;
          break;
        }
      }
      if (!hasDeck) rowSpans = false;
    }
    if (rowSpans) spansRiver = true;
  }

  // BFS walkability from leftStart to rightEnd with max step height <= 1
  const visited = new Set<string>();
  const queue: Array<[number, number]> = [leftStart];
  visited.add(`${leftStart[0]},${leftStart[1]}`);
  let walkable = false;

  while (queue.length > 0) {
    const [cx, cz] = queue.shift()!;
    if (cx === rightEnd[0] && cz === rightEnd[1]) {
      walkable = true;
      break;
    }
    const cy = getWalkableSurfaceY(grid, cx, cz);
    if (cy === null) continue;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cx + dx;
      const nz = cz + dz;
      const key = `${nx},${nz}`;
      if (visited.has(key)) continue;
      if (nx < 0 || nz < 0 || nx >= grid.sizeX || nz >= grid.sizeZ) continue;
      const ny = getWalkableSurfaceY(grid, nx, nz);
      if (ny === null) continue;
      if (Math.abs(ny - cy) <= 1) {
        visited.add(key);
        queue.push([nx, nz]);
      }
    }
  }

  return { spansRiver, riverClear, walkable };
}

export interface ShelterBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  wallMinY: number;
  wallMaxY: number;
  roofY: number;
}

function isWallSolid(grid: VoxelGrid, x: number, y: number, z: number): boolean {
  const c = grid.get(x, y, z);
  return Boolean(c && BLOCK_MAP[c.blockId].solid);
}

function isDoorCell(grid: VoxelGrid, x: number, y: number, z: number): boolean {
  const c = grid.get(x, y, z);
  return c?.blockId === 'oak_door';
}

export function checkEnclosedShelter(
  grid: VoxelGrid,
  box: ShelterBox,
): { wallsClosed: boolean; roofClosed: boolean; doorCount: number; doorwayMaxClearHeight: number } {
  let roofClosed = true;
  for (let x = box.minX; x <= box.maxX; x++) {
    for (let z = box.minZ; z <= box.maxZ; z++) {
      if (!isWallSolid(grid, x, box.roofY, z)) {
        roofClosed = false;
      }
    }
  }

  const perimeter: Array<[number, number]> = [];
  for (let x = box.minX; x <= box.maxX; x++) {
    perimeter.push([x, box.minZ]);
    perimeter.push([x, box.maxZ]);
  }
  for (let z = box.minZ + 1; z <= box.maxZ - 1; z++) {
    perimeter.push([box.minX, z]);
    perimeter.push([box.maxX, z]);
  }

  let doorCount = 0;
  let openColumns = 0;
  let doorwayMaxClearHeight = 0;
  let wallsClosed = true;

  for (const [x, z] of perimeter) {
    const isCorner = (x === box.minX || x === box.maxX) && (z === box.minZ || z === box.maxZ);
    const hasDoor = isDoorCell(grid, x, box.wallMinY, z);
    if (hasDoor) doorCount++;

    let clearFromFloor = 0;
    let wallBlockedAll = true;
    for (let y = box.wallMinY; y <= box.wallMaxY; y++) {
      const solid = isWallSolid(grid, x, y, z);
      const door = isDoorCell(grid, x, y, z);
      if (!solid) {
        wallBlockedAll = false;
      }
      if (!solid || door) {
        if (y === box.wallMinY + clearFromFloor) {
          clearFromFloor++;
        }
      }
    }

    if (isCorner && !wallBlockedAll) {
      wallsClosed = false;
    } else if (!wallBlockedAll && !hasDoor) {
      openColumns++;
      // Allow an explicit open doorway up to 2 columns wide with solid lintel if needed
      if (clearFromFloor === 0) {
        wallsClosed = false;
      }
    }

    if (clearFromFloor > doorwayMaxClearHeight) {
      doorwayMaxClearHeight = clearFromFloor;
    }
  }

  if (openColumns > 2) {
    wallsClosed = false;
  }

  return { wallsClosed, roofClosed, doorCount, doorwayMaxClearHeight };
}

export function checkEndermanDoorway(
  grid: VoxelGrid,
  box: ShelterBox,
): { steveCanEnter: boolean; endermanBlocked: boolean; roofClosed: boolean } {
  const shelter = checkEnclosedShelter(grid, box);

  // Check every perimeter column for Steve (height 2) and Enderman (height 3) passability
  const perimeter: Array<[number, number]> = [];
  for (let x = box.minX; x <= box.maxX; x++) {
    perimeter.push([x, box.minZ]);
    perimeter.push([x, box.maxZ]);
  }
  for (let z = box.minZ + 1; z <= box.maxZ - 1; z++) {
    perimeter.push([box.minX, z]);
    perimeter.push([box.maxX, z]);
  }

  let steveEntryColumns = 0;
  let endermanEntryColumns = 0;
  let upperGapCount = 0;

  for (const [x, z] of perimeter) {
    const c1 = isWallSolid(grid, x, box.wallMinY, z);
    const c2 = isWallSolid(grid, x, box.wallMinY + 1, z);
    const c3 = isWallSolid(grid, x, box.wallMinY + 2, z);

    // Door counts as passable for Steve (2-high) but NOT solid for Enderman unless y=wallMinY+2 is solid!
    const pass1 = !c1;
    const pass2 = !c2;
    const pass3 = !c3;

    if (pass1 && pass2) {
      steveEntryColumns++;
      if (pass3) {
        endermanEntryColumns++;
      }
    } else if (pass3 && (!c1 || !c2)) {
      upperGapCount++;
    } else if (!c1 || !c2 || !c3) {
      // Unintended hole in wall
      upperGapCount++;
    }
  }

  const steveCanEnter = steveEntryColumns >= 1 && steveEntryColumns <= 2;
  const endermanBlocked =
    shelter.roofClosed && endermanEntryColumns === 0 && upperGapCount === 0 && steveEntryColumns <= 2;

  return {
    steveCanEnter,
    endermanBlocked,
    roofClosed: shelter.roofClosed,
  };
}

export function checkCatGuardCoverage(
  grid: VoxelGrid,
  mobs: PlacedMob[],
  spawnPoints: Array<[number, number]>,
  houseTargets: Array<[number, number]>,
  scareRadius = 3,
): { catsPlaced: number; allPathsProtected: boolean; breachedPath?: Array<[number, number]> } {
  const cats = mobs.filter((m) => m.mobId === 'cat');
  const targetSet = new Set(houseTargets.map(([x, z]) => `${x},${z}`));

  const isScared = (x: number, z: number): boolean =>
    cats.some((c) => Math.hypot(c.x - x, c.z - z) <= scareRadius + 0.01);

  const isBlocked = (x: number, z: number): boolean => {
    const floor = grid.get(x, 0, z);
    if (!floor || BLOCK_MAP[floor.blockId].isWater) return true;
    const body = grid.get(x, 1, z);
    if (body && BLOCK_MAP[body.blockId].solid) return true;
    return false;
  };

  for (const [sx, sz] of spawnPoints) {
    if (isBlocked(sx, sz) || isScared(sx, sz)) continue;
    const visited = new Set<string>([`${sx},${sz}`]);
    const parent = new Map<string, string>();
    const queue: Array<[number, number]> = [[sx, sz]];

    while (queue.length > 0) {
      const [cx, cz] = queue.shift()!;
      const cKey = `${cx},${cz}`;
      if (targetSet.has(cKey)) {
        const path: Array<[number, number]> = [];
        let cur: string | undefined = cKey;
        while (cur) {
          const [px, pz] = cur.split(',').map(Number);
          path.unshift([px, pz]);
          cur = parent.get(cur);
        }
        return { catsPlaced: cats.length, allPathsProtected: false, breachedPath: path };
      }

      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = cx + dx;
        const nz = cz + dz;
        const nKey = `${nx},${nz}`;
        if (visited.has(nKey)) continue;
        if (nx < 0 || nz < 0 || nx >= grid.sizeX || nz >= grid.sizeZ) continue;
        if (isBlocked(nx, nz)) continue;
        if (isScared(nx, nz)) continue;
        visited.add(nKey);
        parent.set(nKey, cKey);
        queue.push([nx, nz]);
      }
    }
  }

  return { catsPlaced: cats.length, allPathsProtected: true };
}

export function checkTorchLighting(
  grid: VoxelGrid,
  yardCells: Array<[number, number]>,
  maxTorches: number,
  radius = 3,
): {
  torchesUsed: number;
  withinBudget: boolean;
  litCount: number;
  totalCells: number;
  darkCells: Array<[number, number]>;
  allLit: boolean;
} {
  const lights = grid
    .entries()
    .filter((e) => BLOCK_MAP[e.blockId].lightRadius > 0);
  const torchesUsed = lights.filter((e) => !e.fixed).length;
  const darkCells: Array<[number, number]> = [];

  for (const [x, z] of yardCells) {
    const lit = lights.some((l) => Math.hypot(l.x - x, l.z - z) <= radius + 0.01);
    if (!lit) darkCells.push([x, z]);
  }

  return {
    torchesUsed,
    withinBudget: torchesUsed <= maxTorches,
    litCount: yardCells.length - darkCells.length,
    totalCells: yardCells.length,
    darkCells,
    allLit: darkCells.length === 0,
  };
}

export function checkMoatAndWall(
  grid: VoxelGrid,
  moatSlots: Array<[number, number]>,
  innerWallRing: Array<[number, number]>,
): { moatFilled: boolean; wallTwoHigh: boolean } {
  const moatFilled = moatSlots.every(([x, z]) => {
    const c0 = grid.get(x, 0, z);
    const c1 = grid.get(x, 1, z);
    return c0?.blockId === 'water' || c1?.blockId === 'water';
  });

  const wallTwoHigh = innerWallRing.every(
    ([x, z]) => isWallSolid(grid, x, 1, z) && isWallSolid(grid, x, 2, z),
  );

  return { moatFilled, wallTwoHigh };
}

export function checkNetherPortalAndShield(
  grid: VoxelGrid,
  portalOrigin: { x: number; y: number; z: number; axis: 'x' | 'z' },
  shieldCells: Array<[number, number]>,
): { portalValid: boolean; shieldValid: boolean } {
  let portalValid = true;
  const { x: ox, y: oy, z: oz, axis } = portalOrigin;

  for (let w = 0; w < 4; w++) {
    for (let h = 0; h < 5; h++) {
      const px = axis === 'x' ? ox + w : ox;
      const py = oy + h;
      const pz = axis === 'z' ? oz + w : oz;
      const cell = grid.get(px, py, pz);
      const isFrame = w === 0 || w === 3 || h === 0 || h === 4;
      if (isFrame) {
        if (cell?.blockId !== 'obsidian') {
          portalValid = false;
        }
      } else {
        // Interior 2x3 must stay empty for purple portal swirl
        if (cell) {
          portalValid = false;
        }
      }
    }
  }

  const shieldValid = shieldCells.every(
    ([x, z]) => isWallSolid(grid, x, 1, z) && isWallSolid(grid, x, 2, z),
  );

  return { portalValid, shieldValid };
}

export function checkFourCornerTowers(
  grid: VoxelGrid,
  corners: Array<[number, number]>,
  minHeight: number,
): { towersOk: boolean; symmetryOk: boolean } {
  const heights: number[] = [];
  for (const [x, z] of corners) {
    let h = 0;
    for (let y = 1; y <= grid.maxY; y++) {
      if (isWallSolid(grid, x, y, z)) h = y;
      else break;
    }
    heights.push(h);
  }
  const towersOk = heights.every((h) => h >= minHeight);
  const symmetryOk = heights.length === 4 && heights.every((h) => h === heights[0] && h >= minHeight);
  return { towersOk, symmetryOk };
}
