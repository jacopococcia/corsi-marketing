import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import { usePortal } from '../context/PortalContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { getPublicSiteOrigin } from '../utils/basePath';
import { buildHomeJsonLdGraph } from '../utils/seoEngine';
import { EDITORIAL_ARTICLES, HOME_FAQS } from '../data/editorialContent';
import { SearchBar } from '../components/SearchBar';
import { CategoryCard } from '../components/CategoryCard';
import { CourseCard } from '../components/CourseCard';
import { BookCard } from '../components/BookCard';
import { AffiliateDisclosure, ErrorState, LoadingState } from '../components/PortalPrimitives';
import { SafeImage } from '../components/SafeImage';

type FeaturedTab = 'recommended' | 'newest' | 'base' | 'advanced';

const QUICK_CATEGORIES = [
  { label: 'SEO', slug: 'seo' },
  { label: 'Social media marketing', slug: 'social-media-marketing' },
  { label: 'SEM e Google Ads', slug: 'sem-google-ads' },
  { label: 'Meta Ads', slug: 'meta-ads-advertising' },
  { label: 'Email marketing', slug: 'email-marketing' },
  { label: 'Copywriting', slug: 'copywriting' },
  { label: 'Cybersecurity & OSINT', slug: 'cybersecurity-osint' },
];

