# Farm tasks

*Anciennement « Aurore Task » (renommée le 20/11/2026 ; l'adresse et le dépôt gardent l'ancien nom).*

Les listes de tâches partagées de la ferme, sur le téléphone et l'ordinateur : sept listes de jours, des listes libres, les astreintes, des encarts RDV / P1 / P2, des personnes en couleur. Elle remplace Google Tasks en gardant ses gestes.

**Adresse :** celle du site Cloudflare de ce dépôt (voir `docs/ETAT_DU_PROJET.md`). L'ancienne adresse `https://liste-recolte.pages.dev/taches` y renvoie.

**Installer sur l'écran d'accueil** : Chrome sur Android, menu ⋮ puis « Ajouter à l'écran d'accueil » (ou « Installer l'appli ») ; Safari sur iPhone, Partager puis « Sur l'écran d'accueil ». Icône verte « Farm tasks ».

**Rappel du matin** : Réglages → « Rappel du matin ». Chacun choisit son heure et ses jours ; à l'heure dite, la liste du jour arrive en notification et revient tant que « J'ai lu ma liste » n'est pas touché. Sur le téléphone : « Recevoir sur ce téléphone ». Sur iPhone, ajouter d'abord Farm tasks à l'écran d'accueil.

**Apparence** : Réglages → « Apparence de cet appareil » : « Classique » ou « Pixel art » (la ferme au coucher du soleil, cartes en gros pixels). Le choix ne vaut que pour l'appareil où on le fait.

**Connexion** : les mêmes comptes que le Cumul (`francois`, `aurore`, `martin`). On se connecte une fois par appareil.

## En-têtes de sécurité

Le fichier `_headers` (étape 56, 30/11/2026) dit à Cloudflare Pages quels en-têtes de sécurité envoyer avec chaque fichier du site. `Content-Security-Policy` dit au navigateur de ne charger scripts, styles, polices et images que depuis ce site (plus la clé web reprise du site du Cumul), et de ne parler qu'à la base Firebase, à la connexion Google et au site du Cumul : un script glissé dans la page ne pourrait ni charger du code d'ailleurs, ni envoyer le jeton de connexion ailleurs par un appel réseau. Les autres empêchent d'afficher le site dans le cadre d'un autre site, imposent HTTPS et refusent caméra, micro et position.

- Un nouvel appel vers un autre site doit être ajouté à `connect-src` dans `_headers`, sinon le navigateur le refuse. Une ferme qui reprend sa clé web ailleurs (`CLE_SOURCE`) change aussi `script-src` et `connect-src`.
- Une autre ferme garde sa base Firebase sans rien changer si son adresse finit par `firebasedatabase.app` ou `firebaseio.com`.
- Vérifier : `node -r ./tests/entetes-env.cjs tests/<test>.cjs` (aussi avec `APPARENCE=pixel`) fait tourner un test avec ces en-têtes et échoue au moindre refus du navigateur.
- Les réponses de `functions/` (rappel, agenda) ne reçoivent pas ces en-têtes.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Toute l'appli (sans bibliothèque). |
| `config.js` | Adresse de la base Firebase (commune avec le Cumul). |
| `cle-web.js` | Clé web de Firebase, collée par la ferme (jamais par un agent). Vide ici : la page et le programme du rappel reprennent celle du site du Cumul (`https://liste-recolte.pages.dev/cle-web.js`, même base). |
| `sw.js` | Mode hors ligne. |
| `_headers` | En-têtes de sécurité envoyés par Cloudflare Pages (voir « En-têtes de sécurité » plus bas). |
| `manifest.webmanifest`, `icons/`, `favicon.ico` | Installation sur l'écran d'accueil, icône de l'onglet et des favoris. Un nouveau logo prend de nouveaux noms de fichiers (sinon Chrome garde l'ancien) ; `tests/icones.cjs` le vérifie. |
| `polices/` | Polices de la charte et du pixel art (licence OFL, voir `polices/LISEZMOI.md`). |
| `apparence/` | Images de l'apparence pixel art (fonds, cadre des cartes, logo, vignettes) et leur provenance (`apparence/LISEZMOI.md`). |
| `referentiel/taches-depart.json` | Réglages de départ propres à une ferme (nom, personnes, encarts), lus tant que la base n'a pas les siens. |
| `functions/rappel/` | Programme du rappel du matin (notifications), servi sous `/rappel/…`. |
| `cloudflare/horloge-rappel.js` | Horloge Cloudflare qui réveille ce programme toutes les 5 minutes. |
| `functions/agenda/` | Lecture de Google Agenda (adresse secrète iCal, réglage `AGENDA_ICAL`), servie sous `/agenda/…`. |
| `tests/` | Essais automatiques (navigateur simulé, faux Firebase) : `node tests/taches.cjs`, `node tests/taches-encarts.cjs`, `node tests/taches-astreintes.cjs`, `node tests/rappel.cjs`, `node tests/agenda.cjs`, `node tests/encarts-listes.cjs`, `node tests/apparence.cjs`… (liste complète dans `AGENTS.md` ; `APPARENCE=pixel` pour les passer en pixel art). |
| `docs/` | Cahier des charges, registres, pas-à-pas. |

Pour une autre ferme : remplacer `referentiel/taches-depart.json`, `config.js` et `cle-web.js`, et publier la règle `taches` de sa base (modèle dans le dépôt `liste-recolte`, `docs/regles-base/fermees.json`).

Licence : PolyForm Noncommercial 1.0.0 (`LICENSE`).
