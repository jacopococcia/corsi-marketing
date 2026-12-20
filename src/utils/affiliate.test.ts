import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAmazonAffiliateUrl,
  buildCourseAffiliateUrl,
  getSafeVideoEmbedUrl,
  getSafeVideoMedia,
  isSafeExternalHref,
} from './affiliate';

test('Corsi.it affiliate URL appends ap_id=123147 to specific course path', () => {
  const res = buildCourseAffiliateUrl('https://www.corsi.it/corso/seo-avanzato/', 'corsi-it');
  assert.equal(res.valid, true);
  assert.equal(res.originalUrl, 'https://www.corsi.it/corso/seo-avanzato/');
  assert.equal(res.affiliateUrl, 'https://www.corsi.it/corso/seo-avanzato/?ap_id=123147');
});

test('Corsi.it preserves existing query params using & without duplicating ap_id', () => {
  const res = buildCourseAffiliateUrl(
    'https://www.corsi.it/corso/seo-avanzato/?utm_medium=catalog&ap_id=999999',
    'corsi-it'
  );
  assert.equal(res.valid, true);
  assert.equal(res.originalUrl, 'https://www.corsi.it/corso/seo-avanzato/?utm_medium=catalog');
  assert.equal(
    res.affiliateUrl,
    'https://www.corsi.it/corso/seo-avanzato/?utm_medium=catalog&ap_id=123147'
  );
  assert.equal((res.affiliateUrl ?? '').split('?').length, 2);
});

test('Lezione Online affiliate URL appends ref=2593497 to specific course path', () => {
  const res = buildCourseAffiliateUrl(
    'https://www.lezione-online.it/corso/social-media-manager/',
    'lezione-online'
  );
  assert.equal(res.valid, true);
  assert.equal(res.originalUrl, 'https://www.lezione-online.it/corso/social-media-manager/');
  assert.equal(
    res.affiliateUrl,
    'https://www.lezione-online.it/corso/social-media-manager/?ref=2593497'
  );
});

test('Udemy preserves pre-tagged trk.udemy.com affiliate URL verbatim without appending any tag', () => {
  const res = buildCourseAffiliateUrl(
    'https://www.udemy.com/course/web-marketing-40-il-corso-completo-di-digital-marketing/',
    'udemy',
    'https://trk.udemy.com/2RvjkG'
  );
  assert.equal(res.valid, true);
  assert.equal(
    res.originalUrl,
    'https://www.udemy.com/course/web-marketing-40-il-corso-completo-di-digital-marketing/'
  );
  assert.equal(res.affiliateUrl, 'https://trk.udemy.com/2RvjkG');
  assert.equal(res.affiliateUrl?.includes('?'), false);
});

test('TryHackMe preserves pre-tagged tryhackme.sjv.io affiliate URL verbatim without appending any tag', () => {
  const res = buildCourseAffiliateUrl(
    'https://tryhackme.com/',
    'tryhackme',
    'https://tryhackme.sjv.io/WOMVAX'
  );
  assert.equal(res.valid, true);
  assert.equal(res.originalUrl, 'https://tryhackme.com/');
  assert.equal(res.affiliateUrl, 'https://tryhackme.sjv.io/WOMVAX');

  const bareTracker = buildCourseAffiliateUrl('https://tryhackme.com/', 'tryhackme', 'https://tryhackme.sjv.io/');
  assert.equal(bareTracker.valid, false);
});

test('Digistore24 preserves pre-tagged checkout-ds24.com affiliate URL verbatim without appending any tag', () => {
  const res = buildCourseAffiliateUrl(
    'https://princelorenzi.co/ecommerce-ai',
    'digistore24',
    'https://www.checkout-ds24.com/redir/784235/close2me/'
  );
  assert.equal(res.valid, true);
  assert.equal(res.originalUrl, 'https://princelorenzi.co/ecommerce-ai');
  assert.equal(res.affiliateUrl, 'https://www.checkout-ds24.com/redir/784235/close2me/');

  const bareTracker = buildCourseAffiliateUrl(
    'https://princelorenzi.co/ecommerce-ai',
    'digistore24',
    'https://www.checkout-ds24.com/'
  );
  assert.equal(bareTracker.valid, false);

  const wrongHost = buildCourseAffiliateUrl(
    'https://example.com/course',
    'digistore24',
    'https://www.checkout-ds24.com/redir/784235/close2me/'
  );
  assert.equal(wrongHost.valid, false);
});

test('Rejects bare homepage URLs for all course providers', () => {
  const corsiHome = buildCourseAffiliateUrl('https://www.corsi.it/', 'corsi-it');
  const lezioneHome = buildCourseAffiliateUrl('https://www.lezione-online.it/', 'lezione-online');
  const udemyHome = buildCourseAffiliateUrl('https://www.udemy.com/', 'udemy', 'https://trk.udemy.com/');
  assert.equal(corsiHome.valid, false);
  assert.equal(corsiHome.affiliateUrl, null);
  assert.equal(lezioneHome.valid, false);
  assert.equal(lezioneHome.affiliateUrl, null);
  assert.equal(udemyHome.valid, false);
  assert.equal(udemyHome.affiliateUrl, null);
});

test('Rejects mismatched domains and unsafe protocols', () => {
  const wrongDomain = buildCourseAffiliateUrl('https://www.example.com/corso/seo/', 'corsi-it');
  const jsScheme = buildCourseAffiliateUrl('javascript:alert(1)', 'corsi-it');
  assert.equal(wrongDomain.valid, false);
  assert.equal(jsScheme.valid, false);
  assert.equal(isSafeExternalHref('javascript:alert(1)'), false);
  assert.equal(isSafeExternalHref('https://www.corsi.it/corso/seo/'), true);
});

test('Amazon Italia affiliate URL builds /dp/ASIN/?tag=280177-21 and rejects invalid ASIN', () => {
  const ok = buildAmazonAffiliateUrl('8820394057');
  assert.equal(ok.valid, true);
  assert.equal(ok.originalUrl, 'https://www.amazon.it/dp/8820394057/');
  assert.equal(ok.affiliateUrl, 'https://www.amazon.it/dp/8820394057/?tag=280177-21');

  const withQuery = buildAmazonAffiliateUrl(
    '8820394057',
    'https://www.amazon.it/dp/8820394057/?ref=sr_1_1&tag=old-21'
  );
  assert.equal(withQuery.valid, true);
  assert.equal(
    withQuery.affiliateUrl,
    'https://www.amazon.it/dp/8820394057/?ref=sr_1_1&tag=280177-21'
  );

  const badAsin = buildAmazonAffiliateUrl('INVALID');
  assert.equal(badAsin.valid, false);
});

test('Safe video embed validator only allows YouTube/Vimeo HTTPS URLs', () => {
  assert.equal(
    getSafeVideoEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(getSafeVideoEmbedUrl('javascript:alert(1)'), null);
  assert.equal(getSafeVideoEmbedUrl('https://evil.example/embed/123'), null);
});

test('Safe video media helper recognizes preview API endpoints, YouTube embeds, and rejects untrusted URLs', () => {
  assert.deepEqual(getSafeVideoMedia('/api/courses/seo-principianti/preview-video'), {
    kind: 'api-preview',
    endpoint: '/api/courses/seo-principianti/preview-video',
  });
  assert.deepEqual(getSafeVideoMedia('https://youtu.be/dQw4w9WgXcQ'), {
    kind: 'iframe',
    src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
  });
  assert.equal(getSafeVideoMedia('/api/courses/../etc/passwd/preview-video'), null);
  assert.equal(getSafeVideoMedia('https://evil.example/video.mp4'), null);
});

