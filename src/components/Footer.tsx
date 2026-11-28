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
            className="flex-1 min-h-[42px] px-3.5 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0369A1]"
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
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
              <Link to="/admin" className="hover:text-[#0369A1]">Area redazione</Link>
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
