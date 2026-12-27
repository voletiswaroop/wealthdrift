import { ArrowDownRight, ArrowUpRight, Percent, Wallet } from 'lucide-react';
import { formatMoney } from '../utils/finance';
export default function SummaryCards({ income, expenses }: { income: number; expenses: number }) {
  const net = income - expenses,
    rate = income ? (net / income) * 100 : 0;
  const cards = [
    {
      name: 'Total income',
      value: formatMoney(income),
      note: 'Income recorded this month',
      icon: <ArrowUpRight />,
      tone: 'green',
    },
    {
      name: 'Total expenses',
      value: formatMoney(expenses),
      note: 'Expenses recorded this month',
      icon: <ArrowDownRight />,
      tone: 'red',
    },
    {
      name: 'Net cash flow',
      value: formatMoney(net),
      note: net >= 0 ? 'You’re keeping more than you spend' : 'Spending is above income',
      icon: <Wallet />,
      tone: 'blue',
      negative: net < 0,
    },
    {
      name: 'Savings rate',
      value: `${rate.toFixed(1)}%`,
      note: 'Of monthly income saved',
      icon: <Percent />,
      tone: 'mint',
    },
  ];
  return (
    <section className="kpis">
      {cards.map((c) => (
        <article key={c.name}>
          <div className="kpi-label">
            {c.name}
            <span className={`k-icon ${c.tone}`}>{c.icon}</span>
          </div>
          <b className={c.negative ? 'negative' : ''}>{c.value}</b>
          <small>{c.note}</small>
        </article>
      ))}
    </section>
  );
}
