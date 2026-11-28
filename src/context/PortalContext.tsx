import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SEED_BOOKS, SEED_CATEGORIES, SEED_COURSES, SEED_TAGS } from '../data/seedCatalog';
import type { Book, Category, Course, Tag } from '../types/models';
import { isStaticHostingBuild, resolvePublicAssetUrl } from '../utils/basePath';

const FAVORITES_KEY = 'dah_favorites_v1';
const COMPARE_KEY = 'dah_compare_v1';
const CONSENT_KEY = 'dah_cookie_consent_v1';

export type ConsentStatus = 'undecided' | 'essential' | 'accepted';

interface PortalContextValue {
  categories: Category[];
  mainCategories: Category[];
  tags: Tag[];
  courses: Course[];
  books: Book[];
  loading: boolean;
  error: string | null;
  reloadCatalog: () => Promise<void>;
  favoriteIds: string[];
  toggleFavorite: (courseId: string) => void;
  isFavorite: (courseId: string) => boolean;
  compareIds: string[];
  toggleCompare: (courseId: string) => { ok: boolean; reason?: string };
  clearCompare: () => void;
  isCompared: (courseId: string) => boolean;
  compareDrawerOpen: boolean;
  setCompareDrawerOpen: (open: boolean) => void;
  consentStatus: ConsentStatus;
  setConsentStatus: (status: ConsentStatus) => void;
  trackEvent: (payload: {
    type: 'page_view' | 'search' | 'affiliate_course_click' | 'affiliate_book_click' | 'category_view';
    targetId?: string;
    query?: string;
    categorySlug?: string;
  }) => void;
  noticeMessage: string | null;
  clearNotice: () => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

function readStoredArray(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readStoredConsent(): ConsentStatus {
  try {
    const val = window.localStorage.getItem(CONSENT_KEY);
    if (val === 'essential' || val === 'accepted') return val;
    return 'undecided';
  } catch {
    return 'undecided';
  }
}

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => readStoredArray(FAVORITES_KEY));
  const [compareIds, setCompareIds] = useState<string[]>(() => readStoredArray(COMPARE_KEY).slice(0, 4));
  const [compareDrawerOpen, setCompareDrawerOpen] = useState<boolean>(false);
  const [consentStatus, setConsentState] = useState<ConsentStatus>(() => readStoredConsent());
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const hasBackendApiRef = useRef<boolean>(false);

  const reloadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);

    const applyPayload = (data: {
      categories?: Category[];
      tags?: Tag[];
      courses?: Course[];
      books?: Book[];
    }) => {
      setCategories(data.categories ?? []);
      setTags(data.tags ?? []);
      setCourses(data.courses ?? []);
      setBooks(data.books ?? []);
    };

    const isStaticBuild = isStaticHostingBuild();

    try {
      // 1. Live full-stack Express API (only when not built for static hosting)
      if (!isStaticBuild) {
        try {
          const res = await fetch('/api/catalog');
          const contentType = res.headers.get('content-type') || '';
          if (res.ok && contentType.includes('application/json')) {
            const data = await res.json();
            hasBackendApiRef.current = true;
            applyPayload(data);
            return;
          }
        } catch {
          // Fall through to static catalog.json
        }
      }

      // 2. Static generated catalog.json (GitHub Pages / CDN hosting)
      hasBackendApiRef.current = false;
      try {
        const staticRes = await fetch(resolvePublicAssetUrl('/catalog.json'));
        const contentType = staticRes.headers.get('content-type') || '';
        if (staticRes.ok && contentType.includes('application/json')) {
          const staticData = await staticRes.json();
          applyPayload(staticData);
          return;
        }
      } catch {
        // Fall through to bundled seed catalog
      }

      // 3. Guaranteed client-side bundled fallback
      applyPayload({
        categories: SEED_CATEGORIES,
        tags: SEED_TAGS,
        courses: SEED_COURSES.filter((c) => c.isActive),
        books: SEED_BOOKS.filter((b) => b.isActive),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Errore di connessione durante il caricamento del catalogo.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadCatalog();
  }, [reloadCatalog]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COMPARE_KEY, JSON.stringify(compareIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [compareIds]);

  const setConsentStatus = useCallback((status: ConsentStatus) => {
    setConsentState(status);
    try {
      window.localStorage.setItem(CONSENT_KEY, status);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const clearNotice = useCallback(() => setNoticeMessage(null), []);

  const toggleFavorite = useCallback((courseId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  }, []);

  const isFavorite = useCallback(
    (courseId: string) => favoriteIds.includes(courseId),
    [favoriteIds]
  );

  const toggleCompare = useCallback(
    (courseId: string): { ok: boolean; reason?: string } => {
      if (compareIds.includes(courseId)) {
        setCompareIds((prev) => prev.filter((id) => id !== courseId));
        return { ok: true };
      }
      if (compareIds.length >= 4) {
        const msg = 'Puoi confrontare fino a 4 corsi contemporaneamente. Rimuovine uno per aggiungerne un altro.';
        setNoticeMessage(msg);
        return { ok: false, reason: msg };
      }
      setCompareIds((prev) => [...prev, courseId]);
      return { ok: true };
    },
    [compareIds]
  );

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const isCompared = useCallback(
    (courseId: string) => compareIds.includes(courseId),
    [compareIds]
  );

  const trackEvent = useCallback(
    (payload: {
      type: 'page_view' | 'search' | 'affiliate_course_click' | 'affiliate_book_click' | 'category_view';
      targetId?: string;
      query?: string;
      categorySlug?: string;
    }) => {
      if (consentStatus !== 'accepted' || !hasBackendApiRef.current) return;
      void fetch('/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {
        // Non-blocking analytics
      });
    },
    [consentStatus]
  );

  const mainCategories = useMemo(
    () =>
      categories
        .filter((c) => c.parentId === null && c.isActive)
        .sort((a, b) => a.order - b.order),
    [categories]
  );

  const value: PortalContextValue = {
    categories,
    mainCategories,
    tags,
    courses,
    books,
    loading,
    error,
    reloadCatalog,
    favoriteIds,
    toggleFavorite,
    isFavorite,
    compareIds,
    toggleCompare,
    clearCompare,
    isCompared,
    compareDrawerOpen,
    setCompareDrawerOpen,
    consentStatus,
    setConsentStatus,
    trackEvent,
    noticeMessage,
    clearNotice,
  };

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal deve essere usato dentro PortalProvider');
  return ctx;
}
