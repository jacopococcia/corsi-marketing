import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EDITORIAL_ARTICLES, GLOSSARY_TERMS } from '../data/editorialContent';
import { usePageMeta } from '../hooks/usePageMeta';
import { getPublicSiteOrigin } from '../utils/basePath';
import { buildEditorialJsonLdGraph } from '../utils/seoEngine';
import { Breadcrumbs } from '../components/PortalPrimitives';

export function EditorialPage() {
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [glossaryCategory, setGlossaryCategory] = useState('Tutte');

  const origin = getPublicSiteOrigin();
  const jsonLd = useMemo(() => buildEditorialJsonLdGraph(origin), [origin]);

  usePageMeta({
    title: 'Sezione editoriale, percorsi e glossario del digital marketing',
    description:
      'Guide pratiche, percorsi per principianti e professionisti, confronti tra formati e glossario essenziale di SEO, GEO, AEO e digital marketing.',
    canonicalPath: '/editoriale',
    ogType: 'article',
    jsonLd,
  });

  const glossaryCategories = useMemo(
    () => ['Tutte', ...Array.from(new Set(GLOSSARY_TERMS.map((t) => t.category)))],
    []
  );

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((item) => {
      if (glossaryCategory !== 'Tutte' && item.category !== glossaryCategory) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [glossaryQuery, glossaryCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Sezione editoriale' }]} />

      <div className="max-w-3xl mb-12">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
          Guide pratiche, percorsi e glossario
        </h1>
        <p className="text-sm sm:text-base text-[#64748B] mt-3 leading-relaxed">
          Approfondimenti redazionali chiari e privi di promesse irrealistiche per orientarti nella formazione digitale, dal primo corso alla specializzazione avanzata.
        </p>
      </div>

      {/* Articles */}
      <section aria-label="Approfondimenti e percorsi" className="space-y-8 mb-16">
        {EDITORIAL_ARTICLES.map((article) => (
          <article
            key={article.id}
            id={article.slug}
            className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 scroll-mt-24"
          >
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] mb-2">
              <span className="font-semibold text-[#0369A1]">{article.type}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{article.readingMinutes} min di lettura</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Aggiornato {article.publishedAt}</span>
            </div>

            <h2 className="font-display text-2xl font-bold text-[#0F172A] mb-3">
              {article.title}
            </h2>
            <p className="text-base text-[#475569] leading-relaxed mb-6 max-w-3xl">
              {article.summary}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-5 border-t border-[#F1F5F9]">
              {article.sections.map((sec, idx) => (
                <div key={idx} className="space-y-2">
                  <h3 className="font-display text-base font-semibold text-[#0F172A]">
                    {sec.heading}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{sec.body}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-[#F1F5F9]">
              <Link
                to={`/categorie/${article.categorySlug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1] hover:text-[#0F172A]"
              >
                <span>Esplora i corsi correlati</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </section>

      {/* Glossario del digital marketing */}
      <section
        id="glossario"
        aria-label="Glossario del digital marketing"
        className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-6 sm:p-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F172A]">
              Glossario del digital marketing
            </h2>
            <p className="text-sm text-[#64748B] mt-1">
              Definizioni essenziali e chiare dei termini ricorrenti nei programmi dei corsi.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="cerca-glossario" className="sr-only">
              Cerca nel glossario
            </label>
            <input
              id="cerca-glossario"
              type="search"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="Cerca un termine (es. SEO, CRO)..."
              className="w-full sm:w-auto max-w-full min-h-[44px] sm:min-h-[40px] px-3.5 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
            />
            <label htmlFor="categoria-glossario" className="sr-only">
              Filtra glossario per area
            </label>
            <select
              id="categoria-glossario"
              value={glossaryCategory}
              onChange={(e) => setGlossaryCategory(e.target.value)}
              className="w-full sm:w-auto max-w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
            >
              {glossaryCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGlossary.map((item) => (
            <div key={item.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <dt className="font-display text-base font-semibold text-[#0F172A]">{item.term}</dt>
                <span className="text-xs font-medium text-[#0369A1] shrink-0">{item.category}</span>
              </div>
              <dd className="text-sm text-[#475569] leading-relaxed">{item.definition}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
