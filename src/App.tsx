import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { PortalProvider, usePortal } from './context/PortalContext';
import { usePageMeta } from './hooks/usePageMeta';
import { getRouterBasename } from './utils/basePath';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CompareDrawer } from './components/CompareDrawer';
import { WhatsAppButton } from './components/WhatsAppButton';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { BooksPage } from './pages/BooksPage';
import { HowToChoosePage } from './pages/HowToChoosePage';
import { EditorialPage } from './pages/EditorialPage';
import { ComparePage, FavoritesPage } from './pages/FavoritesAndComparePages';
import {
  AffiliateDisclaimerPage,
  ContactPage,
  CookiePolicyPage,
  PrivacyPolicyPage,
  TermsPage,
} from './pages/LegalPages';
import { AdminPage } from './pages/AdminPage';

function RouteEffects() {
  const location = useLocation();
  const { trackEvent } = usePortal();

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    trackEvent({ type: 'page_view' });
  }, [location.pathname, location.hash, trackEvent]);

  return null;
}

function NotFoundPage() {
  usePageMeta({
    title: 'Pagina non trovata (404)',
    description:
      'La pagina richiesta non esiste o è stata spostata. Torna alla homepage o esplora il catalogo dei corsi e manuali di digital marketing.',
    canonicalPath: '/',
    robots: 'noindex, nofollow',
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
      <p className="font-mono text-sm font-semibold text-[#0369A1]">404</p>
      <h1 className="font-display text-3xl font-bold text-[#0F172A]">Pagina non trovata</h1>
      <p className="text-sm text-[#64748B]">
        La pagina richiesta non esiste o è stata spostata. Puoi tornare alla homepage o consultare il catalogo completo.
      </p>
      <div className="pt-2 flex items-center justify-center gap-3">
        <Link
          to="/"
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg"
        >
          Torna alla Home
        </Link>
        <Link
          to="/corsi"
          className="px-5 py-2.5 text-sm font-medium text-[#0F172A] border border-[#CBD5E1] hover:border-[#38BDF8] rounded-lg"
        >
          Tutti i corsi
        </Link>
      </div>
    </div>
  );
}

function AppShell() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <RouteEffects />
      <Header />
      <main id="contenuto-principale" className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/corsi" element={<CatalogPage />} />
          <Route path="/categorie" element={<CategoriesPage />} />
          <Route path="/categorie/:categorySlug" element={<CatalogPage />} />
          <Route path="/corsi/:slug" element={<CourseDetailPage />} />
          <Route path="/corsi/:categorySlug/:slug" element={<CourseDetailPage />} />
          <Route path="/guide-e-manuali" element={<BooksPage />} />
          <Route path="/come-scegliere" element={<HowToChoosePage />} />
          <Route path="/editoriale" element={<EditorialPage />} />
          <Route path="/preferiti" element={<FavoritesPage />} />
          <Route path="/confronta" element={<ComparePage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/cookie-policy" element={<CookiePolicyPage />} />
          <Route path="/termini" element={<TermsPage />} />
          <Route path="/disclaimer-affiliazioni" element={<AffiliateDisclaimerPage />} />
          <Route path="/contatti" element={<ContactPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
      <CompareDrawer />
      <WhatsAppButton />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={getRouterBasename()}>
      <PortalProvider>
        <AppShell />
      </PortalProvider>
    </BrowserRouter>
  );
}
