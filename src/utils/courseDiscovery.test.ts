import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTO_SYNC_ALLOWED_SOURCES,
  buildPersuasiveItalianDescription,
  computeNextWeeklyRun,
  DEFAULT_WEEKLY_SYNC_CONFIG,
  evaluateDigitalMarketingRelevance,
  extractCourseMetadataFromHtml,
  isWeeklySyncDue,
  sanitizeWeeklySyncSources,
} from './courseDiscovery';

test('accepts authentic digital marketing courses across SEO, ads, copywriting, growth, personal branding and social', () => {
  const cases = [
    {
      url: 'https://www.corsi.it/corso/lead-generation-il-corso-fondamentale',
      title: 'Lead generation: il corso fondamentale',
      expectedCat: 'cat-marketing-automation',
    },
    {
      url: 'https://www.corsi.it/corso/corso-seo-avanzato-strumenti-strategie',
      title: 'Corso SEO avanzato: strumenti e strategie',
      expectedCat: 'cat-seo',
    },
    {
      url: 'https://www.corsi.it/corso/corso-facebook-ads-guida-completa',
      title: 'Corso Facebook Ads: guida completa',
      expectedCat: 'cat-meta-ads',
    },
    {
      url: 'https://www.corsi.it/corso/corso-base-copywriting',
      title: 'Corso base di Copywriting',
      expectedCat: 'cat-copywriting',
    },
    {
      url: 'https://www.lezione-online.it/corso/master-in-social-media-marketing-da-zero-a-digital/',
      title: 'Master in Social Media Marketing da Zero a Digital',
      expectedCat: 'cat-social-media-marketing',
    },
    {
      url: 'https://www.corsi.it/corso/growth-hacking-strategie-acquisizione',
      title: 'Growth Hacking e strategie di acquisizione',
      expectedCat: 'cat-marketing-automation',
    },
    {
      url: 'https://www.lezione-online.it/corso/personal-branding-linkedin-b2b/',
      title: 'Personal Branding su LinkedIn',
      expectedCat: 'cat-personal-branding',
    },
  ];

  for (const c of cases) {
    const res = evaluateDigitalMarketingRelevance({ url: c.url, title: c.title });
    assert.equal(res.relevant, true, `Expected relevant for ${c.url}`);
    assert.ok(res.categoryIds.includes(c.expectedCat), `Expected ${c.expectedCat} in ${res.categoryIds}`);
    assert.equal(res.excludedReason, null);
  }
});

test('strictly rejects non-marketing courses and substring false positives like "sempre"', () => {
  const offTopic = [
    {
      url: 'https://www.corsi.it/corso/giovane-sempre-programma-guarire-corpo-fermare-linvecchiamento',
      title: 'Giovane per sempre: guarire il corpo',
    },
    {
      url: 'https://www.corsi.it/corso/luce-dentro-trovare-gioia-sempre',
      title: 'Trovare gioia sempre nella vita',
    },
    {
      url: 'https://www.corsi.it/corso/come-meditare-come-monaco-shaolin',
      title: 'Come meditare come un monaco Shaolin',
    },
    {
      url: 'https://www.lezione-online.it/corso/vendere-online-adempimenti-fiscali-e-amministrativi/',
      title: 'Vendere online: adempimenti fiscali e amministrativi',
    },
    {
      url: 'https://www.lezione-online.it/corso/corso-base-di-contabilita-e-bilancio/',
      title: 'Corso base di contabilità e bilancio',
    },
    {
      url: 'https://www.lezione-online.it/corso/marketing-e-ricerca-del-lavoro/',
      title: 'Marketing e ricerca del lavoro',
    },
    {
      url: 'https://www.corsi.it/corso/microsoft-word-versioni-2013-2016-corso-fondamentale',
      title: 'Microsoft Word: corso fondamentale',
    },
  ];

  for (const item of offTopic) {
    const res = evaluateDigitalMarketingRelevance(item);
    assert.equal(res.relevant, false, `Expected off-topic rejection for ${item.url}`);
    assert.ok(res.excludedReason);
  }
});

test('extracts structured metadata safely from Corsi.it HTML fixture', () => {
  const html = `
    <html>
      <head>
        <title>Lead generation: il corso fondamentale | Corsi.it</title>
        <meta name="description" content="Impara a generare contatti qualificati online con landing page e campagne mirate." />
        <meta property="og:image" content="https://storage.googleapis.com/corsi-splash-cdn/example/rect.jpg" />
        <script type="application/ld+json">
          {"@type":"Course","author":{"name":"Valerio Apolloni"},"offers":{"price":"67.00"},"aggregateRating":{"ratingValue":"4.8","reviewCount":"24"}}
        </script>
      </head>
      <body>
        <h1>Lead generation: il corso fondamentale</h1>
        <video id="course-player" data-src="https://storage.googleapis.com/signed-preview.mp4"></video>
        <p>Durata totale: 2h 15m</p>
        <h2>Come progettare una landing page che converte</h2>
      </body>
    </html>
  `;
  const extracted = extractCourseMetadataFromHtml(
    'corsi-it',
    'https://www.corsi.it/corso/lead-generation-il-corso-fondamentale',
    html
  );
  assert.ok(extracted);
  assert.equal(extracted.title, 'Lead generation: il corso fondamentale');
  assert.equal(extracted.imageUrl, 'https://storage.googleapis.com/corsi-splash-cdn/example/rect.jpg');
  assert.equal(extracted.hasCorsiPreviewPlayer, true);
  assert.equal(extracted.price, 67);
  assert.equal(extracted.instructor, 'Valerio Apolloni');
  assert.equal(extracted.rating, 4.8);
  assert.equal(extracted.reviewCount, 24);
  assert.equal(extracted.duration, '2h 15m');
  assert.equal(extracted.level, 'Base');
});

