import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  completeEmailSignIn,
  isEmailSignInLink,
  sendEmailSignInLink,
} from '../services/firebaseAuth';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!isEmailSignInLink(window.location.href)) return;
    const rememberedEmail = window.localStorage.getItem('emailForSignIn') ?? '';
    setEmail(rememberedEmail);
    setCompleting(true);
    setSent(true);
  }, []);

  const sendLink = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await sendEmailSignInLink(email.trim());
      window.localStorage.setItem('emailForSignIn', email.trim());
      setSent(true);
      setCompleting(false);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'Could not send the sign-in link. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const finishSignIn = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const credential = await completeEmailSignIn(email.trim(), window.location.href);
      window.localStorage.removeItem('emailForSignIn');
      window.localStorage.setItem('wealthdrift-session', await credential.user.getIdToken());
      navigate('/', { replace: true });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'The sign-in link is invalid or expired. Request a new one.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login-screen">
      <section className="login-card">
        <img src="/wealthdrift-logo.svg" alt="Wealthdrift" />
        <p className="eyebrow">OFFLINE-FIRST PERSONAL FINANCE</p>
        <h1>
          {completing ? 'Finish signing in' : sent ? 'Check your email' : 'Sign in with email'}
        </h1>
        <p className="login-copy">
          {completing
            ? 'Confirm the email address that received your secure sign-in link.'
            : sent
              ? `We sent a sign-in link to ${email}. Open it to continue.`
              : 'Get a one-time sign-in link. No password or SMS required.'}
        </p>
        {completing ? (
          <form onSubmit={finishSignIn}>
            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <button className="primary full" disabled={busy}>
              {busy ? 'Verifying…' : 'Verify email'}
            </button>
          </form>
        ) : sent ? (
          <button
            className="primary full"
            disabled={busy}
            onClick={() => {
              setSent(false);
              setError('');
            }}
          >
            Use a different email
          </button>
        ) : (
          <form onSubmit={sendLink}>
            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <button className="primary full" disabled={busy}>
              {busy ? 'Sending…' : 'Email me a sign-in link'}
            </button>
          </form>
        )}
        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
        <small className="privacy">Private by design · Your ledger stays on this device</small>
      </section>
    </main>
  );
}
