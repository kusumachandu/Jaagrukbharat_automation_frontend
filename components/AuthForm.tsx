'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { ApiError, type SignupRole } from '@/lib/auth-context';

interface AuthFormProps {
  mode: 'login' | 'signup';
  // Signup resolves with a message when the account has to be approved first.
  onSubmit: (email: string, password: string, role?: SignupRole) => Promise<string | void>;
}

const SIGNUP_CHOICES: { role: SignupRole; label: string; help: string }[] = [
  { role: 'operator', label: 'Operator', help: 'Work on the runs given to you' },
  { role: 'observer', label: 'Observer', help: 'View only' },
];

export function AuthForm({ mode, onSubmit }: AuthFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<SignupRole>('operator');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const message = await onSubmit(email, password, mode === 'signup' ? role : undefined);
      if (message) setPendingMessage(message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-8 justify-center">
          <span className="w-2 h-2 rounded-full bg-signal pulse-soft" />
          <span className="font-display font-semibold tracking-wide text-text-primary">
            AUTOFLOW
          </span>
        </div>

        {pendingMessage ? (
          <div className="bg-ink-panel border border-ink-line rounded-lg shadow-panel p-6 text-center">
            <div className="mx-auto mb-4 w-10 h-10 rounded-full bg-signal/15 border border-signal/40 flex items-center justify-center">
              <span className="w-2 h-2 rounded-full bg-signal pulse-soft" />
            </div>
            <h1 className="font-display text-lg font-semibold mb-1">Request sent</h1>
            <p className="text-text-muted text-sm mb-1">{pendingMessage}</p>
            <p className="text-text-dim text-xs font-mono mb-5">{email}</p>
            <Link href="/login" className="text-signal text-sm hover:underline">
              Back to sign in
            </Link>
          </div>
        ) : (
        <div className="bg-ink-panel border border-ink-line rounded-lg shadow-panel p-6">
          <h1 className="font-display text-lg font-semibold mb-1">
            {mode === 'login' ? 'Sign in' : 'Create an account'}
          </h1>
          <p className="text-text-muted text-sm mb-6">
            {mode === 'login'
              ? 'Access your workflows and live runs.'
              : 'An administrator approves new accounts before they can sign in.'}
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Field label="Email">
              <input
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@example.com"
                className="input"
              />
            </Field>
            <Field label="Password">
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input"
              />
            </Field>

            {mode === 'signup' && (
              <fieldset className="flex flex-col gap-1.5">
                <legend className="text-xs font-mono uppercase tracking-wider text-text-dim mb-1.5">I need access as</legend>
                <div className="grid grid-cols-2 gap-2">
                  {SIGNUP_CHOICES.map((c) => (
                    <label
                      key={c.role}
                      className={`cursor-pointer rounded-md border px-3 py-2 transition-colors ${
                        role === c.role ? 'border-signal/60 bg-signal/10' : 'border-ink-line hover:bg-ink-raised'
                      }`}
                    >
                      <input type="radio" name="role" value={c.role} checked={role === c.role} onChange={() => setRole(c.role)} className="sr-only" />
                      <span className="block text-sm text-text-primary font-medium">{c.label}</span>
                      <span className="block text-[11px] text-text-dim">{c.help}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {error && (
              <p className="text-danger text-sm bg-danger/10 border border-danger/30 rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="mt-2 w-full rounded-md bg-signal text-ink font-semibold py-2.5 text-sm hover:bg-signal-glow transition-colors disabled:opacity-50"
            >
              {busy ? 'Working…' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        </div>
        )}

        <p className="text-center text-text-muted text-sm mt-4">
          {mode === 'login' ? (
            <>
              New here?{' '}
              <Link href="/signup" className="text-signal hover:underline">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <Link href="/login" className="text-signal hover:underline">
                Sign in
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-mono uppercase tracking-wider text-text-dim">{label}</span>
      {children}
    </label>
  );
}
