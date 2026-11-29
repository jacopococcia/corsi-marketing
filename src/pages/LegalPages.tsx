import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';
import { usePortal } from '../context/PortalContext';
import { getPublicSiteOrigin } from '../utils/basePath';
import { buildStaticPageJsonLdGraph } from '../utils/seoEngine';
import { Breadcrumbs } from '../components/PortalPrimitives';

function LegalLayout({
  title,
  description,
  canonicalPath,
  children,
}: {
  title: string;
  description: string;
  canonicalPath: string;
  children: React.ReactNode;
}) {
  const origin = getPublicSiteOrigin();
  const jsonLd = useMemo(
    () =>
      buildStaticPageJsonLdGraph(
        origin,
        canonicalPath,
        title,
        description,
        canonicalPath === '/contatti' ? 'ContactPage' : 'WebPage'
      ),
    [origin, canonicalPath, title, description]
  );

  usePageMeta({ title, description, canonicalPath, jsonLd });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: title }]} />
      <article className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-10 space-y-6">
        <header className="border-b border-[#E2E8F0] pb-5">
          <h1 className="font-display text-3xl font-bold text-[#0F172A] tracking-tight">{title}</h1>
          <p className="text-xs text-[#64748B] mt-2">
            Bozza informativa predisposta per {SITE_CONFIG.name}. Prima della pubblicazione effettiva, si raccomanda una revisione legale e privacy professionale aggiornata alla normativa vigente.
          </p>
        </header>
        <div className="space-y-5 text-sm text-[#334155] leading-relaxed">{children}</div>
      </article>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <LegalLayout
      title="Informativa Privacy e Trattamento dei Dati"
      description="Informativa sul trattamento dei dati personali, archiviazione locale dei preferiti e diritti dell’interessato."
      canonicalPath="/privacy"
    >
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">1. Titolare del trattamento</h2>
        <p>
          Il portale {SITE_CONFIG.name} opera come aggregatore editoriale e comparativo dedicato alla formazione online in ambito digital marketing. Per richieste relative alla privacy è possibile inviare una comunicazione tramite il modulo dedicato nella pagina{' '}
          <Link to="/contatti" className="text-[#0369A1] underline font-medium">
            Contatti
          </Link>
          .
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">2. Dati trattati e minimizzazione</h2>
        <p>
          La consultazione del catalogo, il salvataggio dei corsi preferiti e il confronto fino a 4 corsi non richiedono alcuna registrazione né raccolta di dati identificativi: tali preferenze restano salvate esclusivamente nella memoria locale del tuo browser.
        </p>
        <p>
          Eventuali statistiche aggregate su ricerche e clic sui link affiliati vengono registrate solo previo consenso esplicito espresso nel banner cookie, senza memorizzare indirizzi IP o profili personali.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">3. Link verso piattaforme esterne</h2>
        <p>
          Cliccando sui pulsanti verso Corsi.it, Lezione Online, Udemy o Amazon Italia l’utente lascia questo portale e accede a siti di terze parti regolati dalle rispettive informative privacy e cookie policy.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">4. Diritti dell’interessato</h2>
        <p>
          In conformità al Regolamento UE 2016/679 (GDPR), gli utenti possono esercitare i diritti di accesso, rettifica, cancellazione, limitazione e opposizione al trattamento scrivendo al contatto editoriale sopra indicato.
        </p>
      </section>
    </LegalLayout>
  );
}

