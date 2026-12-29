import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, Link, useNavigate } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Plus, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import LoginGate from './components/LoginGate';
import { applyAppearance, readAppearance } from './utils/appearance';
import Header from './components/Header';
import AppNav from './components/AppNav';
import Carousel from './components/Carousel';
import TransactionLedger from './components/TransactionLedger';
import TransactionFormModal from './components/TransactionFormModal';
import { useFinanceData } from './hooks/useFinanceData';
import LoginPage from './pages/LoginPage';
import CategoriesPage from './pages/CategoriesPage';
import ReportsPage from './pages/ReportsPage';
import BudgetPage from './pages/BudgetPage';
import SettingsPage from './pages/SettingsPage';
import LoansPage from './pages/LoansPage';
import { formatMoney } from './utils/finance';
import type { Transaction } from './types';

function Dashboard({
  month,
  onMonthChange,
  data,
  onAdd,
  onEdit,
  onMarkPaid,
}: {
  month: string;
  onMonthChange: (n: number) => void;
  data: ReturnType<typeof useFinanceData>;
  onAdd: () => void;
  onEdit: (t: Transaction) => void;
  onMarkPaid: (id: string) => void;
}) {
  const navigate = useNavigate(),
    { transactions, categories, liabilities, budgets, monthly } = data;
  const [tab, setTab] = useState<'monthly' | 'recent'>('monthly');
  const expenses = monthly.filter((t) => t.type === 'expense'),
    income = monthly.filter((t) => t.type === 'income').reduce((n, t) => n + t.amount, 0) / 100,
    spend = expenses.reduce((n, t) => n + t.amount, 0) / 100,
    net = income - spend;
  const previous = new Date(month + '-01T00:00:00');
  previous.setMonth(previous.getMonth() - 1);
  const previousKey = previous.toISOString().slice(0, 7),
    prevRows = transactions.filter((t) => t.date.startsWith(previousKey)),
    prevNet =
      prevRows.filter((t) => t.type === 'income').reduce((n, t) => n + t.amount, 0) / 100 -
      prevRows.filter((t) => t.type === 'expense').reduce((n, t) => n + t.amount, 0) / 100,
    delta = prevNet ? ((net - prevNet) / Math.abs(prevNet)) * 100 : 0;
  const upcomingDues = liabilities
    .filter((x) => {
      const days = Math.ceil(
        (new Date(x.nextDueDate + 'T00:00:00').getTime() -
          new Date(new Date().toDateString()).getTime()) /
          86400000,
      );
      return days >= 0 && x.currentBalance > 0 && (x.kind !== 'loan' || x.emiAmount > 0);
    })
    .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
  const categoriesSpent = categories
    .filter((c) => c.type === 'expense')
    .map((c) => ({
      ...c,
      spent: expenses.filter((t) => t.categoryId === c.id).reduce((n, t) => n + t.amount, 0) / 100,
    }))
    .filter((c) => c.spent > 0);
  const over = categoriesSpent
    .map((c) => ({ ...c, limit: budgets[c.id] ?? 500 }))
    .filter((c) => !c.isArchived && c.spent >= c.limit);
  const recent = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.timestamp - a.timestamp)
    .slice(0, 20);
  return (
    <div className="home-dashboard">
      <h1 className="home-title">Home Dashboard</h1>
      <div className="cashflow-hero">
        <div className="cashflow-ring">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={
                  categoriesSpent.length
                    ? categoriesSpent
                    : [{ id: 'empty', spent: 1, color: '#475569' }]
                }
                dataKey="spent"
                nameKey="name"
                innerRadius="58%"
                outerRadius="87%"
                paddingAngle={3}
                stroke="none"
              >
                {(categoriesSpent.length
                  ? categoriesSpent
                  : [{ id: 'empty', color: '#475569' }]
                ).map((c, i) => (
                  <Cell
                    key={c.id}
                    fill={
                      c.color ||
                      ['#10b981', '#135b7e', '#ed9c47', '#ee6480', '#4daed2', '#9b67d0'][i % 6]
                    }
                  />
                ))}
              </Pie>
              <Tooltip formatter={(v) => formatMoney(Number(v))} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="cashflow-values">
          <span className="cashflow-caption">
            NET CASH FLOW ·{' '}
            {new Date(month + '-01T00:00:00')
              .toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
              .toUpperCase()}
          </span>
          <b className="cashflow-total">{formatMoney(net)}</b>
          <span className={`cashflow-delta ${delta < 0 ? 'down' : ''}`}>
            {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}%
          </span>
          <div className="cashflow-split">
            <span>
              Income<strong>{formatMoney(income)}</strong>
            </span>
            <span>
              Spend<strong>{formatMoney(spend)}</strong>
            </span>
          </div>
        </div>
        <div className="hero-month">
          <button aria-label="Previous month" onClick={() => onMonthChange(-1)}>
            <ChevronLeft size={15} />
          </button>
          <span>
            {new Date(month + '-01T00:00:00').toLocaleDateString('en-IN', {
              month: 'long',
              year: 'numeric',
            })}
          </span>
          <button aria-label="Next month" onClick={() => onMonthChange(1)}>
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
      <section className="home-alert-section urgent-section">
        <div className="home-section-heading">
          <div className="urgent-heading-title">
            <AlertTriangle size={14} />
            <h2>UPCOMING DUES</h2>
          </div>
          <Link to="/loans">View all dues</Link>
        </div>
        {upcomingDues.length > 0 ? (
          <Carousel label="urgent dues">
            {upcomingDues.map((d) => (
              <article className="urgent-slide" key={d.id}>
                <div className="urgent-details">
                  <b>
                    {d.institution} {d.name} {d.last4 && `··${d.last4}`}
                  </b>
                  <span>
                    {d.kind === 'loan' ? 'Next EMI' : 'Due'}{' '}
                    {new Date(d.nextDueDate + 'T00:00:00').toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                </div>
                <div className="urgent-payment">
                  <strong>
                    {formatMoney((d.kind === 'loan' ? d.emiAmount : d.currentBalance) / 100)}
                  </strong>
                  <button
                    className="urgent-paid-toggle"
                    role="switch"
                    aria-checked="false"
                    aria-label={`Mark ${d.institution} ${d.name} payment as paid`}
                    onClick={() => onMarkPaid(d.id)}
                  >
                    <span>Mark paid</span>
                    <i>
                      <b />
                    </i>
                  </button>
                </div>
              </article>
            ))}
          </Carousel>
        ) : (
          <div className="urgent-empty">No upcoming dues.</div>
        )}
      </section>
      {over.length > 0 && (
        <section className="home-alert-section budget-alerts">
          <div className="home-section-heading">
            <h2>MONTHLY BUDGET ALERTS</h2>
            <Link to="/budget">View budget</Link>
          </div>
          <Carousel label="monthly budget alerts">
            {over.map((c) => (
              <article className="budget-alert-card" key={c.id}>
                <div className="budget-alert-top">
                  <span>
                    {c.icon} {c.name}
                  </span>
                  <span className="over-tag">
                    {c.limit > 0
                      ? `OVER BUDGET · ${Math.round((c.spent / c.limit) * 100)}%`
                      : c.limit === 0
                        ? 'OVER BUDGET · ₹0 LIMIT'
                        : 'INVALID BUDGET LIMIT'}
                  </span>
                </div>
                <strong>
                  {formatMoney(c.spent)} <small>/ {formatMoney(c.limit)}</small>
                </strong>
                <div className="progress">
                  <i style={{ width: '100%', background: '#dc2626' }} />
                </div>
              </article>
            ))}
          </Carousel>
        </section>
      )}
      <div className="home-tabs">
        <button className={tab === 'monthly' ? 'selected' : ''} onClick={() => setTab('monthly')}>
          Monthly
        </button>
        <button className={tab === 'recent' ? 'selected' : ''} onClick={() => setTab('recent')}>
          Recent
        </button>
      </div>
      {tab === 'monthly' ? (
        <section className="monthly-list">
          {categoriesSpent.length ? (
            categoriesSpent
              .sort((a, b) => b.spent - a.spent)
              .map((c) => (
                <button
                  className="monthly-category"
                  key={c.id}
                  onClick={() => navigate(`/transactions?category=${encodeURIComponent(c.id)}`)}
                >
                  <span
                    className="cat-mark"
                    style={{ color: c.color, background: (c.color || '#64748b') + '18' }}
                  >
                    {c.icon}
                  </span>
                  <div className="monthly-category-main">
                    <div className="monthly-category-meta">
                      <b>{c.name}</b>
                      <span>{formatMoney(c.spent)}</span>
                    </div>
                    <div className="progress">
                      <i
                        style={{
                          width: `${Math.min(100, spend ? (c.spent / spend) * 100 : 0)}%`,
                          background: c.color || '#526477',
                        }}
                      />
                    </div>
                  </div>
                </button>
              ))
          ) : (
            <p className="home-empty">No expenses for this month yet.</p>
          )}
        </section>
      ) : (
        <section className="recent-list">
          {recent.length ? (
            recent.map((t) => {
              const c = categories.find((x) => x.id === t.categoryId);
              return (
                <button className="recent-item" key={t.id} onClick={() => onEdit(t)}>
                  <span
                    className="cat-mark"
                    style={{ color: c?.color, background: (c?.color || '#64748b') + '18' }}
                  >
                    {c?.icon || '◈'}
                  </span>
                  <span className="recent-name">
                    <b>{t.merchantRaw}</b>
                    <small>
                      {c?.name || 'Other'} ·{' '}
                      {t.date === new Date().toISOString().slice(0, 10)
                        ? 'Today'
                        : new Date(t.date + 'T00:00:00').toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                    </small>
                  </span>
                  <strong className={t.type === 'income' ? 'positive' : ''}>
                    {t.type === 'income' ? '+' : '−'}
                    {formatMoney(t.amount / 100)}
                  </strong>
                </button>
              );
            })
          ) : (
            <p className="home-empty">No recent transactions yet.</p>
          )}
          <Link className="recent-all" to="/transactions">
            View all transactions
          </Link>
        </section>
      )}
      <button className="fab" aria-label="Add transaction" onClick={onAdd}>
        <Plus />
      </button>
    </div>
  );
}

function AppContent() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7)),
    [formTransaction, setFormTransaction] = useState<Transaction | null | undefined>(undefined);
  const location = useLocation(),
    data = useFinanceData(month),
    {
      transactions,
      categories,
      monthly,
      ready,
      saveTransaction,
      deleteTransaction,
      budgets,
      saveBudget,
      liabilities,
      markLiabilityPaid,
    } = data;
  const changeMonth = (delta: number) => {
    const date = new Date(month + '-01');
    date.setMonth(date.getMonth() + delta);
    setMonth(date.toISOString().slice(0, 7));
  };
  const login = location.pathname === '/login';
  return (
    <div className="app">
      {!login && (
        <>
          <Header />
          <AppNav />
        </>
      )}
      <main className={login ? 'login-main' : 'page-main'}>
        <Routes>
          <Route
            path="/"
            element={
              <Dashboard
                month={month}
                onMonthChange={changeMonth}
                data={data}
                onAdd={() => setFormTransaction(null)}
                onEdit={setFormTransaction}
                onMarkPaid={(id) => void markLiabilityPaid(id)}
              />
            }
          />
          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/categories"
            element={<CategoriesPage onRefresh={data.refresh} ready={ready} />}
          />
          <Route
            path="/transactions"
            element={
              <>
                <div className="page-title">
                  <div>
                    <span className="eyebrow">YOUR LEDGER</span>
                    <h1>Transactions</h1>
                    <p>Search, filter and manage your money activity.</p>
                  </div>
                  <button className="primary" onClick={() => setFormTransaction(null)}>
                    ＋ Add transaction
                  </button>
                </div>
                <TransactionLedger
                  monthly={monthly}
                  allTransactions={transactions}
                  categories={categories}
                  month={month}
                  onEdit={setFormTransaction}
                  onDelete={(id) => void deleteTransaction(id)}
                />
              </>
            }
          />
          <Route
            path="/loans"
            element={<LoansPage liabilities={liabilities} onRefresh={data.refresh} />}
          />
          <Route
            path="/budget"
            element={
              <BudgetPage
                categories={categories}
                transactions={transactions}
                budgets={budgets}
                onSave={saveBudget}
              />
            }
          />
          <Route
            path="/reports"
            element={<ReportsPage transactions={transactions} categories={categories} />}
          />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        {!login && (
          <footer>
            <span>© 2026 Wealthdrift</span>
            <span>
              <i /> Your data stays on this device
            </span>
          </footer>
        )}
      </main>
      {formTransaction !== undefined && (
        <TransactionFormModal
          transaction={formTransaction}
          categories={categories}
          onClose={() => setFormTransaction(undefined)}
          onSave={(value, previous) => saveTransaction(value, previous)}
        />
      )}
      {!ready && !login && <div className="loading">Preparing your private ledger…</div>}
    </div>
  );
}

export default function App() {
  useEffect(() => {
    const update = () => applyAppearance(readAppearance()),
      media = window.matchMedia('(prefers-color-scheme: dark)');
    update();
    window.addEventListener('storage', update);
    window.addEventListener('wealthdrift-theme-change', update);
    media.addEventListener('change', update);
    return () => {
      window.removeEventListener('storage', update);
      window.removeEventListener('wealthdrift-theme-change', update);
      media.removeEventListener('change', update);
    };
  }, []);
  return (
    <LoginGate>
      <AppContent />
    </LoginGate>
  );
}
