import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { emailAuth } from '../services/firebaseAuth';

const authRequired = import.meta.env.VITE_REQUIRE_AUTH?.toLowerCase() !== 'false';

export default function LoginGate({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(Boolean(authRequired && emailAuth));

  useEffect(() => {
    if (!authRequired || !emailAuth) {
      setChecking(false);
      return;
    }
    return onAuthStateChanged(emailAuth, (nextUser) => {
      setUser(nextUser);
      setChecking(false);
    });
  }, []);

  if (!authRequired) return children;
  if (checking) return <div className="loading" role="status">Checking sign-in…</div>;
  if (location.pathname === '/login') {
    return user ? <Navigate to="/home" replace /> : children;
  }
  return user ? children : <Navigate to="/login" replace state={{ from: location }} />;
}