export function CookiePolicyPage() {
  const { consentStatus, setConsentStatus } = usePortal();

  return (
    <LegalLayout
      title="Cookie Policy"
      description="Dettagli su archiviazione locale essenziale, statistiche aggregate opzionali e gestione del consenso."
      canonicalPath="/cookie-policy"
    >
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">1. Strumenti tecnici essenziali</h2>
        <p>
          Utilizziamo lo storage locale del browser (<code className="font-mono text-xs">localStorage</code>) esclusivamente per conservare i tuoi corsi preferiti, la lista di confronto e la tua scelta sul consenso. Questi strumenti sono strettamente necessari al funzionamento delle funzioni richieste dall’utente.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">2. Misurazione aggregata (opzionale)</h2>
        <p>
          Solo se acconsenti esplicitamente, il portale registra conteggi anonimi e aggregati delle categorie consultate, delle ricerche e dei clic verso i link affiliati (eventi <code className="font-mono text-xs">affiliate_course_click</code> e <code className="font-mono text-xs">affiliate_book_click</code>) per migliorare la selezione editoriale.
        </p>
      </section>
      <section className="space-y-3 pt-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">3. Stato attuale delle tue preferenze</h2>
        <p>
          Stato corrente:{' '}
          <strong className="text-[#0F172A]">
            {consentStatus === 'accepted'
              ? 'Statistiche aggregate attive'
              : consentStatus === 'essential'
              ? 'Solo archiviazione tecnica essenziale'
              : 'Nessuna scelta ancora registrata'}
          </strong>
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setConsentStatus('essential')}
            className="px-4 py-2 text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg hover:border-[#94A3B8]"
          >
            Imposta solo essenziali
          </button>
          <button
            type="button"
            onClick={() => setConsentStatus('accepted')}
            className="px-4 py-2 text-xs font-medium text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg"
          >
            Attiva statistiche aggregate
          </button>
        </div>
      </section>
    </LegalLayout>
  );
}

export function TermsPage() {
  return (
    <LegalLayout
      title="Termini e Condizioni d’Uso"
      description="Condizioni generali di consultazione del portale informativo e limitazione di responsabilità sulle schede esterne."
      canonicalPath="/termini"
    >
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">1. Natura del servizio</h2>
        <p>
          {SITE_CONFIG.name} è un portale editoriale e comparativo che organizza informazioni su corsi online e manuali di digital marketing. Il portale non eroga corsi, non rilascia attestati e non vende direttamente prodotti o servizi.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">2. Accuratezza e verifica sulle fonti originali</h2>
        <p>
          Titoli, nomi delle piattaforme e metadati principali fanno riferimento alle pagine originali. Prezzi, sconti, programmi, docenti e disponibilità possono variare in qualsiasi momento sui siti dei rispettivi provider: fa sempre fede quanto riportato sulla pagina ufficiale del corso o su Amazon.it al momento dell’acquisto.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">3. Proprietà intellettuale</h2>
        <p>
          I marchi, i titoli originali dei corsi e dei libri appartengono ai legittimi proprietari. Le sintesi editoriali, le guide pratiche e l’architettura comparativa sono redatte a scopo informativo.
        </p>
      </section>
    </LegalLayout>
  );
}

