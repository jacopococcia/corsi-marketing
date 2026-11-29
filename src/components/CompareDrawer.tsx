import { Link, useLocation } from 'react-router-dom';
import { ExternalLink, Scale, Trash2, X } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import type { Category, Course } from '../types/models';
import { formatEuroPrice, formatItalianDate } from '../utils/catalog';
import { isSafeExternalHref } from '../utils/affiliate';

export function CourseComparisonTable({
  courses,
  categories,
  onRemove,
}: {
  courses: Course[];
  categories: Category[];
  onRemove: (id: string) => void;
}) {
  const { trackEvent } = usePortal();

  const getCategoryNames = (ids: string[]) =>
    ids
      .map((id) => categories.find((c) => c.id === id)?.name)
      .filter(Boolean)
      .join(', ') || 'Digital marketing';

  return (
    <div className="space-y-2">
      <p className="sm:hidden text-xs text-[#64748B]">
        Scorri lateralmente la tabella per confrontare tutti i corsi selezionati.
      </p>
      <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl bg-white">
        <table className="w-full min-w-[600px] sm:min-w-[680px] text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <th scope="col" className="p-3 sm:p-4 text-xs font-semibold text-[#475569] w-28 sm:w-44">
                Criterio
              </th>
              {courses.map((course) => (
                <th key={course.id} scope="col" className="p-3 sm:p-4 align-top min-w-[180px] sm:min-w-[200px]">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/corsi/${course.slug}`}
                    className="font-display text-sm font-semibold text-[#0F172A] hover:text-[#0369A1] leading-snug"
                  >
                    {course.title}
                  </Link>
                  <button
                    type="button"
                    onClick={() => onRemove(course.id)}
                    aria-label={`Rimuovi "${course.title}" dal confronto`}
                    className="p-1.5 text-[#64748B] hover:text-red-700 rounded-md shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0] text-sm">
          <tr>
            <th scope="row" className="p-4 text-xs font-semibold text-[#475569] bg-[#F8FAFC]">Fonte</th>
            {courses.map((c) => (
              <td key={c.id} className="p-4 font-medium text-[#0369A1]">{c.sourceName}</td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="p-4 text-xs font-semibold text-[#475569] bg-[#F8FAFC]">Categoria</th>
            {courses.map((c) => (
              <td key={c.id} className="p-4 text-[#0F172A]">{getCategoryNames(c.categoryIds)}</td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="p-4 text-xs font-semibold text-[#475569] bg-[#F8FAFC]">Livello</th>
            {courses.map((c) => (
              <td key={c.id} className="p-4 text-[#0F172A]">{c.level ?? 'Da verificare'}</td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="p-4 text-xs font-semibold text-[#475569] bg-[#F8FAFC]">Durata</th>
            {courses.map((c) => (
              <td key={c.id} className="p-4 text-[#0F172A] tabular-nums">{c.duration ?? 'Da verificare'}</td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="p-4 text-xs font-semibold text-[#475569] bg-[#F8FAFC]">Formato</th>
            {courses.map((c) => (
              <td key={c.id} className="p-4 text-[#0F172A]">{c.format ?? 'Online'}</td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="p-4 text-xs font-semibold text-[#475569] bg-[#F8FAFC]">Prezzo</th>
            {courses.map((c) => (
              <td key={c.id} className="p-4 font-mono text-xs font-medium text-[#0F172A] tabular-nums">
                {formatEuroPrice(c.price)}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="p-4 text-xs font-semibold text-[#475569] bg-[#F8FAFC]">Attestato</th>
            {courses.map((c) => (
              <td key={c.id} className="p-4 text-[#0F172A]">
                {c.certificate === true
                  ? 'Previsto (verifica sulla fonte)'
                  : c.certificate === false
                  ? 'Non indicato'
                  : 'Da verificare'}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="p-4 text-xs font-semibold text-[#475569] bg-[#F8FAFC]">Argomenti principali</th>
            {courses.map((c) => (
              <td key={c.id} className="p-4 align-top">
                <ul className="list-disc pl-4 space-y-1 text-xs text-[#475569]">
                  {c.syllabus.slice(0, 4).map((topic, i) => (
                    <li key={i}>{topic}</li>
                  ))}
                </ul>
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="p-4 text-xs font-semibold text-[#475569] bg-[#F8FAFC]">Ultimo aggiornamento</th>
            {courses.map((c) => (
              <td key={c.id} className="p-4 text-xs text-[#64748B] tabular-nums">
                {formatItalianDate(c.lastCheckedAt)}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="p-4 text-xs font-semibold text-[#475569] bg-[#F8FAFC]">Accesso al corso</th>
            {courses.map((c) => (
              <td key={c.id} className="p-4">
                {isSafeExternalHref(c.affiliateUrl) ? (
                  <a
                    href={c.affiliateUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    onClick={() => trackEvent({ type: 'affiliate_course_click', targetId: c.id })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>Vai al corso</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-xs text-[#64748B]">Link non disponibile</span>
                )}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      </div>
    </div>
  );
}

export function CompareDrawer() {
  const {
    courses,
    categories,
    compareIds,
    toggleCompare,
    clearCompare,
    compareDrawerOpen,
    setCompareDrawerOpen,
    noticeMessage,
    clearNotice,
  } = usePortal();

  const location = useLocation();
  const hideFloatingBar = location.pathname.startsWith('/confronta');
  const comparedCourses = courses.filter((c) => compareIds.includes(c.id));

  return (
    <>
      {noticeMessage && (
        <div
          role="status"
          className="fixed top-20 right-4 z-50 max-w-sm bg-[#0F172A] text-white text-xs px-4 py-3 rounded-lg shadow-lg flex items-center justify-between gap-3"
        >
          <span>{noticeMessage}</span>
          <button
            type="button"
            onClick={clearNotice}
            aria-label="Chiudi avviso"
            className="p-1 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Compact bottom compare bar when items are selected and drawer is closed */}
      {comparedCourses.length > 0 && !compareDrawerOpen && !hideFloatingBar && (
        <div
          role="region"
          aria-label="Barra di confronto corsi"
          className="fixed bottom-4 right-4 z-40 bg-[#0F172A] text-white rounded-xl shadow-lg px-4 py-3 flex items-center gap-4 border border-slate-700"
        >
          <div className="flex items-center gap-2 text-sm">
            <Scale className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
            <span className="font-medium tabular-nums">
              Confronto ({comparedCourses.length}/4)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareDrawerOpen(true)}
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] rounded-lg transition-colors whitespace-nowrap"
            >
              Apri confronto
            </button>
            <button
              type="button"
              onClick={clearCompare}
              aria-label="Svuota elenco confronto"
              className="p-1.5 text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Slide-over / Modal Drawer */}
      {compareDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confronto rapido corsi"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="bg-white w-full max-w-6xl max-h-[88vh] rounded-2xl border border-[#E2E8F0] shadow-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Confronto tra corsi ({comparedCourses.length}/4)
                </h2>
                <p className="text-xs text-[#64748B]">
                  I link verso le piattaforme sono link affiliati che si aprono in una nuova scheda.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to="/confronta"
                  onClick={() => setCompareDrawerOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-[#0369A1] hover:text-[#0F172A] underline whitespace-nowrap"
                >
                  Apri pagina intera
                </Link>
                <button
                  type="button"
                  onClick={() => setCompareDrawerOpen(false)}
                  aria-label="Chiudi confronto"
                  className="p-2 text-[#475569] hover:text-[#0F172A] rounded-lg border border-[#E2E8F0]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto">
              {comparedCourses.length === 0 ? (
                <p className="text-sm text-[#64748B] text-center py-8">
                  Nessun corso selezionato per il confronto.
                </p>
              ) : (
                <CourseComparisonTable
                  courses={comparedCourses}
                  categories={categories}
                  onRemove={(id) => toggleCompare(id)}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
