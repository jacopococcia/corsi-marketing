import type { Course, CourseBadge, CourseLevel } from '../types/models';
import { buildCourseAffiliateUrl } from '../utils/affiliate';

interface UdemyCourseSeedInput {
  id: string;
  title: string; // Titolo originale esatto su Udemy, mai alterato
  slug: string;
  originalUrl: string;
  affiliateUrl: string; // Link affiliato con coupon fornito, preservato invariato
  imageUrl: string;
  originalDescription: string;
  rewrittenDescription: string;
  duration: string;
  durationHours: number;
  level: CourseLevel;
  instructor: string;
  certificate: boolean;
  syllabus: string[];
  learningObjectives: string[];
  targetAudience: string[];
  categoryIds: string[];
  subcategoryIds?: string[];
  tags: string[];
  badges?: CourseBadge[];
  isFeatured?: boolean;
  isRecommended?: boolean;
  createdAt?: string;
  updatedAt: string;
}

function makeUdemyCourse(params: UdemyCourseSeedInput): Course {
  const affiliate = buildCourseAffiliateUrl(params.originalUrl, 'udemy', params.affiliateUrl);
  if (!affiliate.valid || !affiliate.affiliateUrl) {
    throw new Error(`Link Udemy non valido per ${params.id}: ${affiliate.error ?? 'errore sconosciuto'}`);
  }
  return {
    id: params.id,
    title: params.title,
    slug: params.slug,
    source: 'udemy',
    sourceName: 'Udemy',
    originalUrl: affiliate.originalUrl,
    affiliateUrl: affiliate.affiliateUrl,
    imageUrl: params.imageUrl,
    videoUrl: null,
    originalDescription: params.originalDescription,
    rewrittenDescription: params.rewrittenDescription,
    editorialNote:
      'Scheda editoriale redatta da Corsi Digital Marketing online: titolo, copertina e metadati provengono dalla pagina ufficiale Udemy; descrizione riscritta per offrire una valutazione chiara. Prezzo, promozioni coupon e programma aggiornato vanno sempre verificati su Udemy.',
    price: null,
    previousPrice: null,
    currency: 'EUR',
    duration: params.duration,
    durationHours: params.durationHours,
    level: params.level,
    format: 'Video on-demand',
    language: 'Italiano',
    instructor: params.instructor,
    certificate: params.certificate,
    rating: null,
    reviewCount: null,
    syllabus: params.syllabus,
    learningObjectives: params.learningObjectives,
    targetAudience: params.targetAudience,
    categoryIds: params.categoryIds,
    subcategoryIds: params.subcategoryIds ?? [],
    tags: params.tags,
    badges: params.badges ?? ['Nuovo'],
    isFeatured: params.isFeatured ?? false,
    isRecommended: params.isRecommended ?? false,
    isActive: true,
    isDemo: false,
    clickCount: 0,
    lastCheckedAt: params.updatedAt,
    createdAt: params.createdAt ?? '2026-11-28T07:00:00.000Z',
    updatedAt: params.updatedAt,
  };
}

