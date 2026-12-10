# Infimalega — produzione Cloudflare

## Prova locale

```sh
npm ci
npm run build
npm run db:local
npm run dev
```

Il sito si apre su [localhost:8793](http://127.0.0.1:8793/). L’[area admin](http://127.0.0.1:8793/admin/) mostra il login quando sono configurati GitHub e gli account autorizzati.

## Account e prima pubblicazione

1. Il proprietario crea un repository privato su GitHub e invita **Dacuj**. Collega il repository a Workers Builds nel suo account Cloudflare, sul piano Workers Free. Comando di build `npm run build`, comando di deploy `npx wrangler deploy`.
2. Nel suo account Cloudflare crea un database D1 e uno spazio Workers KV. Sostituisci gli identificativi di prova in `wrangler.jsonc` e applica le migrazioni al database scelto. Configura prima un indirizzo di prova, con risorse separate da quelle definitive se vengono usate entrambe contemporaneamente.
3. Registra un’app OAuth nel GitHub del proprietario. Imposta come callback l’origine di prova seguita da `/api/admin/callback`. Aggiungi la callback del dominio ufficiale al momento del passaggio. Per usare la prova in locale, registra anche `http://127.0.0.1:8793/api/admin/callback` o usa un’app OAuth di prova distinta.
4. Imposta `PUBLIC_ORIGIN` sull’origine autorizzata, senza barra finale, `GITHUB_CLIENT_ID` sul client ID dell’app e `GITHUB_EDITOR_IDS` sugli ID numerici GitHub dei due editor, separati da virgola. Imposta `GITHUB_CLIENT_SECRET` nei segreti del Worker. In locale, gli stessi valori possono andare in `.dev.vars`, che è escluso da Git.
5. Prima di collegare il dominio, importa il contenuto salvato dalla dashboard attuale conservando revisione e dati della riga `content`. Se ci sono caricamenti già pubblicati, copia i file e i relativi metadati mantenendo i nomi degli oggetti. Verifica contenuti, accesso dei due editor, caricamenti e riproduzione dei video in Safari.

La dashboard pubblica su D1 testi, stato dei capi e collegamenti ai media. I nuovi file passano da Workers KV, con un limite di 12 MiB per foto e 25 MiB per video. L’autorizzazione all’admin è distinta dall’accesso al repository. Per revocare l’accesso, rimuovi l’ID GitHub dalla configurazione degli editor e ripubblica la configurazione.

## Dominio

`www.infimalega.com` è collegato a Google Sites e i DNS attuali rispondono da Aruba. Il proprietario deve accedere al pannello che gestisce il dominio per predisporre il passaggio. Prima di delegare la zona a Cloudflare, copia i record in uso, compresi quelli della posta. Collega il dominio al Worker dopo il collaudo e verifica in HTTPS sia il sito sia l’admin dal nuovo indirizzo.
