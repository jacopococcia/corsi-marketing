import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Bookmark, Menu, X } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import { usePortal } from '../context/PortalContext';

const NAV_ITEMS = [
  { to: '/corsi', label: 'Tutti i corsi' },
  { to: '/categorie', label: 'Categorie' },
  { to: '/guide-e-manuali', label: 'Guide e manuali' },
  { to: '/come-scegliere', label: 'Come scegliere' },
  { to: '/editoriale', label: 'Editoriale' },
];

export function Header() {
  const { favoriteIds } = usePortal();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0]">
      <a
        href="#contenuto-principale"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 bg-[#0F172A] text-white px-4 py-2 rounded-md text-sm font-medium"
      >
        Salta al contenuto principale
      </a>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6 lg:gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          to="/"
          className="font-display text-[15px] sm:text-lg font-bold tracking-tight text-[#0F172A] hover:text-[#0369A1] transition-colors whitespace-nowrap min-w-0 truncate py-2"
        >
          {SITE_CONFIG.name}
        </Link>

        {/* Zone 2: Clean single-line typography navigation */}
        <nav aria-label="Navigazione principale" className="hidden lg:flex items-center gap-6">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
                  isActive
                    ? 'text-[#0369A1] border-[#38BDF8]'
                    : 'text-[#475569] border-transparent hover:text-[#0F172A] hover:border-[#CBD5E1]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Single Primary Utility Action (+ mobile drawer toggle) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            to="/preferiti"
            aria-label={`Preferiti (${favoriteIds.length} corsi salvati)`}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 text-sm font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg hover:border-[#38BDF8] hover:text-[#0369A1] transition-colors whitespace-nowrap shrink-0 min-w-[44px] min-h-[44px] sm:min-h-[40px]"
          >
            <Bookmark className="w-4 h-4 text-[#0369A1]" aria-hidden="true" />
            <span className="hidden sm:inline">Preferiti</span>
            {favoriteIds.length > 0 && (
              <span className="font-mono text-xs text-[#0369A1] tabular-nums">
                ({favoriteIds.length})
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="menu-mobile"
            aria-label={mobileOpen ? 'Chiudi menu di navigazione' : 'Apri menu di navigazione'}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC] transition-colors shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Panel */}
      {mobileOpen && (
        <nav
          id="menu-mobile"
          aria-label="Navigazione mobile"
          className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-1"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#E0F2FE] text-[#0369A1]'
                    : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to="/confronta"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `block px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-[#E0F2FE] text-[#0369A1]' : 'text-[#0F172A] hover:bg-[#F8FAFC]'
              }`
            }
          >
            Confronta corsi
          </NavLink>
          <NavLink
            to="/preferiti"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `block px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-[#E0F2FE] text-[#0369A1]' : 'text-[#0F172A] hover:bg-[#F8FAFC]'
              }`
            }
          >
            Preferiti{favoriteIds.length > 0 ? ` (${favoriteIds.length})` : ''}
          </NavLink>
        </nav>
      )}
    </header>
  );
}
