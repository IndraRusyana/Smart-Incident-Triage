const TRANSIENT_STATUS_CODES = new Set([429, 500, 502, 503, 504]);

export class IntegrationError extends Error {
  public readonly statusCode?: number;
  public readonly isTimeout: boolean;

  constructor(message: string, options?: { statusCode?: number; isTimeout?: boolean }) {
    super(message);
    this.name = 'IntegrationError';
    this.statusCode = options?.statusCode;
    this.isTimeout = options?.isTimeout ?? false;
    Object.setPrototypeOf(this, IntegrationError.prototype);
  }
}

export function isTransientError(error: unknown): boolean {
  if (error instanceof IntegrationError) {
    if (error.isTimeout) return true;
    if (error.statusCode !== undefined && TRANSIENT_STATUS_CODES.has(error.statusCode)) {
      return true;
    }
    return false;
  }

  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes('timeout') ||
      msg.includes('etimedout') ||
      msg.includes('econnreset') ||
      msg.includes('econnrefused')
    );
  }

  return false;
}

export interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  sleepFn?: (ms: number) => Promise<void>;
}

export interface RetryResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  retriesPerformed: number;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function withExponentialBackoff<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<RetryResult<T>> {
  const maxRetries = options.maxRetries ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 500;
  const sleep = options.sleepFn ?? defaultSleep;

  let retriesPerformed = 0;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const data = await operation();
      return {
        success: true,
        data,
        retriesPerformed,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const canRetry = attempt < maxRetries && isTransientError(error);

      if (!canRetry) {
        return {
          success: false,
          error: message,
          retriesPerformed,
        };
      }

      const delayMs = baseDelayMs * Math.pow(2, attempt);
      retriesPerformed += 1;
      await sleep(delayMs);
    }
  }

  return {
    success: false,
    error: 'Max retries exceeded',
    retriesPerformed,
  };
}

