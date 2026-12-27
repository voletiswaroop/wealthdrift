import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { defaultBudgetForCategory, formatMoney } from '../utils/finance';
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
  onSave: (id: string, n: number) => void;
}) {
  const month = new Date().toISOString().slice(0, 7),
    expenses = transactions.filter((t) => t.type === 'expense' && t.date.startsWith(month)),
    items = categories
      .filter((c) => c.type === 'expense')
      .map((c) => {
        const spent =
            expenses.filter((t) => t.categoryId === c.id).reduce((n, t) => n + t.amount, 0) / 100,
          limit = budgets[c.id] ?? defaultBudgetForCategory(c.id, c.name);
        return { ...c, spent, limit, pct: limit ? (spent / limit) * 100 : 0 };
      }),
    over = items.filter((x) => x.pct >= 100);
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
                <span className="over-tag">OVER BUDGET · {Math.round(item.pct)}%</span>
              )}
              <div className="budget-card-amount">
                {formatMoney(item.spent)} <small>/</small>{' '}
                <input
                  aria-label={`${item.name} monthly limit`}
                  type="number"
                  min="0"
                  value={budgets[item.id] ?? item.limit}
                  onChange={(e) => onSave(item.id, Number(e.target.value))}
                />
              </div>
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
