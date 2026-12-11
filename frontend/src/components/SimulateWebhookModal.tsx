import { FormEvent, useState } from 'react';
import { IncomingWebhookInput } from '../types/incident';

interface SimulateWebhookModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (
    payload: IncomingWebhookInput,
    simulation: { notionError?: string; whatsappError?: string }
  ) => Promise<void>;
}

const SAMPLE_PRESETS = [
  {
    label: 'Critical Crash',
    customer_name: 'Budi Santoso',
    sender_phone: '+6281234567890',
    message_text:
      'Aplikasi selalu force close saat saya klik tombol bayar! Tolong segera diperbaiki.',
  },
  {
    label: 'Billing Double Charge',
    customer_name: 'Siti Rahma',
    sender_phone: '+6281298765432',
    message_text:
      'Saldo saya terpotong dua kali untuk tagihan bulan ini, mohon refund segera.',
  },
  {
    label: 'Feature Request',
    customer_name: 'Andi Wijaya',
    sender_phone: '+6285611223344',
    message_text:
      'Halo tim, saya sarankan tambahkan fitur dark mode dan export laporan ke PDF.',
  },
  {
    label: 'General Inquiry',
    customer_name: 'Dewi Lestari',
    sender_phone: '+6287755443322',
    message_text: 'Halo, jam operasional customer support hari Sabtu sampai jam berapa ya?',
  },
];

function generateMessageId(): string {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `MSG-${new Date().getFullYear()}-${random}`;
}

export function SimulateWebhookModal({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: SimulateWebhookModalProps) {
  const [messageId, setMessageId] = useState(generateMessageId);
  const [customerName, setCustomerName] = useState(SAMPLE_PRESETS[0].customer_name);
  const [senderPhone, setSenderPhone] = useState(SAMPLE_PRESETS[0].sender_phone);
  const [messageText, setMessageText] = useState(SAMPLE_PRESETS[0].message_text);
  const [notionError, setNotionError] = useState('');
  const [whatsappError, setWhatsappError] = useState('');

  if (!isOpen) return null;

  const applyPreset = (preset: (typeof SAMPLE_PRESETS)[number]) => {
    setMessageId(generateMessageId());
    setCustomerName(preset.customer_name);
    setSenderPhone(preset.sender_phone);
    setMessageText(preset.message_text);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(
      {
        message_id: messageId.trim(),
        sender_phone: senderPhone.trim(),
        customer_name: customerName.trim(),
        message_text: messageText.trim(),
        timestamp: new Date().toISOString(),
      },
      {
        notionError: notionError || undefined,
        whatsappError: whatsappError || undefined,
      }
    );
    setMessageId(generateMessageId());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="simulate-modal-title"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="simulate-modal-title" className="text-base font-semibold text-slate-900">
              Simulate Incoming Webhook
            </h2>
            <p className="text-xs text-slate-500">
              Sends a payload to <code className="font-mono">POST /api/webhooks/incoming-message</code>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <p className="text-xs font-medium text-slate-600 mb-2">Quick Presets:</p>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Message ID
              </label>
              <input
                type="text"
                required
                value={messageId}
                onChange={(e) => setMessageId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Sender Phone
              </label>
              <input
                type="text"
                required
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Customer Name
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Message Text
            </label>
            <textarea
              required
              rows={3}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
            <p className="text-xs font-semibold text-slate-700">
              Optional: Simulate Third-Party Sync Failure (High/Critical only)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Notion Sync</label>
                <select
                  value={notionError}
                  onChange={(e) => setNotionError(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Normal (Success)</option>
                  <option value="429">Simulate 429 Rate Limit</option>
                  <option value="500">Simulate 500 Server Error</option>
                  <option value="timeout">Simulate Network Timeout</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">WhatsApp Sync</label>
                <select
                  value={whatsappError}
                  onChange={(e) => setWhatsappError(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Normal (Success)</option>
                  <option value="429">Simulate 429 Rate Limit</option>
                  <option value="500">Simulate 500 Server Error</option>
                  <option value="timeout">Simulate Network Timeout</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {isSubmitting ? 'Processing...' : 'Send Webhook'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

