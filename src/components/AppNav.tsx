import{NavLink}from'react-router-dom';import{House,LayoutGrid,CreditCard,PieChart,ChartNoAxesColumnIncreasing}from'lucide-react';
const links=[['/home','Dashboard',House],['/categories','Categories',LayoutGrid],['/loans','Loans/Cards',CreditCard],['/budget','Budget',PieChart],['/reports','Reports',ChartNoAxesColumnIncreasing]] as const;
export default function AppNav(){return <nav className="app-nav" aria-label="Primary">{links.map(([to,label,Icon])=><NavLink key={to} to={to} className={({isActive})=>isActive?'active':''}><Icon size={19}/><span>{label}</span></NavLink>)}</nav>}
