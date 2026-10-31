/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Facture, Compte } from '../types';
import { getCategorieAchat } from '../data/categoriesFactureAchat';

export interface ProposedEcritureLigne {
  compteNumero: string;
  compteLibelle: string;
  debit: number;
  credit: number;
  sens: 'DEBIT' | 'CREDIT';
  role: string; // e.g. 'Client', 'Fournisseur', 'Produit HT', 'Charge HT', 'TVA Collectée', etc.
}

export interface ProposedEcriture {
  titre: string;
  journal: 'ACHAT' | 'VENTE' | 'BANQUE' | 'CAISSE' | 'OD';
  journalNom: string;
  date: string;
  pieceRef: string;
  libelle: string;
  lignes: ProposedEcritureLigne[];
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
  explication: string;
}

export interface PropositionComptabilisation {
  facture: Facture;
  ecritureFacture: ProposedEcriture;
  ecritureReglement: ProposedEcriture | null;
  totalGeneralDebit: number;
  totalGeneralCredit: number;
  isAllBalanced: boolean;
}

export interface CategorieFactureVente {
  code: string;
  compteNumero: string;
  nom: string;
  label: string;
  description: string;
  exemples: string;
  compteContrepartie: string;
  compteContrepartieNom: string;
  compteTva: string;
  compteTvaNom: string;
}

export const SCF_CATEGORIES_VENTE: CategorieFactureVente[] = [
  {
    code: '700',
    compteNumero: '700',
    nom: 'Ventes de marchandises',
    label: '700 - Ventes de marchandises (Négoce / Revente en l’état)',
    description: 'Revente en l’état de biens et marchandises achetés auprès de fournisseurs sans transformation.',
    exemples: 'Matériel informatique, équipements, fournitures, pièces détachées revendues en l’état.',
    compteContrepartie: '411',
    compteContrepartieNom: 'Clients',
    compteTva: '4457',
    compteTvaNom: 'TVA collectée'
  },
  {
    code: '701',
    compteNumero: '701',
    nom: 'Ventes de produits finis',
    label: '701 - Ventes de produits finis (Production / Fabrication)',
    description: 'Vente de produits fabriqués, assemblés ou conditionnés par l’entreprise.',
    exemples: 'Mobilier fabriqué, produits agroalimentaires, équipements assemblés en atelier.',
    compteContrepartie: '411',
    compteContrepartieNom: 'Clients',
    compteTva: '4457',
    compteTvaNom: 'TVA collectée'
  },
  {
    code: '702',
    compteNumero: '702',
    nom: 'Ventes de produits intermédiaires',
    label: '702 - Ventes de produits intermédiaires (Semi-ouvrés)',
    description: 'Produits ayant atteint un stade d’achèvement mais destinés à entrer dans une nouvelle phase de production.',
    exemples: 'Composants industriels, pièces semi-finies vendues à d’autres industriels.',
    compteContrepartie: '411',
    compteContrepartieNom: 'Clients',
    compteTva: '4457',
    compteTvaNom: 'TVA collectée'
  },
  {
    code: '704',
    compteNumero: '704',
    nom: 'Ventes de travaux',
    label: '704 - Ventes de travaux (BTP, Installation, Chantiers)',
    description: 'Réalisation de travaux de construction, d’installation technique, de montage ou de génie civil.',
    exemples: 'Travaux BTP, installation réseau/fibre, aménagement de locaux, câblage électrique.',
    compteContrepartie: '411',
    compteContrepartieNom: 'Clients',
    compteTva: '4457',
    compteTvaNom: 'TVA collectée'
  },
  {
    code: '705',
    compteNumero: '705',
    nom: "Ventes d'études",
    label: "705 - Ventes d'études (Ingénierie, Conseil, Conception)",
    description: "Prestations intellectuelles d'études techniques, d'architecture, d'audit ou de développement logiciel sur mesure.",
    exemples: "Étude d'ingénierie, cahier des charges, architecture SI, développement d'application.",
    compteContrepartie: '411',
    compteContrepartieNom: 'Clients',
    compteTva: '4457',
    compteTvaNom: 'TVA collectée'
  },
  {
    code: '706',
    compteNumero: '706',
    nom: 'Autres prestations de services',
    label: '706 - Autres prestations de services (Maintenance, Assistance, Formation)',
    description: 'Prestations de services courantes, contrats de maintenance, support technique, formation ou hébergement.',
    exemples: 'Contrat de maintenance annuelle, infogérance, formation professionnelle, réparation.',
    compteContrepartie: '411',
    compteContrepartieNom: 'Clients',
    compteTva: '4457',
    compteTvaNom: 'TVA collectée'
  },
  {
    code: '708',
    compteNumero: '708',
    nom: 'Produits des activités annexes',
    label: '708 - Produits des activités annexes (Port facturé, Commissions, Locations)',
    description: 'Revenus accessoires liés à l’activité commerciale : frais de transport facturés, commissions, locations diverses.',
    exemples: 'Transport et livraison refacturés au client, commissions de courtage, mise à disposition de matériel.',
    compteContrepartie: '411',
    compteContrepartieNom: 'Clients',
    compteTva: '4457',
    compteTvaNom: 'TVA collectée'
  }
];

