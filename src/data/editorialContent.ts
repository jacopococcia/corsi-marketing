import type { EditorialArticle, GlossaryTerm } from '../types/models';

export const EDITORIAL_ARTICLES: EditorialArticle[] = [
  {
    id: 'art-01',
    slug: 'percorso-principianti-digital-marketing',
    title: 'Percorso consigliato per iniziare nel digital marketing da zero',
    type: 'Percorso principianti',
    summary:
      'Una sequenza ordinata in 4 fasi per costruire basi solide tra strategia, SEO, contenuti e misurazione, evitando di disperdere tempo e budget.',
    readingMinutes: 6,
    publishedAt: '2026-11-18',
    categorySlug: 'digital-marketing',
    sections: [
      {
        heading: '1. Parti dalla visione d’insieme, non dal singolo strumento',
        body: 'Prima di aprire un account pubblicitario o studiare un software specifico, conviene chiarire come si collegano posizionamento, pubblico, canali di acquisizione e conversione. Un corso introduttivo di strategia digitale aiuta a leggere con senso critico tutto ciò che studierai dopo.',
      },
      {
        heading: '2. Scegli una prima competenza verticale',
        body: 'Dopo le basi, concentrati su un pilastro concreto come SEO base, Social Media Management o Copywriting. Imparare bene un ambito operativo permette di costruire casi pratici reali prima di ampliare il raggio d’azione.',
      },
      {
        heading: '3. Affianca subito la misurazione',
        body: 'Comprendere i numeri essenziali (traffico organico, tasso di clic, conversioni, disiscrizioni) distingue chi esegue attività ripetitive da chi sa valutare se una strategia sta funzionando.',
      },
    ],
  },
  {
    id: 'art-02',
    slug: 'percorso-professionisti-specializzazione-dati-adv',
    title: 'Percorso per professionisti: da operativo a specialista orientato ai dati',
    type: 'Percorso professionisti',
    summary:
      'Come integrare SEO tecnica, Google Ads, Google Analytics 4 e ottimizzazione delle conversioni per gestire progetti complessi.',
    readingMinutes: 7,
    publishedAt: '2026-11-20',
    categorySlug: 'analytics-misurazione',
    sections: [
      {
        heading: '1. Consolida il tracciamento e la qualità del dato',
        body: 'Senza un piano di misurazione pulito in Google Analytics 4 e Tag Manager, l’ottimizzazione delle campagne rischia di basarsi su segnali incompleti. Dedica il primo aggiornamento alla qualità degli eventi e al rispetto del consenso.',
      },
      {
        heading: '2. Approfondisci le leve ad alto impatto tecnico',
        body: 'Per chi lavora su e-commerce o portali editoriali, abbinare SEO tecnica, CRO e campagne Search ben segmentate consente di intervenire lungo l’intero funnel invece che su un singolo canale isolato.',
      },
    ],
  },
  {
    id: 'art-03',
    slug: 'come-valutare-programma-corso-online',
    title: 'Guida pratica: 5 segnali concreti per valutare il programma di un corso online',
    type: 'Guida pratica',
    summary:
      'Cosa controllare prima di iscriversi: data di aggiornamento, casi pratici, chiarezza sui prerequisiti, formato delle lezioni e trasparenza sull’attestato.',
    readingMinutes: 5,
    publishedAt: '2026-11-22',
    categorySlug: 'digital-marketing',
    sections: [
      {
        heading: 'Verifica la data di aggiornamento del programma',
        body: 'Nel digital marketing interfacce come Google Ads, Meta Business Manager e GA4 cambiano frequentemente. Controlla sempre sulla pagina ufficiale quando i moduli sono stati rivisti l’ultima volta.',
      },
      {
        heading: 'Diffida delle promesse di guadagni garantiti',
        body: 'Un buon corso spiega chiaramente cosa imparerai, quali prerequisiti servono e quali esercitazioni svolgerai. Non garantisce risultati economici automatici, perché l’esito dipende dall’applicazione pratica e dal contesto di mercato.',
      },
    ],
  },
  {
    id: 'art-04',
    slug: 'confronto-video-on-demand-vs-lezioni-live',
    title: 'Confronto tra formati: meglio un corso video on-demand o live online?',
    type: 'Confronto',
    summary:
      'Pro, limiti e criteri pratici per scegliere tra flessibilità asincrona, confronto in diretta e percorsi misti in base al tuo tempo settimanale.',
    readingMinutes: 4,
    publishedAt: '2026-11-24',
    categorySlug: 'soft-skill-digitali',
    sections: [
      {
        heading: 'Quando scegliere il video on-demand',
        body: 'È la scelta più lineare se lavori full-time, preferisci rivedere i passaggi tecnici al tuo ritmo o desideri consultare singole lezioni mentre lavori su un progetto reale.',
      },
      {
        heading: 'Quando preferire il formato live o misto',
        body: 'Le sessioni dal vivo aiutano a mantenere un calendario regolare e permettono di porre domande sul proprio caso specifico, a patto di verificare in anticipo gli orari e la disponibilità delle registrazioni.',
      },
    ],
  },
];

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  { id: 'gl-01', term: 'SEO (Search Engine Optimization)', category: 'SEO', definition: 'Insieme di attività tecniche, strutturali ed editoriali finalizzate a migliorare la visibilità organica di un sito sui motori di ricerca.' },
  { id: 'gl-02', term: 'SEM (Search Engine Marketing)', category: 'Advertising', definition: 'Attività di marketing sui motori di ricerca, spesso associata alle campagne sponsorizzate pay-per-click come Google Ads.' },
  { id: 'gl-03', term: 'Keyword Research', category: 'SEO', definition: 'Processo di analisi delle query cercate dagli utenti per comprendere intenti, volumi e priorità editoriali o pubblicitarie.' },
  { id: 'gl-04', term: 'CTR (Click-Through Rate)', category: 'Analytics', definition: 'Rapporto percentuale tra il numero di clic ricevuti da un link o annuncio e il numero di visualizzazioni (impressioni).' },
  { id: 'gl-05', term: 'CRO (Conversion Rate Optimization)', category: 'E-commerce', definition: 'Metodo strutturato per migliorare la percentuale di visitatori che completano un’azione desiderata, attraverso analisi dei dati e test.' },
  { id: 'gl-06', term: 'Funnel Marketing', category: 'Strategia', definition: 'Modello che descrive le fasi attraversate da un utente dalla scoperta iniziale alla valutazione, fino alla conversione e fidelizzazione.' },
  { id: 'gl-07', term: 'Lead Generation', category: 'Email marketing', definition: 'Insieme di tecniche utilizzate per raccogliere contatti interessati a un prodotto o servizio in modo trasparente e consensuale.' },
  { id: 'gl-08', term: 'Remarketing', category: 'Advertising', definition: 'Attività pubblicitaria rivolta a utenti che hanno già interagito con un sito web, una pagina specifica o un profilo social.' },
  { id: 'gl-09', term: 'Core Web Vitals', category: 'SEO', definition: 'Metriche definite da Google (LCP, INP, CLS) per misurare velocità di caricamento, reattività e stabilità visiva di una pagina.' },
  { id: 'gl-10', term: 'Canonical URL', category: 'SEO', definition: 'Tag HTML che indica ai motori di ricerca l’indirizzo principale di una pagina per evitare duplicazioni di contenuti.' },
  { id: 'gl-11', term: 'Deliverability', category: 'Email marketing', definition: 'Capacità delle email inviate di raggiungere effettivamente la casella di posta principale del destinatario senza finire nello spam.' },
  { id: 'gl-12', term: 'Customer Journey', category: 'Strategia', definition: 'Mappa completa dei punti di contatto online e offline attraverso cui una persona entra in relazione con un brand.' },
  { id: 'gl-13', term: 'Landing Page', category: 'Copywriting', definition: 'Pagina web progettata attorno a un obiettivo specifico e chiaro, costruita per accompagnare il visitatore verso una singola azione.' },
  { id: 'gl-14', term: 'Schema.org (JSON-LD)', category: 'SEO', definition: 'Vocabolario standardizzato di dati strutturati che aiuta i motori di ricerca a interpretare entità come corsi, libri e breadcrumb.' },
  { id: 'gl-15', term: 'Marketing Automation', category: 'Automation', definition: 'Uso di regole e flussi automatici per inviare comunicazioni o aggiornare contatti in base a comportamenti ed eventi definiti.' },
  { id: 'gl-16', term: 'KPI (Key Performance Indicator)', category: 'Analytics', definition: 'Indicatore quantitativo scelto per verificare in modo oggettivo l’avanzamento rispetto a un obiettivo di business o comunicazione.' },
  { id: 'gl-17', term: 'GEO (Generative Engine Optimization)', category: 'SEO', definition: 'Insieme di pratiche editoriali, entitarie e tecniche (dati strutturati, fonti verificabili, llms.txt) per rendere un sito comprensibile e citabile dai motori generativi AI.' },
  { id: 'gl-18', term: 'AEO (Answer Engine Optimization)', category: 'SEO', definition: 'Ottimizzazione di contenuti e markup semantici (FAQPage, HowTo, risposte concise e fattuali) affinché i motori di risposta estraggano spiegazioni dirette e accurate.' },
];

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface HowToStepEntry {
  num: string;
  title: string;
  detail: string;
}

