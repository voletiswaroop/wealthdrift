import type { IDBPDatabase } from 'idb';
import type { Schema, Tx } from '../db';

export const localDateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const nextMonthlyDate = (dateKey: string, anchorDate = dateKey) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  const anchorDay = Number(anchorDate.split('-')[2]);
  if (!year || !month || !day || !anchorDay) throw new Error('A valid recurrence date is required.');
  const nextYear = year + Math.floor(month / 12);
  const nextMonth = month % 12 + 1;
  const finalDay = new Date(nextYear, nextMonth, 0).getDate();
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(Math.min(anchorDay, finalDay)).padStart(2, '0')}`;
};

export async function createDueRecurringTransactions(db: IDBPDatabase<Schema>, today = localDateKey()) {
  const tx = db.transaction('transactions', 'readwrite');
  const store = tx.objectStore('transactions');
  const rows = (await store.getAll()) as Tx[];
  let generated = 0;

  for (const template of rows.filter((row) => row.isRecurring)) {
    let nextDate = template.recurrenceNextDate || nextMonthlyDate(template.date);
    if (nextDate > today) continue;

    while (nextDate <= today && (!template.recurrenceEndDate || nextDate <= template.recurrenceEndDate)) {
      const occurrenceId = `recurring_${template.id}_${nextDate}`;
      if (!(await store.get(occurrenceId))) {
        const {
          recurrenceNextDate: _nextDate,
          recurrenceEndDate: _endDate,
          ...occurrence
        } = template;
        await store.put({
          ...occurrence,
          id: occurrenceId,
          date: nextDate,
          timestamp: new Date(`${nextDate}T00:00:00`).getTime(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
          isRecurring: false,
          recurringFromId: template.id,
        });
        generated += 1;
      }
      nextDate = nextMonthlyDate(nextDate, template.date);
    }

    const stillActive = !template.recurrenceEndDate || nextDate <= template.recurrenceEndDate;
    await store.put({
      ...template,
      isRecurring: stillActive,
      recurrenceNextDate: stillActive ? nextDate : undefined,
      recurrenceEndDate: stillActive ? template.recurrenceEndDate : undefined,
      updatedAt: Date.now(),
    });
  }

  await tx.done;
  return generated;
}
