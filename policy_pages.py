"""Bilingual notices based on the policy on the original Infimalega site."""

from html import escape

CLOUDFLARE_PRIVACY = "https://www.cloudflare.com/privacypolicy/"
GITHUB_PRIVACY = "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement"
GMAIL_PRIVACY = "https://policies.google.com/privacy"
GOOGLE_TRANSFERS = "https://policies.google.com/privacy/frameworks"
META_PRIVACY = "https://www.facebook.com/privacy/policy/"
GARANTE_COMPLAINT = "https://www.garanteprivacy.it/diritti/come-agire-per-tutelare-i-tuoi-dati-personali/reclamo"


def policy_pages(operator, location, email, navigation):
    person = escape(operator)
    city = escape(location)
    address = escape(email)
    contact = f'<a href="mailto:{address}">{address}</a>'
    hosting_en = f'Cloudflare hosts this website and processes the data needed to deliver and secure it. See <a href="{CLOUDFLARE_PRIVACY}">Cloudflare’s privacy policy</a>.'
    hosting_it = f'Cloudflare ospita il sito e tratta i dati necessari per erogare e proteggere il servizio. Consulta <a href="{CLOUDFLARE_PRIVACY}">l’informativa di Cloudflare</a>.'
    admin_en = f'Authorised editors sign in with GitHub. We use the GitHub account ID and username to check access. A technical session cookie keeps the editor signed in for up to eight hours. The legal basis is our legitimate interest in securing the dashboard. See <a href="{GITHUB_PRIVACY}">GitHub’s privacy statement</a>.'
    admin_it = f'Le persone autorizzate accedono alla dashboard tramite GitHub. Usiamo l’identificativo del profilo e il nome utente per verificare l’accesso. Un cookie tecnico mantiene la sessione per un massimo di otto ore. La base giuridica è il legittimo interesse a proteggere la dashboard. Consulta <a href="{GITHUB_PRIVACY}">l’informativa di GitHub</a>.'

    privacy = {
        "en": [
            ("controller", "Data controller", [
                f"{person}, {city}, is the controller for Infimalega. You can contact the controller at {contact}.",
            ]),
            ("contacting", "Enquiries and correspondence", [
                "When you contact Infimalega by email or on Instagram, we receive the contact information available on that channel and the message and attachments you choose to send. We use these details to answer and follow up on your request. The legal basis is our legitimate interest in handling enquiries under Article 6(1)(f) of the GDPR.",
                "Sending us your information is voluntary. A contact address or account is needed to receive a reply. This site has no public registration, checkout, mailing list or visitor profiling.",
            ]),
            ("browsing", "Browsing and security", [
                "Technical request information such as an IP address, requested page and time is used to deliver pages, diagnose errors and keep the service secure. Our legitimate interest in operating a reliable site is the legal basis. The portfolio briefly keeps navigation state in the browser tab for page transitions.",
                hosting_en,
            ]),
            ("admin-access", "Admin access", [admin_en]),
            ("recipients", "Recipients and transfers outside the EEA", [
                f'We use <a href="{GMAIL_PRIVACY}">Google Gmail</a> for correspondence. <a href="{META_PRIVACY}">Meta</a> handles your activity when you use Instagram. Hosting and communications providers process data to provide those services. Data can also be disclosed where required by law or necessary for a legal claim.',
                f'When providers process data outside the European Economic Area, applicable safeguards include adequacy decisions or standard contractual clauses. See <a href="{GOOGLE_TRANSFERS}">Google’s transfer safeguards</a> and the hosting terms above. You can request details or a copy of applicable safeguards from {contact}.',
            ]),
            ("retention", "Retention", [
                "Correspondence is kept while we handle the enquiry and its follow-up, and longer when required by law or needed for a dispute. The use and retention of technical logs depend on the security and troubleshooting need and the applicable hosting arrangements.",
            ]),
            ("rights", "Your rights", [
                f'Under Articles 15–22 of the GDPR, you may ask for access, correction, erasure or restriction of your personal data and object to processing based on legitimate interests. Where applicable, you may request portability or withdraw consent without affecting prior processing. Send requests to {contact}.',
                f'You can also lodge a complaint with a supervisory authority, including the <a href="{GARANTE_COMPLAINT}">Italian Data Protection Authority</a>.',
            ]),
        ],
        "it": [
            ("controller", "Titolare del trattamento", [
                f"{person}, Mariglianella, Italia, è il titolare del trattamento per Infimalega. Puoi contattarlo a {contact}.",
            ]),
            ("contacting", "Richieste e corrispondenza", [
                "Quando contatti Infimalega per email o su Instagram, riceviamo i recapiti disponibili su quel canale, il messaggio e gli eventuali allegati che scegli di inviare. Usiamo questi dati per rispondere alla tua richiesta e seguirne gli sviluppi. La base giuridica è il legittimo interesse alla gestione delle richieste, ai sensi dell’articolo 6, paragrafo 1, lettera f) del GDPR.",
                "Fornire i dati è facoltativo. Per ricevere una risposta serve un recapito o un account su cui ricontattarti. Il sito non prevede registrazione pubblica, acquisti online, newsletter o profilazione dei visitatori.",
            ]),
            ("browsing", "Navigazione e sicurezza", [
                "I dati tecnici della richiesta, come indirizzo IP, pagina richiesta e orario, servono a mostrare le pagine, individuare errori e proteggere il servizio. La base giuridica è il nostro legittimo interesse al funzionamento sicuro del sito. Il portfolio conserva brevemente nella scheda del browser lo stato necessario alle transizioni tra le pagine.",
                hosting_it,
            ]),
            ("admin-access", "Accesso amministrativo", [admin_it]),
            ("recipients", "Destinatari e trasferimenti fuori dallo SEE", [
                f'Per la corrispondenza usiamo <a href="{GMAIL_PRIVACY}">Google Gmail</a>. <a href="{META_PRIVACY}">Meta</a> gestisce l’attività svolta su Instagram. I fornitori di hosting e comunicazione trattano i dati per erogare i rispettivi servizi. I dati possono anche essere comunicati quando richiesto dalla legge o necessario per una controversia.',
                f'Quando un fornitore tratta dati fuori dallo Spazio economico europeo, le garanzie applicabili possono includere decisioni di adeguatezza o clausole contrattuali standard. Consulta <a href="{GOOGLE_TRANSFERS}">le garanzie di Google</a> e le condizioni del fornitore di hosting indicate sopra. Puoi chiedere dettagli o una copia delle garanzie applicabili scrivendo a {contact}.',
            ]),
            ("retention", "Conservazione", [
                "Conserviamo la corrispondenza per il tempo necessario a gestire la richiesta e il seguito. Possiamo conservarla più a lungo quando lo richiede la legge o per gestire una controversia. L’uso e la conservazione dei log tecnici dipendono dalle esigenze di sicurezza e diagnosi e dalle condizioni del fornitore di hosting.",
            ]),
            ("rights", "I tuoi diritti", [
                f'Ai sensi degli articoli 15–22 del GDPR puoi chiedere accesso, rettifica, cancellazione e limitazione del trattamento, e opporti al trattamento fondato sul legittimo interesse. Nei casi previsti puoi chiedere la portabilità o revocare il consenso senza pregiudicare il trattamento precedente. Per esercitare i diritti, scrivi a {contact}.',
                f'Puoi anche proporre reclamo a un’autorità di controllo, tra cui il <a href="{GARANTE_COMPLAINT}">Garante per la protezione dei dati personali</a>.',
            ]),
        ],
    }
    legal = {
        "en": [
            ("operator", "Site operator", [f'{person} · {city} · {contact}']),
            ("archive", "The archive", [
                "Infimalega is an independent fashion project. The archive documents individual pieces. Available and Archived describe their status in the catalogue. You can ask about a piece through Contact.",
            ]),
            ("content", "Use of site materials", [
                "Rights in photographs, films, graphics and text belong to their respective rights holders. Contact us for permission to reproduce, republish or systematically collect and reuse material, unless applicable law allows the use.",
                f'For a question about rights, credits or published material, write to {contact}.',
            ]),
        ],
        "it": [
            ("operator", "Gestore del sito", [f'{person} · Mariglianella, Italia · {contact}']),
            ("archive", "L’archivio", [
                "Infimalega è un progetto di moda indipendente. L’archivio documenta capi unici. Available e Archived indicano lo stato del capo a catalogo. Per informazioni su un pezzo, puoi scriverci tramite Contact.",
            ]),
            ("content", "Uso dei materiali del sito", [
                "I diritti su fotografie, filmati, grafiche e testi appartengono ai rispettivi titolari. Per riprodurre, ripubblicare o raccogliere sistematicamente e riutilizzare i materiali, chiedi l’autorizzazione, fatti salvi gli usi consentiti dalla legge.",
                f'Per domande su diritti, crediti o materiali pubblicati, scrivi a {contact}.',
            ]),
        ],
    }
    for kind, copies, titles in (
        ("privacy", privacy, {"en": "Privacy policy", "it": "Informativa privacy"}),
        ("legal", legal, {"en": "Legal notice", "it": "Note legali"}),
    ):
        for lang, sections in copies.items():
            suffix = "-it" if lang == "it" else ""
            other_lang = "en" if lang == "it" else "it"
            other_suffix = "-it" if lang == "en" else ""
            alternate = "Italiano" if lang == "en" else "English"
            other_kind = "legal" if kind == "privacy" else "privacy"
            other_title = {
                "en": {"legal": "Legal notice", "privacy": "Privacy policy"},
                "it": {"legal": "Note legali", "privacy": "Informativa privacy"},
            }[lang][other_kind]
            title = titles[lang]
            content = "\n".join(
                f'<section id="{anchor}"><h2>{heading}</h2>' +
                "".join(f"<p>{paragraph}</p>" for paragraph in paragraphs) +
                "</section>" for anchor, heading, paragraphs in sections
            )
            yield f"{kind}{suffix}.html", title, lang, f"""
{navigation}
<main class="policy-content" aria-labelledby="{kind}-title">
  <header>
    <h1 id="{kind}-title">{title}</h1>
    <a class="policy-language" href="{kind}{other_suffix}.html" hreflang="{other_lang}" lang="{other_lang}">{alternate}</a>
  </header>
  {content}
  <footer class="policy-links"><a href="{other_kind}{suffix}.html">{other_title}</a><a href="contatti.html">Contact</a></footer>
</main>"""
