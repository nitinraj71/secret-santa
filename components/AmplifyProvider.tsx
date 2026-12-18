'use client';

import { Amplify } from 'aws-amplify';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import Link from 'next/link';
import outputs from '@/amplify_outputs.json';

Amplify.configure(outputs, { ssr: true });

export function AmplifyProvider({ children }: { children: React.ReactNode }) {
  return (
    <Authenticator>
      {({ signOut, user }) => (
        <div className="min-h-screen bg-zinc-50 text-zinc-900">
          <header className="border-b border-zinc-200 bg-white">
            <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
              <div className="flex items-center gap-6">
                <Link href="/" className="text-lg font-bold tracking-tight text-red-700">
                  Secret Santa, Sorted
                </Link>
                <nav className="flex items-center gap-4 text-sm font-medium text-zinc-600">
                  <Link href="/" className="hover:text-zinc-900">
                    My Groups
                  </Link>
                  <Link href="/groups/new" className="hover:text-zinc-900">
                    Create Group
                  </Link>
                  <Link href="/groups/join" className="hover:text-zinc-900">
                    Join Group
                  </Link>
                </nav>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span className="hidden text-zinc-500 sm:inline">
                  {user?.signInDetails?.loginId ?? user?.username}
                </span>
                <button
                  type="button"
                  onClick={signOut}
                  className="rounded-md border border-zinc-300 px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-100"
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
