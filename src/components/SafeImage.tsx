import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { resolvePublicAssetUrl } from '../utils/basePath';

interface SafeImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  aspectClass?: string;
  fallbackLabel?: string;
  eager?: boolean;
  fit?: 'cover' | 'contain';
  imgClassName?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
  fallbackLabel,
  eager = false,
  fit = 'cover',
  imgClassName = '',
}: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const rawResolved = resolvePublicAssetUrl(src);
  const resolvedSrc =
    rawResolved &&
    (rawResolved.startsWith('/') ||
      rawResolved.startsWith('https://') ||
      rawResolved.startsWith('http://'))
      ? rawResolved
      : '';
  const failed = Boolean(resolvedSrc && failedSrc === resolvedSrc);

  if (!resolvedSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] px-4 text-center ${aspectClass} ${className}`}
      >
        <BookOpen className="w-7 h-7 text-[#0369A1] mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-[#0F172A] line-clamp-2 max-w-[18ch]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#F8FAFC] ${aspectClass} ${className}`}>
      <img
        src={resolvedSrc}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : 'auto'}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(resolvedSrc)}
        className={`w-full h-full ${fit === 'contain' ? 'object-contain' : 'object-cover'} transition-transform duration-200 ease-out ${imgClassName}`}
      />
    </div>
  );
}
