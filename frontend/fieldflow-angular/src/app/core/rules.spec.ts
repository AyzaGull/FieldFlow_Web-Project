import { startOfWeek, addDays, formatTime } from './utils/date-utils';
import { NEXT_STATUSES, isJobEditable, isJobFinished } from './models/jobs';
describe('Schedule and lifecycle', () => {
  it('uses Monday for Sunday dates', () => expect(startOfWeek('2027-01-03')).toBe('2026-12-28'));
  it('preserves a local day through leap years', () => expect(addDays('2028-02-28', 1)).toBe('2028-02-29'));
  it('distinguishes midnight and noon', () =>
    expect([formatTime('00:15'), formatTime('12:15')]).toEqual(['12:15 AM', '12:15 PM']));
  it('allows reassignment before starting', () => expect(NEXT_STATUSES.Assigned).toContain('Assigned'));
  it('locks the editor after start', () => expect(isJobEditable('Started')).toBe(false));
  it('leaves terminal states closed', () => {
    expect(isJobFinished('Failed')).toBe(true);
    expect([...NEXT_STATUSES.Failed, ...NEXT_STATUSES.Completed]).toEqual([]);
  });
});
