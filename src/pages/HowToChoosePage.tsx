import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { usePageMeta } from '../hooks/usePageMeta';
import type { CourseLevel } from '../types/models';
import { CourseCard } from '../components/CourseCard';
import { AffiliateDisclosure, Breadcrumbs } from '../components/PortalPrimitives';

const STEPS = [
  {
    num: '01.',
    title: 'Scegli l’argomento prioritario',
    detail:
      'Invece di seguire tre percorsi insieme, individua l’area più vicina al tuo progetto attuale: SEO se gestisci un sito o blog, Social Media se curi canali editoriali, Advertising se hai già budget media da ottimizzare.',
  },
  {
    num: '02.',
    title: 'Valuta il tuo livello di partenza',
    detail:
      'Un corso di livello Base spiega terminologia e impostazione iniziale; un percorso Intermedio o Avanzato dà per acquisiti gli strumenti principali e si concentra su struttura, ottimizzazione e casi reali.',
  },
  {
    num: '03.',
    title: 'Confronta programma e durata reale',
    detail:
      'Più ore non significano automaticamente qualità superiore. Confronta i moduli trattati, verifica se sono inclusi esempi applicativi e stima quante ore a settimana puoi dedicare allo studio.',
  },
  {
    num: '04.',
    title: 'Verifica il formato di fruizione',
    detail:
      'I video on-demand offrono massima flessibilità; le lezioni live e i percorsi misti aiutano a mantenere ritmo e confronto. Controlla sempre se le registrazioni rimangono accessibili nel tempo.',
  },
  {
    num: '05.',
    title: 'Controlla i dettagli sulla pagina ufficiale',
    detail:
      'Prima di completare l’iscrizione sulla piattaforma partner (Corsi.it o Lezione Online), verifica prezzo aggiornato, eventuale attestato, data di revisione del programma e condizioni di accesso.',
  },
];

export function HowToChoosePage() {
  const { mainCategories, categories, courses } = usePortal();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<CourseLevel | 'all'>('all');

  usePageMeta({
    title: 'Come scegliere un corso di digital marketing',
    description:
      'Percorso guidato in 5 passaggi per scegliere il corso di digital marketing più adatto al tuo livello, obiettivo e formato preferito.',
    canonicalPath: '/come-scegliere',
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
        {STEPS.map((step) => (
          <li
            key={step.num}
            className="bg-white border border-[#E2E8F0] rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline"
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
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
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
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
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
    </div>
  );
}
