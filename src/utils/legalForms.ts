/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type LegalFormCategoryId = 'COMMERCIALE' | 'CAPITAUX' | 'PERSONNES' | 'INDIVIDUELLE' | 'AUTRE';

export interface LegalFormCategory {
  id: LegalFormCategoryId;
  label: string;
  labelAr: string;
  shortLabel: string;
}

export interface LegalFormOption {
  code: string;
  shortLabel: string;
  label: string;
  labelAr: string;
  categoryId: LegalFormCategoryId;
  category: string;
  categoryAr: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  description: string;
}

export const LEGAL_FORM_CATEGORIES: LegalFormCategory[] = [
  {
    id: 'COMMERCIALE',
    label: 'Sociétés Commerciales (PME / PMI)',
    labelAr: 'شركات تجارية (صغيرة ومتوسطة)',
    shortLabel: 'PME / Commerciales'
  },
  {
    id: 'CAPITAUX',
    label: 'Sociétés de Capitaux & Start-ups',
    labelAr: 'شركات الأموال و الشركات الناشئة',
    shortLabel: 'Capitaux & Startups'
  },
  {
    id: 'PERSONNES',
    label: 'Sociétés de Personnes',
    labelAr: 'شركات الأشخاص',
    shortLabel: 'Personnes'
  },
  {
    id: 'INDIVIDUELLE',
    label: 'Entreprises Individuelles & Indépendants',
    labelAr: 'مؤسسات فردية ومهن حرة',
    shortLabel: 'Individuelles & Libérales'
  },
  {
    id: 'AUTRE',
    label: 'Autres Formes & Regroupements',
    labelAr: 'أشكال أخرى ومجمعات',
    shortLabel: 'Autres'
  }
];