export function getCategorieVente(code?: string): CategorieFactureVente {
  if (!code) return SCF_CATEGORIES_VENTE[0];
  return SCF_CATEGORIES_VENTE.find(c => c.code === code || c.compteNumero === code) || SCF_CATEGORIES_VENTE[0];
}

/**
 * Retrouve l'intitulé SCF officiel d'un compte comptable
 */
export function getLibelleCompte(numero: string, comptes: Compte[]): string {
  const cleanNum = numero.trim();
  const found = comptes.find(c => c.numero === cleanNum);
  if (found) return found.libelle;

  // Libellés standards par défaut du SCF algérien
  const scfStandards: Record<string, string> = {
    '411': 'Clients',
    '700': 'Ventes de marchandises',
    '701': 'Ventes de produits finis',
    '702': 'Ventes de produits intermédiaires',
    '704': 'Ventes de travaux',
    '705': 'Ventes d\'études',
    '706': 'Autres prestations de services',
    '708': 'Produits des activités annexes',
    '70': 'Ventes de produits fabriqués, prestations, marchandises',
    '4457': 'État - TVA collectée',
    '447': 'État - Autres impôts et taxes (Timbre fiscal)',
    '401': 'Fournisseurs de biens et services',
    '404': 'Fournisseurs d\'immobilisations',
    '44566': 'État - TVA déductible sur biens et services',
    '44562': 'État - TVA déductible sur immobilisations',
    '645': 'Droits de timbre et d\'enregistrement',
    '53': 'Caisse (Espèces)',
    '512': 'Banque (Comptes courants)',
    '380': 'Marchandises stockées (Achats de marchandises)',
    '381': 'Matières premières et fournitures stockées',
    '382': 'Autres approvisionnements stockés',
    '604': 'Achats d\'études et prestations de services',
    '605': 'Achats de matériels, équipements et travaux',
    '606': 'Achats non stockés de matières et fournitures',
    '611': 'Sous-traitance générale',
    '613': 'Locations',
    '615': 'Entretien et réparations',
    '616': 'Primes d\'assurances',
    '622': 'Rémunérations d\'intermédiaires et honoraires',
    '623': 'Publicité, publications, relations publiques',
    '626': 'Frais postaux et de télécommunications',
    '204': 'Logiciels informatiques et assimilés',
    '213': 'Constructions et aménagements de bâtiments',
    '215': 'Installations techniques, matériel et outillage',
    '2182': 'Matériel de transport',
    '2183': 'Matériel de bureau et matériel informatique',
    '2184': 'Mobilier de bureau'
  };

  if (scfStandards[cleanNum]) {
    return scfStandards[cleanNum];
  }

  // Chercher par catégorie d'achat
  const cat = getCategorieAchat(cleanNum);
  if (cat) return cat.nom;

  return `Compte ${cleanNum}`;
}

/**
 * Calcule et propose l'ensemble des écritures comptables générées pour une facture donnée
 */
