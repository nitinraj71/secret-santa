'use client';

import { Amplify } from 'aws-amplify';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import Link from 'next/link';
import outputs from '@/amplify_outputs.json';
import { FestiveSettings } from '@/components/FestiveSettings';
import { useFestive } from '@/components/FestiveProvider';
import { ChristmasTree } from '@/components/effects/ChristmasTree';

Amplify.configure(outputs, { ssr: true });

export function AmplifyProvider({ children }: { children: React.ReactNode }) {
  const { effectivePrefs } = useFestive();

  return (
    <Authenticator>
      {({ signOut, user }) => (
        <div className="flex min-h-screen flex-col bg-bg text-text">
          <header className="relative z-10 border-b border-border bg-surface">
            <div className="relative z-20 mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 pt-7 pb-3">
              <div className="flex flex-wrap items-center gap-3 sm:gap-6">
                <Link
                  href="/"
                  className="font-display text-2xl font-bold tracking-wide text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                >
                  Secret Santa, Sorted
                </Link>
                <nav
                  aria-label="Primary navigation"
                  className="flex flex-wrap items-center gap-3 text-sm font-medium text-text-muted sm:gap-4"
                >
                  <Link
                    href="/"
                    className="hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                  >
                    Home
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
                    Join with Code
                  </Link>
                </nav>
              </div>
              <div className="flex items-center gap-3 text-sm">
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

          <main className="relative z-10 mx-auto w-full max-w-4xl flex-1 px-4 py-8">
            {children}
          </main>

          <footer className="relative z-10 border-t border-border bg-surface">
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-text-muted">
              <span>Secret Santa, Sorted &middot; Private gift exchanges</span>
              <div id="festive-footer-decor" aria-hidden="true" className="flex items-center gap-2">
                {effectivePrefs.trees && <ChristmasTree size="sm" />}
              </div>
            </div>
          </footer>

          <FestiveSettings />
        </div>
      )}
    </Authenticator>
  );
}
