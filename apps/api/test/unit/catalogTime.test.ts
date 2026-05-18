import { describe, it, expect } from 'vitest';
import { hhmm, isWithinWindow, isOpenNow } from '../../src/lib/catalogTime.js';

const d = (iso: string) => new Date(iso);

describe('hhmm', () => {
  it('formats local-UTC time as HH:MM', () => {
    expect(hhmm(d('2026-05-17T09:05:00Z'))).toBe('09:05');
    expect(hhmm(d('2026-05-17T23:59:00Z'))).toBe('23:59');
  });
});

describe('isWithinWindow', () => {
  it('null/null means always available', () => {
    expect(isWithinWindow(null, null, d('2026-05-17T03:00:00Z'))).toBe(true);
  });
  it('half-open interval [from, to)', () => {
    expect(isWithinWindow('08:00', '11:00', d('2026-05-17T08:00:00Z'))).toBe(true);
    expect(isWithinWindow('08:00', '11:00', d('2026-05-17T10:59:00Z'))).toBe(true);
    expect(isWithinWindow('08:00', '11:00', d('2026-05-17T11:00:00Z'))).toBe(false);
    expect(isWithinWindow('08:00', '11:00', d('2026-05-17T07:59:00Z'))).toBe(false);
  });
  it('a single bound set is treated as always (defensive)', () => {
    expect(isWithinWindow('08:00', null, d('2026-05-17T01:00:00Z'))).toBe(true);
  });
});

describe('isOpenNow (cap. 6.6)', () => {
  // 2026-05-17 is a Sunday -> ISO weekday 7
  const sundayHours = { '7': [{ open: '09:00', close: '13:00' }] };
  it('open when now is within a configured interval for that weekday', () => {
    expect(isOpenNow(sundayHours, null, d('2026-05-17T10:00:00Z'))).toBe(true);
  });
  it('closed outside the interval', () => {
    expect(isOpenNow(sundayHours, null, d('2026-05-17T14:00:00Z'))).toBe(false);
  });
  it('closed when the weekday is absent', () => {
    expect(isOpenNow({ '1': [{ open: '00:00', close: '23:59' }] }, null, d('2026-05-17T10:00:00Z'))).toBe(false);
  });
  it('closed while paused even if within hours', () => {
    expect(isOpenNow(sundayHours, d('2026-05-17T10:30:00Z').toISOString(), d('2026-05-17T10:00:00Z'))).toBe(false);
  });
  it('open again once the pause has expired', () => {
    expect(isOpenNow(sundayHours, d('2026-05-17T09:30:00Z').toISOString(), d('2026-05-17T10:00:00Z'))).toBe(true);
  });
});
