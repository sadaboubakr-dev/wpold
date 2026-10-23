import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Language = 'fr' | 'ar';

export interface Translations {
  [key: string]: {
    fr: string;
    ar: string;
  };
}

const defaultTranslations: Translations = {
  // Navigation
  'nav.dashboard': { fr: 'Tableau de bord', ar: 'لوحة القيادة' },
  'nav.presentation': { fr: 'Présentation & Guide', ar: 'دليل وتفاصيل التطبيق' },
  'nav.ventes': { fr: 'Gestion des Ventes', ar: 'إدارة المبيعات' },
  'nav.achats': { fr: 'Gestion des Achats', ar: 'إدارة المشتريات' },
  'nav.planComptable': { fr: 'Plan Comptable (SCF)', ar: 'المخطط المحاسبي (SCF)' },
  'nav.factures': { fr: 'Factures & Pièces', ar: 'الفواتير والمستندات' },
  'nav.ecritures': { fr: 'Saisie des Écritures', ar: 'إدخال القيود' },
  'nav.grandLivre': { fr: 'Grand Livre & Balance', ar: 'دفتر الأستاذ وميزان المراجعة' },
  'nav.bilan': { fr: 'Bilan & TCR', ar: 'الميزانية وحساب النتائج' },
  'nav.g50': { fr: 'Déclaration G50', ar: 'تصريح G50' },
  'nav.g12': { fr: 'Déclaration G12', ar: 'تصريح G12' },
  'nav.tiers': { fr: 'Tiers (Clients/Frn)', ar: 'الغير (العملاء/الموردين)' },
  'nav.settings': { fr: 'Paramètres', ar: 'الإعدادات' },
  'nav.subscription': { fr: 'Mon Abonnement', ar: 'اشتراكي والخطط' },
  'nav.superAdminSaaS': { fr: 'Super Admin SaaS', ar: 'إدارة المنصة (Super Admin)' },
  
  // SaaS & Plans
  'saas.currentPlan': { fr: 'Votre Plan Actuel', ar: 'خطتك الحالية' },
  'saas.status': { fr: 'Statut :', ar: 'الحالة :' },
  'saas.active': { fr: 'Actif', ar: 'نشط' },
  'saas.trial': { fr: 'Période d\'essai', ar: 'فترة تجريبية' },
  'saas.expired': { fr: 'Expiré', ar: 'منتهي الصلاحية' },
  'saas.billingCycle': { fr: 'Cycle de facturation', ar: 'دورة الفوترة' },
  'saas.monthly': { fr: 'Mensuel', ar: 'شهري' },
  'saas.yearly': { fr: 'Annuel (2 mois offerts)', ar: 'سنوي (شهران مجاناً)' },
  'saas.quotaCompanies': { fr: 'Sociétés gérées', ar: 'الشركات المدارة' },
  'saas.quotaInvoices': { fr: 'Factures émises ce mois', ar: 'الفواتير الصادرة هذا الشهر' },
  'saas.quotaUsers': { fr: 'Utilisateurs & Collaborateurs', ar: 'المستخدمون وفريق العمل' },
  'saas.unlimited': { fr: 'Illimité', ar: 'غير محدود' },
  'saas.upgrade': { fr: 'Changer / Mettre à niveau', ar: 'ترقية أو تغيير الخطة' },
  'saas.choosePlan': { fr: 'Choisir ce plan', ar: 'اختيار هذه الخطة' },
  'saas.popular': { fr: 'Recommandé', ar: 'الأكثر طلباً' },
  
  // App Bar
  'app.loading': { fr: 'Chargement de la base de données...', ar: 'جاري تحميل قاعدة البيانات...' },
  'app.error': { fr: 'Erreur', ar: 'خطأ' },
  'app.retry': { fr: 'Réessayer', ar: 'إعادة المحاولة' },
  'app.activeFolder': { fr: 'Dossier Actif :', ar: 'الملف النشط :' },
  'app.switchFolder': { fr: 'Basculer le dossier', ar: 'تبديل الملف' },
  'app.selectFolder': { fr: 'Sélectionner un dossier', ar: 'حدد ملف' },
  'app.manageFolders': { fr: 'Gérer les sociétés / dossiers', ar: 'إدارة الشركات / الملفات' },
  'app.synced': { fr: 'Synchronisé', ar: 'متزامن' },
  'app.syncing': { fr: 'Mise à jour...', ar: 'جاري التحديث...' },
  'app.sync_error': { fr: 'Erreur de synchro', ar: 'خطأ في المزامنة' },
  
  // Generic
  'generic.save': { fr: 'Enregistrer', ar: 'حفظ' },
  'generic.cancel': { fr: 'Annuler', ar: 'إلغاء' },
  'generic.delete': { fr: 'Supprimer', ar: 'حذف' },
  'generic.add': { fr: 'Ajouter', ar: 'إضافة' },
  'generic.edit': { fr: 'Modifier', ar: 'تعديل' },
  'generic.search': { fr: 'Rechercher...', ar: 'بحث...' },

  // Dashboard
  'dashboard.welcome': { fr: 'Bienvenue dans votre espace comptable. Gerez le plan de comptes, validez vos factures d\'achat et vente, et préparez les déclarations réglementaires algériennes G50/G12 en toute conformité.', ar: 'مرحباً بكم في مساحتكم المحاسبية. قم بإدارة مخطط الحسابات، والتحقق من فواتير الشراء والبيع، وإعداد الإقرارات التنظيمية الجزائرية G50/G12 بامتثال كامل.' },
  'dashboard.regime': { fr: 'RÉGIME :', ar: 'النظام :' },
  'dashboard.nif': { fr: 'NIF :', ar: 'رقم التعريف الجبائي :' },
  'dashboard.salesHT': { fr: 'Chiffre d\'Affaires HT', ar: 'رقم الأعمال خارج الرسم' },
  'dashboard.accounts70': { fr: 'Comptes Classe 70', ar: 'حسابات الصنف 70' },
  'dashboard.purchasesHT': { fr: 'Achats HT', ar: 'المشتريات خارج الرسم' },
  'dashboard.accounts60': { fr: 'Comptes Classe 60', ar: 'حسابات الصنف 60' },
  'dashboard.resultHT': { fr: 'Résultat Brut (Est.)', ar: 'النتيجة الإجمالية (تقديرية)' },
  'dashboard.salesMinusPurchases': { fr: 'Ventes - Achats HT', ar: 'المبيعات - المشتريات خارج الرسم' },
  'dashboard.treasury': { fr: 'Trésorerie', ar: 'الخزينة' },
  'dashboard.banksAndCash': { fr: 'Banques (512) & Caisse (53)', ar: 'البنوك (512) والصندوق (53)' },
};

interface I18nContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string, defaultFr?: string) => string;
}

const I18nContext = createContext<I18nContextType>({
  lang: 'fr',
  setLang: () => {},
  t: (key, defaultFr) => defaultFr || key,
});

export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem('app_lang') as Language) || 'fr';
  });

  const t = (key: string, defaultFr?: string) => {
    const translation = defaultTranslations[key];
    if (translation) {
      if (translation[lang]) return translation[lang];
      if (translation['fr']) return translation['fr']; // Fallback to French if current lang is empty
    }
    return defaultFr || key; // Final fallback
  };

  useEffect(() => {
    document.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    localStorage.setItem('app_lang', lang);
  }, [lang]);

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => useContext(I18nContext);
