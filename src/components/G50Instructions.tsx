/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  BookOpen, Search, Info, HelpCircle, Calendar, MapPin, 
  FileText, Percent, User, Award, ShieldAlert, CheckCircle2, 
  Coins, Printer, Layers, FileSpreadsheet, ArrowRight, ExternalLink
} from 'lucide-react';

export default function G50Instructions() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'general' | 'tap' | 'tva' | 'irg-ibs' | 'recap'>('general');

  // Guide contents derived from official G50 specifications and provided documentation
  const generalQuestions = [
    {
      q: "Qui doit souscrire cette déclaration ?",
      a: "La déclaration mensuelle (Série G n°50) doit être obligatoirement souscrite par :",
      bullets: [
        "Les personnes morales et entreprises relevant de l'Impôt sur les Bénéfices des Sociétés (IBS).",
        "Les personnes physiques, entreprises individuelles et sociétés de personnes relevant de l'Impôt sur le Revenu Global (IRG) dans la catégorie des bénéfices professionnels, dont les bénéfices sont déterminés selon le Régime du Réel d'imposition."
      ],
      icon: User,
      color: "text-blue-500 bg-blue-500/10"
    },
    {
      q: "Quel est le délai de souscription ?",
      a: "La déclaration mensuelle doit être déposée et enregistrée dans les vingt (20) premiers jours du mois suivant celui de la réalisation des opérations imposables ou des retenues à la source.",
      note: "Important : Les déclarations mensuelles des différents impôts et taxes peuvent être déposées auprès de la recette des impôts sans que le paiement des droits dus ne soit obligatoirement simultané (paiement différé possible), à condition de ne jamais dépasser la date limite légale du 20 du mois.",
      icon: Calendar,
      color: "text-amber-500 bg-amber-500/10"
    },
    {
      q: "Quel est le lieu de dépôt de la G50 ?",
      a: "La déclaration mensuelle doit être déposée à la Recette des Impôts territorialement compétente de votre circonscription (CDI - Centre des Impôts ou CPI - Centre de Proximité des Impôts de rattachement).",
      icon: MapPin,
      color: "text-primary-500 bg-primary-500/10"
    },
    {
      q: "Quels sont les modes de paiement autorisés ?",
      a: "L'administration fiscale algérienne accepte les modes de règlement suivants :",
      bullets: [
        "Chèque bancaire, chèque postal ou chèque de trésor visé, adressé directement au Receveur des impôts compétent.",
        "Virement postal ou virement bancaire accompagné du justificatif de transfert.",
        "Mandat carte, libellé au nom du Receveur des Impôts (particulièrement recommandé si vous ne possédez pas de compte courant bancaire ou postal).",
        "Espèces (numéraire) payées directement à la caisse de la recette des impôts, dans la limite des plafonds légaux de paiement en espèces."
      ],
      icon: Coins,
      color: "text-purple-500 bg-purple-500/10"
    }
  ];

  const tapInstructions = [
    {
      case: "Ventes en gros avec Réfaction de 50%",
      desc: "Opérations de vente en gros portant sur les produits dont le prix de vente comporte plus de 50% de droits indirects.",
      formula: "Chiffre d'affaires imposable = Ventes Brutes - 50% de réfaction.",
      tax: "TAP due = Chiffre d'affaires imposable × 2% (ou taux sectoriel applicable).",
      legal: "Art. 219 bis du CID (Réfactions accordées uniquement sur les règlements non-espèces)."
    },
    {
      case: "Ventes en gros ou détail avec Réfaction de 30%",
      desc: "Opérations de ventes en gros ordinaires ou ventes au détail portant sur les produits dont le prix de vente comporte plus de 50% de droits indirects.",
      formula: "Chiffre d'affaires imposable = Ventes Brutes - 30% de réfaction (Ventes × 0,70).",
      tax: "TAP due = Chiffre d'affaires imposable × 2%."
    },
    {
      case: "Opérations sans Réfaction",
      desc: "Ventes ordinaires et prestations de services standard ne bénéficiant d'aucune réfaction légale.",
      formula: "Chiffre d'affaires imposable = Montant brut des ventes.",
      tax: "TAP due = Base imposable × 2% (Note: la TAP standard a été supprimée pour la majorité des activités commerciales depuis 2022 par la Loi de Finances, sauf secteurs spécifiques comme le BTP ou l'activité minière)."
    },
    {
      case: "Professions Libérales (Recettes Professionnelles)",
      desc: "Recettes professionnelles perçues par les prestataires de services libéraux (avocats, experts-comptables, architectes, etc.).",
      formula: "Base imposable = Montant brut des honoraires et recettes encaissées.",
      tax: "TAP due = Recettes professionnelles × 2%."
    }
  ];

  const tvaInstructions = [
    {
      title: "1. TVA Collectée (Sur Ventes & Prestations)",
      desc: "La taxe collectée auprès de vos clients lors de la facturation des opérations imposables.",
      icon: Coins,
      color: "text-primary-500 bg-primary-500/10",
      rules: [
        "Taux Normal (19%) : S'applique par défaut à l'ensemble des biens, services, importations et travaux de construction non soumis expressément au taux réduit.",
        "Taux Réduit (9%) : Concerne les produits de première nécessité (huiles brutes, sucres, céréales), intrants agricoles, équipements de télécommunication, et prestations hôtelières/touristiques définies par la loi.",
        "Base Imposable : S'exprime hors taxes (HT). Pour les entreprises non assujetties, les chiffres d'affaires sont déclarés TTC.",
        "Chiffre d'affaires exonéré : Ventes à l'exportation, fournitures médicales agréées, ou dispositifs d'appui (ANDI, ANADE, ANGEM) à déclarer distinctement sans liquidation de taxe."
      ]
    },
    {
      title: "2. TVA Déductible (Sur Achats & Charges)",
      desc: "La taxe récupérable ayant grevé les achats d'exploitation, de matières premières ou d'équipements.",
      icon: Percent,
      color: "text-amber-500 bg-amber-500/10",
      rules: [
        "Achat de biens et matières (Art. 29C du CTCA) : TVA supportée sur l'approvisionnement courant nécessaire à l'activité.",
        "Achat de biens amortissables (Art. 38C du CTCA) : TVA sur les investissements et immobilisations (outils de production, matériels).",
        "Précompte antérieur : Crédit de TVA dégagé sur le formulaire G50 du mois précédent (à reporter en ligne 1 de la section déductions).",
        "Condition de paiement en espèces : La déduction de la TVA est strictement rejetée pour les factures réglées en espèces d'un montant supérieur à 100 000 DA (Loi de Finances)."
      ]
    },
    {
      title: "3. Calcul du Solde Final de la TVA",
      desc: "La formule de calcul mensuelle pour déterminer si l'entreprise doit verser de la taxe ou dispose d'un crédit.",
      formula: "Solde TVA = TVA Collectée Globale (A) - TVA Déductible Globale (B)",
      icon: FileSpreadsheet,
      color: "text-blue-500 bg-blue-500/10",
      scenarios: [
        {
          case: "Solde Positif (> 0)",
          result: "TVA DUE à payer à l'administration fiscale au titre du mois d'activité."
        },
        {
          case: "Solde Négatif (< 0)",
          result: "CRÉDIT DE TVA à reporter sur la déclaration G50 du mois suivant (Aucun remboursement direct, sauf cas spécifiques d'exportation)."
        }
      ]
    }
  ];

  const irgIbsInstructions = [
    {
      title: "Impôt sur le Revenu Global (IRG) - Retenues à la Source",
      icon: User,
      color: "text-purple-500 bg-purple-500/10",
      sections: [
        {
          name: "Traitements et salaires (IRG/Salaires)",
          desc: "Retenue à la source sur les rémunérations versées aux salariés résidentiels d'après le barème progressif mensuel officiel (exonération en dessous de 30 000 DA)."
        },
        {
          name: "Revenus des Capitaux Mobiliers",
          desc: "Retenue libératoire de 10% sur les bénéfices distribués (dividendes) aux personnes physiques résidentes, ou 15% pour les non-résidentes."
        },
        {
          name: "Revenus locatifs",
          desc: "Retenue libératoire applicable aux revenus de location immobilière civile : 7% pour le collectif d'habitation, 10% pour l'individuel, et 15% pour les locaux commerciaux ou salles de fêtes."
        },
        {
          name: "Prestations de services étrangères",
          desc: "Retenue à la source de 24% applicable sur les sommes brutes versées en rémunération de prestations de services de toute nature fournies par des entreprises n'ayant pas d'installation professionnelle permanente en Algérie."
        }
      ]
    },
    {
      title: "Impôt sur les Bénéfices des Sociétés (IBS) - Acomptes",
      icon: Layers,
      color: "text-rose-500 bg-rose-500/10",
      sections: [
        {
          name: "Acomptes Provisionnels (3 par an)",
          desc: "Les sociétés soumises à l'IBS doivent verser trois acomptes provisionnels au cours de l'année d'imposition (avant le 20 mars, 20 juin et 20 novembre).",
          rate: "Chaque acompte est égal à 30% de l'impôt liquidé au titre de l'exercice précédent."
        },
        {
          name: "Taux de l'IBS applicables",
          desc: "Les taux légaux de l'IBS en vigueur en Algérie sont :",
          rate: "19% pour les activités de production de biens, 23% pour le bâtiment/travaux publics/tourisme, et 26% pour le commerce et les prestations de services."
        }
      ]
    }
  ];

  const recapMapping = [
    { line: "1. IRG/Retenue à la source", code: "C/201001/L1 à L8", source: "Total des retenues sur salaires, dividendes, loyers et pensions.", label: "IRG Sources" },
    { line: "2. Revenus Capitaux Mobiliers", code: "C/201001/L1 à L8", source: "Impôts retenus sur dividendes, bons de caisse et créances.", label: "IRG Cap Mob" },
    { line: "3. Revenus Locatifs", code: "C/201001/L1 à L8", source: "Sommes perçues au titre de la location de biens immobiliers.", label: "IRG Locatif" },
    { line: "4. IRG/Traitements et Salaires", code: "C/201001/L1 à L8", source: "Retenue à la source calculée sur la paie globale selon le barème progressif.", label: "IRG Salaires" },
    { line: "5. IRG/Professionnel", code: "C/201001/L1 à L8", source: "Bénéfice des professions libérales et commerçants soumis au réel.", label: "IRG Prof" },
    { line: "6. IBS (Impôt sur les Sociétés)", code: "C/201001/M1 à M3", source: "Acomptes ou solde de liquidation de l'impôt sur les bénéfices.", label: "IBS Sociétés" },
    { line: "7. Taxe Locale de Solidarité (TLS)", code: "C/...", source: "Taxe de 3% sur le transport d'hydrocarbures par canalisation ou 1,5% sur mines.", label: "Taxe Solidarité" },
    { line: "8. Droits et Taxes Indirects", code: "C/500020", source: "Taxes sur les alcools, tabacs, bières et recharges téléphoniques.", label: "Taxes Indirectes" },
    { line: "9. Droit de Timbre", code: "C/201002", source: "Droit de 1% sur les ventes facturées et payées en espèces.", label: "Timbre fiscal" },
    { line: "10. Nature des Autres Taxes", code: "C/...", source: "Taxes de formation/apprentissage (1%), taxe sur carburants, véhicules neufs, etc.", label: "Autres taxes" },
    { line: "11. TVA à payer", code: "C/500020", source: "TVA nette à payer issue du solde mensuel (TVA Collectée - TVA Déductible).", label: "TVA Due" }
  ];

  // Helper filter function for search query
  const matchesSearch = (text: string) => {
    if (!searchQuery) return true;
    return text.toLowerCase().includes(searchQuery.toLowerCase());
  };

  return (
    <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-2xl p-6 md:p-8 space-y-6 overflow-hidden shadow-lg print:bg-white print:text-black print:text-blackborder-none print:shadow-none print:p-0">
      
      {/* Search Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800/80 pb-6 print:hidden">
        <div className="space-y-1">
          <h2 className="text-xl font-black flex items-center gap-2 text-[#686A6C] dark:text-[#686A6C]">
            <BookOpen className="w-6 h-6 text-primary" />
            Notice Officielle G50 — Algérie
          </h2>
          <p className="text-xs text-zinc-400 font-medium">
            Guide d'aide au remplissage, rappels réglementaires et barèmes applicables selon le code des impôts (CIDTA).
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Rechercher une règle, taxe, taux..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-950/80 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-primary transition-all"
          />
        </div>
      </div>

      {/* Main navigation tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-800/40 pb-4 print:hidden">
        {[
          { id: 'general', label: '1. Généralités & Cadre', icon: HelpCircle },
          { id: 'tap', label: '2. Section TAP', icon: Award },
          { id: 'tva', label: '3. Section TVA', icon: Percent },
          { id: 'irg-ibs', label: '4. IRG & IBS', icon: Layers },
          { id: 'recap', label: '5. Récapitulation (DA)', icon: FileSpreadsheet }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id as any);
              setSearchQuery('');
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-primary text-white shadow-lg shadow-primary/10'
                : 'bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60 hover:bg-zinc-850'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}

        <button
          onClick={() => window.print()}
          className="ml-auto flex items-center gap-2 px-4 py-2.5 bg-zinc-800 hover:bg-zinc-750 text-zinc-100 rounded-xl text-xs font-black uppercase tracking-wider transition-all border border-zinc-700 cursor-pointer"
        >
          <Printer className="w-4 h-4 text-primary" />
          Imprimer Guide
        </button>
      </div>

      {/* Tab 1: General Info */}
      {activeTab === 'general' && (
        <div className="space-y-6 print:block">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2">
            {generalQuestions
              .filter(q => matchesSearch(q.q) || matchesSearch(q.a))
              .map((q, idx) => (
                <div key={idx} className="bg-zinc-950/30 p-5 rounded-2xl border border-zinc-850/60 space-y-3 print:bg-zinc-50 print:border-zinc-300">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-xl shrink-0 ${q.color} print:bg-zinc-200 print:text-black`}>
                      <q.icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <h4 className={`font-extrabold text-xs print:text-black ${q.color.split(' ').find(c => c.startsWith('text-'))}`}>
                        {q.q}
                      </h4>
                      <p className="text-zinc-300 text-xs leading-relaxed print:text-zinc-850">{q.a}</p>
                    </div>
                  </div>

                  {q.bullets && (
                    <ul className="space-y-1.5 pl-11 text-xs text-zinc-400 list-disc list-outside print:text-black print:text-blackpl-6">
                      {q.bullets.map((b, bIdx) => (
                        <li key={bIdx} className="leading-relaxed">{b}</li>
                      ))}
                    </ul>
                  )}

                  {q.note && (
                    <div className="mt-2 text-[10px] text-amber-500 bg-amber-500/5 p-3 rounded-xl border border-amber-500/10 font-bold leading-relaxed print:bg-zinc-100 print:text-zinc-800 print:border-zinc-300">
                      <ShieldAlert className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
                      {q.note}
                    </div>
                  )}
                </div>
              ))}
          </div>

          <div className="bg-primary/5 p-5 rounded-2xl border border-primary/10 space-y-3 print:bg-zinc-100 print:border-zinc-300">
            <h4 className="text-xs font-black text-primary uppercase tracking-wider flex items-center gap-1.5 print:text-black">
              <Info className="w-4 h-4 text-primary" />
              Documents à Joindre obligatoirement à la G50
            </h4>
            <p className="text-zinc-300 text-xs leading-relaxed print:text-zinc-850">
              Selon les exigences réglementaires de la Direction Générale des Impôts (DGI) en Algérie :
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
              <div className="bg-zinc-950/40 p-3 rounded-xl border border-zinc-850/60 print:bg-white print:border-zinc-300">
                <span className="font-extrabold text-primary block mb-0.5 print:text-black">01. État des ventes</span>
                <span className="text-zinc-400 print:text-black">Relevé détaillé des clients facturés au cours du mois avec leurs NIF pour les ventes en gros.</span>
              </div>
              <div className="bg-zinc-950/40 p-3 rounded-xl border border-zinc-850/60 print:bg-white print:border-zinc-300">
                <span className="font-extrabold text-primary block mb-0.5 print:text-black">02. Preuve de retenue</span>
                <span className="text-zinc-400 print:text-black">Attestations originales de retenue à la source si vous avez subi des retenues par vos clients (pour imputation).</span>
              </div>
              <div className="bg-zinc-950/40 p-3 rounded-xl border border-zinc-850/60 print:bg-white print:border-zinc-300">
                <span className="font-extrabold text-primary block mb-0.5 print:text-black">03. État des salaires</span>
                <span className="text-zinc-400 print:text-black">Un tableau récapitulatif des effectifs, de la masse salariale brute, et de l'IRG calculé.</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Section TAP */}
      {activeTab === 'tap' && (
        <div className="space-y-6 print:block">
          <div className="bg-amber-500/10 text-amber-500 rounded-2xl border border-amber-500/20 p-4 text-xs print:bg-zinc-50 print:text-black print:text-blackborder-zinc-300">
            <h4 className="font-extrabold text-sm mb-1 text-amber-500 print:text-black flex items-center gap-1.5">
              <ShieldAlert className="w-5 h-5 shrink-0 text-amber-500" />
              Réforme Historique de la TAP (Depuis 2022)
            </h4>
            <p className="leading-relaxed">
              La Loi de Finances pour 2022 a <strong>supprimé la Taxe sur l'Activité Professionnelle (TAP)</strong> pour la quasi-totalité des entreprises productrices, commerciales et prestataires de services ordinaires. Elle ne reste applicable qu'à des taux spécifiques pour certains secteurs exclusifs : les activités de transport par canalisation des hydrocarbures (taux de 3%) et les activités minières (taux de 1,5%).
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-black print:border-zinc-800">
              Règles de remplissage de la grille TAP
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:grid-cols-2">
              {tapInstructions
                .filter(t => matchesSearch(t.case) || matchesSearch(t.desc))
                .map((t, idx) => (
                  <div key={idx} className="p-4 bg-zinc-950/30 border border-zinc-850/60 rounded-2xl space-y-2.5 print:bg-zinc-50 print:border-zinc-300">
                    <span className="inline-block bg-primary/10 text-primary font-black px-2.5 py-1 rounded-lg text-[10px] uppercase tracking-wider print:bg-zinc-200 print:text-black print:text-blackborder">
                      {t.case}
                    </span>
                    <p className="text-zinc-300 text-xs leading-relaxed print:text-zinc-800">{t.desc}</p>
                    <div className="bg-zinc-950/50 p-3 rounded-xl border border-zinc-900 font-mono text-[11px] text-zinc-400 space-y-1 print:bg-white print:border-zinc-200 print:text-zinc-900">
                      <div><strong className="text-zinc-300 print:text-zinc-800">Base :</strong> {t.formula}</div>
                      <div><strong className="text-primary print:text-zinc-800">Taxe due :</strong> {t.tax}</div>
                      {t.legal && <div className="text-[10px] text-zinc-500 italic pt-1 border-t border-zinc-900 mt-1 print:border-zinc-200">{t.legal}</div>}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Section TVA */}
      {activeTab === 'tva' && (
        <div className="space-y-6 print:block">
          <div className="space-y-6">
            {tvaInstructions
              .filter(t => matchesSearch(t.title) || matchesSearch(t.desc))
              .map((t, idx) => (
                <div key={idx} className="bg-zinc-950/30 p-5 rounded-2xl border border-zinc-850/60 space-y-4 print:bg-zinc-50 print:border-zinc-300">
                  <div className="flex items-start gap-3 border-b border-zinc-800/60 pb-3 print:border-zinc-300">
                    <div className={`p-2 rounded-xl shrink-0 ${t.color} print:bg-zinc-200 print:text-black`}>
                      <t.icon className="w-5 h-5" />
                    </div>
                    <div>
                    <h4 className={`font-extrabold text-sm print:text-black ${t.color.split(' ').find(c => c.startsWith('text-'))}`}>{t.title}</h4>
                    <p className="text-zinc-400 text-xs mt-0.5 print:text-black">{t.desc}</p>
                  </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-2">
                      <span className="text-[10px] font-black uppercase text-zinc-500 tracking-wider">Directives Générales</span>
                      <ul className="space-y-2 text-zinc-300 list-disc list-inside print:text-zinc-850">
                        {t.rules?.map((rule, rIdx) => (
                          <li key={rIdx} className="leading-relaxed">{rule}</li>
                        ))}
                      </ul>
                    </div>

                    {t.formula && (
                      <div className="bg-zinc-950/60 p-4 rounded-2xl border border-zinc-850/80 flex flex-col justify-center items-center text-center space-y-3 print:bg-white print:border-zinc-300">
                        <span className="text-[9px] font-black uppercase tracking-wider text-primary">Formule Fiscale</span>
                        <div className="font-mono text-xs font-black text-zinc-900 dark:text-white bg-zinc-900 px-3 py-2 rounded-xl border border-zinc-800 print:bg-zinc-100 print: print:border-zinc-300">
                          {t.formula}
                        </div>
                        <div className="w-full text-start space-y-2 pt-2 border-t border-zinc-900 mt-2 print:border-zinc-200">
                          {t.scenarios?.map((sc, sIdx) => (
                            <div key={sIdx} className="text-[11px] leading-relaxed">
                              <span className="font-bold text-zinc-200 print:text-black block">{sc.case} :</span>
                              <span className="text-zinc-400 print:text-black">{sc.result}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
          </div>

          <div className="p-4 bg-danger/10 text-danger rounded-2xl border border-danger/20 text-xs flex gap-3 print:bg-zinc-50 print:text-black print:text-blackborder-zinc-300">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <div>
              <strong className="block text-sm font-bold mb-0.5">Plafond de déductibilité sur achats en espèces</strong>
              La Loi de Finances limite à <strong>100 000 DA HT</strong> par facture la récupération de la TVA pour les achats d'exploitation payés en espèces. Au-delà de ce seuil, la TVA n'est pas déductible fiscalement. Utilisez impérativement un chèque, virement ou carte pour conserver votre droit à récupération.
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: IRG & IBS */}
      {activeTab === 'irg-ibs' && (
        <div className="space-y-6 print:block">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-2">
            {irgIbsInstructions
              .filter(i => matchesSearch(i.title))
              .map((sect, idx) => (
                <div key={idx} className="bg-zinc-950/30 p-5 rounded-2xl border border-zinc-850/60 space-y-4 print:bg-zinc-50 print:border-zinc-300">
                  <div className="flex items-center gap-3 border-b border-zinc-800/60 pb-3 print:border-zinc-300">
                    <div className={`p-2 rounded-xl shrink-0 ${sect.color} print:bg-zinc-200 print:text-black`}>
                      <sect.icon className="w-5 h-5" />
                    </div>
                    <h4 className={`font-black text-xs uppercase tracking-wider print:text-black ${sect.color.split(' ').find(c => c.startsWith('text-'))}`}>
                    {sect.title}
                  </h4>
                  </div>

                  <div className="space-y-3.5 divide-y divide-zinc-800/40 print:divide-zinc-350">
                    {sect.sections.map((sub: any, sIdx) => (
                      <div key={sIdx} className={`pt-3 ${sIdx === 0 ? 'pt-0 border-t-0' : ''} space-y-1.5`}>
                        <h5 className="font-extrabold text-zinc-900 dark:text-white text-xs print:">{sub.name}</h5>
                        <p className="text-zinc-400 text-xs leading-relaxed print:text-zinc-850">{sub.desc}</p>
                        {sub.rate && (
                          <div className="text-[10px] font-mono text-primary font-bold print:text-zinc-900 bg-primary/5 px-2.5 py-1 rounded-lg border border-primary/10 inline-block print:bg-white print:border-zinc-300">
                            Règle : {sub.rate}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>

          <div className="p-4 bg-zinc-950/40 rounded-2xl border border-zinc-800/80 text-xs flex gap-3 print:bg-zinc-50 print:border-zinc-300 print:text-black">
            <Info className="w-5 h-5 shrink-0 text-primary" />
            <div>
              <strong className="block text-sm font-bold mb-0.5">Note sur le barème progressif de l'IRG Salaires</strong>
              Depuis la réforme fiscale de la Loi de Finances, le barème progressif mensuel d'imposition sur le revenu des salariés s'applique de manière automatisée avec un abattement généralisé pour les salaires de moins de 35 000 DA et une exonération totale de l'IRG pour les salaires inférieurs à 30 000 DA.
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Recap Section */}
      {activeTab === 'recap' && (
        <div className="space-y-6 print:block">
          <div className="space-y-3">
            <h3 className="text-xs font-black text-zinc-900 dark:text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider border-s-4 border-primary ps-2.5 print:text-black print:border-zinc-800">
              Mappage du Tableau Récapitulatif (Page 9 du Formulaire)
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed print:text-zinc-850">
              La page finale du formulaire G50 compile l'ensemble des dettes fiscales calculées au cours du mois. Voici le tableau de correspondance officiel :
            </p>
          </div>

          <div className="overflow-hidden border border-zinc-800/80 rounded-2xl print:border-zinc-300">
            <table className="w-full text-start text-xs print:text-black">
              <thead className="bg-zinc-950/40 font-black uppercase text-zinc-400 text-[9px] tracking-wider border-b border-zinc-800/60 print:bg-zinc-100 print:text-zinc-950 print:border-zinc-300">
                <tr>
                  <th className="px-4 py-2.5 text-center">N° de Ligne</th>
                  <th className="px-4 py-2.5">Désignation de la Retenue / Taxe</th>
                  <th className="px-4 py-2.5">Code Comptable Public</th>
                  <th className="px-4 py-2.5">Provenance des Calculs (Formulaire)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/30 font-mono text-xs text-zinc-300 print:divide-zinc-300 print:text-zinc-900">
                {recapMapping
                  .filter(r => matchesSearch(r.line) || matchesSearch(r.source) || matchesSearch(r.label))
                  .map((r, idx) => (
                    <tr key={idx} className="hover:bg-zinc-850/10">
                      <td className="px-4 py-3 font-sans font-black text-center text-primary print:text-black">{r.line.split('.')[0]}</td>
                      <td className="px-4 py-3 font-sans font-bold text-zinc-200 print:text-black">{r.line.substring(3)}</td>
                      <td className="px-4 py-3 text-zinc-400 print:text-zinc-800 font-extrabold">{r.code}</td>
                      <td className="px-4 py-3 text-zinc-400 font-sans print:text-black leading-relaxed">{r.source}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850/60 space-y-2 text-xs print:bg-zinc-50 print:border-zinc-300 print:text-black">
            <span className="font-black text-zinc-900 dark:text-white uppercase text-[10px] tracking-widest block print:">
              Validation & Engagement légal
            </span>
            <p className="text-zinc-400 leading-relaxed print:text-black">
              Le contribuable doit signer et apposer son cachet humide officiel sur le cadre réservé en page 9, avec la mention manuscrite : <em className="text-zinc-900 dark:text-white font-serif print:">"Certifié sincère et véritable le contenu de la présente déclaration et conforme aux documents comptables"</em>, sous peine de sanctions administratives ou de rejet de comptabilité lors d'un contrôle fiscal.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