test('extracts metadata from Lezione Online HTML without unsafe video embeds', () => {
  const html = `
    <html>
      <head>
        <meta property="og:title" content="Master in Social Media Marketing - Lezione Online" />
        <meta property="og:description" content="Percorso pratico su strategia social e gestione profili aziendali." />
        <meta property="og:image" content="https://www.lezione-online.it/wp-content/uploads/master.jpg" />
      </head>
      <body>
        <iframe src="https://evil.example.com/payload"></iframe>
        <iframe src="https://player.vimeo.com/video/123456789"></iframe>
      </body>
    </html>
  `;
  const extracted = extractCourseMetadataFromHtml(
    'lezione-online',
    'https://www.lezione-online.it/corso/master-in-social-media-marketing/',
    html
  );
  assert.ok(extracted);
  assert.equal(extracted.title, 'Master in Social Media Marketing');
  assert.equal(extracted.embedVideoUrl, 'https://player.vimeo.com/video/123456789');
});

test('rejects login redirect pages and generic site OG placeholders', () => {
  const loginHtml = `
    <html>
      <head>
        <title>Login | Corsi.it</title>
        <meta property="og:image" content="https://www.corsi.it/images/corsi-og-image.png" />
      </head>
      <body><h1>Login</h1></body>
    </html>
  `;
  const extracted = extractCourseMetadataFromHtml(
    'corsi-it',
    'https://www.corsi.it/corso/gestisci-successo-la-tua-pagina-facebook',
    loginHtml
  );
  assert.equal(extracted, null);

  const rel = evaluateDigitalMarketingRelevance({
    url: 'https://www.corsi.it/corso/gestisci-successo-la-tua-pagina-facebook',
    title: 'Login',
    description: 'Accedi al tuo account',
  });
  assert.equal(rel.relevant, false);
});

test('buildPersuasiveItalianDescription produces grounded Italian summary', () => {
  const desc = buildPersuasiveItalianDescription({
    title: 'Lead generation: il corso fondamentale',
    originalDescription: 'Impara a generare contatti qualificati online con landing page, lead magnet e campagne mirate.',
    sourceName: 'Corsi.it',
    matchedTopics: ['Growth hacking e Funnel', 'Digital marketing'],
    instructor: 'Valerio Apolloni',
    duration: '2h 15m',
  });
  assert.ok(desc.includes('Valerio Apolloni'));
  assert.ok(desc.includes('Corsi.it'));
  assert.ok(desc.length > 120);
});

test('weekly schedule helpers compute 7-day cadence and due status accurately', () => {
  const lastRun = '2026-11-20T10:00:00.000Z';
  const nextRun = computeNextWeeklyRun(lastRun, 7);
  assert.equal(nextRun, '2026-11-27T10:00:00.000Z');

  assert.equal(
    isWeeklySyncDue(DEFAULT_WEEKLY_SYNC_CONFIG, lastRun, new Date('2026-11-26T23:59:59.000Z')),
    false
  );
  assert.equal(
    isWeeklySyncDue(DEFAULT_WEEKLY_SYNC_CONFIG, lastRun, new Date('2026-11-27T10:00:01.000Z')),
    true
  );
  assert.equal(
    isWeeklySyncDue({ ...DEFAULT_WEEKLY_SYNC_CONFIG, enabled: false }, lastRun, new Date('2026-12-10T00:00:00.000Z')),
    false
  );
});

test('weekly automated discovery strictly excludes Udemy and allows only Corsi.it and Lezione Online', () => {
  assert.deepEqual([...AUTO_SYNC_ALLOWED_SOURCES], ['corsi-it', 'lezione-online']);
  assert.deepEqual(sanitizeWeeklySyncSources(['udemy']), ['corsi-it', 'lezione-online']);
  assert.deepEqual(sanitizeWeeklySyncSources(['corsi-it', 'udemy']), ['corsi-it']);
  assert.deepEqual(sanitizeWeeklySyncSources(['udemy', 'lezione-online', 'udemy']), ['lezione-online']);
  assert.deepEqual(sanitizeWeeklySyncSources([]), ['corsi-it', 'lezione-online']);
});

test('accepts Cybersecurity, Dark Web, NIS2 and OSINT courses under cat-cybersecurity-osint', () => {
  const cases = [
    {
      url: 'https://www.corsi.it/corso/corso-di-cybersecurity-per-principianti',
      title: 'Corso di Cybersecurity per principianti',
    },
    {
      url: 'https://www.lezione-online.it/corso/il-dark-web-come-accedere-e-navigare-in-sicurezza/',
      title: 'Il Dark Web: come accedere e navigare in sicurezza',
    },
    {
      url: 'https://www.lezione-online.it/corso/corso-sulla-direttiva-nis-2-come-garantire-la-conformita-e-prevenire-problematiche/',
      title: 'Corso sulla Direttiva NIS 2: come garantire la conformità e prevenire problematiche',
    },
    {
      url: 'https://www.lezione-online.it/corso/tecniche-osint-investigazioni-digitali/',
      title: 'Tecniche OSINT e Open Source Intelligence',
    },
  ];

  for (const c of cases) {
    const res = evaluateDigitalMarketingRelevance(c);
    assert.equal(res.relevant, true, `Expected relevant for ${c.url}`);
    assert.ok(res.categoryIds.includes('cat-cybersecurity-osint'));
    assert.equal(res.excludedReason, null);
  }
});

