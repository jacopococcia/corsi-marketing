import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { buildCategoriesJsonLdGraph } from '../utils/seoEngine';
import { Breadcrumbs, ErrorState, LoadingState } from '../components/PortalPrimitives';

export function CategoriesPage() {
  const { categories, mainCategories, courses, books, loading, error, reloadCatalog } = usePortal();

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://corsidigitalmarketingonline.example';
  const jsonLd = useMemo(
    () => buildCategoriesJsonLdGraph(origin, { categories, courses, books }),
    [origin, categories, courses, books]
  );

  usePageMeta({
    title: 'Categorie e sottocategorie del digital marketing',
    description:
      'Esplora tutte le 18 categorie principali e le sottocategorie di digital marketing: SEO, social media, advertising, email marketing, e-commerce e analytics.',
    canonicalPath: '/categorie',
    jsonLd,
  });

  const countByCat = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of courses) {
      for (const id of c.categoryIds) {
        map.set(id, (map.get(id) ?? 0) + 1);
      }
    }
    return map;
  }, [courses]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Categorie' }]} />

      <div className="max-w-3xl mb-10">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
          Categorie e tassonomia del digital marketing
        </h1>
        <p className="text-sm sm:text-base text-[#64748B] mt-2 leading-relaxed">
          Ogni corso può essere associato a più categorie e sottocategorie per facilitare la scoperta per disciplina o strumento specifico.
        </p>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reloadCatalog} />}

      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mainCategories.map((cat) => {
            const subs = categories.filter((sub) => sub.parentId === cat.id && sub.isActive);
            const count = countByCat.get(cat.id) ?? 0;

            return (
              <section
                key={cat.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-3 mb-2">
                    <h2 className="font-display text-lg font-bold text-[#0F172A]">
                      <Link to={`/categorie/${cat.slug}`} className="hover:text-[#0369A1] transition-colors">
                        {cat.name}
                      </Link>
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] tabular-nums shrink-0">
                      {count === 1 ? '1 corso' : `${count} corsi`}
                    </span>
                  </div>
                  <p className="text-sm text-[#64748B] leading-relaxed mb-4">{cat.description}</p>

                  {subs.length > 0 && (
                    <div className="pt-3 border-t border-[#F1F5F9]">
                      <p className="text-xs font-semibold text-[#475569] mb-2">Sottocategorie:</p>
                      <ul className="space-y-1 text-xs text-[#475569]">
                        {subs.map((sub) => (
                          <li key={sub.id}>
                            <Link
                              to={`/categorie/${cat.slug}`}
                              className="hover:text-[#0369A1] transition-colors"
                            >
                              {sub.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t border-[#F1F5F9]">
                  <Link
                    to={`/categorie/${cat.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1] hover:text-[#0F172A]"
                  >
                    <span>Vedi corsi in {cat.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
