import { useState } from 'react';
import { CalendarClock, Download, Mail, Send, Trash2 } from 'lucide-react';
import type { NewsletterAdminOverview } from '../types/models';
import { formatItalianDate } from '../utils/catalog';
import { buildSubscribersCsv } from '../utils/newsletter';

interface AdminNewsletterPanelProps {
  token: string;
  overview: NewsletterAdminOverview;
  onRefresh: (next: NewsletterAdminOverview) => void;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

export function AdminNewsletterPanel({
  token,
  overview,
  onRefresh,
  onStatus,
  onError,
}: AdminNewsletterPanelProps) {
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);

  const filteredSubscribers = overview.subscribers.filter((sub) =>
    sub.email.toLowerCase().includes(search.trim().toLowerCase())
  );

  async function handleToggleSchedule(enabled: boolean) {
    setSavingConfig(true);
    try {
      const res = await fetch('/api/admin/newsletter/config', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ enabled }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Impossibile aggiornare la pianificazione newsletter.');
        return;
      }
      onRefresh(data);
      onStatus(
        enabled
          ? 'Invio automatico mensile della newsletter attivato.'
          : 'Invio automatico mensile messo in pausa.'
      );
    } catch {
      onError('Errore di rete durante il salvataggio della pianificazione.');
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleSendDigestNow() {
    setSending(true);
    try {
      const res = await fetch('/api/admin/newsletter/send', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Impossibile eseguire l’invio della newsletter.');
        return;
      }
      if (data.newsletter) {
        onRefresh(data.newsletter);
      }
      onStatus(data.run?.note || 'Controllo invio newsletter completato.');
    } catch {
      onError('Errore di rete durante l’invio newsletter.');
    } finally {
      setSending(false);
    }
  }

  async function handleDeleteSubscriber(id: string, email: string) {
    try {
      const res = await fetch(`/api/admin/newsletter/subscribers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Impossibile rimuovere l’iscritto.');
        return;
      }
      onRefresh(data);
      onStatus(`Iscritto ${email} rimosso dalla lista.`);
    } catch {
      onError('Errore di rete durante la rimozione.');
    }
  }

  function handleExportCsv() {
    const csv = buildSubscribersCsv(overview.subscribers);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iscritti-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Top summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Iscritti attivi</p>
          <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
            {overview.activeCount}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Disiscritti: {overview.unsubscribedCount}
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Alert nuove iscrizioni</p>
          <p className="text-sm font-semibold text-[#0F172A] mt-1.5 break-all">
            {overview.alertRecipient}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Oggetto: Iscrizione newsletter Corsi Digital Marketing
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Novità negli ultimi {overview.config.windowDays} giorni</p>
          <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
            {overview.previewItems.length}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {overview.previewItems.length > 0
              ? 'Pronti per la prossima email mensile'
              : 'Nessuna novità: invio saltato automaticamente'}
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Invio SMTP verso iscritti</p>
          <p
            className={`text-sm font-semibold mt-1.5 ${
              overview.smtpConfigured ? 'text-[#16A34A]' : 'text-amber-700'
            }`}
          >
            {overview.smtpConfigured ? 'SMTP configurato' : 'SMTP da configurare'}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {overview.nextRunAt
              ? `Prossimo controllo: ${formatItalianDate(overview.nextRunAt)}`
              : 'Invio automatico in pausa'}
          </p>
        </div>
      </div>

      {/* Monthly Digest Control & 14-day Preview */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#0F172A] flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-[#0369A1]" aria-hidden="true" />
              <span>Riepilogo mensile: &ldquo;Nuovi corsi disponibili per te!&rdquo;</span>
            </h2>
            <p className="text-xs text-[#64748B] max-w-2xl">
              Ogni {overview.config.intervalDays} giorni il sistema verifica se sono stati aggiunti nuovi corsi o manuali nelle ultime due settimane ({overview.config.windowDays} giorni). Se non ci sono novità, evita automaticamente di inviare l’email alla lista.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
              <input
                type="checkbox"
                checked={overview.config.enabled}
                disabled={savingConfig}
                onChange={(e) => void handleToggleSchedule(e.target.checked)}
                className="rounded border-[#CBD5E1] text-[#0369A1]"
              />
              <span>Invio mensile automatico attivo</span>
            </label>
            <button
              type="button"
              disabled={sending}
              onClick={() => void handleSendDigestNow()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0369A1] hover:bg-[#075985] disabled:opacity-60 rounded-lg"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{sending ? 'Verifica e invio...' : 'Esegui invio mensile ora'}</span>
            </button>
          </div>
        </div>

        {/* Preview of items eligible for next email */}
        <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
          <p className="text-xs font-semibold text-[#0F172A]">
            Anteprima contenuti selezionati (ultimi {overview.config.windowDays} giorni):
          </p>
          {overview.previewItems.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              Nessun nuovo corso o manuale aggiunto negli ultimi {overview.config.windowDays} giorni. In questa condizione l’invio mensile viene saltato automaticamente per non inviare email vuote agli iscritti.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {overview.previewItems.map((item) => (
                <li
                  key={item.id}
                  className="bg-white border border-[#E2E8F0] rounded-lg p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0F172A]">{item.title}</span>
                    <span className="text-[#0369A1] font-medium shrink-0">{item.sourceLabel}</span>
                  </div>
                  <p className="text-[#475569]">{item.shortDescription}</p>
                  <p className="font-mono text-[11px] text-[#64748B] truncate">{item.url}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Subscriber List Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#0369A1]" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Lista iscritti newsletter ({overview.subscribers.length})
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca email..."
              aria-label="Cerca iscritto per email"
              className="px-3 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
            />
            <button
              type="button"
              disabled={overview.subscribers.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#CBD5E1] hover:border-[#94A3B8] disabled:opacity-50 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Esporta CSV</span>
            </button>
          </div>
        </div>

        {filteredSubscribers.length === 0 ? (
          <p className="p-6 text-sm text-[#64748B]">
            Nessun iscritto presente in lista. Gli indirizzi inseriti nel form nel footer appariranno qui automaticamente.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs text-[#475569]">
                  <th className="p-3.5 font-semibold">Email</th>
                  <th className="p-3.5 font-semibold">Stato</th>
                  <th className="p-3.5 font-semibold">Iscritto il</th>
                  <th className="p-3.5 font-semibold">Ultimo invio</th>
                  <th className="p-3.5 font-semibold text-right">Azioni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredSubscribers.map((sub) => (
                  <tr key={sub.id} className="hover:bg-[#F8FAFC]/70">
                    <td className="p-3.5 font-medium text-[#0F172A]">{sub.email}</td>
                    <td className="p-3.5">
                      <span
                        className={`font-semibold ${
                          sub.status === 'active' ? 'text-[#16A34A]' : 'text-[#64748B]'
                        }`}
                      >
                        {sub.status === 'active' ? 'Attivo' : 'Disiscritto'}
                      </span>
                    </td>
                    <td className="p-3.5 text-[#475569]">{formatItalianDate(sub.subscribedAt)}</td>
                    <td className="p-3.5 text-[#475569]">
                      {sub.lastDigestSentAt ? formatItalianDate(sub.lastDigestSentAt) : 'Mai inviata'}
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDeleteSubscriber(sub.id, sub.email)}
                        aria-label={`Rimuovi ${sub.email}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-red-700 hover:bg-red-50 rounded-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Rimuovi</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Send History */}
      {overview.recentRuns.length > 0 && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-[#0F172A]">
            Storico controlli e invii mensili
          </h3>
          <ul className="divide-y divide-[#E2E8F0] text-xs">
            {overview.recentRuns.slice(0, 8).map((run) => (
              <li key={run.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-[#0F172A]">{run.note}</p>
                  <p className="text-[#64748B] mt-0.5">
                    {formatItalianDate(run.runAt)} · Trigger: {run.trigger} · Novità: {run.itemCount} · Inviate: {run.sentCount}/{run.recipientCount}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[#475569] shrink-0">{run.status}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
