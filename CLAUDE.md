# Gestionale Micieli Franceschina — istruzioni per Claude

Rispondi sempre in **italiano**. Lo sviluppatore è **Daniel**: sviluppa il progetto per un'azienda reale e allo stesso tempo impara C# e lo sviluppo full-stack. Leggi la sezione "Modo di lavorare" prima di scrivere codice.

## Il progetto

App gestionale per il titolare di un'azienda di **termoidraulica**. Tiene il conto di ricambi e materiale presenti su ogni **furgone** di assistenza e lo avvisa quando un articolo scende alla **soglia minima**, così può riordinarlo dai fornitori.

- **Un solo utente**, il titolare, che la usa **dal telefono Android** come app web installabile (PWA). Login con nome utente e password (tabella `utente`), **acceso solo online**: in sviluppo è spento (`Accesso:Attivo` in `appsettings.Development.json`) e il nome arriva da `Accesso:NomeUtente`.
- **Deve essere guidata**: si parte da quello che si vuole fare (home) e ogni schermata fa una sola domanda.
- **2 furgoni**, nessun magazzino, nessun fornitore da gestire.
- Tutto **in cloud**: niente database in locale, nemmeno in sviluppo. Server in UE, login, backup giornalieri.
- **Fuori dalla v1:** magazzino, fornitori, clienti e interventi, matricole, più utenti, uso offline, codici a barre.

## Stack

| Livello | Tecnologia |
|---|---|
| Database | PostgreSQL su **Neon** (piano Free, AWS Europe, Francoforte) |
| Backend | **ASP.NET Core Web API, .NET 10 LTS**, EF Core 10, Npgsql 10, `EFCore.NamingConventions` (snake_case) |
| Frontend | **React 19 + Vite 8** (JavaScript, niente TypeScript), **React Router 8**, icone **lucide-react**, linter **Oxlint**, Node.js 26 LTS |
| Messa online | un solo container Docker: l'API serve anche il frontend (provider da scegliere) |
| Codice | GitHub `aurellod/SoftwareGestionale`, branch `main`. **Il repository è pubblico** |

Versioni da rispettare:
- I pacchetti EF Core devono avere la stessa versione principale di .NET (10). Non aggiungere pacchetti NuGet senza fissare la versione.
- `dotnet-ef` è fissato alla 10.0.10 in `.config/dotnet-tools.json` (`dotnet tool restore`).
- React Router 8: il pacchetto è **`react-router`**. `react-router-dom` non esiste più.

## Struttura del repository

```
.config/dotnet-tools.json     dotnet-ef 10.0.10
.gitattributes                * text=auto (Git salva LF; su Windows i file sono CRLF)
.dockerignore                 cosa non entra nell'immagine (bin, obj, node_modules, dist, media...)
Dockerfile                    immagine unica: Node costruisce l'app, .NET pubblica l'API, l'app va in wwwroot
Gestionale.slnx
documentoFunzionale.pdf
src/Gestionale.Api/           backend
  Entities/                   Categoria, Articolo, Ubicazione, Giacenza, Movimento, Utente, Enum.cs
  Data/GestionaleDbContext.cs
  Data/Configurations/        un file di configurazione EF per entità (chiavi e relazioni esplicite)
  Migrations/                 20261125185247_CreazioneIniziale (applicata sul branch dev)
  Dtos/                       un file per risorsa: XxxDto (risposta) + XxxRequest (richiesta)
  Controllers/                Accesso, Categorie, Ubicazioni, Articoli, Giacenze, Movimenti
  Servizi/RegoleRiordino.cs   regola R4
  Servizi/PrimoUtente.cs      all'avvio crea l'utente se manca (nome e password dalla configurazione)
  Gestionale.Api.http         richieste di prova manuali (host http://localhost:5165)
src/Gestionale.Web/           frontend
  index.html                  titolo, colore della barra di Android, favicon, manifest, apple-touch-icon
  vite.config.js              proxy /api -> http://localhost:5165
  public/logo.png             logo dell'intestazione (l'originale è in media/)
  public/manifest.webmanifest nome "Gestionale", icone, standalone: serve per "Aggiungi a schermata Home"
  public/icone/               icone quadrate su fondo bianco: 192, 512, maskable 512 (logo nel cerchio centrale), apple-touch 180
  src/main.jsx                avvio (StrictMode + BrowserRouter) e import di style.css
  src/App.jsx                 intestazione (il logo porta alla home), percorsi, menu in basso
  src/config.js               nome dell'app e dell'azienda
  src/sessione.js             sessione: useStatoSessione() (solo App), useSessione() nelle schermate
  src/style.css               tutto lo stile, 12 sezioni numerate (variabili dei colori nella 1)
  src/api.js                  getJson(url), invia(url, metodo, dati); su 401 avvisa la sessione
  src/hooks.js                useDati(url), useAzione()
  src/formato.js              numeri e date in italiano, leggiNumero/scriviNumero, quantitaIntera, descriviMovimento
  src/componenti/             Messaggi (Errore, Conferma, Caricamento), Indietro, IconaMovimento, CampoQuantita, FinestraConferma, Benvenuto
  src/schermate/              una schermata per file
media/                        originali dell'azienda (logo)
```

