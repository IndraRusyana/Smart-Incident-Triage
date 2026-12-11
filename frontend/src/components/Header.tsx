import { HealthResponse } from '../types/incident';

interface HeaderProps {
  health: HealthResponse | null;
  healthError: string | null;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenSimulator: () => void;
}

export function Header({
  health,
  healthError,
  isRefreshing,
  onRefresh,
  onOpenSimulator,
}: HeaderProps) {
  const isHealthy = health?.status === 'ok' && health?.database === 'connected';

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Smart Incident Triage
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                isHealthy
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : healthError
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
              title={healthError || (health ? `Last checked: ${health.timestamp}` : 'Checking...')}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isHealthy
                    ? 'bg-emerald-500'
                    : healthError
                      ? 'bg-rose-500'
                      : 'bg-slate-400 animate-pulse'
                }`}
              />
              {isHealthy ? 'API & DB Online' : healthError ? 'API Offline' : 'Checking...'}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            AI-powered customer feedback triage, escalation monitoring &amp; manual override
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            <svg
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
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
            Refresh
          </button>

          <button
            type="button"
            onClick={onOpenSimulator}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Simulate Webhook
          </button>
        </div>
      </div>
    </header>
  );
}

