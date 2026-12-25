import { BLOCK_MAP } from './blocks';
import type { BlockId, SerializedVoxel, Vec3 } from './types';

export interface VoxelCell {
  blockId: BlockId;
  fixed?: boolean;
  doorHalf?: 'bottom' | 'top';
  doorAxis?: 'x' | 'z';
  doorOpen?: boolean;
}

export interface VoxelEntry extends Vec3, VoxelCell {}

interface CellChange {
  x: number;
  y: number;
  z: number;
  before?: VoxelCell;
  after?: VoxelCell;
}

const MAX_UNDO = 120;

export class VoxelGrid {
  readonly sizeX: number;
  readonly sizeZ: number;
  readonly maxY: number;

  private cells = new Map<string, VoxelCell>();
  private undoStack: CellChange[][] = [];
  private redoStack: CellChange[][] = [];

  constructor(sizeX: number, sizeZ: number, maxY = 12) {
    this.sizeX = sizeX;
    this.sizeZ = sizeZ;
    this.maxY = maxY;
  }

  key(x: number, y: number, z: number): string {
    return `${x},${y},${z}`;
  }

  inBounds(x: number, y: number, z: number): boolean {
    return (
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      Number.isInteger(z) &&
      x >= 0 &&
      x < this.sizeX &&
      z >= 0 &&
      z < this.sizeZ &&
      y >= 0 &&
      y <= this.maxY
    );
  }

  get(x: number, y: number, z: number): VoxelCell | undefined {
    return this.cells.get(this.key(x, y, z));
  }

  private cloneCell(cell?: VoxelCell): VoxelCell | undefined {
    return cell ? { ...cell } : undefined;
  }

  private detectDoorAxis(x: number, y: number, z: number): 'x' | 'z' {
    const left = this.get(x - 1, y, z);
    const right = this.get(x + 1, y, z);
    const front = this.get(x, y, z - 1);
    const back = this.get(x, y, z + 1);
    const hasXWall = Boolean((left && BLOCK_MAP[left.blockId].solid) || (right && BLOCK_MAP[right.blockId].solid));
    const hasZWall = Boolean((front && BLOCK_MAP[front.blockId].solid) || (back && BLOCK_MAP[back.blockId].solid));
    if (hasZWall && !hasXWall) return 'z';
    return 'x';
  }

  setInitial(x: number, y: number, z: number, blockId: BlockId, fixed = false): boolean {
    if (!this.inBounds(x, y, z)) return false;
    const def = BLOCK_MAP[blockId];
    if (def.heightCells === 2) {
      if (!this.inBounds(x, y + 1, z)) return false;
      const axis = this.detectDoorAxis(x, y, z);
      this.cells.set(this.key(x, y, z), {
        blockId,
        fixed,
        doorHalf: 'bottom',
        doorAxis: axis,
        doorOpen: false,
      });
      this.cells.set(this.key(x, y + 1, z), {
        blockId,
        fixed,
        doorHalf: 'top',
        doorAxis: axis,
        doorOpen: false,
      });
      return true;
    }
    this.cells.set(this.key(x, y, z), { blockId, fixed });
    return true;
  }

  clearInitial(x: number, y: number, z: number): void {
    this.cells.delete(this.key(x, y, z));
  }

  setCellRaw(x: number, y: number, z: number, cell: VoxelCell): boolean {
    if (!this.inBounds(x, y, z)) return false;
    this.cells.set(this.key(x, y, z), { ...cell });
    return true;
  }