## Comandi (Windows, PowerShell)

Servono due terminali.

```powershell
# Terminale 1 — API, dalla cartella principale del repository
dotnet run --project src/Gestionale.Api --launch-profile http     # http://localhost:5165

# Terminale 2 — frontend, SEMPRE da src\Gestionale.Web (lì c'è package.json)
cd src\Gestionale.Web
npm install
npm run dev            # http://localhost:5173
npm run dev -- --host  # anche dal telefono sulla stessa rete Wi-Fi
npm run lint           # Oxlint
npm run build          # file statici in dist/

# Migrazioni EF, dalla cartella principale
dotnet tool restore
dotnet ef migrations add NomeMigrazione --project src/Gestionale.Api
dotnet ef database update --project src/Gestionale.Api

# Solo con il login acceso: utente creato al primo avvio se la tabella è vuota (password scritta da Daniel, mai in chat né in un file)
dotnet user-secrets set "PrimoUtente:Nome" "Emanuele" --project src/Gestionale.Api
dotnet user-secrets set "PrimoUtente:Password" "<password>" --project src/Gestionale.Api
```

```powershell
# Prova "come online" senza Docker: l'API serve anche l'app su http://localhost:5165
cd src\Gestionale.Web; npm run build; cd ..\..
Copy-Item -Recurse src\Gestionale.Web\dist src\Gestionale.Api\wwwroot   # wwwroot è in .gitignore
dotnet run --project src/Gestionale.Api --launch-profile http
Remove-Item -Recurse src\Gestionale.Api\wwwroot                            # a prova finita
Remove-Item -Recurse -Force src\Gestionale.Api\bin, src\Gestionale.Api\obj  # e anche bin e obj (vedi sotto)

# Con Docker Desktop (facoltativo), dalla cartella principale
docker build -t gestionale .
```

Problemi già incontrati:
- **"npm.ps1 non può essere caricato":** si risolve con `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` (già fatto sul PC di Daniel).
- **"Found another Vite dev process":** c'è un Vite ancora acceso. Fermalo con Ctrl+C nel suo terminale, oppure con `Stop-Process -Id <PID>`. Non usare `--bypass-lock`.
- **Modifiche al C#:** l'API va fermata e riavviata, altrimenti non si applicano.
- **Errore con il percorso di `wwwroot` (e poi "Unable to resolve service for type DbContextOptions") dopo aver cancellato `wwwroot`:** in sviluppo .NET si ricorda le cartelle dei file statici in un elenco creato dalla build (`staticwebassets.runtime.json` in `bin`/`obj`), che punta ancora alla cartella cancellata. Si risolve cancellando `bin` e `obj` di `Gestionale.Api` e lanciando `dotnet build` prima di `dotnet ef`, che da solo non ripristina i pacchetti (errore NETSDK1004, `project.assets.json` non trovato) (14 dic, durante la migrazione su `production`).

