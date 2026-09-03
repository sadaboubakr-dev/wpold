/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CategorieFactureAchat {
  id: string; // Numéro de compte SCF principal (ex: '380', '606', '2183')
  compteNumero: string;
  nom: string;
  groupeId: 'STOCKED' | 'CHARGES' | 'INVESTISSEMENT';
  groupeNumero: 1 | 2 | 3;
  groupeTitre: string;
  groupeSousTitre: string;
  sousGroupe?: string;
  classe: number; // 3, 6 ou 2
  description: string;
  exemples: string;
  compteContrepartie: string; // '401' ou '404'
  compteContrepartieNom: string; // Fournisseurs ou Fournisseurs d'immobilisations
  compteTva: string; // '44566' ou '44562'
  compteTvaNom: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
}

export const CATEGORIES_FACTURE_ACHAT: CategorieFactureAchat[] = [
  // =========================================================================
  // 1. LES FACTURES D'ACHATS STOCKÉS (Classe 38 puis Classe 3)
  // Ce sont les achats de biens matériels qui vont transiter par les magasins
  // ou entrepôts de l'entreprise avant d'être vendus ou utilisés dans la production.
  // =========================================================================
  {
    id: '380',
    compteNumero: '380',
    nom: 'Achats de marchandises',
    groupeId: 'STOCKED',
    groupeNumero: 1,
    groupeTitre: "1. Achats stockés (Classe 38 puis Classe 3)",
    groupeSousTitre: "Biens matériels transitant par magasins/entrepôts avant revente ou utilisation",
    classe: 3,
    description: "Biens achetés pour être revendus en l'état, sans transformation.",
    exemples: "Serveurs d'entreprise, routeurs, matériel informatique destinés à la revente.",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-emerald-500/10',
    badgeText: 'text-emerald-400',
    badgeBorder: 'border-emerald-500/20'
  },
  {
    id: '381',
    compteNumero: '381',
    nom: 'Achats de matières premières',
    groupeId: 'STOCKED',
    groupeNumero: 1,
    groupeTitre: "1. Achats stockés (Classe 38 puis Classe 3)",
    groupeSousTitre: "Biens matériels transitant par magasins/entrepôts avant revente ou utilisation",
    classe: 3,
    description: "Biens destinés à être transformés dans un processus de production ou de construction.",
    exemples: "Matières premières métalliques, composants, bois, agrégats destinés à la fabrication.",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-emerald-500/10',
    badgeText: 'text-emerald-400',
    badgeBorder: 'border-emerald-500/20'
  },
  {
    id: '382',
    compteNumero: '382',
    nom: "Achats d'autres approvisionnements",
    groupeId: 'STOCKED',
    groupeNumero: 1,
    groupeTitre: "1. Achats stockés (Classe 38 puis Classe 3)",
    groupeSousTitre: "Biens matériels transitant par magasins/entrepôts avant revente ou utilisation",
    classe: 3,
    description: "Consommables avec suivi en stock.",
    exemples: "Pièces de rechange automobile, emballages, câblage réseau stocké.",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-emerald-500/10',
    badgeText: 'text-emerald-400',
    badgeBorder: 'border-emerald-500/20'
  },

  // =========================================================================
  // 2. LES FACTURES DE CHARGES ET SERVICES (Classe 6)
  // Ce sont les achats de biens et de services consommés immédiatement au cours
  // de l'exercice (frais de fonctionnement). Ils n'entrent pas en stock.
  // =========================================================================
  
  // Achats non stockés (Comptes 60)
  {
    id: '604',
    compteNumero: '604',
    nom: "Achats d'études et prestations de services",
    groupeId: 'CHARGES',
    groupeNumero: 2,
    groupeTitre: "2. Charges et services (Classe 6)",
    groupeSousTitre: "Consommation immédiate / frais de fonctionnement (non stockés)",
    sousGroupe: "Achats non stockés (Comptes 60)",
    classe: 6,
    description: "Sous-traitance directe liée à l'activité principale.",
    exemples: "Études techniques, prestations de sous-traitance intégrée au projet/chantier.",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-blue-500/10',
    badgeText: 'text-blue-400',
    badgeBorder: 'border-blue-500/20'
  },
  {
    id: '605',
    compteNumero: '605',
    nom: "Achats de matériels, équipements et travaux",
    groupeId: 'CHARGES',
    groupeNumero: 2,
    groupeTitre: "2. Charges et services (Classe 6)",
    groupeSousTitre: "Consommation immédiate / frais de fonctionnement (non stockés)",
    sousGroupe: "Achats non stockés (Comptes 60)",
    classe: 6,
    description: "Petit matériel et outillage non immobilisable.",
    exemples: "Petit outillage à main, instruments non amortissables, petits travaux d'aménagement.",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-blue-500/10',
    badgeText: 'text-blue-400',
    badgeBorder: 'border-blue-500/20'
  },
  {
    id: '606',
    compteNumero: '606',
    nom: "Achats non stockés de matières et fournitures",
    groupeId: 'CHARGES',
    groupeNumero: 2,
    groupeTitre: "2. Charges et services (Classe 6)",
    groupeSousTitre: "Consommation immédiate / frais de fonctionnement (non stockés)",
    sousGroupe: "Achats non stockés (Comptes 60)",
    classe: 6,
    description: "Consommables sans suivi de stock, électricité et eau (Sonelgaz, ADE), petites fournitures de bureau.",
    exemples: "Factures Sonelgaz (électricité, gaz), ADE (eau), rames de papier, stylos, café/eau bureau.",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-blue-500/10',
    badgeText: 'text-blue-400',
    badgeBorder: 'border-blue-500/20'
  },

  // Services Extérieurs (Comptes 61)
  {
    id: '611',
    compteNumero: '611',
    nom: "Sous-traitance générale",
    groupeId: 'CHARGES',
    groupeNumero: 2,
    groupeTitre: "2. Charges et services (Classe 6)",
    groupeSousTitre: "Consommation immédiate / frais de fonctionnement (non stockés)",
    sousGroupe: "Services Extérieurs (Comptes 61)",
    classe: 6,
    description: "Travaux confiés à des tiers (ex: travaux de réalisation ou réhabilitation).",
    exemples: "Travaux de gros œuvre confiés à un tiers, réhabilitation de façades, plomberie d'ouvrage.",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-sky-500/10',
    badgeText: 'text-sky-400',
    badgeBorder: 'border-sky-500/20'
  },
  {
    id: '613',
    compteNumero: '613',
    nom: "Locations",
    groupeId: 'CHARGES',
    groupeNumero: 2,
    groupeTitre: "2. Charges et services (Classe 6)",
    groupeSousTitre: "Consommation immédiate / frais de fonctionnement (non stockés)",
    sousGroupe: "Services Extérieurs (Comptes 61)",
    classe: 6,
    description: "Loyer des locaux commerciaux, location de véhicules ou d'engins.",
    exemples: "Loyer de bureau, bail commercial d'entrepôt, location temporaire de camion ou engin élévateur.",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-sky-500/10',
    badgeText: 'text-sky-400',
    badgeBorder: 'border-sky-500/20'
  },
  {
    id: '615',
    compteNumero: '615',
    nom: "Entretien, réparations et maintenance",
    groupeId: 'CHARGES',
    groupeNumero: 2,
    groupeTitre: "2. Charges et services (Classe 6)",
    groupeSousTitre: "Consommation immédiate / frais de fonctionnement (non stockés)",
    sousGroupe: "Services Extérieurs (Comptes 61)",
    classe: 6,
    description: "Réparation de matériel, maintenance des réseaux ou véhicules.",
    exemples: "Vidange et maintenance du parc automobile, entretien climatisation, contrat maintenance informatique.",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-sky-500/10',
    badgeText: 'text-sky-400',
    badgeBorder: 'border-sky-500/20'
  },
  {
    id: '616',
    compteNumero: '616',
    nom: "Primes d'assurances",
    groupeId: 'CHARGES',
    groupeNumero: 2,
    groupeTitre: "2. Charges et services (Classe 6)",
    groupeSousTitre: "Consommation immédiate / frais de fonctionnement (non stockés)",
    sousGroupe: "Services Extérieurs (Comptes 61)",
    classe: 6,
    description: "Assurance des locaux, flotte automobile.",
    exemples: "Police multirisque professionnelle (CAAT, SAA, CASH), assurance de la flotte de véhicules commerciaux.",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-sky-500/10',
    badgeText: 'text-sky-400',
    badgeBorder: 'border-sky-500/20'
  },

  // Autres Services Extérieurs (Comptes 62)
  {
    id: '622',
    compteNumero: '622',
    nom: "Rémunérations d'intermédiaires et honoraires",
    groupeId: 'CHARGES',
    groupeNumero: 2,
    groupeTitre: "2. Charges et services (Classe 6)",
    groupeSousTitre: "Consommation immédiate / frais de fonctionnement (non stockés)",
    sousGroupe: "Autres Services Extérieurs (Comptes 62)",
    classe: 6,
    description: "Factures du commissaire aux comptes, notaire, avocat, ou expert-comptable.",
    exemples: "Honoraires commissaire aux comptes (CAC), avocat d'affaires, notaire, expert-comptable.",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-indigo-500/10',
    badgeText: 'text-indigo-400',
    badgeBorder: 'border-indigo-500/20'
  },
  {
    id: '623',
    compteNumero: '623',
    nom: "Publicité, publications, relations publiques",
    groupeId: 'CHARGES',
    groupeNumero: 2,
    groupeTitre: "2. Charges et services (Classe 6)",
    groupeSousTitre: "Consommation immédiate / frais de fonctionnement (non stockés)",
    sousGroupe: "Autres Services Extérieurs (Comptes 62)",
    classe: 6,
    description: "Factures d'agences de communication, création de logos, habillage publicitaire de véhicules, annonces légales.",
    exemples: "Agence de communication, création de logo/charte visuelle, flocage de véhicules, annonces légales (BOMOP).",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-indigo-500/10',
    badgeText: 'text-indigo-400',
    badgeBorder: 'border-indigo-500/20'
  },
  {
    id: '626',
    compteNumero: '626',
    nom: "Frais postaux et de télécommunications",
    groupeId: 'CHARGES',
    groupeNumero: 2,
    groupeTitre: "2. Charges et services (Classe 6)",
    groupeSousTitre: "Consommation immédiate / frais de fonctionnement (non stockés)",
    sousGroupe: "Autres Services Extérieurs (Comptes 62)",
    classe: 6,
    description: "Factures d'abonnement internet (fibre optique, ADSL Algérie Télécom), téléphonie mobile (Mobilis, Djezzy, Ooredoo).",
    exemples: "Abonnement internet Fibre/ADSL Algérie Télécom, forfaits téléphonie d'entreprise Mobilis, Djezzy, Ooredoo.",
    compteContrepartie: '401',
    compteContrepartieNom: 'Fournisseurs de stocks et services',
    compteTva: '44566',
    compteTvaNom: 'TVA déductible sur biens et services',
    badgeBg: 'bg-indigo-500/10',
    badgeText: 'text-indigo-400',
    badgeBorder: 'border-indigo-500/20'
  },

  // =========================================================================
  // 3. LES FACTURES D'INVESTISSEMENTS / IMMOBILISATIONS (Classe 2)
  // Ce sont les acquisitions de biens durables destinés à rester dans
  // l'entreprise au-delà d'un an (actifs).
  // =========================================================================
  {
    id: '204',
    compteNumero: '204',
    nom: "Logiciels informatiques et assimilés",
    groupeId: 'INVESTISSEMENT',
    groupeNumero: 3,
    groupeTitre: "3. Investissements / Immobilisations (Classe 2)",
    groupeSousTitre: "Acquisitions de biens durables destinés à rester au-delà d'un an (actifs)",
    classe: 2,
    description: "Achat de licences de logiciels de gestion (ERP, comptabilité), création de sites web ou applications web.",
    exemples: "Licences permanentes ERP de gestion, logiciel comptable, développement de plateformes web d'entreprise.",
    compteContrepartie: '404',
    compteContrepartieNom: "Fournisseurs d'immobilisations (Compte 404)",
    compteTva: '44562',
    compteTvaNom: "TVA déductible sur immobilisations (Compte 44562)",
    badgeBg: 'bg-amber-500/10',
    badgeText: 'text-amber-400',
    badgeBorder: 'border-amber-500/20'
  },
  {
    id: '213',
    compteNumero: '213',
    nom: "Constructions",
    groupeId: 'INVESTISSEMENT',
    groupeNumero: 3,
    groupeTitre: "3. Investissements / Immobilisations (Classe 2)",
    groupeSousTitre: "Acquisitions de biens durables destinés à rester au-delà d'un an (actifs)",
    classe: 2,
    description: "Bâtiments, aménagements et agencements importants.",
    exemples: "Achat de bureaux, hangars de stockage, gros travaux de réaménagement immobilier durable.",
    compteContrepartie: '404',
    compteContrepartieNom: "Fournisseurs d'immobilisations (Compte 404)",
    compteTva: '44562',
    compteTvaNom: "TVA déductible sur immobilisations (Compte 44562)",
    badgeBg: 'bg-amber-500/10',
    badgeText: 'text-amber-400',
    badgeBorder: 'border-amber-500/20'
  },
  {
    id: '215',
    compteNumero: '215',
    nom: "Installations techniques, matériels et outillage industriels",
    groupeId: 'INVESTISSEMENT',
    groupeNumero: 3,
    groupeTitre: "3. Investissements / Immobilisations (Classe 2)",
    groupeSousTitre: "Acquisitions de biens durables destinés à rester au-delà d'un an (actifs)",
    classe: 2,
    description: "Grosses machines de production.",
    exemples: "Lignes d'embouteillage, machines industrielles, groupes électrogènes fixes, tours de fraisage.",
    compteContrepartie: '404',
    compteContrepartieNom: "Fournisseurs d'immobilisations (Compte 404)",
    compteTva: '44562',
    compteTvaNom: "TVA déductible sur immobilisations (Compte 44562)",
    badgeBg: 'bg-amber-500/10',
    badgeText: 'text-amber-400',
    badgeBorder: 'border-amber-500/20'
  },
  {
    id: '2182',
    compteNumero: '2182',
    nom: "Matériel de transport",
    groupeId: 'INVESTISSEMENT',
    groupeNumero: 3,
    groupeTitre: "3. Investissements / Immobilisations (Classe 2)",
    groupeSousTitre: "Acquisitions de biens durables destinés à rester au-delà d'un an (actifs)",
    classe: 2,
    description: "Véhicules utilitaires ou commerciaux.",
    exemples: "Camions de livraison, camionnettes de service, fourgons utilitaires de société.",
    compteContrepartie: '404',
    compteContrepartieNom: "Fournisseurs d'immobilisations (Compte 404)",
    compteTva: '44562',
    compteTvaNom: "TVA déductible sur immobilisations (Compte 44562)",
    badgeBg: 'bg-amber-500/10',
    badgeText: 'text-amber-400',
    badgeBorder: 'border-amber-500/20'
  },
  {
    id: '2183',
    compteNumero: '2183',
    nom: "Matériel de bureau et matériel informatique",
    groupeId: 'INVESTISSEMENT',
    groupeNumero: 3,
    groupeTitre: "3. Investissements / Immobilisations (Classe 2)",
    groupeSousTitre: "Acquisitions de biens durables destinés à rester au-delà d'un an (actifs)",
    classe: 2,
    description: "Ordinateurs portables (ex: laptop i5), imprimantes, serveurs pour l'usage interne de l'entreprise.",
    exemples: "Laptops professionnels Core i5/i7, imprimantes réseau laser, serveurs internes, switchs de baie.",
    compteContrepartie: '404',
    compteContrepartieNom: "Fournisseurs d'immobilisations (Compte 404)",
    compteTva: '44562',
    compteTvaNom: "TVA déductible sur immobilisations (Compte 44562)",
    badgeBg: 'bg-amber-500/10',
    badgeText: 'text-amber-400',
    badgeBorder: 'border-amber-500/20'
  },
  {
    id: '2184',
    compteNumero: '2184',
    nom: "Mobilier",
    groupeId: 'INVESTISSEMENT',
    groupeNumero: 3,
    groupeTitre: "3. Investissements / Immobilisations (Classe 2)",
    groupeSousTitre: "Acquisitions de biens durables destinés à rester au-delà d'un an (actifs)",
    classe: 2,
    description: "Bureaux, chaises, armoires de rangement.",
    exemples: "Bureaux exécutifs, fauteuils de direction, armoires métalliques de classement, tables de réunion.",
    compteContrepartie: '404',
    compteContrepartieNom: "Fournisseurs d'immobilisations (Compte 404)",
    compteTva: '44562',
    compteTvaNom: "TVA déductible sur immobilisations (Compte 44562)",
    badgeBg: 'bg-amber-500/10',
    badgeText: 'text-amber-400',
    badgeBorder: 'border-amber-500/20'
  }
];

