# DECATHLON SMART SPORT

> **Nuit de l'Info 2026** — Défi Decathlon Digital *« Description Produit Caméléon (Smart Description) »*
> Thème national : **SURFING**

Application e-commerce sportive complète : les fiches produits **s'adaptent dynamiquement** au produit consulté, et un module **SURFING EXPERIENCE** exploite des données météo/marines réelles pour accompagner le surfeur (sessions, sécurité, IA).

---

## 1. Contexte du défi (énoncé d'origine)

Le défi consiste à développer une sous-page de description de produit qui adapte dynamiquement son interface, son contenu et ses fonctionnalités selon le produit consulté.
Les exemples imposés par Decathlon — une paire de **chaussettes** et un **vélo Gravel Van Rysel** — sont conservés et intégrés à partir des JSON originaux fournis.

> Lien du défi : https://www.nuitdelinfo.com/defis/01a1d3ab-7a58-7620-8e3b-b460b643ae18

---

## 2. Objectifs

1. **Smart Description** — un même moteur qui détecte automatiquement le `productType` et assemble une page produit réellement différente (chaussettes ≠ vélo ≠ planche de surf ≠ combinaison ≠ montre connectée…).
2. **SURFING EXPERIENCE** — suivi de sessions de surf (SQLite), exposition environnementale (UV, vent, eau, vagues), alertes de sécurité, historique et statistiques.
3. **IA contextuelle** — description adaptée au niveau, recommandations, coach surf conversationnel, synthèse d'avis, avec **mode démo (fallback) fonctionnel sans clé API**.
4. **Accessibilité & inclusivité** — mode sombre, taille de texte ajustable, mode anti-surcharge cognitive, lecture simplifiée, synthèse vocale, navigation clavier, contrastes.
5. **Application déployable** — frontend React/Vite + backend Node/Express, JSON pour le catalogue, SQLite pour les données dynamiques.

---

## 3. Technologies

| Couche | Technologies |
|---|---|
| **Frontend** | React 18, Vite 5, React Router 6, Tailwind CSS 3, Axios, Lucide React, Recharts, Framer Motion |
| **Backend** | Node.js (≥ 22), Express 4, architecture MVC, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `dotenv` |
| **Stockage** | JSON (catalogue produits), SQLite via le module natif **`node:sqlite`** (données dynamiques), LocalStorage (préférences non sensibles) |
| **IA** | Gemini (compatible OpenAI Chat Completions), recherche RAG locale BM25 et moteur de règles de secours |
| **APIs externes** | Open-Meteo (météo) + Open-Meteo Marine (vagues, temp. eau) — **sans clé** |

> Choix technique : `node:sqlite` (DatabaseSync) est intégré à Node 22+ et **ne nécessite aucune compilation native**, ce qui rend le projet installable partout sans outil de build C++.

---

## 4. Architecture

```
hackathon/
├── backend/                 # API REST Node + Express (MVC)
│   ├── src/
│   │   ├── config/          # env.js (variables), db.js (schéma SQLite)
│   │   ├── controllers/     # produit, auth, panier, commandes, surf, ia, favoris
│   │   ├── routes/          # routeurs + index (/health, montage API)
│   │   ├── services/        # catalogService, surfEnvironmentService, aiService
│   │   ├── middleware/      # auth (JWT), validate, rateLimiters, errorHandler
│   │   ├── models/          # userModel, cartModel, orderModel, surfModel, favoriteModel
│   │   ├── utils/           # errors, asyncHandler, cursorPagination
│   │   ├── app.js           # app Express (helmet, cors, routes, erreurs)
│   │   └── index.js         # démarrage serveur
│   ├── database/            # base SQLite (créée automatiquement au 1er lancement)
│   ├── test/api.test.js     # 50 tests d'intégration (node:test)
│   └── .env.example
├── frontend/                # React + Vite + Tailwind
│   ├── src/
│   │   ├── api/             # client Axios + endpoints
│   │   ├── components/      # layout, ui, product, smart (Smart Description), ai, surf
│   │   ├── context/         # Preferences, Toast, Auth, Cart
│   │   ├── pages/           # Home, Shop, ProductDetail, Cart, Login, Register, Dashboard, Surf*, Recommendations
│   │   ├── utils/           # format, images
│   │   ├── App.jsx          # routage + routes protégées + lazy loading
│   │   └── main.jsx
│   └── .env.example
├── data/                    # CATALOGUE (source principale des produits)
│   ├── original/            # 2 JSON Decathlon fournis — INCHANGÉS
│   ├── products/            # 19 produits démo (surf / accessories / other-sports)
│   ├── products-index.json  # index du catalogue
│   ├── catalog.js           # chargeur + normalisation
│   └── README.md
├── .env.example
└── README.md
```