## Database (Neon) e credenziali

- **Branch:** `production` contiene i dati veri, `dev` serve allo sviluppo.
- **Database e ruolo:** su ogni branch c'è il database `gestionale`, di proprietà del ruolo dedicato `gestionale_app`. `neondb_owner` è l'amministratore: non si usa nell'app e non si elimina.
- **Prima del rilascio:** ruolo e database vanno creati anche su `production`.
- **Connessioni:**
  - diretta (host **senza** `-pooler`) per migrazioni EF, `pg_dump` e DBeaver;
  - pooled (host **con** `-pooler`) per l'app online.
- **Credenziali:** mai nel codice né su Git, perché il repository è pubblico.
  - In sviluppo stanno in `dotnet user-secrets`, chiave `ConnectionStrings:Gestionale`.
  - In produzione stanno nelle variabili d'ambiente.
  - Se una stringa di connessione finisce in chat o in un file, va considerata compromessa: password da rigenerare su Neon (Roles → Reset password).
- **Login (`Accesso:Attivo`):** `true` in `appsettings.json` (online), `false` in `appsettings.Development.json` (sviluppo, richiesta di Daniel del 14/12: in locale non serve). Con il login spento non c'è fallback policy, `GET /accesso/io` risponde sempre con `Accesso:NomeUtente` e `accessoAttivo: false`, l'app non mostra né l'accesso né Esci.
- **Utente:** con il login acceso, creato all'avvio da `Servizi/PrimoUtente.cs` se la tabella `utente` è vuota, con `PrimoUtente:Nome` e `PrimoUtente:Password` (user-secrets in sviluppo, variabili d'ambiente `PrimoUtente__Nome` e `PrimoUtente__Password` online). La password è salvata come hash (`PasswordHasher` di ASP.NET Identity), almeno 8 caratteri. Per cambiarla: cancellare la riga in `utente` (DBeaver), cambiare il segreto e riavviare.
- **Senza la stringa di connessione l'API non parte.** In un ambiente senza i segreti di Daniel, il frontend si prova con un'API finta (vedi "Verifiche").

## Convenzioni di nomenclatura

### Backend
- **Classi e proprietà** in PascalCase italiano.
- **Chiave primaria:** `Id` + nome della classe (`IdCategoria`). La chiave esterna ha lo stesso nome della chiave a cui punta.
- **Campi generici** prefissati con il nome dell'entità: `NomeArticolo`, `TipoMovimento`, `NomeUbicazione`.
- **Colonne del database** in snake_case (`id_categoria`), generato da `UseSnakeCaseNamingConvention()`.
- **Chiavi e relazioni** si dichiarano esplicitamente in `Data/Configurations`, perché EF non riconosce da solo il formato `IdX`.
- **Date** sempre in UTC.
- **Controller:**
  - risposte sempre con DTO, mai con le entità;
  - errori di regola con `Problem(messaggio in italiano, statusCode)`;
  - validazione con data annotations e messaggi in italiano.

### Frontend
- Nomi di file, componenti, funzioni e variabili in italiano: `NuovoArticolo`, `caricamento`, `segnaOrdinato`.
- **Chiamate all'API:**
  - si usano solo `getJson`/`invia` di `api.js`, con indirizzi relativi `/api/...` (il proxy di Vite in sviluppo, lo stesso host in produzione);
  - gli errori diventano eccezioni con il messaggio dell'API (`detail`, oppure `errors` per la validazione).
- **Hook personalizzati:** per caricare dati `useDati(url)`, che restituisce `{ dati, caricamento, errore, ricarica, setDati }`; per salvare `useAzione()` (`esegui` restituisce `true`/`false`).
- **Stato:**
  - mai modificare lo stato direttamente: si usano `.map()`/`.filter()` e `{ ...oggetto, campo }`;
  - i dati derivati si calcolano nel render, non si mettono in uno stato.
