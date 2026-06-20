/**
 * NextAuth.js configuration
 * Handles GitHub OAuth authentication for user tracking
 */

import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';

/**
 * Update auth.ts to add GitHub-specific session/JWT callbacks later if needed.
 * For now, basic setup with automatic user tracking.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    GitHub({
      clientId: process.env.GITHUB_ID,
      clientSecret: process.env.GITHUB_SECRET,
    }),
  ],
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  callbacks: {
    /**
     * JWT callback - Called whenever JWT is created or updated
     */
    async jwt({ token, account, user }) {
      if (account) {
        token.accessToken = account.access_token;
      }
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    /**
     * Session callback - Determine what gets returned to useSession
     */
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).accessToken = token.accessToken;
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      console.log(`User signed in: ${user.email}`);
    },
    async signOut() {
      console.log('User signed out');
    },
  },
});
