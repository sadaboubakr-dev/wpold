# Graphique Mensuel Ventes vs Achats sur le Tableau de Bord (Recharts)

Ajout d'un graphique financier interactif sur le Tableau de Bord permettant de visualiser mois par mois (Janvier à Décembre) les **Ventes**, les **Achats** et la **courbe du Résultat Net** pour l'exercice fiscal en cours, avec possibilité de basculer entre la vue **Comptable HT (comptes SCF 70 & 60)** et la vue **Facturation TTC**.

## User Review & Critical Decisions

> [!IMPORTANT]
> Les choix suivants ont été validés lors de la clarification et guident l'implémentation :

- **Décision Confirmée 1 — Source de données et bascule HT / TTC** : Par défaut, le graphique affiche les montants **HT comptabilisés** issus des écritures du Grand Livre (Comptes **70x** pour les Ventes et **60x** pour les Achats), en parfaite cohérence avec les cartes KPI du Tableau de Bord. Un sélecteur segmenté permet de basculer instantanément vers la vue **TTC (Factures)** ou **Toutes factures (y compris brouillons)**.
- **Décision Confirmée 2 — Format visuel Recharts (ComposedChart)** : Affichage sur les 12 mois de l'exercice fiscal (`Jan` à `Déc`) combinant deux barres groupées (**Ventes** et **Achats**) et une courbe superposée (**Résultat Net mensuel = Ventes − Achats**) pour identifier d'un coup d'œil la rentabilité mensuelle.

---

## 1. Overview & Core Concept

