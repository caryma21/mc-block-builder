import { describe, it, expect } from 'vitest';
import { computePlacementTarget, getTimeOfDayLighting } from '../src/render/sceneHelpers';
import { SoundEngine } from '../src/render/audio';

describe('render helpers and audio engine', () => {
  it('computePlacementTarget offsets along face normal and rejects targets above sliceY', () => {
    expect(computePlacementTarget({ x: 2, y: 1, z: 3 }, { x: 0, y: 1, z: 0 }, null)).toEqual({
      x: 2,
      y: 2,
      z: 3,
    });
    expect(computePlacementTarget({ x: 2, y: 2, z: 3 }, { x: 1, y: 0, z: 0 }, 2)).toEqual({
      x: 3,
      y: 2,
      z: 3,
    });
    // Roof cutaway active at sliceY = 2 -> placing on top of y=2 yields y=3 > sliceY -> null!
    expect(computePlacementTarget({ x: 2, y: 2, z: 3 }, { x: 0, y: 1, z: 0 }, 2)).toBeNull();
  });

  it('getTimeOfDayLighting returns distinct sky colors and brighter ambient in day than night', () => {
    const day = getTimeOfDayLighting('day');
    const dusk = getTimeOfDayLighting('dusk');
    const night = getTimeOfDayLighting('night');

    expect(day.skyHex).not.toBe(dusk.skyHex);
    expect(dusk.skyHex).not.toBe(night.skyHex);
    expect(day.ambientIntensity).toBeGreaterThan(night.ambientIntensity);
    expect(night.pointLightIntensity).toBeGreaterThan(day.pointLightIntensity);
  });

  it('SoundEngine handles headless / disabled environments without throwing', () => {
    const audio = new SoundEngine();
    expect(() => audio.unlock()).not.toThrow();
    expect(() => audio.play('place_wood')).not.toThrow();
    audio.setEnabled(false);
    expect(() => audio.play('firework')).not.toThrow();
  });
});
