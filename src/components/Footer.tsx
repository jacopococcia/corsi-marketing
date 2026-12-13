import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/siteConfig';
import { usePortal } from '../context/PortalContext';
import { isStaticHostingBuild, resolvePublicAssetUrl } from '../utils/basePath';

export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  async function sendStaticSubscriptionAlert(trimmedEmail: string): Promise<boolean> {
    const res = await fetch(SITE_CONFIG.newsletter.alertEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _subject: SITE_CONFIG.newsletter.alertSubject,
        _template: 'table',
        _captcha: 'false',
        email_iscritto: trimmedEmail,
        consenso_privacy: 'Accettato',
        data_iscrizione: new Date().toLocaleString('it-IT'),
        pagina_origine: typeof window !== 'undefined' ? window.location.href : '/',
      }),
    });
    return res.ok;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setStatus('error');
      setFeedback('Inserisci un indirizzo email valido.');
      return;
    }
    if (!consent) {
      setStatus('error');
      setFeedback('Accetta l’informativa privacy per completare l’iscrizione.');
      return;
    }
    setStatus('submitting');
    setFeedback('');

    try {
      if (isStaticHostingBuild()) {
        const sent = await sendStaticSubscriptionAlert(trimmedEmail);
        if (!sent) {
          setStatus('error');
          setFeedback('Impossibile registrare l’iscrizione al momento. Riprova tra qualche istante.');
          return;
        }
        setStatus('success');
        setFeedback('Iscrizione completata! Riceverai i nostri aggiornamenti mensili quando aggiungeremo nuovi corsi.');
        setEmail('');
        setConsent(false);
        return;
      }

      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          consent: true,
          sourcePath: typeof window !== 'undefined' ? window.location.pathname : '/',
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const sent = await sendStaticSubscriptionAlert(trimmedEmail);
        if (!sent) {
          setStatus('error');
          setFeedback('Impossibile completare la richiesta. Riprova tra qualche istante.');
          return;
        }
        setStatus('success');
        setFeedback('Iscrizione completata! Riceverai i nostri aggiornamenti mensili quando aggiungeremo nuovi corsi.');
        setEmail('');
        setConsent(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setFeedback(data.error || 'Impossibile completare la richiesta.');
        return;
      }
      setStatus('success');
      setFeedback(data.message || 'Iscrizione completata correttamente.');
      setEmail('');
      setConsent(false);
    } catch {
      setStatus('error');
      setFeedback('Errore di rete. Riprova tra qualche istante.');
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <div>
        <label htmlFor="newsletter-email" className="block text-sm font-medium text-[#0F172A] mb-1.5">
          Aggiornamenti editoriali mensili
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="newsletter-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nome@esempio.it"
            autoComplete="email"
            className="flex-1 min-h-[44px] sm:min-h-[42px] px-3.5 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0369A1]"
          />
          <button
            type="submit"
            disabled={status === 'submitting'}
            className="px-4 py-2 min-h-[42px] text-sm font-medium text-white bg-[#0369A1] hover:bg-[#075985] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {status === 'submitting' ? 'Invio...' : 'Iscriviti'}
          </button>
        </div>
      </div>

      <label className="flex items-start gap-2 text-xs text-[#64748B] cursor-pointer">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 rounded border-[#CBD5E1] text-[#0369A1]"
        />
        <span>
          Ho letto la{' '}
          <Link to="/privacy" className="underline text-[#0369A1] hover:text-[#0F172A]">
            Privacy Policy
          </Link>{' '}
          e acconsento alla ricezione di aggiornamenti editoriali.
        </span>
      </label>

      {feedback && (
        <p
          role={status === 'error' ? 'alert' : 'status'}
          className={`text-xs font-medium ${
            status === 'success' ? 'text-[#16A34A]' : 'text-red-700'
          }`}
        >
          {feedback}
        </p>
      )}
    </form>
  );
}

