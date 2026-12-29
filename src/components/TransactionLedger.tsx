import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { formatMonth, formatMoney } from '../utils/finance';
import type { Category, Transaction } from '../types';
type Props = {
  monthly: Transaction[];
  allTransactions: Transaction[];
  categories: Category[];
  month: string;
  onEdit: (t: Transaction) => void;
  onDelete: (id: string) => void;
};
const displayDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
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
export default function TransactionLedger({
  monthly,
  allTransactions,
  categories,
  month,
  onEdit,
  onDelete,
}: Props) {
  const [searchParams] = useSearchParams(),
    [query, setQuery] = useState(''),
    [type, setType] = useState<'expense' | 'income' | 'recurring'>('expense'),
    [category, setCategory] = useState(searchParams.get('category') || 'All');
  const recurringCategoryIds = useMemo(
    () =>
      new Set(
        allTransactions
          .filter((transaction) => transaction.isRecurring)
          .map((transaction) => transaction.categoryId),
      ),
    [allTransactions],
  );
  const categoryOptions = useMemo(
    () =>
      categories.filter((c) =>
        type === 'recurring' ? recurringCategoryIds.has(c.id) : c.type === type,
      ),
    [categories, recurringCategoryIds, type],
  );
  useEffect(() => {
    if (
      categories.length &&
      category !== 'All' &&
      !categoryOptions.some((c) => c.id === category)
    )
      setCategory('All');
  }, [category, categoryOptions]);
  const rows = useMemo(
    () =>
      (type === 'recurring' ? allTransactions : monthly)
        .filter((t) => (type === 'recurring' ? t.isRecurring === true : t.type === type))
        .filter((t) => category === 'All' || t.categoryId === category)
        .filter((t) =>
          (t.merchantRaw + ' ' + (categories.find((c) => c.id === t.categoryId)?.name || ''))
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .sort((a, b) =>
          type === 'recurring'
            ? (a.recurrenceNextDate || a.date).localeCompare(b.recurrenceNextDate || b.date)
            : b.date.localeCompare(a.date) || b.timestamp - a.timestamp,
        ),
    [allTransactions, monthly, type, category, query, categories],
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
        <button
          role="tab"
          aria-selected={type === 'recurring'}
          className={type === 'recurring' ? 'active' : ''}
          onClick={() => {
            if (type !== 'recurring') {
              setType('recurring');
              setCategory('All');
            }
          }}
        >
          Recurring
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
                      {type === 'recurring' && (
                        <span className="recurring-type-label">
                          {t.type === 'income' ? 'Income' : 'Expense'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="date-cell">
                    {type === 'recurring' ? 'Next: ' : ''}
                    {displayDate(
                      type === 'recurring' && t.recurrenceNextDate ? t.recurrenceNextDate : t.date,
                    )}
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
                    No{' '}
                    {type === 'recurring'
                      ? 'recurring schedules'
                      : type === 'income'
                        ? 'income'
                        : 'expenses'}{' '}
                    for{' '}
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
                  {type === 'recurring' && (
                    <span className="recurring-type-label">
                      {t.type === 'income' ? 'Income' : 'Expense'}
                    </span>
                  )}
                  <span>
                    {type === 'recurring' ? 'Next: ' : ''}
                    {displayDate(
                      type === 'recurring' && t.recurrenceNextDate ? t.recurrenceNextDate : t.date,
                    )}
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
              No{' '}
              {type === 'recurring'
                ? 'recurring schedules'
                : type === 'income'
                  ? 'income'
                  : 'expenses'}{' '}
              for{' '}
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