- **Indirizzi:** ogni schermata ha il suo indirizzo. I filtri e i precompilati stanno nella query string.
- **Formato:** numeri e date con `formato.js` (formato italiano).
- **Aspetto:** usa le classi di `style.css` (`pulsante` + `pulsante-primario`/`-pericolo`/`-piccolo`/`-blocco`, `scheda`, `elenco` + `riga`, `etichetta-rossa`/`-arancio`/`-grigia`, `modulo` + `campo`, `tessera`, `info`, `vuoto`) e le variabili dei colori. Niente stili in linea (`style={{…}}`) e niente librerie UI.
- **Quantità:** sempre con `CampoQuantita` (testo + pulsanti − e +), mai `<input type="number">`: la rotellina del mouse e le frecce cambiavano il valore di nascosto. Pezzi e confezioni solo interi.
- **Percorsi guidati:** una schermata, una domanda; dopo la conferma una schermata di esito con il passo successivo ("Usa un altro pezzo") e "Torna alla home". I movimenti partono dal punto giusto (pezzo sul furgone, lista da ordinare), non da un modulo generico.
- **Messaggi:** errori e conferme con `Errore`/`Conferma` di `componenti/Messaggi.jsx`; "indietro" con `componenti/Indietro.jsx`.
- **Eliminazioni:** sempre con il popup `componenti/FinestraConferma.jsx` (`<dialog>` nativo, si chiude con Annulla, Esc o toccando fuori), mai `window.confirm`. Il testo dice cosa si cancella insieme.
- **Commenti:** brevi. Daniel accorcia quelli lunghi.

## Regole di dominio (valgono in API, database e interfaccia)

- **R1 — Solo tramite movimenti.** La quantità cambia solo con un movimento. Movimento e giacenza si salvano nella stessa transazione.
- **R2 — Mai sotto zero.** L'API rifiuta con 409 e un messaggio chiaro; nel database c'è il vincolo `ck_giacenza_quantita`. Gli errori di conteggio si sistemano con una correzione.
- **R3 — Soglia per furgone.** Ogni coppia articolo/furgone ha la sua soglia, maggiore o uguale a 0.
- **R4 — Stato di riordino** (`Ok`, `DaOrdinare`, `Ordinato`), in `RegoleRiordino.AggiornaStato`:
  - `Ok` → `DaOrdinare` quando quantità ≤ soglia, con una sola notifica;
  - `DaOrdinare` → `Ordinato` a mano;
  - qualsiasi stato → `Ok` quando quantità > soglia;
  - si ricalcola anche quando cambia la soglia.
- **R5 — Direzione.** La quantità di un movimento è sempre positiva. Vincolo `ck_movimento_direzione`:
  - carico: solo destinazione;
  - uso: solo origine;
  - trasferimento: origine e destinazione, diverse tra loro;
  - correzione: destinazione se aumenta, origine se diminuisce.
- **R6 — Disattivare oppure eliminare.** Articoli e furgoni si possono disattivare (`Attivo = false`):
  - spariscono da elenchi e scelte, comprese le giacenze e la lista "Da ordinare";
  - restano nello storico dei movimenti.
