# Comptabilité SCF Algérien — Plateforme SaaS Multi-Entreprises

Plateforme SaaS moderne de comptabilité et de fiscalité algérienne, conforme au **Système Comptable Financier (SCF)** et aux exigences de la **Direction Générale des Impôts (DGI)**.

---

## 🏛️ Architecture du Projet

Le projet suit une architecture full-stack découplée, modulaire et typée de bout en bout en **TypeScript** :

```
├── api/                    # Fonctions Serverless (Vercel / Netlify)
├── assets/                 # Ressources graphiques statiques
├── prisma/                 # Schéma de base de données Prisma ORM (Supabase PostgreSQL)
├── public/                 # Manifest PWA, icônes, logos et polices
├── scripts/                # Scripts d'administration et de maintenance
│   ├── create_superadmin.cjs # Initialisation / réinitialisation du Super Admin
│   └── README.md
├── src/                    # Frontend React 19 + Tailwind CSS + Framer Motion
│   ├── components/         # Composants métiers (G50, Bilan, TCR, Factures, GrandLivre, etc.)
│   ├── contexts/           # Contextes React globaux (AuthContext, etc.)
│   ├── data/               # Données de référence et catalogues fiscaux (ex: catégories SCF)
│   ├── pages/              # Pages d'authentification et vues principales
│   ├── utils/              # Modules utilitaires (export PDF, calculs fiscaux, cache, API)
│   ├── defaultData.ts      # Données initiales et valeurs par défaut
│   ├── i18n.tsx            # Internationalisation et labels bilingues
│   ├── index.css           # Thème global et styles Tailwind
│   ├── main.tsx            # Point d'entrée React et montage DOM
│   ├── supabaseClient.ts   # Ré-export canonique du client Supabase
│   └── types.ts            # Types, modèles de données et interfaces TypeScript stricts
├── server.ts               # Serveur API Express + Middleware Vite + Adaptateur PostgreSQL/Prisma
├── database.json           # Stockage JSON local atomique (développement hors ligne)
├── metadata.json           # Métadonnées plateforme et autorisations
├── tsconfig.json           # Configuration du compilateur TypeScript
└── vite.config.ts          # Configuration du bundler Vite
```

---

## 🚀 Fonctionnalités Clés

1. **Comptabilité Générale (SCF)** :
   - Plan des comptes conforme au SCF (Classes 1 à 7).
   - Saisie des écritures équilibrées (Débit = Crédit) dans les journaux : Achat, Vente, Banque, Caisse, OD, Stocks.
   - Grand Livre et Balance générale interactifs.
   - Bilan comptable et Tableau des Comptes de Résultat (TCR).

2. **Fiscalité Algérienne Dématérialisée** :
   - **Déclaration G50 (Modèle Officiel DGI)** : 10 pages au format A4 rigoureux, couvrant l'IBS, l'IRG/Salaires, la TAP, les taxes indirectes, la TVA et la récapitulation.
   - **Déclaration G12** : Déclaration simplifiée pour le régime de l'IFU.
   - Export PDF haute fidélité avec compression vectorielle optimisée.

3. **Gestion Commerciale & Stocks** :
   - Facturation Achat / Vente avec ventilation automatique de la TVA (0%, 9%, 19%) et du droit de timbre fiscal.
   - Bons de livraison (BL Achat) et Bons de sortie (BS Vente) avec génération automatique des écritures de mouvement de stock.

4. **Multi-Tenancy & SaaS** :
   - Isolation complète des données par entreprise / dossier.
   - Gestion des rôles et autorisations (Super Admin, Admin, Comptable, Observateur).
   - Plans d'abonnement SaaS configurables et journaux d'audit de sécurité.

---

## 🛠️ Commandes & Scripts

```bash
# Lancement de l'application en mode développement
npm run dev

# Vérification du typage statique (linting)
npm run lint

# Compilation pour la production (Vite + esbuild pour server.ts)
npm run build

# Démarrage du serveur en production
npm start

# Création ou réinitialisation du compte Super Admin
npm run admin:create-superadmin
```

---

## 🔒 Sécurité & Bonnes Pratiques

- **Chiffrement des mots de passe** : Hachage sécurisé via `bcryptjs`.
- **Authentification** : Jetons JWT signés avec secret d'environnement.
- **Protection des en-têtes** : Sécurisation HTTP avec `helmet` et limitation de débit avec `express-rate-limit`.
- **Persistance résiliente** : Double couche d'accès aux données (PostgreSQL via connexion mutualisée / Prisma, avec réplication atomique en mémoire).