**Flux de données :** le catalogue **JSON** est la seule source des produits (jamais dupliqué en base). SQLite ne stocke que le **dynamique** : utilisateurs, panier, commandes, sessions de surf, favoris.

---

## 5. Installation

Prérequis : **Node.js ≥ 22** et **npm**.

```bash
# 1) Backend
cd backend
npm install

# 2) Frontend
cd ../frontend
npm install
```

Aucune étape de build native : la base SQLite est créée automatiquement au premier lancement du backend.

---

## 6. Configuration des variables d'environnement

Copier les fichiers d'exemple puis adapter :

```bash
cp backend/.env.example backend/.env
cp .env.example .env        # optionnel (racine)
```

Variables principales (`backend/.env`) :

| Variable | Défaut | Rôle |
|---|---|---|
| `PORT` | `4000` | Port du serveur API |
| `NODE_ENV` | `development` | Environnement (masque les stack traces en prod) |
| `JWT_SECRET` | `change-moi-en-production` | **À changer** en production |
| `JWT_EXPIRES_IN` | `7d` | Durée de validité du token |
| `DB_FILE` | `./database/decathlon.db` | Chemin de la base SQLite (relatif à `backend/`) |
| `CORS_ORIGIN` | `http://localhost:5173` | Origine(s) autorisée(s), séparées par virgule |
| `CATALOG_DIR` | *(vide)* | Dossier du catalogue ; vide = `data/` à la racine |
| `AI_API_URL` | Endpoint Gemini | API LLM compatible OpenAI. Vide = mode démo |
| `AI_API_KEY` | *(vide)* | Clé API LLM. Vide = mode démo |
| `AI_MODEL` | `gemini-2.5-flash` | Nom du modèle Gemini |
| `DEFAULT_SURF_LAT` / `_LON` / `_SPOT` | Biarritz | Spot par défaut pour les conditions |

Le fichier `backend/.env` est préconfiguré pour Gemini. Renseignez `AI_API_KEY` avec une clé Gemini valide pour activer les réponses générales du Surf AI Coach. Le RAG du catalogue est ajouté uniquement aux questions pertinentes sur le surf ou les produits ; la clé reste côté backend et n'est jamais envoyée au frontend. Si une clé a été publiée ou partagée, révoquez-la et créez-en une nouvelle.

Frontend (`frontend/.env`) : `VITE_API_URL` (vide par défaut → proxy Vite `/api`). **Aucun secret n'est exposé côté React.**

---

## 7. Lancement

### Backend (API sur `http://localhost:4000`)

```bash
cd backend
npm run dev      # développement (rechargement auto via node --watch)
# ou
npm start        # production
npm test         # 50 tests d'intégration
```

### Frontend (app sur `http://localhost:5173`)

```bash
cd frontend
npm run dev      # serveur de dev Vite (proxy /api -> :4000)
npm run build    # build de production dans dist/
npm run preview  # prévisualiser le build
```

Le proxy Vite redirige automatiquement `/api` vers le backend : aucune configuration supplémentaire en développement.

---

## 8. Fonctionnalités

