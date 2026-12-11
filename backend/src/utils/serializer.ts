import { Incident } from '@prisma/client';

export interface SerializedIncident {
  id: string;
  message_id: string;
  sender_phone: string;
  customer_name: string;
  message_text: string;
  received_at: string;
  category: string;
  sentiment: string;
  urgency: string;
  summary: string;
  is_manual_override: boolean;
  notion_sync_status: string;
  whatsapp_sync_status: string;
  retry_count: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export function serializeIncident(incident: Incident): SerializedIncident {
  return {
    id: incident.id,
    message_id: incident.messageId,
    sender_phone: incident.senderPhone,
    customer_name: incident.customerName,
    message_text: incident.messageText,
    received_at: incident.receivedAt.toISOString(),
    category: incident.category,
    sentiment: incident.sentiment,
    urgency: incident.urgency,
    summary: incident.summary,
    is_manual_override: incident.isManualOverride,
    notion_sync_status: incident.notionSyncStatus,
    whatsapp_sync_status: incident.whatsappSyncStatus,
    retry_count: incident.retryCount,
    last_error: incident.lastError,
    created_at: incident.createdAt.toISOString(),
    updated_at: incident.updatedAt.toISOString(),
  };
}

