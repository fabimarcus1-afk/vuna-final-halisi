import { describe, it, expect } from 'vitest';
import { dueReminders, localDateKey, type Reminder } from '@/lib/reminders';

const reminder = (id: string, due_date: string | null, completed = false): Reminder => ({ id, due_date, completed, name: 'Soin de la poule malade', notes: null });
describe('Home reminders', () => {
  it('shows today and overdue tasks, not future or undated tasks', () => {
    expect(dueReminders([reminder('today', '2026-11-16'), reminder('future', '2026-11-17'), reminder('late', '2026-11-15'), reminder('undated', null)], '2026-11-16').map(r => r.id)).toEqual(['late', 'today']);
  });
  it('excludes completed tasks', () => {
    expect(dueReminders([reminder('done', '2026-11-16', true)], '2026-11-16')).toEqual([]);
  });
  it('uses the farmer’s local calendar date', () => {
    expect(localDateKey(new Date(2026, 10, 16, 0, 5))).toBe('2026-11-16');
  });
});