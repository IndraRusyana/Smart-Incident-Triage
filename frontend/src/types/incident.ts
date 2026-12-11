export const CATEGORIES = [
  'Bug/Technical Issue',
  'Billing',
  'Feature Request',
  'General Inquiry',
] as const;

export const SENTIMENTS = ['Positive', 'Neutral', 'Negative'] as const;

export const URGENCIES = ['Low', 'Medium', 'High', 'Critical'] as const;

export type IncidentCategory = (typeof CATEGORIES)[number];
export type IncidentSentiment = (typeof SENTIMENTS)[number];
export type IncidentUrgency = (typeof URGENCIES)[number];
export type SyncStatus = 'SKIPPED' | 'PENDING' | 'SUCCESS' | 'FAILED';

export interface Incident {
  id: string;
  message_id: string;
  sender_phone: string;
  customer_name: string;
  message_text: string;
  received_at: string;
  category: IncidentCategory;
  sentiment: IncidentSentiment;
  urgency: IncidentUrgency;
  summary: string;
  is_manual_override: boolean;
  notion_sync_status: SyncStatus;
  whatsapp_sync_status: SyncStatus;
  retry_count: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface Metrics {
  total_messages: number;
  high_critical_count: number;
  category_distribution: Record<IncidentCategory, number>;
}

export interface HealthResponse {
  status: string;
  database: string;
  timestamp: string;
}

export interface IncomingWebhookInput {
  message_id: string;
  sender_phone: string;
  customer_name: string;
  message_text: string;
  timestamp: string;
}

export interface ApiErrorResponse {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ field?: string; message?: string }>;
  };
}

