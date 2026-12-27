import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MoreHorizontal } from 'lucide-react';
import { formatMoney } from '../utils/finance';
import type { Category, Transaction } from '../types';
export default function ChartsSection({
  monthly,
  transactions,
  categories,
  month,
}: {
  monthly: Transaction[];
  transactions: Transaction[];
  categories: Category[];
  month: string;
}) {
  const spending = categories
    .filter((c) => c.type === 'expense')
    .map((c, i) => ({
      name: c.name,
      value:
        monthly
          .filter((t) => t.type === 'expense' && t.categoryId === c.id)
          .reduce((n, t) => n + t.amount, 0) / 100,
      color: c.color || ['#15643B', '#135B7E', '#38A169', '#4F8FA8', '#79B9A9'][i % 5],
      id: c.id,
    }))
    .filter((x) => x.value > 0);
  const trend = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(month + '-01');
    d.setMonth(d.getMonth() - 5 + i);
    const key = d.toISOString().slice(0, 7),
      rows = transactions.filter((t) => t.date.startsWith(key));
    return {
      month: d.toLocaleDateString('en-IN', { month: 'short' }),
      Income: rows.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0) / 100,
      Expenses: rows.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0) / 100,
    };
  });
  return (
    <section className="chart-grid">
      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Spending by category</h2>
            <p>Where your money went this month</p>
          </div>
          <button className="dots" aria-label="Chart options">
            <MoreHorizontal />
          </button>
        </div>
        <div className="donut-wrap">
          {spending.length ? (
            <>
              <ResponsiveContainer width="58%" height={220}>
                <PieChart>
                  <Pie
                    data={spending}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {spending.map((x) => (
                      <Cell key={x.id} fill={x.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatMoney(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
              <div className="legend">
                {spending.slice(0, 5).map((x) => (
                  <div key={x.id}>
                    <i style={{ background: x.color }} />
                    <span>{x.name}</span>
                    <b>{formatMoney(x.value)}</b>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="chart-empty">No expenses recorded for this month yet.</div>
          )}
        </div>
      </article>
      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Income vs. expenses</h2>
            <p>Your six-month cash flow trend</p>
          </div>
          <span className="select-pill">Last 6 months</span>
        </div>
        <div className="trend">
          <ResponsiveContainer width="100%" height={245}>
            <AreaChart data={trend} margin={{ top: 10, right: 5, left: -15, bottom: 0 }}>
              <defs>
                <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#15643B" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#15643B" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#135B7E" stopOpacity={0.17} />
                  <stop offset="95%" stopColor="#135B7E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#eef2f5" vertical={false} />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#94a3b8', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                tickFormatter={(v) => `${Math.round(v / 1000)}k`}
              />
              <Tooltip formatter={(v) => formatMoney(Number(v))} />
              <Area
                type="monotone"
                dataKey="Income"
                stroke="#15643B"
                strokeWidth={2.5}
                fill="url(#incomeFill)"
              />
              <Area
                type="monotone"
                dataKey="Expenses"
                stroke="#135B7E"
                strokeWidth={2.5}
                fill="url(#expenseFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-key">
          <span>
            <i className="key-green" /> Income
          </span>
          <span>
            <i className="key-blue" /> Expenses
          </span>
        </div>
      </article>
    </section>
  );
}
