# Plan d'Implémentation — Options de Comptabilisation SCF et Bons de Livraison / Réception dans les Listes de Factures (Ventes & Achats)

## Contexte et Objectif
Intégrer dans les listes de factures des modules **Gestion des Ventes** et **Gestion des Achats** les mêmes fonctionnalités avancées que celles présentes dans la page **Factures et Pièces** :
1. **Colonne Bon de Sortie (BS) dans Ventes et Bon de Réception (BL) dans Achats** : affichage de la référence liée (ou bouton de génération directe `+ BS` / `+ BL`) et ouverture immédiate de l'aperçu modal du bon avec impression, téléchargement PDF et lien vers le Magasin.
2. **Flux de Comptabilisation SCF complet** : affichage détaillé du statut comptable (`Comptabilisée` / `Brouillon`, indicateur `Encaissé auto` / `Décaissé auto`, catégorie d'achat) et ouverture de la fenêtre de confirmation comptable permettant de prévisualiser les écritures du journal SCF avant validation.

---

## Architecture et Flux Fonctionnel

```
┌────────────────────────────────────────────────────────────────────────────┐
│            LISTES DES FACTURES (GESTION DES VENTES & ACHATS)               │
└───────────────────┬────────────────────────────────────┬───────────────────┘
                    │                                    │
                    ▼                                    ▼
┌───────────────────────────────────────┐  ┌─────────────────────────────────┐
│     Colonne Bon Magasin (BS / BL)     │  │   Colonne & Action Compta SCF   │
├───────────────────────────────────────┤  ├─────────────────────────────────┤
│ • Bon existant : Badge réf clickable  │  │ • Statut : Comptabilisée ou     │
│   (ex: BS-2026-001 / BL-2026-001)     │  │   Brouillon                     │
│ • Aucun bon lié : Bouton "+ BS" /     │  │ • Indicateur : Encaissé auto /  │
│   "+ BL" générant le bon à partir     │  │   Décaissé auto (Espèces/Banque)│
│   des lignes de la facture            │  │ • Catégorie SCF (pour Achats)   │
└───────────────────┬───────────────────┘  └─────────────────┬───────────────┘
                    │                                        │
                    ▼                                        ▼
┌───────────────────────────────────────┐  ┌─────────────────────────────────┐
│    Aperçu Modal du Bon (BS / BL)      │  │  Modal de Confirmation Compta   │
├───────────────────────────────────────┤  ├─────────────────────────────────┤
│ • Aperçu formaté du document          │  │ • Prévisualisation des lignes   │
│ • Impression directe (A4)             │  │   Débit / Crédit (411, 401,     │
│ • Téléchargement PDF                  │  │   70x, 38x/6xx/2xx, 445x)       │
│ • Bouton d'accès au module Magasin    │  │ • Validation et génération des  │
│                                       │  │   écritures au Journal SCF      │
└───────────────────────────────────────┘  └─────────────────────────────────┘
```

---

## Fonctionnalités Clés et Spécifications

### 1. Liste des Factures dans la Gestion des Ventes
- **Colonne « Bon de Sortie (BS) »** :
  - Recherche automatique du Bon de Sortie lié à la facture (par identifiant de bon, numéro de bon ou référence de facture).
  - Si un Bon de Sortie est associé : affiche un badge interactif avec la référence (ex. `BS-2026-001`). Un clic ouvre directement la fenêtre d'aperçu du Bon de Sortie avec les options d'impression, d'export PDF et de redirection vers le Magasin.
  - Si aucun Bon de Sortie n'est encore lié : affiche un bouton d'action rapide `+ BS` permettant de créer automatiquement le Bon de Sortie correspondant aux articles de la facture et d'ouvrir son aperçu.
- **Colonne « Comptabilité SCF » et Action de Comptabilisation** :
  - Badge d'état `Comptabilisée` (émeraude) ou `Brouillon` (ambre).
  - Affichage du sous-badge `Encaissé auto` lorsque la facture est comptabilisée avec un mode de règlement au comptant (`Espèces` ou `Banque`).
  - Bouton d'action `Comptabiliser SCF` (dans la colonne ou la barre d'actions de la ligne) ouvrant la fenêtre de prévisualisation des écritures comptables SCF (comptes `411`, `700/701/704`, `4457`) avant confirmation.

### 2. Liste des Factures dans la Gestion des Achats
- **Colonne « Bon de Réception (BL) »** :
  - Recherche automatique du Bon de Réception / Entrée lié à la facture d'achat.
  - Si un Bon de Réception est associé : affiche un badge interactif avec la référence (ex. `BL-2026-001`). Un clic ouvre directement la fenêtre d'aperçu du Bon de Réception avec impression, export PDF et lien vers le Magasin.
  - Si aucun Bon de Réception n'est encore lié : affiche un bouton d'action rapide `+ BL` qui génère le Bon d'Entrée à partir des lignes de la facture d'achat et ouvre immédiatement son aperçu.
- **Colonne « Comptabilité SCF » et Action de Comptabilisation** :
  - Badge de catégorie comptable d'achat (Marchandises `380`, Matières `381`, Services `61/62`, Immobilisations `21`) identique à la page Factures et Pièces.
  - Badge d'état `Comptabilisée` ou `Brouillon`, accompagné de l'indicateur `Décaissé auto` pour les règlements en `Espèces` ou `Banque`.
  - Bouton `Comptabiliser SCF` ouvrant la fenêtre de confirmation comptable SCF pour contrôler l'équilibre Débit / Crédit avant validation définitive.

---

## Design et Expérience Utilisateur
- **Hiérarchie visuelle tabulaire** : alignement strict des colonnes numériques à droite (`tabular-nums`), badges de référence en police monospace pour les numéros de pièces (`BS-...`, `BL-...`, `FAC-...`), et codes couleurs cohérents (émeraude pour les sorties et écritures validées, indigo/bleu pour les réceptions d'achats, ambre pour les brouillons).
- **Fluidité des actions** : ouverture instantanée des aperçus modaux sans quitter l'onglet actif de Gestion des Ventes ou Gestion des Achats.
