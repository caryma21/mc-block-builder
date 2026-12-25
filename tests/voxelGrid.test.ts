import { describe, it, expect } from 'vitest';
import { VoxelGrid } from '../src/core/voxelGrid';

function makeFlatGrid(size = 8, maxY = 10): VoxelGrid {
  const grid = new VoxelGrid(size, size, maxY);
  for (let x = 0; x < size; x++) {
    for (let z = 0; z < size; z++) {
      grid.setInitial(x, 0, z, 'grass', true);
    }
  }
  return grid;
}

describe('VoxelGrid', () => {
  it('rejects placing or removing on fixed y=0 baseplate and out-of-bounds coordinates', () => {
    const grid = makeFlatGrid(8, 10);
    expect(grid.remove(2, 0, 2)).toBe(false);
    expect(grid.get(2, 0, 2)?.blockId).toBe('grass');
    expect(grid.place(2, 0, 2, 'oak_planks')).toBe(false);
    expect(grid.place(-1, 1, 2, 'oak_planks')).toBe(false);
    expect(grid.place(8, 1, 2, 'oak_planks')).toBe(false);
    expect(grid.place(2, 11, 2, 'oak_planks')).toBe(false);
  });

  it('places oak_door atomically across y and y+1, auto-orients doorAxis, and rejects if y+1 is blocked or above maxY', () => {
    const grid = makeFlatGrid(8, 5);
    // Wall along Z -> door aligns along Z
    grid.place(3, 1, 2, 'oak_planks');
    grid.place(3, 1, 4, 'oak_planks');
    expect(grid.place(3, 1, 3, 'oak_door')).toBe(true);
    const bot = grid.get(3, 1, 3);
    const top = grid.get(3, 2, 3);
    expect(bot?.blockId).toBe('oak_door');
    expect(bot?.doorHalf).toBe('bottom');
    expect(bot?.doorAxis).toBe('z');
    expect(top?.blockId).toBe('oak_door');
    expect(top?.doorHalf).toBe('top');
    expect(top?.doorAxis).toBe('z');
    expect(grid.userBlockCount()).toBe(3); // 2 planks + 1 logical door

    // Blocked at y+1
    grid.place(5, 2, 5, 'cobblestone');
    expect(grid.place(5, 1, 5, 'oak_door')).toBe(false);
    expect(grid.get(5, 1, 5)).toBeUndefined();

    // Out of bounds at y = maxY
    expect(grid.place(1, 5, 1, 'oak_door')).toBe(false);
    expect(grid.get(1, 5, 1)).toBeUndefined();
  });

  it('removes both halves of oak_door when breaking top half, and restores both halves on undo', () => {
    const grid = makeFlatGrid(8, 10);
    expect(grid.place(4, 1, 4, 'oak_door')).toBe(true);
    expect(grid.remove(4, 2, 4)).toBe(true);
    expect(grid.get(4, 1, 4)).toBeUndefined();
    expect(grid.get(4, 2, 4)).toBeUndefined();

    expect(grid.undo()).toBe(true);
    expect(grid.get(4, 1, 4)?.doorHalf).toBe('bottom');
    expect(grid.get(4, 2, 4)?.doorHalf).toBe('top');
  });

  it('rejects placing above sliceY (including door top half) and filters entries(sliceY)', () => {
    const grid = makeFlatGrid(8, 10);
    grid.place(2, 1, 2, 'oak_planks');
    grid.place(2, 2, 2, 'oak_planks');
    grid.place(2, 3, 2, 'oak_planks');

    expect(grid.place(2, 4, 2, 'oak_planks', 3)).toBe(false);
    expect(grid.place(4, 3, 4, 'oak_door', 3)).toBe(false); // top half would be y=4 > sliceY=3
    expect(grid.place(4, 2, 4, 'oak_door', 3)).toBe(true); // y=2,3 <= 3

    const visible = grid.entries(2);
    expect(visible.every((e) => e.y <= 2)).toBe(true);
    expect(visible.some((e) => e.x === 2 && e.y === 3 && e.z === 2)).toBe(false);
  });

  it('undo and redo restore exact state and clear redo stack on new edit', () => {
    const grid = makeFlatGrid(8, 10);
    grid.place(1, 1, 1, 'brick');
    grid.place(1, 2, 1, 'glass');
    expect(grid.canUndo()).toBe(true);
    expect(grid.canRedo()).toBe(false);

    expect(grid.undo()).toBe(true);
    expect(grid.get(1, 2, 1)).toBeUndefined();
    expect(grid.canRedo()).toBe(true);

    expect(grid.redo()).toBe(true);
    expect(grid.get(1, 2, 1)?.blockId).toBe('glass');

    expect(grid.undo()).toBe(true);
    grid.place(2, 1, 2, 'torch');
    expect(grid.canRedo()).toBe(false);
  });

  it('serializes and deserializes grid including door halves and fixed flags', () => {
    const grid = makeFlatGrid(6, 10);
    grid.place(2, 1, 2, 'oak_door');
    grid.toggleDoor(2, 1, 2);
    grid.place(3, 1, 3, 'torch');

    const data = grid.serialize();
    const restored = VoxelGrid.deserialize(6, 6, data, 10);
    expect(restored.get(0, 0, 0)?.fixed).toBe(true);
    expect(restored.get(2, 1, 2)?.doorOpen).toBe(true);
    expect(restored.get(2, 2, 2)?.doorHalf).toBe('top');
    expect(restored.get(2, 2, 2)?.doorOpen).toBe(true);
    expect(restored.get(3, 1, 3)?.blockId).toBe('torch');
  });
});
