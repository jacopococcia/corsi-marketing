import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CheckCircle2, ExternalLink, LogOut, Play, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import type {
  AnalyticsSummary,
  Book,
  Category,
  Course,
  CourseSource,
  ImportLog,
  NewsletterAdminOverview,
  WeeklySyncStatus,
} from '../types/models';
import { usePortal } from '../context/PortalContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatItalianDate } from '../utils/catalog';
import { Breadcrumbs, LoadingState } from '../components/PortalPrimitives';
import { AdminNewsletterPanel } from '../components/AdminNewsletterPanel';

type AdminTab = 'courses' | 'books' | 'import' | 'newsletter' | 'audit';

export function AdminPage() {
  const { reloadCatalog } = usePortal();

  usePageMeta({
    title: 'Pannello amministrativo',
    description: 'Area redazionale protetta per la gestione di corsi, libri, importazioni autorizzate e verifica dei link affiliati.',
    canonicalPath: '/admin',
    robots: 'noindex, nofollow',
  });

  // Token held strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    configuredViaEnv: boolean;
    claimed: boolean;
  }>({ loading: true, configuredViaEnv: false, claimed: false });

  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<AdminTab>('courses');
  const [courses, setCourses] = useState<Course[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [importLogs, setImportLogs] = useState<ImportLog[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Course editing modal/inline state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDesc, setEditDesc] = useState('');

  // Manual course creation / ethical URL inspect state
  const [inspectUrl, setInspectUrl] = useState('');
  const [inspectSource, setInspectSource] = useState<CourseSource>('corsi-it');
  const [inspecting, setInspecting] = useState(false);

  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseSource, setNewCourseSource] = useState<CourseSource>('corsi-it');
  const [newCourseUrl, setNewCourseUrl] = useState('');
  const [newCourseDesc, setNewCourseDesc] = useState('');
  const [newCourseCategory, setNewCourseCategory] = useState('cat-seo');
  const [newCourseDuration, setNewCourseDuration] = useState('8 ore');
  const [newCourseLevel, setNewCourseLevel] = useState<'Base' | 'Intermedio' | 'Avanzato' | 'Tutti i livelli'>('Base');

  // New Book form state
  const [newBookAsin, setNewBookAsin] = useState('');
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState('');
  const [newBookPublisher, setNewBookPublisher] = useState('');
  const [newBookDesc, setNewBookDesc] = useState('');
  const [newBookCategory, setNewBookCategory] = useState('cat-seo');

  const [auditResult, setAuditResult] = useState<{ checked: number; issues: string[] } | null>(null);
  const [scheduler, setScheduler] = useState<WeeklySyncStatus | null>(null);
  const [newsletter, setNewsletter] = useState<NewsletterAdminOverview | null>(null);
  const [syncRunning, setSyncRunning] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);

  const checkStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status');
      const data = await res.json();
      setAuthStatus({
        loading: false,
        configuredViaEnv: Boolean(data.configuredViaEnv),
        claimed: Boolean(data.claimed),
      });
    } catch {
      setAuthStatus({ loading: false, configuredViaEnv: false, claimed: false });
    }
  }, []);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  const loadOverview = useCallback(async (authToken: string) => {
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        if (res.status === 401) {
          setToken(null);
        }
        return;
      }
      const data = await res.json();
      setCourses(data.courses ?? []);
      setBooks(data.books ?? []);
      setCategories(data.categories ?? []);
      setImportLogs(data.importLogs ?? []);
      setAnalytics(data.analytics ?? null);
      setScheduler(data.scheduler ?? null);
      setNewsletter(data.newsletter ?? null);
    } catch {
      setErrorMessage('Errore nel caricamento dei dati redazionali.');
    }
  }, []);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    const endpoint = authStatus.claimed ? '/api/admin/login' : '/api/admin/claim';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Accesso non riuscito.');
        return;
      }
      setToken(data.token);
      setPasswordInput('');
      setAuthStatus((prev) => ({ ...prev, claimed: true }));
      await loadOverview(data.token);
    } catch {
      setAuthError('Errore di rete durante la verifica.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    if (token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken(null);
  }

  async function handleToggleCourseField(course: Course, field: 'isActive' | 'isFeatured' | 'isRecommended') {
    if (!token) return;
    setStatusMessage(null);
    setErrorMessage(null);
    const res = await fetch(`/api/admin/courses/${course.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ [field]: !course[field] }),
    });
    if (res.ok) {
      await loadOverview(token);
      await reloadCatalog();
      setStatusMessage('Scheda corso aggiornata.');
    } else {
      const data = await res.json().catch(() => ({}));
      setErrorMessage(data.error || 'Aggiornamento fallito.');
    }
  }

  async function handleSaveDescription(courseId: string) {
    if (!token) return;
    setStatusMessage(null);
    setErrorMessage(null);
    const res = await fetch(`/api/admin/courses/${courseId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ rewrittenDescription: editDesc }),
    });
    if (res.ok) {
      setEditingId(null);
      await loadOverview(token);
      await reloadCatalog();
      setStatusMessage('Descrizione editoriale salvata.');
    } else {
      const data = await res.json().catch(() => ({}));
      setErrorMessage(data.error || 'Salvataggio non riuscito.');
    }
  }

  async function handleDeleteCourse(courseId: string) {
    if (!token) return;
    const res = await fetch(`/api/admin/courses/${courseId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadOverview(token);
      await reloadCatalog();
      setStatusMessage('Corso rimosso dal catalogo.');
    }
  }

  async function handleInspectUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setInspecting(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/admin/import/inspect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ url: inspectUrl, source: inspectSource }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Ispezione bloccata o non disponibile.');
        await loadOverview(token);
        return;
      }
      setNewCourseTitle(data.extracted.title || '');
      setNewCourseSource(data.extracted.source);
      setNewCourseUrl(data.extracted.originalUrl);
      setNewCourseDesc(data.extracted.originalDescription || '');
      setStatusMessage(
        `Metadati estratti nel rispetto di robots.txt (${data.extracted.robotsNote}). Rivedi e riscrivi la descrizione prima di salvare.`
      );
      await loadOverview(token);
    } catch {
      setErrorMessage('Errore di rete durante l’ispezione.');
    } finally {
      setInspecting(false);
    }
  }

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setStatusMessage(null);
    setErrorMessage(null);
    const res = await fetch('/api/admin/courses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: newCourseTitle,
        source: newCourseSource,
        originalUrl: newCourseUrl,
        rewrittenDescription: newCourseDesc,
        categoryIds: [newCourseCategory],
        duration: newCourseDuration || null,
        level: newCourseLevel,
        isDemo: false,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMessage(data.error || 'Impossibile creare la scheda corso.');
      return;
    }
    setNewCourseTitle('');
    setNewCourseUrl('');
    setNewCourseDesc('');
    setStatusMessage(
      data.updatedExisting
        ? 'Corso esistente aggiornato senza creare duplicati.'
        : 'Nuova scheda corso importata con link affiliato verificato.'
    );
    await loadOverview(token);
    await reloadCatalog();
  }

  async function handleCreateBook(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setStatusMessage(null);
    setErrorMessage(null);
    const res = await fetch('/api/admin/books', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        asin: newBookAsin,
        title: newBookTitle,
        author: newBookAuthor,
        publisher: newBookPublisher || null,
        description: newBookDesc,
        categoryIds: [newBookCategory],
        isDemo: false,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMessage(data.error || 'Impossibile aggiungere il libro.');
      return;
    }
    setNewBookAsin('');
    setNewBookTitle('');
    setNewBookAuthor('');
    setNewBookPublisher('');
    setNewBookDesc('');
    setStatusMessage('Manuale aggiunto con link affiliato Amazon Italia (?tag=280177-21).');
    await loadOverview(token);
    await reloadCatalog();
  }

  async function handleAuditLinks() {
    if (!token) return;
    setStatusMessage(null);
    setErrorMessage(null);
    const res = await fetch('/api/admin/audit-links', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) {
      setAuditResult({ checked: data.checked, issues: data.issues ?? [] });
      await loadOverview(token);
    }
  }

  async function handleUpdateSchedule(patch: {
    enabled?: boolean;
    intervalDays?: number;
    maxNewPerRun?: number;
  }) {
    if (!token) return;
    setSavingSchedule(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/admin/scheduler', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Impossibile aggiornare la pianificazione settimanale.');
        return;
      }
      setScheduler(data.status);
      setStatusMessage('Pianificazione settimanale aggiornata.');
    } catch {
      setErrorMessage('Errore di rete durante il salvataggio della pianificazione.');
    } finally {
      setSavingSchedule(false);
    }
  }

  async function handleRunWeeklySyncNow() {
    if (!token) return;
    setSyncRunning(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/admin/scheduler/run', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Sincronizzazione non riuscita.');
        return;
      }
      setScheduler(data.status);
      const added = data.summary?.addedCourses?.length ?? 0;
      const excluded = data.summary?.excludedOffTopic ?? 0;
      setStatusMessage(
        added > 0
          ? `Controllo completato: aggiunti ${added} nuovi corsi di digital marketing con link affiliati (${excluded} contenuti fuori tema esclusi).`
          : `Controllo completato: nessun nuovo corso idoneo da aggiungere (${excluded} contenuti fuori tema esclusi, duplicati ignorati).`
      );
      await loadOverview(token);
      await reloadCatalog();
    } catch {
      setErrorMessage('Errore di rete durante la sincronizzazione.');
    } finally {
      setSyncRunning(false);
    }
  }

  if (authStatus.loading) return <LoadingState label="Verifica accesso area redazionale..." />;

  if (!token) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Area redazione' }]} />
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-[#0369A1]" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold text-[#0F172A]">
              {authStatus.claimed ? 'Accesso area redazione' : 'Configura password amministratore'}
            </h1>
          </div>
          <p className="text-sm text-[#475569] leading-relaxed">
            {authStatus.claimed
              ? 'Inserisci la password amministratore configurata sul server per gestire corsi, libri, importazioni e controllo link.'
              : 'Prima configurazione locale: imposta una password sicura (almeno 8 caratteri) per proteggere il pannello. In produzione puoi impostare la variabile d’ambiente ADMIN_PASSWORD.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                {authStatus.claimed ? 'Password amministratore' : 'Nuova password amministratore (min. 8 caratteri)'}
              </label>
              <input
                id="admin-password"
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                required
                minLength={authStatus.claimed ? 1 : 8}
                autoComplete={authStatus.claimed ? 'current-password' : 'new-password'}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#0369A1] hover:bg-[#075985] disabled:opacity-60 rounded-lg transition-colors"
            >
              {authSubmitting
                ? 'Verifica in corso...'
                : authStatus.claimed
                ? 'Accedi al pannello'
                : 'Salva password e accedi'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const mainCategories = categories.filter((c) => c.parentId === null);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Area redazione' }]} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0] mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0F172A]">
            Pannello redazionale e importazione
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Gestione corsi, libri Amazon Italia, importazione etica conforme a robots.txt e verifica link affiliati.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] hover:border-[#94A3B8] rounded-lg self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Esci</span>
        </button>
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label="Sezioni pannello admin" className="flex flex-wrap gap-1 p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg mb-6 w-fit">
        {(
          [
            { id: 'courses', label: `Corsi (${courses.length})` },
            { id: 'books', label: `Libri (${books.length})` },
            { id: 'import', label: 'Importazione e Sync' },
            { id: 'newsletter', label: `Newsletter (${newsletter?.activeCount ?? 0})` },
            { id: 'audit', label: 'Link Audit e Statistiche' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === item.id ? 'bg-[#0369A1] text-white' : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {statusMessage && (
        <div role="status" className="mb-5 p-3.5 rounded-lg bg-[#F0FDF4] border border-[#16A34A]/30 text-xs font-medium text-[#16A34A]">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div role="alert" className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {errorMessage}
        </div>
      )}

      {/* TAB 1: Courses Table */}
      {tab === 'courses' && (
        <div className="overflow-x-auto bg-white border border-[#E2E8F0] rounded-xl">
          <table className="w-full min-w-[780px] text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs text-[#475569]">
                <th className="p-4 font-semibold">Corso (Titolo originale)</th>
                <th className="p-4 font-semibold">Fonte</th>
                <th className="p-4 font-semibold">Stato</th>
                <th className="p-4 font-semibold">Evidenza</th>
                <th className="p-4 font-semibold">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {courses.map((course) => (
                <tr key={course.id}>
                  <td className="p-4 max-w-md">
                    <p className="font-medium text-[#0F172A]">{course.title}</p>
                    <p className="text-xs text-[#64748B] truncate mt-0.5">{course.affiliateUrl}</p>
                    {editingId === course.id && (
                      <div className="mt-3 space-y-2">
                        <label htmlFor={`edit-desc-${course.id}`} className="block text-xs font-semibold text-[#0F172A]">
                          Revisione descrizione editoriale
                        </label>
                        <textarea
                          id={`edit-desc-${course.id}`}
                          rows={3}
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="w-full p-2.5 text-xs border border-[#CBD5E1] rounded-lg"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveDescription(course.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0369A1] rounded-md"
                          >
                            Salva testo
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1.5 text-xs font-medium text-[#475569] border border-[#CBD5E1] rounded-md"
                          >
                            Annulla
                          </button>
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="p-4 text-xs text-[#475569]">{course.sourceName}</td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => handleToggleCourseField(course, 'isActive')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border ${
                        course.isActive
                          ? 'text-[#16A34A] border-[#16A34A]/40 bg-[#F0FDF4]'
                          : 'text-[#64748B] border-[#CBD5E1] bg-[#F8FAFC]'
                      }`}
                    >
                      {course.isActive ? 'Attivo' : 'Disattivato'}
                    </button>
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => handleToggleCourseField(course, 'isFeatured')}
                      className="text-xs font-medium text-[#0369A1] underline"
                    >
                      {course.isFeatured ? 'In evidenza' : 'Standard'}
                    </button>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(course.id);
                          setEditDesc(course.rewrittenDescription);
                        }}
                        className="text-[#0369A1] hover:underline font-medium"
                      >
                        Modifica testo
                      </button>
                      <Link
                        to={`/corsi/${course.slug}`}
                        className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0F172A]"
                      >
                        <span>Anteprima</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteCourse(course.id)}
                        aria-label={`Elimina ${course.title}`}
                        className="text-red-700 hover:text-red-900 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: Books Management */}
      {tab === 'books' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Aggiungi manuale Amazon Italia
            </h2>
            <p className="text-xs text-[#64748B]">
              Il link affiliato viene generato automaticamente nel formato <code className="font-mono">https://www.amazon.it/dp/ASIN/?tag=280177-21</code>. Inserisci solo ASIN verificati.
            </p>
            <form onSubmit={handleCreateBook} className="space-y-3">
              <div>
                <label htmlFor="book-asin" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  ASIN (10 caratteri)
                </label>
                <input
                  id="book-asin"
                  value={newBookAsin}
                  onChange={(e) => setNewBookAsin(e.target.value)}
                  placeholder="es. 8820394057"
                  required
                  className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="book-title" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Titolo originale del libro
                </label>
                <input
                  id="book-title"
                  value={newBookTitle}
                  onChange={(e) => setNewBookTitle(e.target.value)}
                  required
                  className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="book-author" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Autore
                  </label>
                  <input
                    id="book-author"
                    value={newBookAuthor}
                    onChange={(e) => setNewBookAuthor(e.target.value)}
                    required
                    className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="book-pub" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Editore
                  </label>
                  <input
                    id="book-pub"
                    value={newBookPublisher}
                    onChange={(e) => setNewBookPublisher(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="book-cat" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Categoria
                </label>
                <select
                  id="book-cat"
                  value={newBookCategory}
                  onChange={(e) => setNewBookCategory(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  {mainCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="book-desc" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Descrizione editoriale fedele
                </label>
                <textarea
                  id="book-desc"
                  rows={3}
                  value={newBookDesc}
                  onChange={(e) => setNewBookDesc(e.target.value)}
                  required
                  className="w-full p-3 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="w-full px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg"
              >
                Aggiungi manuale
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="p-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <h2 className="font-display text-sm font-semibold text-[#0F172A]">
                Manuali in catalogo ({books.length})
              </h2>
            </div>
            <ul className="divide-y divide-[#E2E8F0]">
              {books.map((book) => (
                <li key={book.id} className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{book.title}</p>
                    <p className="text-xs text-[#64748B]">
                      {book.author} · ASIN: <span className="font-mono">{book.asin}</span>
                    </p>
                    <p className="text-xs text-[#0369A1] font-mono mt-1 break-all">{book.affiliateUrl}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 3: Ethical Importer & Sync */}
      {tab === 'import' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            {/* Step 0: Automatic Weekly Scheduled Discovery */}
            {scheduler && (
              <section
                data-testid="weekly-sync-panel"
                className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CalendarClock className="w-5 h-5 text-[#0369A1]" aria-hidden="true" />
                      <h2 className="font-display text-lg font-bold text-[#0F172A]">
                        Controllo schedulato settimanale
                      </h2>
                    </div>
                    <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                      Verifica automaticamente le sitemap ufficiali di Corsi.it e Lezione Online ogni {scheduler.config.intervalDays} giorni nel rispetto di <code className="font-mono">robots.txt</code>, aggiungendo solo nuovi corsi pertinenti al digital marketing con link affiliati e descrizioni editoriali migliorate.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingSchedule}
                    onClick={() => handleUpdateSchedule({ enabled: !scheduler.config.enabled })}
                    className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg border whitespace-nowrap ${
                      scheduler.config.enabled
                        ? 'text-[#16A34A] border-[#16A34A]/40 bg-[#F0FDF4]'
                        : 'text-[#64748B] border-[#CBD5E1] bg-[#F8FAFC]'
                    }`}
                  >
                    {scheduler.config.enabled ? 'Attivo (ogni settimana)' : 'In pausa'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <p className="text-[#64748B]">Ultimo controllo</p>
                    <p className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                      {scheduler.lastRunAt ? formatItalianDate(scheduler.lastRunAt) : 'Non ancora eseguito'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <p className="text-[#64748B]">Prossimo controllo</p>
                    <p className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                      {scheduler.nextRunAt ? formatItalianDate(scheduler.nextRunAt) : 'Schedulazione in pausa'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <label htmlFor="weekly-max-new" className="block text-[#64748B]">
                      Nuovi corsi max / ciclo
                    </label>
                    <select
                      id="weekly-max-new"
                      disabled={savingSchedule}
                      value={scheduler.config.maxNewPerRun}
                      onChange={(e) => handleUpdateSchedule({ maxNewPerRun: Number(e.target.value) })}
                      className="mt-1 w-full px-2 py-1 text-xs font-semibold text-[#0F172A] bg-white border border-[#CBD5E1] rounded"
                    >
                      <option value={2}>2 nuovi corsi</option>
                      <option value={4}>4 nuovi corsi</option>
                      <option value={6}>6 nuovi corsi</option>
                      <option value={10}>10 nuovi corsi</option>
                    </select>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Criteri tematici esclusivi (filtro anti-fuori tema attivo)
                  </p>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {scheduler.allowedTopics.join(' · ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    data-testid="run-weekly-sync-btn"
                    disabled={syncRunning || scheduler.isRunning}
                    onClick={handleRunWeeklySyncNow}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#0369A1] hover:bg-[#075985] disabled:opacity-60 rounded-lg transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {syncRunning || scheduler.isRunning
                        ? 'Ricerca nuovi corsi in corso...'
                        : 'Esegui controllo e aggiungi nuovi corsi ora'}
                    </span>
                  </button>
                  <span className="text-xs text-[#64748B]">
                    Endpoint webhook settimanale: <code className="font-mono">POST /api/cron/weekly-sync</code>
                  </span>
                </div>

                {scheduler.lastSummary && (
                  <div className="p-3.5 rounded-lg bg-[#F0F9FF] border border-[#0369A1]/20 text-xs space-y-2">
                    <p className="font-semibold text-[#0F172A] tabular-nums">
                      Esito ultimo controllo: +{scheduler.lastSummary.addedCourses.length} nuovi corsi ·{' '}
                      {scheduler.lastSummary.skippedDuplicates} già presenti ·{' '}
                      {scheduler.lastSummary.excludedOffTopic} esclusi fuori tema
                    </p>
                    {scheduler.lastSummary.addedCourses.length > 0 && (
                      <ul className="space-y-1 text-[#0369A1]">
                        {scheduler.lastSummary.addedCourses.map((c) => (
                          <li key={c.id}>
                            <Link to={`/corsi/${c.slug}`} className="underline font-medium">
                              {c.title}
                            </Link>{' '}
                            <span className="text-[#64748B]">({c.source})</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Step 1: Ethical URL Inspector */}
            <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                1. Ispezione etica URL singolo (lato server)
              </h2>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Verifica automaticamente <code className="font-mono">robots.txt</code> e limita le richieste ai soli domini autorizzati (corsi.it e lezione-online.it) con rate limiting. Se la fonte vieta la lettura automatica, utilizza direttamente il modulo manuale qui sotto.
              </p>
              <form onSubmit={handleInspectUrl} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="inspect-source" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Piattaforma
                    </label>
                    <select
                      id="inspect-source"
                      value={inspectSource}
                      onChange={(e) => setInspectSource(e.target.value as CourseSource)}
                      className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                    >
                      <option value="corsi-it">Corsi.it</option>
                      <option value="lezione-online">Lezione Online</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="inspect-url" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      URL della pagina del singolo corso
                    </label>
                    <input
                      id="inspect-url"
                      type="url"
                      value={inspectUrl}
                      onChange={(e) => setInspectUrl(e.target.value)}
                      placeholder="https://www.corsi.it/corso/..."
                      required
                      className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={inspecting}
                  className="px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-60 rounded-lg"
                >
                  {inspecting ? 'Verifica robots.txt e metadati...' : 'Ispeziona URL (rispetta robots.txt)'}
                </button>
              </form>
            </section>

            {/* Step 2: Manual / Normalized Import Form */}
            <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                2. Inserimento o importazione manuale strutturata
              </h2>
              <form onSubmit={handleCreateCourse} className="space-y-3">
                <div>
                  <label htmlFor="new-title" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Titolo originale del corso (non modificare)
                  </label>
                  <input
                    id="new-title"
                    value={newCourseTitle}
                    onChange={(e) => setNewCourseTitle(e.target.value)}
                    required
                    className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="new-source" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Fonte
                    </label>
                    <select
                      id="new-source"
                      value={newCourseSource}
                      onChange={(e) => setNewCourseSource(e.target.value as CourseSource)}
                      className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                    >
                      <option value="corsi-it">Corsi.it (?ap_id=123147)</option>
                      <option value="lezione-online">Lezione Online (?ref=2593497)</option>
                      <option value="udemy">Udemy (link affiliato diretto)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="new-url" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      URL canonico originale del corso
                    </label>
                    <input
                      id="new-url"
                      type="url"
                      value={newCourseUrl}
                      onChange={(e) => setNewCourseUrl(e.target.value)}
                      placeholder="https://www.corsi.it/corso/nome-corso/"
                      required
                      className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="new-cat" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Categoria principale
                    </label>
                    <select
                      id="new-cat"
                      value={newCourseCategory}
                      onChange={(e) => setNewCourseCategory(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                    >
                      {mainCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="new-level" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Livello
                    </label>
                    <select
                      id="new-level"
                      value={newCourseLevel}
                      onChange={(e) => setNewCourseLevel(e.target.value as typeof newCourseLevel)}
                      className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                    >
                      <option value="Base">Base</option>
                      <option value="Intermedio">Intermedio</option>
                      <option value="Avanzato">Avanzato</option>
                      <option value="Tutti i livelli">Tutti i livelli</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="new-duration" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Durata (opzionale)
                    </label>
                    <input
                      id="new-duration"
                      value={newCourseDuration}
                      onChange={(e) => setNewCourseDuration(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="new-desc" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Descrizione editoriale riscritta (min. 20 caratteri)
                  </label>
                  <textarea
                    id="new-desc"
                    rows={4}
                    value={newCourseDesc}
                    onChange={(e) => setNewCourseDesc(e.target.value)}
                    required
                    minLength={20}
                    className="w-full p-3 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg"
                >
                  Salva corso con link affiliato automatico
                </button>
              </form>
            </section>
          </div>

          {/* Import Logs Panel */}
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Storico importazioni e sincronizzazioni
            </h2>
            <ul className="space-y-3">
              {importLogs.slice(0, 10).map((log) => (
                <li key={log.id} className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1">
                  <div className="flex justify-between font-medium text-[#0F172A]">
                    <span>{log.source} · {log.mode}</span>
                    <span className="text-[#64748B] tabular-nums">{formatItalianDate(log.completedAt)}</span>
                  </div>
                  <p className="text-[#475569] tabular-nums">
                    Importati: {log.importedItems} · Aggiornati: {log.updatedItems} · Saltati: {log.skippedItems} · Errori: {log.failedItems}
                  </p>
                  {log.errors.length > 0 && (
                    <p className="text-red-700">{log.errors[0]}</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 4: Link Audit & Aggregate Analytics */}
      {tab === 'audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Verifica integrità link affiliati
              </h2>
              <button
                type="button"
                onClick={handleAuditLinks}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Esegui controllo</span>
              </button>
            </div>
            <p className="text-xs text-[#64748B]">
              Verifica che ogni corso Corsi.it includa <code className="font-mono">ap_id=123147</code>, ogni corso Lezione Online includa <code className="font-mono">ref=2593497</code>, ogni corso Udemy conservi intatto il proprio link affiliato e ogni libro Amazon Italia includa <code className="font-mono">tag=280177-21</code> su URL di prodotto validi.
            </p>
            {auditResult && (
              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm space-y-2">
                <p className="flex items-center gap-2 font-semibold text-[#0F172A] tabular-nums">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
                  <span>Controllati {auditResult.checked} link · Anomalie trovate: {auditResult.issues.length}</span>
                </p>
                {auditResult.issues.length > 0 && (
                  <ul className="list-disc pl-5 text-xs text-red-700 space-y-1">
                    {auditResult.issues.map((issue, idx) => (
                      <li key={idx}>{issue}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Statistiche aggregate (rispettose della privacy)
            </h2>
            <p className="text-xs text-[#64748B]">
              Conteggi anonimi raccolti esclusivamente dagli utenti che hanno accettato le statistiche nel banner cookie.
            </p>
            {analytics && (
              <dl className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <dt className="text-xs text-[#64748B]">Clic affiliati corsi</dt>
                  <dd className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
                    {analytics.affiliateCourseClicks}
                  </dd>
                </div>
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <dt className="text-xs text-[#64748B]">Clic affiliati libri</dt>
                  <dd className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
                    {analytics.affiliateBookClicks}
                  </dd>
                </div>
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <dt className="text-xs text-[#64748B]">Ricerche eseguite</dt>
                  <dd className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
                    {analytics.searches}
                  </dd>
                </div>
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <dt className="text-xs text-[#64748B]">Visualizzazioni pagina</dt>
                  <dd className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
                    {analytics.pageViews}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: Newsletter Subscribers & Monthly Digest */}
      {tab === 'newsletter' && newsletter && token && (
        <AdminNewsletterPanel
          token={token}
          overview={newsletter}
          onRefresh={setNewsletter}
          onStatus={(msg) => {
            setErrorMessage(null);
            setStatusMessage(msg);
          }}
          onError={(msg) => {
            setStatusMessage(null);
            setErrorMessage(msg);
          }}
        />
      )}
    </div>
  );
}
