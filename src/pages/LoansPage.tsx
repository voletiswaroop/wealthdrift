import { useMemo, useState, type FormEvent } from 'react';
import { Banknote, Check, CreditCard, Pencil, Plus, Trash2, X } from 'lucide-react';
import { dbPromise, userId } from '../db';
import type { Liability } from '../hooks/useFinanceData';
import { formatMoney } from '../utils/finance';
import {
  advanceLiabilityDueDate,
  formatLiabilityDate,
  liabilityDaysFromToday,
  localDateOnlyToday,
} from '../utils/liabilityDates';

export default function LoansPage({
  liabilities,
  onRefresh,
}: {
  liabilities: Liability[];
  onRefresh: () => Promise<void>;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingLiability, setEditingLiability] = useState<Liability | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<Liability | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [kind, setKind] = useState<'credit_card' | 'loan'>('credit_card');
  const [error, setError] = useState('');
  const cards = liabilities.filter((item) => item.kind === 'credit_card');
  const loans = liabilities.filter((item) => item.kind === 'loan');
  const total = liabilities.reduce((sum, item) => sum + item.currentBalance, 0);
  const cardBalance = cards.reduce((sum, item) => sum + item.currentBalance, 0);
  const cardLimit = cards.reduce((sum, item) => sum + item.creditLimit, 0);
  const utilization = cardLimit > 0 ? (cardBalance / cardLimit) * 100 : 0;
  const nearestDue = useMemo(
    () => [...liabilities].sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate))[0],
    [liabilities],
  );
  const dueSoon = nearestDue
    ? liabilityDaysFromToday(nearestDue.nextDueDate) <= 2 &&
      liabilityDaysFromToday(nearestDue.nextDueDate) >= 0
    : false;

  const saveLiability = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const balance = Math.round(Number(data.get('balance')) * 100);
    const limit = Math.round(Number(data.get('limit') || 0) * 100);
    const emi = Math.round(Number(data.get('emi') || 0) * 100);
    const last4 = String(data.get('last4') || '')
      .replace(/\D/g, '')
      .slice(-4);
    if (kind === 'credit_card' && limit <= 0) {
      setError('Enter a credit limit for this card.');
      return;
    }
    const row: Liability = {
      id: editingLiability?.id || crypto.randomUUID(),
      userId,
      kind,
      name: String(data.get('name')).trim(),
      institution: String(data.get('institution')).trim(),
      last4,
      currentBalance: balance,
      creditLimit: limit,
      emiAmount: emi,
      nextDueDate: String(data.get('dueDate')),
      autopayEnabled: data.get('autopay') === 'on',
    };
    await (await dbPromise).put('liabilities', row);
    setError('');
    setShowAdd(false);
    setEditingLiability(null);
    await onRefresh();
  };

  const deleteLiability = async (liability: Liability) => {
    const name = `${liability.institution} ${liability.name}`.trim();
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    await (await dbPromise).delete('liabilities', liability.id);
    await onRefresh();
  };

  const openEdit = (liability: Liability) => {
    setError('');
    setKind(liability.kind);
    setEditingLiability(liability);
    setShowAdd(true);
  };

  const savePayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!paymentTarget) return;
    const paid = Math.round(Number(paymentAmount) * 100);
    if (!Number.isFinite(paid) || paid <= 0) return;
    await (
      await dbPromise
    ).put('liabilities', {
      ...paymentTarget,
      currentBalance: Math.max(0, paymentTarget.currentBalance - paid),
      nextDueDate: advanceLiabilityDueDate(paymentTarget.nextDueDate),
    });
    setPaymentTarget(null);
    setPaymentAmount('');
    await onRefresh();
  };

  const toggleAutopay = async (liability: Liability) => {
    await (
      await dbPromise
    ).put('liabilities', { ...liability, autopayEnabled: !liability.autopayEnabled });
    await onRefresh();
  };

  return (
    <section className="loans-page">
      <div className="loans-heading">
        <div>
          <span className="eyebrow">PAYMENTS AT A GLANCE</span>
          <h1>Loans &amp; Credit Cards</h1>
          <p>Balances, limits, and upcoming payment dates.</p>
        </div>
        <button
          className="loans-add"
          onClick={() => {
            setEditingLiability(null);
            setKind('credit_card');
            setError('');
            setShowAdd(true);
          }}
        >
          <Plus size={17} /> Add
        </button>
      </div>
      <article className="liability-summary">
        <span className="liability-summary-label">TOTAL LIABILITIES</span>
        <strong>{formatMoney(total / 100)}</strong>
        <div className="liability-summary-pills">
          {cards.length > 0 && (
            <span className="utilization-pill">Credit utilization: {utilization.toFixed(1)}%</span>
          )}
          {nearestDue && (
            <span className={`next-due-pill ${dueSoon ? 'soon' : ''}`}>
              {dueSoon ? '⚠ ' : ''}Next due: {formatLiabilityDate(nearestDue.nextDueDate)}
              {dueSoon ? ' (48h)' : ''}
            </span>
          )}
        </div>
      </article>

      {cards.length > 0 && (
        <section className="liability-group">
          <h2>Credit Cards</h2>
          <div className="liability-list">
            {cards.map((card) => {
              const used =
                card.creditLimit > 0 ? (card.currentBalance / card.creditLimit) * 100 : 0;
              const soon =
                liabilityDaysFromToday(card.nextDueDate) >= 0 &&
                liabilityDaysFromToday(card.nextDueDate) <= 2;
              return (
                <article className="liability-card" key={card.id}>
                  <div className="liability-card-main">
                    <div className="liability-card-heading">
                      <span className="liability-icon">
                        <CreditCard size={19} />
                      </span>
                      <h3>
                        {card.institution} {card.name} {card.last4 && <small>··{card.last4}</small>}
                      </h3>
                      <span className={`liability-due ${soon ? 'soon' : ''}`}>
                        Due: {formatLiabilityDate(card.nextDueDate)}
                      </span>
                    </div>
                    <div className="liability-balance-line">
                      <span>Balance</span>
                      <strong>
                        {formatMoney(card.currentBalance / 100)}{' '}
                        <small>/ {formatMoney(card.creditLimit / 100)} Limit</small>
                      </strong>
                    </div>
                    <div className="liability-utilization">
                      <div className="liability-track">
                        <i style={{ width: `${Math.min(used, 100)}%` }} />
                      </div>
                      <span>{used.toFixed(1)}% Utilized</span>
                    </div>
                  </div>
                  <div className="liability-card-actions">
                    <button
                      className="log-payment"
                      onClick={() => {
                        setPaymentTarget(card);
                        setPaymentAmount('');
                      }}
                    >
                      Log Payment
                    </button>
                    <button
                      className="autopay-toggle"
                      aria-pressed={card.autopayEnabled}
                      onClick={() => void toggleAutopay(card)}
                    >
                      <span>Autopay: {card.autopayEnabled ? 'ON' : 'OFF'}</span>
                      <i className={card.autopayEnabled ? 'on' : ''}>
                        <b />
                      </i>
                    </button>
                    <div className="liability-record-actions">
                      <button
                        aria-label={`Edit ${card.name}`}
                        title="Edit card"
                        onClick={() => openEdit(card)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        aria-label={`Delete ${card.name}`}
                        title="Delete card"
                        onClick={() => void deleteLiability(card)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {loans.length > 0 && (
        <section className="liability-group">
          <h2>Installment Loans</h2>
          <div className="liability-list">
            {loans.map((loan) => (
              <article className="liability-card loan-installment" key={loan.id}>
                <div className="liability-card-main">
                  <div className="liability-card-heading">
                    <span className="liability-icon">
                      <Banknote size={19} />
                    </span>
                    <h3>
                      {loan.name}
                      {loan.institution ? ` — ${loan.institution}` : ''}
                    </h3>
                    <span className="liability-due">
                      Next EMI: {formatLiabilityDate(loan.nextDueDate)}
                    </span>
                  </div>
                  <div className="loan-installment-details">
                    <span>EMI: {formatMoney(loan.emiAmount / 100)}/mo</span>
                    <span>Principal left: {formatMoney(loan.currentBalance / 100)}</span>
                  </div>
                  <div className="liability-utilization">
                    <div className="liability-track">
                      <i style={{ width: loan.currentBalance > 0 ? '72%' : '100%' }} />
                    </div>
                    <button
                      className="log-payment"
                      onClick={() => {
                        setPaymentTarget(loan);
                        setPaymentAmount(String(loan.emiAmount / 100));
                      }}
                    >
                      Log Payment
                    </button>
                  </div>
                  <div className="liability-card-actions loan-record-actions">
                    <button className="autopay-toggle" onClick={() => openEdit(loan)}>
                      <Pencil size={14} /> Edit loan
                    </button>
                    <button
                      className="autopay-toggle liability-delete-action"
                      onClick={() => void deleteLiability(loan)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {liabilities.length === 0 && (
        <article className="liability-empty">
          <Banknote size={27} />
          <h2>No loans or cards yet</h2>
          <p>Add a liability to track its balance and payment date.</p>
          <button
            className="loans-add"
            onClick={() => {
              setEditingLiability(null);
              setKind('credit_card');
              setError('');
              setShowAdd(true);
            }}
          >
            <Plus size={16} /> Add a loan or card
          </button>
        </article>
      )}

      {showAdd && (
        <div
          className="overlay liability-overlay"
          onMouseDown={(event) => event.target === event.currentTarget && setShowAdd(false)}
        >
          <form className="modal liability-form" onSubmit={saveLiability}>
            <div className="modal-head">
              <div>
                <h2>{editingLiability ? 'Edit loan or card' : 'Add loan or card'}</h2>
                <p>Enter the balance and next payment details.</p>
              </div>
              <button
                className="close"
                type="button"
                aria-label="Close"
                onClick={() => setShowAdd(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="liability-type-switch">
              <button
                type="button"
                className={kind === 'credit_card' ? 'selected' : ''}
                onClick={() => {
                  setKind('credit_card');
                  setError('');
                }}
              >
                Credit Card
              </button>
              <button
                type="button"
                className={kind === 'loan' ? 'selected' : ''}
                onClick={() => {
                  setKind('loan');
                  setError('');
                }}
              >
                Installment Loan
              </button>
            </div>
            <label className="field">
              <span>Institution / lender</span>
              <input
                name="institution"
                placeholder="e.g. HDFC Bank"
                defaultValue={editingLiability?.institution || ''}
                required
              />
            </label>
            <label className="field">
              <span>{kind === 'credit_card' ? 'Card name' : 'Loan name'}</span>
              <input
                name="name"
                placeholder={kind === 'credit_card' ? 'e.g. Regalia' : 'e.g. Home Loan'}
                defaultValue={editingLiability?.name || ''}
                required
              />
            </label>
            {kind === 'credit_card' && (
              <label className="field">
                <span>Last 4 digits</span>
                <input
                  name="last4"
                  inputMode="numeric"
                  pattern="[0-9]{4}"
                  maxLength={4}
                  placeholder="4821"
                  defaultValue={editingLiability?.last4 || ''}
                  required
                />
              </label>
            )}
            <label className="field">
              <span>{kind === 'credit_card' ? 'Current balance' : 'Principal left'}</span>
              <div className="amount-input">
                <span>₹</span>
                <input
                  name="balance"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  defaultValue={editingLiability ? (editingLiability.currentBalance / 100).toFixed(2) : ''}
                  required
                />
              </div>
            </label>
            {kind === 'credit_card' ? (
              <label className="field">
                <span>Credit limit</span>
                <div className="amount-input">
                  <span>₹</span>
                  <input
                    name="limit"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    defaultValue={editingLiability ? (editingLiability.creditLimit / 100).toFixed(2) : ''}
                    required
                  />
                </div>
              </label>
            ) : (
              <label className="field">
                <span>Monthly EMI</span>
                <div className="amount-input">
                  <span>₹</span>
                  <input
                    name="emi"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    defaultValue={editingLiability ? (editingLiability.emiAmount / 100).toFixed(2) : ''}
                  />
                </div>
              </label>
            )}
            <label className="field">
              <span>Next due date</span>
              <input
                name="dueDate"
                type="date"
                min={editingLiability ? undefined : localDateOnlyToday()}
                defaultValue={editingLiability?.nextDueDate || ''}
                required
              />
            </label>
            {kind === 'credit_card' && (
              <label className="liability-autopay-check">
                <input
                  name="autopay"
                  type="checkbox"
                  defaultChecked={editingLiability?.autopayEnabled || false}
                />{' '}
                Autopay is enabled
              </label>
            )}
            {error && <p className="liability-error">{error}</p>}
            <div className="modal-actions">
              <button className="cancel" type="button" onClick={() => setShowAdd(false)}>
                Cancel
              </button>
              <button className="primary" type="submit">
                <Check size={15} /> {editingLiability ? 'Update liability' : 'Save liability'}
              </button>
            </div>
          </form>
        </div>
      )}

      {paymentTarget && (
        <div
          className="overlay liability-overlay"
          onMouseDown={(event) => event.target === event.currentTarget && setPaymentTarget(null)}
        >
          <form className="modal liability-form" onSubmit={savePayment}>
            <div className="modal-head">
              <div>
                <h2>Log payment</h2>
                <p>
                  {paymentTarget.institution} {paymentTarget.name}
                </p>
              </div>
              <button
                className="close"
                type="button"
                aria-label="Close"
                onClick={() => setPaymentTarget(null)}
              >
                <X size={18} />
              </button>
            </div>
            <label className="field">
              <span>Payment amount</span>
              <div className="amount-input">
                <span>₹</span>
                <input
                  type="number"
                  min="0.01"
                  max={paymentTarget.currentBalance / 100}
                  step="0.01"
                  value={paymentAmount}
                  onChange={(event) => setPaymentAmount(event.target.value)}
                  required
                />
              </div>
            </label>
            <div className="modal-actions">
              <button className="cancel" type="button" onClick={() => setPaymentTarget(null)}>
                Cancel
              </button>
              <button className="primary" type="submit">
                Save payment
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