- **Ce que fait la fonctionnalité** : Offre dès l'ouverture du Tableau de Bord une synthèse visuelle comparative des flux commerciaux et comptables sur les 12 mois de l'exercice fiscal (`enterprise.exercice`, ou sélection d'exercice disponible).
- **Public cible** : Dirigeants, comptables et gestionnaires utilisant la plateforme SCF Algérien qui souhaitent suivre l'évolution mensuelle du chiffre d'affaires, des approvisionnements et de la marge brute sans devoir parcourir les journaux.
- **Valeur ajoutée** : Lecture immédiate de la saisonnalité, détection rapide des mois déficitaires ou excédentaires grâce à la courbe de résultat net, et cohérence directe avec les soldes SCF de classes 6 et 7.

---

## 2. User Experience & Visual Design

- **Parcours Utilisateur** :
  1. L'utilisateur accède au **Tableau de Bord** et visualise, juste sous les 4 cartes KPI principales, la section **Aperçu Financier Mensuel — Ventes vs Achats (Exercice en cours)**.
  2. Par défaut, les 12 mois de l'exercice fiscal (`Jan` à `Déc`) s'affichent avec les barres **Ventes HT (Cpt 70)** en vert émeraude, **Achats HT (Cpt 60)** en ambre, et la courbe **Résultat Net** en bleu/indigo.
  3. L'utilisateur peut utiliser les contrôles segmentés en haut à droite de la carte pour :
     - Basculer entre **Comptabilisé HT (SCF 70/60)** et **Factures TTC**.
     - Filtrer l'année fiscale si plusieurs exercices sont présents.
  4. Au survol d'un mois, une infobulle (Tooltip) formatée en chiffres tabulaires (`tabular-nums`) présente le détail exact en Dinars Algériens (`DA`) : Ventes, Achats, Résultat Net du mois et taux de marge mensuel.
- **Identité Visuelle & Thème** :
  - *Esthétique* : Tableau de bord financier SaaS haute précision, surface sombre structurée (`ambient-card`) avec bordures fines (`1px`) et zéro surcharge décorative.
  - *Palette de couleurs* :
    - **Ventes** : Vert Émeraude (`#10b981`) — cohérent avec le KPI Ventes HT.
    - **Achats** : Ambre (`#f59e0b`) — cohérent avec le KPI Achats HT.
    - **Résultat Net** : Indigo/Primaire (`#38bdf8` / `#6366f1`) en ligne fluide avec points d'ancrage.
  - *Typographie & Discipline Tabulaire* : Tous les montants en Dinars Algériens (`DA`), les axes Y et les infobulles utilisent une police monospace / `tabular-nums` pour un alignement vertical irréprochable.
- **États d'interface** :
  - *État peuplé* : Graphique Recharts `ResponsiveContainer` fluide avec grille horizontale discrète et légende interactive.
  - *État vide (aucune écriture/facture sur l'exercice)* : Message explicite au centre du canevas invitant à saisir ou comptabiliser une première facture, accompagné d'un bouton d'action rapide vers l'onglet Factures.

---

## 3. Key Product Decisions & Trade-Offs

- **Décision 1 : Utilisation d'un `ComposedChart` Recharts (Barres + Ligne)**
  - *Approche choisie* : Combiner `Bar` (Ventes), `Bar` (Achats) et `Line` (Résultat Net) dans un même composant `ComposedChart` encapsulé dans un `ResponsiveContainer`.
  - *Pourquoi* : Permet de conserver le comparatif côte-à-côte des barres mensuelles tout en matérialisant visuellement l'écart net (bénéfice ou déficit mensuel) sans nécessiter un second graphique.
- **Décision 2 : Agrégation mensuelle mémorisée (`useMemo`) sur les 12 mois**
  - *Approche choisie* : Pré-calculer un tableau fixe de 12 objets (`mois: 01..12`) pour l'exercice fiscal actif à partir de `ecritures` (mode SCF HT) ou `factures` (mode TTC).
  - *Pourquoi* : Garantit que l'axe horizontal affiche toujours les 12 mois complets de l'exercice fiscal dans l'ordre chronologique (`Jan` → `Déc`), même si certains mois n'ont pas encore d'opérations (`0 DA`).

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Diagramme des Composants** :

```
┌────────────────────────────────────────────────────────────────────────────┐
│                           Tableau de Bord (Dashboard)                      │
├────────────────────────────────────────────────────────────────────────────┤
│  1. Bandeau Entreprise & Alerte Échéance G50                               │
│  2. Cartes KPI (Ventes HT, Achats HT, Résultat Brut, Trésorerie)           │
│                                                                            │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │  3. Carte : Évolution Mensuelle Ventes vs Achats (Exercice Fiscal)   │  │
│  │  ┌────────────────────────────────────────────────────────────────┐  │  │
│  │  │ En-tête : Titre + Sélecteur Mode [SCF HT (70/60) | Factures TTC]│  │  │
│  │  │           + Sélecteur d'Exercice Fiscal                        │  │  │
│  │  └────────────────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────────────────┐  │  │
│  │  │ Bandeau Synthèse Annuelle : Total Ventes · Total Achats · Net  │  │  │
│  │  └────────────────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────────────────┐  │  │
│  │  │ Recharts <ResponsiveContainer> -> <ComposedChart> (12 mois)    │  │  │
│  │  │   ├── <CartesianGrid strokeDasharray="3 3" vertical={false} /> │  │  │
│  │  │   ├── <XAxis dataKey="monthLabel" /> (Jan .. Déc)              │  │  │
│  │  │   ├── <YAxis tickFormatter={formatCompactDA} />                │  │  │
│  │  │   ├── <Tooltip content={<CustomFinancialTooltip />} />         │  │  │
│  │  │   ├── <Bar dataKey="ventes" name="Ventes" fill="#10b981" />    │  │  │
│  │  │   ├── <Bar dataKey="achats" name="Achats" fill="#f59e0b" />    │  │  │
│  │  │   └── <Line dataKey="resultat" name="Résultat Net" />          │  │  │
│  │  └────────────────────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
│  4. Grille Inférieure : Factures en brouillon & Répartition par Journal    │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Modèle de Données & Calcul Mensuel** :
  - Pour chaque mois `m` (`01` à `12`) de l'année fiscale sélectionnée (`chartYear`, initialisée sur `enterprise.exercice`) :
    - **Mode `SCF_HT` (par défaut)** :
      - Parcourt les `ecritures` dont `date` commence par `${chartYear}-${m}` (hors écritures d'ouverture / à-nouveau).
      - `ventes` = somme de `(credit - debit)` sur les lignes où `compteNumero.startsWith('70')`.
      - `achats` = somme de `(debit - credit)` sur les lignes où `compteNumero.startsWith('60')`.
      - `resultat` = `ventes - achats`.
    - **Mode `FACTURES_TTC` (option TTC)** :
      - Parcourt les `factures` dont `date` commence par `${chartYear}-${m}`.
      - `ventes` = somme de `totalTTC` pour `type === 'VENTE'`.
      - `achats` = somme de `totalTTC` pour `type === 'ACHAT'`.
      - `resultat` = `ventes - achats`.
- **Interactions & États** :
  - Sélecteur de mode (`chartMetricMode`: `'SCF_HT' | 'FACTURES_TTC'`) mettant à jour instantanément les séries du graphique et les totaux annuels affichés.
  - Sélecteur d'exercice (`chartYear`) synchronisé avec l'exercice fiscal de l'entreprise (`enterprise.exercice`) et permettant d'explorer les années disponibles.
