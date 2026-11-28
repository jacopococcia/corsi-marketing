import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Info, PlayCircle } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatEuroPrice, formatItalianDate } from '../utils/catalog';
import { buildCourseDetailJsonLdGraph, clampMetaDescription } from '../utils/seoEngine';
import { getPublicSiteOrigin, isStaticHostingBuild } from '../utils/basePath';
import { getSafeVideoMedia, isSafeExternalHref } from '../utils/affiliate';
import { SafeImage } from '../components/SafeImage';
import { CompareButton, CourseCard, FavoriteButton } from '../components/CourseCard';
import {
  AffiliateDisclosure,
  Breadcrumbs,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/PortalPrimitives';

export function CourseDetailPage() {
  const { slug } = useParams<{ slug: string; categorySlug?: string }>();
  const { courses, categories, loading, error, reloadCatalog, trackEvent } = usePortal();
  const [resolvedMp4Url, setResolvedMp4Url] = useState<string | null>(null);
  const [resolvedPosterUrl, setResolvedPosterUrl] = useState<string | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  const course = useMemo(() => courses.find((c) => c.slug === slug), [courses, slug]);
  const videoMedia = useMemo(() => getSafeVideoMedia(course?.videoUrl), [course?.videoUrl]);

  useEffect(() => {
    setResolvedMp4Url(null);
    setResolvedPosterUrl(null);
    setVideoFailed(false);

    if (!videoMedia) return;
    if (videoMedia.kind === 'mp4') {
      setResolvedMp4Url(videoMedia.src);
      return;
    }
    if (videoMedia.kind !== 'api-preview') return;
    if (isStaticHostingBuild()) {
      setVideoFailed(true);
      return;
    }

    const controller = new AbortController();
    fetch(videoMedia.endpoint, { signal: controller.signal })
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        return res.ok && ct.includes('application/json')
          ? res.json()
          : Promise.reject(new Error('Preview non disponibile'));
      })
      .then((data: { mp4Url?: string; posterUrl?: string }) => {
        if (data.mp4Url) {
          setResolvedMp4Url(data.mp4Url);
          if (data.posterUrl) setResolvedPosterUrl(data.posterUrl);
        } else {
          setVideoFailed(true);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setVideoFailed(true);
        }
      });

    return () => controller.abort();
  }, [videoMedia]);

  const primaryCategory = useMemo(
    () => (course ? categories.find((c) => c.id === course.categoryIds[0]) : undefined),
    [course, categories]
  );

  const origin = getPublicSiteOrigin();
  const canonicalPath = course
    ? primaryCategory
      ? `/corsi/${primaryCategory.slug}/${course.slug}`
      : `/corsi/${course.slug}`
    : '/corsi';

  const jsonLd = useMemo(() => {
    if (!course) return undefined;
    return buildCourseDetailJsonLdGraph(origin, course, categories);
  }, [course, categories, origin]);

  usePageMeta({
    title: course ? course.title : 'Scheda corso non trovata',
    description: course
      ? clampMetaDescription(course.rewrittenDescription)
      : 'Dettagli e scheda comparativa del corso online di digital marketing.',
    canonicalPath,
    ogType: course ? 'article' : 'website',
    ogImage: course?.imageUrl,
    ogImageAlt: course ? `${course.title} – corso online su ${course.sourceName}` : undefined,
    robots: !loading && !course
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    jsonLd,
  });

  if (loading) return <LoadingState label="Caricamento scheda corso..." />;
  if (error) return <ErrorState message={error} onRetry={reloadCatalog} />;

  if (!course) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <EmptyState
          title="Questo corso potrebbe non essere più disponibile."
          description="La scheda richiesta non è attiva nel catalogo o è stata spostata sulla piattaforma originale."
          actionLabel="Torna a tutti i corsi"
          onAction={() => {
            window.history.back();
          }}
        />
      </div>
    );
  }

  const safeHref = isSafeExternalHref(course.affiliateUrl) ? course.affiliateUrl : null;
  const courseCategories = categories.filter((c) => course.categoryIds.includes(c.id));
  const relatedCourses = courses
    .filter((c) => c.id !== course.id && c.categoryIds.some((id) => course.categoryIds.includes(id)))
    .slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Tutti i corsi', to: '/corsi' },
          ...(primaryCategory
            ? [{ label: primaryCategory.name, to: `/categorie/${primaryCategory.slug}` }]
            : []),
          { label: course.title },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Main Editorial Content */}
        <article className="lg:col-span-8 space-y-8">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B]">
              <span className="font-semibold text-[#0369A1]">Fonte: {course.sourceName}</span>
              {primaryCategory && (
                <>
                  <span aria-hidden="true">·</span>
                  <Link to={`/categorie/${primaryCategory.slug}`} className="hover:text-[#0369A1]">
                    {primaryCategory.name}
                  </Link>
                </>
              )}
              {course.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#0F172A]">Scheda dimostrativa</span>
                </>
              )}
            </div>

            {/* Exact original course title — never altered */}
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0F172A] tracking-tight leading-tight">
              {course.title}
            </h1>

            <p className="text-xs text-[#64748B] tabular-nums">
              Ultimo controllo scheda: {formatItalianDate(course.lastCheckedAt)} · Titolo riportato fedelmente dalla fonte originale.
            </p>
          </header>

          <div className="rounded-2xl overflow-hidden border border-[#E2E8F0]">
            <SafeImage
              src={course.imageUrl}
              alt={`Immagine rappresentativa per ${course.title}`}
              fallbackLabel={course.title}
              aspectClass="aspect-[16/9]"
              eager
            />
          </div>

          {/* Official preview video (YouTube/Vimeo iframe or native MP4 preview from source) */}
          {videoMedia && !videoFailed && (
            <section aria-label="Video di presentazione del corso" className="space-y-3">
              <div className="flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-[#0369A1]" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  Anteprima video ufficiale
                </h2>
              </div>
              <div className="aspect-video rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#0F172A]">
                {videoMedia.kind === 'iframe' ? (
                  <iframe
                    src={videoMedia.src}
                    title={`Anteprima video: ${course.title}`}
                    loading="lazy"
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : resolvedMp4Url ? (
                  <video
                    controls
                    preload="metadata"
                    poster={resolvedPosterUrl || course.imageUrl}
                    src={resolvedMp4Url}
                    onError={() => setVideoFailed(true)}
                    className="w-full h-full object-contain bg-[#0F172A]"
                  >
                    Il tuo browser non supporta la riproduzione video HTML5.
                  </video>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-slate-300">
                    Caricamento anteprima video dalla fonte ufficiale...
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Rewritten editorial description */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Sintesi editoriale del corso
            </h2>
            <p className="text-base text-[#334155] leading-relaxed">
              {course.rewrittenDescription}
            </p>
            {course.editorialNote && (
              <div className="flex items-start gap-2.5 p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#475569]">
                <Info className="w-4 h-4 text-[#0369A1] shrink-0 mt-0.5" aria-hidden="true" />
                <p>{course.editorialNote}</p>
              </div>
            )}
          </section>

          {/* Obiettivi */}
          {course.learningObjectives.length > 0 && (
            <section className="space-y-3 pt-4 border-t border-[#E2E8F0]">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                Obiettivi e competenze acquisibili
              </h2>
              <ul className="space-y-2.5">
                {course.learningObjectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-[#334155]">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Argomenti trattati */}
          {course.syllabus.length > 0 && (
            <section className="space-y-3 pt-4 border-t border-[#E2E8F0]">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                Argomenti principali trattati
              </h2>
              <ol className="space-y-2">
                {course.syllabus.map((topic, idx) => (
                  <li
                    key={idx}
                    className="flex items-baseline gap-3 p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm text-[#0F172A]"
                  >
                    <span className="font-mono text-xs font-semibold text-[#0369A1] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{topic}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Destinatari */}
          {course.targetAudience.length > 0 && (
            <section className="space-y-3 pt-4 border-t border-[#E2E8F0]">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                A chi è rivolto questo corso
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#334155]">
                {course.targetAudience.map((aud, idx) => (
                  <li key={idx}>{aud}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Categorie e Tag (unboxed editorial typography) */}
          <section className="pt-4 border-t border-[#E2E8F0] space-y-2 text-xs text-[#64748B]">
            <p>
              <strong className="text-[#0F172A]">Categorie:</strong>{' '}
              {courseCategories.map((cat, idx) => (
                <span key={cat.id}>
                  {idx > 0 && ' · '}
                  <Link to={`/categorie/${cat.slug}`} className="text-[#0369A1] hover:underline">
                    {cat.name}
                  </Link>
                </span>
              ))}
            </p>
            {course.tags.length > 0 && (
              <p>
                <strong className="text-[#0F172A]">Argomenti correlati:</strong>{' '}
                {course.tags.join(' · ')}
              </p>
            )}
          </section>
        </article>

        {/* Right Summary & Affiliate CTA Column */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
            <div>
              <p className="text-xs text-[#64748B] mb-1">Prezzo indicato sulla fonte</p>
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <p className="font-display text-2xl font-bold text-[#0F172A] tabular-nums">
                  {formatEuroPrice(course.price)}
                </p>
                {course.previousPrice && course.price !== null && course.previousPrice > course.price && (
                  <span className="text-sm text-[#64748B] line-through tabular-nums">
                    {formatEuroPrice(course.previousPrice)}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                Controlla prezzo aggiornato ed eventuali promozioni direttamente sulla pagina ufficiale.
              </p>
            </div>

            <dl className="divide-y divide-[#F1F5F9] text-sm border-y border-[#E2E8F0]">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">Piattaforma</dt>
                <dd className="font-medium text-[#0F172A]">{course.sourceName}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">Livello</dt>
                <dd className="font-medium text-[#0F172A]">{course.level ?? 'Da verificare'}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">Durata</dt>
                <dd className="font-medium text-[#0F172A] tabular-nums">
                  {course.duration ?? 'Da verificare'}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">Modalità</dt>
                <dd className="font-medium text-[#0F172A]">{course.format ?? 'Online'}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">Lingua</dt>
                <dd className="font-medium text-[#0F172A]">{course.language}</dd>
              </div>
              {course.instructor && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#64748B]">Docente</dt>
                  <dd className="font-medium text-[#0F172A]">{course.instructor}</dd>
                </div>
              )}
              {course.rating !== null && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#64748B]">Valutazione fonte</dt>
                  <dd className="font-medium text-[#0F172A] tabular-nums">
                    {course.rating.toFixed(1)}/5
                    {course.reviewCount ? ` (${course.reviewCount})` : ''}
                  </dd>
                </div>
              )}
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">Attestato</dt>
                <dd className="font-medium text-[#0F172A]">
                  {course.certificate === true
                    ? 'Previsto (verifica sulla fonte)'
                    : course.certificate === false
                    ? 'Non indicato'
                    : 'Da verificare'}
                </dd>
              </div>
            </dl>

            <div className="space-y-2.5">
              {safeHref ? (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  onClick={() => trackEvent({ type: 'affiliate_course_click', targetId: course.id })}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] text-sm font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors"
                >
                  <span>Vai al corso su {course.sourceName}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <p className="text-xs text-red-700">
                  Link alla piattaforma originale non disponibile per questa scheda.
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
                <FavoriteButton courseId={course.id} courseTitle={course.title} />
                <CompareButton courseId={course.id} courseTitle={course.title} />
              </div>
            </div>
          </div>

          <AffiliateDisclosure variant="courses" />
        </aside>
      </div>

      {/* Related Courses */}
      {relatedCourses.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E2E8F0]">
          <h2 className="font-display text-2xl font-bold text-[#0F172A] mb-6">
            Altri corsi nella stessa area
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedCourses.map((rel) => (
              <CourseCard key={rel.id} course={rel} categories={categories} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
