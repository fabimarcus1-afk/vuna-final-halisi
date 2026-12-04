export type Reminder = { id: string; name: string; notes: string | null; due_date: string | null; completed: boolean | null };

export function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function dueReminders(rows: Reminder[], today: string): Reminder[] {
  return rows.filter(row => !row.completed && row.due_date !== null && row.due_date <= today)
    .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? '') || a.id.localeCompare(b.id));
}