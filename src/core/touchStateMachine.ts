export const TouchThresholds = {
  MOVE_PX: 10,
  HOLD_MS: 350,
} as const;

export type TouchPhase = 'idle' | 'pending_tap' | 'holding_preview' | 'orbiting' | 'pinching';

export type TouchAction =
  | { type: 'none' }
  | { type: 'preview'; x: number; y: number }
  | { type: 'commit'; x: number; y: number }
  | { type: 'cancel_preview' }
  | { type: 'orbit_start' }
  | { type: 'pinch_start' };

interface ActivePointer {
  id: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  downAt: number;
}

export class TouchStateMachine {
  private pointers = new Map<number, ActivePointer>();
  private phase: TouchPhase = 'idle';
  private primaryId: number | null = null;

  getPhase(): TouchPhase {
    return this.phase;
  }

  getActivePointers(): Array<{ id: number; x: number; y: number }> {
    return Array.from(this.pointers.values()).map((p) => ({ id: p.id, x: p.x, y: p.y }));
  }

  onPointerDown(id: number, x: number, y: number, nowMs: number): TouchAction {
    this.pointers.set(id, { id, startX: x, startY: y, x, y, downAt: nowMs });

    if (this.pointers.size === 1) {
      this.primaryId = id;
      this.phase = 'pending_tap';
      return { type: 'preview', x, y };
    }

    if (this.pointers.size >= 2) {
      this.phase = 'pinching';
      return { type: 'pinch_start' };
    }

    return { type: 'none' };
  }

  tick(nowMs: number): TouchAction {
    if (this.phase !== 'pending_tap' || this.primaryId === null) {
      return { type: 'none' };
    }
    const p = this.pointers.get(this.primaryId);
    if (!p) return { type: 'none' };
    if (nowMs - p.downAt >= TouchThresholds.HOLD_MS) {
      this.phase = 'holding_preview';
      return { type: 'preview', x: p.x, y: p.y };
    }
    return { type: 'none' };
  }

  onPointerMove(id: number, x: number, y: number, _nowMs: number): TouchAction {
    const p = this.pointers.get(id);
    if (!p) return { type: 'none' };
    p.x = x;
    p.y = y;

    if (this.phase === 'pinching' || this.phase === 'orbiting') {
      return { type: 'none' };
    }

    if (id === this.primaryId) {
      const dist = Math.hypot(x - p.startX, y - p.startY);
      if (dist > TouchThresholds.MOVE_PX) {
        const wasHolding = this.phase === 'holding_preview';
        this.phase = 'orbiting';
        return wasHolding ? { type: 'cancel_preview' } : { type: 'orbit_start' };
      }
    }

    return { type: 'none' };
  }

  onPointerUp(id: number, x: number, y: number, _nowMs: number): TouchAction {
    const p = this.pointers.get(id);
    this.pointers.delete(id);

    if (!p) {
      if (this.pointers.size === 0) {
        this.phase = 'idle';
        this.primaryId = null;
      }
      return { type: 'none' };
    }

    const prevPhase = this.phase;
    const wasPrimary = id === this.primaryId;

    if (this.pointers.size === 0) {
      this.phase = 'idle';
      this.primaryId = null;
    }

    if (wasPrimary && (prevPhase === 'pending_tap' || prevPhase === 'holding_preview')) {
      return { type: 'commit', x, y };
    }

    return { type: 'none' };
  }

  onPointerCancel(id: number): TouchAction {
    this.pointers.delete(id);
    const hadPreview = this.phase === 'pending_tap' || this.phase === 'holding_preview';
    if (this.pointers.size === 0) {
      this.phase = 'idle';
      this.primaryId = null;
    }
    return hadPreview ? { type: 'cancel_preview' } : { type: 'none' };
  }

  reset(): void {
    this.pointers.clear();
    this.phase = 'idle';
    this.primaryId = null;
  }
}
