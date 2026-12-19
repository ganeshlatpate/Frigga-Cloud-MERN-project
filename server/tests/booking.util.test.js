const { validateSlot, overlaps, estimate } = require('../src/utils/booking');

const t = (iso) => new Date(iso);
const now = t('2030-01-01T09:00:00Z');

describe('validateSlot', () => {
  test('accepts a valid future slot', () => {
    expect(validateSlot(t('2030-01-01T10:00:00Z'), t('2030-01-01T11:00:00Z'), now)).toBeNull();
  });
  test('rejects end before start', () => {
    expect(validateSlot(t('2030-01-01T11:00:00Z'), t('2030-01-01T10:00:00Z'), now)).toMatch(/after start/);
  });
  test('rejects past start', () => {
    expect(validateSlot(t('2030-01-01T08:00:00Z'), t('2030-01-01T09:30:00Z'), now)).toMatch(/future/);
  });
  test('rejects too short and too long', () => {
    expect(validateSlot(t('2030-01-01T10:00:00Z'), t('2030-01-01T10:05:00Z'), now)).toMatch(/Minimum/);
    expect(validateSlot(t('2030-01-01T10:00:00Z'), t('2030-01-01T15:00:00Z'), now)).toMatch(/Maximum/);
  });
  test('rejects invalid dates', () => {
    expect(validateSlot(new Date('x'), t('2030-01-01T10:00:00Z'), now)).toMatch(/Invalid/);
  });
});

describe('overlaps', () => {
  const a = [t('2030-01-01T10:00:00Z'), t('2030-01-01T11:00:00Z')];
  test('detects partial and contained overlap', () => {
    expect(overlaps(...a, t('2030-01-01T10:30:00Z'), t('2030-01-01T11:30:00Z'))).toBe(true);
    expect(overlaps(...a, t('2030-01-01T10:15:00Z'), t('2030-01-01T10:45:00Z'))).toBe(true);
  });
  test('back-to-back slots do not overlap', () => {
    expect(overlaps(...a, t('2030-01-01T11:00:00Z'), t('2030-01-01T12:00:00Z'))).toBe(false);
    expect(overlaps(...a, t('2030-01-01T09:00:00Z'), t('2030-01-01T10:00:00Z'))).toBe(false);
  });
});

describe('estimate', () => {
  test('computes kWh and cost', () => {
    // 60 kW * 1h * 0.9 = 54 kWh; 54 * 18 = 972
    expect(estimate(60, 18, t('2030-01-01T10:00:00Z'), t('2030-01-01T11:00:00Z'))).toEqual({ kwh: 54, cost: 972 });
  });
});
