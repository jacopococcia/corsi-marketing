import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isForbiddenObjectKey,
  isPrivateOrReservedIp,
  isSafeImageUrl,
  sanitizeOriginHeader,
} from './serverSecurity';

test('isPrivateOrReservedIp blocks loopback, private, cloud metadata, and IPv4-mapped IPv6 addresses', () => {
  const blocked = [
    '127.0.0.1',
    '10.0.0.1',
    '172.16.5.4',
    '192.168.1.10',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '224.0.0.1',
    '::1',
    '::',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    '::ffff:127.0.0.1',
    '::ffff:169.254.169.254',
    '::ffff:10.0.0.5',
    '::ffff:7f00:1',
    '::ffff:a9fe:a9fe',
    'not-an-ip',
  ];
  for (const ip of blocked) {
    assert.equal(isPrivateOrReservedIp(ip), true, `Expected ${ip} to be blocked`);
  }

  const allowed = ['8.8.8.8', '1.1.1.1', '34.117.59.81', '2606:4700:4700::1111'];
  for (const ip of allowed) {
    assert.equal(isPrivateOrReservedIp(ip), false, `Expected public IP ${ip} to be allowed`);
  }
});

test('sanitizeOriginHeader rejects header injection payloads and accepts valid hosts', () => {
  const fallback = 'http://localhost:3000';
  assert.equal(
    sanitizeOriginHeader('https', 'corsidigitalmarketing.com', fallback),
    'https://corsidigitalmarketing.com'
  );
  assert.equal(
    sanitizeOriginHeader('http', 'localhost:3000', fallback),
    'http://localhost:3000'
  );
  assert.equal(
    sanitizeOriginHeader('javascript', 'evil.com', fallback),
    'http://evil.com'
  );
  assert.equal(
    sanitizeOriginHeader('https', 'evil.com/path" onclick="alert(1)', fallback),
    fallback
  );
  assert.equal(
    sanitizeOriginHeader('https', 'evil.com\r\nX-Injected: 1', fallback),
    fallback
  );
  assert.equal(
    sanitizeOriginHeader('https', 'user@evil.com', fallback),
    fallback
  );
  assert.equal(
    sanitizeOriginHeader('https', 'example.com:99999', fallback),
    fallback
  );
});

test('isForbiddenObjectKey blocks prototype pollution and Object.prototype keys', () => {
  assert.equal(isForbiddenObjectKey('__proto__'), true);
  assert.equal(isForbiddenObjectKey('constructor'), true);
  assert.equal(isForbiddenObjectKey('prototype'), true);
  assert.equal(isForbiddenObjectKey('toString'), true);
  assert.equal(isForbiddenObjectKey('valueOf'), true);
  assert.equal(isForbiddenObjectKey('seo'), false);
  assert.equal(isForbiddenObjectKey('google ads'), false);
});

test('isSafeImageUrl allows HTTPS and local assets while blocking unsafe schemes and path traversal', () => {
  assert.equal(isSafeImageUrl(''), true);
  assert.equal(isSafeImageUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafeImageUrl('https://m.media-amazon.com/images/I/test.jpg'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeImageUrl('http://insecure.example.com/a.jpg'), false);
  assert.equal(isSafeImageUrl('/src/assets/../../etc/passwd'), false);
});