export const GROUPES_CATEGORIES_ACHAT = [
  {
    id: 'STOCKED',
    numero: 1,
    titre: "1. Les factures d'achats stockés (Classe 38 puis Classe 3)",
    description: "Achats de biens matériels qui vont transiter par les magasins ou entrepôts de l'entreprise avant d'être vendus ou utilisés dans la production.",
    color: "emerald",
    classes: "border-emerald-500/20 bg-emerald-500/5 text-emerald-400"
  },
  {
    id: 'CHARGES',
    numero: 2,
    titre: "2. Les factures de charges et services (Classe 6)",
    description: "Achats de biens et de services consommés immédiatement au cours de l'exercice (frais de fonctionnement). Ils n'entrent pas en stock.",
    color: "blue",
    classes: "border-blue-500/20 bg-blue-500/5 text-blue-400"
  },
  {
    id: 'INVESTISSEMENT',
    numero: 3,
    titre: "3. Les factures d'investissements / Immobilisations (Classe 2)",
    description: "Acquisitions de biens durables destinés à rester dans l'entreprise au-delà d'un an (actifs amortissables).",
    color: "amber",
    classes: "border-amber-500/20 bg-amber-500/5 text-amber-400"
  }
];

export function getCategorieAchat(idOrCompte?: string): CategorieFactureAchat | undefined {
  if (!idOrCompte) return undefined;
  return CATEGORIES_FACTURE_ACHAT.find(c => c.id === idOrCompte || c.compteNumero === idOrCompte);
}

export function getCategoriesByGroupe(groupeId: 'STOCKED' | 'CHARGES' | 'INVESTISSEMENT'): CategorieFactureAchat[] {
  return CATEGORIES_FACTURE_ACHAT.filter(c => c.groupeId === groupeId);
}
