export const SITE_CONFIG = {
  name: 'Corsi Digital Marketing online',
  claim: 'Trova il corso giusto per far crescere le tue competenze digitali.',
  heroHeadline: 'Impara il digital marketing con i corsi più interessanti online.',
  heroSubtitle:
    'Confronta corsi di marketing digitale online su SEO, social media, advertising, AI, email marketing e personal branding in un unico portale editoriale indipendente.',
  metaTitle: 'Corsi di Marketing Digitale e Digital Marketing Online',
  metaDescription:
    'Confronta i migliori corsi di marketing digitale online in italiano: SEO, social media, Google Ads, Meta Ads, AI, copywriting e manuali selezionati.',
  language: 'it',
  locale: 'it_IT',
  contactForm: {
    endpoint: 'https://formsubmit.co/ajax/close2me@tiscali.it',
    subject: 'Contatti da "Corsidigitalmarketing.com"',
  },
  newsletter: {
    alertEndpoint: 'https://formsubmit.co/ajax/close2me@tiscali.it',
    alertRecipient: 'close2me@tiscali.it',
    alertSubject: 'Iscrizione newsletter Corsi Digital Marketing',
    digestSubject: 'Nuovi corsi disponibili per te!',
    digestIntervalDays: 30,
    recencyWindowDays: 14,
  },
  location: 'Italia',
  colors: {
    white: '#FFFFFF',
    sky: '#38BDF8',
    skyLight: '#E0F2FE',
    ink: '#0F172A',
    blue: '#0369A1',
    surface: '#F8FAFC',
    muted: '#64748B',
    border: '#E2E8F0',
    positive: '#16A34A',
  },
  whatsapp: {
    phone: '573159530496',
    defaultMessage: 'Ciao, vorrei maggiori informazioni su Corsi Digital Marketing online.',
  },
  social: {
    facebookUrl: 'https://www.facebook.com/corsidigitalmarketingonline',
    telegramUrl: 'https://t.me/corsidigitalmarketingonline',
  },
  affiliate: {
    corsiIt: {
      source: 'corsi-it' as const,
      name: 'Corsi.it',
      baseUrl: 'https://www.corsi.it/',
      paramKey: 'ap_id',
      paramValue: '123147',
      allowedHosts: ['www.corsi.it', 'corsi.it'],
    },
    lezioneOnline: {
      source: 'lezione-online' as const,
      name: 'Lezione Online',
      baseUrl: 'https://www.lezione-online.it/',
      paramKey: 'ref',
      paramValue: '2593497',
      allowedHosts: ['www.lezione-online.it', 'lezione-online.it'],
    },
    udemy: {
      source: 'udemy' as const,
      name: 'Udemy',
      baseUrl: 'https://www.udemy.com/',
      allowedHosts: ['trk.udemy.com', 'www.udemy.com', 'udemy.com'],
    },
    tryhackme: {
      source: 'tryhackme' as const,
      name: 'TryHackMe',
      baseUrl: 'https://tryhackme.com/',
      allowedHosts: ['tryhackme.sjv.io', 'www.tryhackme.com', 'tryhackme.com'],
    },
    digistore24: {
      source: 'digistore24' as const,
      name: 'Digistore24',
      baseUrl: 'https://www.checkout-ds24.com/',
      allowedHosts: ['www.checkout-ds24.com', 'checkout-ds24.com', 'princelorenzi.co', 'www.princelorenzi.co'],
    },
    amazonIt: {
      name: 'Amazon Italia',
      baseUrl: 'https://www.amazon.it/',
      paramKey: 'tag',
      paramValue: '280177-21',
      allowedHosts: ['www.amazon.it', 'amazon.it'],
      programUrl: 'https://programma-affiliazione.amazon.it/',
    },
  },
  disclosures: {
    general:
      'Questo portale può contenere link affiliati. Se acquisti un prodotto o accedi a un servizio tramite alcuni link presenti sul sito, potremmo ricevere una commissione, senza costi aggiuntivi per te.',
    courses:
      'Corsi Digital Marketing online è un aggregatore editoriale e comparativo: non vende direttamente corsi. I pulsanti di accesso rimandano alle piattaforme ufficiali tramite link affiliati. Prezzi, programmi e disponibilità devono sempre essere verificati sulla pagina originale.',
    amazon:
      'Alcuni link presenti in questa pagina sono link affiliati Amazon Italia. In qualità di Affiliato Amazon, questo portale riceve un guadagno dagli acquisti idonei, senza costi aggiuntivi per te. Prezzi e disponibilità dei libri possono cambiare nel tempo e vanno verificati direttamente su Amazon.it.',
    demoNotice:
      'Catalogo dimostrativo: le schede contrassegnate come "Esempio dimostrativo" illustrano struttura, filtri e link affiliati. Prima della pubblicazione effettiva, importa solo schede verificate dalle fonti autorizzate.',
  },
} as const;