### Smart Description (cœur du défi)
- Détection automatique du `productType` → **6 gabarits** : `SimpleProductPage`, `TechnicalProductPage`, `SurfProductPage`, `WearableProductPage`, `ProtectionProductPage`, `GenericProductPage`.
- Squelette partagé `SmartLayout` piloté par `displayConfig` (galerie, sélecteurs taille/couleur, specs techniques, guide des tailles, conseils, entretien, accessoires compatibles, info environnementale, réparabilité, dispo atelier).
- Sections affichées **uniquement si la donnée existe**.
  - Chaussettes : couleurs, tailles, lot, composition, entretien, disponibilité.
  - Vélo Gravel : géométrie, cadre, transmission, freins, roues, poids, composants, réparabilité, dispo atelier.
  - Planche : dimensions, volume, matériaux, niveau, type de vagues, conseils de sélection.
  - Combinaison : épaisseur, temp. d'eau recommandée, tailles, matériaux, protection thermique.

### Boutique & panier
- Catalogue complet, filtres (sport, catégorie, type, prix, niveau) et tri.
- **Recherche tolérante aux fautes de frappe** (`searchProducts`, `data/catalog.js`) — correspondance exacte, puis approximative par jeton via la **distance de Levenshtein** (marge de 1 à 3 fautes selon la longueur du mot). Résultats triés par pertinence. Ex. `plance` → planches de surf, `combiason` → combinaisons.
- **Pagination par curseur** — `GET /api/products?limit=8&cursor=…` : **8 produits par page**, curseur opaque encodant le dernier identifiant de la page (`backend/src/utils/cursorPagination.js`). Bouton « Charger plus » dans la Boutique. La pagination s'active dès que `limit` est fourni ; **sans `limit`, l'API renvoie la liste complète** (rétrocompatible avec les autres pages qui chargent tout le catalogue).
- Panier : ajout (taille/couleur), modification des quantités, suppression, vidage, total automatique, livraison (offerte ≥ 50 €), validation de commande.

### Compte & dashboard
- Inscription / connexion / déconnexion (JWT + bcrypt), gestion du niveau sportif et du sport préféré.
- Dashboard : profil, commandes, favoris, historique des sessions de surf, préférences, graphiques.

### SURFING EXPERIENCE
- **Avant la session** :
  - **Score de surf du jour** (`surfScore`) — jauge 0-100 en forme de vague, phrase explicative adaptée au niveau, détail par facteur (vagues, période, vent, offshore, eau, UV) avec poids.
  - **Prévision horaire** (`HourlyTimeline`) — frise de score heure par heure sur 24 h et mise en avant de la « fenêtre idéale » contiguë.
  - **Comparateur de spots** (`SpotComparator`) — 4 spots côte à côte (appels parallèles + cache court 10 min), meilleur spot selon le niveau.
  - **Checklist matériel** (`GearChecklist`) — lignes générées par règles déclaratives (`gearRules.js`, fichiers de configuration lisibles) à partir des conditions, chaque ligne liée à un produit réel du catalogue, bouton « Ajouter le kit au panier ».
- **Pendant la session** :
  - **Mode plein écran** (`FullscreenSession`) — gros chrono, boutons larges, fort contraste, usage à une main, **Screen Wake Lock** opt-in.
  - **Rappels opt-in** (`SessionReminders`) — crème solaire (si UV élevé) et hydratation, paramétrables/désactivables, repli visuel si les notifications sont refusées.
  - **Fin de session en 3 gestes** (`SessionFinishSheet`) — note sur 5 (étoiles accessibles), ressenti (4 pictogrammes), nombre de vagues (stepper), sauvegarde automatique.
