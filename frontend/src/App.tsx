import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { IncidentFeed } from './components/IncidentFeed';
import { MetricsCards } from './components/MetricsCards';
import { SimulateWebhookModal } from './components/SimulateWebhookModal';
import {
  fetchHealth,
  fetchIncidents,
  fetchMetrics,
  retryIncidentSync,
  sendSimulatedWebhook,
  updateIncidentCategory,
} from './services/api';
import {
  HealthResponse,
  Incident,
  IncidentCategory,
  IncidentUrgency,
  IncomingWebhookInput,
  Metrics,
} from './types/incident';

type UrgencyFilter = 'ALL' | IncidentUrgency;

interface ToastMessage {
  type: 'success' | 'error';
  text: string;
}

function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedUrgency, setSelectedUrgency] = useState<UrgencyFilter>('ALL');

  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [isSubmittingWebhook, setIsSubmittingWebhook] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadDashboard = useCallback(
    async (urgencyFilter: UrgencyFilter) => {
      setIsLoading(true);

      const [healthRes, metricsRes, incidentsRes] = await Promise.allSettled([
        fetchHealth(),
        fetchMetrics(),
        fetchIncidents(urgencyFilter === 'ALL' ? undefined : urgencyFilter),
      ]);

      if (healthRes.status === 'fulfilled') {
        setHealth(healthRes.value);
        setHealthError(null);
      } else {
        setHealth(null);
        setHealthError(
          healthRes.reason instanceof Error
            ? healthRes.reason.message
            : 'Unable to reach API'
        );
      }

      if (metricsRes.status === 'fulfilled') {
        setMetrics(metricsRes.value);
      }

      if (incidentsRes.status === 'fulfilled') {
        setIncidents(incidentsRes.value);
      } else {
        showToast(
          'error',
          incidentsRes.reason instanceof Error
            ? incidentsRes.reason.message
            : 'Failed to load incidents'
        );
      }

      setIsLoading(false);
    },
    [showToast]
  );

  useEffect(() => {
    void loadDashboard(selectedUrgency);
  }, [loadDashboard, selectedUrgency]);

  const handleCategoryChange = async (id: string, category: IncidentCategory) => {
    setUpdatingId(id);
    try {
      const updated = await updateIncidentCategory(id, category);
      setIncidents((prev) => prev.map((item) => (item.id === id ? updated : item)));
      const updatedMetrics = await fetchMetrics();
      setMetrics(updatedMetrics);
      showToast('success', `Category updated to "${category}" (manual override).`);
    } catch (error) {
      showToast(
        'error',
        error instanceof Error ? error.message : 'Failed to update category'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRetrySync = async (id: string) => {
    setRetryingId(id);
    try {
      const updated = await retryIncidentSync(id);
      setIncidents((prev) => prev.map((item) => (item.id === id ? updated : item)));
      const stillFailed =
        updated.notion_sync_status === 'FAILED' ||
        updated.whatsapp_sync_status === 'FAILED';
      showToast(
        stillFailed ? 'error' : 'success',
        stillFailed
          ? 'Retry completed, but one or more integrations still failed.'
          : 'Third-party sync retry succeeded.'
      );
    } catch (error) {
      showToast(
        'error',
        error instanceof Error ? error.message : 'Failed to retry sync'
      );
    } finally {
      setRetryingId(null);
    }
  };

  const handleSimulateWebhook = async (
    payload: IncomingWebhookInput,
    simulation: { notionError?: string; whatsappError?: string }
  ) => {
    setIsSubmittingWebhook(true);
    try {
      const created = await sendSimulatedWebhook(payload, simulation);
      setIsSimulatorOpen(false);
      await loadDashboard(selectedUrgency);
      showToast(
        'success',
        `Incident ${created.message_id} triaged as ${created.category} (${created.urgency}).`
      );
    } catch (error) {
      showToast(
        'error',
        error instanceof Error ? error.message : 'Failed to process webhook'
      );
    } finally {
      setIsSubmittingWebhook(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        health={health}
        healthError={healthError}
        isRefreshing={isLoading}
        onRefresh={() => void loadDashboard(selectedUrgency)}
        onOpenSimulator={() => setIsSimulatorOpen(true)}
      />

      {toast && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div
            className={`rounded-lg border px-4 py-3 text-sm font-medium flex items-center justify-between shadow-sm ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-4 text-xs underline opacity-75 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <MetricsCards metrics={metrics} isLoading={isLoading} />

        <IncidentFeed
          incidents={incidents}
          selectedUrgency={selectedUrgency}
          isLoading={isLoading}
          updatingId={updatingId}
          retryingId={retryingId}
          onSelectUrgency={setSelectedUrgency}
          onCategoryChange={handleCategoryChange}
          onRetrySync={handleRetrySync}
          onOpenSimulator={() => setIsSimulatorOpen(true)}
        />
      </main>

      <SimulateWebhookModal
        isOpen={isSimulatorOpen}
        isSubmitting={isSubmittingWebhook}
        onClose={() => setIsSimulatorOpen(false)}
        onSubmit={handleSimulateWebhook}
      />
    </div>
  );
}

export default App;