export function AffiliateDisclaimerPage() {
  return (
    <LegalLayout
      title="Disclaimer Affiliazioni e Trasparenza"
      description="Informativa trasparente sui programmi di affiliazione Corsi.it, Lezione Online, Udemy e Amazon Italia."
      canonicalPath="/disclaimer-affiliazioni"
    >
      <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A] font-medium">
        {SITE_CONFIG.disclosures.general}
      </div>

      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">1. Programmi di affiliazione corsi</h2>
        <p>
          Le schede dei corsi rimandano alle singole pagine ufficiali dei corsi su <strong>Corsi.it</strong>, <strong>Lezione Online</strong> e <strong>Udemy</strong> mediante link affiliati dedicati, contrassegnati tecnicamente con <code className="font-mono text-xs">rel="noopener noreferrer sponsored"</code> e aperti in una nuova scheda del browser.
        </p>
        <p>
          L’eventuale commissione riconosciuta al portale non comporta alcun sovrapprezzo per l’utente. Le descrizioni editoriali distinguono chiaramente la sintesi redazionale dai dati provenienti dalla fonte e non promettono risultati economici o professionali garantiti.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">2. Programma Affiliazione Amazon Italia</h2>
        <p>{SITE_CONFIG.disclosures.amazon}</p>
        <p>
          Maggiori informazioni sul regolamento ufficiale sono disponibili sulla pagina del{' '}
          <a
            href={SITE_CONFIG.affiliate.amazonIt.programUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#0369A1] underline font-medium"
          >
            Programma Affiliazione Amazon Italia
          </a>
          . Prima della pubblicazione commerciale, il gestore del portale è tenuto a verificare la conformità aggiornata del testo rispetto all’Accordo Operativo vigente.
        </p>
      </section>
    </LegalLayout>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanMessage.length < 10) {
      setError('Compila nome, indirizzo email valido e un messaggio di almeno 10 caratteri.');
      return;
    }

    // Ignore automated bot submissions silently
    if (honeypot.trim().length > 0) {
      setSubmitted(true);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const response = await fetch(SITE_CONFIG.contactForm.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          message: cleanMessage,
          _subject: SITE_CONFIG.contactForm.subject,
          _replyto: cleanEmail,
          _template: 'table',
          _honey: '',
        }),
      });

      const payload = await response.json().catch(() => null);
      const isSuccess =
        response.ok && (!payload || payload.success === true || payload.success === 'true');
      if (!isSuccess) {
        setError(
          'Non è stato possibile inoltrare il messaggio in questo momento. Riprova tra qualche istante.'
        );
        return;
      }

      setSubmitted(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setError('Errore di connessione durante l’invio. Verifica la rete e riprova.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LegalLayout
      title="Contatti e segnalazioni editoriali"
      description="Contatta la redazione per segnalare link non aggiornati, proporre un corso o richiedere informazioni."
      canonicalPath="/contatti"
    >
      <p>
        Hai notato un link non funzionante, un programma modificato sulla piattaforma originale o vuoi segnalare una risorsa editoriale? Compila il modulo qui sotto per scrivere direttamente alla redazione.
      </p>

      {submitted ? (
        <div role="status" className="p-5 rounded-xl bg-[#F8FAFC] border border-[#16A34A]/40 text-[#0F172A] space-y-3">
          <div>
            <p className="font-semibold text-[#16A34A] mb-1">Messaggio inviato con successo</p>
            <p className="text-sm text-[#475569]">
              Grazie per averci scritto: la tua segnalazione è stata inoltrata alla redazione e ti risponderemo appena possibile.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="text-xs font-semibold text-[#0369A1] hover:text-[#075985] underline"
          >
            Invia un altro messaggio
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4 max-w-xl pt-2">
          {/* Anti-spam honeypot field */}
          <input
            type="text"
            name="_honey"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />
          <div>
            <label htmlFor="contatto-nome" className="block text-xs font-semibold text-[#0F172A] mb-1">
              Nome e cognome
            </label>
            <input
              id="contatto-nome"
              name="name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[42px] px-3.5 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
            />
          </div>
          <div>
            <label htmlFor="contatto-email" className="block text-xs font-semibold text-[#0F172A] mb-1">
              Email
            </label>
            <input
              id="contatto-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[42px] px-3.5 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
            />
          </div>
          <div>
            <label htmlFor="contatto-messaggio" className="block text-xs font-semibold text-[#0F172A] mb-1">
              Messaggio o URL della scheda da verificare
            </label>
            <textarea
              id="contatto-messaggio"
              name="message"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
            />
          </div>
          {error && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#0369A1] hover:bg-[#075985] disabled:opacity-60 rounded-lg transition-colors"
          >
            {submitting ? 'Invio in corso...' : 'Invia segnalazione'}
          </button>
          <p className="text-xs text-[#64748B]">
            Consulta la nostra <Link to="/privacy" className="underline text-[#0369A1]">Privacy Policy</Link>.
          </p>
        </form>
      )}
    </LegalLayout>
  );
}
