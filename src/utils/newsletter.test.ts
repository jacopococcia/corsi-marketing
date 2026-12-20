import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_BOOKS, SEED_CATEGORIES, SEED_COURSES } from '../data/seedCatalog';
import {
  buildMonthlyDigestEmail,
  buildSubscribersCsv,
  buildSubscriptionAlertEmail,
  isMonthlyDigestDue,
  normalizeSubscriberEmail,
  selectRecentNewsletterItems,
} from './newsletter';

const ORIGIN = 'https://corsidigitalmarketing.com';

test('normalizeSubscriberEmail trims, lowercases, and rejects malformed or header-injection inputs', () => {
  assert.equal(normalizeSubscriberEmail('  Mario.Rossi@Example.IT '), 'mario.rossi@example.it');
  assert.equal(normalizeSubscriberEmail('invalid-email'), null);
  assert.equal(normalizeSubscriberEmail('user@test.it\r\nBcc: evil@evil.com'), null);
  assert.equal(normalizeSubscriberEmail(''), null);
});

test('selectRecentNewsletterItems selects ONLY courses/books added in the last 14 days and skips when empty', () => {
  const now = Date.parse('2026-12-20T12:00:00.000Z');
  const staleCourses = SEED_COURSES.map((c) => ({ ...c, createdAt: '2026-11-27T10:00:00.000Z' }));
  const staleBooks = SEED_BOOKS.map((b) => ({ ...b, createdAt: '2026-11-27T10:00:00.000Z' }));

  // All baseline items are from 2026-11-27 (> 14 days before 2026-12-20) -> MUST NOT SEND
  const noneRecent = selectRecentNewsletterItems(staleCourses, staleBooks, SEED_CATEGORIES, ORIGIN, {
    nowMs: now,
    windowDays: 14,
  });
  assert.equal(noneRecent.shouldSend, false);
  assert.equal(noneRecent.items.length, 0);

  // Add 1 fresh course from 5 days ago and 1 fresh book from 10 days ago -> MUST SEND ONLY THOSE 2
  const freshCourse = {
    ...staleCourses[0],
    id: 'fresh-course-1',
    title: 'Nuovo Corso GA4 Operativo',
    slug: 'nuovo-corso-ga4-operativo',
    createdAt: '2026-12-15T10:00:00.000Z',
    isActive: true,
    isDemo: false,
  };
  const freshBook = {
    ...staleBooks[0],
    id: 'fresh-book-1',
    title: 'Nuovo Manuale GEO 2027',
    slug: 'nuovo-manuale-geo-2027',
    createdAt: '2026-12-10T10:00:00.000Z',
    isActive: true,
    isDemo: false,
  };

  const withFresh = selectRecentNewsletterItems(
    [...staleCourses, freshCourse],
    [...staleBooks, freshBook],
    SEED_CATEGORIES,
    ORIGIN,
    { nowMs: now, windowDays: 14 }
  );
  assert.equal(withFresh.shouldSend, true);
  assert.equal(withFresh.items.length, 2);
  assert.equal(withFresh.coursesCount, 1);
  assert.equal(withFresh.booksCount, 1);
  assert.equal(withFresh.items[0].title, 'Nuovo Corso GA4 Operativo');
  assert.ok(withFresh.items[0].url.startsWith(`${ORIGIN}/corsi/`));
  assert.ok(withFresh.items[1].url.startsWith(`${ORIGIN}/guide-e-manuali#`));
});

test('buildSubscriptionAlertEmail and buildMonthlyDigestEmail use exact requested subjects and escape HTML', () => {
  const alert = buildSubscriptionAlertEmail({
    subscriberEmail: 'utente@esempio.it',
    subscribedAt: '2026-12-15T09:00:00.000Z',
    totalActiveSubscribers: 5,
    siteOrigin: ORIGIN,
  });
  assert.equal(alert.subject, 'Iscrizione newsletter Corsi Digital Marketing');
  assert.ok(alert.text.includes('utente@esempio.it'));
  assert.ok(alert.html.includes('utente@esempio.it'));

  const digest = buildMonthlyDigestEmail({
    items: [
      {
        id: 'c1',
        kind: 'course',
        title: 'Corso SEO <script>alert(1)</script>',
        shortDescription: 'Impara le basi operative della SEO moderna.',
        url: `${ORIGIN}/corsi/seo/corso-seo`,
        sourceLabel: 'Corsi.it',
        createdAt: '2026-12-14T10:00:00.000Z',
      },
    ],
    siteOrigin: ORIGIN,
    unsubscribeUrl: `${ORIGIN}/api/newsletter/unsubscribe?token=abc`,
  });
  assert.equal(digest.subject, 'Nuovi corsi disponibili per te!');
  assert.ok(digest.html.includes('&lt;script&gt;'));
  assert.ok(!digest.html.includes('<script>alert(1)</script>'));
  assert.ok(digest.html.includes(`${ORIGIN}/corsi/seo/corso-seo`));
  assert.ok(digest.html.includes('Disiscriviti'));
  assert.ok(digest.text.includes('disiscriverti'));
});

test('isMonthlyDigestDue enforces monthly 30-day cadence and buildSubscribersCsv neutralizes formula cells', () => {
  const config = { enabled: true, intervalDays: 30, windowDays: 14 };
  const lastRun = '2026-11-01T10:00:00.000Z';
  assert.equal(isMonthlyDigestDue(config, lastRun, Date.parse('2026-11-20T10:00:00.000Z')), false);
  assert.equal(isMonthlyDigestDue(config, lastRun, Date.parse('2026-12-02T10:00:00.000Z')), true);
  assert.equal(isMonthlyDigestDue({ ...config, enabled: false }, lastRun, Date.parse('2026-12-02T10:00:00.000Z')), false);

  const csv = buildSubscribersCsv([
    {
      id: '1',
      email: '=CMD()@test.it',
      status: 'active',
      subscribedAt: '2026-11-28T10:00:00.000Z',
      unsubscribedAt: null,
      lastDigestSentAt: null,
      consentVersion: '2026-11',
      sourcePath: '/',
    },
  ]);
  assert.ok(csv.includes(`"'=CMD()@test.it"`));
});
