import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, UserRound, X } from 'lucide-react';
export default function Header() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <header className="mobile-header">
        <button className="header-icon" aria-label="Open menu" onClick={() => setOpen(true)}>
          <Menu />
        </button>
        <Link className="brand" to="/">
          <img src="/wealthdrift-logo.svg" alt="Wealthdrift" />
        </Link>
        <Link to="/login" className="header-icon" aria-label="Login or account">
          <UserRound />
        </Link>
      </header>
      {open && (
        <div
          className="drawer-backdrop"
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <aside className="drawer">
            <div className="drawer-title">
              <img src="/wealthdrift-logo.svg" alt="Wealthdrift" />
              <button
                className="header-icon"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
              >
                <X />
              </button>
            </div>
            <nav>
              {[
                ['/', 'Home'],
                ['/transactions', 'Transactions'],
                ['/categories', 'Categories'],
                ['/budget', 'Budget'],
                ['/reports', 'Reports'],
                ['/settings', 'Settings'],
                ['/login', 'Sign in'],
              ].map(([to, label]) => (
                <NavLink
                  key={to}
                  to={to}
                  draggable={false}
                  onContextMenu={(event) => event.preventDefault()}
                  onClick={() => setOpen(false)}
                >
                  {label}
                </NavLink>
              ))}
            </nav>
            <p>Your money stays private on this device.</p>
          </aside>
        </div>
      )}
    </>
  );
}