- **Eliminazione senza vincoli (CR dell'11 dicembre 2026, in prova):** articoli, categorie e furgoni si eliminano in qualsiasi momento, dopo il popup di avviso. In una transazione si cancella tutto il contenuto collegato:
  - articolo: i suoi movimenti, le sue giacenze, l'articolo;
  - furgone: i suoi movimenti (compresi gli spostamenti con altri furgoni), le sue giacenze, il furgone. Le quantità degli altri furgoni non cambiano;
  - categoria: movimenti e giacenze dei suoi articoli, gli articoli, la categoria;
  - le chiavi esterne restano `RESTRICT`: i figli si cancellano a mano, in ordine, con `ExecuteDeleteAsync`.
  - **Le regole precedenti sono commentate nel codice** (cerca `CR 11/12`): articolo eliminabile solo se mai usato (409 "usa Disattiva"), furgone solo se disattivato (409). Daniel decide se ripristinarle dopo la prova di Emanuele.
- Lo storico dei movimenti non si modifica: non ci sono PUT né DELETE sui movimenti. Si cancellano solo insieme all'articolo, al furgone o alla categoria eliminati.

## API (tutte sotto `/api`, JSON in camelCase, enum come stringhe)

**Con il login acceso (online) tutte le API richiedono l'accesso** (fallback policy in `Program.cs`): senza il cookie `gestionale_sessione` rispondono 401. Fanno eccezione `entra`, `esci` e `io`. In sviluppo il login è spento.

| Risorsa | Endpoint |
|---|---|
| Accesso | `POST /accesso/entra` (`{nomeUtente, password}`, crea il cookie: HttpOnly, SameSite=Strict, Secure online, 30 giorni rinnovati a ogni uso; 401 se sbagliati; al massimo 5 tentativi al minuto, poi 429), `POST /accesso/esci`, `GET /accesso/io` (`{nomeUtente, accessoAttivo}`; 401 se il login è acceso e nessuno è collegato) |
| Categorie | `GET /categorie`, `GET /categorie/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` (elimina anche articoli, giacenze e movimenti) |
| Ubicazioni | `GET /ubicazioni?includiDisattivate=`, `GET /{id}`, `POST`, `PUT /{id}`, `POST /{id}/disattiva`, `POST /{id}/riattiva`, `DELETE /{id}` (elimina anche giacenze e movimenti) |
| Articoli | `GET /articoli?idCategoria=&cerca=&includiDisattivati=` (con `quantitaTotale`), `GET /{id}`, `POST`, `PUT /{id}`, `POST /{id}/disattiva`, `POST /{id}/riattiva`, `DELETE /{id}` (elimina anche giacenze e movimenti) |
| Giacenze | `GET /giacenze?idUbicazione=&idArticolo=` (senza disattivati), `GET /giacenze/da-ordinare?includiOrdinati=`, `PUT /giacenze/{idArticolo}/{idUbicazione}/soglia` (la crea con quantità 0 se non esiste), `POST /giacenze/{idArticolo}/{idUbicazione}/ordinato` |
| Movimenti | `GET /movimenti?idArticolo=&idUbicazione=&dal=&al=` (al massimo 200, dal più recente), `GET /{id}`, `POST /movimenti` |

Unità di misura accettate: `pz`, `m`, `kg`, `l`, `conf`. Per ora la notifica di R4 è solo una riga nel log: le notifiche push arriveranno al passo 5.

## Schermate del frontend

Menu in basso: **Home, Furgoni, Da ordinare, Storico, Articoli**.

| Indirizzo | File | Cosa fa |
|---|---|---|
| `/` | `Home.jsx` | saluto, avviso da ordinare, 4 azioni grandi (Usa materiale, Carica materiale, Nuovo articolo, Da ordinare), altre voci |
| `/furgoni` | `Furgoni.jsx` | elenco dei furgoni; con `?azione=usa` o `?azione=carica` è il primo passo del percorso |
| `/furgoni/gestione` | `GestioneFurgoni.jsx` | aggiungi, modifica, disattiva, riattiva, elimina (sempre, con popup) |
| `/furgoni/:idUbicazione` | `GiacenzeFurgone.jsx` | cosa c'è sul furgone, con ricerca; con `?azione=usa` il tocco su un pezzo va dritto a "Usa" |
| `/furgoni/:idUbicazione/carica` | `CaricaMateriale.jsx` | "Cosa è arrivato?": scelta dal catalogo o articolo nuovo |
| `/furgoni/:idUbicazione/pezzo/:idArticolo` | `Pezzo.jsx` | scheda del pezzo: Usa, Carica, Sposta, Correggi, soglia, storico |
| `/furgoni/:idUbicazione/pezzo/:idArticolo/:azione` | `AzionePezzo.jsx` | una domanda (`usa`, `carica`, `sposta`, `correggi`, `soglia`) e poi l'esito |
| `/da-ordinare` | `DaOrdinare.jsx` | "Da ordinare" con "Ordinato"; "Già ordinati" con "Arrivato: registra il carico" |
| `/movimenti` | `Storico.jsx` | storico con filtri `?idUbicazione=&idArticolo=&dal=&al=` |
| `/articoli` | `Articoli.jsx` | catalogo, ricerca, filtro `?categoria=` |
| `/articoli/nuovo` | `NuovoArticolo.jsx` | 3 passi: dati (categoria al volo) → furgone, quantità e soglia → fatto; `?furgone=` preseleziona |
| `/articoli/:idArticolo` | `SchedaArticolo.jsx` | modifica, dove si trova, storico, disattiva, elimina (sempre, con popup) |
| `/categorie` | `Categorie.jsx` | crea, rinomina, elimina (anche con articoli, con popup che li conta) |

- **Correzione per conteggio:** l'utente scrive la quantità contata, l'app calcola la differenza con quella registrata e invia una correzione in più o in meno, come vuole R5.
- **Carico con soglia:** quando un articolo arriva su un furgone con una soglia, prima il carico e poi la soglia, così non parte un avviso "da ordinare" inutile.

## Modo di lavorare (importante)

- **Lo scopo è doppio:** un programma utile **e** imparare. Daniel conosce C#; React e JavaScript sono nuovi per lui.
- **Per i concetti nuovi:** spiega con un esempio, fai un paragone con C# quando aiuta (`.map` ≈ LINQ `Select`, `Promise.all` ≈ `Task.WhenAll`, `{...g}` ≈ `with` sui record), poi lascia che Daniel scriva il resto.
- **Per configurazione e codice ripetitivo:** fornisci il codice pronto, che Daniel riscrive e adatta.
- **Quando Daniel chiede esplicitamente** di fare tutto ("completa tutto", "vai avanti fino a…"), scrivi direttamente il codice. Prima di consegnarlo verificalo con lint, build e una prova nel browser, poi spiega cosa hai fatto.
- **Prima di una prova Daniel chiede di "controllare tutto":** leggi i file, segnala gli errori con il perché e la correzione riga per riga.
- **Git:** commit dopo ogni passo completato. Il commit lo fa Daniel, a meno che non chieda diversamente.
- **Pulizia:** Daniel vuole un progetto pulito, solo lo stretto necessario. Niente file o dipendenze in più senza motivo.
- **Documentazione:** tieni aggiornata la specifica quando cambiano decisioni, regole o stato.

## Verifiche prima di consegnare

- **Frontend:** `npm run lint` senza avvisi e `npm run build` senza errori.
- **Prova nel browser:**
  - con l'API vera quando è possibile;
  - l'ultima prova (14 dicembre 2026, sera) ha cinque giri: accesso, 13 controlli; percorsi guidati, 25; gestione, 14; eliminazioni e popup, 28; benvenuto, 4. Tutti superati. L'API finta ha l'utente Emanuele con password di prova e richiede la sessione come quella vera;
  - altrimenti con un'API finta che riproduce le regole dei controller, provata con Playwright. Così sono stati verificati i sotto-passi 4.5–4.8: 34 controlli su tutte le schermate, nessun errore JavaScript.
  - Dopo una prova con l'API finta va **sempre fatta anche una prova a mano con l'API vera**.
- **Backend:** compilazione e richieste del file `.http`.

## Cronologia

| Data | Cosa |
|---|---|
| 6–9 nov 2026 | Analisi e specifica funzionale v1: ambito ridotto (1 utente, 2 furgoni, PWA Android), stack C# + React + PostgreSQL in cloud |
| nov 2026 | Neon: progetto a Francoforte, branch `dev`, ruolo `gestionale_app`, database `gestionale` |
| 25 nov 2026 | Commit "Struttura iniziale": 5 entità, DbContext con configurazioni, migrazione `CreazioneIniziale` applicata su `dev` |
| 3 dic 2026 | Regole R2 e R6 confermate. Documento delle entità e documento delle API. Commit API Categorie e Ubicazioni |
| 4 dic 2026 | Commit API Articoli, Giacenze, Movimenti e regole di riordino (R4): backend completo |
| 6–7 dic 2026 | Inizio frontend: Node.js 26 LTS, progetto Vite + React ripulito, proxy `/api`, Oxlint |
| 8 dic 2026 | Prima schermata (furgoni e giacenze). `.gitattributes`. Filtro R6 in `GiacenzeController` (niente articoli né ubicazioni disattivati) |
| 10 dic 2026 | Navigazione con React Router 8, lista "Da ordinare" (commit "Avanzamento sviluppo schermate e comportamento"). Poi sotto-passi 4.5–4.8 scritti da Claude e provati: movimenti, storico, catalogo, categorie, furgoni, soglie, `hooks.js`, `formato.js` |
| 11 dic 2026 | Nome "Gestionale Micieli Franceschina". Design con i colori del logo (`style.css`, icone, menu in basso). Su richiesta di Daniel l'app diventa guidata: home, percorsi Usa/Carica/Nuovo articolo, scheda del pezzo, campo quantità con − e + (risolto 8 → 8,98). Tolto il modulo Movimento generico |
| 11 dic 2026 (sera) | Istruzioni per svuotare il database `dev` e provare sul PC. Eliminazione dei furgoni disattivati e delle categorie con articoli (tutto in transazione), popup `FinestraConferma` al posto di `window.confirm`. Manifest e icone quadrate del logo per la schermata Home del telefono. CR: articoli, categorie e furgoni eliminabili in qualsiasi momento (regole precedenti commentate). Commit "Sviluppo frontend, flusso di lavoro webapp e grafica." |
| 14 dic 2026 | Schermata di benvenuto `componenti/Benvenuto.jsx` (stato + `useEffect` con timer, animazione nel CSS), scritta da Claude su richiesta di Daniel; Daniel porta il timer a 1,8 s. Commit "Schermata di benvenuto". Passo 4 completo |
| 14 dic 2026 (sera) | Login scritto da Claude: entità `Utente`, `AccessoController` (entra, esci, io), cookie di sessione, tutte le API protette, limite di 5 tentativi al minuto, primo utente dai segreti. Frontend: schermata `Accesso`, `sessione.js`, nome dell'utente dall'account, Esci nella home. Migrazione `AggiuntaUtente` da creare e applicare da Daniel. Poi, su richiesta di Daniel, login spento in sviluppo e acceso online con l'interruttore `Accesso:Attivo` (commit "Schermata di login attivabile"). Poi preparazione per la messa online: file statici e fallback in `Program.cs`, chiavi Data Protection nel database, `Dockerfile` e `.dockerignore` |

## Stato e prossimi passi

0. **Preparazione per la messa online (14 dic, scritta da Claude):**
   - `Program.cs`: l'API serve i file di `wwwroot` (`UseDefaultFiles`, `UseStaticFiles` con `index.html` senza cache e `/assets` in cache per un anno), `/api/...` sconosciuti → 404, ogni altro indirizzo → `index.html` con `MapFallbackToFile(...).AllowAnonymous()` (anche col login acceso: la schermata di accesso è nell'app);
   - Data Protection con le chiavi nel database (`PersistKeysToDbContext`, pacchetto `Microsoft.AspNetCore.DataProtection.EntityFrameworkCore` 10.0.10, tabella `data_protection_keys`): così il cookie di accesso resta valido anche quando il provider riavvia l'app. Migrazione `ChiaviAccesso` da creare e applicare da Daniel;
   - `Dockerfile` in tre fasi (node:26-alpine, dotnet/sdk:10.0, dotnet/aspnet:10.0), porta 8080, `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true` (l'API vede l'https del proxy del provider), utente senza privilegi;
   - provato qui solo il frontend costruito, servito come farà l'API (cache, indirizzi diretti, manifest): il C# e il Dockerfile li verifica Daniel.