export function genererPropositionsEcritures(facture: Facture, comptes: Compte[] = []): PropositionComptabilisation {
  const isVente = facture.type === 'VENTE';
  const journalType = isVente ? 'VENTE' : 'ACHAT';
  const journalNom = isVente ? 'Journal des Ventes (J-VE)' : 'Journal des Achats (J-AC)';

  // 1. ÉCRITURE DE LA FACTURE
  const lignesFacture: ProposedEcritureLigne[] = [];

  if (isVente) {
    // Débit Client 411 pour le montant TTC
    lignesFacture.push({
      compteNumero: '411',
      compteLibelle: getLibelleCompte('411', comptes),
      debit: facture.totalTTC,
      credit: 0,
      sens: 'DEBIT',
      role: 'Créance client (Total TTC)'
    });

    // Crédit Vente HT regroupé par compte SCF Classe 7 (700, 701, 704, 705, 706, 708...)
    const accountsVenteHT: Record<string, number> = {};
    const defaultAccVente = (facture.compteVente || facture.categorieVente || '700').trim();
    if (Array.isArray(facture.items) && facture.items.length > 0) {
      for (const it of facture.items) {
        const itemAcc = (it.compteVente || it.categorieVente || defaultAccVente).trim();
        const itemHT = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);
        accountsVenteHT[itemAcc] = (accountsVenteHT[itemAcc] || 0) + itemHT;
      }
    } else {
      accountsVenteHT[defaultAccVente] = Number(facture.totalHT) || 0;
    }

    for (const [accNum, amountHT] of Object.entries(accountsVenteHT)) {
      if (amountHT > 0) {
        lignesFacture.push({
          compteNumero: accNum,
          compteLibelle: getLibelleCompte(accNum, comptes),
          debit: 0,
          credit: amountHT,
          sens: 'CREDIT',
          role: `Chiffre d'affaires HT (Compte ${accNum})`
        });
      }
    }

    // Crédit TVA collectée (Compte 4457) si > 0
    if (facture.totalTVA > 0) {
      lignesFacture.push({
        compteNumero: '4457',
        compteLibelle: getLibelleCompte('4457', comptes),
        debit: 0,
        credit: facture.totalTVA,
        sens: 'CREDIT',
        role: 'TVA collectée exigible'
      });
    }

    // Crédit Droit de timbre fiscal (Compte 447) si > 0
    if (facture.timbre > 0) {
      lignesFacture.push({
        compteNumero: '447',
        compteLibelle: getLibelleCompte('447', comptes),
        debit: 0,
        credit: facture.timbre,
        sens: 'CREDIT',
        role: 'Droit de timbre fiscal (Espèces)'
      });
    }
  } else {
    // ACHATS
    const isImmo = (facture.compteAchat && facture.compteAchat.toString().startsWith('2')) || 
                   (facture.categorieAchat && facture.categorieAchat.toString().startsWith('2'));
    const compteFournisseur = isImmo ? '404' : '401';
    const compteTva = isImmo ? '44562' : '44566';

    // Regrouper par compte HT
    const accountsHT: Record<string, number> = {};
    if (Array.isArray(facture.items) && facture.items.length > 0) {
      for (const it of facture.items) {
        const itemAcc = (it.compteAchat || it.categorieAchat || facture.compteAchat || facture.categorieAchat || '380').trim();
        const itemHT = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);
        accountsHT[itemAcc] = (accountsHT[itemAcc] || 0) + itemHT;
      }
    } else {
      const defaultAcc = (facture.compteAchat || facture.categorieAchat || '380').trim();
      accountsHT[defaultAcc] = Number(facture.totalHT) || 0;
    }

    // Lignes HT Débit (Stocks 38x, Charges 6xx ou Immo 2xx)
    for (const [accNum, amountHT] of Object.entries(accountsHT)) {
      if (amountHT > 0) {
        let role = 'Charge d\'exploitation HT';
        if (accNum.startsWith('3')) role = 'Stock / Approvisionnement HT';
        else if (accNum.startsWith('2')) role = 'Immobilisation / Investissement HT';

        lignesFacture.push({
          compteNumero: accNum,
          compteLibelle: getLibelleCompte(accNum, comptes),
          debit: amountHT,
          credit: 0,
          sens: 'DEBIT',
          role
        });
      }
    }

    // Ligne TVA déductible Débit (44566 ou 44562) si > 0
    if (facture.totalTVA > 0) {
      lignesFacture.push({
        compteNumero: compteTva,
        compteLibelle: getLibelleCompte(compteTva, comptes),
        debit: facture.totalTVA,
        credit: 0,
        sens: 'DEBIT',
        role: isImmo ? 'TVA déductible sur immobilisations' : 'TVA déductible sur biens et services'
      });
    }

    // Ligne Droit de timbre fiscal Débit (Compte 645) si > 0
    if (facture.timbre > 0) {
      lignesFacture.push({
        compteNumero: '645',
        compteLibelle: getLibelleCompte('645', comptes),
        debit: facture.timbre,
        credit: 0,
        sens: 'DEBIT',
        role: 'Droits de timbre (Charge d\'exploitation)'
      });
    }

    // Ligne Fournisseur Crédit (Compte 401 ou 404)
    lignesFacture.push({
      compteNumero: compteFournisseur,
      compteLibelle: getLibelleCompte(compteFournisseur, comptes),
      debit: 0,
      credit: facture.totalTTC,
      sens: 'CREDIT',
      role: isImmo ? 'Dette Fournisseur d\'immobilisation (TTC)' : 'Dette Fournisseur d\'exploitation (TTC)'
    });
  }

  const totalDebitFacture = lignesFacture.reduce((acc, l) => acc + l.debit, 0);
  const totalCreditFacture = lignesFacture.reduce((acc, l) => acc + l.credit, 0);
  const isBalancedFacture = Math.abs(totalDebitFacture - totalCreditFacture) < 0.01;

  const ecritureFacture: ProposedEcriture = {
    titre: isVente ? 'Écriture n° 1 : Constatation de la Vente' : 'Écriture n° 1 : Constatation de la Facture d\'Achat',
    journal: journalType,
    journalNom,
    date: facture.date,
    pieceRef: facture.numero,
    libelle: `${isVente ? 'Vente' : 'Achat'} - ${facture.tiersNom} (Automatique)`,
    lignes: lignesFacture,
    totalDebit: totalDebitFacture,
    totalCredit: totalCreditFacture,
    isBalanced: isBalancedFacture,
    explication: isVente
      ? `Enregistrement de la créance client (411) pour ${facture.totalTTC.toLocaleString()} DA, avec reconnaissance du chiffre d'affaires (700) et de la TVA collectée (4457).`
      : `Enregistrement de la dette fournisseur pour ${facture.totalTTC.toLocaleString()} DA, avec imputation des charges/stocks et de la TVA déductible correspondante.`
  };

  // 2. ÉCRITURE DE RÈGLEMENT (Si pas CREDIT)
  let ecritureReglement: ProposedEcriture | null = null;

  if (facture.paymentMethod !== 'CREDIT') {
    const isCash = facture.paymentMethod === 'CASH';
    const journalReglement: 'CAISSE' | 'BANQUE' = isCash ? 'CAISSE' : 'BANQUE';
    const journalReglementNom = isCash ? 'Journal de Caisse (Espèces)' : 'Journal de Banque (Comptes)';
    const accountCashBank = isCash ? '53' : '512';
    const isImmo = !isVente && ((facture.compteAchat && facture.compteAchat.toString().startsWith('2')) || 
                                (facture.categorieAchat && facture.categorieAchat.toString().startsWith('2')));
    const accountTiers = isVente ? '411' : (isImmo ? '404' : '401');

    const lignesReglement: ProposedEcritureLigne[] = [];

    if (isVente) {
      // Encaissement : Débit Trésorerie (53/512), Crédit Client (411)
      lignesReglement.push({
        compteNumero: accountCashBank,
        compteLibelle: getLibelleCompte(accountCashBank, comptes),
        debit: facture.totalTTC,
        credit: 0,
        sens: 'DEBIT',
        role: isCash ? 'Entrée de fonds en caisse' : 'Encaissement sur compte bancaire'
      });
      lignesReglement.push({
        compteNumero: accountTiers,
        compteLibelle: getLibelleCompte(accountTiers, comptes),
        debit: 0,
        credit: facture.totalTTC,
        sens: 'CREDIT',
        role: 'Solde / Règlement créance client'
      });
    } else {
      // Décaissement : Débit Fournisseur (401/404), Crédit Trésorerie (53/512)
      lignesReglement.push({
        compteNumero: accountTiers,
        compteLibelle: getLibelleCompte(accountTiers, comptes),
        debit: facture.totalTTC,
        credit: 0,
        sens: 'DEBIT',
        role: 'Extinction de la dette fournisseur'
      });
      lignesReglement.push({
        compteNumero: accountCashBank,
        compteLibelle: getLibelleCompte(accountCashBank, comptes),
        debit: 0,
        credit: facture.totalTTC,
        sens: 'CREDIT',
        role: isCash ? 'Sortie de fonds en espèces' : 'Règlement par compte bancaire'
      });
    }

    const totalDebitReg = lignesReglement.reduce((acc, l) => acc + l.debit, 0);
    const totalCreditReg = lignesReglement.reduce((acc, l) => acc + l.credit, 0);
    const isBalancedReg = Math.abs(totalDebitReg - totalCreditReg) < 0.01;

    ecritureReglement = {
      titre: isVente ? 'Écriture n° 2 : Encaissement du Règlement' : 'Écriture n° 2 : Décaissement du Règlement Fournisseur',
      journal: journalReglement,
      journalNom: journalReglementNom,
      date: facture.date,
      pieceRef: facture.numero,
      libelle: `${isVente ? 'Encaissement' : 'Décaissement'} ${isCash ? 'Espèces' : 'Banque'} - Facture ${facture.numero} - ${facture.tiersNom} (Automatique)`,
      lignes: lignesReglement,
      totalDebit: totalDebitReg,
      totalCredit: totalCreditReg,
      isBalanced: isBalancedReg,
      explication: isVente
        ? `Lettrage direct du compte client (${accountTiers}) par le crédit de la trésorerie (${accountCashBank}).`
        : `Lettrage direct du compte fournisseur (${accountTiers}) par le débit de la trésorerie (${accountCashBank}).`
    };
  }

  const totalGeneralDebit = totalDebitFacture + (ecritureReglement ? ecritureReglement.totalDebit : 0);
  const totalGeneralCredit = totalCreditFacture + (ecritureReglement ? ecritureReglement.totalCredit : 0);
  const isAllBalanced = isBalancedFacture && (!ecritureReglement || ecritureReglement.isBalanced);

  return {
    facture,
    ecritureFacture,
    ecritureReglement,
    totalGeneralDebit,
    totalGeneralCredit,
    isAllBalanced
  };
}
