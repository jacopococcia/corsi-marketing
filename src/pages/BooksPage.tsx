import { useMemo, useState } from 'react';
import { usePortal } from '../context/PortalContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { filterBooks } from '../utils/catalog';
import { getPublicSiteOrigin } from '../utils/basePath';
import { buildBooksJsonLdGraph } from '../utils/seoEngine';
import { SearchBar } from '../components/SearchBar';
import { BookCard } from '../components/BookCard';
import {
  AffiliateDisclosure,
  Breadcrumbs,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/PortalPrimitives';

export function BooksPage() {
  const { books, categories, mainCategories, loading, error, reloadCatalog } = usePortal();
  const [query, setQuery] = useState('');
  const [categorySlug, setCategorySlug] = useState('all');

  const filtered = useMemo(
    () => filterBooks(books, categories, query, categorySlug),
    [books, categories, query, categorySlug]
  );

  const origin = getPublicSiteOrigin();
  const jsonLd = useMemo(() => buildBooksJsonLdGraph(origin, books), [origin, books]);

  usePageMeta({
    title: 'Guide e manuali sul digital marketing in italiano',
    description:
      'Selezione editoriale di manuali in italiano su SEO, copywriting, social media, Google Ads, analytics ed e-commerce di Apogeo, Flaccovio, Hoepli, Tecniche Nuove, Maggioli, LSWR e Il Mulino.',
    canonicalPath: '/guide-e-manuali',
    jsonLd,
  });

  const bookCategorySlugs = useMemo(() => {
    const ids = new Set(books.flatMap((b) => b.categoryIds));
    return mainCategories.filter((c) => ids.has(c.id));
  }, [books, mainCategories]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Guide e manuali' }]} />

      <div className="max-w-3xl mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
          Guide e manuali di digital marketing
        </h1>
        <p className="text-sm sm:text-base text-[#64748B] mt-2 leading-relaxed">
          Libri e testi di riferimento in lingua italiana per affiancare allo studio pratico dei corsi online un approfondimento metodologico strutturato.
        </p>
      </div>

      <div className="mb-6">
        <AffiliateDisclosure variant="amazon" />
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="w-full md:max-w-md">
          <SearchBar
            id="ricerca-libri"
            value={query}
            onChange={setQuery}
            onSubmit={setQuery}
            placeholder="Cerca per titolo, autore, editore o argomento..."
            buttonLabel="Filtra"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 w-full md:w-auto min-w-0">
          <label htmlFor="categoria-libri" className="text-xs font-medium text-[#475569] whitespace-nowrap">
            Categoria
          </label>
          <select
            id="categoria-libri"
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="w-full sm:w-auto max-w-full min-w-0 min-h-[44px] sm:min-h-[42px] px-3 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
          >
            <option value="all">Tutte le categorie</option>
            {bookCategorySlugs.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && <LoadingState label="Caricamento manuali..." />}
      {error && <ErrorState message={error} onRetry={reloadCatalog} />}

      {!loading && !error && (
        <>
          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filtered.map((book) => (
                <BookCard key={book.id} book={book} categories={categories} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="Nessun manuale trovato."
              description="Prova a modificare la parola chiave o a selezionare tutte le categorie."
              actionLabel="Mostra tutti i manuali"
              onAction={() => {
                setQuery('');
                setCategorySlug('all');
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
