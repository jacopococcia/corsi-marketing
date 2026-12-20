import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { usePageMeta } from '../hooks/usePageMeta';
import type { CourseFilterState } from '../types/models';
import {
  DEFAULT_FILTERS,
  filterAndSortCourses,
  filterBooks,
} from '../utils/catalog';
import { getPublicSiteOrigin } from '../utils/basePath';
import { buildCatalogJsonLdGraph, buildCategoryFaqs } from '../utils/seoEngine';
import { SearchBar } from '../components/SearchBar';
import { CourseFilters, SortSelect } from '../components/CourseFilters';
import { CourseCard } from '../components/CourseCard';
import { BookCard } from '../components/BookCard';
import { Pagination } from '../components/Pagination';
import {
  AffiliateDisclosure,
  Breadcrumbs,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/PortalPrimitives';

const ITEMS_PER_PAGE = 6;
const SEARCH_SUGGESTIONS = ['SEO', 'Google Ads', 'Social Media', 'Copywriting', 'Email Marketing', 'Shopify'];

export function CatalogPage() {
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, courses, books, loading, error, reloadCatalog, trackEvent } = usePortal();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState<CourseFilterState>(() => ({
    ...DEFAULT_FILTERS,
    query: searchParams.get('q') ?? '',
    categorySlug: categorySlug ?? searchParams.get('categoria') ?? 'all',
    level: (searchParams.get('livello') as CourseFilterState['level']) || 'all',
    source: (searchParams.get('fonte') as CourseFilterState['source']) || 'all',
  }));

  useEffect(() => {
    const qParam = searchParams.get('q') ?? '';
    const catParam = categorySlug ?? searchParams.get('categoria') ?? 'all';
    const levelParam = (searchParams.get('livello') as CourseFilterState['level']) || 'all';
    const sourceParam = (searchParams.get('fonte') as CourseFilterState['source']) || 'all';
    setFilters((prev) => ({
      ...prev,
      query: qParam,
      categorySlug: catParam,
      level: levelParam,
      source: sourceParam,
      subcategorySlug: catParam !== prev.categorySlug ? 'all' : prev.subcategorySlug,
    }));
    setPage(1);
  }, [categorySlug, searchParams]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === filters.categorySlug),
    [categories, filters.categorySlug]
  );

  useEffect(() => {
    if (activeCategory) {
      trackEvent({ type: 'category_view', categorySlug: activeCategory.slug });
    }
  }, [activeCategory, trackEvent]);

  const origin = getPublicSiteOrigin();
  const pageTitle = activeCategory
    ? `Corsi di ${activeCategory.name} online`
    : 'Tutti i corsi di marketing digitale online';
  const pageDescription = activeCategory
    ? activeCategory.description
    : 'Cerca, filtra e confronta i corsi di marketing digitale online in italiano per categoria, livello, durata, formato e piattaforma.';

  const breadcrumbItems = useMemo(
    () =>
      activeCategory
        ? [
            { label: 'Home', to: '/' },
            { label: 'Categorie', to: '/categorie' },
            { label: activeCategory.name },
          ]
        : [
            { label: 'Home', to: '/' },
            { label: 'Tutti i corsi' },
          ],
    [activeCategory]
  );

  const canonicalPath = activeCategory ? `/categorie/${activeCategory.slug}` : '/corsi';
  const hasFacetedQuery = Boolean(
    searchParams.get('q') ||
      searchParams.get('livello') ||
      searchParams.get('fonte') ||
      (!categorySlug && searchParams.get('categoria'))
  );

  const jsonLd = useMemo(
    () => buildCatalogJsonLdGraph(origin, { categories, courses, books }, activeCategory),
    [origin, categories, courses, books, activeCategory]
  );

  usePageMeta({
    title: pageTitle,
    description: pageDescription,
    canonicalPath,
    robots: hasFacetedQuery
      ? 'noindex, follow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    jsonLd,
  });

  const filteredCourses = useMemo(() => {
    if (filters.contentType === 'books') return [];
    return filterAndSortCourses(courses, categories, filters);
  }, [courses, categories, filters]);

  const filteredBooks = useMemo(() => {
    if (filters.contentType === 'courses') return [];
    return filterBooks(books, categories, filters.query, filters.categorySlug);
  }, [books, categories, filters.query, filters.categorySlug, filters.contentType]);

  const categoryFaqs = useMemo(() => {
    if (!activeCategory) return [];
    const catCourses = courses.filter((c) => c.isActive && c.categoryIds.includes(activeCategory.id));
    return buildCategoryFaqs(activeCategory, catCourses);
  }, [activeCategory, courses]);

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / ITEMS_PER_PAGE));
  const paginatedCourses = filteredCourses.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  function updateFilters(patch: Partial<CourseFilterState>) {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      const params = new URLSearchParams();
      if (next.query.trim()) params.set('q', next.query.trim());
      if (!categorySlug && next.categorySlug !== 'all') params.set('categoria', next.categorySlug);
      if (next.level !== 'all') params.set('livello', next.level);
      if (next.source !== 'all') params.set('fonte', next.source);
      setSearchParams(params, { replace: true });
      return next;
    });
    setPage(1);
  }

  function resetFilters() {
    setFilters({ ...DEFAULT_FILTERS });
    setSearchParams({}, { replace: true });
    setPage(1);
  }

  const activeFiltersList = useMemo(() => {
    const items: { label: string; clear: () => void }[] = [];
    if (filters.query.trim()) {
      items.push({ label: `Ricerca: "${filters.query.trim()}"`, clear: () => updateFilters({ query: '' }) });
    }
    if (filters.categorySlug !== 'all') {
      const name = categories.find((c) => c.slug === filters.categorySlug)?.name ?? filters.categorySlug;
      items.push({
        label: `Categoria: ${name}`,
        clear: () => updateFilters({ categorySlug: 'all', subcategorySlug: 'all' }),
      });
    }
    if (filters.subcategorySlug !== 'all') {
      const name = categories.find((c) => c.slug === filters.subcategorySlug)?.name ?? filters.subcategorySlug;
      items.push({ label: `Sottocategoria: ${name}`, clear: () => updateFilters({ subcategorySlug: 'all' }) });
    }
    if (filters.source !== 'all') {
      const sourceLabel =
        filters.source === 'corsi-it'
          ? 'Corsi.it'
          : filters.source === 'lezione-online'
            ? 'Lezione Online'
            : filters.source === 'tryhackme'
              ? 'TryHackMe'
              : filters.source === 'digistore24'
                ? 'Digistore24'
                : 'Udemy';
      items.push({
        label: `Piattaforma: ${sourceLabel}`,
        clear: () => updateFilters({ source: 'all' }),
      });
    }
    if (filters.level !== 'all') {
      items.push({ label: `Livello: ${filters.level}`, clear: () => updateFilters({ level: 'all' }) });
    }
    if (filters.durationRange !== 'all') {
      items.push({ label: `Durata: ${filters.durationRange}`, clear: () => updateFilters({ durationRange: 'all' }) });
    }
    if (filters.format !== 'all') {
      items.push({ label: `Formato: ${filters.format}`, clear: () => updateFilters({ format: 'all' }) });
    }
    if (filters.priceRange !== 'all') {
      items.push({ label: `Prezzo filtrato`, clear: () => updateFilters({ priceRange: 'all' }) });
    }
    if (filters.language !== 'all') {
      items.push({ label: `Lingua: ${filters.language}`, clear: () => updateFilters({ language: 'all' }) });
    }
    if (filters.certificateOnly) {
      items.push({ label: 'Con attestato', clear: () => updateFilters({ certificateOnly: false }) });
    }
    if (filters.contentType !== 'all') {
      items.push({
        label: filters.contentType === 'courses' ? 'Solo corsi' : 'Solo libri',
        clear: () => updateFilters({ contentType: 'all' }),
      });
    }
    return items;
  }, [filters, categories]);

  const totalResults =
    filters.contentType === 'books'
      ? filteredBooks.length
      : filters.contentType === 'courses'
      ? filteredCourses.length
      : filteredCourses.length + (filters.query.trim() ? filteredBooks.length : 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs items={breadcrumbItems} />

      <div className="mb-8 space-y-4">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
            {pageTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#64748B] mt-2 leading-relaxed">
            {pageDescription}
          </p>
        </div>

        <div className="max-w-2xl">
          <SearchBar
            id="catalogo-search"
            value={filters.query}
            onChange={(q) => updateFilters({ query: q })}
            onSubmit={(q) => {
              if (q) trackEvent({ type: 'search', query: q });
              updateFilters({ query: q });
            }}
          />
        </div>
      </div>

      {loading && <LoadingState label="Ricerca corsi nel catalogo..." />}
      {error && <ErrorState message={error} onRetry={reloadCatalog} />}

      {!loading && !error && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Mobile filter toggle */}
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#0369A1]" aria-hidden="true" />
              <span>
                {mobileFiltersOpen ? 'Nascondi filtri' : 'Mostra filtri'}
                {activeFiltersList.length > 0 ? ` (${activeFiltersList.length})` : ''}
              </span>
            </button>
          </div>

          {/* Sidebar Filters */}
          <div className={`lg:col-span-3 ${mobileFiltersOpen ? 'block' : 'hidden lg:block'}`}>
            <CourseFilters
              filters={filters}
              categories={categories}
              onChange={updateFilters}
              onReset={resetFilters}
              activeFilterCount={activeFiltersList.length}
            />
          </div>

          {/* Main Results Column */}
          <div className="lg:col-span-9 space-y-6">
            {/* Toolbar: results count + sort */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <p className="text-sm text-[#475569] tabular-nums" data-testid="results-count">
                <strong className="text-[#0F172A] font-semibold">{totalResults}</strong>{' '}
                {totalResults === 1 ? 'risultato trovato' : 'risultati trovati'}
              </p>
              {filters.contentType !== 'books' && (
                <SortSelect value={filters.sort} onChange={(sort) => updateFilters({ sort })} />
              )}
            </div>

            {/* Active removable filters (interactive buttons) */}
            {activeFiltersList.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {activeFiltersList.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.clear}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0369A1] bg-[#E0F2FE] hover:bg-[#BAE6FD] rounded-lg transition-colors"
                  >
                    <span>{item.label}</span>
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-medium text-[#64748B] hover:text-[#0F172A] underline px-2 py-1"
                >
                  Cancella tutti
                </button>
              </div>
            )}

            {/* Courses Grid */}
            {filters.contentType !== 'books' && (
              <>
                {paginatedCourses.length > 0 ? (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {paginatedCourses.map((course) => (
                        <CourseCard key={course.id} course={course} categories={categories} />
                      ))}
                    </div>
                    <Pagination
                      currentPage={page}
                      totalPages={totalPages}
                      onPageChange={(nextPage) => {
                        setPage(nextPage);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  </>
                ) : (
                  filters.contentType === 'courses' || filteredBooks.length === 0 ? (
                    <EmptyState
                      title="Non abbiamo trovato corsi con questi filtri."
                      description="Prova a modificare la ricerca o a rimuovere alcuni filtri per visualizzare altri percorsi formativi."
                      actionLabel="Rimuovi tutti i filtri"
                      onAction={resetFilters}
                      suggestions={SEARCH_SUGGESTIONS}
                      onSuggestionClick={(term) => updateFilters({ query: term })}
                    />
                  ) : null
                )}
              </>
            )}

            {/* Matching Books Section (when contentType is 'books' or global search has query) */}
            {(filters.contentType === 'books' || (filters.contentType === 'all' && filters.query.trim().length > 0)) &&
              filteredBooks.length > 0 && (
                <section className="pt-6 border-t border-[#E2E8F0] space-y-4">
                  <h2 className="font-display text-xl font-bold text-[#0F172A]">
                    Manuali e libri pertinenti ({filteredBooks.length})
                  </h2>
                  <div className="space-y-4">
                    {filteredBooks.map((book) => (
                      <BookCard key={book.id} book={book} categories={categories} />
                    ))}
                  </div>
                </section>
              )}

            {filters.contentType === 'books' && filteredBooks.length === 0 && (
              <EmptyState
                title="Nessun manuale trovato con questa ricerca."
                description="Prova con un termine più ampio come SEO, copywriting, social media o e-commerce."
                actionLabel="Mostra tutti i contenuti"
                onAction={resetFilters}
                suggestions={SEARCH_SUGGESTIONS}
                onSuggestionClick={(term) => updateFilters({ query: term })}
              />
            )}

            {activeCategory && categoryFaqs.length > 0 && (
              <section
                aria-labelledby="category-faq-heading"
                className="pt-6 border-t border-[#E2E8F0] space-y-4"
              >
                <h2
                  id="category-faq-heading"
                  className="font-display text-lg font-bold text-[#0F172A]"
                >
                  Domande frequenti sui corsi di {activeCategory.name}
                </h2>
                <div className="divide-y divide-[#E2E8F0] bg-white border border-[#E2E8F0] rounded-xl">
                  {categoryFaqs.map((faq, idx) => (
                    <details key={faq.question} open={idx === 0} className="group p-4 sm:p-5">
                      <summary className="font-display text-sm sm:text-base font-semibold text-[#0F172A] cursor-pointer list-none flex items-center justify-between gap-4">
                        <span>{faq.question}</span>
                        <span
                          aria-hidden="true"
                          className="font-mono text-sm text-[#0369A1] shrink-0 transition-transform group-open:rotate-45"
                        >
                          +
                        </span>
                      </summary>
                      <p className="text-sm text-[#475569] leading-relaxed mt-2.5 pr-4">{faq.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            <div className="pt-4">
              <AffiliateDisclosure variant={filters.contentType === 'books' ? 'amazon' : 'courses'} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
