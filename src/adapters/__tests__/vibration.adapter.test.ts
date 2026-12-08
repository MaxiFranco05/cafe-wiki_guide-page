import { describe, it, expect, vi } from 'vitest';
import { createVibrationAdapter, VIBRATION_PATTERNS } from '../vibration.adapter';

describe('vibration.adapter (C-17 D-11)', () => {
  it('vibrates once with the short pattern on phase changes', () => {
    const vibrate = vi.fn(() => true);
    const adapter = createVibrationAdapter({ navigator: { vibrate } });
    adapter.pulse('phase_transition');
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(vibrate).toHaveBeenCalledWith(VIBRATION_PATTERNS.phase_transition);
    expect(VIBRATION_PATTERNS.phase_transition).toEqual([40]);
  });

  it('uses a distinct pattern when the brew completes', () => {
    const vibrate = vi.fn(() => true);
    createVibrationAdapter({ navigator: { vibrate } }).pulse('brew_completed');
    expect(vibrate).toHaveBeenCalledWith([80, 60, 80]);
  });

  it('does nothing while muted', () => {
    const vibrate = vi.fn(() => true);
    const adapter = createVibrationAdapter({ navigator: { vibrate }, initialMuted: true });
    adapter.pulse('phase_transition');
    adapter.setMuted(false);
    adapter.pulse('brew_completed');
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it('is a silent no-op without the Vibration API', () => {
    const adapter = createVibrationAdapter({ navigator: {} });
    expect(adapter.isSupported()).toBe(false);
    expect(() => adapter.pulse('phase_transition')).not.toThrow();
  });

  it('swallows errors thrown by the platform', () => {
    const adapter = createVibrationAdapter({
      navigator: {
        vibrate: () => {
          throw new Error('blocked');
        },
      },
    });
    expect(() => adapter.pulse('phase_transition')).not.toThrow();
  });
});
