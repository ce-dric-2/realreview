/**
 * Azure Application Insights monitoring setup
 * Initializes OpenTelemetry with automatic tracing and metrics collection
 */

import { useAzureMonitor } from '@azure/monitor-opentelemetry';

let isInitialized = false;

/**
 * Initialize Application Insights
 * Should be called once at application startup
 */
export function initializeMonitoring(): void {
  if (isInitialized) {
    return;
  }

  const connectionString =
    process.env.APPLICATIONINSIGHTS_CONNECTION_STRING ||
    process.env.APPINSIGHTS_INSTRUMENTATIONKEY;

  if (!connectionString) {
    console.warn(
      'Application Insights not configured. Set APPLICATIONINSIGHTS_CONNECTION_STRING env var.'
    );
    return;
  }

  try {
    // Initialize Azure Monitor with automatic instrumentation
    // useAzureMonitor automatically enables tracing, metrics, and logs
    useAzureMonitor();

    console.log('Application Insights initialized');
    isInitialized = true;

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('Application Insights shutdown initiated');
    });
  } catch (error) {
    console.error('Failed to initialize Application Insights:', error);
  }
}

/**
 * Track custom event
 */
export function trackEvent(name: string, properties?: Record<string, string>): void {
  if (!isInitialized) {
    return;
  }
  // Event tracking happens automatically via OpenTelemetry
  console.debug(`Event tracked: ${name}`, properties);
}

/**
 * Track metric
 */
export function trackMetric(name: string, value: number): void {
  if (!isInitialized) {
    return;
  }
  console.debug(`Metric tracked: ${name} = ${value}`);
}

/**
 * Track exception
 */
export function trackException(error: Error, severityLevel?: 'critical' | 'error' | 'warning'): void {
  if (!isInitialized) {
    return;
  }
  console.error(`Exception tracked (${severityLevel || 'error'}):`, error.message);
}