  private recordChanges(changes: CellChange[]): void {
    if (changes.length === 0) return;
    this.undoStack.push(changes);
    if (this.undoStack.length > MAX_UNDO) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  place(x: number, y: number, z: number, blockId: BlockId, sliceY?: number | null): boolean {
    if (!this.inBounds(x, y, z)) return false;
    if (sliceY !== undefined && sliceY !== null && y > sliceY) return false;

    const existing = this.get(x, y, z);
    if (existing) return false;

    const def = BLOCK_MAP[blockId];
    if (def.heightCells === 2) {
      if (!this.inBounds(x, y + 1, z)) return false;
      if (sliceY !== undefined && sliceY !== null && y + 1 > sliceY) return false;
      if (this.get(x, y + 1, z)) return false;

      const axis = this.detectDoorAxis(x, y, z);
      const bottomCell: VoxelCell = {
        blockId,
        fixed: false,
        doorHalf: 'bottom',
        doorAxis: axis,
        doorOpen: false,
      };
      const topCell: VoxelCell = {
        blockId,
        fixed: false,
        doorHalf: 'top',
        doorAxis: axis,
        doorOpen: false,
      };
      this.cells.set(this.key(x, y, z), bottomCell);
      this.cells.set(this.key(x, y + 1, z), topCell);
      this.recordChanges([
        { x, y, z, before: undefined, after: this.cloneCell(bottomCell) },
        { x, y: y + 1, z, before: undefined, after: this.cloneCell(topCell) },
      ]);
      return true;
    }

    const cell: VoxelCell = { blockId, fixed: false };
    this.cells.set(this.key(x, y, z), cell);
    this.recordChanges([{ x, y, z, before: undefined, after: this.cloneCell(cell) }]);
    return true;
  }

  remove(x: number, y: number, z: number): boolean {
    if (!this.inBounds(x, y, z)) return false;
    const cell = this.get(x, y, z);
    if (!cell || cell.fixed) return false;

    const changes: CellChange[] = [];
    if (cell.blockId === 'oak_door') {
      const baseY = cell.doorHalf === 'top' ? y - 1 : y;
      const bot = this.get(x, baseY, z);
      const top = this.get(x, baseY + 1, z);
      if (bot?.fixed || top?.fixed) return false;
      if (bot) {
        changes.push({ x, y: baseY, z, before: this.cloneCell(bot), after: undefined });
        this.cells.delete(this.key(x, baseY, z));
      }
      if (top) {
        changes.push({ x, y: baseY + 1, z, before: this.cloneCell(top), after: undefined });
        this.cells.delete(this.key(x, baseY + 1, z));
      }
    } else {
      changes.push({ x, y, z, before: this.cloneCell(cell), after: undefined });
      this.cells.delete(this.key(x, y, z));
    }

    this.recordChanges(changes);
    return changes.length > 0;
  }

  toggleDoor(x: number, y: number, z: number): boolean {
    const cell = this.get(x, y, z);
    if (!cell || cell.blockId !== 'oak_door') return false;
    const baseY = cell.doorHalf === 'top' ? y - 1 : y;
    const bot = this.get(x, baseY, z);
    const top = this.get(x, baseY + 1, z);
    const nextOpen = !cell.doorOpen;
    if (bot) bot.doorOpen = nextOpen;
    if (top) top.doorOpen = nextOpen;
    return true;
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(): boolean {
    const batch = this.undoStack.pop();
    if (!batch) return false;
    for (let i = batch.length - 1; i >= 0; i--) {
      const ch = batch[i];
      if (ch.before) {
        this.cells.set(this.key(ch.x, ch.y, ch.z), this.cloneCell(ch.before)!);
      } else {
        this.cells.delete(this.key(ch.x, ch.y, ch.z));
      }
    }
    this.redoStack.push(batch);
    return true;
  }

  redo(): boolean {
    const batch = this.redoStack.pop();
    if (!batch) return false;
    for (const ch of batch) {
      if (ch.after) {
        this.cells.set(this.key(ch.x, ch.y, ch.z), this.cloneCell(ch.after)!);
      } else {
        this.cells.delete(this.key(ch.x, ch.y, ch.z));
      }
    }
    this.undoStack.push(batch);
    return true;
  }

  entries(maxVisibleY?: number | null): VoxelEntry[] {
    const out: VoxelEntry[] = [];
    for (const [k, cell] of this.cells.entries()) {
      const [xs, ys, zs] = k.split(',');
      const x = Number(xs);
      const y = Number(ys);
      const z = Number(zs);
      if (maxVisibleY !== undefined && maxVisibleY !== null && y > maxVisibleY) {
        continue;
      }
      out.push({ x, y, z, ...cell });
    }
    return out;
  }

  userBlockCount(): number {
    let count = 0;
    for (const cell of this.cells.values()) {
      if (cell.fixed) continue;
      if (cell.blockId === 'oak_door' && cell.doorHalf === 'top') continue;
      count++;
    }
    return count;
  }

  serialize(): SerializedVoxel[] {
    return this.entries().map((e) => ({
      x: e.x,
      y: e.y,
      z: e.z,
      blockId: e.blockId,
      fixed: e.fixed,
      doorHalf: e.doorHalf,
      doorAxis: e.doorAxis,
      doorOpen: e.doorOpen,
    }));
  }

  /** Compact serialization omitting fixed y=0 baseplate tiles (keeps 100x100 saves tiny for localStorage). */
  serializeUserVoxels(): SerializedVoxel[] {
    const out: SerializedVoxel[] = [];
    for (const [k, cell] of this.cells.entries()) {
      if (cell.fixed) continue;
      const [xs, ys, zs] = k.split(',');
      out.push({
        x: Number(xs),
        y: Number(ys),
        z: Number(zs),
        blockId: cell.blockId,
        fixed: false,
        doorHalf: cell.doorHalf,
        doorAxis: cell.doorAxis,
        doorOpen: cell.doorOpen,
      });
    }
    return out;
  }

  applySerializedVoxels(data: SerializedVoxel[]): void {
    for (const item of data) {
      if (!this.inBounds(item.x, item.y, item.z)) continue;
      if (item.y === 0 && item.fixed) continue;
      this.cells.set(this.key(item.x, item.y, item.z), {
        blockId: item.blockId,
        fixed: item.fixed,
        doorHalf: item.doorHalf,
        doorAxis: item.doorAxis,
        doorOpen: item.doorOpen,
      });
    }
  }

  static deserialize(sizeX: number, sizeZ: number, data: SerializedVoxel[], maxY = 12): VoxelGrid {
    const grid = new VoxelGrid(sizeX, sizeZ, maxY);
    for (const item of data) {
      if (!grid.inBounds(item.x, item.y, item.z)) continue;
      grid.cells.set(grid.key(item.x, item.y, item.z), {
        blockId: item.blockId,
        fixed: item.fixed,
        doorHalf: item.doorHalf,
        doorAxis: item.doorAxis,
        doorOpen: item.doorOpen,
      });
    }
    return grid;
  }
}
