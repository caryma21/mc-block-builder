import { describe, it, expect } from 'vitest';
import { TouchStateMachine } from '../src/core/touchStateMachine';

describe('TouchStateMachine', () => {
  it('quick tap (<10px, <350ms) emits preview on down and commit on up', () => {
    const sm = new TouchStateMachine();
    expect(sm.onPointerDown(1, 100, 100, 0)).toEqual({ type: 'preview', x: 100, y: 100 });
    expect(sm.getPhase()).toBe('pending_tap');
    expect(sm.onPointerMove(1, 104, 105, 80)).toEqual({ type: 'none' });
    expect(sm.onPointerUp(1, 104, 105, 120)).toEqual({ type: 'commit', x: 104, y: 105 });
    expect(sm.getPhase()).toBe('idle');
  });

  it('dragging >10px cancels preview, enters orbiting, and emits none on up', () => {
    const sm = new TouchStateMachine();
    sm.onPointerDown(1, 100, 100, 0);
    expect(sm.onPointerMove(1, 115, 100, 50)).toEqual({ type: 'orbit_start' });
    expect(sm.getPhase()).toBe('orbiting');
    expect(sm.onPointerUp(1, 150, 110, 200)).toEqual({ type: 'none' });
    expect(sm.getPhase()).toBe('idle');
  });

  it('stationary hold >=350ms stays in holding_preview; release in place commits, drag cancels', () => {
    const sm = new TouchStateMachine();
    sm.onPointerDown(1, 200, 200, 1000);
    expect(sm.tick(1360)).toEqual({ type: 'preview', x: 200, y: 200 });
    expect(sm.getPhase()).toBe('holding_preview');
    expect(sm.onPointerUp(1, 202, 201, 1500)).toEqual({ type: 'commit', x: 202, y: 201 });

    // Hold then drag cancels
    sm.onPointerDown(2, 200, 200, 2000);
    sm.tick(2400);
    expect(sm.getPhase()).toBe('holding_preview');
    expect(sm.onPointerMove(2, 220, 200, 2450)).toEqual({ type: 'cancel_preview' });
    expect(sm.getPhase()).toBe('orbiting');
    expect(sm.onPointerUp(2, 220, 200, 2500)).toEqual({ type: 'none' });
  });

  it('second pointer landing mid-tap enters pinching and prevents phantom commit when fingers lift', () => {
    const sm = new TouchStateMachine();
    sm.onPointerDown(1, 100, 100, 0);
    expect(sm.onPointerDown(2, 200, 200, 40)).toEqual({ type: 'pinch_start' });
    expect(sm.getPhase()).toBe('pinching');
    expect(sm.onPointerUp(2, 200, 200, 100)).toEqual({ type: 'none' });
    expect(sm.onPointerUp(1, 100, 100, 120)).toEqual({ type: 'none' });
    expect(sm.getPhase()).toBe('idle');
  });
});