export const HOW_TO_CHOOSE_STEPS: HowToStepEntry[] = [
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
      'Prima di completare l’iscrizione sulla piattaforma partner (Corsi.it, Lezione Online o Udemy), verifica prezzo aggiornato, eventuale attestato, data di revisione del programma e condizioni di accesso.',
  },
];

export const HOME_FAQS: FaqEntry[] = [
  {
    question: 'Cos’è Corsi Digital Marketing online e come funziona?',
    answer:
      'Corsi Digital Marketing online è un portale editoriale e comparativo indipendente in lingua italiana dedicato alla formazione sul digital marketing e sulle competenze digitali. Ti permette di cercare, filtrare e confrontare corsi online (da Corsi.it, Lezione Online e Udemy) e manuali cartacei verificati su Amazon Italia in un unico catalogo organizzato in 19 categorie.',
  },
  {
    question: 'Quali ambiti sono coperti nel catalogo?',
    answer:
      'Il catalogo copre 19 discipline operative: digital marketing strategico, SEO, SEM e Google Ads, Meta Ads e advertising, social media marketing e management, copywriting, content marketing, email marketing, personal branding, e-commerce, analytics e misurazione, marketing automation, creazione siti web, grafica e video, intelligenza artificiale applicata al marketing, soft skill digitali e Cybersecurity & OSINT.',
  },
  {
    question: 'Corsi Digital Marketing online vende direttamente i corsi o i libri?',
    answer:
      'No. Il portale non effettua vendita diretta e non richiede registrazione per confrontare le schede o salvare i preferiti. I pulsanti di accesso rimandano tramite link affiliati alle pagine ufficiali di Corsi.it, Lezione Online, Udemy e Amazon Italia, dove vanno sempre verificati prezzo aggiornato, programma completo e disponibilità.',
  },
  {
    question: 'Quali case editrici sono incluse nella sezione Guide e manuali?',
    answer:
      'La sezione Guide e manuali in italiano seleziona testi di riferimento sul digital marketing pubblicati dai principali editori tecnici e universitari italiani — tra cui Apogeo, Dario Flaccovio Editore, Hoepli, Tecniche Nuove, Maggioli Editore, Edizioni LSWR e Il Mulino — con schede redazionali approfondite e link diretto ad Amazon Italia.',
  },
  {
    question: 'Come verificare se un corso online rilascia un attestato di partecipazione?',
    answer:
      'In ogni scheda corso e nella tabella di confronto fino a 4 corsi indichiamo se l’attestato è previsto, insieme a livello, durata stimata, formato (on-demand, live o misto) e docente. Prima dell’iscrizione consigliamo sempre di confermare requisiti ed eventuale certificazione direttamente sulla piattaforma ufficiale del corso.',
  },
  {
    question: 'Quali sono i migliori corsi di marketing digitale online per iniziare da zero?',
    answer:
      'Per iniziare da zero nel marketing digitale conviene partire da un corso introduttivo di livello Base che spieghi strategia, canali organici e a pagamento, funnel e metriche principali, per poi scegliere una prima specializzazione operativa tra SEO, Social Media Marketing, Copywriting, Google Ads, Meta Ads o Intelligenza Artificiale applicata al marketing. Su Corsi Digital Marketing online puoi filtrare subito i percorsi per livello Base e confrontare programmi e durata.',
  },
  {
    question: 'Quanto dura e come scegliere un corso di marketing digitale online in italiano?',
    answer:
      'La durata dei corsi di marketing digitale online varia in genere da 2–5 ore per moduli verticali su un singolo strumento fino a 15–40+ ore per percorsi completi. Per scegliere bene confronta sempre il programma dettagliato, la data di aggiornamento su strumenti come GA4, Google Ads e Meta Ads, la modalità di fruizione (video on-demand o live) e il rapporto tra ore pratiche e obiettivi professionali.',
  },
];

