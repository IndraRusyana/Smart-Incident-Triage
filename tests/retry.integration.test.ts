import { describe, expect, it, vi } from 'vitest';
import { IntegrationError, withExponentialBackoff } from '../backend/src/utils/retry';
import { runThirdPartySync } from '../backend/src/services/integration.service';

describe('Error Handling, Exponential Backoff & Failure Isolation', () => {
  it('retries up to 3 times with exponential backoff (500ms -> 1000ms -> 2000ms) on transient 429 error', async () => {
    const delays: number[] = [];
    const sleepFn = vi.fn(async (ms: number) => {
      delays.push(ms);
    });

    const operation = vi.fn(async () => {
      throw new IntegrationError('Notion API responded with HTTP 429 Too Many Requests', {
        statusCode: 429,
      });
    });

    const result = await withExponentialBackoff(operation, {
      maxRetries: 3,
      baseDelayMs: 500,
      sleepFn,
    });

    expect(result.success).toBe(false);
    expect(result.retriesPerformed).toBe(3);
    expect(operation).toHaveBeenCalledTimes(4); // 1 initial attempt + 3 retries
    expect(delays).toEqual([500, 1000, 2000]);
    expect(result.error).toContain('429');
  });

  it('succeeds when a transient error recovers on a subsequent retry', async () => {
    let attempts = 0;
    const sleepFn = vi.fn(async () => {});

    const operation = vi.fn(async () => {
      attempts += 1;
      if (attempts < 3) {
        throw new IntegrationError('Temporary timeout', { isTimeout: true });
      }
      return 'ok';
    });

    const result = await withExponentialBackoff(operation, {
      maxRetries: 3,
      baseDelayMs: 500,
      sleepFn,
    });

    expect(result.success).toBe(true);
    expect(result.data).toBe('ok');
    expect(result.retriesPerformed).toBe(2);
    expect(sleepFn).toHaveBeenCalledTimes(2);
  });

  it('does not retry on non-transient 400 error', async () => {
    const sleepFn = vi.fn(async () => {});
    const operation = vi.fn(async () => {
      throw new IntegrationError('Bad Request', { statusCode: 400 });
    });

    const result = await withExponentialBackoff(operation, {
      maxRetries: 3,
      baseDelayMs: 500,
      sleepFn,
    });

    expect(result.success).toBe(false);
    expect(result.retriesPerformed).toBe(0);
    expect(operation).toHaveBeenCalledTimes(1);
    expect(sleepFn).not.toHaveBeenCalled();
  });

  it('isolates third-party failures via Promise.allSettled (Notion fails, WhatsApp still succeeds)', async () => {
    const outcome = await runThirdPartySync(
      {
        incidentId: '11111111-1111-4111-8111-111111111111',
        messageId: 'MSG-2026-999',
        customerName: 'Budi Santoso',
        senderPhone: '+6281234567890',
        messageText: 'Aplikasi force close saat pembayaran!',
        category: 'Bug/Technical Issue',
        urgency: 'Critical',
        summary: 'App crashes during payment.',
      },
      { syncNotion: true, syncWhatsApp: true },
      { notion: 'PENDING', whatsapp: 'PENDING' },
      { notionError: '500' },
      1 // 1ms base delay for fast unit testing
    );

    expect(outcome.notionSyncStatus).toBe('FAILED');
    expect(outcome.whatsappSyncStatus).toBe('SUCCESS');
    expect(outcome.retriesPerformed).toBe(3);
    expect(outcome.lastError).toContain('[NOTION]');
    expect(outcome.lastError).toContain('500');
  });
});

