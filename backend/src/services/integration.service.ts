import { env } from '../config/env';
import { SyncStatus } from '../schemas/incident.schema';
import { IntegrationError, withExponentialBackoff } from '../utils/retry';

export interface SimulationOptions {
  notionError?: string;
  whatsappError?: string;
  ignoreMessageKeywords?: boolean;
}

export interface IntegrationPayload {
  incidentId: string;
  messageId: string;
  customerName: string;
  senderPhone: string;
  messageText: string;
  category: string;
  urgency: string;
  summary: string;
}

export interface IntegrationSyncOutcome {
  notionSyncStatus: SyncStatus;
  whatsappSyncStatus: SyncStatus;
  retriesPerformed: number;
  lastError: string | null;
}

function detectKeywordSimulation(
  messageText: string,
  service: 'NOTION' | 'WHATSAPP'
): string | undefined {
  const regex = new RegExp(`\\[SIMULATE_${service}_(429|500|502|503|504|TIMEOUT)\\]`, 'i');
  const match = messageText.match(regex);
  return match ? match[1].toLowerCase() : undefined;
}

function buildSimulatedError(serviceName: string, mode: string): IntegrationError {
  const normalized = mode.trim().toLowerCase();

  if (normalized === 'timeout') {
    return new IntegrationError(`${serviceName} request timed out (ETIMEDOUT)`, {
      isTimeout: true,
    });
  }

  const parsedCode = parseInt(normalized, 10);
  if (!Number.isNaN(parsedCode)) {
    const statusLabel =
      parsedCode === 429
        ? 'Too Many Requests'
        : parsedCode === 500
          ? 'Internal Server Error'
          : parsedCode === 503
            ? 'Service Unavailable'
            : 'Error';
    return new IntegrationError(`${serviceName} API responded with HTTP ${parsedCode} ${statusLabel}`, {
      statusCode: parsedCode,
    });
  }

  return new IntegrationError(`${serviceName} simulated failure: ${mode}`, {
    statusCode: 500,
  });
}

async function mockCreateNotionTicket(
  payload: IntegrationPayload,
  simulation: SimulationOptions
): Promise<{ ticketId: string }> {
  const effectiveSim =
    simulation.notionError ||
    (simulation.ignoreMessageKeywords
      ? undefined
      : detectKeywordSimulation(payload.messageText, 'NOTION')) ||
    env.SIMULATE_NOTION_ERROR;

  if (effectiveSim) {
    throw buildSimulatedError('Notion', effectiveSim);
  }

  return {
    ticketId: `NOTION-${payload.messageId}`,
  };
}

async function mockSendWhatsAppAutoReply(
  payload: IntegrationPayload,
  simulation: SimulationOptions
): Promise<{ deliveryId: string }> {
  const effectiveSim =
    simulation.whatsappError ||
    (simulation.ignoreMessageKeywords
      ? undefined
      : detectKeywordSimulation(payload.messageText, 'WHATSAPP')) ||
    env.SIMULATE_WHATSAPP_ERROR;

  if (effectiveSim) {
    throw buildSimulatedError('WhatsApp', effectiveSim);
  }

  return {
    deliveryId: `WA-${payload.messageId}`,
  };
}

export async function runThirdPartySync(
  payload: IntegrationPayload,
  targets: { syncNotion: boolean; syncWhatsApp: boolean },
  currentStatuses: { notion: SyncStatus; whatsapp: SyncStatus },
  simulation: SimulationOptions = {},
  baseDelayMs: number = env.RETRY_BASE_DELAY_MS
): Promise<IntegrationSyncOutcome> {
  const tasks: Array<Promise<{ service: 'notion' | 'whatsapp'; success: boolean; retries: number; error?: string }>> =
    [];

  if (targets.syncNotion) {
    tasks.push(
      withExponentialBackoff(
        () => mockCreateNotionTicket(payload, simulation),
        { maxRetries: 3, baseDelayMs }
      ).then((res) => ({
        service: 'notion' as const,
        success: res.success,
        retries: res.retriesPerformed,
        error: res.error,
      }))
    );
  }

  if (targets.syncWhatsApp) {
    tasks.push(
      withExponentialBackoff(
        () => mockSendWhatsAppAutoReply(payload, simulation),
        { maxRetries: 3, baseDelayMs }
      ).then((res) => ({
        service: 'whatsapp' as const,
        success: res.success,
        retries: res.retriesPerformed,
        error: res.error,
      }))
    );
  }

  const settled = await Promise.allSettled(tasks);

  let notionSyncStatus: SyncStatus = currentStatuses.notion;
  let whatsappSyncStatus: SyncStatus = currentStatuses.whatsapp;
  let retriesPerformed = 0;
  const errors: string[] = [];

  for (const result of settled) {
    if (result.status === 'fulfilled') {
      const outcome = result.value;
      retriesPerformed += outcome.retries;

      if (outcome.service === 'notion') {
        notionSyncStatus = outcome.success ? 'SUCCESS' : 'FAILED';
      } else {
        whatsappSyncStatus = outcome.success ? 'SUCCESS' : 'FAILED';
      }

      if (!outcome.success && outcome.error) {
        errors.push(`[${outcome.service.toUpperCase()}] ${outcome.error}`);
      }
    } else {
      const reason =
        result.reason instanceof Error ? result.reason.message : String(result.reason);
      errors.push(reason);
    }
  }

  return {
    notionSyncStatus,
    whatsappSyncStatus,
    retriesPerformed,
    lastError: errors.length > 0 ? errors.join(' | ') : null,
  };
}
