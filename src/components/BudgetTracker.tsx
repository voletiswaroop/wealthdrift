import { Pencil } from 'lucide-react';
import { formatMoney } from '../utils/finance';
import type { Category, Transaction } from '../types';
export default function BudgetTracker({
  categories,
  monthly,
  budgets,
  onSave,
}: {
  categories: Category[];
  monthly: Transaction[];
  budgets: Record<string, number>;
  onSave: (id: string, value: number) => void;
}) {
  return (
    <section className="panel budget-panel">
      <div className="panel-heading">
        <div>
          <h2>Monthly budgets</h2>
          <p>Keep your spending on track</p>
        </div>
        <span className="quiet-badge">
          {categories.filter((c) => c.type === 'expense').length} categories
        </span>
      </div>
      <div className="budget-grid">
        {categories
          .filter((c) => c.type === 'expense')
          .map((category, i) => {
            const spent =
                monthly
                  .filter((t) => t.categoryId === category.id && t.type === 'expense')
                  .reduce((a, t) => a + t.amount, 0) / 100,
              limit = budgets[category.id] ?? [500, 200, 300, 150, 150, 250][i % 6],
              pct = limit ? (spent / limit) * 100 : 0,
              color = pct >= 100 ? '#DC2626' : pct >= 80 ? '#D97706' : '#15643B';
            return (
              <div className="budget-row" key={category.id}>
                <div className="budget-title">
                  <span
                    className="cat-mark"
                    style={{
                      background: (category.color || color) + '18',
                      color: category.color || color,
                    }}
                  >
                    {category.icon}
                  </span>
                  <b>{category.name}</b>
                  <span className="budget-amount">
                    {formatMoney(spent)} <small>of</small>{' '}
                    <input
                      aria-label={`${category.name} budget`}
                      type="number"
                      min="0"
                      defaultValue={limit}
                      key={`${category.id}-${limit}`}
                      onBlur={(e) => onSave(category.id, Number(e.target.value))}
                    />
                  </span>
                  <Pencil size={13} className="edit-hint" />
                </div>
                <div className="progress">
                  <i style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
                </div>
                <div className="budget-foot">
                  <span>{Math.round(pct)}% used</span>
                  <span style={{ color: pct >= 100 ? '#DC2626' : '#94a3b8' }}>
                    {pct >= 100
                      ? 'Over budget'
                      : `${formatMoney(Math.max(0, limit - spent))} remaining`}
                  </span>
                </div>
              </div>
            );
          })}
      </div>
    </section>
  );
}
