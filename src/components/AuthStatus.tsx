/**
 * Auth Status Component
 * Shows login/logout buttons and user info
 */

'use client';

import { SessionProvider, useSession, signIn, signOut } from 'next-auth/react';
import { ReactNode } from 'react';

function AuthStatusContent() {
  const { data: session, status } = useSession();

  if (status === 'loading') {
    return <div className="text-neutral-500">로딩 중...</div>;
  }

  if (status === 'unauthenticated') {
    return (
      <button
        onClick={() => signIn('github')}
        className="px-4 py-2 bg-neutral-900 text-white rounded-full font-medium hover:bg-neutral-800 transition"
      >
        GitHub로 로그인
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-neutral-600">
        {session?.user?.email}
      </span>
      <button
        onClick={() => signOut()}
        className="px-4 py-2 bg-neutral-200 text-neutral-900 rounded-full font-medium hover:bg-neutral-300 transition"
      >
        로그아웃
      </button>
    </div>
  );
}

export function AuthStatus() {
  return (
    <SessionProvider>
      <AuthStatusContent />
    </SessionProvider>
  );
}
