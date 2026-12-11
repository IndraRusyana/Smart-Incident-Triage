import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import {
  CATEGORIES,
  IncidentCategory,
  IncidentUrgency,
  IncomingWebhookPayload,
  SyncStatus,
} from '../schemas/incident.schema';
import { analyzeMessage } from './ai.service';
import { runThirdPartySync, SimulationOptions } from './integration.service';
import { serializeIncident, SerializedIncident } from '../utils/serializer';

function requiresEscalation(urgency: string): boolean {
  return urgency === 'High' || urgency === 'Critical';
}

export async function processIncomingWebhook(
  payload: IncomingWebhookPayload,
  simulation: SimulationOptions = {}
): Promise<SerializedIncident> {
  const existing = await prisma.incident.findUnique({
    where: { messageId: payload.message_id },
  });

  if (existing) {
    throw new AppError(
      409,
      'DUPLICATE_MESSAGE',
      `Message with message_id '${payload.message_id}' has already been processed`
    );
  }

  const triage = await analyzeMessage(payload.message_text);
  const shouldSync = requiresEscalation(triage.urgency);
  const initialSyncStatus: SyncStatus = shouldSync ? 'PENDING' : 'SKIPPED';

  let incident;
  try {
    incident = await prisma.incident.create({
      data: {
        messageId: payload.message_id,
        senderPhone: payload.sender_phone,
        customerName: payload.customer_name,
        messageText: payload.message_text,
        receivedAt: new Date(payload.timestamp),
        category: triage.category,
        sentiment: triage.sentiment,
        urgency: triage.urgency,
        summary: triage.summary,
        isManualOverride: false,
        notionSyncStatus: initialSyncStatus,
        whatsappSyncStatus: initialSyncStatus,
        retryCount: 0,
        lastError: null,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new AppError(
        409,
        'DUPLICATE_MESSAGE',
        `Message with message_id '${payload.message_id}' has already been processed`
      );
    }
    throw error;
  }

  if (shouldSync) {
    const syncOutcome = await runThirdPartySync(
      {
        incidentId: incident.id,
        messageId: incident.messageId,
        customerName: incident.customerName,
        senderPhone: incident.senderPhone,
        messageText: incident.messageText,
        category: incident.category,
        urgency: incident.urgency,
        summary: incident.summary,
      },
      { syncNotion: true, syncWhatsApp: true },
      { notion: 'PENDING', whatsapp: 'PENDING' },
      { ...simulation, ignoreMessageKeywords: false }
    );

    incident = await prisma.incident.update({
      where: { id: incident.id },
      data: {
        notionSyncStatus: syncOutcome.notionSyncStatus,
        whatsappSyncStatus: syncOutcome.whatsappSyncStatus,
        retryCount: syncOutcome.retriesPerformed,
        lastError: syncOutcome.lastError,
      },
    });
  }

  return serializeIncident(incident);
}

export async function listIncidents(
  urgency?: IncidentUrgency
): Promise<SerializedIncident[]> {
  const incidents = await prisma.incident.findMany({
    where: urgency ? { urgency } : undefined,
    orderBy: { createdAt: 'desc' },
  });

  return incidents.map(serializeIncident);
}

export async function getIncidentMetrics(): Promise<{
  total_messages: number;
  high_critical_count: number;
  category_distribution: Record<IncidentCategory, number>;
}> {
  const [totalMessages, highCriticalCount, groupedByCategory] = await Promise.all([
    prisma.incident.count(),
    prisma.incident.count({
      where: {
        urgency: { in: ['High', 'Critical'] },
      },
    }),
    prisma.incident.groupBy({
      by: ['category'],
      _count: { _all: true },
    }),
  ]);

  const categoryDistribution = CATEGORIES.reduce(
    (acc, category) => {
      acc[category] = 0;
      return acc;
    },
    {} as Record<IncidentCategory, number>
  );

  for (const row of groupedByCategory) {
    if (row.category in categoryDistribution) {
      categoryDistribution[row.category as IncidentCategory] = row._count._all;
    }
  }

  return {
    total_messages: totalMessages,
    high_critical_count: highCriticalCount,
    category_distribution: categoryDistribution,
  };
}

export async function overrideIncidentCategory(
  id: string,
  category: IncidentCategory
): Promise<SerializedIncident> {
  const existing = await prisma.incident.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, 'INCIDENT_NOT_FOUND', `Incident '${id}' not found`);
  }

  const updated = await prisma.incident.update({
    where: { id },
    data: {
      category,
      isManualOverride: true,
    },
  });

  return serializeIncident(updated);
}

export async function retryIncidentSync(
  id: string,
  simulation: SimulationOptions = {}
): Promise<SerializedIncident> {
  const existing = await prisma.incident.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, 'INCIDENT_NOT_FOUND', `Incident '${id}' not found`);
  }

  const syncNotion = existing.notionSyncStatus === 'FAILED';
  const syncWhatsApp = existing.whatsappSyncStatus === 'FAILED';

  if (!syncNotion && !syncWhatsApp) {
    return serializeIncident(existing);
  }

  const syncOutcome = await runThirdPartySync(
    {
      incidentId: existing.id,
      messageId: existing.messageId,
      customerName: existing.customerName,
      senderPhone: existing.senderPhone,
      messageText: existing.messageText,
      category: existing.category,
      urgency: existing.urgency,
      summary: existing.summary,
    },
    { syncNotion, syncWhatsApp },
    {
      notion: existing.notionSyncStatus as SyncStatus,
      whatsapp: existing.whatsappSyncStatus as SyncStatus,
    },
    { ...simulation, ignoreMessageKeywords: true }
  );

  const updated = await prisma.incident.update({
    where: { id },
    data: {
      notionSyncStatus: syncOutcome.notionSyncStatus,
      whatsappSyncStatus: syncOutcome.whatsappSyncStatus,
      retryCount: existing.retryCount + 1 + syncOutcome.retriesPerformed,
      lastError: syncOutcome.lastError,
    },
  });

  return serializeIncident(updated);
}

