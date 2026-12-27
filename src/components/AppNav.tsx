import { NavLink } from 'react-router-dom';
import { LayoutGrid, CreditCard, Gauge, PieChart, ChartNoAxesColumnIncreasing } from 'lucide-react';
const links = [
  ['/categories', 'Categories', LayoutGrid],
  ['/loans', 'Loans/Cards', CreditCard],
  ['/', 'Dashboard', Gauge],
  ['/budget', 'Budget', PieChart],
  ['/reports', 'Reports', ChartNoAxesColumnIncreasing],
] as const;
export default function AppNav() {
  return (
    <nav className="app-nav" aria-label="Primary">
      {links.map(([to, label, Icon]) => (
        <NavLink
          key={to}
          to={to}
          draggable={false}
          onContextMenu={(event) => event.preventDefault()}
          className={({ isActive }) =>
            `${isActive ? 'active' : ''} ${to === '/' ? 'nav-dashboard' : ''}`
          }
        >
          <Icon size={23} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
