import { useEffect, useRef, useState } from 'react';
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
  ) => void | Promise<void>;
}) {
  const form = useRef<HTMLFormElement>(null),
    [type, setType] = useState<TransactionType>(transaction?.type || 'expense'),
    [categoryId, setCategoryId] = useState(transaction?.categoryId || ''),
    [saveError, setSaveError] = useState('');
  const availableCategories = categories.filter(
    (category) => category.type === type && !category.isArchived,
  );
  useEffect(() => {
    if (!categories.length) return;
    if (!availableCategories.some((category) => category.id === categoryId))
      setCategoryId(availableCategories[0]?.id || '');
  }, [availableCategories, categories.length, categoryId]);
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
        onSubmit={async (e) => {
          e.preventDefault();
          setSaveError('');
          const data = new FormData(e.currentTarget),
            amountInput = e.currentTarget.elements.namedItem('amount') as HTMLInputElement,
            descriptionInput = e.currentTarget.elements.namedItem(
              'description',
            ) as HTMLInputElement,
            rawAmount = amountInput.value.trim(),
            amountParts = rawAmount.match(/^(\d+)(?:\.(\d{1,2}))?$/),
            description = descriptionInput.value.trim();
          descriptionInput.setCustomValidity(description ? '' : 'Enter a description.');
          if (!description) {
            descriptionInput.reportValidity();
            return;
          }
          if (!amountParts) {
            amountInput.setCustomValidity(
              'Enter an amount greater than zero with no more than 2 decimal places.',
            );
            amountInput.reportValidity();
            return;
          }
          const minorUnits =
            BigInt(amountParts[1]) * 100n + BigInt((amountParts[2] || '').padEnd(2, '0'));
          if (minorUnits <= 0n || minorUnits > BigInt(Number.MAX_SAFE_INTEGER)) {
            amountInput.setCustomValidity(
              minorUnits <= 0n
                ? 'Enter an amount greater than zero.'
                : 'This amount is too large to store safely.',
            );
            amountInput.reportValidity();
            return;
          }
          amountInput.setCustomValidity('');
          if (!availableCategories.some((category) => category.id === categoryId)) {
            setSaveError('Choose an active category matching the transaction type.');
            return;
          }
          try {
            await onSave(
              {
                id: transaction?.id || crypto.randomUUID(),
                type,
                amount: Number(minorUnits),
                categoryId,
                date: String(data.get('date')),
                merchantRaw: description,
              },
              transaction || undefined,
            );
            onClose();
          } catch (error) {
            setSaveError(error instanceof Error ? error.message : 'Unable to save transaction.');
          }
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
              checked={type === 'expense'}
              onChange={() => {
                setType('expense');
                setCategoryId('');
              }}
            />{' '}
            Expense
          </label>
          <label>
            <input
              name="type"
              type="radio"
              value="income"
              checked={type === 'income'}
              onChange={() => {
                setType('income');
                setCategoryId('');
              }}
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
              onInput={(e) => e.currentTarget.setCustomValidity('')}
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
            onInput={(e) => e.currentTarget.setCustomValidity('')}
          />
        </label>
        <label className="field">
          <span>Category</span>
          <select
            name="category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            {availableCategories.map((c) => (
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
        {saveError && (
          <p role="alert" style={{ color: '#dc2626', fontSize: 12, margin: '0 0 12px' }}>
            {saveError}
          </p>
        )}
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
