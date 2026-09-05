/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BonMagasin, Compte } from '../types';
import { getLibelleCompte } from './factureEcrituresHelper';

export interface ProposedStockLigne {
  compteNumero: string;
  compteLibelle: string;
  debit: number;
  credit: number;
  sens: 'DEBIT' | 'CREDIT';
  role: string;
}

export interface ProposedStockEcriture {
  bon: BonMagasin;
  titre: string;
  journal: 'OD' | 'STOCKS';
  journalNom: string;
  date: string;
  pieceRef: string;
  libelle: string;
  lignes: ProposedStockLigne[];
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
  explication: string;
}

/**
 * Génère la proposition détaillée des écritures comptables de magasin (Entrée ou Sortie)
 * conformément au Système Comptable Financier (SCF) algérien.
 */
export function genererPropositionsStockEcritures(bon: BonMagasin, comptes: Compte[] = []): ProposedStockEcriture {
  const isEntree = bon.type === 'BL_ACHAT';
  const journalType: 'OD' = 'OD';
  const journalNom = isEntree ? 'Journal des Opérations Diverses & Stocks (Entrée Magasin)' : 'Journal des Opérations Diverses & Stocks (Sortie Magasin)';
  
  const lignes: ProposedStockLigne[] = [];

  // Regrouper par compte de stock et de contrepartie
  const totalHT = Number(bon.totalHT) || 0;

  if (isEntree) {
    // ENTRÉE DE MAGASIN (BL ACHAT) :
    // Débit Classe 3 (Stocks 30 / 31 / 32)
    // Crédit Classe 38 (Achats stockés 380 / 381 / 382)
    
    // Si des items détaillent des comptes spécifiques
    const stockAccounts: Record<string, number> = {};
    const contraAccounts: Record<string, number> = {};

    if (Array.isArray(bon.items) && bon.items.length > 0) {
      for (const it of bon.items) {
        const cStock = (it.compteStock || '30').trim();
        const cContra = (it.compteContrepartie || (cStock === '31' ? '381' : cStock === '32' ? '382' : '380')).trim();
        const itemVal = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);

        stockAccounts[cStock] = (stockAccounts[cStock] || 0) + itemVal;
        contraAccounts[cContra] = (contraAccounts[cContra] || 0) + itemVal;
      }
    } else {
      stockAccounts['30'] = totalHT;
      contraAccounts['380'] = totalHT;
    }

    // Lignes de Débit (Entrée en actif de stocks)
    for (const [acc, amt] of Object.entries(stockAccounts)) {
      if (amt > 0) {
        let role = 'Entrée en stock actif (Marchandises)';
        if (acc.startsWith('31')) role = 'Entrée en stock actif (Matières premières)';
        else if (acc.startsWith('32')) role = 'Entrée en stock actif (Approvisionnements)';
        else if (acc.startsWith('355')) role = 'Entrée en stock actif (Produits finis)';

        lignes.push({
          compteNumero: acc,
          compteLibelle: getLibelleCompte(acc, comptes),
          debit: amt,
          credit: 0,
          sens: 'DEBIT',
          role
        });
      }
    }

    // Lignes de Crédit (Soldage du compte transitoire 38x)
    for (const [acc, amt] of Object.entries(contraAccounts)) {
      if (amt > 0) {
        let role = 'Soldage compte d\'achat stocké (380)';
        if (acc.startsWith('381')) role = 'Soldage compte approvisionnement stocké (381)';
        else if (acc.startsWith('382')) role = 'Soldage autres approvisionnements stockés (382)';

        lignes.push({
          compteNumero: acc,
          compteLibelle: getLibelleCompte(acc, comptes),
          debit: 0,
          credit: amt,
          sens: 'CREDIT',
          role
        });
      }
    }

  } else {
    // SORTIE DE MAGASIN (BS VENTE) :
    // Débit Classe 60 (600 Marchandises vendues / 601 / 603)
    // Crédit Classe 3 (Stocks 30 Marchandises / 31)

    const chargeAccounts: Record<string, number> = {};
    const stockAccounts: Record<string, number> = {};

    if (Array.isArray(bon.items) && bon.items.length > 0) {
      for (const it of bon.items) {
        const cStock = (it.compteStock || '30').trim();
        const cCharge = (it.compteContrepartie || (cStock === '31' ? '601' : '600')).trim();
        const itemVal = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);

        chargeAccounts[cCharge] = (chargeAccounts[cCharge] || 0) + itemVal;
        stockAccounts[cStock] = (stockAccounts[cStock] || 0) + itemVal;
      }
    } else {
      chargeAccounts['600'] = totalHT;
      stockAccounts['30'] = totalHT;
    }

    // Lignes de Débit (Charge d'exploitation / Coût de revient déstocké)
    for (const [acc, amt] of Object.entries(chargeAccounts)) {
      if (amt > 0) {
        let role = 'Coût d\'achat des marchandises vendues (Charge)';
        if (acc.startsWith('601')) role = 'Matières premières consommées';
        else if (acc.startsWith('603')) role = 'Variation des stocks (Charge)';

        lignes.push({
          compteNumero: acc,
          compteLibelle: getLibelleCompte(acc, comptes),
          debit: amt,
          credit: 0,
          sens: 'DEBIT',
          role
        });
      }
    }

    // Lignes de Crédit (Diminution du stock en magasin)
    for (const [acc, amt] of Object.entries(stockAccounts)) {
      if (amt > 0) {
        let role = 'Diminution du stock physique (Marchandises)';
        if (acc.startsWith('31')) role = 'Diminution du stock (Matières)';

        lignes.push({
          compteNumero: acc,
          compteLibelle: getLibelleCompte(acc, comptes),
          debit: 0,
          credit: amt,
          sens: 'CREDIT',
          role
        });
      }
    }
  }

  const totalDebit = lignes.reduce((s, l) => s + l.debit, 0);
  const totalCredit = lignes.reduce((s, l) => s + l.credit, 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;

  const explication = isEntree
    ? `Enregistrement physique de l'entrée en stock pour une valeur de ${totalHT.toLocaleString()} DA. Débit du compte de stock classe 3 (ex: 30) et crédit du compte transitoire 380 (marchandises stockées) soldant l'approvisionnement lié à la facture d'achat.`
    : `Enregistrement du déstockage pour livraison client d'une valeur de ${totalHT.toLocaleString()} DA. Débit du compte 600 (achats de marchandises vendues) et crédit du compte de stock 30 constatant la sortie physique des entrepôts.`;

  return {
    bon,
    titre: isEntree
      ? `Écriture de Magasin : Entrée en Stock (Bon d'Entrée d'Achat N° ${bon.numero})`
      : `Écriture de Magasin : Sortie de Stock (BS de Vente N° ${bon.numero})`,
    journal: journalType,
    journalNom,
    date: bon.date,
    pieceRef: bon.numero,
    libelle: isEntree
      ? `Entrée magasin - Bon d'Entrée ${bon.numero} - ${bon.tiersNom} (Automatique)`
      : `Sortie magasin - BS ${bon.numero} - ${bon.tiersNom} (Automatique)`,
    lignes,
    totalDebit,
    totalCredit,
    isBalanced,
    explication
  };
}
