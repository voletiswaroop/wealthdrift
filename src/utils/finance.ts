import type { Transaction } from '../types';
export const formatMoney = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
export const formatMonth = (month: string) =>
  new Date(month + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
export const monthTransactions = (transactions: Transaction[], month: string) =>
  transactions.filter((t) => t.date.startsWith(month));
export const budgetLimitToCents = (limit: number): number | undefined => {
  if (!Number.isFinite(limit) || limit < 0) return undefined;
  const cents = Math.round(limit * 100);
  return Number.isSafeInteger(cents) ? cents : undefined;
};
export const isValidBudgetLimitCents = (limit: number) =>
  Number.isSafeInteger(limit) && limit >= 0;
export const budgetUsagePercent = (spent: number, limit: number) => {
  if (!Number.isFinite(spent) || spent <= 0) return 0;
  if (limit === 0) return 100;
  if (!Number.isFinite(limit) || limit < 0) return 0;
  return (spent / limit) * 100;
};
const starterBudgetByName: Record<string, number> = {
  food: 5000,
  'food & dining': 5000,
  'dining & cafes': 5000,
  transport: 5000,
  shopping: 5000,
  housing: 25000,
  'home & rent': 25000,
  health: 5000,
  groceries: 10000,
  'personal care': 5000,
};
export const defaultBudgetForCategory = (id: string, name: string) =>
  starterBudgetByName[id.toLowerCase()] ?? starterBudgetByName[name.trim().toLowerCase()] ?? 5000;