- **Après la session** :
  - **Journal enrichi** (`SessionHistory`) — matériel utilisé (produits achetés/favoris), notes, conditions enregistrées au démarrage, et bloc « Ce qui t'aurait aidé ce jour-là » (`WhatHelpedBlock`).
  - **Insights personnalisés** (`computeInsights`) — tendances détectées sur l'historique réel ; minimum **5 sessions** requises, sinon message « Encore X sessions pour débloquer tes insights ».
  - **Badges & objectif hebdomadaire** (`computeBadges`, `computeWeeklyGoal`) — débloqués uniquement sur données réelles, avec jauges de progression.
  - **Proposition de passage de niveau** (`suggestLevelUp` / `LevelUpBanner`) — 15 sessions bien notées, appliquée après confirmation.
  - **Carte des spots** (`SpotsMap`, Leaflet/OpenStreetMap chargée à la demande) — sessions par spot + alternative textuelle sous forme de tableau.
- **Sessions** : démarrer / pause / reprendre / terminer, durée en temps réel, historique, statistiques (total, durée totale/moyenne, plus longue, évolution hebdo + graphique Recharts). Stockage SQLite.
- **Environnement** : UV, température extérieure, température de l'eau, vent, météo, hauteur/période des vagues, évaluation des conditions de surf. 4 spots réels. Fiche produit : bloc « Conditions du jour pour ce produit » (compatibilité spot + niveau).
- **Sécurité** : alertes UV, protection solaire, conditions défavorables, conseils nautiques, équipement adapté.

### Smart Recommendation
- **Questionnaire conversationnel en 4 étapes** (sport → niveau → budget → besoins), navigation clavier, retour arrière, résumé ; le formulaire détaillé reste disponible en **mode avancé**.
- **Moteur de pertinence pur** (`recommendation.js`) — score 0-100 par produit, détail par critère (`ScoreBreakdown`, `role="meter"`), « Pourquoi ce produit ? » / « Pourquoi pas celui-ci ? ».
- **Recommandation contextuelle** — option « Utiliser mon spot et les conditions du jour » (eau, UV, vagues) ; bouton « **Recommander pour aujourd'hui** » depuis les conditions marines.
- **Packs** (`PackBuilder`) — « Débuter le surf », « Session fraîche », « Voyage surf » × 3 variantes (Essentiel, Confort, Premium), total, écart budget, progression livraison offerte (50 €).
- **Budget** (`BudgetSlider`) — paliers de budget et ce que chacun rend accessible.
- **Compléter mon équipement** (`findGearGaps`) — catégories manquantes à partir des favoris/commandes (planche sans leash, etc.).
- **Comparaison côte à côte** (`ProductCompare`) et **version mobile swipe** (`ProductSwipe`, garder/passer, choix stockés localement).
- **Explication IA courte** (`AiProductHint`) — générée uniquement depuis le catalogue ; « Cette information n'est pas disponible. » si la donnée manque ; repli sans IA.


