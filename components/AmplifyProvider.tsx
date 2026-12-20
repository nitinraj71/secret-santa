'use client';

import { Amplify } from 'aws-amplify';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import Link from 'next/link';
import outputs from '@/amplify_outputs.json';
import { useFestive, type ThemeName } from '@/components/FestiveProvider';

Amplify.configure(outputs, { ssr: true });

const THEME_OPTIONS: { id: ThemeName; label: string }[] = [
  { id: 'santa', label: 'Santa' },
  { id: 'black', label: 'Black' },
  { id: 'white', label: 'White' },
];

export function AmplifyProvider({ children }: { children: React.ReactNode }) {
  const { prefs, setTheme } = useFestive();

  return (
    <Authenticator>
      {({ signOut, user }) => (
        <div className="min-h-screen bg-bg text-text">
          <header className="border-b border-border bg-surface">
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                <Link
                  href="/"
                  className="font-display text-2xl font-bold tracking-wide text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                >
                  Secret Santa, Sorted
                </Link>
                <nav className="flex items-center gap-4 text-sm font-medium text-text-muted">
                  <Link
                    href="/"
                    className="hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                  >
                    My Groups
                  </Link>
                  <Link
                    href="/groups/new"
                    className="hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                  >
                    Create Group
                  </Link>
                  <Link
                    href="/groups/join"
                    className="hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                  >
                    Join Group
                  </Link>
                </nav>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <div className="flex items-center gap-1 rounded-md border border-border bg-surface-muted p-0.5 text-xs">
                  {THEME_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={`rounded px-2 py-1 font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                        prefs.theme === t.id
                          ? 'bg-primary text-primary-contrast'
                          : 'text-text-muted hover:text-text'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <span className="hidden text-text-muted sm:inline">
                  {user?.signInDetails?.loginId ?? user?.username}
                </span>
                <button
                  type="button"
                  onClick={signOut}
                  className="rounded-md border border-border bg-surface px-3 py-1.5 font-medium text-text hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                >
                  Sign out
                </button>
              </div>
            </div>
          </header>
          <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
        </div>
      )}
    </Authenticator>
  );
}
