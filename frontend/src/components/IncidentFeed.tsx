import { Incident, IncidentCategory, IncidentUrgency } from '../types/incident';
import { IncidentCard } from './IncidentCard';

type UrgencyFilter = 'ALL' | IncidentUrgency;

const FILTER_OPTIONS: Array<{ label: string; value: UrgencyFilter }> = [
  { label: 'All', value: 'ALL' },
  { label: 'Critical', value: 'Critical' },
  { label: 'High', value: 'High' },
  { label: 'Medium', value: 'Medium' },
  { label: 'Low', value: 'Low' },
];

interface IncidentFeedProps {
  incidents: Incident[];
  selectedUrgency: UrgencyFilter;
  isLoading: boolean;
  updatingId: string | null;
  retryingId: string | null;
  onSelectUrgency: (urgency: UrgencyFilter) => void;
  onCategoryChange: (id: string, category: IncidentCategory) => void;
  onRetrySync: (id: string) => void;
  onOpenSimulator: () => void;
}

export function IncidentFeed({
  incidents,
  selectedUrgency,
  isLoading,
  updatingId,
  retryingId,
  onSelectUrgency,
  onCategoryChange,
  onRetrySync,
  onOpenSimulator,
}: IncidentFeedProps) {
  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Incident Feed</h2>
          <p className="text-xs text-slate-500">
            Showing {incidents.length} incident{incidents.length === 1 ? '' : 's'} sorted by
            newest first
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-lg border border-slate-200 shadow-sm">
          {FILTER_OPTIONS.map((option) => {
            const isActive = selectedUrgency === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onSelectUrgency(option.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading && incidents.length === 0 ? (
        <div className="rounded-xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading incidents...
        </div>
      ) : incidents.length === 0 ? (
        <div className="rounded-xl bg-white border border-dashed border-slate-300 p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">
            No incidents found{selectedUrgency !== 'ALL' ? ` for urgency "${selectedUrgency}"` : ''}.
          </p>
          <p className="text-xs text-slate-500">
            Send a webhook payload to <code className="bg-slate-100 px-1.5 py-0.5 rounded">POST /api/webhooks/incoming-message</code> or use the simulator.
          </p>
          <button
            type="button"
            onClick={onOpenSimulator}
            className="inline-flex items-center rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Simulate Incoming Message
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {incidents.map((incident) => (
            <IncidentCard
              key={incident.id}
              incident={incident}
              isUpdatingCategory={updatingId === incident.id}
              isRetrying={retryingId === incident.id}
              onCategoryChange={onCategoryChange}
              onRetrySync={onRetrySync}
            />
          ))}
        </div>
      )}
    </section>
  );
}

