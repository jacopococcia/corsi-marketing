import { Link, useNavigate } from 'react-router-dom';
import { Scale } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { CourseCard } from '../components/CourseCard';
import { CourseComparisonTable } from '../components/CompareDrawer';
import { AffiliateDisclosure, Breadcrumbs, EmptyState } from '../components/PortalPrimitives';

export function FavoritesPage() {
  const navigate = useNavigate();
  const { courses, categories, favoriteIds, toggleCompare, isCompared, setCompareDrawerOpen } = usePortal();

  usePageMeta({
    title: 'I tuoi corsi preferiti',
    description:
      'Elenco locale dei corsi salvati nel browser senza necessità di registrazione. Rivedi e confronta le tue scelte.',
    canonicalPath: '/preferiti',
    robots: 'noindex, nofollow',
  });

  const savedCourses = courses.filter((c) => favoriteIds.includes(c.id));

  function handleCompareSaved() {
    savedCourses.slice(0, 4).forEach((course) => {
      if (!isCompared(course.id)) {
        toggleCompare(course.id);
      }
    });
    setCompareDrawerOpen(true);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Preferiti' }]} />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
            Corsi salvati nei preferiti
          </h1>
          <p className="text-sm text-[#64748B] mt-2">
            I preferiti vengono salvati localmente nel tuo browser, senza registrazione e senza raccolta di dati personali.
          </p>
        </div>

        {savedCourses.length >= 2 && (
          <button
            type="button"
            onClick={handleCompareSaved}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Scale className="w-4 h-4" aria-hidden="true" />
            <span>Confronta i preferiti ({Math.min(savedCourses.length, 4)})</span>
          </button>
        )}
      </div>

      {savedCourses.length === 0 ? (
        <EmptyState
          title="Non hai ancora salvato nessun corso."
          description="Usa il pulsante “Salva” su qualsiasi scheda corso per creare la tua lista personale e confrontare le opzioni con calma."
          actionLabel="Esplora tutti i corsi"
          onAction={() => navigate('/corsi')}
        />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedCourses.map((course) => (
              <CourseCard key={course.id} course={course} categories={categories} />
            ))}
          </div>
          <AffiliateDisclosure variant="courses" />
        </div>
      )}
    </div>
  );
}

export function ComparePage() {
  const navigate = useNavigate();
  const { courses, categories, compareIds, toggleCompare, clearCompare } = usePortal();

  usePageMeta({
    title: 'Confronta corsi di digital marketing',
    description:
      'Metti a confronto fino a 4 corsi online per piattaforma, categoria, livello, durata, formato, prezzo, attestato e programma.',
    canonicalPath: '/confronta',
    robots: 'noindex, nofollow',
  });

  const comparedCourses = courses.filter((c) => compareIds.includes(c.id));
  const availableToAdd = courses.filter((c) => !compareIds.includes(c.id)).slice(0, 8);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Confronta corsi' }]} />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
            Confronto tra corsi ({comparedCourses.length}/4)
          </h1>
          <p className="text-sm text-[#64748B] mt-2">
            Confronta fino a quattro percorsi fianco a fianco per valutare programma, livello, formato e piattaforma.
          </p>
        </div>

        {comparedCourses.length > 0 && (
          <button
            type="button"
            onClick={clearCompare}
            className="px-4 py-2 text-xs font-medium text-[#475569] bg-white border border-[#CBD5E1] hover:border-[#94A3B8] rounded-lg whitespace-nowrap self-start sm:self-auto"
          >
            Svuota confronto
          </button>
        )}
      </div>

      {comparedCourses.length === 0 ? (
        <EmptyState
          title="Nessun corso nel comparatore."
          description="Seleziona fino a 4 corsi dal catalogo tramite il pulsante “Confronta” per visualizzare la tabella comparativa."
          actionLabel="Sfoglia il catalogo"
          onAction={() => navigate('/corsi')}
        />
      ) : (
        <div className="space-y-8">
          <CourseComparisonTable
            courses={comparedCourses}
            categories={categories}
            onRemove={(id) => toggleCompare(id)}
          />
          <AffiliateDisclosure variant="courses" />
        </div>
      )}

      {/* Quick add selector when < 4 */}
      {comparedCourses.length < 4 && availableToAdd.length > 0 && (
        <section className="mt-12 pt-8 border-t border-[#E2E8F0]">
          <h2 className="font-display text-lg font-bold text-[#0F172A] mb-3">
            Aggiungi rapidamente un altro corso al confronto
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {availableToAdd.map((course) => (
              <button
                key={course.id}
                type="button"
                onClick={() => toggleCompare(course.id)}
                className="text-left p-4 bg-[#F8FAFC] hover:bg-[#E0F2FE]/60 border border-[#E2E8F0] hover:border-[#38BDF8] rounded-xl transition-colors"
              >
                <span className="block text-xs font-semibold text-[#0369A1] mb-1">
                  + Aggiungi · {course.sourceName}
                </span>
                <span className="block text-sm font-medium text-[#0F172A] line-clamp-2">
                  {course.title}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs text-[#64748B] mt-4">
            Oppure <Link to="/corsi" className="text-[#0369A1] underline">cerca in tutto il catalogo</Link>.
          </p>
        </section>
      )}
    </div>
  );
}