### IA (module SMART SPORT)
- **Smart Description AI** : description adaptée au niveau (débutant / intermédiaire / expert), générée uniquement depuis les données disponibles.
- **Smart Recommendation** : sport, niveau, budget, besoins → produits recommandés du catalogue.
- **Surf AI Coach** : assistant généraliste pour les questions courantes, avec des réponses fondées sur le catalogue pour l'équipement et les produits sportifs. L'assistant reçoit un **contexte réel** (niveau, spot, score du jour, matériel du journal) et propose des **questions suggérées dynamiques** (ex. « Pourquoi le score est-il de 62 aujourd'hui ? »).
- **RAG produits** : index BM25 local construit depuis les fiches du catalogue (descriptions, prix, niveaux, caractéristiques et usages). Les documents les plus pertinents sont fournis à Gemini ; le fallback réutilise les mêmes fiches sans clé API.
- **Smart Reviews** : synthèse des points positifs/négatifs (aucun avis réel inventé — dérivée des bénéfices/fonctionnalités du produit).
- **Fallback** : si aucune clé API, moteur de règles + profils préconfigurés → **l'app reste entièrement fonctionnelle**.

### Accessibilité
- Mode **sombre / clair**, **taille de texte** ajustable, **mode anti-surcharge cognitive**, **lecture simplifiée**, **synthèse vocale** (Web Speech API).
- Navigation **clavier**, `:focus-visible`, skip-link, `prefers-reduced-motion`, balises sémantiques, labels ARIA, `aria-live` sur les contenus dynamiques, alternatives textuelles pour toute jauge/graphique (`role="meter"`, `role="progressbar"`, tableaux `<caption>` sr-only), responsive.
- **Notifications et géolocalisation strictement opt-in.**

### Formules des scores (transparentes)
Les fonctions de calcul sont **pures** et couvertes par des tests : côté frontend dans `src/lib/`, côté backend dans `data/catalog.js` et `backend/src/utils/`.

- **Score de surf (`computeSurfScore`)** — chaque facteur produit un sous-score normalisé `[0, 1]` : hauteur de vagues (`waveScore`, bande idéale par niveau), période, vitesse du vent (`windScore`), orientation du vent (`offshoreScore`, cap du spot vs direction), température de l'eau (`waterScore`), indice UV (`uvScore`). Score final :
  `score = 100 × Σ (poids_i / Σ poids_disponibles) × sous_score_i`.
  Un facteur sans donnée porte `subScore = null` : il est écarté et son poids est **redistribué** proportionnellement. Aucun critère disponible → score 0 (rien n'est inventé).

- **Pertinence produit (`scoreProduct`)** — poids par défaut :
  `sport 0.24 · level 0.20 · budget 0.16 · conditions 0.16 · needs 0.14 · history 0.10`.
  Même formule de moyenne pondérée avec redistribution des critères indisponibles. Exclusions explicitées : `out-of-budget` (prix courant > budget) et `level-too-advanced` (produit ≥ niveau utilisateur + 2 rangs). Raison en une phrase générée par règles.

- **Règles de checklist (`evaluateGearRules`)** — règles déclaratives lisibles (`gearRules.js`) : chaque règle est `{ when, productId, reason }` avec conditions numériques (`lt`, `lte`, `gt`, `gte`, `in`) combinées en ET. Donnée manquante → règle non satisfaite (jamais de fausse recommandation).

- **Insights (`computeInsights`)** — n'exploite que les sessions **bien notées (note ≥ 4)** et ne produit un insight que si l'échantillon est homogène (vagues : écart ≤ 1,5 m ; eau : écart ≤ 4 °C). Minimum **5 sessions terminées** pour être affiché.

- **Recherche floue (`searchScore`, `data/catalog.js`)** — après normalisation (minuscules, accents retirés, ponctuation → espaces), correspondance exacte par sous-chaîne → `100 × poids du champ` ; sinon moyenne des meilleures similarités par jeton significatif (≥ 3 lettres) → `(Σ meilleure_similarité / n) × 20`. `tokenSimilarity` : exact `1`, préfixe `0.9`, sinon `1 − distance_de_Levenshtein / longueur_max` dans la marge de fautes (1 faute ≤ 4 lettres, 2 ≤ 7, 3 au-delà). Chaque jeton significatif de la requête doit correspondre (sémantique ET). Poids : nom 3 · marque 2 · sous-catégorie 1.5 · accroche 1 · sports 1.

- **Pagination par curseur (`paginate`, `backend/src/utils/cursorPagination.js`)** — le curseur (base64url) encode l'`id` du **dernier élément** de la page. La page suivante reprend la liste **filtrée et triée** à partir de l'élément qui suit cet `id`. Renvoie `{ items, nextCursor, hasMore, total }` ; `nextCursor = null` sur la dernière page. Stable en cas d'insertion/suppression et sans parcours des pages précédentes.

---

## 9. APIs utilisées

### Interne (REST — backend Express)

| Domaine | Endpoints |
|---|---|
| Produits | `GET /api/products` — filtres `q`, `category`, `type`, `sport`, `level`, `minPrice`, `maxPrice`, `sort` ; **pagination par curseur** via `limit` + `cursor` (ex. `?limit=8&cursor=…` → `{ count, total, products, nextCursor, hasMore }`). Sans `limit` : liste complète. Aussi : `GET /api/products/:id`, `/originals`, `/category/:category`, `/search?q=…` (recherche floue, accepte aussi `limit`/`cursor`), `/recommendations`, `/type/:type` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/me` |
| Panier | `GET /api/cart`, `POST /api/cart`, `PUT /api/cart/:id`, `DELETE /api/cart/:id`, `DELETE /api/cart` |
| Commandes | `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id` |
| Surfing | `POST /api/surf/sessions/start`, `PUT /api/surf/sessions/:id/pause\|resume\|finish`, `GET /api/surf/sessions`, `DELETE /api/surf/sessions/:id`, `GET /api/surf/statistics`, `GET /api/surf/environment`, `GET /api/surf/forecast` |
| IA | `POST /api/ai/product-description`, `POST /api/ai/recommendations`, `POST /api/ai/surf-assistant` (accepte un `profile` de contexte), `POST /api/ai/reviews-summary`, `POST /api/ai/product-question`, `GET /api/ai/status` |
| Favoris | `GET /api/favorites`, `POST /api/favorites`, `DELETE /api/favorites/:productId` |
| Santé | `GET /api/health` |

### Externes (aucune clé requise)

- **Open-Meteo** — météo courante (température, vent, UV, code météo).
- **Open-Meteo Marine** — hauteur/période des vagues, température de la surface de l'eau.

> En cas d'indisponibilité réseau, un **jeu de données simulées** est renvoyé, **explicitement étiqueté** (`isDemo: true`, « Données simulées »). Aucune donnée simulée n'est jamais présentée comme une mesure réelle.

---

## 10. Mode démo

- **Catalogue** : 19 produits de démonstration portent `isDemo: true` (prix et stocks fictifs, jamais présentés comme officiels). Les 2 produits Decathlon originaux gardent `isDemo: false` et leurs **valeurs réelles inchangées**.
- **Stock des tailles** : pour rendre la démo pleinement utilisable (et lever les blocages d'ajout au panier), **toutes les tailles de tous les produits** sont commandables avec une quantité de démonstration fixe — `DEMO_SIZE_STOCK = 20` dans `data/catalog.js`. La normalisation n'affecte que la sortie de l'API : les **fichiers JSON sources ne sont jamais modifiés**. La valeur est centralisée et modifiable en un seul endroit.
- **Images** : les produits originaux utilisent leurs **vraies URL** ; les produits démo affichent une **illustration générée** à partir de leurs données (aucune fausse URL Decathlon).
- **IA** : sans `AI_API_URL`/`AI_API_KEY`, toutes les fonctions IA répondent via le **moteur de règles** (descriptions préconfigurées, recommandations du catalogue, base de connaissances surf).
- **Environnement** : sans accès réseau, données simulées étiquetées.

---

## 11. Tests et vérifications

```bash
# Backend — tests d'intégration (node:test)
cd backend && npm test          # 50/50 tests passent

# Frontend — tests unitaires des fonctions pures + build
cd frontend && npm test         # 67/67 tests passent
cd frontend && npm run build    # build de production OK
```

Couverture des tests **backend** : produits, originaux, type, recherche (dont **recherche floue** : tolérance aux fautes de frappe et requête sans correspondance → 0 résultat), **pagination par curseur** (1re page = 8 éléments + `nextCursor`, 2e page sans doublon, mode liste complète rétrocompatible), catégorie, recommandations, inscription/connexion/profil (dont 401), panier, commande, sessions de surf (start/pause/resume/finish/stats/environment), IA (description/reco/coach/reviews), favoris, 404, validation 400.

Couverture des tests **frontend** (`node --test`, scénarios limites inclus : données manquantes, API indisponible, échantillons dispersés) :
`surfScore.test.js` (scores, redistribution des poids, `findBestWindow`), `gearRules.test.js` (règles de checklist, conditions manquantes), `sessionInsights.test.js` (insights, badges, objectif hebdo), `reminders.test.js`, `recommendation.test.js` (pertinence, exclusions, paliers de budget), `packRules.test.js`, `gearGaps.test.js` (équipement manquant).

> `node --test` n'exige aucune dépendance supplémentaire : les fonctions testées sont **pures** et sans accès DOM/réseau.


---

## 12. Déploiement

- **Backend** : héberger le dossier `backend/` (Render, Railway, Fly.io, VPS…) avec `NODE_ENV=production`, `JWT_SECRET` fort, `CORS_ORIGIN` = URL du frontend. Démarrer via `npm start`. Le module `node:sqlite` impose **Node ≥ 22**.
- **Frontend** : `npm run build` puis servir `frontend/dist/` (Vercel, Netlify, Nginx, GitHub Pages…). Définir `VITE_API_URL` sur l'URL publique de l'API (sinon, configurer un reverse-proxy `/api`).
- **CORS** : renseigner `CORS_ORIGIN` avec l'origine exacte du frontend déployé (plusieurs origines possibles, séparées par une virgule).
- **Secrets** : ne jamais committer `.env` (déjà ignoré par `.gitignore`). Aucun secret côté React.

---

## 13. Rapport final

### 1) Fonctionnalités développées
Smart Description à 6 gabarits dynamiques pilotés par `displayConfig` ; catalogue boutique de 21 produits (2 originaux + 19 démo) avec **recherche floue** (tolérance aux fautes), filtres, tri et **pagination par curseur** (8 par page) ; panier et commandes ; authentification JWT/bcrypt et dashboard ; SURFING EXPERIENCE (sessions, environnement réel via Open-Meteo, alertes de sécurité, historique, statistiques + graphiques) ; module IA (Smart Description, Recommandation, Surf Coach, Smart Reviews) avec fallback ; accessibilité complète (dark mode, anti-surcharge, lecture simplifiée, synthèse vocale, clavier).

### 2) Fichiers créés
- **Catalogue** : `data/catalog.js`, `data/products-index.json`, `data/README.md`, 19 fichiers dans `data/products/` (surf, accessories, other-sports).
- **Backend** : `backend/src/**` (config, controllers, routes, services, middleware, models, utils, app.js, index.js), `backend/test/api.test.js`, `backend/.env.example`, `backend/package.json`.
- **Frontend** : `frontend/src/**` (api, components, context, pages, utils, App.jsx, main.jsx, index.css), `frontend/` config (vite, tailwind, postcss, index.html, .env.example, package.json).
- **Racine** : `README.md`, `.env.example`, `.gitignore`.

### 3) Technologies installées
Frontend : react, react-dom, react-router-dom, axios, lucide-react, recharts, framer-motion, vite, @vitejs/plugin-react, tailwindcss, postcss, autoprefixer.
Backend : express, cors, dotenv, helmet, express-rate-limit, jsonwebtoken, bcryptjs (+ `node:sqlite` natif, sans dépendance).

### 4) Tests réalisés
- **Backend** : 50 tests d'intégration (`node:test`) → **50/50 OK** (sur base SQLite isolée, suppression automatique).
- **Frontend** : build de production Vite réussi ; vérification d'intégration runtime front↔back via le proxy `/api` (health, produits, détails).

### 5) Fonctionnalités nécessitant une clé API
Uniquement les versions **LLM** de l'IA — toutes disposent d'un **fallback fonctionnel** :
- Smart Description LLM, Recommandations LLM, Surf AI Coach LLM, synthèse d'avis LLM.
Configuration : `AI_API_URL`, `AI_API_KEY`, `AI_MODEL` dans `backend/.env`.
Météo/marines (**Open-Meteo**) : **aucune clé requise**.

### 6) Commandes pour démarrer le projet
```bash
# Backend
cd backend && npm install && npm start      # http://localhost:4000

# Frontend (autre terminal)
cd frontend && npm install && npm run dev   # http://localhost:5173
```

---

## 14. Crédits

Projet réalisé pour la **Nuit de l'Info 2026** — défi **Decathlon Digital : Smart Description**, thème **Surfing**.
Les données des 2 produits Decathlon fournis (`data/original/`) sont conservées **sans modification**.
