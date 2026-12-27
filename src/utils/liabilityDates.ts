const parseDateOnly = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new RangeError(`Invalid date-only value: ${value}`);

  const date = new Date(0);
  date.setUTCFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  date.setUTCHours(0, 0, 0, 0);
  if (
    date.getUTCFullYear() !== Number(match[1]) ||
    date.getUTCMonth() !== Number(match[2]) - 1 ||
    date.getUTCDate() !== Number(match[3])
  )
    throw new RangeError(`Invalid date-only value: ${value}`);
  return date;
};

const formatDateOnly = (date: Date) =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(
    date.getUTCDate(),
  ).padStart(2, '0')}`;

export const advanceLiabilityDueDate = (value: string) => {
  const date = parseDateOnly(value);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const targetYear = year + Math.floor(month / 12);
  const targetMonth = month % 12;
  const endOfTargetMonth = new Date(0);
  endOfTargetMonth.setUTCFullYear(targetYear, targetMonth + 1, 0);
  endOfTargetMonth.setUTCHours(0, 0, 0, 0);
  const lastDay = endOfTargetMonth.getUTCDate();
  date.setUTCFullYear(targetYear, targetMonth, Math.min(date.getUTCDate(), lastDay));
  return formatDateOnly(date);
};

export const formatLiabilityDate = (value: string) =>
  parseDateOnly(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  });

export const liabilityDaysFromToday = (value: string) => {
  const due = parseDateOnly(value).getTime();
  const now = new Date();
  const today = new Date(0);
  today.setUTCFullYear(now.getFullYear(), now.getMonth(), now.getDate());
  today.setUTCHours(0, 0, 0, 0);
  return Math.round((due - today.getTime()) / 86400000);
};

export const localDateOnlyToday = () => {
  const now = new Date();
  const date = new Date(0);
  date.setUTCFullYear(now.getFullYear(), now.getMonth(), now.getDate());
  date.setUTCHours(0, 0, 0, 0);
  return formatDateOnly(date);
};
