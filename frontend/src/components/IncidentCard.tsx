import {
  CATEGORIES,
  Incident,
  IncidentCategory,
  IncidentSentiment,
  IncidentUrgency,
  SyncStatus,
} from '../types/incident';

interface IncidentCardProps {
  incident: Incident;
  isUpdatingCategory: boolean;
  isRetrying: boolean;
  onCategoryChange: (id: string, category: IncidentCategory) => void;
  onRetrySync: (id: string) => void;
}

const URGENCY_STYLES: Record<IncidentUrgency, string> = {
  Critical: 'bg-rose-100 text-rose-800 border-rose-200',
  High: 'bg-orange-100 text-orange-800 border-orange-200',
  Medium: 'bg-amber-100 text-amber-800 border-amber-200',
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
};

const SENTIMENT_STYLES: Record<IncidentSentiment, string> = {
  Negative: 'bg-rose-50 text-rose-700 border-rose-200',
  Neutral: 'bg-slate-50 text-slate-700 border-slate-200',
  Positive: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const SYNC_STYLES: Record<SyncStatus, string> = {
  SUCCESS: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  SKIPPED: 'bg-slate-100 text-slate-500 border-slate-200',
};

function formatDateTime(isoString: string): string {
  try {
    return new Date(isoString).toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return isoString;
  }
}

export function IncidentCard({
  incident,
  isUpdatingCategory,
  isRetrying,
  onCategoryChange,
  onRetrySync,
}: IncidentCardProps) {
  const hasFailedSync =
    incident.notion_sync_status === 'FAILED' ||
    incident.whatsapp_sync_status === 'FAILED';

  return (
    <article className="rounded-xl bg-white border border-slate-200 shadow-sm p-5 space-y-4 hover:border-slate-300 transition-colors">
      {/* Top Row: Customer Info & Urgency/Sentiment Badges */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              {incident.customer_name}
            </h3>
            <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
              {incident.sender_phone}
            </span>
            <span className="text-xs font-mono text-slate-400">
              #{incident.message_id}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Received: {formatDateTime(incident.received_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${URGENCY_STYLES[incident.urgency]}`}
          >
            {incident.urgency}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${SENTIMENT_STYLES[incident.sentiment]}`}
          >
            {incident.sentiment}
          </span>
          {incident.is_manual_override && (
            <span className="inline-flex items-center rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
              Manual Override
            </span>
          )}
        </div>
      </div>

      {/* Message & AI Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            Raw Customer Message
          </p>
          <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
            {incident.message_text}
          </p>
        </div>

        <div className="rounded-lg bg-indigo-50/50 border border-indigo-100 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-500 mb-1">
            AI Triage Summary
          </p>
          <p className="text-sm text-slate-800 leading-relaxed">{incident.summary}</p>
        </div>
      </div>

      {/* Error Box (if any) */}
      {incident.last_error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800">
          <span className="font-semibold">Last Sync Error: </span>
          <span className="font-mono break-all">{incident.last_error}</span>
        </div>
      )}

      {/* Bottom Row: Category Override & Integration Sync Controls */}
      <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <label
            htmlFor={`category-${incident.id}`}
            className="text-xs font-medium text-slate-600"
          >
            Category:
          </label>
          <select
            id={`category-${incident.id}`}
            value={incident.category}
            disabled={isUpdatingCategory}
            onChange={(e) =>
              onCategoryChange(incident.id, e.target.value as IncidentCategory)
            }
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {isUpdatingCategory && (
            <span className="text-xs text-indigo-600">Saving...</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium ${SYNC_STYLES[incident.notion_sync_status]}`}
          >
            Notion: <strong>{incident.notion_sync_status}</strong>
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium ${SYNC_STYLES[incident.whatsapp_sync_status]}`}
          >
            WhatsApp: <strong>{incident.whatsapp_sync_status}</strong>
          </span>
          {incident.retry_count > 0 && (
            <span className="text-xs text-slate-500 px-1">
              Retries: <strong className="text-slate-700">{incident.retry_count}</strong>
            </span>
          )}

          {hasFailedSync && (
            <button
              type="button"
              onClick={() => onRetrySync(incident.id)}
              disabled={isRetrying}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-700 disabled:opacity-50 transition-colors"
            >
              <svg
                className={`h-3.5 w-3.5 ${isRetrying ? 'animate-spin' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              {isRetrying ? 'Retrying...' : 'Retry Sync'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

