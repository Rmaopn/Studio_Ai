# 🎬 AI Cinema Studio Local Hub v1

> Studio de production cinématographique local-first, natif JSON, avec intégration IA Mistral et orchestration n8n.

---

## 📋 Prérequis

| Outil | Version minimale | Lien |
|-------|-----------------|------|
| Node.js | v18+ | [nodejs.org](https://nodejs.org/) |
| **ou** Bun | v1.0+ | [bun.sh](https://bun.sh/) |
| SQLite | Inclus (via Prisma) | — |

> SQLite est utilisé par défaut — **aucune installation de base de données externe nécessaire**.

---

## 🚀 Installation

```bash
# 1. Cloner ou copier le dossier du projet
cp -r /chemin/vers/ai-cinema-studio ./ai-cinema-studio
cd ai-cinema-studio

# 2. Installer les dépendances
npm install
# ou : bun install

# 3. Initialiser la base de données
npx prisma db push
# ou : bunx prisma db push

# 4. (Optionnel) Insérer les données de démonstration
# Ouvrir http://localhost:3000/api/seed dans votre navigateur

# 5. Lancer le serveur de développement
npm run dev
# ou : bun run dev
```

L'application est accessible sur : **http://localhost:3000**

---

## 🏗️ Architecture du Projet

```
ai-cinema-studio/
├── prisma/
│   └── schema.prisma          # Schéma BDD (18+ entités, SQLite)
├── public/
│   └── uploads/               # Images uploadées (personnages, lieux, props)
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Layout racine (dark theme, Inter font)
│   │   ├── page.tsx           # Shell principal (sidebar + contenu)
│   │   └── api/               # Routes API REST
│   │       ├── seed/route.ts
│   │       ├── projects/      # CRUD projets
│   │       ├── scenes/        # CRUD scènes
│   │       ├── sequences/     # CRUD séquences
│   │       ├── shots/         # CRUD plans
│   │       ├── characters/    # CRUD personnages
│   │       ├── locations/     # CRUD lieux
│   │       ├── props/         # CRUD accessoires
│   │       ├── agents/        # CRUD agents IA
│   │       ├── workflows/     # CRUD workflows n8n
│   │       ├── continuity/    # CRUD continuité
│   │       ├── mistral/       # Proxy API Mistral
│   │       ├── n8n/           # Proxy webhooks n8n
│   │       ├── import/        # Import JSON
│   │       ├── exports/       # Export JSON
│   │       ├── upload/        # Upload d'images
│   │       ├── settings/      # Configuration
│   │       └── logs/          # Journal d'activité
│   ├── components/
│   │   └── studio/            # 12 panneaux de l'interface
│   │       ├── DashboardPanel.tsx
│   │       ├── ProjectsPanel.tsx
│   │       ├── StoryboardPanel.tsx
│   │       ├── CharactersPanel.tsx
│   │       ├── LocationsPanel.tsx
│   │       ├── PropsPanel.tsx
│   │       ├── ContinuityPanel.tsx
│   │       ├── AgentsPanel.tsx
│   │       ├── WorkflowsPanel.tsx
│   │       ├── ImportExportPanel.tsx
│   │       ├── LogsPanel.tsx
│   │       ├── SettingsPanel.tsx
│   │       └── ImageUpload.tsx
│   └── lib/
│       ├── store.ts           # Store Zustand (état global)
│       └── prisma.ts          # Client Prisma
├── .env                       # Variables d'environnement
├── package.json
├── tailwind.config.ts
└── next.config.ts
```

---

## 📦 Entités du Modèle de Données (18+)

| Entité | Description |
|--------|-------------|
| **Project** | Projet (film, série, pilote, court-métrage) |
| **Scene** | Scène avec description, dialogue, mood |
| **Sequence** | Séquence regroupant des scènes |
| **Shot** | Plan (type caméra, angle, mouvement, durée) |
| **Character** | Personnage (rôle, apparence, bio, relations) |
| **Location** | Lieu de tournage (intérieur/extérieur, période) |
| **Prop** | Accessoire / objet de scène |
| **Agent** | Agent IA (modes : Auto, Manuel, Template, Clone) |
| **Workflow** | Workflow n8n (webhooks, triggers) |
| **ContinuityEntry** | Point de continuité (vérification narrative) |
| **ActivityLog** | Journal d'activité |
| **VersionHistory** | Historique de versionnage |
| **ExportBundle** | Archive d'export JSON |

---

## 🎛️ Panneaux de l'Interface (12)

| # | Panneau | Fonctionnalité |
|---|---------|---------------|
| 0 | **Dashboard** | Statistiques, projets récents, activité, actions rapides |
| 1 | **Projets** | CRUD projets avec filtres (type, statut) |
| 2 | **Storyboard** | 6 vues : Grille, Liste, Séquence, Scène, Plan, Pipeline |
| 3 | **Personnages** | Fiches personnages avec filtres par rôle + images |
| 4 | **Lieux** | Fiches lieux (intérieur/extérieur/mixte) + images |
| 5 | **Props** | Gestion des accessoires + images |
| 6 | **Continuité** | Suivi de continuité narrative |
| 7 | **Agents IA** | Création agents (4 modes), filtres par statut |
| 8 | **Workflows n8n** | Webhooks, test de connexion |
| 9 | **Import/Export** | Import/Export JSON natif, drag & drop |
| 10 | **Journal** | Historique d'activité |
| 11 | **Paramètres** | Clé Mistral, config n8n, stockage, thème |

---

## 🔑 Configuration

### Variables d'environnement (`.env`)

Créer un fichier `.env` à la racine du projet :

```env
# Base de données SQLite (par défaut)
DATABASE_URL="file:./dev.db"

# Clé API Mistral (optionnel - pour les fonctionnalités IA)
MISTRAL_API_KEY="votre-cle-mistral-ici"

# Instance n8n locale (optionnel - pour l'orchestration)
N8N_URL="http://localhost:5678"
N8N_API_KEY=""
```

### Clé API Mistral

1. Créer un compte sur [mistral.ai](https://mistral.ai)
2. Générer une clé API dans le dashboard
3. Entrer la clé dans **Paramètres** (panneau 11) ou dans le fichier `.env`

### Instance n8n

1. Installer n8n localement : `npm install -g n8n`
2. Lancer : `npx n8n`
3. Configurer l'URL dans **Paramètres > Workflows n8n**

---

## 🤖 Intégration IA (Mistral)

L'application utilise l'API Mistral pour :

- **Génération automatique** de scènes, dialogues, descriptions
- **Analyse de scènes** (ton, mood, tension)
- **Vérification de continuité** narrative
- **Génération de fiches personnages** (apparence, traits, relations)
- **Suggestion de plans** (angles, mouvements de caméra)

Les agents IA fonctionnent en **4 modes** :
- **Auto** : Génération complète par l'IA
- **Manuel** : Création assistée avec suggestions
- **Template** : À partir d'un modèle prédéfini
- **Clone** : Duplication et variation d'un agent existant

---

## 📁 Import / Export JSON

Le format JSON natif permet de :

- **Exporter** un projet complet (ou par type d'entité)
- **Importer** un projet depuis un fichier JSON
- **Drag & drop** de fichiers JSON directement dans l'interface
- **Versionner** les exports avec horodatage

Format d'export :
```json
{
  "version": "1.0",
  "exportedAt": "2026-07-06T10:00:00Z",
  "project": { ... },
  "scenes": [ ... ],
  "characters": [ ... ],
  "locations": [ ... ],
  "props": [ ... ]
}
```

---

## 🎨 Personnalisation du Thème

L'interface utilise un thème sombre par défaut avec Tailwind CSS. La personnalisation est accessible depuis **Paramètres > Thème**.

---

## 🛠️ Commandes Utiles

```bash
# Développement
npm run dev              # Serveur de développement (port 3000)
npm run build            # Build de production
npm run start            # Lancer la build de production

# Base de données
npx prisma db push       # Pousser le schéma vers SQLite
npx prisma db reset      # Réinitialiser la BDD (supprime les données)
npx prisma generate      # Régénérer le client Prisma
npx prisma migrate dev   # Créer une migration

# Qualité
npm run lint             # Linter ESLint
```

---

## 🖼️ Gestion des Images

Les images (personnages, lieux, props) sont stockées dans `public/uploads/`. L'upload se fait directement depuis les cartes de chaque entité.

Formats supportés : JPG, PNG, WebP, GIF

---

## 🏛️ Stack Technique

| Technologie | Usage |
|------------|-------|
| **Next.js 16** | Framework fullstack React |
| **React 19** | Interface utilisateur |
| **TypeScript** | Typage statique |
| **Tailwind CSS 4** | Styles utilitaires |
| **Prisma** | ORM (SQLite) |
| **Zustand** | Gestion d'état client |
| **shadcn/ui** | Composants UI |
| **Radix UI** | Primitives accessibles |
| **Lucide React** | Icônes |
| **dnd-kit** | Drag & drop |
| **Mistral API** | Génération IA |
| **n8n** | Orchestration workflows |

---

## 📄 Licence

Projet personnel — vous êtes propriétaire du code source complet.# Studio_Ai
# storyboardAI
# storyboardAI
