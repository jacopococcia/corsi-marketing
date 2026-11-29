import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { HOW_TO_CHOOSE_FAQS, HOW_TO_CHOOSE_STEPS } from '../data/editorialContent';
import { getPublicSiteOrigin } from '../utils/basePath';
import { buildHowToChooseJsonLdGraph } from '../utils/seoEngine';
import type { CourseLevel } from '../types/models';
import { CourseCard } from '../components/CourseCard';
import { AffiliateDisclosure, Breadcrumbs } from '../components/PortalPrimitives';

export function HowToChoosePage() {
  const { mainCategories, categories, courses } = usePortal();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<CourseLevel | 'all'>('all');

  const origin = getPublicSiteOrigin();
  const jsonLd = useMemo(() => buildHowToChooseJsonLdGraph(origin), [origin]);

  usePageMeta({
    title: 'Come scegliere un corso di digital marketing',
    description:
      'Percorso guidato in 5 passaggi per scegliere il corso di digital marketing più adatto al tuo livello, obiettivo e formato preferito.',
    canonicalPath: '/come-scegliere',
    ogType: 'article',
    jsonLd,
  });

  const matchingCourses = useMemo(() => {
    return courses
      .filter((c) => {
        if (selectedCategory !== 'all') {
          const cat = categories.find((item) => item.slug === selectedCategory);
          if (cat && !c.categoryIds.includes(cat.id)) return false;
        }
        if (selectedLevel !== 'all' && c.level !== selectedLevel) return false;
        return true;
      })
      .slice(0, 3);
  }, [courses, categories, selectedCategory, selectedLevel]);

  const catalogLink = `/corsi?${new URLSearchParams({
    ...(selectedCategory !== 'all' ? { categoria: selectedCategory } : {}),
    ...(selectedLevel !== 'all' ? { livello: selectedLevel } : {}),
  }).toString()}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Come scegliere un corso' }]} />

      <div className="max-w-3xl mb-12">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
          Come scegliere il corso di digital marketing giusto
        </h1>
        <p className="text-sm sm:text-base text-[#64748B] mt-3 leading-relaxed">
          Scegliere bene evita spese inutili e percorsi abbandonati a metà. Segui questi cinque criteri pratici e usa lo strumento qui sotto per filtrare subito le schede pertinenti.
        </p>
      </div>

      {/* 5-step editorial list */}
      <ol className="space-y-4 mb-16">
        {HOW_TO_CHOOSE_STEPS.map((step, idx) => (
          <li
            key={step.num}
            id={`passo-${idx + 1}`}
            className="bg-white border border-[#E2E8F0] rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline scroll-mt-24"
          >
            <div className="md:col-span-4 flex items-baseline gap-3">
              <span className="font-mono text-sm font-semibold text-[#0369A1]">{step.num}</span>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">{step.title}</h2>
            </div>
            <p className="md:col-span-8 text-sm text-[#475569] leading-relaxed">{step.detail}</p>
          </li>
        ))}
      </ol>

      {/* Interactive Matcher */}
      <section className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-[#0F172A]">
            Trova subito i corsi coerenti con il tuo profilo
          </h2>
          <p className="text-sm text-[#64748B] mt-1">
            Seleziona l’area di interesse e il tuo livello attuale per visualizzare una prima selezione comparabile.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
          <div>
            <label htmlFor="guida-argomento" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              1. Argomento di interesse
            </label>
            <select
              id="guida-argomento"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[42px] px-3 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
            >
              <option value="all">Qualsiasi area del digital marketing</option>
              {mainCategories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="guida-livello" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              2. Il tuo livello attuale
            </label>
            <select
              id="guida-livello"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value as CourseLevel | 'all')}
              className="w-full min-h-[44px] sm:min-h-[42px] px-3 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
            >
              <option value="all">Tutti i livelli</option>
              <option value="Base">Base (parto da zero)</option>
              <option value="Intermedio">Intermedio (ho già esperienza operativa)</option>
              <option value="Avanzato">Avanzato (specializzazione tecnica)</option>
              <option value="Tutti i livelli">Adatto a tutti i livelli</option>
            </select>
          </div>
        </div>

        {matchingCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            {matchingCourses.map((course) => (
              <CourseCard key={course.id} course={course} categories={categories} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#475569] py-4">
            Nessuna scheda corrisponde esattamente a questa combinazione: prova a selezionare “Tutti i livelli” o esplora il catalogo completo.
          </p>
        )}

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link
            to={catalogLink}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors self-start"
          >
            <span>Apri risultati nel catalogo</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <AffiliateDisclosure variant="courses" />
      </section>

      {/* Domande frequenti sulla scelta del corso (1:1 synced with FAQPage JSON-LD) */}
      <section aria-labelledby="faq-scelta-heading" className="mt-14 max-w-4xl">
        <h2 id="faq-scelta-heading" className="font-display text-2xl font-bold text-[#0F172A] mb-6">
          Domande frequenti prima di scegliere un corso
        </h2>
        <div className="divide-y divide-[#E2E8F0] bg-white border border-[#E2E8F0] rounded-xl">
          {HOW_TO_CHOOSE_FAQS.map((faq, idx) => (
            <details key={faq.question} open={idx === 0} className="group p-5 sm:p-6">
              <summary className="font-display text-base font-semibold text-[#0F172A] cursor-pointer list-none flex items-center justify-between gap-4">
                <span>{faq.question}</span>
                <span
                  aria-hidden="true"
                  className="font-mono text-sm text-[#0369A1] shrink-0 transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="text-sm text-[#475569] leading-relaxed mt-3 pr-4">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