export const LEGAL_FORMS: LegalFormOption[] = [
  // Sociétés Commerciales (PME / PMI)
  {
    code: 'SARL',
    shortLabel: 'SARL',
    label: 'SARL - Société à Responsabilité Limitée',
    labelAr: 'ش.ذ.م.م - شركة ذات مسؤولية محدودة',
    categoryId: 'COMMERCIALE',
    category: 'Sociétés Commerciales (PME / PMI)',
    categoryAr: 'شركات تجارية',
    badgeBg: 'bg-emerald-500/10 dark:bg-emerald-950/40',
    badgeText: 'text-emerald-700 dark:text-emerald-400',
    badgeBorder: 'border-emerald-500/30',
    description: 'Structure commerciale standard (2 à 20 associés, responsabilité limitée aux apports).'
  },
  {
    code: 'EURL',
    shortLabel: 'EURL',
    label: 'EURL - Entreprise Unipersonnelle à Responsabilité Limitée',
    labelAr: 'ش.ذ.ش.و.ذ.م.م - شركة الشخص الوحيد وذات المسؤولية المحدودة',
    categoryId: 'COMMERCIALE',
    category: 'Sociétés Commerciales (PME / PMI)',
    categoryAr: 'شركات تجارية',
    badgeBg: 'bg-teal-500/10 dark:bg-teal-950/40',
    badgeText: 'text-teal-700 dark:text-teal-400',
    badgeBorder: 'border-teal-500/30',
    description: 'SARL à associé unique, idéale pour un promoteur ou entrepreneur individuel.'
  },

  // Sociétés de Capitaux (Grandes Entreprises & Startups)
  {
    code: 'SPA',
    shortLabel: 'SPA',
    label: 'SPA - Société Par Actions',
    labelAr: 'ش.ذ.أ - شركة ذات أسهم',
    categoryId: 'CAPITAUX',
    category: 'Sociétés de Capitaux & Start-ups',
    categoryAr: 'شركات الأموال',
    badgeBg: 'bg-blue-500/10 dark:bg-blue-950/40',
    badgeText: 'text-blue-700 dark:text-blue-400',
    badgeBorder: 'border-blue-500/30',
    description: 'Pour grands projets et investissements (7 actionnaires min, commissariat aux comptes obligatoire).'
  },
  {
    code: 'SAS',
    shortLabel: 'SAS',
    label: 'SAS - Société par Actions Simplifiée (Start-ups)',
    labelAr: 'ش.أ.م - شركة أسهم مبسطة',
    categoryId: 'CAPITAUX',
    category: 'Sociétés de Capitaux & Start-ups',
    categoryAr: 'شركات الأموال',
    badgeBg: 'bg-indigo-500/10 dark:bg-indigo-950/40',
    badgeText: 'text-indigo-700 dark:text-indigo-400',
    badgeBorder: 'border-indigo-500/30',
    description: 'Statut moderne adapté aux Startups et entreprises innovantes (Code de commerce 2022).'
  },
  {
    code: 'SASU',
    shortLabel: 'SASU',
    label: 'SASU - Société par Actions Simplifiée Unipersonnelle',
    labelAr: 'ش.أ.م.ف - شركة أسهم مبسطة ذات شريك وحيد',
    categoryId: 'CAPITAUX',
    category: 'Sociétés de Capitaux & Start-ups',
    categoryAr: 'شركات الأموال',
    badgeBg: 'bg-violet-500/10 dark:bg-violet-950/40',
    badgeText: 'text-violet-700 dark:text-violet-400',
    badgeBorder: 'border-violet-500/30',
    description: 'SAS constituée par un seul actionnaire avec grande souplesse statutaire.'
  },

  // Sociétés de Personnes
  {
    code: 'SNC',
    shortLabel: 'SNC',
    label: 'SNC - Société en Nom Collectif',
    labelAr: 'ش.ت - شركة التضامن',
    categoryId: 'PERSONNES',
    category: 'Sociétés de Personnes',
    categoryAr: 'شركات الأشخاص',
    badgeBg: 'bg-amber-500/10 dark:bg-amber-950/40',
    badgeText: 'text-amber-700 dark:text-amber-400',
    badgeBorder: 'border-amber-500/30',
    description: 'Tous les associés sont commerçants et solidairement/indéfiniment responsables.'
  },
  {
    code: 'SCS',
    shortLabel: 'SCS',
    label: 'SCS - Société en Commandite Simple',
    labelAr: 'ش.ت.ب - شركة التوصية البسيطة',
    categoryId: 'PERSONNES',
    category: 'Sociétés de Personnes',
    categoryAr: 'شركات الأشخاص',
    badgeBg: 'bg-orange-500/10 dark:bg-orange-950/40',
    badgeText: 'text-orange-700 dark:text-orange-400',
    badgeBorder: 'border-orange-500/30',
    description: 'Composée de commandités (gestionnaires) et de commanditaires (bailleurs de fonds).'
  },
  {
    code: 'SCA',
    shortLabel: 'SCA',
    label: 'SCA - Société en Commandite par Actions',
    labelAr: 'ش.ت.أ - شركة التوصية بالأسهم',
    categoryId: 'PERSONNES',
    category: 'Sociétés de Personnes',
    categoryAr: 'شركات الأشخاص',
    badgeBg: 'bg-rose-500/10 dark:bg-rose-950/40',
    badgeText: 'text-rose-700 dark:text-rose-400',
    badgeBorder: 'border-rose-500/30',
    description: 'Société hybride entre commandite et société par actions.'
  },

  // Personnes Physiques & Entreprises Individuelles
  {
    code: 'EI',
    shortLabel: 'EI / PP',
    label: 'EI - Entreprise Individuelle / Personne Physique',
    labelAr: 'مؤسسة فردية / شخص طبيعي (تاجر أو حرفي)',
    categoryId: 'INDIVIDUELLE',
    category: 'Entreprises Individuelles & Indépendants',
    categoryAr: 'مؤسسات فردية ومهن حرة',
    badgeBg: 'bg-cyan-500/10 dark:bg-cyan-950/40',
    badgeText: 'text-cyan-700 dark:text-cyan-400',
    badgeBorder: 'border-cyan-500/30',
    description: 'Commerçant ou artisan individuel (personne physique inscrite au RC ou chambre d\'artisanat).'
  },
  {
    code: 'PROFESSION_LIBERALE',
    shortLabel: 'Prof. Libérale',
    label: 'Profession Libérale / Cabinet / Bureau d\'études',
    labelAr: 'مهنة حرة / مكتب دراسات / عيادة',
    categoryId: 'INDIVIDUELLE',
    category: 'Entreprises Individuelles & Indépendants',
    categoryAr: 'مؤسسات فردية ومهن حرة',
    badgeBg: 'bg-sky-500/10 dark:bg-sky-950/40',
    badgeText: 'text-sky-700 dark:text-sky-400',
    badgeBorder: 'border-sky-500/30',
    description: 'Avocat, médecin, expert-comptable, architecte, notaire, huissier, consultant.'
  },
  {
    code: 'AUTO_ENTREPRENEUR',
    shortLabel: 'Auto-Entr.',
    label: 'Auto-Entrepreneur (Statut ANAE)',
    labelAr: 'مقاول ذاتي (الوكالة الوطنية للمقاول الذاتي)',
    categoryId: 'INDIVIDUELLE',
    category: 'Entreprises Individuelles & Indépendants',
    categoryAr: 'مؤسسات فردية ومهن حرة',
    badgeBg: 'bg-lime-500/10 dark:bg-lime-950/40',
    badgeText: 'text-lime-700 dark:text-lime-400',
    badgeBorder: 'border-lime-500/30',
    description: 'Statut officiel d\'auto-entrepreneur en Algérie (impôt forfaitaire préférentiel 5%).'
  },

  // Autres Formes
  {
    code: 'GIE',
    shortLabel: 'GIE',
    label: 'GIE - Groupement d\'Intérêt Économique',
    labelAr: 'مجمع ذو منفعة اقتصادية',
    categoryId: 'AUTRE',
    category: 'Autres Formes & Regroupements',
    categoryAr: 'أشكال أخرى',
    badgeBg: 'bg-fuchsia-500/10 dark:bg-fuchsia-950/40',
    badgeText: 'text-fuchsia-700 dark:text-fuchsia-400',
    badgeBorder: 'border-fuchsia-500/30',
    description: 'Regroupement d\'entreprises pour faciliter ou développer leur activité économique.'
  },
  {
    code: 'SUCCURSALE',
    shortLabel: 'Succursale',
    label: 'Succursale / Bureau de Liaison (Société Étrangère)',
    labelAr: 'فرع شركة أجنبية / مكتب ارتباط',
    categoryId: 'AUTRE',
    category: 'Autres Formes & Regroupements',
    categoryAr: 'أشكال أخرى',
    badgeBg: 'bg-purple-500/10 dark:bg-purple-950/40',
    badgeText: 'text-purple-700 dark:text-purple-400',
    badgeBorder: 'border-purple-500/30',
    description: 'Établissement secondaire d\'une société de droit algérien ou étranger.'
  },
  {
    code: 'EPIC_EPE',
    shortLabel: 'EPIC / EPE',
    label: 'EPE / EPIC - Entreprise Publique Économique',
    labelAr: 'مؤسسة عمومية اقتصادية',
    categoryId: 'AUTRE',
    category: 'Autres Formes & Regroupements',
    categoryAr: 'أشكال أخرى',
    badgeBg: 'bg-stone-500/10 dark:bg-stone-950/40',
    badgeText: 'text-stone-700 dark:text-stone-300',
    badgeBorder: 'border-stone-500/30',
    description: 'Entreprise publique à caractère industriel et commercial ou société nationale.'
  },
  {
    code: 'ASSOCIATION',
    shortLabel: 'Association',
    label: 'Association / Organisme à but non lucratif',
    labelAr: 'جمعية / منظمة غير ربحية',
    categoryId: 'AUTRE',
    category: 'Autres Formes & Regroupements',
    categoryAr: 'أشكال أخرى',
    badgeBg: 'bg-zinc-500/10 dark:bg-zinc-800',
    badgeText: 'text-zinc-700 dark:text-zinc-300',
    badgeBorder: 'border-zinc-500/30',
    description: 'Association à but non lucratif régie par la loi 12-06.'
  },
  {
    code: 'AUTRE',
    shortLabel: 'Autre',
    label: 'Autre Forme Juridique',
    labelAr: 'شكل قانوني آخر',
    categoryId: 'AUTRE',
    category: 'Autres Formes & Regroupements',
    categoryAr: 'أشكال أخرى',
    badgeBg: 'bg-zinc-500/10 dark:bg-zinc-800',
    badgeText: 'text-zinc-600 dark:text-zinc-400',
    badgeBorder: 'border-zinc-500/20',
    description: 'Autre statut ou structure juridique particulière.'
  }
];

export function getLegalFormByCode(code?: string): LegalFormOption | undefined {
  if (!code) return undefined;
  const normalized = code.trim().toUpperCase();
  return LEGAL_FORMS.find(f => f.code.toUpperCase() === normalized || f.shortLabel.toUpperCase() === normalized);
}

export function getLegalFormLabel(code?: string): string {
  const form = getLegalFormByCode(code);
  return form ? form.shortLabel : (code || 'Non spécifié');
}