export const UDEMY_SEED_COURSES: Course[] = [
  // =============================================
  // 1. DIGITAL MARKETING (4 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-01',
    title: 'Web Marketing 4.0: il corso completo di digital marketing',
    slug: 'web-marketing-40-il-corso-completo-di-digital-marketing',
    originalUrl: 'https://www.udemy.com/course/web-marketing-40-il-corso-completo-di-digital-marketing/',
    affiliateUrl: 'https://trk.udemy.com/2RvjkG',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/1818276_cf1c_12.jpg',
    originalDescription:
      'Corso completo di web marketing 4.0 su WordPress, SEO, Google Ads, Facebook Ads, social media e DEM per promuovere brand e attività online.',
    rewrittenDescription:
      'Cerchi un percorso unico e completo per padroneggiare l’intero ecosistema del digital marketing senza saltare da una risorsa all’altra? In oltre 25 ore di lezioni pratiche su Udemy, Fabio Pellencin ti accompagna passo dopo passo dalla costruzione autonoma di un sito WordPress al posizionamento SEO su Google, passando per campagne PPC su Google Ads e Facebook Ads fino all’email marketing (DEM). Un manuale video operativo ideale per lanciare un progetto online, potenziare il tuo curriculum o guidare la presenza digitale aziendale con metodo.',
    duration: '25,5 ore',
    durationHours: 25.5,
    level: 'Tutti i livelli',
    instructor: 'Fabio Pellencin',
    certificate: true,
    syllabus: [
      'Creazione e gestione autonoma di un sito web con WordPress',
      'Ottimizzazione SEO e scrittura di pagine orientate alle parole chiave',
      'Campagne pay-per-click su Google Ads e Facebook Ads',
      'Email marketing e crescita delle liste contatti con la DEM',
    ],
    learningObjectives: [
      'Realizzare un sito WordPress pronto per generare traffico e contatti',
      'Integrare SEO, advertising a pagamento e DEM in una strategia coordinata',
      'Impostare e ottimizzare campagne pubblicitarie su Google e Facebook',
    ],
    targetAudience: [
      'Imprenditori e titolari di azienda che vogliono portare il proprio business online',
      'Aspiranti marketer e studenti che desiderano una preparazione completa e spendibile',
    ],
    categoryIds: ['cat-digital-marketing'],
    subcategoryIds: ['sub-dm-strategia'],
    tags: ['Digital Marketing', 'WordPress', 'SEO', 'Google Ads', 'Facebook Ads'],
    badges: ['In evidenza'],
    isFeatured: true,
    isRecommended: true,
    updatedAt: '2026-11-28T07:00:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-02',
    title: 'Marketing Strategico dal tradizionale al digitale',
    slug: 'marketing-strategico',
    originalUrl: 'https://www.udemy.com/course/marketing-strategico/',
    affiliateUrl: 'https://trk.udemy.com/YVM1gq',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/3728378_9c4d_3.jpg',
    originalDescription:
      'Impara a creare un piano di marketing strategico dagli obiettivi di marketing alle tattiche tradizionali e digitali.',
    rewrittenDescription:
      'Pubblicare sui social o investire in pubblicità senza una direzione chiara brucia tempo e budget. Questo corso di 9,5 ore e 100 lezioni ti restituisce il controllo strategico: parti dai pilastri del marketing classico, definisci obiettivi misurabili e traduci la visione in piani operativi digitali e calendari editoriali coerenti. Perfetto per chi si avvicina al marketing per la prima volta o per chi gestisce già canali online ma vuole passare dall’improvvisazione a un piano strategico solido.',
    duration: '9,5 ore',
    durationHours: 9.5,
    level: 'Base',
    instructor: 'Fabio Pellencin',
    certificate: true,
    syllabus: [
      'Principi del marketing strategico tradizionale applicati al digitale',
      'Definizione degli obiettivi, del posizionamento e del target',
      'Costruzione di un piano di marketing integrato',
      'Piani editoriali e tattiche di comunicazione sui social media',
    ],
    learningObjectives: [
      'Progettare un piano di marketing strategico completo partendo da zero',
      'Collegare obiettivi di business, scelta dei canali e tattiche operative',
      'Strutturare una comunicazione social coerente con il posizionamento del brand',
    ],
    targetAudience: [
      'Principianti che vogliono acquisire fondamenta solide di marketing',
      'Chi gestisce già pagine social e vuole introdurre metodo e pianificazione',
    ],
    categoryIds: ['cat-digital-marketing'],
    subcategoryIds: ['sub-dm-strategia'],
    tags: ['Marketing Strategico', 'Piano Marketing', 'Strategia Digitale'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:58:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-03',
    title: 'Digital Marketing Master - Da Zero a Digital',
    slug: 'da-zero-a-digital',
    originalUrl: 'https://www.udemy.com/course/da-zero-a-digital/',
    affiliateUrl: 'https://trk.udemy.com/m4PzgZ',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2069595_885f.jpg',
    originalDescription:
      'Corso Completo di Digital Marketing per costruire un piano digitale concreto, rafforzare la brand identity, produrre contenuti di valore e generare traffico.',
    rewrittenDescription:
      'Un vero master operativo da 23 ore pensato per trasformare chi parte da zero in un professionista capace di orchestrare un progetto digitale dall’inizio alla fine. Guidato da Marcello Cosa, impari a redigere un piano di digital marketing concreto, definire una brand identity riconoscibile, produrre blog e guide ad alto valore e attivare le leve di acquisizione traffico più sostenibili. Ideale per lanciare una startup, costruire un personal brand autorevole o prepararti a lavorare nel settore.',
    duration: '23 ore',
    durationHours: 23,
    level: 'Tutti i livelli',
    instructor: 'Marcello Cosa',
    certificate: true,
    syllabus: [
      'Struttura di un piano di digital marketing passo dopo passo',
      'Brand identity, differenziazione e comunicazione persuasiva online',
      'Produzione di contenuti di valore: articoli, blog e guide PDF',
      'Strategie di acquisizione traffico verso il sito web',
    ],
    learningObjectives: [
      'Costruire e presentare un piano di digital marketing completo e sostenibile',
      'Definire un’identità di brand capace di distinguersi dai competitor',
      'Attirare traffico qualificato combinando contenuti e canali digitali',
    ],
    targetAudience: [
      'Chi vuole acquisire competenze digitali concrete per entrare nel mondo del lavoro',
      'Founder, freelance e professionisti che vogliono promuovere startup o personal brand',
    ],
    categoryIds: ['cat-digital-marketing'],
    subcategoryIds: ['sub-dm-strategia'],
    tags: ['Digital Marketing', 'Brand Identity', 'Traffico Web', 'Strategia'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:56:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-04',
    title: 'Da Principiante a Freelance del Digital Marketing',
    slug: 'the-online-marketing-consultant-il-corso-definitivo-2022',
    originalUrl: 'https://www.udemy.com/course/the-online-marketing-consultant-il-corso-definitivo-2022/',
    affiliateUrl: 'https://trk.udemy.com/DWvQVq',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/4646568_bc19_2.jpg',
    originalDescription:
      'Diventa un Consulente di Digital Marketing di successo, con un corso pratico e completo su strategia, gestione clienti, budget e canali online.',
    rewrittenDescription:
      'Conoscere gli strumenti del marketing non basta se il tuo obiettivo è lavorare in proprio come consulente: servono metodo progettuale, gestione del budget e capacità di acquisire clienti. In 8,5 ore di taglio pratico, Simone Mattioli ti mostra come impostare strategie di online marketing per settori diversi, coordinare fornitori, strutturare offerte chiare e integrare le basi delle Facebook Ads. Una guida diretta per account manager, freelance e professionisti che vogliono lavorare con metodo.',
    duration: '8,5 ore',
    durationHours: 8.5,
    level: 'Tutti i livelli',
    instructor: 'Simone Mattioli',
    certificate: true,
    syllabus: [
      'Impostazione di una strategia di online marketing su misura del cliente',
      'Gestione professionale del progetto: budget, tempistiche e fornitori',
      'Panoramica operativa dei principali canali e basi di Facebook Ads',
      'Vendita della consulenza e acquisizione di nuovi clienti',
    ],
    learningObjectives: [
      'Strutturare un piano di online marketing completo per aziende e PMI',
      'Gestire budget, trattative e relazione professionale con i clienti',
      'Organizzare la propria attività di consulente freelance in modo sostenibile',
    ],
    targetAudience: [
      'Aspiranti consulenti e freelance del digital marketing',
      'Account manager in agenzia e professionisti che vogliono acquisire più clienti',
    ],
    categoryIds: ['cat-digital-marketing'],
    subcategoryIds: ['sub-dm-strategia'],
    tags: ['Freelance', 'Consulenza Digital', 'Digital Marketing', 'Acquisizione Clienti'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:54:00.000Z',
  }),

  // =============================================
  // 2. SOCIAL MEDIA MARKETING (2 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-05',
    title: 'Social Media Marketing - Il Corso Completo con Certificato',
    slug: 'social-media-marketing-il-corso-completo-con-certificato',
    originalUrl: 'https://www.udemy.com/course/social-media-marketing-il-corso-completo-con-certificato/',
    affiliateUrl: 'https://trk.udemy.com/9V7AWQ',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2039648_0173_5.jpg',
    originalDescription:
      'Trasforma la tua carriera con il corso di Social Media Marketing in Italia: strategia social, definizione del target e campagne Facebook e Instagram Ads.',
    rewrittenDescription:
      'Vuoi trasformare i social network in un canale realmente orientato a visibilità, contatti e vendite? Questo percorso completo di 7 ore su Udemy ti guida dalla definizione precisa del pubblico target alla progettazione di una strategia organica coerente, fino all’impostazione di campagne Facebook e Instagram Ads orientate ai risultati. Adatto sia a chi desidera avviare una carriera nel Social Media Marketing in azienda o agenzia, sia a imprenditori e startup pronti a far crescere il proprio brand.',
    duration: '7 ore',
    durationHours: 7,
    level: 'Tutti i livelli',
    instructor: 'Giulio Rosati',
    certificate: true,
    syllabus: [
      'Analisi del pubblico e definizione dei consumatori target',
      'Costruzione di una strategia di Social Media Marketing multi-canale',
      'Impostazione e gestione di campagne Facebook e Instagram Ads',
      'Ottimizzazione della presenza social per aziende, startup e brand',
    ],
    learningObjectives: [
      'Definire una strategia di social media marketing orientata agli obiettivi di business',
      'Pianificare e gestire campagne pubblicitarie su Facebook e Instagram',
      'Sviluppare competenze spendibili come Social Media Specialist in azienda o da freelance',
    ],
    targetAudience: [
      'Chi vuole intraprendere una carriera nel Social Media e Digital Marketing',
      'Imprenditori, startup e gestori di siti che cercano più traffico e vendite dai social',
    ],
    categoryIds: ['cat-social-media-marketing'],
    subcategoryIds: ['sub-smm-strategia'],
    tags: ['Social Media Marketing', 'Instagram', 'Facebook Ads', 'Strategia Social'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:52:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-06',
    title: 'DIVENTA SOCIAL MEDIA MANAGER CORSO COMPLETO Con IA',
    slug: 'diventa-social-media-manager',
    originalUrl: 'https://www.udemy.com/course/diventa-social-media-manager/',
    affiliateUrl: 'https://trk.udemy.com/PzMK0q',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6064227_4606_2.jpg',
    originalDescription:
      'Da zero alla tua nuova figura professionale di Social Media Manager integrando strumenti pratici, gratuiti e intelligenza artificiale.',
    rewrittenDescription:
      'Il ruolo del Social Media Manager oggi richiede non solo creatività e strategia, ma anche la capacità di accelerare il lavoro quotidiano grazie all’intelligenza artificiale. In 7,5 ore e 61 lezioni aggiornate, Gianluca Giovenco ti fornisce le basi teoriche e gli strumenti operativi — molti dei quali gratuiti — per gestire profili professionali, velocizzare la creazione di contenuti con l’IA e posizionarti sul mercato del lavoro con un profilo moderno e competitivo.',
    duration: '7,5 ore',
    durationHours: 7.5,
    level: 'Tutti i livelli',
    instructor: 'Gianluca Giovenco',
    certificate: true,
    syllabus: [
      'Il mestiere del Social Media Manager: competenze, flussi e ruolo professionale',
      'Strumenti gratuiti e operativi per la gestione quotidiana dei canali social',
      'Integrazione dell’intelligenza artificiale nell’ideazione e pianificazione dei contenuti',
      'Posizionamento professionale e orientamento al mercato del lavoro digitale',
    ],
    learningObjectives: [
      'Impostare il proprio profilo professionale come Social Media Manager partendo da zero',
      'Utilizzare strumenti pratici e soluzioni IA per migliorare qualità e velocità operativa',
      'Gestire i canali social aziendali con un metodo strutturato e professionale',
    ],
    targetAudience: [
      'Aspiranti Social Media Manager che vogliono formarsi con strumenti aggiornati',
      'Professionisti e freelance che desiderano integrare l’IA nella gestione social',
    ],
    categoryIds: ['cat-social-media-marketing'],
    subcategoryIds: ['sub-smm-strategia'],
    tags: ['Social Media Manager', 'IA per Social', 'Social Media Marketing'],
    badges: ['Aggiornato'],
    updatedAt: '2026-11-28T06:50:00.000Z',
  }),

  // =============================================
  // 3. SEO (4 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-07',
    title: 'SEO per l’AI e Geo: Come Farti Trovare dai Motori Generativi',
    slug: 'seo-per-ai-e-geo-come-farti-trovare-dai-motori-generativi',
    originalUrl: 'https://www.udemy.com/course/seo-per-ai-e-geo-come-farti-trovare-dai-motori-generativi/',
    affiliateUrl: 'https://trk.udemy.com/AgvmoD',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/7215897_39aa_2.jpg',
    originalDescription:
      'Impara a rendere sito, contenuti e brand visibili su ChatGPT, Gemini, Perplexity, AI Mode e motori generativi tramite strategie GEO.',
    rewrittenDescription:
      'La ricerca online sta cambiando radicalmente: sempre più utenti chiedono risposte direttamente a ChatGPT, Gemini, Perplexity e Google AI Mode. In 4 ore mirate e super attuali, Armand Thanasi ti spiega come i motori generativi selezionano e citano le fonti e come applicare strategie concrete di Generative Engine Optimization (GEO). Imparerai a progettare pagine più chiare, autorevoli e strutturate per conquistare visibilità sia su Google che nelle risposte dell’intelligenza artificiale prima dei tuoi competitor.',
    duration: '4 ore',
    durationHours: 4,
    level: 'Tutti i livelli',
    instructor: 'Armand Thanasi',
    certificate: true,
    syllabus: [
      'Come ChatGPT, Gemini, Perplexity e Google AI scelgono le fonti da citare',
      'Principi operativi di GEO (Generative Engine Optimization)',
      'Struttura editoriale e autorevolezza dei contenuti per motori tradizionali e AI',
      'Analisi del nuovo scenario di ricerca e aggiornamento della strategia SEO',
    ],
    learningObjectives: [
      'Ottimizzare pagine e contenuti per aumentare le citazioni nei motori generativi AI',
      'Applicare un framework GEO replicabile su siti editoriali, aziendali ed e-commerce',
      'Anticipare i cambiamenti della ricerca organica rispetto ai concorrenti',
    ],
    targetAudience: [
      'SEO specialist, content manager e marketer che vogliono padroneggiare la GEO',
      'Imprenditori e brand che desiderano essere visibili nelle risposte AI',
    ],
    categoryIds: ['cat-seo'],
    subcategoryIds: ['sub-seo-base'],
    tags: ['SEO', 'GEO', 'AI Search', 'ChatGPT', 'Visibilità Organica'],
    badges: ['Aggiornato'],
    isFeatured: true,
    isRecommended: true,
    updatedAt: '2026-11-28T06:48:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-08',
    title: 'SEO & IA SEO 2026: Domina Google e i risultati IA',
    slug: 'seo-ia-italiano',
    originalUrl: 'https://www.udemy.com/course/seo-ia-italiano/',
    affiliateUrl: 'https://trk.udemy.com/gRxDb0',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6938251_27c3.jpg',
    originalDescription:
      'Masterclass SEO con strumenti IA, backlinks, SEO tecnico, GEO e sistemi provati per aumentare il tuo ranking su Google e risultati AI.',
    rewrittenDescription:
      'Una masterclass concentrata di 3,5 ore che unisce i fondamenti tecnici della SEO moderna alla velocità operativa degli strumenti di intelligenza artificiale. Con Yassine Rochd impari a leggere l’intento di ricerca per selezionare le keyword più redditizie, rendere il sito veloce e facilmente scansionabile, strutturare contenuti che superano i competitor in SERP e integrare backlink e logiche GEO in un unico flusso di lavoro aggiornato al 2026.',
    duration: '3,5 ore',
    durationHours: 3.5,
    level: 'Tutti i livelli',
    instructor: 'Yassine Rochd',
    certificate: true,
    syllabus: [
      'Funzionamento dell’algoritmo di Google e dei risultati generativi AI',
      'Keyword research orientata al search intent con supporto IA',
      'SEO tecnica: velocità, architettura del sito e scansionabilità',
      'Contenuti ottimizzati, backlink e logiche GEO per il ranking',
    ],
    learningObjectives: [
      'Applicare un metodo ordinato per migliorare il posizionamento su Google e nei risultati AI',
      'Individuare parole chiave ad alto potenziale commerciale e informativo',
      'Correggere i colli di bottiglia tecnici che frenano la crescita organica del sito',
    ],
    targetAudience: [
      'Chi gestisce siti web, blog o e-commerce e vuole accelerare la SEO con l’IA',
      'Freelance e consulenti digitali in cerca di un metodo snello e aggiornato',
    ],
    categoryIds: ['cat-seo'],
    subcategoryIds: ['sub-seo-base'],
    tags: ['SEO', 'IA SEO', 'SEO Tecnica', 'GEO', 'Keyword Research'],
    badges: ['Aggiornato'],
    updatedAt: '2026-11-28T06:46:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-09',
    title: 'Corso SEO da Zero a Esperto: formazione SEO professionale!',
    slug: 'corso-seo-da-zero-a-specialista-seo',
    originalUrl: 'https://www.udemy.com/course/corso-seo-da-zero-a-specialista-seo/',
    affiliateUrl: 'https://trk.udemy.com/B5vxX4',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6105111_8445_2.jpg',
    originalDescription:
      'Formazione SEO professionale da zero a esperto: SERP, fattori di ranking, keyword research, SEO On-Page, indicizzazione, sitemap, robots e link building.',
    rewrittenDescription:
      'Vuoi capire la SEO dalle fondamenta senza lasciare lacune tecniche? In 7 ore suddivise in 74 lezioni chiare e progressive, Giuseppe Tartarelli ti porta dalla comprensione della SERP e dei fattori di ranking fino alla padronanza della keyword research, dell’ottimizzazione on-page (anche per siti multilingua), della gestione di sitemap e robots.txt e della link building. Un percorso completo pensato per rendere autonomo chi parte da zero e punta a lavorare sulla SEO in modo professionale.',
    duration: '7 ore',
    durationHours: 7,
    level: 'Base',
    instructor: 'Giuseppe Tartarelli',
    certificate: true,
    syllabus: [
      'Motori di ricerca, SERP e principali fattori di ranking su Google',
      'Ricerca e selezione strategica delle parole chiave',
      'SEO On-Page per contenuti, architettura e siti multilingua',
      'Indicizzazione, gestione sitemap, robots.txt e link building',
    ],
    learningObjectives: [
      'Condurre in autonomia una keyword research mirata agli obiettivi del sito',
      'Ottimizzare struttura, testi e segnali di indicizzazione risolvendo errori tecnici',
      'Impostare attività di SEO off-page e link building in sicurezza',
    ],
    targetAudience: [
      'Principianti assoluti che desiderano diventare autonomi nella SEO',
      'Webmaster, blogger e marketer che vogliono consolidare le basi tecniche',
    ],
    categoryIds: ['cat-seo'],
    subcategoryIds: ['sub-seo-base'],
    tags: ['SEO', 'SEO On-Page', 'Indicizzazione', 'Link Building'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:44:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-10',
    title: 'Corso SEO Completo: come ottimizzare il tuo sito WordPress',
    slug: 'corso-seo-completo',
    originalUrl: 'https://www.udemy.com/course/corso-seo-completo/',
    affiliateUrl: 'https://trk.udemy.com/WOM4Dn',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2096006_1ca0_3.jpg',
    originalDescription:
      'Corso completo su come ottimizzare un sito WordPress per Google: backlink, velocità, CTR, autorità e scelta strategica delle keyword.',
    rewrittenDescription:
      'Se il tuo progetto gira su WordPress e vuoi trasformarlo in una macchina organica capace di attrarre traffico costante, questo percorso monumentale da 20,5 ore e 225 lezioni scende nel dettaglio di ogni leva decisiva. Dai criteri per selezionare parole chiave strategiche fino all’ottimizzazione di velocità, CTR, tempo di permanenza, autorevolezza e prevenzione delle penalizzazioni: un laboratorio pratico completo per far scalare la SERP al tuo sito WordPress.',
    duration: '20,5 ore',
    durationHours: 20.5,
    level: 'Tutti i livelli',
    instructor: 'Matteo Olla, Alberto Olla, Digital5 LTD',
    certificate: true,
    syllabus: [
      'Selezione strategica delle keyword e architettura SEO su WordPress',
      'Ottimizzazione delle performance: velocità, CTR e tempo di permanenza',
      'Autorevolezza del dominio e strategie di acquisizione backlink',
      'Prevenzione delle penalizzazioni e manutenzione SEO continua',
    ],
    learningObjectives: [
      'Configurare e ottimizzare un sito WordPress secondo le migliori pratiche SEO',
      'Aumentare il traffico organico qualificato migliorando CTR e tempi di caricamento',
      'Proteggere il sito da errori tecnici e penalizzazioni dei motori di ricerca',
    ],
    targetAudience: [
      'Proprietari di siti, blog ed e-commerce realizzati con WordPress',
      'Consulenti web e SEO che vogliono una guida verticale sull’ecosistema WordPress',
    ],
    categoryIds: ['cat-seo'],
    subcategoryIds: ['sub-seo-base'],
    tags: ['SEO WordPress', 'SEO', 'Velocità Sito', 'Backlink'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:42:00.000Z',
  }),

  // =============================================
  // 4. SEM E GOOGLE ADS (3 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-11',
    title: 'Google Ads PRO 2026 - Corso Completo da Zero a PRO (con AI)',
    slug: 'google-ads-pro',
    originalUrl: 'https://www.udemy.com/course/google-ads-pro/',
    affiliateUrl: 'https://trk.udemy.com/bkMG36',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/4432370_0291_19.jpg',
    originalDescription:
      'Corso Google Ads completo e sempre aggiornato: crea campagne orientate ai risultati e al ROI con strategia, pratica e AI.',
    rewrittenDescription:
      'Investire su Google Ads senza un tracciamento preciso significa guidare a fari spenti. In 13 ore e 87 lezioni aggiornate al 2026, Marco Pelucca ti porta dalle fondamenta a una gestione orientata al ROI: impari a strutturare campagne Rete di Ricerca e Display, configurare correttamente il monitoraggio delle conversioni e sfruttare gli automatismi e l’AI di Google Ads a tuo vantaggio, evitando gli sprechi di budget più comuni.',
    duration: '13 ore',
    durationHours: 13,
    level: 'Tutti i livelli',
    instructor: 'Marco Pelucca',
    certificate: true,
    syllabus: [
      'Architettura professionale dell’account e strategia orientata al ROI',
      'Campagne Rete di Ricerca e Rete Display ad alta pertinenza',
      'Tracciamento delle conversioni e lettura dei dati di performance',
      'Utilizzo efficace delle funzioni di Intelligenza Artificiale di Google Ads',
    ],
    learningObjectives: [
      'Creare e ottimizzare campagne Search e Display focalizzate su lead e vendite',
      'Configurare le conversioni per misurare con precisione il ritorno sull’investimento',
      'Guidare gli algoritmi AI di Google con segnali e strutture di campagna corretti',
    ],
    targetAudience: [
      'Imprenditori, marketer e consulenti che vogliono gestire Google Ads in autonomia',
      'Advertiser che desiderano aggiornare le proprie competenze all’ecosistema AI 2026',
    ],
    categoryIds: ['cat-sem-google-ads'],
    subcategoryIds: ['sub-sem-search'],
    tags: ['Google Ads', 'SEM', 'AI Advertising', 'Conversioni', 'ROI'],
    badges: ['Aggiornato'],
    isFeatured: true,
    isRecommended: true,
    updatedAt: '2026-11-28T06:40:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-12',
    title: 'Google Ads 2026: Corso completo passo per passo',
    slug: 'google-ads-corso',
    originalUrl: 'https://www.udemy.com/course/google-ads-corso/',
    affiliateUrl: 'https://trk.udemy.com/OYMnRG',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6685047_4d69.jpg',
    originalDescription:
      'Impara a usare Google Ads in 3 ore: crea e ottimizza campagne Google Ads efficaci, anche partendo da zero.',
    rewrittenDescription:
      'Hai poco tempo e vuoi capire subito come lanciare la tua prima campagna Google Ads senza perderti tra decine di menu complessi? In 3,5 ore essenziali e dirette al punto, Yassine Rochd ti accompagna nella logica della rete di ricerca Google, nella scelta dell’obiettivo pubblicitario giusto e nella corretta gerarchia tra campagne, gruppi di annunci e creatività. Una rampa di lancio rapida e concreta per partire con il piede giusto nel 2026.',
    duration: '3,5 ore',
    durationHours: 3.5,
    level: 'Tutti i livelli',
    instructor: 'Yassine Rochd',
    certificate: true,
    syllabus: [
      'Logica delle aste e funzionamento della rete di ricerca Google',
      'Scelta degli obiettivi pubblicitari e impostazione dell’account',
      'Struttura operativa: campagne, gruppi di annunci e annunci persuasivi',
      'Lancio e prime ottimizzazioni della campagna',
    ],
    learningObjectives: [
      'Apprendere le basi operative di Google Ads in modo rapido e ordinato',
      'Strutturare e attivare la propria prima campagna sulla rete di ricerca',
      'Evitare gli errori iniziali di configurazione che disperdono il budget',
    ],
    targetAudience: [
      'Principianti e titolari di attività che vogliono attivare subito Google Ads',
      'Professionisti digitali che cercano un corso snello e pragmatico',
    ],
    categoryIds: ['cat-sem-google-ads'],
    subcategoryIds: ['sub-sem-search'],
    tags: ['Google Ads', 'SEM', 'Campagne Search', 'Pay-per-Click'],
    badges: ['Aggiornato'],
    updatedAt: '2026-11-28T06:38:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-13',
    title: 'Corso Google Ads Pratico & AI',
    slug: 'corso-google-ads',
    originalUrl: 'https://www.udemy.com/course/corso-google-ads/',
    affiliateUrl: 'https://trk.udemy.com/2RvjrG',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2214450_3fbf_11.jpg',
    originalDescription:
      'Dalle basi alle tecniche per garantire performance di alto livello alle campagne di Ricerca, Display, Remarketing e Performance Max con prompt AI.',
    rewrittenDescription:
      'Un corso operativo da 10 ore e 76 lezioni che abbina la padronanza tecnica di Google Ads a prompt AI pronti all’uso per analizzare l’account, scoprire keyword ad alto intento e migliorare i risultati. Con Massimo Merlin impari a progettare campagne Search, Display, Remarketing e Performance Max su misura, intervenendo sul ranking degli annunci per contenere i costi per clic e aumentare il volume di conversioni utili.',
    duration: '10 ore',
    durationHours: 10,
    level: 'Tutti i livelli',
    instructor: 'Massimo Merlin',
    certificate: true,
    syllabus: [
      'Ricerca keyword e analisi dell’account con prompt AI operativi',
      'Creazione di campagne Ricerca, Display e Remarketing personalizzate',
      'Impostazione e gestione delle campagne Performance Max',
      'Ottimizzazione di Quality Score, ranking e costo per conversione',
    ],
    learningObjectives: [
      'Sfruttare prompt AI per accelerare l’analisi delle keyword e degli annunci',
      'Gestire in autonomia campagne Ricerca, Display, Remarketing e Performance Max',
      'Migliorare l’efficienza del budget riducendo i costi e aumentando le conversioni',
    ],
    targetAudience: [
      'Marketer, freelance e responsabili marketing che gestiscono campagne Google Ads',
      'Imprenditori che vogliono padroneggiare anche Remarketing e Performance Max',
    ],
    categoryIds: ['cat-sem-google-ads'],
    subcategoryIds: ['sub-sem-search'],
    tags: ['Google Ads', 'Performance Max', 'Remarketing', 'AI Prompt'],
    badges: ['Aggiornato'],
    updatedAt: '2026-11-28T06:36:00.000Z',
  }),

  // =============================================
  // 5. META ADS E ADVERTISING (3 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-14',
    title: 'Meta Ads 2026: Facebook e Instagram per il Business Online',
    slug: 'meta-ads-facebook-instagram-business-online',
    originalUrl: 'https://www.udemy.com/course/meta-ads-facebook-instagram-business-online/',
    affiliateUrl: 'https://trk.udemy.com/dyMLay',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6909231_68a3_2.jpg',
    originalDescription:
      'Crea, gestisci e ottimizza campagne Facebook e Instagram Ads per aumentare vendite, lead e visibilità, passo dopo passo.',
    rewrittenDescription:
      'Vuoi iniziare con Facebook e Instagram Ads nel 2026 senza commettere errori di configurazione che bloccano l’account o bruciano il budget? In 5,5 ore chiare e aggiornate, Claudia Simonetto ti guida dall’impostazione corretta di Business Manager e Dataset/Pixel fino alla gerarchia Campagna > Gruppo > Inserzione, insegnandoti a definire il pubblico ideale, impostare strategie di retargeting e allocare il budget con disciplina per generare lead e vendite reali.',
    duration: '5,5 ore',
    durationHours: 5.5,
    level: 'Base',
    instructor: 'Claudia Simonetto',
    certificate: true,
    syllabus: [
      'Configurazione pulita di Business Manager, Pagina e Account Pubblicitario',
      'Installazione e verifica del Dataset / Meta Pixel per il tracciamento',
      'Struttura delle campagne e gestione intelligente del budget',
      'Definizione dei pubblici, targeting e flussi di retargeting',
    ],
    learningObjectives: [
      'Impostare l’infrastruttura Meta Business in modo ordinato e conforme',
      'Tracciare correttamente azioni e conversioni sul sito con il Pixel/Dataset',
      'Lanciare campagne Facebook e Instagram Ads mirate a lead e vendite',
    ],
    targetAudience: [
      'Chi parte da zero con la pubblicità su Facebook e Instagram',
      'Imprenditori, e-commerce manager e social media manager che vogliono fare adv',
    ],
    categoryIds: ['cat-meta-ads'],
    subcategoryIds: ['sub-meta-pixel'],
    tags: ['Meta Ads', 'Facebook Ads', 'Instagram Ads', 'Business Manager'],
    badges: ['Aggiornato'],
    updatedAt: '2026-11-28T06:34:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-15',
    title: 'Facebook Ads 2026: Corso Completo Meta Ads e Instagram Ads',
    slug: 'facebook-ads-corso-completo-meta-ads-e-instagram-ads',
    originalUrl: 'https://www.udemy.com/course/facebook-ads-corso-completo-meta-ads-e-instagram-ads/',
    affiliateUrl: 'https://trk.udemy.com/7Xvy5O',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/7425267_1466_2.jpg',
    originalDescription:
      'Pubblicità online da zero: targeting, pixel, API Conversions, ABO/CBO, retargeting, lead generation, hook creativi e scaling su Meta Ads.',
    rewrittenDescription:
      'Un percorso tecnico e pratico da 6,5 ore e 82 lezioni costruito attorno a ciò che funziona davvero oggi su Meta Ads. Radouane Driouich affronta nodi cruciali come la configurazione congiunta di Pixel e Conversions API per superare i limiti di tracciamento, la scelta ragionata tra budget ABO e CBO, la prevenzione della sovrapposizione dei pubblici e la scrittura di hook capaci di fermare lo scroll su Reels, Stories, video e caroselli. Un riferimento concreto per media buyer, freelance e aziende.',
    duration: '6,5 ore',
    durationHours: 6.5,
    level: 'Tutti i livelli',
    instructor: 'Radouane Driouich',
    certificate: true,
    syllabus: [
      'Setup Business Manager, Pixel, Eventi di test e Conversions API (CAPI)',
      'Gerarchia campagne, obiettivi di business e budget ABO vs CBO',
      'Targeting avanzato: pubblici ampi, interessi, personalizzati e lookalike',
      'Creatività che fermano lo scroll: hook, Reels, Stories, video e scaling',
    ],
    learningObjectives: [
      'Configurare Pixel e Conversions API per dati pubblicitari affidabili',
      'Scegliere con criterio tra ABO e CBO evitando la concorrenza interna fra ad set',
      'Progettare creatività e hook ad alto impatto per lead generation e vendite',
    ],
    targetAudience: [
      'Aspiranti media buyer e advertiser che vogliono offrire la gestione campagne come servizio',
      'Imprenditori, responsabili marketing e social media manager pronti a scalare le ads',
    ],
    categoryIds: ['cat-meta-ads'],
    subcategoryIds: ['sub-meta-pixel'],
    tags: ['Meta Ads', 'Conversions API', 'Retargeting', 'Media Buying', 'Instagram Ads'],
    badges: ['Aggiornato'],
    isFeatured: true,
    updatedAt: '2026-11-28T06:32:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-16',
    title: 'Corso Pratico Meta Ads in 2 Settimane: Facebook e Instagram',
    slug: 'corso-pratico-meta-ads-in-2-settimane-facebook-e-instagram',
    originalUrl: 'https://www.udemy.com/course/corso-pratico-meta-ads-in-2-settimane-facebook-e-instagram/',
    affiliateUrl: 'https://trk.udemy.com/qWaA4O',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6120129_4754_3.jpg',
    originalDescription:
      'Impara a fare pubblicità efficaci da zero su Facebook e Instagram con ricerche di mercato, copywriting per annunci, analisi dati e supporto di ChatGPT.',
    rewrittenDescription:
      'Pensato per chi desidera un piano intensivo e lineare da completare in due settimane, questo corso da 6,5 ore ti accompagna dall’analisi del pubblico e dei competitor fino al lancio e alla lettura dei risultati su Meta Ads. Un punto di forza pratico è l’attenzione al lato creativo: impari le tecniche di copywriting persuasivo per le inserzioni e come affiancare ChatGPT per generare varianti di testo efficaci da testare subito nelle tue campagne.',
    duration: '6,5 ore',
    durationHours: 6.5,
    level: 'Base',
    instructor: 'Maurizio Amato',
    certificate: true,
    syllabus: [
      'Ricerca di mercato, analisi del pubblico e studio dei competitor',
      'Orientamento pratico nella piattaforma Meta Ads e lancio campagne',
      'Copywriting per inserzioni e supporto di ChatGPT per generare varianti',
      'Lettura dei dati e ottimizzazione continua delle performance',
    ],
    learningObjectives: [
      'Muoverti con sicurezza nella gestione di campagne Facebook e Instagram da zero',
      'Scrivere annunci più incisivi combinando copywriting persuasivo e ChatGPT',
      'Interpretare le metriche principali per migliorare i risultati nel tempo',
    ],
    targetAudience: [
      'Imprenditori e liberi professionisti che vogliono promuovere i propri servizi in autonomia',
      'Marketer che cercano un metodo rapido e strutturato per lanciare Meta Ads',
    ],
    categoryIds: ['cat-meta-ads'],
    subcategoryIds: ['sub-meta-pixel'],
    tags: ['Meta Ads', 'Copywriting Annunci', 'ChatGPT', 'Facebook Ads'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:30:00.000Z',
  }),

  // =============================================
  // 6. EMAIL MARKETING (3 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-17',
    title: 'Corso di Email Marketing - Esempi pratici con Mailchimp',
    slug: 'corso-email-marketing-mailchimp',
    originalUrl: 'https://www.udemy.com/course/corso-email-marketing-mailchimp/',
    affiliateUrl: 'https://trk.udemy.com/rEmGQB',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/1978230_7633_5.jpg',
    originalDescription:
      'Scopri come creare una lista, segmentarla e realizzare campagne di email marketing e automazioni efficaci con Mailchimp.',
    rewrittenDescription:
      'L’email rimane uno dei canali diretti più affidabili per coltivare relazioni con clienti e lettori, ma solo se imposti liste pulite e segmentazioni intelligenti. In 4 ore e 40 lezioni ricche di esempi concreti su Mailchimp, Massimo Merlin ti mostra come strutturare una strategia di email marketing completa: dalla raccolta e organizzazione dei contatti alla creazione di newsletter curate fino alle prime campagne automatizzate pronte a lavorare per il tuo business.',
    duration: '4 ore',
    durationHours: 4,
    level: 'Base',
    instructor: 'Massimo Merlin',
    certificate: true,
    syllabus: [
      'Strategia di email marketing e ruolo della newsletter nel funnel',
      'Creazione, gestione e segmentazione efficace delle liste su Mailchimp',
      'Progettazione grafica e invio di campagne newsletter',
      'Impostazione delle principali sequenze automatizzate',
    ],
    learningObjectives: [
      'Utilizzare con sicurezza le funzionalità operative di Mailchimp',
      'Segmentare i contatti per inviare comunicazioni pertinenti e meno invasive',
      'Lanciare newsletter e flussi automatizzati orientati agli obiettivi aziendali',
    ],
    targetAudience: [
      'Proprietari di siti, blog e piccole aziende che vogliono avviare l’email marketing',
      'Professionisti e dipendenti che desiderano padroneggiare Mailchimp con esempi reali',
    ],
    categoryIds: ['cat-email-marketing'],
    tags: ['Email Marketing', 'Mailchimp', 'Newsletter', 'Segmentazione'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:28:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-18',
    title: 'Email Marketing con AWeber',
    slug: 'email-marketing-con-aweber',
    originalUrl: 'https://www.udemy.com/course/email-marketing-con-aweber/',
    affiliateUrl: 'https://trk.udemy.com/L0MnX3',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/4218276_5fd3_7.jpg',
    originalDescription:
      'Aumenta le vendite con campagne di Email Marketing su AWeber: lead magnet, landing page, sequenze follow-up, normativa privacy e deliverability.',
    rewrittenDescription:
      'Costruire una lista contatti che converte richiede molto più di un semplice modulo di iscrizione: servono un lead magnet desiderabile, conformità alle normative, buona deliverability e copy efficace. In 7,5 ore e 40 lezioni dedicate ad AWeber, Mario Vecchioni ti insegna a progettare landing page di acquisizione, impostare sequenze di follow-up automatiche e scrivere email di vendita che raggiungono la casella principale evitando i filtri antispam.',
    duration: '7,5 ore',
    durationHours: 7.5,
    level: 'Base',
    instructor: 'Mario Vecchioni',
    certificate: true,
    syllabus: [
      'Raccolta contatti nel rispetto delle normative nazionali e internazionali',
      'Creazione di Lead Magnet e Landing Page ad alta conversione',
      'Configurazione delle sequenze automatiche di Follow Up su AWeber',
      'Copywriting per email di vendita e buone pratiche anti-spam',
    ],
    learningObjectives: [
      'Impostare in autonomia un sistema completo di acquisizione contatti con AWeber',
      'Scrivere email commerciali chiare migliorando la deliverability in inbox',
      'Automatizzare il follow-up per trasformare i nuovi iscritti in clienti',
    ],
    targetAudience: [
      'Liberi professionisti e aziende che usano o vogliono adottare AWeber',
      'Marketer interessati a combinare lead magnet, copywriting e automazione email',
    ],
    categoryIds: ['cat-email-marketing'],
    tags: ['Email Marketing', 'AWeber', 'Lead Magnet', 'Deliverability'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:26:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-19',
    title: "Introduzione a Mailchimp per l'Email Marketing Digitale",
    slug: 'introduzione-a-mailchimp-per-lemail-marketing-digitale',
    originalUrl: 'https://www.udemy.com/course/introduzione-a-mailchimp-per-lemail-marketing-digitale/',
    affiliateUrl: 'https://trk.udemy.com/qWaA4q',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/5013782_b181_4.jpg',
    originalDescription:
      'Introduzione rapida a Mailchimp per principianti: gestione contatti, moduli di iscrizione, landing page, prima newsletter e automazione base.',
    rewrittenDescription:
      'Se vuoi muovere i primi passi su Mailchimp in appena un’ora senza tecnicismi superflui, questo mini-corso essenziale di Emanuele B. va subito al concreto. In 8 lezioni snelle impari a caricare e organizzare i contatti, attivare il modulo di iscrizione, realizzare una landing page di base, creare la tua prima automazione e inviare una newsletter pulita. Perfetto come primo avvio rapido per blogger, freelance e content editor.',
    duration: '1 ora',
    durationHours: 1,
    level: 'Base',
    instructor: 'Emanuele B.',
    certificate: true,
    syllabus: [
      'Panoramica dell’interfaccia Mailchimp per principianti',
      'Gestione, importazione contatti e moduli di iscrizione',
      'Creazione di una landing page e di una prima automazione',
      'Composizione e invio della prima newsletter',
    ],
    learningObjectives: [
      'Configurare in autonomia il proprio primo account Mailchimp',
      'Raccogliere nuovi iscritti tramite moduli e landing page integrate',
      'Preparare e spedire la prima newsletter senza errori di impostazione',
    ],
    targetAudience: [
      'Blogger, freelance e web content editor alla prima esperienza con Mailchimp',
      'Chi cerca un’introduzione veloce e operativa di 60 minuti',
    ],
    categoryIds: ['cat-email-marketing'],
    tags: ['Mailchimp', 'Email Marketing', 'Principianti', 'Newsletter'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:24:00.000Z',
  }),

  // =============================================
  // 7. CONTENT MARKETING (3 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-20',
    title: 'Corso Content Marketing: Domina TikTok e Instagram Reels',
    slug: 'corso-content-marketing-strategy',
    originalUrl: 'https://www.udemy.com/course/corso-content-marketing-strategy/',
    affiliateUrl: 'https://trk.udemy.com/PzMKyM',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6408939_717b.jpg',
    originalDescription:
      'Diventa Content Creator: crea contenuti brevi per TikTok e Instagram Reels, pianifica la nicchia, usa Canva e CapCut e monetizza il profilo.',
    rewrittenDescription:
      'I video verticali brevi sono oggi il motore principale della scoperta organica, ma catturare l’attenzione nei primi secondi richiede tecnica e strategia. In 7,5 ore e 54 lezioni, Luca Tornabene ti mostra come scegliere una nicchia profittevole con Google Trends e Keyword Planner, costruire un piano editoriale costante, montare Reels e TikTok incisivi con CapCut, curare grafiche con Canva e trasformare l’audience in clienti attraverso funnel mirati.',
    duration: '7,5 ore',
    durationHours: 7.5,
    level: 'Tutti i livelli',
    instructor: 'Luca Tornabene',
    certificate: true,
    syllabus: [
      'Individuazione della nicchia con Google Trends e Keyword Planner',
      'Ottimizzazione dei profili e calendario editoriale per TikTok e Instagram',
      'Produzione di video brevi con CapCut e caroselli grafici con Canva',
      'Strategie di monetizzazione e funnel per convertire i follower in clienti',
    ],
    learningObjectives: [
      'Progettare contenuti brevi in linea con gli algoritmi di TikTok e Instagram Reels',
      'Produrre autonomamente grafiche e video verticali curati con Canva e CapCut',
      'Collegare la crescita organica dei profili a un modello di monetizzazione sostenibile',
    ],
    targetAudience: [
      'Aspiranti content creator, freelance e imprenditori che puntano ai video brevi',
      'Professionisti del digital marketing che vogliono dominare Reels e TikTok',
    ],
    categoryIds: ['cat-content-marketing'],
    tags: ['Content Marketing', 'TikTok', 'Instagram Reels', 'CapCut', 'Canva'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:22:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-21',
    title: 'Content Marketing - Creare contenuti aziendali online',
    slug: 'content-marketing-completo',
    originalUrl: 'https://www.udemy.com/course/content-marketing-completo/',
    affiliateUrl: 'https://trk.udemy.com/enLqK6',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2891092_e62b_2.jpg',
    originalDescription:
      'Come creare contenuti online di comunicazione aziendale per sostenere il marketing e le vendite lungo tutto l’inbound content funnel.',
    rewrittenDescription:
      'Scrivere articoli o post scollegati dagli obiettivi commerciali raramente porta risultati concreti per un’azienda. In questo corso di 7,5 ore firmato Communication Village impari a strutturare un vero sistema di inbound e content marketing: definisci i destinatari chiave, assegni obiettivi chiari a ogni formato e progetti contenuti specifici per ciascuna fase del funnel decisionale, così da supportare attivamente marketing e vendite.',
    duration: '7,5 ore',
    durationHours: 7.5,
    level: 'Tutti i livelli',
    instructor: 'Communication Village',
    certificate: true,
    syllabus: [
      'Principi di inbound marketing e content marketing aziendale',
      'Definizione dei destinatari e degli obiettivi editoriali',
      'Progettazione del content marketing funnel',
      'Scelta ed elaborazione dei formati di contenuto per ogni fase d’acquisto',
    ],
    learningObjectives: [
      'Allineare la produzione editoriale aziendale agli obiettivi di marketing e vendita',
      'Mappare i contenuti più efficaci per attrazione, considerazione e conversione',
      'Gestire la comunicazione online con un impianto strategico strutturato',
    ],
    targetAudience: [
      'Redattori, copywriter e responsabili marketing che curano canali aziendali',
      'Professionisti con buona scrittura che vogliono orientarla al business digitale',
    ],
    categoryIds: ['cat-content-marketing'],
    tags: ['Content Marketing', 'Inbound Marketing', 'Funnel', 'Comunicazione Aziendale'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:20:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-22',
    title: 'Content Marketing tecniche per scrivere contenuti per il Web',
    slug: 'web-content-marketing-tecniche-per-scrivere-contenuti',
    originalUrl: 'https://www.udemy.com/course/web-content-marketing-tecniche-per-scrivere-contenuti/',
    affiliateUrl: 'https://trk.udemy.com/AgvmWJ',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2027828_3161_7.jpg',
    originalDescription:
      'Corso di Web Content Manager: storytelling, copywriting, tecniche editoriali e strategie di branded content per trasformare i lettori in clienti.',
    rewrittenDescription:
      'Scrivere per il web significa farsi leggere in pochi secondi, trasmettere valore e guidare il lettore verso una relazione duratura con il brand. In 5,5 ore e 35 lezioni, Massimo Merlin approfondisce il mestiere del Web Content Manager: dall’analisi dei linguaggi e dei toni di voce alle tecniche di storytelling e branded content, fino agli accorgimenti editoriali che trasformano un target passivo in una community fedele e pronta all’acquisto.',
    duration: '5,5 ore',
    durationHours: 5.5,
    level: 'Tutti i livelli',
    instructor: 'Massimo Merlin',
    certificate: true,
    syllabus: [
      'Progettazione editoriale e stili di scrittura per il web',
      'Storytelling e strategie di Branded Content',
      'Trasformare il pubblico aziendale in una community attiva',
      'Tecniche di scrittura orientate a fidelizzazione e vendita',
    ],
    learningObjectives: [
      'Scegliere registri linguistici e strutture editoriali adatti al lettore digitale',
      'Applicare lo storytelling per rafforzare il posizionamento del brand',
      'Produrre contenuti web capaci di sostenere sia la fiducia sia la conversione',
    ],
    targetAudience: [
      'Addetti alla comunicazione, freelance e piccole aziende che gestiscono i propri contenuti',
      'Chi vuole specializzarsi come Web Content Manager e migliorare la propria scrittura online',
    ],
    categoryIds: ['cat-content-marketing'],
    tags: ['Web Content', 'Storytelling', 'Branded Content', 'Content Marketing'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:18:00.000Z',
  }),

  // =============================================
  // 8. COPYWRITING (4 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-23',
    title: 'CORSO COPYWRITING 2023 (Corso completo - 10 ore)',
    slug: 'action-writing-scrivere-per-coinvolgere-e-vendere',
    originalUrl: 'https://www.udemy.com/course/action-writing-scrivere-per-coinvolgere-e-vendere/',
    affiliateUrl: 'https://trk.udemy.com/X4Mdmy',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/1783532_85da_4.jpg',
    originalDescription:
      'Modelli e tecniche di scrittura persuasiva per comunicare, coinvolgere e vendere di più attraverso i tre livelli di scrittura: efficace, persuasiva e influente.',
    rewrittenDescription:
      'Perché alcuni testi vengono ignorati dopo due righe mentre altri tengono il lettore incollato fino alla call-to-action? In 11 ore dense di esempi applicabili, Gabriele Prevato smonta i meccanismi della scrittura efficace, persuasiva e influente. Imparerai a superare la diffidenza iniziale in email, post e pagine web, spostando il focus dalle caratteristiche tecniche del prodotto ai bisogni reali delle persone per comunicare con impatto e vendere di più.',
    duration: '11 ore',
    durationHours: 11,
    level: 'Tutti i livelli',
    instructor: 'Gabriele Prevato',
    certificate: true,
    syllabus: [
      'I tre livelli di scrittura: efficace, persuasiva e influente',
      'Come suscitare curiosità e superare apatia e diffidenza del lettore',
      'Modelli pratici per email, post social, articoli e pagine di presentazione',
      'Comunicazione centrata sulle persone invece che sul solo prodotto',
    ],
    learningObjectives: [
      'Applicare modelli collaudati di scrittura persuasiva a email, post e pagine web',
      'Presentare prodotti e servizi partendo dai reali bisogni del cliente',
      'Aumentare attenzione, coinvolgimento e tasso di risposta dei propri testi',
    ],
    targetAudience: [
      'Titolari di attività, liberi professionisti, venditori e social media manager',
      'Chi desidera un corso esteso di copywriting pratico subito applicabile',
    ],
    categoryIds: ['cat-copywriting'],
    tags: ['Copywriting', 'Scrittura Persuasiva', 'Email Copy', 'Vendita'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:16:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-24',
    title: 'Corso Copywriting: Scrittura Persuasiva Per Vendere!',
    slug: 'corso-copywriting-scrittura-persuasiva-per-vendere',
    originalUrl: 'https://www.udemy.com/course/corso-copywriting-scrittura-persuasiva-per-vendere/',
    affiliateUrl: 'https://trk.udemy.com/oNkz4e',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6773785_6d9c.jpg',
    originalDescription:
      'Master di Copywriting Persuasivo: tecniche collaudate per scrivere testi che convertono, strutturare campagne efficaci e costruire un portfolio solido.',
    rewrittenDescription:
      'Se punti a trasformare la scrittura persuasiva in una competenza professionale spendibile con i clienti, questo corso da 5 ore di Giuseppe Tartarelli combina le tecniche chiave del copywriting commerciale con un focus concreto sulla costruzione del tuo portfolio. Imparerai a strutturare testi orientati alla conversione e a progettare campagne coerenti, acquisendo un metodo chiaro per proporti sul mercato come copywriter.',
    duration: '5 ore',
    durationHours: 5,
    level: 'Tutti i livelli',
    instructor: 'Giuseppe Tartarelli',
    certificate: true,
    syllabus: [
      'Fondamenti e leve psicologiche della scrittura persuasiva',
      'Struttura di testi commerciali orientati alla conversione',
      'Progettazione di campagne di copywriting coerenti',
      'Costruzione di un portfolio professionale per acquisire clienti',
    ],
    learningObjectives: [
      'Scrivere testi persuasivi mirati a far compiere un’azione chiara al lettore',
      'Organizzare campagne di copywriting complete per canali digitali',
      'Preparare un portfolio convincente per presentarsi ad aziende e clienti',
    ],
    targetAudience: [
      'Aspiranti copywriter freelance che vogliono costruire il proprio portfolio',
      'Imprenditori e marketer che vogliono migliorare le conversioni dei propri testi',
    ],
    categoryIds: ['cat-copywriting'],
    tags: ['Copywriting', 'Scrittura Persuasiva', 'Portfolio Copywriter'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:14:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-25',
    title: 'SCRITTURA PERSUASIVA (COPYWRITING) & NEURO-MARKETING',
    slug: 'corso-scrittura-persuasiva-copywriting-2019',
    originalUrl: 'https://www.udemy.com/course/corso-scrittura-persuasiva-copywriting-2019/',
    affiliateUrl: 'https://trk.udemy.com/zzoyxx',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2095796_53db_8.jpg',
    originalDescription:
      'Modelli di scrittura persuasiva, copywriting e neuromarketing per convincere e vendere sui social e sul web partendo dai benefici reali.',
    rewrittenDescription:
      'Come decidono davvero i lettori prima di cliccare, commentare o acquistare? In 4 ore focalizzate su copywriting e neuromarketing, Gabriele Prevato ti consegna modelli di scrittura già testati da adattare rapidamente al tuo settore. Imparerai a tradurre le caratteristiche tecniche in benefici tangibili e a guidare l’attenzione del pubblico passo dopo passo, velocizzando la redazione di post social e pagine web ad alta risposta.',
    duration: '4 ore',
    durationHours: 4,
    level: 'Tutti i livelli',
    instructor: 'Gabriele Prevato',
    certificate: true,
    syllabus: [
      'Principi di neuromarketing applicati alla scrittura digitale',
      'Dal prodotto alla persona: scrivere partendo dai benefici reali',
      'Modelli testati per accelerare la scrittura sui social e sul web',
      'Strutture testuali per stimolare clic, commenti e conversioni',
    ],
    learningObjectives: [
      'Scrivere più velocemente utilizzando schemi persuasivi replicabili',
      'Trasformare caratteristiche tecniche in benefici chiari per il lettore',
      'Guidare l’utente dall’apertura del testo fino all’azione desiderata',
    ],
    targetAudience: [
      'Social media manager, copywriter e freelance che producono contenuti quotidiani',
      'Professionisti interessati all’incontro tra copywriting e psicologia decisionale',
    ],
    categoryIds: ['cat-copywriting'],
    tags: ['Neuromarketing', 'Copywriting', 'Scrittura Persuasiva', 'Social Copy'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:12:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-26',
    title: 'SEO Copywriting corso operativo',
    slug: 'seo-copywriting-corso-operativo',
    originalUrl: 'https://www.udemy.com/course/seo-copywriting-corso-operativo/',
    affiliateUrl: 'https://trk.udemy.com/E0M9E9',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/3849842_dfe8.jpg',
    originalDescription:
      'L’arte del posizionamento organico tramite la scrittura di contenuti: regole SEO Copywriting, gestione di un audit editoriale e progetti editoriali estesi.',
    rewrittenDescription:
      'Scrivere bene per i lettori e soddisfare gli algoritmi di Google sono due facce della stessa medaglia quando si lavora con metodo. In 8 ore e 56 lezioni di impronta operativa, questo corso di Corsi Emooc entra nelle regole concrete del SEO Copywriting: come strutturare articoli che rispondono all’intento di ricerca, come condurre un audit editoriale e come gestire la scrittura su progetti editoriali estesi senza perdere qualità né coerenza semantica.',
    duration: '8 ore',
    durationHours: 8,
    level: 'Tutti i livelli',
    instructor: 'Corsi Emooc',
    certificate: true,
    syllabus: [
      'Regole di scrittura e struttura semantica per il posizionamento organico',
      'Conduzione e gestione di un audit editoriale SEO',
      'Pianificazione e scrittura di progetti editoriali su larga scala',
      'Ottimizzazione dei testi per intenti di ricerca e leggibilità',
    ],
    learningObjectives: [
      'Scrivere articoli e pagine web progettati per posizionarsi organicamente su Google',
      'Valutare e migliorare contenuti esistenti attraverso un audit SEO editoriale',
      'Organizzare flussi di produzione testuale anche su portali con molte pagine',
    ],
    targetAudience: [
      'Copywriter, blogger e web editor che vogliono integrare competenze SEO',
      'SEO specialist e content manager impegnati su progetti editoriali strutturati',
    ],
    categoryIds: ['cat-copywriting'],
    tags: ['SEO Copywriting', 'Copywriting', 'Audit Editoriale', 'Scrittura Web'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:10:00.000Z',
  }),

  // =============================================
  // 9. PERSONAL BRANDING (2 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-27',
    title: 'Personal Branding Strategico',
    slug: 'crea-il-tuo-personal-brand-edizione-light',
    originalUrl: 'https://www.udemy.com/course/crea-il-tuo-personal-brand-edizione-light/',
    affiliateUrl: 'https://trk.udemy.com/yZXyqB',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/4372286_70a1_2.jpg',
    originalDescription:
      'Definisci chi sei, come vuoi essere percepito e perché sceglierti: posizionamento, storytelling professionale, scelta dei canali e calendario editoriale.',
    rewrittenDescription:
      'Nel mercato digitale la competenza da sola rischia di restare invisibile se non sai comunicarla con chiarezza. In 4,5 ore e 53 lezioni aggiornate, Michele Bresciani ti aiuta a costruire un personal brand autentico e memorabile: definisci il tuo posizionamento distintivo, imposti lo storytelling della tua storia professionale, selezioni gli strumenti digitali più adatti e costruisci un calendario editoriale capace di generare fiducia e nuove opportunità di carriera.',
    duration: '4,5 ore',
    durationHours: 4.5,
    level: 'Base',
    instructor: 'Michele Bresciani',
    certificate: true,
    syllabus: [
      'Posizionamento personale: identità, valori e proposta di valore',
      'Storytelling professionale per comunicare la propria esperienza',
      'Selezione dei canali digitali e gestione del network di contatti',
      'Calendario editoriale e adattamento dello stile alle diverse piattaforme',
    ],
    learningObjectives: [
      'Definire con precisione come vuoi essere percepito dal tuo pubblico professionale',
      'Raccontare competenze e risultati con uno storytelling credibile e coerente',
      'Pianificare contenuti mirati per far crescere autorevolezza e rete di contatti',
    ],
    targetAudience: [
      'Professionisti, consulenti e freelance che vogliono distinguersi nel proprio settore',
      'Dipendenti e manager interessati a valorizzare la propria reputazione online',
    ],
    categoryIds: ['cat-personal-branding'],
    tags: ['Personal Branding', 'Storytelling', 'Posizionamento', 'Carriera Digitale'],
    badges: ['Aggiornato'],
    updatedAt: '2026-11-28T06:08:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-28',
    title: 'Personal Branding Strategico - edizione PRO',
    slug: 'crea-il-tuo-personal-brand-edizione-pro',
    originalUrl: 'https://www.udemy.com/course/crea-il-tuo-personal-brand-edizione-pro/',
    affiliateUrl: 'https://trk.udemy.com/YVM1RK',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/4373764_c57c_2.jpg',
    originalDescription:
      'Edizione PRO di Personal Branding Strategico: aumenta autorevolezza e fiducia, scegli gli strumenti giusti e costruisci un sistema di comunicazione intorno ai tuoi talenti.',
    rewrittenDescription:
      'L’edizione PRO estesa a 5 ore e 64 lezioni di Il Mio Valore soft skills academy porta il percorso di personal branding a un livello più completo e strutturato. Impari a trasformare abilità, talenti e metodo di lavoro in un sistema di comunicazione coerente che rafforza la tua autorevolezza, facilita la creazione di contenuti mirati agli obiettivi e trasmette fiducia fin dal primo contatto con potenziali clienti, recruiter o partner.',
    duration: '5 ore',
    durationHours: 5,
    level: 'Base',
    instructor: 'Il Mio Valore soft skills academy',
    certificate: true,
    syllabus: [
      'Valorizzazione di competenze, talenti e posizionamento distintivo',
      'Leve pratiche per costruire autorevolezza e fiducia nel proprio mercato',
      'Scelta strategica degli strumenti e dei canali di comunicazione',
      'Progettazione di un sistema editoriale continuo attorno al proprio brand',
    ],
    learningObjectives: [
      'Costruire un sistema di comunicazione strutturato attorno ai propri punti di forza',
      'Aumentare percezione di valore e fiducia presso clienti e interlocutori',
      'Produrre contenuti coerenti con obiettivi professionali chiari e misurabili',
    ],
    targetAudience: [
      'Consulenti, coach, freelance e imprenditori che vogliono una versione estesa e completa',
      'Professionisti decisi a trasformare la propria reputazione in un asset strategico',
    ],
    categoryIds: ['cat-personal-branding'],
    tags: ['Personal Branding', 'Autorevolezza', 'Comunicazione Professionale'],
    badges: ['Aggiornato'],
    updatedAt: '2026-11-28T06:06:00.000Z',
  }),

  // =============================================
  // 10. AFFILIATE MARKETING (3 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-29',
    title: 'Affiliate Marketing: il Tuo Successo Con o Senza Sito Web',
    slug: 'affiliate-marketing-corso-come-guadagnare-online',
    originalUrl: 'https://www.udemy.com/course/affiliate-marketing-corso-come-guadagnare-online/',
    affiliateUrl: 'https://trk.udemy.com/qWaAzq',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/1939522_600f.jpg',
    originalDescription:
      'Impara come funziona l’Affiliate Marketing con Amazon e altri network di affiliazione: selezione prodotti e promozione organica con o senza sito web.',
    rewrittenDescription:
      'Vuoi capire come funziona davvero l’affiliate marketing prima ancora di investire in pubblicità a pagamento o di aprire un sito complesso? In 6,5 ore e 78 lezioni, Luca Tornabene e Matteo Olla illustrano i meccanismi di Amazon e dei principali programmi di affiliazione, spiegando come scegliere prodotti realmente coerenti con la tua audience e promuoverli in modo organico e trasparente, sfruttando sia un sito proprietario sia canali social e newsletter.',
    duration: '6,5 ore',
    durationHours: 6.5,
    level: 'Tutti i livelli',
    instructor: 'Luca Tornabene, Matteo Olla, Digital5 LTD',
    certificate: true,
    syllabus: [
      'Modello di business dell’Affiliate Marketing e principali network',
      'Criteri per selezionare nicchie e prodotti affiliabili pertinenti',
      'Strategie di promozione organica senza budget PPC',
      'Monetizzazione tramite audience social, newsletter e siti web',
    ],
    learningObjectives: [
      'Comprendere il funzionamento completo dei programmi di affiliazione online',
      'Selezionare offerte e prodotti adatti al proprio pubblico senza improvvisare',
      'Impostare canali promozionali sostenibili anche partendo senza un sito web',
    ],
    targetAudience: [
      'Principianti e content creator che vogliono avvicinarsi all’affiliate marketing',
      'Proprietari di community social o newsletter interessati a diversificare i ricavi',
    ],
    categoryIds: ['cat-affiliate-marketing'],
    tags: ['Affiliate Marketing', 'Amazon Affiliazione', 'Monetizzazione'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:04:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-30',
    title: 'Affiliate Marketing con Wordpress e Amazon',
    slug: 'affiliate-marketing-con-wordpress-e-amazon',
    originalUrl: 'https://www.udemy.com/course/affiliate-marketing-con-wordpress-e-amazon/',
    affiliateUrl: 'https://trk.udemy.com/DWvQyG',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/4599676_dd61.jpg',
    originalDescription:
      'Come costruire un sito completo in WordPress e monetizzarlo tramite il programma di affiliazione Amazon: scelta nicchia, dominio pulito e gestione pannello Amazon.',
    rewrittenDescription:
      'Costruire un sito editoriale di affiliazione Amazon richiede scelte tecniche accurate sin dal giorno uno: dalla selezione della nicchia alla verifica che il dominio scelto non abbia penalizzazioni pregresse. In 8,5 ore e ben 153 lezioni passo-passo, Paolo Giannone ti guida nella progettazione completa di un sito WordPress curato e navigabile e nell’utilizzo pratico del pannello di controllo Amazon Associates.',
    duration: '8,5 ore',
    durationHours: 8.5,
    level: 'Tutti i livelli',
    instructor: 'Paolo Giannone',
    certificate: true,
    syllabus: [
      'Ricerca e validazione di una nicchia per l’affiliazione Amazon',
      'Scelta e verifica di un nome di dominio privo di penalizzazioni',
      'Realizzazione e design di un sito editoriale completo in WordPress',
      'Configurazione e gestione del pannello Amazon Associates',
    ],
    learningObjectives: [
      'Selezionare una nicchia sostenibile e un dominio tecnicamente pulito',
      'Costruire un sito WordPress funzionale e orientato all’esperienza utente',
      'Integrare e monitorare i link del programma di affiliazione Amazon',
    ],
    targetAudience: [
      'Chi vuole realizzare da zero un sito editoriale di recensioni o guide su WordPress',
      'Webmaster e marketer interessati al modello Amazon Associates',
    ],
    categoryIds: ['cat-affiliate-marketing'],
    tags: ['Affiliate Marketing', 'WordPress', 'Amazon Associates'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:02:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-31',
    title: 'Affiliate Marketing con Amazon e WordPress',
    slug: 'affiliate-marketing-con-amazon-e-wordpress',
    originalUrl: 'https://www.udemy.com/course/affiliate-marketing-con-amazon-e-wordpress/',
    affiliateUrl: 'https://trk.udemy.com/9V7ALY',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2264230_87bd_3.jpg',
    originalDescription:
      'Masterclass su Amazon Affiliate Program e WordPress: individuazione prodotti, creazione sito, piano editoriale e scrittura di contenuti orientati alla conversione.',
    rewrittenDescription:
      'Un percorso snello e concreto di 6,5 ore che unisce la costruzione del sito WordPress al vero motore di ogni progetto di affiliazione: il piano editoriale. Con Filippo Calabrese impari a selezionare i prodotti Amazon con il miglior equilibrio tra domanda e pertinenza, strutturare un calendario di contenuti utili e scrivere guide e schede informative che aiutano il lettore a scegliere con consapevolezza.',
    duration: '6,5 ore',
    durationHours: 6.5,
    level: 'Tutti i livelli',
    instructor: 'Filippo Calabrese',
    certificate: true,
    syllabus: [
      'Analisi del catalogo Amazon e selezione dei prodotti da recensire',
      'Impostazione del sito di affiliate marketing su WordPress',
      'Creazione di un piano editoriale orientato alle ricerche degli utenti',
      'Scrittura di guide comparative e contenuti di valore che convertono',
    ],
    learningObjectives: [
      'Progettare un sito editoriale WordPress focalizzato su una passione o nicchia',
      'Pianificare e redigere contenuti utili che accompagnano il lettore all’acquisto',
      'Gestire un metodo di lavoro ordinato e continuativo per l’affiliazione Amazon',
    ],
    targetAudience: [
      'Blogger, appassionati di settore e aspiranti editori digitali',
      'Chi desidera unire WordPress e content marketing in un progetto di affiliazione',
    ],
    categoryIds: ['cat-affiliate-marketing'],
    tags: ['Affiliate Marketing', 'WordPress', 'Piano Editoriale', 'Amazon'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T06:00:00.000Z',
  }),

  // =============================================
  // 11. ANALYTICS E MISURAZIONE (3 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-32',
    title: 'Google Analytics 4: Corso Completo per Impostare GA4',
    slug: 'google-analytics-4-corso-completo-per-impostare-ga4',
    originalUrl: 'https://www.udemy.com/course/google-analytics-4-corso-completo-per-impostare-ga4/',
    affiliateUrl: 'https://trk.udemy.com/aNM5Oq',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6373951_0991_2.jpg',
    originalDescription:
      'Configura GA4, crea report personalizzati e analizza il traffico web, utenti, sessioni e conversioni per ottimizzare le strategie di marketing.',
    rewrittenDescription:
      'Prendere decisioni di marketing basate sui dati richiede un’installazione di Google Analytics 4 pulita e report realmente leggibili. In 3 ore e 41 lezioni mirate e aggiornate al 2026, Laura Pagan ti guida dalla creazione e personalizzazione dell’account GA4 fino alla configurazione di dimensioni, metriche e report su misura per interpretare traffico, comportamento degli utenti e conversioni e migliorare il rendimento delle tue campagne.',
    duration: '3 ore',
    durationHours: 3,
    level: 'Base',
    instructor: 'Laura Pagan',
    certificate: true,
    syllabus: [
      'Creazione e configurazione corretta di una proprietà Google Analytics 4',
      'Personalizzazione di report, dimensioni e metriche aziendali',
      'Analisi di utenti, sessioni, sorgenti di traffico e conversioni',
      'Utilizzo dei dati GA4 per ottimizzare sito e attività di marketing',
    ],
    learningObjectives: [
      'Configurare da zero un account Google Analytics 4 senza errori strutturali',
      'Costruire report personalizzati focalizzati sui KPI più rilevanti',
      'Leggere il comportamento degli utenti per individuare margini di miglioramento',
    ],
    targetAudience: [
      'Marketer, consulenti SEO/SEM e gestori di siti che vogliono padroneggiare GA4',
      'Principianti che cercano una guida chiara e aggiornata alla web analytics',
    ],
    categoryIds: ['cat-analytics'],
    subcategoryIds: ['sub-analytics-ga4'],
    tags: ['Google Analytics 4', 'GA4', 'Web Analytics', 'Reportistica'],
    badges: ['Aggiornato'],
    updatedAt: '2026-11-28T05:58:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-33',
    title: 'Matomo corso Italiano: Web Analytics open source',
    slug: 'matomo-corso-italiano-web-analytics',
    originalUrl: 'https://www.udemy.com/course/matomo-corso-italiano-web-analytics/',
    affiliateUrl: 'https://trk.udemy.com/VOMZxJ',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/5182728_7037.jpg',
    originalDescription:
      'Il corso in italiano su Matomo, piattaforma di Web Analytics open source e privacy-first: segmenti, rapporti, obiettivi, eventi e SEO.',
    rewrittenDescription:
      'Cerchi un’alternativa europea, open source e rispettosa della privacy a Google Analytics per siti aziendali o della Pubblica Amministrazione? In 1,5 ore suddivise in 64 micro-lezioni pratiche, Christian Marongiu ti insegna a usare Matomo con padronanza: analizzi il traffico con segmenti e rapporti dedicati, configuri eventi e obiettivi di conversione e sfrutti i dati raccolti per migliorare la SEO mantenendo il pieno controllo sulla proprietà del dato.',
    duration: '1,5 ore',
    durationHours: 1.5,
    level: 'Base',
    instructor: 'Christian Marongiu',
    certificate: true,
    syllabus: [
      'Introduzione a Matomo e approccio privacy-first alla web analytics',
      'Analisi del traffico tramite rapporti avanzati e segmentazione',
      'Configurazione di obiettivi di conversione ed eventi personalizzati',
      'Uso dei dati Matomo a supporto di SEO e ottimizzazione del sito',
    ],
    learningObjectives: [
      'Gestire Matomo come piattaforma autonoma di misurazione del traffico web',
      'Monitorare micro e macro conversioni tramite eventi e obiettivi mirati',
      'Conciliare analisi marketing approfondita e tutela della privacy degli utenti',
    ],
    targetAudience: [
      'Responsabili marketing, project manager, webmaster e uffici statistica della PA',
      'Analisti e consulenti interessati a soluzioni di analytics open source conformi al GDPR',
    ],
    categoryIds: ['cat-analytics'],
    subcategoryIds: ['sub-analytics-ga4'],
    tags: ['Matomo', 'Web Analytics', 'Open Source', 'Privacy GDPR'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T05:56:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-34',
    title: 'Percorso completo di Data Analysis',
    slug: 'corso-completo-data-analysis',
    originalUrl: 'https://www.udemy.com/course/corso-completo-data-analysis/',
    affiliateUrl: 'https://trk.udemy.com/gRxDOv',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/5574472_52ad.jpg',
    originalDescription:
      'Percorso completo di 63 ore per diventare Data Analyst: SQL e NoSQL, Python per analisi dati, Power BI, Tableau, Excel avanzato e integrazione AI.',
    rewrittenDescription:
      'Un percorso formativo straordinariamente ampio — 63 ore e 515 lezioni aggiornate al 2026 — per chi vuole fare il salto definitivo nella Data Analysis applicata al business e al marketing. Guidato da Nicola Iantomasi, padroneggi l’intero stack dell’analista moderno: interrogazione di database SQL e NoSQL, Python per l’analisi dei dati, Excel professionale, dashboard interattive con Power BI e Tableau e integrazione dell’intelligenza artificiale nei processi analitici.',
    duration: '63 ore',
    durationHours: 63,
    level: 'Tutti i livelli',
    instructor: 'Nicola Iantomasi',
    certificate: true,
    syllabus: [
      'Database relazionali e non relazionali: SQL e NoSQL',
      'Analisi professionale dei dati con Excel, Access e Python',
      'Business Intelligence e dashboard interattive con Power BI e Tableau',
      'Integrazione dell’Intelligenza Artificiale nei flussi di Data Analysis',
    ],
    learningObjectives: [
      'Estrarre, pulire e analizzare dataset complessi con SQL, Python ed Excel',
      'Realizzare dashboard decisionali chiare e dinamiche in Power BI e Tableau',
      'Acquisire le competenze tecniche complete richieste a un moderno Data Analyst',
    ],
    targetAudience: [
      'Chi desidera intraprendere una carriera come Data Analyst o Marketing Analyst',
      'Professionisti digitali che vogliono passare dai fogli base alla Business Intelligence',
    ],
    categoryIds: ['cat-analytics'],
    tags: ['Data Analysis', 'Power BI', 'Tableau', 'Python', 'SQL'],
    badges: ['In evidenza'],
    isFeatured: true,
    updatedAt: '2026-11-28T05:54:00.000Z',
  }),

  // =============================================
  // 12. MARKETING AUTOMATION (3 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-35',
    title: 'ActiveCampaign - il corso completo, da zero ad avanzato',
    slug: 'activecampaign-il-corso-completo-da-zero-ad-avanzato',
    originalUrl: 'https://www.udemy.com/course/activecampaign-il-corso-completo-da-zero-ad-avanzato/',
    affiliateUrl: 'https://trk.udemy.com/n45N4R',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2841612_b8a1.jpg',
    originalDescription:
      'Impara a utilizzare le funzionalità base e avanzate di ActiveCampaign: scelta piano, tag, liste, CRM integrato, funnel email e automazioni.',
    rewrittenDescription:
      'Elimina i compiti manuali ripetitivi e trasforma la gestione dei contatti in un motore continuo di relazione e vendita. In 3,5 ore dense e ben organizzate, Marco Da Rin Zanco ti accompagna dalla scelta del piano ActiveCampaign più adatto fino alla configurazione del CRM, alla segmentazione granulare con tag e liste e alla creazione di funnel email automatizzati capaci di inviare a ogni prospect il messaggio giusto al momento giusto.',
    duration: '3,5 ore',
    durationHours: 3.5,
    level: 'Tutti i livelli',
    instructor: 'Marco Da Rin Zanco',
    certificate: true,
    syllabus: [
      'Confronto piani ActiveCampaign e configurazione iniziale dell’account',
      'Segmentazione avanzata dei contatti con liste e TAG',
      'Progettazione di automazioni e funnel email di conversione',
      'Configurazione del CRM integrato per gestire prospect e clienti',
    ],
    learningObjectives: [
      'Costruire flussi di marketing automation affidabili su ActiveCampaign',
      'Segmentare il database contatti per inviare comunicazioni mirate',
      'Centralizzare pipeline commerciale e automazioni email in un unico CRM',
    ],
    targetAudience: [
      'Imprenditori di PMI, responsabili marketing e marketer freelance',
      'Professionisti che vogliono automatizzare lead nurturing e follow-up commerciali',
    ],
    categoryIds: ['cat-marketing-automation'],
    tags: ['ActiveCampaign', 'Marketing Automation', 'CRM', 'Funnel Email'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T05:52:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-36',
    title: 'Automation marketing con Klaviyo per ecommerce',
    slug: 'email-marketing-automation-con-klaviyo-per-ecommerce',
    originalUrl: 'https://www.udemy.com/course/email-marketing-automation-con-klaviyo-per-ecommerce/',
    affiliateUrl: 'https://trk.udemy.com/2RvjRM',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/3870308_a805.jpg',
    originalDescription:
      'Impara a gestire in autonomia l’email marketing automation del tuo e-commerce con Klaviyo: integrazioni, deliverability, liste, segmenti e flussi.',
    rewrittenDescription:
      'Per uno shop online, recuperare carrelli abbandonati e aumentare il valore nel tempo dei clienti acquisiti fa la differenza sui margini. In 3,5 ore e 40 lezioni verticali sull’e-commerce, Simone Romani ti guida nella configurazione completa di Klaviyo: impari a collegarlo alla tua piattaforma di vendita, distinguere con precisione liste e segmenti dinamici, presidiare la deliverability e impostare automazioni che lavorano in autonomia sugli ordini.',
    duration: '3,5 ore',
    durationHours: 3.5,
    level: 'Tutti i livelli',
    instructor: 'Simone Romani',
    certificate: true,
    syllabus: [
      'Architettura dell’email marketing automation per e-commerce',
      'Integrazione di Klaviyo con store online e strumenti marketing',
      'Gestione di liste, segmenti dinamici e crescita del database contatti',
      'Deliverability e impostazione dei flussi automatizzati per le vendite',
    ],
    learningObjectives: [
      'Collegare e configurare Klaviyo in autonomia sul proprio e-commerce',
      'Creare segmenti comportamentali basati sugli acquisti e sull’interazione dei clienti',
      'Tutelare la deliverability e automatizzare il ciclo di vita dell’acquirente',
    ],
    targetAudience: [
      'Proprietari di e-commerce e responsabili marketing di negozi online strutturati',
      'Consulenti digitali che vogliono specializzarsi nell’automation su Klaviyo',
    ],
    categoryIds: ['cat-marketing-automation'],
    tags: ['Klaviyo', 'E-commerce Automation', 'Marketing Automation', 'Deliverability'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T05:50:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-37',
    title: 'n8n con AI: automazioni, email, RAG e AI Agent senza codice',
    slug: 'n8n-con-ai-automazioni-email-rag-e-ai-agent-ollama-docker',
    originalUrl: 'https://www.udemy.com/course/n8n-con-ai-automazioni-email-rag-e-ai-agent-ollama-docker/',
    affiliateUrl: 'https://trk.udemy.com/dyMLy3',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/7371047_e966.jpg',
    originalDescription:
      'Automatizza email, form, report e knowledge base con n8n e un LLM locale con Ollama: workflow AI, RAG, vector store e AI Agent senza codice.',
    rewrittenDescription:
      'Vuoi costruire automazioni potenziate dall’AI mantenendo il controllo totale sui tuoi dati e senza scrivere codice complesso? In 5,5 ore pratiche e aggiornatissime, Giovanni Pace ti insegna a installare n8n, collegarlo a un modello LLM locale tramite Ollama e creare workflow realmente utili: smistamento e risposta automatica alle email, gestione di form e fogli CSV/Excel, costruzione di una knowledge base RAG con vector store fino alla creazione di AI Agent operativi.',
    duration: '5,5 ore',
    durationHours: 5.5,
    level: 'Base',
    instructor: 'Giovanni Pace',
    certificate: true,
    syllabus: [
      'Installazione di n8n e collegamento a modelli LLM locali con Ollama',
      'Creazione di workflow AI affidabili per leggere, classificare e rispondere alle email',
      'Elaborazione dati tra form, Data Table, CSV ed Excel',
      'Knowledge base RAG con vector store e sviluppo di AI Agent con tool',
    ],
    learningObjectives: [
      'Progettare automazioni no-code con n8n integrate con modelli di intelligenza artificiale',
      'Automatizzare flussi ripetitivi su email, report e dati aziendali in locale',
      'Costruire sistemi RAG e agenti AI personalizzati per i propri processi di lavoro',
    ],
    targetAudience: [
      'Consulenti, marketer, project manager e responsabili di processo orientati all’AI',
      'Tecnici e professionisti che desiderano automazioni AI privacy-safe con dati in locale',
    ],
    categoryIds: ['cat-marketing-automation'],
    tags: ['n8n', 'AI Agent', 'RAG', 'Ollama', 'No-Code Automation'],
    badges: ['Aggiornato'],
    isFeatured: true,
    updatedAt: '2026-11-28T05:48:00.000Z',
  }),

  // =============================================
  // 13. INTELLIGENZA ARTIFICIALE APPLICATA AL MARKETING (5 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-38',
    title: 'Marketing Strategico con Intelligenza Artificiale e Coaching',
    slug: 'marketing-strategico-con-intelligenza-artificiale-e-coaching',
    originalUrl: 'https://www.udemy.com/course/marketing-strategico-con-intelligenza-artificiale-e-coaching/',
    affiliateUrl: 'https://trk.udemy.com/xJgyJ3',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6882163_284b_2.jpg',
    originalDescription:
      'Scopri come usare l’AI per potenziare il marketing strategico: buyer persona, posizionamento, storytelling, landing page, customer journey e automazioni.',
    rewrittenDescription:
      'L’intelligenza artificiale dà il meglio di sé quando amplifica una strategia chiara invece di produrre testi generici. In questo percorso snello di 2,5 ore, Samantha Ciliberti fonde marketing strategico, approccio di coaching e strumenti AI per aiutarti a profilare buyer persona precise, chiarire la differenziazione del brand, progettare landing page e customer journey più efficaci e velocizzare lo storytelling orientato alle relazioni che convertono.',
    duration: '2,5 ore',
    durationHours: 2.5,
    level: 'Tutti i livelli',
    instructor: 'Ciliberti Samantha',
    certificate: true,
    syllabus: [
      'Definizione delle Buyer Persona con il supporto dell’Intelligenza Artificiale',
      'Posizionamento strategico e differenziazione del brand',
      'Copywriting persuasivo e storytelling assistiti dall’AI',
      'Progettazione di landing page, customer journey e ottimizzazione digitale',
    ],
    learningObjectives: [
      'Usare l’AI come alleato strategico per definire target e posizionamento',
      'Migliorare la qualità di contenuti, landing page e percorsi cliente',
      'Integrare strumenti AI per risparmiare tempo senza perdere autenticità',
    ],
    targetAudience: [
      'Consulenti, coach, freelance e imprenditori che vogliono potenziare il marketing con l’AI',
      'Professionisti in cerca di un percorso breve e focalizzato su strategia e relazioni',
    ],
    categoryIds: ['cat-ai-marketing'],
    tags: ['AI Marketing', 'Marketing Strategico', 'Buyer Persona', 'Storytelling'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T05:46:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-39',
    title: 'AI: comincia da qui! Intelligenza Artificiale & Marketing',
    slug: 'ai-comincia-da-qui-intelligenza-artificiale-marketing',
    originalUrl: 'https://www.udemy.com/course/ai-comincia-da-qui-intelligenza-artificiale-marketing/',
    affiliateUrl: 'https://trk.udemy.com/jR9zRb',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2932044_e3ee_2.jpg',
    originalDescription:
      'AI: facciamo chiarezza! Visione autorevole di IULM AI LAB su cosa è davvero l’Intelligenza Artificiale e come genera valore nel funnel di marketing.',
    rewrittenDescription:
      'Oltre gli slogan e le mode del momento, cosa può fare davvero l’Intelligenza Artificiale per il marketing aziendale? Curato da IULM AI LAB – Maestr.ia con Eugenio e Guido Di Fraia, questo corso introduttivo di 1 ora e 26 lezioni offre una bussola rigorosa e manageriale: chiarisce le principali soluzioni AI oggi disponibili e mostra dove generano valore concreto nelle fasi di awareness, consideration e analisi del funnel. Un punto di partenza autorevole per decisori, manager e marketer.',
    duration: '1 ora',
    durationHours: 1,
    level: 'Base',
    instructor: 'IULM AI LAB - Maestr.ia, Eugenio Di Fraia, Guido Di Fraia',
    certificate: true,
    syllabus: [
      'Cos’è realmente l’Intelligenza Artificiale oltre i miti mediatici',
      'Mappa delle principali soluzioni AI per marketing e comunicazione',
      'Applicazioni nel funnel: Awareness, Consideration e Analisi',
      'Criteri per guadagnare competitività aziendale con l’AI',
    ],
    learningObjectives: [
      'Acquisire una visione chiara, concreta e non sensazionalistica dell’AI nel marketing',
      'Individuare le fasi del funnel in cui l’AI porta maggiore valore al business',
      'Dialogare con consapevolezza con team tecnici e fornitori di soluzioni AI',
    ],
    targetAudience: [
      'CEO, decisori aziendali e responsabili marketing e comunicazione',
      'Studenti e professionisti del digital marketing che cercano basi concettuali solide',
    ],
    categoryIds: ['cat-ai-marketing'],
    tags: ['AI Marketing', 'Strategia AI', 'Funnel Marketing', 'IULM AI LAB'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T05:44:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-40',
    title: "Impara a utilizzare l'Intelligenza Artificiale",
    slug: 'impara-a-utilizzare-lintelligenza-artificiale',
    originalUrl: 'https://www.udemy.com/course/impara-a-utilizzare-lintelligenza-artificiale/',
    affiliateUrl: 'https://trk.udemy.com/5kvAko',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6440747_6905_7.jpg',
    originalDescription:
      'Capire come funziona l’IA e usarla nel lavoro di ogni giorno: ChatGPT, Claude, Gemini Notebook, Copilot e agenti IA.',
    rewrittenDescription:
      'Un corso lucido, pratico e aggiornatissimo (10,5 ore e 62 lezioni) per usare davvero l’intelligenza artificiale nel lavoro quotidiano senza cadere nelle allucinazioni. Massimiliano Sorrentino ti spiega come funzionano i modelli linguistici e come verificarne le risposte, per poi guidarti sull’intero ecosistema operativo: prompt efficaci su ChatGPT e Claude, analisi documentale con Gemini Notebook, produttività su Word/Excel/PowerPoint con Copilot fino alla delega controllata agli agenti IA.',
    duration: '10,5 ore',
    durationHours: 10.5,
    level: 'Tutti i livelli',
    instructor: 'Massimiliano Sorrentino',
    certificate: true,
    syllabus: [
      'Come funzionano gli LLM, verifica critica delle risposte e prevenzione degli errori',
      'Prompting strutturato e tecniche multi-prompt su ChatGPT e Claude',
      'Lavorare sui propri documenti con Gemini Notebook e controllo delle citazioni',
      'Microsoft Copilot in Office e uso operativo degli agenti IA',
    ],
    learningObjectives: [
      'Scegliere lo strumento AI più adatto tra ChatGPT, Claude, Gemini e Copilot',
      'Scrivere prompt chiari e verificare l’affidabilità dei risultati ottenuti',
      'Delegare flussi di lavoro complessi agli agenti AI mantenendo il controllo umano',
    ],
    targetAudience: [
      'Professionisti, imprenditori, marketer e consulenti che usano l’IA ogni giorno',
      'Aziende e team che vogliono adottare l’IA generativa con metodo e spirito critico',
    ],
    categoryIds: ['cat-ai-marketing'],
    tags: ['Intelligenza Artificiale', 'ChatGPT', 'Claude', 'Gemini', 'Agenti AI'],
    badges: ['Aggiornato'],
    isFeatured: true,
    updatedAt: '2026-11-28T05:42:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-41',
    title: 'chatGPT. Da zero ad esperto. Il corso completo con esempi.',
    slug: 'chatgpt-da-zero-ad-esperto-il-corso-completo-con-esempi',
    originalUrl: 'https://www.udemy.com/course/chatgpt-da-zero-ad-esperto-il-corso-completo-con-esempi/',
    affiliateUrl: 'https://trk.udemy.com/DWvQW5',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/5033788_03a6.jpg',
    originalDescription:
      'Impara le tecniche di ChatGPT per aumentare la produttività, automatizzare processi, generare testi e integrarlo con altri software.',
    rewrittenDescription:
      'Se vuoi andare ben oltre le richieste basilari e sfruttare ChatGPT come un vero acceleratore di produttività nel lavoro digitale, questo corso esteso da 20,5 ore e 102 lezioni di Mirco Baragiani ti fornisce decine di esempi concreti. Parti dalle fondamenta per arrivare a tecniche avanzate di prompt design, automazione dei compiti quotidiani, creazione di contenuti e integrazione di ChatGPT con altri software per moltiplicare l’efficienza operativa.',
    duration: '20,5 ore',
    durationHours: 20.5,
    level: 'Tutti i livelli',
    instructor: 'Mirco Baragiani',
    certificate: true,
    syllabus: [
      'Fondamenti dei modelli linguistici e basi operative di ChatGPT',
      'Campi di applicazione per contenuti, marketing e lavoro quotidiano',
      'Tecniche avanzate di produttività e automazione dei processi',
      'Integrazione di ChatGPT con altri software e strumenti digitali',
    ],
    learningObjectives: [
      'Padroneggiare ChatGPT attraverso casi d’uso ed esempi reali passo dopo passo',
      'Ridurre i tempi operativi automatizzando stesura testi, sintesi e ricerche',
      'Combinare ChatGPT con altri tool per ampliare qualità e rapidità del lavoro',
    ],
    targetAudience: [
      'Professionisti, marketer, content creator e freelance che vogliono padroneggiare ChatGPT',
      'Chi cerca un percorso completo e ricco di esempi pratici aggiornati',
    ],
    categoryIds: ['cat-ai-marketing'],
    tags: ['ChatGPT', 'Prompt Engineering', 'Produttività AI', 'AI Marketing'],
    badges: ['Aggiornato'],
    updatedAt: '2026-11-28T05:40:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-42',
    title: "Come introdurre l'intelligenza artificiale nelle PMI",
    slug: 'ia-per-pmi-e-professionisti',
    originalUrl: 'https://www.udemy.com/course/ia-per-pmi-e-professionisti/',
    affiliateUrl: 'https://trk.udemy.com/9V7AV4',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6880775_4e7b_2.jpg',
    originalDescription:
      'Strumenti pratici e strategie per introdurre l’intelligenza artificiale nelle PMI e negli studi di liberi professionisti migliorando produttività e processi.',
    rewrittenDescription:
      'Portare l’intelligenza artificiale in una piccola o media impresa non significa inseguire ogni nuovo tool, ma scegliere dove l’adozione genera vero risparmio di tempo e vantaggio competitivo. In 2 ore chiare e pragmatiche, Vincenzo Barbagallo accompagna imprenditori, marketer e liberi professionisti nella definizione di una roadmap concreta: individuare i ruoli chiave, selezionare gli strumenti evoluti più utili e introdurre l’AI in azienda in modo sostenibile.',
    duration: '2 ore',
    durationHours: 2,
    level: 'Tutti i livelli',
    instructor: 'Vincenzo Barbagallo',
    certificate: true,
    syllabus: [
      'Strategia di adozione dell’intelligenza artificiale nelle PMI',
      'Individuazione dei processi e dei ruoli aziendali a maggiore impatto',
      'Panoramica degli strumenti AI evoluti per produttività e marketing',
      'Piano pratico di implementazione per piccole imprese e studi professionali',
    ],
    learningObjectives: [
      'Progettare una strategia realistica per introdurre l’AI nella propria impresa',
      'Identificare priorità operative e strumenti coerenti con dimensioni e budget PMI',
      'Migliorare la produttività del team evitando investimenti dispersivi',
    ],
    targetAudience: [
      'Imprenditori, amministratori di PMI e titolari di studi professionali',
      'Marketer e consulenti che supportano la trasformazione digitale delle imprese',
    ],
    categoryIds: ['cat-ai-marketing'],
    tags: ['AI per PMI', 'Trasformazione Digitale', 'AI Marketing', 'Produttività'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T05:38:00.000Z',
  }),

  // =============================================
  // 14. GRAFICA E VIDEO PER IL MARKETING (6 corsi)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-43',
    title: 'Canva + chatGPT. Grafica, video e produttività come un PRO',
    slug: 'canva-chatgpt-grafica-video-e-produttivita-come-un-pro',
    originalUrl: 'https://www.udemy.com/course/canva-chatgpt-grafica-video-e-produttivita-come-un-pro/',
    affiliateUrl: 'https://trk.udemy.com/oNkzno',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6074633_171a.jpg',
    originalDescription:
      'Design, animazioni, video, content creation, branding, social e produttività: crea contenuti professionali combinando Canva PRO e ChatGPT.',
    rewrittenDescription:
      'Creare grafiche, caroselli, presentazioni e video d’impatto ogni settimana può diventare rapidissimo se padroneggi la sinergia tra Canva PRO e ChatGPT. In 15 ore e 69 lezioni aggiornate al 2026, Mirco Baragiani ti porta dalle basi dell’interfaccia fino alle funzioni AI di Canva, alle app dell’ecosistema, all’editing video e ai flussi automatizzati con ChatGPT per produrre contenuti coerenti con il tuo brand in una frazione del tempo abituale.',
    duration: '15 ore',
    durationHours: 15,
    level: 'Tutti i livelli',
    instructor: 'Mirco Baragiani',
    certificate: true,
    syllabus: [
      'Fondamenta di Canva: interfaccia, progetti, modelli e brand kit',
      'Strumenti PRO, funzioni AI integrate ed ecosistema delle app Canva',
      'Creazione di grafiche social, presentazioni, documenti e video animati',
      'Flussi di lavoro combinati Canva + ChatGPT per moltiplicare la produttività',
    ],
    learningObjectives: [
      'Realizzare autonomamente grafiche, animazioni, presentazioni e video di livello professionale',
      'Sfruttare appieno le funzioni Canva PRO e gli strumenti di intelligenza artificiale',
      'Automatizzare l’ideazione e la produzione visiva integrando ChatGPT nel flusso creativo',
    ],
    targetAudience: [
      'Social media manager, content creator, freelance e marketer digitali',
      'Imprenditori che vogliono produrre visual e video curati senza dipendere da studi esterni',
    ],
    categoryIds: ['cat-grafica-video'],
    tags: ['Canva', 'ChatGPT', 'Grafica Social', 'Video Marketing'],
    badges: ['Aggiornato'],
    isFeatured: true,
    updatedAt: '2026-11-28T05:36:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-44',
    title: 'Canva 1: tutti i segreti per iniziare ad utilizzare il tool',
    slug: 'canva-1-prima-parte',
    originalUrl: 'https://www.udemy.com/course/canva-1-prima-parte/',
    affiliateUrl: 'https://trk.udemy.com/WOM4YJ',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6968487_c6df_2.jpg',
    originalDescription:
      'Tutto ciò che devi sapere sulle basi di Canva per editare foto, grafiche, locandine, presentazioni e brevi video partendo da zero.',
    rewrittenDescription:
      'Se non hai mai aperto un software di grafica e desideri acquisire rapidamente autonomia su Canva, questo corso introduttivo di 6 ore e 43 lezioni guidato da Maria Feltrin ti accompagna con semplicità e ordine. Imparerai a orientarti nell’editor, organizzare i tuoi progetti, ritoccare foto e impaginare locandine, grafiche social, presentazioni e brevi video con risultati puliti e professionali fin dai primi esercizi.',
    duration: '6 ore',
    durationHours: 6,
    level: 'Base',
    instructor: 'Maria Feltrin',
    certificate: true,
    syllabus: [
      'Orientamento nell’interfaccia e gestione ordinata dei progetti Canva',
      'Editing fotografico e impaginazione di grafiche e locandine',
      'Creazione di presentazioni efficaci e materiali promozionali',
      'Prime basi per realizzare brevi contenuti video su Canva',
    ],
    learningObjectives: [
      'Usare Canva con disinvoltura partendo completamente da zero',
      'Creare materiali grafici curati per social, attività locali e presentazioni',
      'Organizzare modelli e risorse visive risparmiando tempo ogni settimana',
    ],
    targetAudience: [
      'Principianti assoluti, freelance, imprenditori e personale d’ufficio',
      'Chi cerca una guida paziente e passo-passo per iniziare con Canva',
    ],
    categoryIds: ['cat-grafica-video'],
    tags: ['Canva', 'Grafica Base', 'Design', 'Social Media Visual'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T05:34:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-45',
    title: 'Videomaking: Corso di Ripresa e Premiere Pro + 12 Progetti',
    slug: 'videomaking-da-passione-a-professione',
    originalUrl: 'https://www.udemy.com/course/videomaking-da-passione-a-professione/',
    affiliateUrl: 'https://trk.udemy.com/n45NnV',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/3192370_5056_8.jpg',
    originalDescription:
      'Riprese e post-produzione con Adobe Premiere Pro da principiante ad avanzato, illuminotecnica, scelta attrezzatura, 12 esercitazioni pratiche e avvio carriera da videomaker.',
    rewrittenDescription:
      'Un percorso professionale da 29 ore e 121 lezioni aggiornate al 2026 che copre l’intera filiera del video moderno: dalla regia, composizione dell’inquadratura e illuminazione sul set fino al montaggio completo su Adobe Premiere Pro, arricchito da 12 esercitazioni pratiche guidate. Firmato da UNCUT Studio e Gianluca Guidone, include anche consigli concreti su attrezzatura, costruzione del portfolio e acquisizione dei primi clienti per trasformare il videomaking in una professione.',
    duration: '29 ore',
    durationHours: 29,
    level: 'Base',
    instructor: 'UNCUT Studio, Gianluca Guidone',
    certificate: true,
    syllabus: [
      'Linguaggio cinematografico, regia, inquadrature e scelta attrezzatura',
      'Illuminotecnica di base per ambienti e soggetti',
      'Montaggio completo video e audio su Adobe Premiere Pro + 12 progetti pratici',
      'Esportazione multipiattaforma, portfolio e avvio dell’attività di videomaker',
    ],
    learningObjectives: [
      'Padroneggiare sia la fase di ripresa e illuminazione sia il montaggio su Premiere Pro',
      'Completare 12 progetti pratici per consolidare ogni flusso di post-produzione',
      'Creare un portfolio professionale ed esportare video ottimizzati per ogni piattaforma',
    ],
    targetAudience: [
      'Aspiranti videomaker che vogliono una formazione completa da zero',
      'Aziende, creator e team marketing che producono contenuti video internamente',
    ],
    categoryIds: ['cat-grafica-video'],
    tags: ['Videomaking', 'Premiere Pro', 'Riprese Video', 'Post-Produzione'],
    badges: ['Aggiornato'],
    updatedAt: '2026-11-28T05:32:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-46',
    title: 'Premiere Pro CC: da zero a videomaker',
    slug: 'corso-premiere-pro',
    originalUrl: 'https://www.udemy.com/course/corso-premiere-pro/',
    affiliateUrl: 'https://trk.udemy.com/6kYAGQ',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2541466_7000_3.jpg',
    originalDescription:
      'Impara a creare video professionali partendo da zero con Adobe Premiere Pro CC: montaggio, fotogrammi chiave, maschere, animazioni nel tempo e correzione colore.',
    rewrittenDescription:
      'Vuoi concentrarti direttamente sul montaggio video con Adobe Premiere Pro CC per produrre contenuti aziendali, YouTube o social senza dipendere da esterni? In 9,5 ore e 104 lezioni chiare, Fabio Pellencin ti porta dai primi tagli in timeline alle tecniche che elevano la qualità percepita di un video: fotogrammi chiave, maschere, effetti dinamici nel tempo e correzione colore, rendendoti autonomo dall’importazione all’esportazione finale.',
    duration: '9,5 ore',
    durationHours: 9.5,
    level: 'Tutti i livelli',
    instructor: 'Fabio Pellencin',
    certificate: true,
    syllabus: [
      'Workflow completo di video editing su Adobe Premiere Pro CC',
      'Taglio, ritmo del montaggio e gestione delle tracce audio/video',
      'Animazioni avanzate tramite fotogrammi chiave (keyframe) e maschere',
      'Correzione e modifica del colore delle clip per un look professionale',
    ],
    learningObjectives: [
      'Realizzare montaggi video completi in autonomia con Adobe Premiere Pro',
      'Usare keyframe e maschere per ottenere transizioni ed effetti curati',
      'Uniformare e valorizzare i colori delle riprese per i canali digitali',
    ],
    targetAudience: [
      'Social media marketer, grafici, art director e aspiranti video editor',
      'Chi vuole imparare Premiere Pro in modo diretto partendo dalle basi',
    ],
    categoryIds: ['cat-grafica-video'],
    tags: ['Premiere Pro', 'Video Editing', 'Color Correction', 'Videomaking'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T05:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-47',
    title: 'Creare Video - Videomaking',
    slug: 'videomaking',
    originalUrl: 'https://www.udemy.com/course/videomaking/',
    affiliateUrl: 'https://trk.udemy.com/2RvjK0',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6462209_9272.jpg',
    originalDescription:
      'Corso essenziale di videomaking e video editing con DaVinci Resolve (software gratuito): basi di ripresa, color correction, color grading ed editing audio.',
    rewrittenDescription:
      'Vuoi iniziare a girare e montare video di qualità senza pagare subito abbonamenti software costosi? In 2 ore concentrate e dirette, Giacomo Tognetti ti introduce ai principi tecnici della ripresa e ti guida nel montaggio con DaVinci Resolve, uno degli strumenti gratuiti più potenti sul mercato, toccando anche color correction, color grading ed editing audio per ottenere subito video puliti e credibili.',
    duration: '2 ore',
    durationHours: 2,
    level: 'Base',
    instructor: 'Giacomo Tognetti',
    certificate: true,
    syllabus: [
      'Fondamenti tecnici del video digitale e scelta dell’attrezzatura',
      'Principi pratici per effettuare riprese stabili e ben composte',
      'Montaggio video ed editing audio con DaVinci Resolve (gratuito)',
      'Basi di color correction e color grading',
    ],
    learningObjectives: [
      'Comprendere formati, parametri di ripresa e attrezzatura adatta per iniziare',
      'Montare i propri primi video in autonomia usando DaVinci Resolve gratuito',
      'Migliorare resa cromatica e qualità audio delle proprie produzioni',
    ],
    targetAudience: [
      'Principianti e creator che vogliono imparare a montare video a costo zero software',
      'Professionisti digitali che cercano una guida rapida a DaVinci Resolve',
    ],
    categoryIds: ['cat-grafica-video'],
    tags: ['DaVinci Resolve', 'Videomaking', 'Video Editing', 'Color Grading'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T05:28:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-48',
    title: 'Come fare video con lo Smartphone - Riprese e Editing',
    slug: 'fare-un-video-aziendale-con-smartphone-ripresa-e-montaggio',
    originalUrl: 'https://www.udemy.com/course/fare-un-video-aziendale-con-smartphone-ripresa-e-montaggio/',
    affiliateUrl: 'https://trk.udemy.com/R0M1RX',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/4703710_07e0_7.jpg',
    originalDescription:
      'Realizza un video pubblicitario come spot, intervista o video evento per la tua attività usando lo smartphone: linguaggio pubblicitario, riprese e montaggio.',
    rewrittenDescription:
      'Lo smartphone che hai già in tasca può diventare un alleato sorprendente per promuovere la tua attività se conosci il linguaggio video pubblicitario e le regole corrette di ripresa e montaggio. In 10,5 ore di taglio applicativo firmate UNCUT Studio, impari a progettare, girare ed editare tre formati ad altissima utilità per il marketing: spot promozionali, video interviste professionali e racconti di eventi aziendali.',
    duration: '10,5 ore',
    durationHours: 10.5,
    level: 'Tutti i livelli',
    instructor: 'UNCUT Studio',
    certificate: true,
    syllabus: [
      'Linguaggio del video pubblicitario e pianificazione delle riprese',
      'Accessori, impostazioni e tecnica di ripresa professionale con smartphone',
      'Realizzazione pratica di spot aziendali, interviste e video eventi',
      'Flusso di montaggio e rifinitura per pubblicare sui canali online',
    ],
    learningObjectives: [
      'Sfruttare lo smartphone per girare video aziendali credibili e ben illuminati',
      'Produrre in autonomia spot pubblicitari, interviste e reportage di eventi',
      'Montare e consegnare video pronti per campagne social, sito web e presentazioni',
    ],
    targetAudience: [
      'Imprenditori, professionisti e attività locali che vogliono creare video in autonomia',
      'Social media manager e marketer che realizzano contenuti agili con lo smartphone',
    ],
    categoryIds: ['cat-grafica-video'],
    tags: ['Video Smartphone', 'Spot Pubblicitari', 'Video Marketing', 'Editing Video'],
    badges: ['Nuovo'],
    updatedAt: '2026-11-28T05:26:00.000Z',
  }),

  // =============================================
  // CYBERSECURITY & OSINT (16 corsi Udemy)
  // =============================================
  makeUdemyCourse({
    id: 'course-udemy-49',
    title: 'Corso OSINT: ciò che Google non mostra, 120 strumenti [IT]',
    slug: 'osint-trova-qualsiasi-cosa-cerca-e-indaga-online-it',
    originalUrl: 'https://www.udemy.com/course/osint-trova-qualsiasi-cosa-cerca-e-indaga-online-it/',
    affiliateUrl: 'https://trk.udemy.com/WO7YWe',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6977011_df87_2.jpg',
    originalDescription:
      'Google non basta? Scopri Google Dorks, operatori booleani e ricerca X-ray con 61 query pronte e 49 servizi per indagare online con 120 strumenti OSINT.',
    rewrittenDescription:
      'Quando una normale ricerca su Google si ferma alla superficie, l’OSINT ti permette di trovare informazioni pubbliche nascoste con precisione chirurgica. In 2 ore e 39 minuti ad altissima densità pratica su Udemy, questo corso OSINT in italiano mette nelle tue mani 120 strumenti operativi, 61 raccolte di query pronte all’uso (Google Dorks, operatori booleani e ricerca X-ray su LinkedIn, social e documenti cloud) e 49 demo dal vivo su piattaforme chiave come Shodan, SpiderFoot, Hunter, Epieos e Intelligence X. Un arsenale concreto per analisti, recruiter, giornalisti investigativi e professionisti della cybersecurity.',
    duration: '2h 39m',
    durationHours: 2.7,
    level: 'Intermedio',
    instructor: 'PapaHR',
    certificate: true,
    syllabus: [
      'Google Dorks, operatori booleani avanzati e tecniche di ricerca X-ray oltre la prima pagina',
      '61 raccolte di query pronte per indagare su Google, LinkedIn, Facebook, X e documenti nel cloud',
      'Demo operative su 49 strumenti OSINT tra cui Shodan, SpiderFoot, Hunter, Epieos e Intelligence X',
      'Catalogo scaricabile di 120 risorse OSINT per investigazioni digitali e verifica delle fonti',
    ],
    learningObjectives: [
      'Costruire query booleane, X-ray e Google Dorks mirate per scovare informazioni pubbliche non indicizzate facilmente',
      'Utilizzare con metodo 49 servizi OSINT professionali per verificare profili, email, domini e infrastrutture esposte',
      'Velocizzare ricerche investigative, analisi competitive e controlli di sicurezza con 120 strumenti già selezionati',
    ],
    targetAudience: [
      'Analisti OSINT, ricercatori, giornalisti e investigatori digitali',
      'Professionisti della cybersecurity, HR recruiter e consulenti che svolgono ricerche avanzate online',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-osint-dark-web'],
    tags: ['OSINT', 'Google Dorks', 'Shodan', 'Investigazioni Online', 'Ricerca X-ray'],
    badges: ['Consigliato', 'In evidenza', 'Nuovo'],
    isFeatured: true,
    isRecommended: true,
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-50',
    title: 'Sicurezza Informatica & Cybersecurity 101 | Inizia la Sfida!',
    slug: 'sicurezza-informatica-cybersecurity-101-inizia-la-sfida',
    originalUrl: 'https://www.udemy.com/course/sicurezza-informatica-cybersecurity-101-inizia-la-sfida/',
    affiliateUrl: 'https://trk.udemy.com/YV7dEr',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/5851714_7866_2.jpg',
    originalDescription:
      'Panoramica a 360° sulla sicurezza informatica con laboratorio aggiornato: basi della cybersecurity, navigazione sicura, sicurezza delle reti e reazione alle violazioni.',
    rewrittenDescription:
      'Vuoi entrare nel mondo della sicurezza informatica partendo da basi solide e un laboratorio pratico aggiornato? In oltre 4 ore di formazione chiara e coinvolgente curate da Eugenio Fontana e Ethical Hacker Italiani, questo corso di Cybersecurity 101 offre una panoramica completa a 360 gradi: dai fondamenti della protezione delle reti alla navigazione sicura fino alla gestione lucida delle violazioni. Perfetto per trasformare la curiosità verso la cybersecurity in una prima competenza concreta e spendibile.',
    duration: '4h 6m',
    durationHours: 4.1,
    level: 'Tutti i livelli',
    instructor: 'Eugenio Fontana - Ethical Hacker Italiani',
    certificate: true,
    syllabus: [
      'Fondamenti della sicurezza informatica moderna e scenario delle minacce attuali',
      'Concetti chiave della sicurezza delle reti e protezione delle comunicazioni',
      'Navigazione sicura, igiene digitale e difesa dei dispositivi quotidiani',
      'Laboratorio pratico e protocolli di reazione in caso di violazione della sicurezza',
    ],
    learningObjectives: [
      'Padroneggiare i concetti essenziali della cybersecurity e della sicurezza di rete',
      'Navigare e lavorare online riducendo drasticamente il rischio di compromissione',
      'Sapere come reagire in modo ordinato e tempestivo di fronte a una violazione informatica',
    ],
    targetAudience: [
      'Principianti e aspiranti professionisti IT che vogliono avviare un percorso nella cybersecurity',
      'Utenti e lavoratori digitali che desiderano una guida pratica e aggiornata alla sicurezza informatica',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-cybersecurity-base'],
    tags: ['Cybersecurity', 'Sicurezza Informatica', 'Reti', 'Laboratorio'],
    badges: ['In evidenza', 'Nuovo'],
    isFeatured: true,
    isRecommended: false,
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-51',
    title: 'CyberSecurity awareness per utenti',
    slug: 'cybersecurity-awareness-per-utenti',
    originalUrl: 'https://www.udemy.com/course/cybersecurity-awareness-per-utenti/',
    affiliateUrl: 'https://trk.udemy.com/xJYnAy',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/3636924_29e4_5.jpg',
    originalDescription:
      'Sicurezza informatica e consapevolezza delle minacce nell’uso di internet, posta elettronica e dispositivi mobili: malware, virus e tecniche dei criminali informatici.',
    rewrittenDescription:
      'La maggior parte degli attacchi informatici non sfrutta falle invisibili, ma distrazioni quotidiane su email, web e smartphone. Con 3 ore di spiegazioni limpide e dirette, questo corso di CyberSecurity Awareness per utenti — scelto da centinaia di studenti su Udemy — ti insegna a riconoscere subito malware, virus, inganni via posta elettronica e strategie usate dai cybercriminali. Un percorso indispensabile per sviluppare vera consapevolezza digitale, proteggere account aziendali o personali ed evitare gli errori più costosi.',
    duration: '3h 1m',
    durationHours: 3,
    level: 'Base',
    instructor: 'G. G.',
    certificate: true,
    syllabus: [
      'Rischi quotidiani nell’uso di internet, browser, posta elettronica e dispositivi mobili',
      'Tassonomia di malware, virus informatici e software malevoli più diffusi',
      'Come operano i criminali informatici e principali tipologie di attacco verso gli utenti',
      'Cultura della CyberSecurity Awareness e abitudini sicure in azienda e a casa',
    ],
    learningObjectives: [
      'Riconoscere le minacce più frequenti veicolate via email, web e smartphone',
      'Distinguere le principali famiglie di malware e comprendere come si diffondono',
      'Adottare comportamenti consapevoli per prevenire furti di credenziali e incidenti informatici',
    ],
    targetAudience: [
      'Dipendenti aziendali, professionisti e utenti comuni senza background informatico',
      'Aziende e team che cercano un corso agile di formazione sulla cybersecurity awareness',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-cybersecurity-base'],
    tags: ['Cybersecurity Awareness', 'Malware', 'Sicurezza Email', 'Sicurezza Mobile'],
    badges: ['Nuovo'],
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-52',
    title: 'Cybersecurity Fundamentals',
    slug: 'cybersecurity-fundamentals-f',
    originalUrl: 'https://www.udemy.com/course/cybersecurity-fundamentals-f/',
    affiliateUrl: 'https://trk.udemy.com/DW7LDb',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/5589758_5b6d.jpg',
    originalDescription:
      'Corso Cybersecurity Fundamentals a cura di Exprivia S.p.A.: individuare minacce, classificare malware, riconoscere phishing e vishing e applicare tecniche difensive.',
    rewrittenDescription:
      'Mettere la sicurezza digitale davvero nelle tue mani richiede metodo, non tecnicismi superflui. Firmato da Exprivia S.p.A. — realtà italiana di riferimento nei servizi IT e nella cybersicurezza — questo percorso concentrato di 2 ore inquadra con taglio aziendale come individuare le minacce reali, classificare le famiglie di malware, smascherare phishing e vishing e applicare subito metodologie difensive efficaci. Ideale per consolidare rapidamente le basi operative della cybersecurity nel contesto lavorativo.',
    duration: '1h 58m',
    durationHours: 2,
    level: 'Intermedio',
    instructor: 'Exprivia S.p.a.',
    certificate: true,
    syllabus: [
      'Analisi dello scenario cyber e individuazione tempestiva delle minacce informatiche',
      'Classificazione pratica dei diversi tipi di malware e modalità di infezione',
      'Difesa da attacchi di social engineering mirati: phishing e vishing',
      'Tecniche e metodologie difensive per proteggere identità, dati e postazioni',
    ],
    learningObjectives: [
      'Individuare tempestivamente segnali di rischio e potenziali attacchi informatici',
      'Classificare i principali tipi di malware e le tecniche di phishing e vishing',
      'Applicare contromisure difensive strutturate in ambito personale e aziendale',
    ],
    targetAudience: [
      'Professionisti, team IT e lavoratori digitali che vogliono rafforzare i fondamenti di cybersecurity',
      'Personale aziendale interessato a una formazione sintetica curata da un player italiano del settore',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-cybersecurity-base'],
    tags: ['Cybersecurity', 'Phishing', 'Vishing', 'Malware', 'Difesa Digitale'],
    badges: ['Nuovo'],
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-53',
    title: "Cybersecurity 101 - L'inizio di un'Avventura Professionale!",
    slug: 'cybersecurity-per-principianti',
    originalUrl: 'https://www.udemy.com/course/cybersecurity-per-principianti/',
    affiliateUrl: 'https://trk.udemy.com/9V0evE',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6247277_6dce.jpg',
    originalDescription:
      'Sicurezza informatica e cybersecurity per principianti assoluti by Ethical Hacker Italiani: phishing, malware, ransomware, sicurezza di reti, sistemi e applicazioni e strumenti di prevenzione.',
    rewrittenDescription:
      'Stai valutando di costruire una carriera nella cybersecurity ma non sai da quale tassello iniziare? In oltre 3 ore chiare e progressive, Eugenio Fontana (Ethical Hacker Italiani) ti accompagna passo dopo passo da principiante assoluto a una visione strutturata della sicurezza informatica: imparerai come operano phishing, malware e ransomware, quali fondamenta proteggono reti, sistemi e applicazioni e quali strumenti di prevenzione usare fin da subito. Il trampolino concreto per muovere i primi passi verso un percorso professionale nel settore cyber.',
    duration: '3h 8m',
    durationHours: 3.1,
    level: 'Tutti i livelli',
    instructor: 'Eugenio Fontana - Ethical Hacker Italiani',
    certificate: true,
    syllabus: [
      'Principali minacce informatiche spiegate con chiarezza: phishing, malware e ransomware',
      'Fondamenti di sicurezza per reti, sistemi operativi e applicazioni web',
      'Strumenti essenziali di prevenzione e messa in sicurezza dell’ambiente digitale',
      'Orientamento pratico per costruire le basi di una carriera nella cybersecurity',
    ],
    learningObjectives: [
      'Comprendere come funzionano gli attacchi più diffusi (phishing, malware, ransomware)',
      'Acquisire le basi tecniche della sicurezza di reti, sistemi e applicazioni',
      'Usare strumenti fondamentali di prevenzione e pianificare i passi successivi di studio nel settore cyber',
    ],
    targetAudience: [
      'Principianti assoluti che vogliono avvicinarsi alla cybersecurity con una guida chiara in italiano',
      'Studenti e professionisti in riconversione interessati alle opportunità lavorative nella sicurezza informatica',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-cybersecurity-base'],
    tags: ['Cybersecurity', 'Principianti', 'Ransomware', 'Sicurezza Reti', 'Carriera IT'],
    badges: ['Consigliato', 'Nuovo'],
    isRecommended: true,
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-54',
    title: 'Fondamenti di Informatica e Cybersecurity',
    slug: 'fondamenti-di-informatica-e-cybersecurity',
    originalUrl: 'https://www.udemy.com/course/fondamenti-di-informatica-e-cybersecurity/',
    affiliateUrl: 'https://trk.udemy.com/9V0evj',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/7071707_8449_2.jpg',
    originalDescription:
      'Corso completo di quasi 12 ore su architetture hardware e sistemi operativi, ingegneria del software, database SQL/NoSQL, protocolli di rete Internet/web e cybersecurity.',
    rewrittenDescription:
      'Non si può difendere davvero ciò che non si capisce sotto il cofano. In quasi 12 ore di formazione approfondita, Fabio Bevilacqua costruisce le fondamenta tecniche indispensabili per chiunque voglia affrontare la cybersecurity con rigore: architettura hardware e sistemi operativi, ciclo di vita del software, modellazione e interrogazione di database relazionali (SQL Server) e NoSQL, protocolli di rete Internet/web e principi chiave di sicurezza informatica. Un programma completo e strutturato per colmare ogni lacuna tecnica di base.',
    duration: '11h 40m',
    durationHours: 11.7,
    level: 'Intermedio',
    instructor: 'Fabio Bevilacqua',
    certificate: true,
    syllabus: [
      'Architettura dei calcolatori, gestione delle risorse hardware e ruolo del sistema operativo',
      'Ingegneria del software: ciclo di vita del codice, testing e manutenzione sicura',
      'Gestione dei dati: diagrammi E-R, database relazionali con SQL Server e modelli NoSQL',
      'Reti, protocolli Internet/web e fondamenti tecnici della cybersecurity',
    ],
    learningObjectives: [
      'Comprendere a fondo come interagiscono hardware, sistema operativo, software e database',
      'Padroneggiare protocolli di rete e meccanismi del web essenziali per l’analisi di sicurezza',
      'Integrare i principi della cybersecurity in una preparazione informatica completa e coerente',
    ],
    targetAudience: [
      'Studenti, tecnici IT e aspiranti professionisti della cybersecurity che vogliono basi informatiche robuste',
      'Professionisti digitali che desiderano capire reti, database e sistemi prima di specializzarsi in cyber defence',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-cybersecurity-base'],
    tags: ['Informatica', 'Cybersecurity', 'Reti', 'SQL', 'Architettura Sistemi'],
    badges: ['Nuovo'],
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-55',
    title: 'ASPETTI GIURIDICI DELLA PRIVACY E DELLA CYBERSECURITY',
    slug: 'aspetti-giuridici-della-privacy-e-della-cybersecurity',
    originalUrl: 'https://www.udemy.com/course/aspetti-giuridici-della-privacy-e-della-cybersecurity/',
    affiliateUrl: 'https://trk.udemy.com/Pz7a1N',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/7222141_92f6.jpg',
    originalDescription:
      'GDPR, Direttiva NIS2, responsabilità legali di aziende ed enti, tutela dei dati personali e gestione normativa del rischio informatico.',
    rewrittenDescription:
      'Oggi gestire la sicurezza informatica senza conoscerne il perimetro legale espone aziende e professionisti a sanzioni e responsabilità dirette. In 2 ore chiare e mirate, Gabriele Taranto unisce diritto e operatività spiegando gli obblighi concreti di GDPR e Direttiva NIS2: responsabilità di aziende, enti e professionisti, misure di protezione richieste dalla normativa e gestione giuridica del rischio informatico. Un percorso agile per applicare correttamente le regole su privacy e cybersecurity nei contesti lavorativi reali.',
    duration: '2h 5m',
    durationHours: 2.1,
    level: 'Tutti i livelli',
    instructor: 'Gabriele Taranto',
    certificate: true,
    syllabus: [
      'Principi fondamentali della privacy e della tutela dei dati personali secondo il GDPR',
      'Direttiva NIS2: obblighi di sicurezza, perimetro di applicazione e gestione del rischio informatico',
      'Responsabilità legali di aziende, enti pubblici e professionisti in caso di violazione',
      'Applicazione pratica delle regole di compliance su privacy e cybersecurity in organizzazione',
    ],
    learningObjectives: [
      'Inquadrare con chiarezza gli obblighi legali previsti da GDPR e Direttiva NIS2',
      'Identificare responsabilità, rischi normativi e misure di sicurezza richieste ad aziende ed enti',
      'Tradurre i requisiti giuridici di privacy e cybersecurity in procedure concrete nel lavoro quotidiano',
    ],
    targetAudience: [
      'Imprenditori, manager, DPO, consulenti legali e referenti compliance/IT',
      'Professionisti digitali che gestiscono dati personali e vogliono prevenire rischi legali',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-nis2-gdpr'],
    tags: ['GDPR', 'NIS2', 'Privacy', 'Diritto Informatico', 'Compliance'],
    badges: ['Nuovo'],
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-56',
    title: "Rischi dell'IA generativa e cybersecurity: sicurezza LLM",
    slug: 'rischi-dellia-generativa-e-cybersecurity-sicurezza-llm',
    originalUrl: 'https://www.udemy.com/course/rischi-dellia-generativa-e-cybersecurity-sicurezza-llm/',
    affiliateUrl: 'https://trk.udemy.com/5kojO3',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/7405135_b68e_2.jpg',
    originalDescription:
      'Attacca e difendi gli LLM in pratica: prompt injection dirette e indirette, jailbreak, OWASP Top 10 per LLM, MITRE ATLAS, guardrail, red teaming e conformità.',
    rewrittenDescription:
      'L’intelligenza artificiale generativa ha aperto un fronte di attacco completamente nuovo che poche aziende sanno ancora proteggere. In oltre 5 ore ad altissimo valore tecnico, il Dr. Amar Massoud ti insegna a testare e blindare concretamente i Large Language Model: eseguirai in laboratorio locale prompt injection dirette e indirette e tecniche di jailbreak, mappando ogni vulnerabilità su OWASP Top 10 per LLM e MITRE ATLAS per poi progettare difese in profondità con guardrail, validazione degli input, filtraggio degli output e AI red teaming. Un corso d’avanguardia per chi lavora tra AI e cybersecurity.',
    duration: '5h 17m',
    durationHours: 5.3,
    level: 'Intermedio',
    instructor: 'Dr. Amar Massoud',
    certificate: true,
    syllabus: [
      'Architettura di sicurezza di un LLM e mappatura della superficie d’attacco dell’IA generativa',
      'Laboratorio pratico di prompt injection dirette/indirette, jailbreak e red teaming su LLM',
      'Framework internazionali di riferimento: OWASP Top 10 per LLM e MITRE ATLAS',
      'Difesa in profondità: validazione degli input, guardrail, filtraggio degli output, isolamento e conformità',
    ],
    learningObjectives: [
      'Analizzare la superficie di attacco di applicazioni basate su modelli linguistici (LLM)',
      'Simulare in ambiente locale prompt injection e jailbreak collegandoli a OWASP Top 10 for LLM e MITRE ATLAS',
      'Progettare architetture difensive con guardrail, controlli input/output e processi di AI red teaming',
    ],
    targetAudience: [
      'Specialisti di cybersecurity, AI engineer, sviluppatori e security architect',
      'Responsabili IT e professionisti digitali che integrano IA generativa e LLM in prodotti o flussi aziendali',
    ],
    categoryIds: ['cat-cybersecurity-osint', 'cat-ai-marketing'],
    subcategoryIds: ['sub-cybersecurity-base'],
    tags: ['Sicurezza LLM', 'IA Generativa', 'Prompt Injection', 'OWASP LLM', 'AI Red Teaming'],
    badges: ['Consigliato', 'In evidenza', 'Nuovo'],
    isFeatured: true,
    isRecommended: true,
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-57',
    title: 'CyberSecurity & Privacy',
    slug: 'cybersecurity-privacy',
    originalUrl: 'https://www.udemy.com/course/cybersecurity-privacy/',
    affiliateUrl: 'https://trk.udemy.com/aN7K3o',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/3999060_faf2_5.jpg',
    originalDescription:
      'Navigare in consapevolezza con Exprivia S.p.A.: individuare minacce informatiche, classificare malware, difendersi da malintenzionati e applicare pratiche anti-incidente.',
    rewrittenDescription:
      'Navigare e lavorare connessi ogni giorno significa proteggere insieme i propri dispositivi e i propri dati personali. Curato da Exprivia S.p.A. e scelto da quasi 600 recensori su Udemy, questo corso di 2 ore collega in modo concreto cybersecurity e tutela della privacy: imparerai a individuare i pericoli più insidiosi della rete, distinguere le principali tipologie di malware e adottare strumenti e buone pratiche quotidiane per prevenire incidenti e fughe di dati.',
    duration: '2h 1m',
    durationHours: 2,
    level: 'Intermedio',
    instructor: 'Exprivia S.p.a.',
    certificate: true,
    syllabus: [
      'Navigazione consapevole: minacce alla sicurezza informatica e alla privacy personale',
      'Classificazione delle principali famiglie di malware e vettori di infezione',
      'Tecniche e metodologie concrete per difendersi da attacchi mirati',
      'Strumenti pratici e routine preventive per evitare incidenti di sicurezza',
    ],
    learningObjectives: [
      'Individuare i rischi principali per sicurezza informatica e riservatezza durante la navigazione',
      'Riconoscere i diversi tipi di malware e le modalità con cui compromettono i dati',
      'Applicare strumenti e buone pratiche concrete per prevenire incidenti informatici',
    ],
    targetAudience: [
      'Utenti digitali, professionisti e dipendenti che vogliono tutelare privacy e dati operativi',
      'Aziende alla ricerca di un modulo formativo breve e collaudato su sicurezza e privacy',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-nis2-gdpr', 'sub-cybersecurity-base'],
    tags: ['Cybersecurity', 'Privacy', 'Navigazione Sicura', 'Malware'],
    badges: ['Nuovo'],
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-58',
    title: 'CyberSecurity Basics',
    slug: 'cybersecurity-basics',
    originalUrl: 'https://www.udemy.com/course/cybersecurity-basics/',
    affiliateUrl: 'https://trk.udemy.com/VO74oM',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/3381284_0b4d_3.jpg',
    originalDescription:
      'Piccoli accorgimenti, grandi risultati: modulo rapido a cura di Exprivia S.p.A. su minacce informatiche, tipologie di malware, phishing, vishing e difese di base.',
    rewrittenDescription:
      'Hai poco tempo ma vuoi subito innalzare il livello di protezione dei tuoi account e dispositivi? In meno di 40 minuti essenziali firmati da Exprivia S.p.A., CyberSecurity Basics concentra i piccoli accorgimenti che producono il massimo risultato: come riconoscere le minacce più comuni, classificare i malware, difendersi da phishing e vishing ed eliminare le abitudini più rischiose. Una pillola formativa rapida, chiara e subito applicabile anche in team aziendali.',
    duration: '37 min',
    durationHours: 0.6,
    level: 'Base',
    instructor: 'Exprivia S.p.a.',
    certificate: true,
    syllabus: [
      'Panoramica immediata sulle minacce informatiche quotidiane',
      'Classificazione essenziale dei principali tipi di malware',
      'Come riconoscere tentativi di phishing e vishing prima di cliccare',
      'Accorgimenti pratici ad alto impatto per difendersi ogni giorno',
    ],
    learningObjectives: [
      'Riconoscere subito le minacce informatiche di base più frequenti',
      'Distinguere malware, phishing e vishing applicando regole semplici di autodifesa',
      'Migliorare la propria postura di sicurezza quotidiana in meno di un’ora',
    ],
    targetAudience: [
      'Principianti assoluti e dipendenti aziendali che cercano una guida lampo alla sicurezza informatica',
      'Chiunque voglia fissare in poco tempo le regole fondamentali di protezione digitale',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-cybersecurity-base'],
    tags: ['Cybersecurity', 'Basi Sicurezza', 'Phishing', 'Vishing'],
    badges: ['Nuovo'],
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-59',
    title: 'Gestire lo Smart Working tra privacy e sicurezza dei dati',
    slug: 'gestione-smartworking-privacy-sicurezza-dati-privacynetwork',
    originalUrl: 'https://www.udemy.com/course/gestione-smartworking-privacy-sicurezza-dati-privacynetwork/',
    affiliateUrl: 'https://trk.udemy.com/X471zb',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2991312_5d1e_2.jpg',
    originalDescription:
      'Pianifica il lavoro agile con Privacy Network rispettando i 4 pilastri: privacy, cybersecurity, diritto del lavoro (Statuto dei lavoratori) e cultura aziendale.',
    rewrittenDescription:
      'Il lavoro agile moltiplica produttività e flessibilità, ma amplia anche la superficie d’attacco e gli obblighi su privacy e controlli a distanza. Curato da Privacy Network in 1 ora densa e pragmatica, questo corso affronta i 4 pilastri indispensabili per organizzare lo smart working senza errori: conformità privacy e GDPR, mitigazione dei rischi cyber da remoto, limiti dello Statuto dei lavoratori sui controlli a distanza e cultura aziendale orientata alla sicurezza. Essenziale per HR, manager, consulenti e team distribuiti.',
    duration: '1h 2m',
    durationHours: 1,
    level: 'Tutti i livelli',
    instructor: 'Privacy Network',
    certificate: true,
    syllabus: [
      'Pianificazione di un modello di smart working conforme alle normative privacy e GDPR',
      'Rischi cyber tipici del lavoro da remoto e misure pratiche di mitigazione',
      'Statuto dei lavoratori e limiti giuridici sui controlli a distanza nel lavoro agile',
      'Cultura aziendale, policy interne e gestione efficace dei team distribuiti',
    ],
    learningObjectives: [
      'Impostare policy di smart working conformi a privacy, GDPR e diritto del lavoro',
      'Individuare e mitigare i principali rischi di cybersecurity legati al lavoro da remoto',
      'Bilanciare sicurezza dei dati aziendali, fiducia e rispetto dei limiti sui controlli a distanza',
    ],
    targetAudience: [
      'Imprenditori, HR manager, DPO, consulenti del lavoro e responsabili IT',
      'Team leader e professionisti che lavorano o coordinano collaboratori in smart working',
    ],
    categoryIds: ['cat-cybersecurity-osint', 'cat-soft-skill'],
    subcategoryIds: ['sub-nis2-gdpr'],
    tags: ['Smart Working', 'Privacy', 'Cybersecurity', 'GDPR', 'Lavoro Agile'],
    badges: ['Nuovo'],
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-60',
    title: 'Corso Completo Di Ethical Hacking',
    slug: 'corso-completo-di-ethical-hacking',
    originalUrl: 'https://www.udemy.com/course/corso-completo-di-ethical-hacking/',
    affiliateUrl: 'https://trk.udemy.com/WO7YBZ',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/2429514_7ae6_3.jpg',
    originalDescription:
      'Corso operativo di oltre 10 ore tenuto da Giuseppe Compare su Ethical Hacking, Penetration Testing, Vulnerability Assessment, footprinting e utilizzo di Parrot OS.',
    rewrittenDescription:
      'Per difendere efficacemente un sistema devi imparare a pensare — e testare — come un attaccante etico. In oltre 10 ore pratiche su Udemy, Giuseppe Compare ti guida lungo le fasi chiave dell’Ethical Hacking: dalla configurazione e utilizzo di Parrot OS al footprinting e raccolta di informazioni (OSINT/recon), fino a Vulnerability Assessment e Penetration Testing operativo. Uno dei percorsi italiani più apprezzati per passare dalla teoria alla pratica nella sicurezza offensiva etica.',
    duration: '10h 17m',
    durationHours: 10.3,
    level: 'Intermedio',
    instructor: 'Giuseppe Compare',
    certificate: true,
    syllabus: [
      'Ambiente di laboratorio per l’ethical hacking: installazione e uso operativo di Parrot OS',
      'Footprinting e raccolta di informazioni (reconnaissance) su target e infrastrutture',
      'Vulnerability Assessment: scansione, analisi e classificazione delle vulnerabilità',
      'Metodologia pratica di Penetration Testing e reportistica per la messa in sicurezza',
    ],
    learningObjectives: [
      'Configurare e utilizzare Parrot OS per condurre test di sicurezza in ambienti controllati',
      'Eseguire attività strutturate di footprinting, raccolta informazioni e vulnerability assessment',
      'Applicare un metodo ordinato di penetration testing per individuare e correggere falle reali',
    ],
    targetAudience: [
      'Aspiranti ethical hacker, sistemisti, sviluppatori e studenti di informatica',
      'Professionisti IT che vogliono acquisire competenze pratiche di penetration testing e sicurezza offensiva',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-cybersecurity-base', 'sub-osint-dark-web'],
    tags: ['Ethical Hacking', 'Penetration Testing', 'Vulnerability Assessment', 'Parrot OS', 'Footprinting'],
    badges: ['Consigliato', 'In evidenza', 'Nuovo'],
    isFeatured: true,
    isRecommended: true,
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-61',
    title: 'Da 0 ad Ethical Hacker - Advanced',
    slug: 'da-0-ad-ethical-hacker-parte-2',
    originalUrl: 'https://www.udemy.com/course/da-0-ad-ethical-hacker-parte-2/',
    affiliateUrl: 'https://trk.udemy.com/n4YnD9',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/4413020_fa10_2.jpg',
    originalDescription:
      'Tecniche avanzate di Penetration Testing e Cybersecurity: oltre 9 ore con Giuseppe Compare dedicate a identificazione e sfruttamento di vulnerabilità e strumenti da ethical hacker.',
    rewrittenDescription:
      'Hai già padroneggiato le basi della sicurezza offensiva e vuoi fare un vero salto di livello tecnico? In 9 ore dedicate alle tecniche avanzate di Penetration Testing e Cybersecurity, Giuseppe Compare alza l’asticella portandoti dentro l’identificazione approfondita delle vulnerabilità, le metodologie di sfruttamento controllato e l’uso padronale del toolkit dell’ethical hacker. Il proseguimento naturale per chi punta a consolidare competenze offensive di livello avanzato.',
    duration: '9h 1m',
    durationHours: 9,
    level: 'Avanzato',
    instructor: 'Giuseppe Compare',
    certificate: true,
    syllabus: [
      'Evoluzione delle competenze di ethical hacking verso scenari tecnici complessi',
      'Tecniche avanzate di identificazione e analisi delle vulnerabilità su sistemi e servizi',
      'Sfruttamento controllato delle vulnerabilità in ambiente di laboratorio',
      'Padronanza avanzata degli strumenti operativi utilizzati dai penetration tester',
    ],
    learningObjectives: [
      'Affinare il proprio metodo nell’analisi di vulnerabilità complesse su reti e applicazioni',
      'Condurre test di sfruttamento controllato comprendendo l’impatto reale delle falle',
      'Padroneggiare strumenti professionali di penetration testing in ottica di sicurezza offensiva e difensiva',
    ],
    targetAudience: [
      'Studenti che hanno già completato un percorso base di ethical hacking e vogliono passare al livello avanzato',
      'Sistemisti, sviluppatori e junior pentester desiderosi di approfondire tecniche di cybersecurity offensiva',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-cybersecurity-base'],
    tags: ['Ethical Hacking', 'Penetration Testing', 'Cybersecurity Avanzata', 'Exploitation'],
    badges: ['Nuovo'],
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-62',
    title: 'Corso SOC Analyst Junior di I° Livello - CyberSecurity',
    slug: 'corso-soc-analyst-junior-di-i-livello',
    originalUrl: 'https://www.udemy.com/course/corso-soc-analyst-junior-di-i-livello/',
    affiliateUrl: 'https://trk.udemy.com/3kg7Vk',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/3318298_209e_3.jpg',
    originalDescription:
      'Impara a gestire e analizzare incidenti di sicurezza come Analista di 1° Livello in un Security Operation Center (SOC): Blue Team, SIEM e Incident Response.',
    rewrittenDescription:
      'Il ruolo di SOC Analyst Junior di 1° livello è una delle porte d’ingresso più richieste e concrete per lavorare nella cybersecurity difensiva (Blue Team). In 3 ore e 30 minuti mirate e orientate al lavoro reale in azienda, CyberOps Academy ti porta dentro l’operatività di un Security Operation Center: dalla struttura e dai processi di un SOC all’utilizzo dei sistemi SIEM fino alle fasi chiave della risposta agli incidenti informatici (Incident Response). Un corso strategico per prepararti a colloqui e attività quotidiane in ambito Blue Team.',
    duration: '3h 30m',
    durationHours: 3.5,
    level: 'Intermedio',
    instructor: 'CyberOps Academy',
    certificate: true,
    syllabus: [
      'Struttura, organizzazione, ruoli e modelli operativi di un Security Operation Center (SOC)',
      'Cybersecurity difensiva: metodologie e responsabilità del Blue Team di 1° livello',
      'Monitoraggio e correlazione eventi con piattaforme SIEM (Security Information & Event Management)',
      'Fasi della risposta agli incidenti informatici (Incident Response) e gestione degli alert',
    ],
    learningObjectives: [
      'Comprendere come funziona un Security Operation Center e cosa fa ogni giorno un SOC Analyst L1',
      'Interpretare log, alert e flussi di monitoraggio attraverso logiche SIEM e approccio Blue Team',
      'Gestire in modo strutturato le fasi di triage, escalation e Incident Response',
    ],
    targetAudience: [
      'Aspiranti SOC Analyst Junior e professionisti IT che vogliono entrare nella cybersecurity difensiva (Blue Team)',
      'Studenti e junior specialist che si preparano a ruoli operativi nel monitoraggio e Incident Response',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-cybersecurity-base'],
    tags: ['SOC Analyst', 'Blue Team', 'SIEM', 'Incident Response', 'Cybersecurity'],
    badges: ['Consigliato', 'In evidenza', 'Nuovo'],
    isFeatured: true,
    isRecommended: true,
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-63',
    title: 'OSINT: analisi e investigazioni con OpenSource Intelligence',
    slug: 'osint-analisi-e-investigazioni-con-opensource-intelligence',
    originalUrl: 'https://www.udemy.com/course/osint-analisi-e-investigazioni-con-opensource-intelligence/',
    affiliateUrl: 'https://trk.udemy.com/QY7KRx',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/6546709_fc7d.jpg',
    originalDescription:
      'Scopri tecniche, strumenti e metodologie OSINT con CyberOps Academy per condurre indagini online in modo efficace e anonimo a supporto di SOC, Threat Intelligence ed Ethical Hacking.',
    rewrittenDescription:
      'Trasformare dati aperti sparsi sul web in intelligence azionabile è un’abilità sempre più preziosa per SOC Analyst, Threat Intelligence Analyst ed Ethical Hacker. In 1 ora concentrata e pragmatica firmata da CyberOps Academy, questo corso di Open Source Intelligence (OSINT) introduce metodologie, strumenti e criteri operativi per impostare indagini online efficaci, verificabili e condotte nel rispetto dell’anonimato. Il punto di partenza ideale per integrare subito l’OSINT nelle tue attività di analisi e sicurezza informatica.',
    duration: '1h 1m',
    durationHours: 1,
    level: 'Base',
    instructor: 'CyberOps Academy',
    certificate: true,
    syllabus: [
      'Principi, ciclo informativo e metodologia operativa dell’Open Source Intelligence (OSINT)',
      'Tecniche e strumenti essenziali per raccogliere e correlare fonti aperte online',
      'Sicurezza operativa e anonimato durante le attività di ricerca e investigazione digitale',
      'Applicazioni concrete dell’OSINT per SOC Analyst, Threat Intelligence ed Ethical Hacking',
    ],
    learningObjectives: [
      'Impostare un flusso metodico di raccolta e analisi delle fonti aperte (OSINT)',
      'Condurre ricerche investigative online in modo efficace tutelando la sicurezza operativa',
      'Applicare tecniche OSINT a supporto di Threat Intelligence, SOC e attività di ricognizione',
    ],
    targetAudience: [
      'Aspiranti SOC Analyst, Threat Intelligence Analyst, Ethical Hacker e IT Specialist',
      'Chiunque voglia imparare le basi pratiche delle investigazioni online con tecniche OSINT in italiano',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-osint-dark-web'],
    tags: ['OSINT', 'Open Source Intelligence', 'Threat Intelligence', 'Investigazioni Digitali', 'Anonimato'],
    badges: ['Consigliato', 'Nuovo'],
    isRecommended: true,
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),

  makeUdemyCourse({
    id: 'course-udemy-64',
    title: 'Come difenderti dal phishing e dalle truffe online',
    slug: 'come-difenderti-dal-phishing-e-dalle-truffe-online',
    originalUrl: 'https://www.udemy.com/course/come-difenderti-dal-phishing-e-dalle-truffe-online/',
    affiliateUrl: 'https://trk.udemy.com/k4YR73',
    imageUrl: 'https://img-c.udemycdn.com/course/750x422/4649886_6dd2_2.jpg',
    originalDescription:
      'Corso pratico in italiano di quasi 5 ore tenuto da Andrea Marucci per riconoscere email di phishing, siti clone e falsi e-commerce truffaldini e navigare al sicuro.',
    rewrittenDescription:
      'Le truffe online e le email di phishing sono diventate così convincenti da ingannare anche utenti esperti, mettendo a rischio conti bancari, password e dati aziendali. In quasi 5 ore di esempi chiari e spiegazioni alla portata di tutti, Andrea Marucci ti insegna a smascherare a colpo d’occhio un’email di phishing, distinguere un sito truffaldino da uno autentico e riconoscere i falsi e-commerce prima di inserire la carta di credito. Una guida concreta per navigare, fare acquisti e gestire la posta con vera serenità.',
    duration: '4h 53m',
    durationHours: 4.9,
    level: 'Base',
    instructor: 'Andrea Marucci',
    certificate: true,
    syllabus: [
      'Anatomia di un’email di phishing: mittenti falsificati, link nascosti, allegati e leve psicologiche',
      'Come verificare domini, certificati e dettagli per distinguere siti clonati da pagine autentiche',
      'Riconoscere siti e-commerce truffaldini e proteggere pagamenti e dati bancari online',
      'Abitudini pratiche per usare email, home banking e internet in totale sicurezza',
    ],
    learningObjectives: [
      'Valutare con sicurezza se un’email ricevuta è autentica o un tentativo di phishing',
      'Smontare i segnali nascosti di siti di phishing e falsi negozi online prima di inserire dati sensibili',
      'Navigare, acquistare online e gestire i propri account con un metodo chiaro di autodifesa digitale',
    ],
    targetAudience: [
      'Utenti di ogni livello, freelance e famiglie che vogliono proteggersi concretamente dalle truffe online',
      'Dipendenti, professionisti e piccole imprese che desiderano ridurre il rischio di phishing quotidiano',
    ],
    categoryIds: ['cat-cybersecurity-osint'],
    subcategoryIds: ['sub-cybersecurity-base'],
    tags: ['Phishing', 'Truffe Online', 'Sicurezza Email', 'Autodifesa Digitale', 'Cybersecurity'],
    badges: ['Nuovo'],
    createdAt: '2026-12-04T10:30:00.000Z',
    updatedAt: '2026-12-04T10:30:00.000Z',
  }),
];
