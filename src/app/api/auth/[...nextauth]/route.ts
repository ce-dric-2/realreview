/**
 * NextAuth.js route handler
 * Handles /api/auth/* endpoints for GitHub OAuth flow
 */

import { handlers } from '@/auth';

export const { GET, POST } = handlers;