const SELECTION_STEPS = [
  {
    num: '01.',
    title: 'Scegli l’argomento',
    body: 'Individua la competenza prioritaria tra SEO, social, advertising, copywriting, analytics o e-commerce.',
  },
  {
    num: '02.',
    title: 'Valuta il tuo livello',
    body: 'Parti dai fondamenti se stai iniziando, oppure seleziona moduli intermedi e avanzati se lavori già sul campo.',
  },
  {
    num: '03.',
    title: 'Confronta contenuti e durata',
    body: 'Usa il comparatore per mettere a fianco programma, ore stimate e obiettivi fino a quattro corsi.',
  },
  {
    num: '04.',
    title: 'Verifica il formato',
    body: 'Valuta se preferisci lezioni video on-demand flessibili, sessioni live o percorsi misti con esercitazioni.',
  },
  {
    num: '05.',
    title: 'Accedi alla pagina del corso',
    body: 'Controlla sempre prezzo aggiornato, programma completo ed eventuale attestato direttamente sulla piattaforma ufficiale.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const { mainCategories, categories, courses, books, loading, error, reloadCatalog, trackEvent } = usePortal();
  const [featuredTab, setFeaturedTab] = useState<FeaturedTab>('recommended');
  const [showAllCategories, setShowAllCategories] = useState(false);

  const homeGraph = useMemo(
    () =>
      buildHomeJsonLdGraph(getPublicSiteOrigin(), { categories, courses, books }),
    [categories, courses, books]
  );

  usePageMeta({
    title: SITE_CONFIG.metaTitle,
    description: SITE_CONFIG.metaDescription,
    canonicalPath: '/',
    jsonLd: homeGraph,
  });

  const courseCountsByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const course of courses) {
      for (const catId of course.categoryIds) {
        counts.set(catId, (counts.get(catId) ?? 0) + 1);
      }
    }
    return counts;
  }, [courses]);

  const displayedCategories = showAllCategories ? mainCategories : mainCategories.slice(0, 9);

  const featuredCourses = useMemo(() => {
    const active = [...courses];
    if (featuredTab === 'recommended') {
      return active.filter((c) => c.isRecommended).slice(0, 6);
    }
    if (featuredTab === 'newest') {
      return active
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 6);
    }
    if (featuredTab === 'base') {
      return active.filter((c) => c.level === 'Base' || c.level === 'Tutti i livelli').slice(0, 6);
    }
    return active.filter((c) => c.level === 'Intermedio' || c.level === 'Avanzato').slice(0, 6);
  }, [courses, featuredTab]);

  const featuredBooks = useMemo(() => books.filter((b) => b.isFeatured).slice(0, 4), [books]);

  function handleHeroSearch(query: string) {
    if (query) {
      trackEvent({ type: 'search', query });
      navigate(`/corsi?q=${encodeURIComponent(query)}`);
    } else {
      navigate('/corsi');
    }
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#0369A1] mb-3">
                Portale editoriale e comparativo · Corsi online in italiano
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-bold tracking-tight text-[#0F172A] leading-[1.12] mb-5">
                {SITE_CONFIG.heroHeadline}
              </h1>
              <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-2xl mb-7">
                {SITE_CONFIG.heroSubtitle}
              </p>

              <div className="max-w-xl mb-5">
                <SearchBar
                  id="hero-search"
                  onSubmit={handleHeroSearch}
                  buttonLabel="Cerca corsi"
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#64748B] mb-7">
                <span className="font-medium text-[#0F172A]">Accesso rapido:</span>
                {QUICK_CATEGORIES.map((item) => (
                  <Link
                    key={item.slug}
                    to={`/categorie/${item.slug}`}
                    className="hover:text-[#0369A1] underline underline-offset-4 decoration-[#CBD5E1] hover:decoration-[#38BDF8] transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to="/corsi"
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Esplora tutti i corsi</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/come-scegliere"
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#0369A1] hover:text-[#0F172A] transition-colors whitespace-nowrap"
                >
                  <span>Come scegliere il corso giusto</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <div className="flex-1 rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC]">
                <SafeImage
                  src="/src/assets/images/hero_digital_academy_1795772183193.webp"
                  alt="Spazio di studio moderno per la formazione in digital marketing"
                  aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full"
                  eager
                />
              </div>
            </div>
          </div>

          {/* Sources & Transparency Strip */}
          <div className="mt-10 pt-6 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#64748B]">
            <p>
              Catalogo corsi acquisito da <strong className="text-[#0F172A] font-medium">Corsi.it</strong>,{' '}
              <strong className="text-[#0F172A] font-medium">Lezione Online</strong> e{' '}
              <strong className="text-[#0F172A] font-medium">Udemy</strong> · Manuali via{' '}
              <strong className="text-[#0F172A] font-medium">Amazon Italia</strong>.
            </p>
            <p className="text-[#475569]">
              Titoli, copertine e anteprime video provengono dalle fonti ufficiali · Link affiliati trasparenti.
            </p>
          </div>
        </div>
      </section>

      {loading && <LoadingState label="Caricamento del catalogo corsi e categorie..." />}
      {error && <ErrorState message={error} onRetry={reloadCatalog} />}

      {!loading && !error && (
        <>
          {/* Categorie principali */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                  Categorie principali
                </h2>
                <p className="text-sm text-[#64748B] mt-1.5 max-w-2xl">
                  Esplora le {mainCategories.length} aree del digital marketing e della cybersecurity per individuare subito i percorsi più coerenti con il tuo obiettivo professionale.
                </p>
              </div>
              <Link
                to="/categorie"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0369A1] hover:text-[#0F172A] whitespace-nowrap"
              >
                <span>Tassonomia completa</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {displayedCategories.map((cat) => (
                <CategoryCard
                  key={cat.id}
                  category={cat}
                  courseCount={courseCountsByCategory.get(cat.id) ?? 0}
                />
              ))}
            </div>

            {mainCategories.length > 9 && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllCategories((prev) => !prev)}
                  className="px-5 py-2.5 min-h-[42px] text-sm font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#CBD5E1] hover:border-[#38BDF8] rounded-lg transition-colors"
                >
                  {showAllCategories
                    ? 'Mostra meno categorie'
                    : `Mostra tutte le ${mainCategories.length} categorie`}
                </button>
              </div>
            )}
          </section>

          {/* Corsi in evidenza */}
          <section className="bg-[#F8FAFC] border-y border-[#E2E8F0] py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                    Corsi in evidenza
                  </h2>
                  <p className="text-sm text-[#64748B] mt-1.5">
                    Selezione editoriale consultabile per rilevanza, aggiornamento o livello di partenza.
                  </p>
                </div>

                {/* Interactive Filter Tabs */}
                <div
                  role="tablist"
                  aria-label="Filtra corsi in evidenza"
                  className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E2E8F0] rounded-lg self-start"
                >
                  {(
                    [
                      { id: 'recommended', label: 'Consigliati' },
                      { id: 'newest', label: 'Più recenti' },
                      { id: 'base', label: 'Livello Base' },
                      { id: 'advanced', label: 'Intermedio e Avanzato' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={featuredTab === tab.id}
                      onClick={() => setFeaturedTab(tab.id)}
                      className={`px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        featuredTab === tab.id
                          ? 'bg-[#0369A1] text-white'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredCourses.map((course) => (
                  <CourseCard key={course.id} course={course} categories={categories} />
                ))}
              </div>

              <div className="mt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="max-w-2xl">
                  <AffiliateDisclosure variant="courses" />
                </div>
                <Link
                  to="/corsi"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Vedi tutti i corsi</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>

          {/* Come scegliere il corso giusto */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                Come scegliere il corso giusto
              </h2>
              <p className="text-sm text-[#64748B] mt-2 leading-relaxed">
                Un metodo semplice in cinque passaggi per confrontare le proposte formative con criteri oggettivi prima di iscriverti.
              </p>
            </div>

            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
              {SELECTION_STEPS.map((step) => (
                <li
                  key={step.num}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col"
                >
                  <span className="font-mono text-sm font-semibold text-[#0369A1] mb-2">
                    {step.num}
                  </span>
                  <h3 className="font-display text-base font-semibold text-[#0F172A] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#64748B] leading-relaxed">{step.body}</p>
                </li>
              ))}
            </ol>

            <div className="mt-8">
              <Link
                to="/come-scegliere"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#0369A1] hover:text-[#0F172A]"
              >
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>Usa il percorso guidato per filtrare i corsi adatti a te</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* Guide e manuali (Amazon Italia) */}
          <section className="bg-[#F8FAFC] border-y border-[#E2E8F0] py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                    Guide e manuali in italiano
                  </h2>
                  <p className="text-sm text-[#64748B] mt-1.5 max-w-2xl">
                    Selezione di testi di approfondimento sul digital marketing con accesso diretto ad Amazon Italia.
                  </p>
                </div>
                <Link
                  to="/guide-e-manuali"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0369A1] hover:text-[#0F172A] whitespace-nowrap"
                >
                  <span>Tutti i manuali</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {featuredBooks.map((book) => (
                  <BookCard key={book.id} book={book} categories={categories} />
                ))}
              </div>

              <AffiliateDisclosure variant="amazon" />
            </div>
          </section>

          {/* Sezione editoriale */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                  Percorsi, approfondimenti e glossario
                </h2>
                <p className="text-sm text-[#64748B] mt-1.5 max-w-2xl">
                  Risorse redazionali per principianti e professionisti: confronti tra formati, criteri di valutazione e terminologia essenziale.
                </p>
              </div>
              <Link
                to="/editoriale"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0369A1] hover:text-[#0F172A] whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>Vai alla sezione editoriale</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {EDITORIAL_ARTICLES.map((article) => (
                <article
                  key={article.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#64748B] mb-2">
                      <span className="font-semibold text-[#0369A1]">{article.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{article.readingMinutes} min di lettura</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#0F172A] mb-2">
                      <Link to={`/editoriale#${article.slug}`} className="hover:text-[#0369A1] transition-colors">
                        {article.title}
                      </Link>
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed">{article.summary}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#F1F5F9]">
                    <Link
                      to={`/editoriale#${article.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1] hover:text-[#0F172A]"
                    >
                      <span>Leggi approfondimento</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Domande frequenti (AEO / GEO – 1:1 synced with FAQPage JSON-LD) */}
          <section
            id="domande-frequenti"
            aria-labelledby="faq-home-heading"
            className="bg-[#F8FAFC] border-t border-[#E2E8F0] py-16"
          >
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="mb-8">
                <h2
                  id="faq-home-heading"
                  className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight"
                >
                  Domande frequenti su {SITE_CONFIG.name}
                </h2>
                <p className="text-sm text-[#64748B] mt-1.5">
                  Risposte rapide e trasparenti sul funzionamento del portale comparativo, sulle fonti e sui corsi di digital marketing.
                </p>
              </div>

              <div className="divide-y divide-[#E2E8F0] bg-white border border-[#E2E8F0] rounded-xl">
                {HOME_FAQS.map((faq, idx) => (
                  <details
                    key={faq.question}
                    open={idx === 0}
                    className="group p-5 sm:p-6"
                  >
                    <summary className="font-display text-base font-semibold text-[#0F172A] cursor-pointer list-none flex items-center justify-between gap-4">
                      <span>{faq.question}</span>
                      <span
                        aria-hidden="true"
                        className="font-mono text-sm text-[#0369A1] shrink-0 transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>
                    <p className="text-sm text-[#475569] leading-relaxed mt-3 pr-4">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
