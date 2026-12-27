import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  type ActionCodeSettings,
  type UserCredential,
} from 'firebase/auth';

const config = {
  apiKey: import.meta.env.WD_FIREBASE_API_KEY,
  authDomain: import.meta.env.WD_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.WD_FIREBASE_PROJECT_ID,
  appId: import.meta.env.WD_FIREBASE_APP_ID,
};

const configured = Object.values(config).every(Boolean);
const app = configured ? (getApps().length ? getApp() : initializeApp(config)) : null;
export const emailAuth = app ? getAuth(app) : null;

function requireAuth() {
  if (!emailAuth)
    throw new Error(
      'Email sign-in is not configured yet. Add the Firebase web app settings to Vercel.',
    );
  return emailAuth;
}

export function isEmailSignInLink(url: string) {
  return Boolean(emailAuth && isSignInWithEmailLink(emailAuth, url));
}

export async function sendEmailSignInLink(email: string) {
  const auth = requireAuth();
  const settings: ActionCodeSettings = {
    url: `${window.location.origin}/login`,
    handleCodeInApp: true,
  };
  auth.languageCode = 'en';
  await sendSignInLinkToEmail(auth, email, settings);
}

export function completeEmailSignIn(email: string, url: string): Promise<UserCredential> {
  return signInWithEmailLink(requireAuth(), email, url);
}
