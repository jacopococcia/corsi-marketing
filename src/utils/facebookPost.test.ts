import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_CATEGORIES, SEED_COURSES } from '../data/seedCatalog';
import {
  buildFacebookPostCopy,
  EMPTY_FACEBOOK_HISTORY,
  pickRandomCourseForFacebook,
  recordPublishedFacebookCourse,
  type FacebookPostHistory,
} from './facebookPost';

test('pickRandomCourseForFacebook skips inactive and recently posted courses and rotates categories', () => {
  const activeCourses = SEED_COURSES.filter((c) => c.isActive);
  assert.ok(activeCourses.length > 10);

  const first = activeCourses[0];
  const history: FacebookPostHistory = {
    recentCourseIds: [first.id],
    lastCategoryId: first.categoryIds[0] ?? null,
    posts: [],
  };

  const picked = pickRandomCourseForFacebook(activeCourses, history, () => 0);
  assert.ok(picked);
  assert.notEqual(picked.id, first.id);
  assert.notEqual(picked.categoryIds[0], first.categoryIds[0]);
});

test('pickRandomCourseForFacebook resets rotation cleanly once every active course has been published', () => {
  const subset = SEED_COURSES.slice(0, 3).map((c) => ({ ...c, isActive: true }));
  const history: FacebookPostHistory = {
    recentCourseIds: subset.map((c) => c.id),
    lastCategoryId: subset[0].categoryIds[0] ?? null,
    posts: [],
  };

  const picked = pickRandomCourseForFacebook(subset, history, () => 0);
  assert.ok(picked);
  assert.notEqual(picked.id, subset[0].id, 'Should still avoid repeating the immediately last course');
});

test('buildFacebookPostCopy creates concise, persuasive Italian copy with canonical course link and hashtags', () => {
  const course = SEED_COURSES.find((c) => c.categoryIds.includes('cat-cybersecurity-osint')) ?? SEED_COURSES[0];
  const post = buildFacebookPostCopy(course, SEED_CATEGORIES, 'https://corsidigitalmarketing.com', 0);

  assert.ok(post.headline.includes(course.title));
  assert.ok(post.summary.length >= 60 && post.summary.length <= 240);
  assert.ok(post.message.length >= 160 && post.message.length <= 750);
  assert.ok(post.link.startsWith('https://corsidigitalmarketing.com/corsi/'));
  assert.ok(post.link.endsWith(`/${course.slug}`));
  assert.ok(post.message.includes(post.link));
  assert.ok(post.hashtags.length >= 2 && post.hashtags.length <= 4);
  for (const tag of post.hashtags) {
    assert.match(tag, /^#[A-Za-z0-9]+$/);
  }
});

test('recordPublishedFacebookCourse prepends latest course and keeps history bounded', () => {
  const next = recordPublishedFacebookCourse(
    EMPTY_FACEBOOK_HISTORY,
    {
      courseId: 'c-1',
      courseSlug: 'corso-1',
      categoryId: 'cat-seo',
      publishedAt: '2026-12-09T09:00:00.000Z',
      facebookPostId: '12345_67890',
    },
    2
  );
  assert.deepEqual(next.recentCourseIds, ['c-1']);
  assert.equal(next.lastCategoryId, 'cat-seo');
  assert.equal(next.posts.length, 1);

  const after3 = recordPublishedFacebookCourse(
    recordPublishedFacebookCourse(
      next,
      { courseId: 'c-2', courseSlug: 'corso-2', categoryId: 'cat-ai', publishedAt: '2026-12-11T09:00:00.000Z' },
      2
    ),
    { courseId: 'c-3', courseSlug: 'corso-3', categoryId: 'cat-seo', publishedAt: '2026-12-14T09:00:00.000Z' },
    2
  );
  assert.deepEqual(after3.recentCourseIds, ['c-3', 'c-2']);
  assert.equal(after3.posts.length, 3);
});
