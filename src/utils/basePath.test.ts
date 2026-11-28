import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPublicSiteOrigin,
  getRouterBasename,
  isStaticHostingBuild,
  normalizeBaseUrl,
  resolvePublicAssetUrl,
} from './basePath';

test('normalizeBaseUrl handles root and subpath forms cleanly', () => {
  assert.equal(normalizeBaseUrl('/'), '/');
  assert.equal(normalizeBaseUrl(''), '/');
  assert.equal(normalizeBaseUrl('/corsi-marketing'), '/corsi-marketing/');
  assert.equal(normalizeBaseUrl('corsi-marketing/'), '/corsi-marketing/');
  assert.equal(normalizeBaseUrl('/corsi-marketing/'), '/corsi-marketing/');
});

test('getRouterBasename strips trailing slash for subpath deployments', () => {
  assert.equal(getRouterBasename('/'), '/');
  assert.equal(getRouterBasename('/corsi-marketing/'), '/corsi-marketing');
});

test('resolvePublicAssetUrl prefixes local paths under subpath without touching external URLs', () => {
  assert.equal(
    resolvePublicAssetUrl('/src/assets/images/hero.jpg', '/corsi-marketing/'),
    '/corsi-marketing/src/assets/images/hero.jpg'
  );
  assert.equal(
    resolvePublicAssetUrl('/src/assets/images/hero.jpg', '/'),
    '/src/assets/images/hero.jpg'
  );
  assert.equal(
    resolvePublicAssetUrl('https://img-c.udemycdn.com/course/750x422/123.jpg', '/corsi-marketing/'),
    'https://img-c.udemycdn.com/course/750x422/123.jpg'
  );
  assert.equal(
    resolvePublicAssetUrl('/corsi-marketing/catalog.json', '/corsi-marketing/'),
    '/corsi-marketing/catalog.json'
  );
});

test('getPublicSiteOrigin appends router basename cleanly', () => {
  assert.equal(
    getPublicSiteOrigin('https://jacopococcia.github.io', '/corsi-marketing/'),
    'https://jacopococcia.github.io/corsi-marketing'
  );
  assert.equal(getPublicSiteOrigin('http://localhost:3000', '/'), 'http://localhost:3000');
  assert.equal(getPublicSiteOrigin('https://corsidigitalmarketing.com', '/'), 'https://corsidigitalmarketing.com');
});

test('isStaticHostingBuild detects both custom-domain static builds and subpath builds', () => {
  assert.equal(isStaticHostingBuild('true', '/'), true);
  assert.equal(isStaticHostingBuild('false', '/corsi-marketing/'), true);
  assert.equal(isStaticHostingBuild('false', '/'), false);
});
