import {
  ApiErrorResponse,
  HealthResponse,
  Incident,
  IncidentCategory,
  IncidentUrgency,
  IncomingWebhookInput,
  Metrics,
} from '../types/incident';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'
).replace(/\/$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  const data = (await response.json().catch(() => ({}))) as T & ApiErrorResponse;

  if (!response.ok) {
    const detailText = data.error?.details
      ?.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message))
      .filter(Boolean)
      .join(', ');
    const message = detailText
      ? `${data.error?.message || 'Request failed'} (${detailText})`
      : data.error?.message || `HTTP ${response.status}`;
    throw new Error(message);
  }

  return data;
}

export function fetchHealth(): Promise<HealthResponse> {
  return request<HealthResponse>('/health');
}

export function fetchMetrics(): Promise<Metrics> {
  return request<Metrics>('/metrics');
}

export function fetchIncidents(urgency?: IncidentUrgency): Promise<Incident[]> {
  const query = urgency ? `?urgency=${encodeURIComponent(urgency)}` : '';
  return request<Incident[]>(`/incidents${query}`);
}

export function updateIncidentCategory(
  id: string,
  category: IncidentCategory
): Promise<Incident> {
  return request<Incident>(`/incidents/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ category }),
  });
}

export function retryIncidentSync(id: string): Promise<Incident> {
  return request<Incident>(`/incidents/${encodeURIComponent(id)}/retry`, {
    method: 'POST',
  });
}

export function sendSimulatedWebhook(
  payload: IncomingWebhookInput,
  simulation?: { notionError?: string; whatsappError?: string }
): Promise<Incident> {
  const headers: Record<string, string> = {};
  if (simulation?.notionError) {
    headers['x-simulate-notion-error'] = simulation.notionError;
  }
  if (simulation?.whatsappError) {
    headers['x-simulate-whatsapp-error'] = simulation.whatsappError;
  }

  return request<Incident>('/webhooks/incoming-message', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
}

