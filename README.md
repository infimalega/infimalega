# Infimalega — produzione Cloudflare

## Prova locale

```sh
npm ci
npm run build
npm run db:local
npm run dev
```

Il sito si apre su [localhost:8793](http://127.0.0.1:8793/). L’[area admin](http://127.0.0.1:8793/admin/) mostra il login quando sono configurati GitHub e gli account autorizzati.

## Attivazione dell’admin

L’[anteprima Cloudflare](https://infimalega.infimalega.workers.dev/) usa Workers Free. D1 e Workers KV sono già collegati. Sul Worker, `PUBLIC_ORIGIN` indica l’anteprima e `GITHUB_EDITOR_IDS` autorizza gli account personali `infimalega` e `Dacuj`. I deploy conservano le variabili impostate su Cloudflare.

1. Dal GitHub `infimalega`, apri [New OAuth App](https://github.com/settings/applications/new). Inserisci `Infimalega Admin` come **Application name**, `https://infimalega.infimalega.workers.dev/` come **Homepage URL** e `https://infimalega.infimalega.workers.dev/api/admin/callback` come **Authorization callback URL**. Il login usa il flusso web. Lascia disattivato **Enable Device Flow**.
2. Salva l’app e genera il **Client Secret**. Apri **Settings → Variables and Secrets** del [Worker Infimalega](https://dash.cloudflare.com/24ee99ae9bb73590e4fa7e56a5e5e6bb/workers/services/view/infimalega/production). Aggiungi il Client ID come **Text** con nome `GITHUB_CLIENT_ID` e il Client Secret come **Secret** con nome `GITHUB_CLIENT_SECRET`. Clicca **Deploy**. Inserisci il Client Secret direttamente in Cloudflare.
3. Apri [l’admin](https://infimalega.infimalega.workers.dev/admin/) e accedi con il GitHub `infimalega`. Davide può accedere con `Dacuj`. Per le prove in locale, imposta i valori in `.dev.vars`, escluso da Git, e aggiungi la callback `http://127.0.0.1:8793/api/admin/callback` all’app oppure usa un’app OAuth locale distinta.

## Deploy da GitHub

Il proprietario collega `infimalega/infimalega` scegliendo solo quel repository in **Settings → Builds** del Worker. Usa `main` come branch di produzione, `npm run build` come comando di build e `npx wrangler deploy` come comando di deploy.

La dashboard pubblica su D1 testi, stato dei capi e collegamenti ai media. I nuovi file passano da Workers KV, con un limite di 12 MiB per foto e 25 MiB per video. L’autorizzazione all’admin è distinta dall’accesso al repository. Per revocare l’accesso, rimuovi l’ID GitHub dalla configurazione degli editor e ripubblica la configurazione.

## Dominio

`www.infimalega.com` è collegato a Google Sites e i DNS attuali rispondono da Aruba. Prima del passaggio, importa le modifiche della dashboard precedente conservando la revisione e i dati della riga `content`. Copia gli eventuali caricamenti con i loro metadati e gli stessi nomi. Il proprietario accede al pannello del dominio e copia i record DNS in uso, compresi quelli della posta, prima di delegare la zona a Cloudflare. Dopo il collaudo, collega il dominio al Worker, aggiungi la callback del dominio ufficiale nell’app OAuth, aggiorna `PUBLIC_ORIGIN` in Cloudflare e verifica sito e login in HTTPS.