1. **Prova di Emanuele** con l'API vera e sul telefono. Dopo, Daniel decide se tenere l'eliminazione senza vincoli o ripristinare le regole commentate (`CR 11/12`).
2. **Login:** in sviluppo è spento; migrazione `AggiuntaUtente` applicata su `dev` (commit "Schermata di login attivabile"). I segreti `PrimoUtente` servono solo per provare il login acceso.
3. Ordine consigliato: **passo 6 prima delle notifiche push**, che sul telefono funzionano solo con HTTPS (e solo con HTTPS l'icona sulla Home diventa un'app vera).
4. **Passo 5:**
   - PWA installabile: manifest e icone fatti (11 dic); manca il service worker. L'installazione vera (senza barra del browser e senza il badge di Chrome sull'icona) richiede HTTPS, quindi arriva con la messa online;
   - notifiche push: tabella `push_subscription` e nuova migrazione, chiavi VAPID, invio dall'API quando `AggiornaStato` restituisce `true`.
5. **Passo 6:**
   - login fatto (14 dic), acceso online da `appsettings.json`: decidere alla messa online se tenerlo (consigliato: senza, chiunque trovi l'indirizzo può vedere ed eliminare i dati) e quanto far durare la sessione;
   - preparazione fatta (punto 0): file statici, fallback, Data Protection, Dockerfile;
   - **provider (14 dic): Render, istanza Free, senza carta** (512 MB, 0,1 CPU, regione Frankfurt, non modificabile dopo la creazione; si spegne dopo 15 minuti senza traffico e impiega circa un minuto a ripartire; 750 ore gratuite al mese, 500 minuti di build al mese). Prima scelta Koyeb scartata: da febbraio 2026, con l'ingresso in Mistral, non accetta più nuovi utenti sui piani gratuiti. Se Render risulta limitante si passa a Google Cloud Run nella regione **europe-west8 (Milano, Tier 1)**: calcolo nella quota gratuita, carta obbligatoria, account a pagamento da attivare entro 91 giorni, possibili centesimi per traffico in uscita e immagini oltre 0,5 GB. Lo stesso `Dockerfile` va bene per entrambi; per l'avvio con poca CPU è pubblicato con ReadyToRun (`-r linux-x64`);
   - Render: New → Web Service da GitHub (`aurellod/SoftwareGestionale`, branch `main`, ogni push su `main` rilancia build e deploy), linguaggio Docker con `./Dockerfile`, istanza Free, regione Frankfurt. Variabile `PORT=8080` (Render si aspetta 10000 se non indicato; l'immagine ascolta su 8080). TLS gestito da Render davanti al container; l'URL è `https://<nome>.onrender.com`;
   - variabili d'ambiente: `PORT=8080`, `ConnectionStrings__Gestionale` (branch `production`, ruolo `gestionale_app`, database `gestionale`, host con `-pooler`, formato chiave=valore di Npgsql), `PrimoUtente__Nome`, `PrimoUtente__Password` (da togliere dopo il primo avvio riuscito);
   - database `production`: ruolo `gestionale_app` e database `gestionale` creati su Neon, migrazioni applicate il 14 dic dal PC con la connessione diretta (`$cs = Read-Host`, poi `dotnet ef database update --project src/Gestionale.Api --connection $cs`).;
   - da fare dopo: backup (`pg_dump` giornaliero oppure piano Neon Launch). Il dominio non è legato al sito dell'azienda: per ora l'indirizzo `*.koyeb.app`.
6. **Passo 7:** i tre documenti finali.
   - documento funzionale generale;
   - documento funzionale delle entità e delle loro correlazioni;
   - guida d'uso come caso reale, con esempi passo passo e le schermate dell'interfaccia.

Da valutare nel backend:
- i filtri `dal`/`al` dello storico ragionano in giorni UTC (un movimento tra mezzanotte e l'una, ora italiana, cade nel giorno prima);
- `quantitaTotale` dell'articolo somma anche le giacenze dei furgoni disattivati;
- i test automatici non ci sono ancora.

## Documenti di riferimento (fuori dal repository)

Su claude.ai, nel progetto "Software Gestionale":
- **specifica funzionale v1:** la fonte di verità per regole, piano e stato;
- **"Gestionale — Documento funzionale delle entità"**;
- **"Gestionale — Documento delle API"**.

Se non sono raggiungibili da qui, questo file ne riassume i contenuti essenziali.
