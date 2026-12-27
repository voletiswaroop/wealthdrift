import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { Category, Transaction, TransactionType } from '../types';
export default function TransactionFormModal({
  transaction,
  categories,
  onClose,
  onSave,
}: {
  transaction: Transaction | null;
  categories: Category[];
  onClose: () => void;
  onSave: (
    value: {
      id: string;
      type: TransactionType;
      amount: number;
      categoryId: string;
      date: string;
      merchantRaw: string;
    },
    previous?: Transaction,
  ) => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        className="modal"
        ref={form}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          onSave(
            {
              id: transaction?.id || crypto.randomUUID(),
              type: d.get('type') as TransactionType,
              amount: Math.round(Number(d.get('amount')) * 100),
              categoryId: String(d.get('category')),
              date: String(d.get('date')),
              merchantRaw: String(d.get('description')).trim(),
            },
            transaction || undefined,
          );
        }}
      >
        <div className="modal-head">
          <div>
            <h2>{transaction ? 'Edit transaction' : 'Add transaction'}</h2>
            <p>Record money in or money out.</p>
          </div>
          <button type="button" className="close" aria-label="Close" onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="toggle">
          <label>
            <input
              name="type"
              type="radio"
              value="expense"
              defaultChecked={!transaction || transaction.type === 'expense'}
            />{' '}
            Expense
          </label>
          <label>
            <input
              name="type"
              type="radio"
              value="income"
              defaultChecked={transaction?.type === 'income'}
            />{' '}
            Income
          </label>
        </div>
        <label className="field">
          <span>Amount</span>
          <div className="amount-input">
            <span>₹</span>
            <input
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              defaultValue={transaction ? transaction.amount / 100 : ''}
              required
              autoFocus
            />
          </div>
        </label>
        <label className="field">
          <span>Description</span>
          <input
            name="description"
            placeholder="e.g. Groceries, monthly salary"
            defaultValue={transaction?.merchantRaw || ''}
            required
          />
        </label>
        <label className="field">
          <span>Category</span>
          <select name="category" defaultValue={transaction?.categoryId || 'food'}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon}　{c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Date</span>
          <input
            name="date"
            type="date"
            defaultValue={transaction?.date || new Date().toISOString().slice(0, 10)}
            required
          />
        </label>
        <div className="modal-actions">
          <button type="button" className="cancel" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" type="submit">
            {transaction ? 'Save changes' : 'Save transaction'}
          </button>
        </div>
      </form>
    </div>
  );
}
