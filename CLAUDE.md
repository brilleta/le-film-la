# le-film-la (front)

Appli de recherche de films et séries avec deux modes : classique et IA (description approximative).
Titre accueil : "Mais Si ! Le film là !" — slogan : "Décris-le mal, on le trouve quand même."
Le back Spring Boot est dans un repo séparé. Déploiement : VPS + Dokploy. Le `docker-compose.prod.yml` du dépôt back construit ce dépôt (branche `main`) avec `Dockerfile` + `nginx/` (nginx proxifie `/api` vers `back:8080`, Traefik devant pour le HTTPS) ; un push sur `main` redéploie via le webhook Dokploy.

## Stack
- Vite + React + TypeScript strict, pnpm
- Tailwind + shadcn/ui, Motion (`motion/react`)
- TanStack Router (file-based, search params validés par Zod), TanStack Query, TanStack Form (+ Zod), TanStack Table v9 (`useTable` + `tableFeatures`, pas `useReactTable`), toasts `sonner`

## Commandes
- `pnpm dev` (proxy `/api` → `http://localhost:8080`) / `pnpm build` / `pnpm lint`
- `docker build` + variable `BACKEND_URL` pour tester l'image nginx

## Structure
- `src/routes/` : routes TanStack Router (ne jamais modifier `routeTree.gen.ts`, il est généré)
- `src/components/ui/` : composants shadcn (ne pas réécrire, ajouter via la CLI shadcn)
- `src/components/` : composants partagés ; `src/features/` : composants et logique par fonctionnalité (`search`, `media`, `auth`, `admin`, `daily`)
- `src/lib/api.ts` : client typé du back + `queryOptions` (CSRF géré dans `apiFetch`)
- `src/features/auth/` : query `/me`, mutations login/register/logout, schémas Zod, formulaires, gestion des 401
- `src/lib/tmdb/` : types du JSON TMDB relayé tel quel par le back, conversion vers `MediaSummary`/`MediaDetails`, URLs d'images
- `src/lib/motion.ts` : variantes et durées d'animation partagées
- `src/services/aiSearch.ts` : recherche IA (appel `POST /api/ai/search`)
- `nginx/` : conf nginx (template avec `BACKEND_URL`)
- Aperçu des liens (Open Graph) : balises dans `index.html` (URL absolues de `lefilmla.brilleta.fr`), images `public/og/site.png` et `public/og/jeu.png` (1200×630) générées depuis `scripts/og/og.html` par `sh scripts/og/render.sh` (Chrome headless) ; `location = /jeu` de nginx remplace les balises par celles du jeu (`sub_filter` : chaînes identiques à `index.html` à garder en phase)

