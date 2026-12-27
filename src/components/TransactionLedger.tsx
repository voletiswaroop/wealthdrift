import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { formatMonth, formatMoney } from '../utils/finance';
import type { Category, Transaction } from '../types';
type Props = {
  monthly: Transaction[];
  categories: Category[];
  month: string;
  onEdit: (t: Transaction) => void;
  onDelete: (id: string) => void;
};
function Actions({
  transaction,
  onEdit,
  onDelete,
}: {
  transaction: Transaction;
  onEdit: (t: Transaction) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="transaction-actions">
      <button
        aria-label={`Edit ${transaction.merchantRaw}`}
        onClick={(e) => {
          e.stopPropagation();
          onEdit(transaction);
        }}
      >
        <Pencil size={14} />
      </button>
      <button
        aria-label={`Delete ${transaction.merchantRaw}`}
        onClick={(e) => {
          e.stopPropagation();
          if (window.confirm(`Delete "${transaction.merchantRaw}"? This cannot be undone.`))
            onDelete(transaction.id);
        }}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}
export default function TransactionLedger({ monthly, categories, month, onEdit, onDelete }: Props) {
  const [searchParams] = useSearchParams(),
    [query, setQuery] = useState(''),
    [type, setType] = useState<'expense' | 'income'>('expense'),
    [category, setCategory] = useState(searchParams.get('category') || 'All');
  const categoryOptions = categories.filter((c) => c.type === type);
  useEffect(() => {
    if (
      categories.length &&
      category !== 'All' &&
      !categories.some((c) => c.id === category && c.type === type)
    )
      setCategory('All');
  }, [category, categories, type]);
  const rows = useMemo(
    () =>
      monthly
        .filter((t) => (type === 'expense' ? t.type !== 'income' : t.type === 'income'))
        .filter((t) => category === 'All' || t.categoryId === category)
        .filter((t) =>
          (t.merchantRaw + ' ' + (categories.find((c) => c.id === t.categoryId)?.name || ''))
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .sort((a, b) => b.date.localeCompare(a.date) || b.timestamp - a.timestamp),
    [monthly, type, category, query, categories],
  );
  return (
    <section className="panel ledger">
      <div className="panel-heading ledger-heading">
        <div>
          <h2>Transactions</h2>
          <p>Your activity for {formatMonth(month)}</p>
        </div>
        <span className="quiet-badge">{rows.length} transactions</span>
      </div>
      <div className="transaction-type-tabs" role="tablist" aria-label="Transaction type">
        <button
          role="tab"
          aria-selected={type === 'expense'}
          className={type === 'expense' ? 'active' : ''}
          onClick={() => {
            if (type !== 'expense') {
              setType('expense');
              setCategory('All');
            }
          }}
        >
          Expenses
        </button>
        <button
          role="tab"
          aria-selected={type === 'income'}
          className={type === 'income' ? 'active' : ''}
          onClick={() => {
            if (type !== 'income') {
              setType('income');
              setCategory('All');
            }
          }}
        >
          Income
        </button>
      </div>
      <div className="filters">
        <label className="search">
          <Search size={17} />
          <input
            aria-label="Search transactions"
            placeholder="Search transactions..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="All">All categories</option>
          {categoryOptions.map((c) => (
            <option value={c.id} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="table-scroll">
        <table className="transaction-table">
          <thead>
            <tr>
              <th>CATEGORY</th>
              <th>DESCRIPTION</th>
              <th>DATE</th>
              <th>AMOUNT</th>
              <th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const c = categories.find((x) => x.id === t.categoryId);
              return (
                <tr
                  key={t.id}
                  className="clickable-transaction"
                  tabIndex={0}
                  aria-label={`Edit transaction ${t.merchantRaw}`}
                  onClick={() => onEdit(t)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onEdit(t);
                    }
                  }}
                >
                  <td>
                    <div className="ledger-category">
                      <span
                        className="ledger-category-icon"
                        style={{ color: c?.color, background: (c?.color || '#64748b') + '18' }}
                      >
                        {c?.icon || '◈'}
                      </span>
                      <span className="ledger-category-name">{c?.name || 'Other'}</span>
                    </div>
                  </td>
                  <td>
                    <div className="ledger-description">
                      <b>{t.merchantRaw}</b>
                    </div>
                  </td>
                  <td className="date-cell">
                    {new Date(t.date + 'T00:00:00').toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className={`amount ${t.type === 'income' ? 'positive' : ''}`}>
                    {t.type === 'income' ? '+' : '−'}
                    {formatMoney(t.amount / 100)}
                  </td>
                  <td>
                    <Actions transaction={t} onEdit={onEdit} onDelete={onDelete} />
                  </td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td colSpan={5} className="empty">
                  <div>
                    No {type === 'income' ? 'income' : 'expenses'} for{' '}
                    {category === 'All'
                      ? 'any category'
                      : categories.find((c) => c.id === category)?.name || 'this category'}
                  </div>
                  <span>Try another search or select a different category.</span>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="transaction-cards">
        {rows.length ? (
          rows.map((t) => {
            const c = categories.find((x) => x.id === t.categoryId);
            return (
              <article
                className="transaction-card"
                key={t.id}
                role="button"
                tabIndex={0}
                aria-label={`Edit transaction ${t.merchantRaw}`}
                onClick={() => onEdit(t)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onEdit(t);
                  }
                }}
              >
                <div className="transaction-card-category">
                  <span
                    className="ledger-category-icon"
                    style={{ color: c?.color, background: (c?.color || '#64748b') + '18' }}
                  >
                    {c?.icon || '◈'}
                  </span>
                  <b>{c?.name || 'Other'}</b>
                </div>
                <div className="transaction-card-detail">
                  <b>{t.merchantRaw}</b>
                  <span>
                    {new Date(t.date + 'T00:00:00').toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="transaction-card-amount">
                  <b className={`amount ${t.type === 'income' ? 'positive' : ''}`}>
                    {t.type === 'income' ? '+' : '−'}
                    {formatMoney(t.amount / 100)}
                  </b>
                </div>
                <div className="transaction-card-actions">
                  <Actions transaction={t} onEdit={onEdit} onDelete={onDelete} />
                </div>
              </article>
            );
          })
        ) : (
          <div className="empty transaction-empty">
            <div>
              No {type === 'income' ? 'income' : 'expenses'} for{' '}
              {category === 'All'
                ? 'any category'
                : categories.find((c) => c.id === category)?.name || 'this category'}
            </div>
            <span>Try another search or select a different category.</span>
          </div>
        )}
      </div>
    </section>
  );
}
