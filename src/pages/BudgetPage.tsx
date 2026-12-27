import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import {
  budgetLimitToCents,
  budgetUsagePercent,
  defaultBudgetForCategory,
  formatMoney,
} from '../utils/finance';
import type { Category, Transaction } from '../types';
export default function BudgetPage({
  categories,
  transactions,
  budgets,
  onSave,
}: {
  categories: Category[];
  transactions: Transaction[];
  budgets: Record<string, number>;
  onSave: (id: string, n: number) => void | Promise<void>;
}) {
  const [limitDrafts, setLimitDrafts] = useState<Record<string, string>>({});
  const [limitErrors, setLimitErrors] = useState<Record<string, string>>({});

  const month = new Date().toISOString().slice(0, 7),
    expenses = transactions.filter((t) => t.type === 'expense' && t.date.startsWith(month)),
    items = categories
      .filter((c) => c.type === 'expense' && !c.isArchived)
      .map((c) => {
        const spent =
            expenses.filter((t) => t.categoryId === c.id).reduce((n, t) => n + t.amount, 0) / 100,
          limit = budgets[c.id] ?? defaultBudgetForCategory(c.id, c.name);
        return { ...c, spent, limit, pct: budgetUsagePercent(spent, limit) };
      }),
    over = items.filter((x) => x.pct >= 100);
  const saveLimit = async (categoryId: string) => {
    const rawValue = limitDrafts[categoryId];
    if (rawValue === undefined) return;
    const normalizedValue = rawValue.trim(),
      value = Number(normalizedValue);
    if (!/^\d+(?:\.\d{1,2})?$/.test(normalizedValue) || budgetLimitToCents(value) === undefined) {
      setLimitErrors((current) => ({
        ...current,
        [categoryId]: 'Enter zero or a non-negative amount with at most two decimal places.',
      }));
      return;
    }

    try {
      await onSave(categoryId, value);
      setLimitDrafts((current) => {
        const next = { ...current };
        delete next[categoryId];
        return next;
      });
      setLimitErrors((current) => {
        const next = { ...current };
        delete next[categoryId];
        return next;
      });
    } catch (error) {
      setLimitErrors((current) => ({
        ...current,
        [categoryId]: error instanceof Error ? error.message : 'Unable to save this budget.',
      }));
    }
  };
  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">PLAN WITH CONFIDENCE</span>
          <h1>Budgets</h1>
          <p>Your monthly category limits and current pace.</p>
        </div>
        <span className="quiet-badge">
          {new Date(month + '-01T00:00:00').toLocaleDateString('en-IN', {
            month: 'long',
            year: 'numeric',
          })}
        </span>
      </div>
      {over.length > 0 && (
        <div className="alert-banner">
          <TriangleAlert />
          <div>
            <b>
              {over.length} budget{over.length > 1 ? 's' : ''} exceeded
            </b>
            <span>Review recent spending and adjust your monthly plan.</span>
          </div>
        </div>
      )}
      <div className="budget-grid budget-page-grid">
        {items.map((item) => {
          const color = item.pct >= 100 ? '#dc2626' : item.pct >= 80 ? '#d97706' : '#15643b';
          return (
            <article className={`budget-card ${item.pct >= 100 ? 'exceeded' : ''}`} key={item.id}>
              <div className="budget-card-head">
                <span className="cat-mark" style={{ color, background: color + '16' }}>
                  {item.icon}
                </span>
                <b>{item.name}</b>
                <span className="usage" style={{ color }}>
                  {Math.round(item.pct)}%
                </span>
              </div>
              {item.pct >= 100 && (
                <span className="over-tag">
                  {item.limit === 0
                    ? 'OVER BUDGET · ₹0 LIMIT'
                    : `OVER BUDGET · ${Math.round(item.pct)}%`}
                </span>
              )}
              <div className="budget-card-amount">
                {formatMoney(item.spent)} <small>/</small>{' '}
                <input
                  aria-label={`${item.name} monthly limit`}
                  type="number"
                  min="0"
                  step="0.01"
                  value={limitDrafts[item.id] ?? String(budgets[item.id] ?? item.limit)}
                  aria-invalid={Boolean(limitErrors[item.id])}
                  aria-describedby={limitErrors[item.id] ? `budget-error-${item.id}` : undefined}
                  onChange={(event) => {
                    setLimitDrafts((current) => ({
                      ...current,
                      [item.id]: event.target.value,
                    }));
                    setLimitErrors((current) => {
                      const next = { ...current };
                      delete next[item.id];
                      return next;
                    });
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.currentTarget.blur();
                  }}
                  onBlur={() => void saveLimit(item.id)}
                />
              </div>
              {limitErrors[item.id] && (
                <span id={`budget-error-${item.id}`} className="budget-limit-error" role="alert">
                  {limitErrors[item.id]}
                </span>
              )}
              <div className="progress">
                <i style={{ width: `${Math.min(item.pct, 100)}%`, background: color }} />
              </div>
              <span className="muted">
                {item.pct >= 100
                  ? `${formatMoney(item.spent - item.limit)} over limit`
                  : formatMoney(item.limit - item.spent) + ' remaining'}
              </span>
            </article>
          );
        })}
      </div>
    </>
  );
}