## Contrat d'API du back
- `GET /api/movies/search?q=` (films, séries et personnes, `media_type`) / `GET /api/movies/{type}/{id}` (type = `movie` | `tv`) / `GET /api/trending`
- Fiche : `watch_providers` (ajouté par le back) = offres France `{ link, flatrate?, free?, ads?, rent?, buy? }` ou `null` → `WatchProviders` (Abonnement, Gratuit, Location, Achat, mention « Données JustWatch » obligatoire)
- Fiche : `recommendations` TMDB → `MediaDetails.similar` (`similarTitles` : triés par nombre de votes, l'ordre TMDB étant peu parlant) → `SimilarTitles` (10 cartes) en bas de la fiche
- `GET /api/people/{id}` → `TmdbPerson` (TMDB `/person/{id}` + `combined_credits` ; `biography_language: "en"` quand le back a pris la biographie anglaise) ; 404 `NOT_FOUND`
- `POST /api/ai/search` `{ "description" }` (connecté + `aiAccess = GRANTED`, sinon 401 ou 403 `AI_ACCESS_REQUIRED`) → `{ "results": [{ "tmdbId", "type", "title", "year", "posterPath", "voteAverage", "reason" }] }`
- Erreurs : `{ "error", "message" }` (dont dépassement de la limite de requêtes)
- Header `X-Trace-Id` sur les réponses : lu par `apiFetch` dans `ApiError.traceId` ; `errorReference()` le renvoie pour les 5xx seulement, affiché comme « Référence » (8 premiers caractères, copie de l'identifiant complet) dans `ErrorState` et les toasts d'erreur des actions admin
- Auth (JWT en cookie httpOnly, jamais lu par le front) :
  - `POST /api/auth/register` `{ email, username, password }` → 201 + utilisateur ; `POST /api/auth/login` `{ email, password }` → 200 + utilisateur
  - `POST /api/auth/logout` → 204 sans corps ; `GET /api/auth/me` → `{ id, email, username, role, aiAccess }` ou 401 (= non connecté)
  - Règles : email valide, pseudo 3-30 caractères, mot de passe 8 minimum ; 429 si trop de tentatives
- Accès IA : `POST /api/ai/access-request` (409 si déjà en attente ou accordé)
- Admin (`role = ADMIN`) :
  - `GET /api/admin/users?aiAccess=&q=&page=&size=` → `{ content: AdminUser[], page, size, totalElements, totalPages }` (`page` à partir de 0, `size` 1-100, 20 par défaut)
  - `POST /api/admin/users/{id}/ai-access/grant|reject|revoke` → 200 + `AdminUser` ; erreurs 404 `NOT_FOUND`, 409 `INVALID_AI_ACCESS_TRANSITION` / `CONCURRENT_MODIFICATION`, 403 `SELF_ACCESS_CHANGE`
  - Compteur des demandes : `?aiAccess=PENDING&size=1` puis `totalElements`
  - `GET /api/admin/users/{id}/ai-access/history` → `[{ eventId, type: 'REQUESTED'|'GRANTED'|'REJECTED'|'REVOKED', previousStatus, newStatus, decidedBy: { id, username } | null, occurredAt }]`, le plus récent d'abord ; 404 `NOT_FOUND`. Alimenté par Kafka côté back : cohérence à terme (quelques ms après une action)
  - `GET /api/admin/stats?minutes=` (1-60) → `SearchStats` (`src/features/admin/stats/types.ts`) : par mode `CLASSIC`/`AI` volume, taux d'erreur et de cache (0-1), latence moyenne/max, top 10 requêtes et titres ; `timeline` minute par minute ; 503 `STATS_UNAVAILABLE` tant que Kafka Streams démarre ; remis à zéro à chaque redémarrage du back
  - `GET /api/admin/stats/stream?minutes=` : SSE (`EventSource`), événement `stats` (même JSON) tout de suite puis toutes les 2 s, `unavailable` pendant le démarrage du flux, fermé après 15 min (reconnexion automatique)
- Ma liste (connecté) : `GET /api/me/titles?status=` → `MyListEntry[]` (`src/features/my-list/types.ts`) ; `GET|PUT|DELETE /api/me/titles/{type}/{id}` (PUT `{ status, rating?, review? }` = remplacement complet, note 0,5-5 par demi-étoile et review ≤ 2000 réservées à `WATCHED` ; DELETE idempotent, 204) ; 409 `CONCURRENT_MODIFICATION`
- `DELETE /api/admin/reviews/{id}` (admin, `id` d'une review des avis) → 204, retire le texte de la review (note et statut gardés), 404 si l'entrée n'existe plus
- `GET /api/movies/{type}/{id}/community` (public) → `Community` (`src/features/community/communityQueries.ts`) : `watchedCount`, `ratingCount`, `averageRating` (null sans note), `reviewCount`, `reviews` (null pour un visiteur)
- Aucun appel direct à TMDB ni aucune clé dans le front ; seules les images viennent de image.tmdb.org

## Auth et CSRF
- `apiFetch` envoie les cookies (same-origin) et, sur POST/PUT/PATCH/DELETE, relit le cookie `XSRF-TOKEN` à chaque requête pour le mettre dans `X-XSRF-TOKEN` (le jeton change après login/register/logout : ne jamais le garder en mémoire). Ne jamais ajouter ce header au cas par cas.
- Utilisateur courant = query `currentUserOptions()` (`['auth', 'me']`, `null` si déconnecté). Login/register font `setQueryData` avec l'utilisateur renvoyé, logout le met à `null`.
- Un 401 hors mutations d'auth (clé `['auth', …]`) remet l'utilisateur à `null` et redirige vers `/login?redirect=…` (`QueryCache`/`MutationCache` dans `src/router.ts`).
- Contexte du routeur : `{ queryClient, auth }` ; `auth.ensureUser()` attend `/me` (pas de redirection prématurée).
- Routes protégées : sous `src/routes/_authenticated/` (le layout redirige vers `/login?redirect=<href>` et ajoute `user` au contexte). `/login` et `/register` sont sous `_guest/` (déjà connecté → accueil).
- Statuts IA : `NONE` → (demande) `PENDING` → `GRANTED` (grant) ou `REJECTED` (reject, l'utilisateur peut redemander) ; `revoke` : `GRANTED` → `NONE`. Seul `aiAccess === 'GRANTED'` ouvre la recherche IA (rôle admin compris) : `useAiAccess()` + `AiAccessGate` dans la barre de recherche. Un 403 `AI_ACCESS_REQUIRED` invalide `/me`.
- `/admin` (sous `_authenticated`) : redirige vers l'accueil si `role !== 'ADMIN'` ; filtre `status` (`PENDING` par défaut), `q` et `page` dans les search params ; après une action, invalidation de `['admin', 'users']` (liste + compteur + historiques).
- Historique d'accès IA : `AiAccessHistorySheet` (shadcn `Sheet`, bouton dans la colonne actions), query `['admin', 'users', 'history', userId]`. Tant que `historyIsBehind` (dernière entrée ≠ statut courant), refetch toutes les secondes, 8 fois max : le back écrit l'historique via Kafka après la réponse HTTP.
- `/admin/stats` (route `_authenticated/admin_.stats.tsx`, hors du layout `/admin` ; garde `requireAdmin` partagée) : `useLiveSearchStats(minutes)` ouvre l'`EventSource` ; sans événement en 8 s (proxy qui met en tampon, refus) ou flux fermé, repli sur `searchStatsOptions` toutes les 5 s (un 401 y passe par le `QueryCache`). Statuts affichés : `connecting`, `live`, `warming`, `polling`. `minutes` (5, 15, 60) dans l'URL. Navigation entre les pages admin : `AdminNav`
- Graphiques : shadcn `chart` (Recharts), chargé seulement dans le chunk de `/admin/stats` (code splitting du routeur). Couleurs des modes dans `stats/modes.ts` (palette validée contraste + daltonisme sur la surface sombre), texte toujours en couleurs de texte, pas d'animation Recharts (mise à jour toutes les 2 s), table `sr-only` pour la courbe
- Login, register et logout suppriment les queries propres au compte (`['ai-search']`, `['admin']`).
- Le search param `redirect` n'accepte que des chemins internes (`redirectSearchSchema`).

## Pages personnes
- `/person/$id` (`src/features/people/`) : `personOptions(id)` (`['person', id]`), loader `loadPerson` (id invalide ou 404 → `notFound`). Filmographie = `actingCredits` : un titre par carte (rôles fusionnés dans `MediaSummary.subtitle`), talk-shows et actualités écartés (genres 10767 et 10763), triés par nombre de votes, 20 affichés puis « Voir les N titres ». Le casting des fiches (`CastList`) mène à cette page. Sections « Devant la caméra » (`actingCredits`) et « Derrière la caméra » (`crewCredits`, postes traduits par `jobLabel` de `src/lib/tmdb/jobs.ts`), cette dernière en premier si `known_for_department !== 'Acting'` ; la seconde section est dans un `LayoutGroup` à part (un même titre dans les deux sections donnerait deux `layoutId` identiques). Filtres partagés par les deux sections dans l'URL (`personSearch.ts`) : `kind` (`all`/`movie`/`tv`) et `sort` (`popular`/`recent`/`oldest`, titres sans date en fin de liste), valeurs par défaut retirées de l'URL, `navigate` en `replace` sans remonter en haut. Recherche classique : `searchMediaOptions` renvoie aussi `people` (`searchResultsToPeople` : popularité TMDB ≥ 1 pour écarter les homonymes, 6 max, les plus populaires d'abord), affichées en `PersonCard` au-dessus des titres. Fiches : `keyCrew` (création des séries via `created_by`, réalisation, scénario, histoire, œuvre originale) affiché dans `MediaHero` avec liens vers les personnes `BackButton` partagé dans `src/components/`

## Ma liste
- Une seule query `myListOptions()` (`['my-list']`, liste entière) sert la page `/my-list` (onglets `tab` = `watchlist`/`watched` dans l'URL) et les boutons des fiches (`findEntry`) ; supprimée au login/logout avec les autres queries du compte
- `useMyListChange()` : ajout, changement de statut ou retrait (`input: null`), met à jour le cache avec la réponse, toast avec « Annuler » qui rejoue l'état précédent (`previous`, `silent`)
- `MyListButtons` (dans `MediaHero`) : « À voir » / « Vu » en `aria-pressed`, recliquer le statut actif retire le titre ; déconnecté → liens vers `/login?redirect=…`. Entrée « Ma liste » dans le menu utilisateur
- Note et review (titres vus) : `MyReviewEditor`, sous les boutons de la fiche et dans `MyReviewSheet` (bouton « Noter » de l'onglet Vus). Note via `StarRatingInput` (`src/components/StarRating.tsx`, rôle `slider` : flèches ±0,5, Début/Fin, Suppr ; souris : moitié gauche = demi-étoile, recliquer efface), enregistrée sans toast 600 ms après la dernière saisie (et au démontage), entrée relue dans le cache au moment d'envoyer pour ne pas écraser la review ; review ≤ 2000 avec toast et « Annuler ». Formats dans `src/lib/rating.ts`
- Avis des membres : `CommunityReviews` sur la fiche (après le casting), query `['community', type, id]` supprimée au login/logout et invalidée par `useMyListChange` ; visiteur → nombre de reviews + lien de connexion ; erreur affichée discrètement (section secondaire) ; admin : bouton « Supprimer » par review avec confirmation (`useRemoveReview` → `DELETE /api/admin/reviews/{id}`, retire le texte seulement, note et statut gardés)
- `MediaSummary.subtitle` : ligne secondaire des cartes (rôles d'une filmographie, « Vu le … » / « Ajouté le … » dans Ma liste)

## Pages légales et compte
- `/mentions-legales` (`LegalNoticePage`) et `/confidentialite` (`PrivacyPage`), publiques, dans `src/features/legal/` ; mise en page `LegalPage`/`LegalSection`, `CONTACT_EMAIL` (`contact@brilleta.fr`) et `LEGAL_UPDATED_AT` à changer à chaque modification de fond. Liens dans le `Footer` et sous le formulaire d'inscription (information RGPD au moment de la collecte). Durées, prestataires et cookies décrits dans la politique : à tenir à jour si l'infra change (Kafka 7 jours, sauvegardes 30 jours, journaux 14 jours)
- Pas de bandeau cookies : seulement `auth_token`, `XSRF-TOKEN` et le `localStorage` du jeu, exemptés de consentement. Ajouter un outil de mesure d'audience ou un cookie non indispensable remettrait ce point en cause
- Suppression du compte : `DeleteAccountSection` sur `/account` (shadcn `Dialog`, mot de passe demandé) → `useDeleteAccount` (`DELETE /api/auth/me` `{ password }`, clé `['auth', 'delete']` : les 401 sont gérés par la mutation) ; succès = comme une déconnexion puis accueil + toast ; 403 `INVALID_PASSWORD` affiché sous le champ, 409 `LAST_ADMIN` (message du back)

## Film du jour
- Pages : `/jeu` (`DailyGamePage`, tout le monde), `/jeu/archives` (`ArchivesPage`) et `/jeu/$date` (archive, `DailyGamePage date=…`) sous `_authenticated`, `/admin/jeu` (`features/admin/daily/AdminDailyPage`, ADMIN). Contrat complet dans le `CLAUDE.md` du back (section « Film du jour »)
- `/admin/jeu` : films masqués par défaut (l'admin joue aussi) ; bouton « Afficher les films » (état local, jamais mémorisé) ou clic sur une case pour un seul jour ; le toast du tirage automatique et le panneau « Changer » ne nomment pas un film masqué. Masquage côté front seulement : l'API admin renvoie les titres
- **Le film du jour ne doit jamais arriver au front avant la fin de la partie** : ni id, ni titre, ni affiche nette. Les comparaisons sont toutes faites par le back ; les jokers en image (visage, affiche, image du film) sont servis réduits ou recadrés par le back (`jokerImageUrl`), les versions floues floutées en plus en CSS
- « Aujourd'hui » = date renvoyée par `GET /api/daily/today` (minuit à Paris), jamais l'horloge du navigateur ; `parisTime.ts` ne sert qu'au compte à rebours, qui invalide `['daily']` à minuit
- Queries (`dailyQueries.ts`) : `dailyGameOptions(day)` (`['daily', 'game', 'today' | date]`), `myStatsOptions`, `myGamesOptions` (infinie, 30 jours par page), `dailyStatsOptions(date)` (relecture à 2 s puis 30 s : les stats globales sont comptées par Kafka) ; toutes sous `['daily']`, supprimées au login/logout
- `useDailyGame(info, loggedIn, day)` : anonyme → état dans le `localStorage` (`gameStorage.ts`, clé `le-film-la:daily:<date>`, validée par Zod : essais, statut, jokers pris ; une partie d'avant les jokers est reprise, slogan et affiche débloqués devenant des jokers) et indices redemandés au back d'après cet état (`anonymousHintsOptions`, clé = date + essais + jokers, remplie par les réponses d'essai et de joker) ; connecté → partie du back (`info.game` et `info.hints`, mis à jour par `setQueryData`). Le composant est remonté (`key`) quand la date ou le compte change
- `ImportBanner` : connecté, sans partie ce jour-là sur son compte, avec une partie anonyme locale → « Rattacher » (`POST …/import`, le back recalcule) ou « Recommencer » ; la partie locale est effacée dans les deux cas
- Fin de partie : `GameOver` (film, score, Partager = `shareText.ts`, grille 🟩🟧⬛ sans le film, 10 lignes max. ; compte à rebours sauf en archive), `DayStats` (stats globales), `PlayerStatsPanel` (stats perso, histogramme fait main + tableau `sr-only`). Une archive ne compte ni dans la série ni dans les stats
- Règles : `HowToPlay` (shadcn `Dialog`, bouton « Comment jouer » visible par tous dans l'en-tête), ouvert tout seul au premier passage sur le jeu du jour pas commencé (clé `le-film-la:daily:how-to-play-seen` dans le `localStorage`) ; exemple rendu avec de vraies `CriterionTile`. Seuils, paliers d'indices et score **recopiés** de la config du back (`daily.compare.*`, `daily.hints.*`, `ScoreCalculator`) : à mettre à jour si elle change
- Fiche déduite : `MysterySheet` sous la barre d'essai (partie en cours), calculée par `deduce.ts` à partir des essais seulement : fourchettes tirées des flèches et des seuils (`THRESHOLDS`, **recopiés** de `daily.compare.*`), éléments en commun (personnes avec photo), valeurs écartées ; fourchette contradictoire → rien affiché
- Jokers : `JokersPanel` (9 boutons : verrou « Dès N essais » ou « Après … », indisponible, coût, confirmation `AlertDialog` ; indices révélés : titre en cases, slogan, mots-clés, personnages, images ; score possible = `possibleScore` de `jokers.ts`, **recopié** de `ScoreCalculator`). Images d'un anonyme demandées avec `attempts = unlockAt` du joker : URL stable, gardée en cache. Partage : ligne « 🃏 N jokers »
- Grille des critères : `GuessRow` + `CriterionTile` (retournement Motion décalé, seulement pour l'essai qu'on vient de faire), libellés et formats dans `criteria.ts`
- Ajouter une route : lancer `pnpm exec vite build` (régénère `routeTree.gen.ts`) avant `pnpm build`, sinon `tsc` échoue

## Conventions
- Toujours passer par les composants shadcn existants avant d'en créer
- Toutes les requêtes via TanStack Query et les `queryOptions` de `src/lib/api.ts`
- État de recherche (`q`, `mode`) dans l'URL, pas dans un state local
- Thème sombre ciné + glassmorphism ; animations via `src/lib/motion.ts`, respecter `prefers-reduced-motion`
- Mention et logo TMDB en footer
- Nommage : composants en PascalCase, hooks en `useXxx`, pas de `any`

## Façon de travailler (économiser le contexte)
- Ne lire que les fichiers nécessaires à la tâche ; pas d'exploration globale sans raison
- Ne jamais ouvrir `node_modules`, `dist`, `pnpm-lock.yaml` ni `routeTree.gen.ts`
- Modifications ciblées, pas de réécriture de fichier entier pour un petit changement
- Pas de refactor ni de fonctionnalité non demandés ; proposer plutôt que faire
- Réponses courtes : résumé des changements, sans recopier le code
- Lancer `pnpm build` et `pnpm lint` une fois à la fin d'une étape, pas après chaque micro-modif
- Si une demande est ambiguë, poser une question plutôt que deviner