export function Footer() {
  const { mainCategories } = usePortal();
  const topCategories = mainCategories.slice(0, 6);

  return (
    <footer className="bg-[#F8FAFC] border-t border-[#E2E8F0] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-24 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#E2E8F0]">
          {/* Brand & Disclosure Summary */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="font-display text-lg font-bold tracking-tight text-[#0F172A]">
              {SITE_CONFIG.name}
            </Link>
            <p className="text-sm text-[#64748B] leading-relaxed max-w-sm">
              {SITE_CONFIG.claim} Portale editoriale e comparativo indipendente sui corsi online e manuali di digital marketing in Italia.
            </p>
            <p className="text-xs text-[#64748B] leading-relaxed">
              {SITE_CONFIG.disclosures.general}
            </p>
            <div className="flex items-center gap-2.5 pt-1" aria-label="Canali social">
              <a
                href={SITE_CONFIG.social.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Seguici sulla Pagina Facebook"
                title="Pagina Facebook"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD] hover:bg-[#0369A1] hover:text-white hover:border-[#0369A1] transition-colors"
              >
                <svg
                  className="w-4 h-4 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M13.5 21v-7.6h2.55l.38-2.96H13.5V8.55c0-.86.24-1.44 1.47-1.44h1.57V4.46c-.27-.04-1.2-.12-2.28-.12-2.26 0-3.8 1.38-3.8 3.91v2.19H7.9v2.96h2.56V21h3.04Z" />
                </svg>
              </a>
              <a
                href={SITE_CONFIG.social.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Unisciti al Canale Telegram"
                title="Canale Telegram"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD] hover:bg-[#0369A1] hover:text-white hover:border-[#0369A1] transition-colors"
              >
                <svg
                  className="w-4 h-4 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M21.42 4.35a1.1 1.1 0 0 0-1.15-.16L2.9 11.17a.97.97 0 0 0 .06 1.82l4.38 1.42 1.7 5.2a.88.88 0 0 0 1.46.36l2.42-2.3 4.35 3.19a1.1 1.1 0 0 0 1.72-.66l2.8-14.66a1.1 1.1 0 0 0-.37-1.19Zm-3.65 3.43-8.06 7.22a.5.5 0 0 0-.16.3l-.3 2.55-1.14-3.54 9.25-6.77c.28-.2.62.08.41.24Z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Menu principale */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-sm font-semibold text-[#0F172A]">Esplora</h2>
            <ul className="space-y-2 text-sm text-[#64748B]">
              <li><Link to="/corsi" className="hover:text-[#0369A1] transition-colors">Tutti i corsi</Link></li>
              <li><Link to="/categorie" className="hover:text-[#0369A1] transition-colors">Categorie</Link></li>
              <li><Link to="/guide-e-manuali" className="hover:text-[#0369A1] transition-colors">Guide e manuali</Link></li>
              <li><Link to="/come-scegliere" className="hover:text-[#0369A1] transition-colors">Come scegliere</Link></li>
              <li><Link to="/editoriale" className="hover:text-[#0369A1] transition-colors">Sezione editoriale</Link></li>
              <li><Link to="/confronta" className="hover:text-[#0369A1] transition-colors">Confronta corsi</Link></li>
            </ul>
          </div>

          {/* Categorie */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-sm font-semibold text-[#0F172A]">Categorie principali</h2>
            <ul className="space-y-2 text-sm text-[#64748B]">
              {topCategories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/categorie/${cat.slug}`}
                    className="hover:text-[#0369A1] transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legale & Newsletter */}
          <div className="lg:col-span-4 space-y-6">
            <NewsletterForm />
            <div className="pt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#64748B]">
              <Link to="/privacy" className="hover:text-[#0369A1]">Privacy Policy</Link>
              <Link to="/cookie-policy" className="hover:text-[#0369A1]">Cookie Policy</Link>
              <Link to="/termini" className="hover:text-[#0369A1]">Termini e condizioni</Link>
              <Link to="/disclaimer-affiliazioni" className="hover:text-[#0369A1]">Disclaimer affiliazioni</Link>
              <Link to="/contatti" className="hover:text-[#0369A1]">Contatti</Link>
              <a href={resolvePublicAssetUrl('/sitemap.xml')} className="hover:text-[#0369A1]">Sitemap XML</a>
              <a href={resolvePublicAssetUrl('/llms.txt')} className="hover:text-[#0369A1]">LLMs.txt</a>
            </div>
          </div>
        </div>

        <div className="pt-6 text-xs text-[#64748B]">
          <p>© {new Date().getFullYear()} {SITE_CONFIG.name}. Portale informativo: non effettua vendita diretta di corsi o libri.</p>
        </div>
      </div>
    </footer>
  );
}
