import{NavLink}from'react-router-dom';import{House,Tags,WalletCards,ChartNoAxesCombined,Wallet}from'lucide-react';
const links=[['/home','Home',House],['/categories','Categories',Tags],['/loans','Loans/Cards',WalletCards],['/budget','Budget',Wallet],['/reports','Reports',ChartNoAxesCombined]] as const;
export default function AppNav(){return <nav className="app-nav" aria-label="Primary">{links.map(([to,label,Icon])=><NavLink key={to} to={to} className={({isActive})=>isActive?'active':''}><Icon size={19}/><span>{label}</span></NavLink>)}</nav>}
