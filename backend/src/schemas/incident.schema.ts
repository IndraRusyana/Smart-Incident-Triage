import { z } from 'zod';

export const CATEGORIES = [
  'Bug/Technical Issue',
  'Billing',
  'Feature Request',
  'General Inquiry',
] as const;

export const SENTIMENTS = ['Positive', 'Neutral', 'Negative'] as const;

export const URGENCIES = ['Low', 'Medium', 'High', 'Critical'] as const;

export const SYNC_STATUSES = ['SKIPPED', 'PENDING', 'SUCCESS', 'FAILED'] as const;

export type IncidentCategory = (typeof CATEGORIES)[number];
export type IncidentSentiment = (typeof SENTIMENTS)[number];
export type IncidentUrgency = (typeof URGENCIES)[number];
export type SyncStatus = (typeof SYNC_STATUSES)[number];

export const incomingWebhookSchema = z.object({
  message_id: z
    .string({ required_error: 'message_id is required' })
    .trim()
    .min(1, 'message_id cannot be empty')
    .max(100, 'message_id must be at most 100 characters'),
  sender_phone: z
    .string({ required_error: 'sender_phone is required' })
    .trim()
    .min(1, 'sender_phone cannot be empty')
    .max(30, 'sender_phone must be at most 30 characters'),
  customer_name: z
    .string({ required_error: 'customer_name is required' })
    .trim()
    .min(1, 'customer_name cannot be empty')
    .max(150, 'customer_name must be at most 150 characters'),
  message_text: z
    .string({ required_error: 'message_text is required' })
    .trim()
    .min(1, 'message_text cannot be empty'),
  timestamp: z
    .string({ required_error: 'timestamp is required' })
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: 'timestamp must be a valid ISO 8601 date string',
    }),
});

export type IncomingWebhookPayload = z.infer<typeof incomingWebhookSchema>;

export const aiTriageResultSchema = z.object({
  category: z.enum(CATEGORIES),
  sentiment: z.enum(SENTIMENTS),
  urgency: z.enum(URGENCIES),
  summary: z.string().trim().min(1),
});

export type AiTriageResult = z.infer<typeof aiTriageResultSchema>;

export const updateCategorySchema = z.object({
  category: z.enum(CATEGORIES, {
    errorMap: () => ({
      message: `category must be one of: ${CATEGORIES.join(', ')}`,
    }),
  }),
});

export const listIncidentsQuerySchema = z.object({
  urgency: z
    .enum(URGENCIES, {
      errorMap: () => ({
        message: `urgency must be one of: ${URGENCIES.join(', ')}`,
      }),
    })
    .optional(),
});

export const incidentIdParamSchema = z.object({
  id: z.string().uuid('id must be a valid UUID'),
});

