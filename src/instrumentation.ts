/**
 * Next.js instrumentation - runs before the app starts
 * Used to initialize monitoring and telemetry
 */

import { initializeMonitoring } from '@/lib/monitoring';

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    initializeMonitoring();
  }
}
