import { Link } from 'react-router-dom';
import { Bookmark, ExternalLink, Scale, CheckCircle2 } from 'lucide-react';
import type { Category, Course } from '../types/models';
import { usePortal } from '../context/PortalContext';
import { formatEuroPrice } from '../utils/catalog';
import { getSafeVideoMedia, isSafeExternalHref } from '../utils/affiliate';
import { SafeImage } from './SafeImage';

interface CourseCardProps {
  course: Course;
  categories: Category[];
}

export function FavoriteButton({ courseId, courseTitle }: { courseId: string; courseTitle: string }) {
  const { isFavorite, toggleFavorite } = usePortal();
  const saved = isFavorite(courseId);

  return (
    <button
      type="button"
      onClick={() => toggleFavorite(courseId)}
      aria-pressed={saved}
      aria-label={saved ? `Rimuovi "${courseTitle}" dai preferiti` : `Salva "${courseTitle}" nei preferiti`}
      className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
        saved
          ? 'bg-[#E0F2FE] border-[#38BDF8] text-[#0369A1]'
          : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#94A3B8] hover:text-[#0F172A]'
      }`}
    >
      <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-[#0369A1]' : ''}`} aria-hidden="true" />
      <span>{saved ? 'Salvato' : 'Salva'}</span>
    </button>
  );
}

export function CompareButton({ courseId, courseTitle }: { courseId: string; courseTitle: string }) {
  const { isCompared, toggleCompare } = usePortal();
  const compared = isCompared(courseId);

  return (
    <button
      type="button"
      onClick={() => toggleCompare(courseId)}
      aria-pressed={compared}
      aria-label={
        compared
          ? `Rimuovi "${courseTitle}" dal confronto`
          : `Aggiungi "${courseTitle}" al confronto`
      }
      className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
        compared
          ? 'bg-[#0F172A] border-[#0F172A] text-white'
          : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#94A3B8] hover:text-[#0F172A]'
      }`}
    >
      <Scale className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{compared ? 'In confronto' : 'Confronta'}</span>
    </button>
  );
}

export function CourseCard({ course, categories }: CourseCardProps) {
  const { trackEvent } = usePortal();
  const primaryCategory = categories.find((c) => c.id === course.categoryIds[0]);
  const detailPath = primaryCategory
    ? `/corsi/${primaryCategory.slug}/${course.slug}`
    : `/corsi/${course.slug}`;

  const safeHref = isSafeExternalHref(course.affiliateUrl) ? course.affiliateUrl : null;
  const hasVideo = getSafeVideoMedia(course.videoUrl) !== null;
  const primaryBadge = course.badges[0] ?? null;

  return (
    <article
      data-testid="course-card"
      className="flex flex-col bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-xl overflow-hidden transition-colors"
    >
      <Link to={detailPath} className="block group focus-visible:outline-none">
        <SafeImage
          src={course.imageUrl}
          alt={`Copertina del corso ${course.title}`}
          fallbackLabel={course.title}
          aspectClass="aspect-[16/10]"
        />
      </Link>

      <div className="flex-1 flex flex-col p-5">
        {/* Clean unboxed 1-line metadata kicker (zero pill enclosures) */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B] mb-2">
          <span className="font-semibold text-[#0369A1]">{course.sourceName}</span>
          {primaryCategory && (
            <>
              <span aria-hidden="true">·</span>
              <span>{primaryCategory.name}</span>
            </>
          )}
          {hasVideo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#0F172A] font-medium">Video anteprima</span>
            </>
          )}
          {!hasVideo && primaryBadge && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#0F172A] font-medium">{primaryBadge}</span>
            </>
          )}
          {course.isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#475569]">Demo</span>
            </>
          )}
        </div>

        {/* Exact original course title — never altered */}
        <h3 className="font-display text-base font-semibold text-[#0F172A] leading-snug mb-2">
          <Link to={detailPath} className="hover:text-[#0369A1] transition-colors">
            {course.title}
          </Link>
        </h3>

        <p className="text-sm text-[#475569] leading-relaxed line-clamp-3 mb-4">
          {course.rewrittenDescription}
        </p>

        {/* Quiet structured specs */}
        <dl className="mt-auto pt-3 border-t border-[#F1F5F9] grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-[#64748B] mb-4">
          <div>
            <dt className="sr-only">Livello</dt>
            <dd>Livello: <span className="text-[#0F172A] font-medium">{course.level ?? 'Da verificare'}</span></dd>
          </div>
          <div>
            <dt className="sr-only">Durata</dt>
            <dd className="tabular-nums">Durata: <span className="text-[#0F172A] font-medium">{course.duration ?? 'Da verificare'}</span></dd>
          </div>
          <div>
            <dt className="sr-only">Formato</dt>
            <dd>{course.format ?? 'Online'}</dd>
          </div>
          <div>
            <dt className="sr-only">Prezzo</dt>
            <dd className="font-mono text-[#0F172A] font-medium tabular-nums">
              {formatEuroPrice(course.price)}
            </dd>
          </div>
        </dl>

        {course.certificate === true && (
          <p className="flex items-center gap-1.5 text-xs text-[#16A34A] font-medium mb-4">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Attestato previsto (verifica condizioni sulla fonte)</span>
          </p>
        )}

        {course.rating !== null && (
          <p className="text-xs text-[#475569] tabular-nums mb-4">
            Valutazione fonte: <strong className="text-[#0F172A]">{course.rating.toFixed(1)}/5</strong>
            {course.reviewCount ? ` (${course.reviewCount} recensioni)` : ''}
          </p>
        )}

        {/* Primary & Secondary Actions */}
        <div className="flex flex-wrap items-center gap-2 pt-2">
          {safeHref ? (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => trackEvent({ type: 'affiliate_course_click', targetId: course.id })}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Scopri il corso</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <Link
              to={detailPath}
              className="flex-1 inline-flex items-center justify-center px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap"
            >
              Scheda completa
            </Link>
          )}
          <FavoriteButton courseId={course.id} courseTitle={course.title} />
          <CompareButton courseId={course.id} courseTitle={course.title} />
        </div>
      </div>
    </article>
  );
}
