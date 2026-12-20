'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth, ROLE_LABEL } from '@/lib/auth-context';
import { api } from '@/lib/api';

export function RailNav() {
  const pathname = usePathname();
  const { user, logout, isSuperAdmin, isOperator, readOnly } = useAuth();
  const [waiting, setWaiting] = useState(0);

  // Super Admins see how many people are waiting for approval.
  // Not on standalone pages (login, signup, customer session/start) — the rail
  // isn't shown there, so don't poll.
  const standalone =
    pathname === '/login' ||
    pathname === '/signup' ||
    !!pathname?.startsWith('/session/') ||
    !!pathname?.startsWith('/start/');
  useEffect(() => {
    if (!isSuperAdmin || standalone) return;
    const load = () =>
      api
        .get<{ count: number }>('/users/pending-count')
        .then((r) => setWaiting(r.count))
        .catch(() => {});
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [isSuperAdmin, standalone]);

  if (pathname === '/login' || pathname === '/signup') return null;
  // The end-user session window is a standalone page for someone who isn't an
  // operator — never show them the operator's navigation, even if they happen
  // to be signed in on the same browser.
  // The customer's Start page (/start/<token>) is the same kind of standalone page.
  if (pathname?.startsWith('/session/') || pathname?.startsWith('/start/')) return null;
  if (!user) return null;

  const isWorkflows = pathname?.startsWith('/workflows');
  const isSessions = pathname?.startsWith('/sessions');

  return (
    <nav className="w-16 shrink-0 h-screen overflow-y-auto border-r border-ink-line bg-ink-panel flex flex-col items-center py-4 gap-6">
      <Link
        href={isOperator ? "/sessions" : "/workflows"}
        className="w-8 h-8 rounded-md bg-signal/15 border border-signal/40 flex items-center justify-center"
        title="AutoFlow"
      >
        <span className="w-2 h-2 rounded-full bg-signal pulse-soft" />
      </Link>

      <div className="flex flex-col gap-1 mt-2">
        {!isOperator && (
        <NavItem href="/workflows" label="Workflows" active={!!isWorkflows}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="5" cy="6" r="2.2" stroke="currentColor" strokeWidth="1.6" />
            <circle cx="5" cy="18" r="2.2" stroke="currentColor" strokeWidth="1.6" />
            <circle cx="19" cy="12" r="2.2" stroke="currentColor" strokeWidth="1.6" />
            <path d="M7 7 L17 11.2M7 17 L17 12.8" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </NavItem>
        )}
        <NavItem href="/sessions" label="Sessions" active={!!isSessions}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="4" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
            <path d="M8 21h8M12 17v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="12" cy="10.5" r="1.6" fill="currentColor" />
          </svg>
        </NavItem>
        {!isOperator && (
        <>
        <NavItem href="/analytics" label="Analytics" active={!!pathname?.startsWith('/analytics')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </NavItem>
        <NavItem href="/batches" label="Run from a sheet" active={!!pathname?.startsWith('/batches')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.6" />
            <path d="M4 9h16M4 15h16M10 3v18" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </NavItem>
        </>
        )}
        {(isSuperAdmin || isOperator) && (
          <NavItem href="/campaigns" label="Eicher campaign" active={!!pathname?.startsWith('/campaigns')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M4 10v4h3l8 4V6l-8 4H4zM18 9a4 4 0 010 6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
          </NavItem>
        )}
        {isSuperAdmin && (
          <NavItem href="/team" label="Team" active={!!pathname?.startsWith('/team')} badge={waiting}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <circle cx="9" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.6" />
              <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M16 5.2a3.2 3.2 0 010 5.6M18 14.4c1.8.8 3 2.6 3 4.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </NavItem>
        )}
      </div>

      <div className="mt-auto flex flex-col items-center gap-2">
        {readOnly && (
          <div
            className="rounded-md border border-warn/40 bg-warn/10 px-1.5 py-1 text-[9px] font-mono uppercase tracking-wide text-warn text-center leading-tight"
            title="Observer: you can see everything but can't change anything"
          >
            Read
            <br />
            only
          </div>
        )}
        <div
          className="w-7 h-7 rounded-full bg-ink-raised border border-ink-line flex items-center justify-center text-[10px] font-mono text-text-muted"
          title={`${user.email} · ${ROLE_LABEL[user.role]}`}
        >
          {user.email.slice(0, 2).toUpperCase()}
        </div>
        <button
          onClick={logout}
          title="Sign out"
          className="text-text-dim hover:text-danger transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </nav>
  );
}

function NavItem({
  href,
  label,
  active,
  badge,
  children,
}: {
  href: string;
  label: string;
  active: boolean;
  badge?: number;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      title={label}
      className={`relative w-9 h-9 rounded-md flex items-center justify-center transition-colors ${
        active
          ? 'bg-signal/15 text-signal border border-signal/30'
          : 'text-text-muted hover:text-text-primary hover:bg-ink-raised border border-transparent'
      }`}
    >
      {children}
      {!!badge && (
        <span className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full bg-signal text-ink text-[10px] font-semibold flex items-center justify-center px-1">
          {badge}
        </span>
      )}
    </Link>
  );
}
