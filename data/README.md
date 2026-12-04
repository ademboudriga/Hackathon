# Catalogue de données — Decathlon Smart Sport

Catalogue produits du projet **Decathlon Smart Sport** (Nuit de l'Info 2026 — défi *Description Produit Caméléon / Smart Description*, thème national **Surfing**).

Le catalogue alimente un backend **Node.js + Express** qui expose les produits au frontend **React**. Toutes les données produits proviennent de fichiers **JSON** (aucune duplication en base SQLite).

---

## 1. Organisation du dossier `data/`

```
data/
├── original/
│   ├── chaussettes.json        # Produit Decathlon original (INCHANGÉ)
│   └── velo-gravel.json        # Produit Decathlon original (INCHANGÉ)
├── products/
│   ├── surf/
│   │   ├── planche-surf-debutant.json
│   │   ├── planche-surf-expert.json
│   │   ├── combinaison-homme.json
│   │   ├── combinaison-femme.json
│   │   ├── combinaison-enfant.json
│   │   ├── leash.json
│   │   ├── ailerons.json
│   │   ├── wax.json
│   │   ├── poncho.json
│   │   └── sac-planche.json
│   ├── accessories/
│   │   ├── montre-connectee.json
│   │   ├── lunettes-sport.json
│   │   ├── creme-solaire.json
│   │   └── casque-protection-nautique.json
│   └── other-sports/
│       ├── chaussures-running.json
│       ├── casque-velo.json
│       ├── gants-cyclisme.json
│       ├── maillot-natation.json
│       └── lunettes-natation.json
├── products-index.json          # Index : liste des produits + chemins + métadonnées
├── catalog.js                   # Script de chargement du catalogue (Node.js)
└── README.md                    # Ce fichier
```

- **`original/`** : les 2 fichiers fournis par Decathlon, conservés **sans aucune modification** (structure et propriétés intactes).
- **`products/`** : **19** produits de démonstration (surf, accessoires, autres sports).
- **`products-index.json`** : pointe vers chaque fichier ; sert de point d'entrée au chargement.
- **`catalog.js`** : charge et normalise tout le catalogue.

---

## 2. Convention de données

| Règle | Détail |
|---|---|
| Données simulées | Chaque produit de démonstration porte `isDemo: true` (et `reviews.isDemo: true`). Les originaux ont `isDemo: false`. |
| Identifiants | `supermodelId` unique par produit. `skuId`, `skuCode`, `gtins` uniques par variante. |
| Images | Chemins **locaux** (`/images/products/<slug>/<fichier>.jpg`) pour les produits démo. Aucune URL Decathlon inventée. |
| Prix / stocks | Fictifs, jamais présentés comme officiels Decathlon. |
| Structure | Fidèle à la structure Decathlon d'origine (mêmes noms de propriétés) + champs enrichis. |

---

## 3. Structure d'un produit (champs principaux)

Chaque fichier produit reprend la structure Decathlon d'origine **et** ajoute des champs enrichis pour la Smart Description.

### Bloc catalogue Decathlon (conservé)

`freshness`, `supermodelId`, `webLabel`, `brandId`/`brandLabel`/`brandUrl`/`brandLogo*`, `mainParentCategory`, `categories`, `categoriesNames`, `categoryLocationTriggers`, `commercialProductNature`, `productNatureGroupLevel1/2`, `productNatureType`, `parentProductNatureLabel`, `natureLabel`, `productNatureId`, `catchline`, `description`, `designedFor`, `genders`, `genderSuitabilities`, `availableColors`, `availableOnline`, `sellableOnline`, `isOnlyInStores`, `isSupermodelAvailable`, `guarantee`, `communicationWeight`, `maintenanceAdv`, `careInstructions`, `careSymbols`, `climateImpactKgCO2e`, `labTests`, `productBenefits`, `functionalities`, `structurationValues`, `sports`, `sportGroups`, `sportDisciplines`, `sportActivities`, `variantType`, `productOrigin`, `types`, `url`, `supermodelPath`, `varianceCodes`, `reviews`, `rankings`.

### `models[]` et `skus[]`

- **`models[]`** : une entrée par coloris. Contient `colors`, `genericColors`, `composition`, `medias.images.product[]` (galerie) et `skus[]`.
- **`skus[]`** : une entrée par taille. Contient `price`, `priceWithoutTaxes`, `promoPrice`, `stock`, `availability`, `size`, `sizeGroups`, `weight`, `gtins`, `skuCondition`, `state`.

### Champs enrichis (Smart Description + IA + E-commerce)

| Champ | Rôle |
|---|---|
| `productType` | Type de page : `simple`, `technical`, `surfing_equipment`, `wearable`, `protection`. |
| `displayConfig` | Sections à afficher : `gallery`, `sizeSelector`, `colorSelector`, `technicalSpecs`, `sizeGuide`, `usageTips`, `careGuide`, `compatibleAccessories`, `environmentalInfo`, `repairabilityInfo`, `workshopAvailability`. |
| `pricing` | `{ price, priceMin, priceMax, promoPrice, isPromo, currency }`. |
| `technicalSpecs` | Caractéristiques propres au produit (jamais incohérentes avec le type). |
| `materials` | `[{ part, material, percentage }]`. |
| `dimensions` | Dimensions physiques (avec unité / note). |
| `weightSpec` | `{ value, unit, note }`. |
| `relatedAccessories` | `[{ name, supermodelId, relation }]` — accessoires compatibles du catalogue. |
| `aiProfiles` | `{ beginner, intermediate, expert }` : `tone`, `keyPoints[]`, `sampleDescription` — base pour l'IA (aucune invention : les faits proviennent des specs). |
| `surfing` | Bloc **spécifique surf** (voir §4). Uniquement sur les produits de surf. |
| `sportSpecific` | Bloc adapté pour les produits **non surf** (activités, conseils d'usage). |
| `isDemo` | `true` pour les données simulées. |

---

## 4. Bloc spécifique Surfing (`surfing`)

Présent uniquement sur les produits liés au surf (planches, combinaisons, leash, ailerons, wax, poncho, sac, casque nautique) :

```json
"surfing": {
  "surfType": ["longboard", "funboard", "planche d'école"],
  "surferLevel": "débutant",
  "usageConditions": "Vagues de 0,5 à 1,5 m, spots de sable...",
  "recommendedWaterTemperature": "> 16°C",
  "uvProtection": "Revêtement résistant aux UV",
  "saltWaterResistance": "Oui — traitées contre le sel",
  "durability": "2 à 3 saisons d'utilisation régulière",
  "safetyTips": ["...", "..."],
  "usageTips": ["...", "..."],
  "recommendedEquipment": ["Leash...", "Combinaison...", "..."]
}
```

Pour les produits **non surf**, ce bloc est **absent** et remplacé par `sportSpecific` (activités, conseils adaptés au sport concerné).

---

## 5. `products-index.json`

```jsonc
{
  "isDemo": true,
  "version": "1.0.0",
  "generatedAt": "2026-12-04",
  "count": 19,
  "originalFiles": [
    { "supermodelId": "300219", "name": "...", "type": "original", "productType": "simple", "path": "original/chaussettes.json" },
    { "supermodelId": "342976", "name": "...", "type": "original", "productType": "technical", "path": "original/velo-gravel.json" }
  ],
  "products": [
    {
      "supermodelId": "900101", "slug": "planche-surf-debutant", "name": "...",
      "brand": "OLAIAN", "category": "Surf", "subCategory": "Planches de surf",
      "productType": "surfing_equipment", "price": 279.99, "promoPrice": 219.99,
      "currency": "EUR", "availableOnline": true, "isDemo": true,
      "path": "products/surf/planche-surf-debutant.json"
    }
  ]
}
```

Chemins **relatifs au dossier `data/`**.

---

## 6. Utilisation de `catalog.js`

```js
const catalog = require('./data/catalog');

const tous      = catalog.getAllProducts();          // 2 originaux + 19 démo (normalisés)
const originaux = catalog.getOriginalProducts();     // les 2 produits Decathlon
const produit   = catalog.getProductById('900101');  // un produit
const surf      = catalog.getProductsByCategory('Surf');
const montres   = catalog.getProductsByType('wearable');
const resultats = catalog.searchProducts('combinaison');
const reco      = catalog.getRecommendations({ sport: 'surf', level: 'débutant', budget: 200 });
const sections  = catalog.getDisplayConfig(produit); // sections Smart Description
```

Pour un test rapide :

```bash
node data/catalog.js
```

`catalog.js` renvoie des objets **normalisés** (id, name, pricing, images, sizes, colors, technicalSpecs, aiProfiles, displayConfig, surfing/sportSpecific, …) sans jamais modifier les fichiers sources.

---

## 7. Vérifications effectuées

- Tous les fichiers JSON sont valides (`JSON.parse`).
- `supermodelId` uniques sur les 21 produits.
- `skuId` / `skuCode` uniques dans tout le catalogue.
- Les 2 fichiers de `original/` sont inchangés (intégrité SHA256 vérifiée).
- Les images démo utilisent des chemins locaux clairement identifiés.
