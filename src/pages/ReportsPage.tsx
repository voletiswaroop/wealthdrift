import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Database, Download } from 'lucide-react';
import { formatMoney } from '../utils/finance';
import type { Category, Transaction } from '../types';

export default function ReportsPage({
  transactions,
  categories,
}: {
  transactions: Transaction[];
  categories: Category[];
}) {
  const [range, setRange] = useState(6);
  const data = useMemo(
    () =>
      Array.from({ length: range }, (_, index) => {
        const date = new Date();
        date.setDate(1);
        date.setMonth(date.getMonth() - range + 1 + index);
        const key = date.toISOString().slice(0, 7);
        const rows = transactions.filter((transaction) => transaction.date.startsWith(key));
        return {
          month: date.toLocaleDateString('en-IN', { month: 'short' }),
          key,
          income:
            rows.filter((row) => row.type === 'income').reduce((sum, row) => sum + row.amount, 0) /
            100,
          expenses:
            rows.filter((row) => row.type === 'expense').reduce((sum, row) => sum + row.amount, 0) /
            100,
        };
      }),
    [transactions, range],
  );
  const periodKeys = new Set(data.map((row) => row.key));
  const periodTransactions = transactions.filter((transaction) =>
    periodKeys.has(transaction.date.slice(0, 7)),
  );
  const totalIncome = data.reduce((sum, row) => sum + row.income, 0);
  const totalExpenses = data.reduce((sum, row) => sum + row.expenses, 0);
  const topMerchants = Object.entries(
    periodTransactions
      .filter((row) => row.type === 'expense')
      .reduce<Record<string, number>>((totals, row) => {
        totals[row.merchantRaw] = (totals[row.merchantRaw] ?? 0) + row.amount;
        return totals;
      }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const download = (filename: string, contents: string, mime: string) => {
    const url = URL.createObjectURL(new Blob([contents], { type: mime }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const exportJson = () =>
    download(
      'wealthdrift-transactions.json',
      JSON.stringify(transactions, null, 2),
      'application/json',
    );
  const exportCsv = () => {
    const headers = ['Date', 'Type', 'Description', 'Category ID', 'Amount', 'Currency'];
    const rows = transactions.map((transaction) => [
      transaction.date,
      transaction.type,
      transaction.merchantRaw,
      transaction.categoryId,
      (transaction.amount / 100).toFixed(2),
      transaction.currency,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    download('wealthdrift-transactions.csv', csv, 'text/csv;charset=utf-8');
  };

  return (
    <section className="reports-page">
      <div className="reports-title">
        <span className="eyebrow">YOUR MONEY, IN PERSPECTIVE</span>
        <h1>Financial Reports</h1>
        <p>Patterns and trends across your income and spending.</p>
      </div>
      <section className="report-kpis">
        <article>
          <span>Total income</span>
          <b>{formatMoney(totalIncome)}</b>
        </article>
        <article>
          <span>Total expenses</span>
          <b>{formatMoney(totalExpenses)}</b>
        </article>
        <article>
          <span>Transactions</span>
          <b>{transactions.length}</b>
        </article>
        <article>
          <span>Active categories</span>
          <b>{categories.filter((category) => !category.isArchived).length}</b>
        </article>
      </section>
      <div className="reports-period">
        <span>Income &amp; expenses</span>
        <div className="segmented">
          <button className={range === 6 ? 'selected' : ''} onClick={() => setRange(6)}>
            6M
          </button>
          <button className={range === 12 ? 'selected' : ''} onClick={() => setRange(12)}>
            12M
          </button>
        </div>
      </div>
      <article className="panel reports-chart-card">
        <div className="reports-legend">
          <span>
            <i className="report-income-key" />
            Income
          </span>
          <span>
            <i className="report-expense-key" />
            Expenses
          </span>
        </div>
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={data} margin={{ top: 8, right: 2, left: -23, bottom: 0 }} barGap={5}>
            <CartesianGrid stroke="#e8edf2" vertical={false} />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#718096', fontSize: 10 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#94a3b8', fontSize: 9 }}
              tickFormatter={(value) =>
                value >= 1000 ? `${Math.round(value / 1000)}k` : String(value)
              }
            />
            <Tooltip
              formatter={(value) => formatMoney(Number(value))}
              contentStyle={{ borderRadius: 9, borderColor: '#e2e8f0', fontSize: 11 }}
            />
            <Bar
              dataKey="income"
              name="Income"
              fill="#159b78"
              radius={[3, 3, 0, 0]}
              maxBarSize={20}
            />
            <Bar
              dataKey="expenses"
              name="Expenses"
              fill="#334155"
              radius={[3, 3, 0, 0]}
              maxBarSize={20}
            />
          </BarChart>
        </ResponsiveContainer>
      </article>
      <div className="reports-section-block">
        <div className="reports-period reports-section-heading">
          <div>
            <span>Spending Trend</span>
            <small>Expense movement over time</small>
          </div>
        </div>
        <article className="panel reports-chart-card reports-expense-trend">
          <ResponsiveContainer width="100%" height={190}>
            <AreaChart data={data} margin={{ top: 12, right: 4, left: -23, bottom: 0 }}>
              <CartesianGrid stroke="#e8edf2" vertical={false} />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#718096', fontSize: 10 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#94a3b8', fontSize: 9 }}
                tickFormatter={(value) =>
                  value >= 1000 ? `${Math.round(value / 1000)}k` : String(value)
                }
              />
              <Tooltip
                formatter={(value) => formatMoney(Number(value))}
                contentStyle={{ borderRadius: 9, borderColor: '#e2e8f0', fontSize: 11 }}
              />
              <Area
                type="monotone"
                dataKey="expenses"
                name="Expenses"
                stroke="#135b7e"
                fill="#135b7e22"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </article>
      </div>
      <div className="reports-section-block">
        <div className="reports-period reports-section-heading">
          <div>
            <span>Top Merchants</span>
            <small>Highest spend across this period</small>
          </div>
        </div>
        <article className="panel top-merchants reports-old-merchants">
          {topMerchants.length ? (
            topMerchants.map(([name, amount], index) => (
              <div className="merchant-report" key={name}>
                <span className="rank">0{index + 1}</span>
                <b>{name}</b>
                <span>{formatMoney(amount / 100)}</span>
              </div>
            ))
          ) : (
            <p className="muted">Your merchant report will appear once you log expenses.</p>
          )}
        </article>
      </div>
      <div className="reports-export">
        <button onClick={exportJson}>
          <Download size={14} />
          Export JSON
        </button>
        <button onClick={exportCsv}>
          <Download size={14} />
          Export CSV
        </button>
        <button className="reports-backup" onClick={exportJson}>
          <Database size={14} />
          Backup Now
        </button>
      </div>
    </section>
  );
}
