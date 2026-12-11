import { CATEGORIES, IncidentCategory, Metrics } from '../types/incident';

interface MetricsCardsProps {
  metrics: Metrics | null;
  isLoading: boolean;
}

const CATEGORY_COLORS: Record<IncidentCategory, string> = {
  'Bug/Technical Issue': 'bg-rose-500',
  Billing: 'bg-amber-500',
  'Feature Request': 'bg-indigo-500',
  'General Inquiry': 'bg-slate-400',
};

export function MetricsCards({ metrics, isLoading }: MetricsCardsProps) {
  const total = metrics?.total_messages ?? 0;
  const highCritical = metrics?.high_critical_count ?? 0;
  const highCriticalPct = total > 0 ? Math.round((highCritical / total) * 100) : 0;

  return (
    <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
      <div className="md:col-span-3 rounded-xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Messages
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {isLoading && !metrics ? '—' : total}
          </p>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          All triaged webhook messages stored in PostgreSQL
        </p>
      </div>

      <div className="md:col-span-3 rounded-xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              High &amp; Critical
            </p>
            <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700">
              {highCriticalPct}%
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold text-rose-600">
            {isLoading && !metrics ? '—' : highCritical}
          </p>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Escalated to Notion &amp; WhatsApp Auto-Reply
        </p>
      </div>

      <div className="md:col-span-6 rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          Category Distribution
        </p>
        <div className="space-y-2.5">
          {CATEGORIES.map((category) => {
            const count = metrics?.category_distribution?.[category] ?? 0;
            const widthPct = total > 0 ? Math.round((count / total) * 100) : 0;

            return (
              <div key={category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{category}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {count} <span className="text-slate-400 font-normal">({widthPct}%)</span>
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${CATEGORY_COLORS[category]}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