export const HOW_TO_CHOOSE_FAQS: FaqEntry[] = [
  {
    question: 'Meglio iniziare da un corso generalista o da una competenza verticale?',
    answer:
      'Se parti da zero, un corso introduttivo di digital marketing ti aiuta a collegare posizionamento, canali e metriche. Se lavori già su un progetto concreto, conviene scegliere subito una disciplina prioritaria come SEO, Google Ads, Social Media o Copywriting per ottenere risultati applicabili rapidamente.',
  },
  {
    question: 'Qual è la differenza tra corsi video on-demand e corsi live online?',
    answer:
      'I corsi on-demand offrono la massima flessibilità per studiare al proprio ritmo e rivedere i passaggi tecnici quando serve. I percorsi live o misti aggiungono scadenze regolari e confronto diretto con il docente: la scelta dipende dal tempo settimanale disponibile e dal bisogno di supporto in tempo reale.',
  },
  {
    question: 'Come confrontare in modo oggettivo due o più corsi online?',
    answer:
      'Valuta almeno cinque parametri concreti: aderenza del programma ai tuoi obiettivi, livello di partenza richiesto, numero reale di ore e moduli, presenza di casi pratici e data di aggiornamento degli strumenti trattati (come GA4, Google Ads o Meta Business Manager).',
  },
];
