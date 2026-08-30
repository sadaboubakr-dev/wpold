import React, { useState, useEffect } from 'react';
import {
  Building2,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  TrendingUp,
  FileSpreadsheet,
  Calculator,
  Receipt,
  BookOpen,
  Users,
  Layers,
  BarChart3,
  Scale,
  Globe,
  Lock,
  Download,
  Upload,
  Check,
  ChevronDown,
  ChevronUp,
  Star,
  Play,
  RotateCw,
  Box as BoxIcon,
  CreditCard,
  Building,
  HelpCircle,
  Clock,
  Laptop,
  Smartphone,
  Eye,
  Award,
  DollarSign,
  MapPin,
  Landmark,
  Flag,
  Search,
  FileText,
  Shield,
  Briefcase,
  FileCode2,
  ExternalLink,
  LogIn,
  LayoutDashboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useI18n } from '../i18n';
import { useAuth } from '../contexts/AuthContext';
import { DEFAULT_SAAS_PLANS } from '../defaultData';
import { SubscriptionPlan } from '../types';
import { MakamEchahidFluidBackdrop } from './MakamEchahidFluidBackdrop';

interface MarketingLandingProps {
  onGoToLogin: () => void;
  onGoToSignup: (planId?: string) => void;
  onStartDemo: () => void;
  isEmbeddedInApp?: boolean;
  onSetTab?: (tab: string) => void;
}

type Mockup3DMode = 'ISOMETRIC_RIGHT' | 'ISOMETRIC_LEFT' | 'FRONTAL_STUDIO' | 'EXPLODED_LAYERS';
type MockupViewTab = 'DASHBOARD' | 'INVOICE_STAMP' | 'G50_TAX' | 'BILAN_TCR' | 'ALGERIAN_IDENTITY';

// 58 Wilayas Database
interface WilayaInfo {
  code: string;
  nameFr: string;
  nameAr: string;
  region: 'Nord' | 'Est' | 'Ouest' | 'Sud' | 'Hauts Plateaux';
  taxCenter: string;
  mainSectorsFr: string;
  mainSectorsAr: string;
  dossiersCount: number;
}

const ALGERIAN_WILAYAS: WilayaInfo[] = [
  { code: '01', nameFr: 'Adrar', nameAr: 'أدرار', region: 'Sud', taxCenter: 'CDI Adrar Centre / CPI Timimoun', mainSectorsFr: 'Énergie Solaire, Agriculture saharienne, Commerce', mainSectorsAr: 'الطاقة الشمسية، الزراعة الصحراوية، التجارة', dossiersCount: 84 },
  { code: '02', nameFr: 'Chlef', nameAr: 'الشلف', region: 'Nord', taxCenter: 'CDI Chlef Centre / CPI Ténès', mainSectorsFr: 'Commerce de gros, BTPH, Agro-industrie, Pêche', mainSectorsAr: 'تجارة الجملة، البناء والأشغال، الصناعات التحويلية، الصيد', dossiersCount: 142 },
  { code: '03', nameFr: 'Laghouat', nameAr: 'الأغواط', region: 'Hauts Plateaux', taxCenter: 'CDI Laghouat / CPI Aflou', mainSectorsFr: 'Gaz naturel, Hassi R\'Mel, Élevage pastoral', mainSectorsAr: 'الغاز الطبيعي، حاسي الرمل، تربية المواشي', dossiersCount: 110 },
  { code: '04', nameFr: 'Oum El Bouaghi', nameAr: 'أم البواقي', region: 'Est', taxCenter: 'CDI Oum El Bouaghi / CPI Aïn Beïda', mainSectorsFr: 'Céréales, Commerce transfrontalier, Matériaux', mainSectorsAr: 'الحبوب، التجارة، مواد البناء', dossiersCount: 96 },
  { code: '05', nameFr: 'Batna', nameAr: 'باتنة', region: 'Est', taxCenter: 'CDI Batna / CPI Barika', mainSectorsFr: 'Céramique, Mécanique, Agroalimentaire, Cuir', mainSectorsAr: 'السيراميك، الميكانيك، الصناعات الغذائية', dossiersCount: 230 },
  { code: '06', nameFr: 'Béjaïa', nameAr: 'بجاية', region: 'Nord', taxCenter: 'CDI Béjaïa Port / CPI Akbou', mainSectorsFr: 'Port de commerce, Agro-industrie (Cevital), Huileries', mainSectorsAr: 'الميناء التجاري، الصناعات الغذائية، عصر الزيتون', dossiersCount: 310 },
  { code: '07', nameFr: 'Biskra', nameAr: 'بسكرة', region: 'Sud', taxCenter: 'CDI Biskra / CPI Tolga', mainSectorsFr: 'Dattes Deglet Nour, Maraîchage sous serre, Briqueteries', mainSectorsAr: 'تمور دقلة نور، الزراعة المحمية، صناعة الآجر', dossiersCount: 185 },
  { code: '08', nameFr: 'Béchar', nameAr: 'بشار', region: 'Sud', taxCenter: 'CDI Béchar / CPI Abadla', mainSectorsFr: 'Mines, Énergie, Transport & Logistique Sud', mainSectorsAr: 'المناجم، الطاقة، النقل واللوجستيك', dossiersCount: 78 },
  { code: '09', nameFr: 'Blida', nameAr: 'البليدة', region: 'Nord', taxCenter: 'CDI Blida / CPI Boufarik', mainSectorsFr: 'Agroalimentaire Mitidja, Boissons, Pharmacie', mainSectorsAr: 'الصناعات الغذائية متيجة، المشروبات، الصيدلة', dossiersCount: 420 },
  { code: '10', nameFr: 'Bouira', nameAr: 'البويرة', region: 'Nord', taxCenter: 'CDI Bouira / CPI Sour El Ghozlane', mainSectorsFr: 'Agro-industrie, Cimenteries, Tourisme Tikjda', mainSectorsAr: 'الصناعات الغذائية، الإسمنت، السياحة الجبلية', dossiersCount: 165 },
  { code: '11', nameFr: 'Tamanrasset', nameAr: 'تمنراست', region: 'Sud', taxCenter: 'CDI Tamanrasset / CPI In Amguel', mainSectorsFr: 'Mines d\'or, Logistique Grand Sud, Artisanat Touareg', mainSectorsAr: 'مناجم الذهب، اللوجستيك، الصناعات التقليدية', dossiersCount: 62 },
  { code: '12', nameFr: 'Tébessa', nameAr: 'تبسة', region: 'Est', taxCenter: 'CDI Tébessa / CPI Bir El Ater', mainSectorsFr: 'Mines de Phosphate & Fer, Commerce frontalier', mainSectorsAr: 'مناجم الفوسفاط والحديد، التجارة الحدودية', dossiersCount: 140 },
  { code: '13', nameFr: 'Tlemcen', nameAr: 'تلمسان', region: 'Ouest', taxCenter: 'CDI Tlemcen / CPI Maghnia', mainSectorsFr: 'Textile, Pêche Ghazaouet, Agro-alimentaire, Tourisme', mainSectorsAr: 'النسيج، الصيد البحري الغزوات، الصناعات الغذائية', dossiersCount: 290 },
  { code: '14', nameFr: 'Tiaret', nameAr: 'تيارت', region: 'Hauts Plateaux', taxCenter: 'CDI Tiaret / CPI Frenda', mainSectorsFr: 'Industrie automobile & mécanique, Haras, Céréales', mainSectorsAr: 'صناعة السيارات والميكانيك، تربية الخيول، الحبوب', dossiersCount: 155 },
  { code: '15', nameFr: 'Tizi Ouzou', nameAr: 'تيزي وزو', region: 'Nord', taxCenter: 'CDI Tizi Ouzou / CPI Azazga', mainSectorsFr: 'Électroménager, Industrie laitière, PME/PMI, BTPH', mainSectorsAr: 'الأجهزة الكهرومنزلية، منتجات الألبان، المؤسسات المصغرة', dossiersCount: 340 },
  { code: '16', nameFr: 'Alger', nameAr: 'الجزائر', region: 'Nord', taxCenter: 'DGE (Grandes Entreprises) / 13 CDI & 22 CPI', mainSectorsFr: 'Sièges sociaux, Banques, Services IT, Import/Export', mainSectorsAr: 'المقرات الاجتماعية، البنوك، الخدمات الرقمية، الاستيراد والتصدير', dossiersCount: 1250 },
  { code: '17', nameFr: 'Djelfa', nameAr: 'الجلفة', region: 'Hauts Plateaux', taxCenter: 'CDI Djelfa / CPI Aïn Oussera', mainSectorsFr: 'Capitale pastorale ovine, Énergie, Matériaux', mainSectorsAr: 'عاصمة المواشي واللحوم، الطاقة، مواد البناء', dossiersCount: 175 },
  { code: '18', nameFr: 'Jijel', nameAr: 'جيجل', region: 'Nord', taxCenter: 'CDI Jijel / CPI Taher', mainSectorsFr: 'Port Djen-Djen, Complexe sidérurgique Bellara, Pêche', mainSectorsAr: 'ميناء جن جن، مركب الحديد بلارة، الصيد البحري', dossiersCount: 190 },
  { code: '19', nameFr: 'Sétif', nameAr: 'سطيف', region: 'Hauts Plateaux', taxCenter: 'CDI Sétif / CPI El Eulma (DOUBYS)', mainSectorsFr: 'Capitale commerciale, Plasturgie, Électroménager', mainSectorsAr: 'القطب التجاري الأكبر، البلاستيك، الكهرومنزلية، العلمة', dossiersCount: 680 },
  { code: '20', nameFr: 'Saïda', nameAr: 'سعيدة', region: 'Ouest', taxCenter: 'CDI Saïda / CPI Youb', mainSectorsFr: 'Eaux minérales, Céréaliculture, Agro-industrie', mainSectorsAr: 'المياه المعدنية، زراعة الحبوب، الصناعات التحويلية', dossiersCount: 88 },
  { code: '21', nameFr: 'Skikda', nameAr: 'سكيكدة', region: 'Est', taxCenter: 'CDI Skikda Port / CPI El Harrouch', mainSectorsFr: 'Pétrochimie & Raffinage, Port méthanier, Pêche', mainSectorsAr: 'البتروكيماويات والتكرير، ميناء الغاز، الصيد البحري', dossiersCount: 260 },
  { code: '22', nameFr: 'Sidi Bel Abbès', nameAr: 'سيدي بلعباس', region: 'Ouest', taxCenter: 'CDI Sidi Bel Abbès / CPI Telagh', mainSectorsFr: 'Électronique (ENIE), Matériel agricole (CMA)', mainSectorsAr: 'الصناعات الإلكترونية، العتاد الفلاحي', dossiersCount: 210 },
  { code: '23', nameFr: 'Annaba', nameAr: 'عنابة', region: 'Est', taxCenter: 'CDI Annaba / CPI El Hadjar', mainSectorsFr: 'Complexe Sidérurgique El Hadjar, Port, Engrais Asmidal', mainSectorsAr: 'مركب الحجار للحديد والصلب، الميناء، الأسمدة الفلاحية', dossiersCount: 390 },
  { code: '24', nameFr: 'Guelma', nameAr: 'قالمة', region: 'Est', taxCenter: 'CDI Guelma / CPI Oued Zenati', mainSectorsFr: 'Agroalimentaire (Conserveries), Céramique, Thermalisme', mainSectorsAr: 'المصبرات الغذائية، الخزف، السياحة الحموية', dossiersCount: 115 },
  { code: '25', nameFr: 'Constantine', nameAr: 'قسنطينة', region: 'Est', taxCenter: 'CDI Constantine / CPI Ali Mendjeli', mainSectorsFr: 'Capitale Pharmaceutique, BTPH, Mécanique, Universités', mainSectorsAr: 'عاصمة الصناعات الصيدلانية، البناء، الميكانيك', dossiersCount: 520 },
  { code: '26', nameFr: 'Médéa', nameAr: 'المدية', region: 'Nord', taxCenter: 'CDI Médéa / CPI Berrouaghia', mainSectorsFr: 'Industrie Pharmaceutique Saidal, Pompes, Vins', mainSectorsAr: 'صيدال للأدوية، صناعة المضخات والمحولات، الفلاحة', dossiersCount: 160 },
  { code: '27', nameFr: 'Mostaganem', nameAr: 'مستغانم', region: 'Ouest', taxCenter: 'CDI Mostaganem / CPI Sidi Ali', mainSectorsFr: 'Port de commerce, Agro-alimentaire, Câbles, Tourisme', mainSectorsAr: 'الميناء التجاري، الكوابل، الصناعات التحويلية، السياحة', dossiersCount: 225 },
  { code: '28', nameFr: 'M\'Sila', nameAr: 'المسيلة', region: 'Hauts Plateaux', taxCenter: 'CDI M\'Sila / CPI Boussaâda', mainSectorsFr: 'Cimenteries Lafarge, Énergie électrique, Artisanat', mainSectorsAr: 'مصانع الإسمنت، توليد الكهرباء، السياحة والصناعات التقليدية', dossiersCount: 195 },
  { code: '29', nameFr: 'Mascara', nameAr: 'معسكر', region: 'Ouest', taxCenter: 'CDI Mascara / CPI Sig', mainSectorsFr: 'Oliveraies de Sig, Viticulture, Agro-industrie', mainSectorsAr: 'زيتون سيق، زراعة الكروم، الصناعات الغذائية', dossiersCount: 180 },
  { code: '30', nameFr: 'Ouargla', nameAr: 'ورقلة', region: 'Sud', taxCenter: 'CDI Ouargla / CPI Hassi Messaoud', mainSectorsFr: 'Pôle Pétrolier & Gazier mondial, Forage, Logistique', mainSectorsAr: 'عاصمة المحروقات والبترول، حاسي مسعود، خدمات الحفر واللوجستيك', dossiersCount: 450 },
  { code: '31', nameFr: 'Oran', nameAr: 'وهران', region: 'Ouest', taxCenter: 'CDI Oran Centre & Ouest / CPI Arzew', mainSectorsFr: 'Pôle Pétrochimique Arzew, Automobile, Port, Tertiaire', mainSectorsAr: 'القطب البتروكيماوي بأرزيو، صناعة السيارات، الميناء، الخدمات', dossiersCount: 890 },
  { code: '32', nameFr: 'El Bayadh', nameAr: 'البيض', region: 'Hauts Plateaux', taxCenter: 'CDI El Bayadh / CPI Rogassa', mainSectorsFr: 'Élevage pastoral, Énergie renouvelable, Laine', mainSectorsAr: 'تربية الماشية، الطاقات المتجددة، الصوف', dossiersCount: 70 },
  { code: '33', nameFr: 'Illizi', nameAr: 'إليزي', region: 'Sud', taxCenter: 'CDI Illizi / CPI In Amenas', mainSectorsFr: 'Gisements Gaziers In Amenas, Transport saharien', mainSectorsAr: 'حقول الغاز بإن أمناس، النقل الصحراوي', dossiersCount: 65 },
  { code: '34', nameFr: 'Bordj Bou Arreridj', nameAr: 'برج بوعريريج', region: 'Hauts Plateaux', taxCenter: 'CDI BBA / CPI Ras El Oued', mainSectorsFr: 'Capitale Algérienne de l\'Électronique & High-Tech (Condor)', mainSectorsAr: 'عاصمة الإلكترونيات والتكنولوجيا في الجزائر (كوندور)', dossiersCount: 380 },
  { code: '35', nameFr: 'Boumerdès', nameAr: 'بومرداس', region: 'Nord', taxCenter: 'CDI Boumerdès / CPI Bordj Menaïel', mainSectorsFr: 'Agroalimentaire, Recherche hydrocarbures (INH), Pêche', mainSectorsAr: 'الصناعات الغذائية، معاهد البترول، الصيد البحري', dossiersCount: 290 },
  { code: '36', nameFr: 'El Tarf', nameAr: 'الطارف', region: 'Est', taxCenter: 'CDI El Tarf / CPI El Kala', mainSectorsFr: 'Pêche au Corail, Agriculture biologique, Écotourisme', mainSectorsAr: 'صيد المرجان بالقالة، الفلاحة البيولوجية، السياحة البيئية', dossiersCount: 95 },
  { code: '37', nameFr: 'Tindouf', nameAr: 'تندوف', region: 'Sud', taxCenter: 'CDI Tindouf Centre', mainSectorsFr: 'Méga-gisement de fer Gara Djebilet, Commerce Sahel', mainSectorsAr: 'مشروع غارا جبيلات للحديد، التجارة مع دول الساحل', dossiersCount: 82 },
  { code: '38', nameFr: 'Tissemsilt', nameAr: 'تسمسيلت', region: 'Hauts Plateaux', taxCenter: 'CDI Tissemsilt / CPI Theniet El Had', mainSectorsFr: 'Agriculture, Forêts de cèdres, BTPH', mainSectorsAr: 'الفلاحة، غابات الأرز، البناء والأشغال العمومية', dossiersCount: 68 },
  { code: '39', nameFr: 'El Oued', nameAr: 'الوادي', region: 'Sud', taxCenter: 'CDI El Oued / CPI Guemar', mainSectorsFr: '1er Producteur national de Pommes de Terre & Dattes', mainSectorsAr: 'الرائد الوطني في إنتاج البطاطا والتمور، التجارة', dossiersCount: 320 },
  { code: '40', nameFr: 'Khenchela', nameAr: 'خنشلة', region: 'Est', taxCenter: 'CDI Khenchela / CPI Chechar', mainSectorsFr: 'Arboriculture (Pommes), Bois & Liège, Forêts', mainSectorsAr: 'زراعة التفاح، الخشب والفلين، الغابات', dossiersCount: 92 },
  { code: '41', nameFr: 'Souk Ahras', nameAr: 'سوق أهراس', region: 'Est', taxCenter: 'CDI Souk Ahras / CPI Sedrata', mainSectorsFr: 'Bassin Laitier, Forêts, Agro-pastoral, Frontière', mainSectorsAr: 'حوض إنتاج الحليب، الغابات، الفلاحة الحدودية', dossiersCount: 105 },
  { code: '42', nameFr: 'Tipaza', nameAr: 'تيبازة', region: 'Nord', taxCenter: 'CDI Tipaza / CPI Koléa', mainSectorsFr: 'Port commercial Centre Cherchell, Pêche, Tourisme', mainSectorsAr: 'ميناء شرشال الجديد، الصيد البحري، السياحة والآثار', dossiersCount: 260 },
  { code: '43', nameFr: 'Mila', nameAr: 'ميلة', region: 'Est', taxCenter: 'CDI Mila / CPI Chelghoum Laïd', mainSectorsFr: 'Céréaliculture, Barrage Beni Haroun, Commerce', mainSectorsAr: 'زراعة الحبوب، سد بني هارون، التجارة والخدمات', dossiersCount: 170 },
  { code: '44', nameFr: 'Aïn Defla', nameAr: 'عين الدفلى', region: 'Nord', taxCenter: 'CDI Aïn Defla / CPI Khemis Miliana', mainSectorsFr: 'Grenier maraîcher (Pommes de terre, Pommes), Agro', mainSectorsAr: 'خزان الفلاحة الوطنية (البطاطا والخضار)، الصناعات التحويلية', dossiersCount: 215 },
  { code: '45', nameFr: 'Naâma', nameAr: 'النعامة', region: 'Hauts Plateaux', taxCenter: 'CDI Naâma / CPI Mecheria', mainSectorsFr: 'Élevage ovin, Énergie solaire, Commerce trans-sud', mainSectorsAr: 'تربية الماشية، الطاقة الشمسية، تجارة الجنوب', dossiersCount: 75 },
  { code: '46', nameFr: 'Aïn Témouchent', nameAr: 'عين تموشنت', region: 'Ouest', taxCenter: 'CDI Aïn Témouchent / CPI Béni Saf', mainSectorsFr: 'Port de pêche de Béni Saf, Viticulture, Tourisme', mainSectorsAr: 'ميناء الصيد بني صاف، الكروم، السياحة الساحلية', dossiersCount: 160 },
  { code: '47', nameFr: 'Ghardaïa', nameAr: 'غرداية', region: 'Sud', taxCenter: 'CDI Ghardaïa / CPI Guerrara', mainSectorsFr: 'Tissage & Artisanat M\'zab, Commerce national, Agro', mainSectorsAr: 'النسيج والصناعات التقليدية، التجارة الوطنية، الفلاحة', dossiersCount: 310 },
  { code: '48', nameFr: 'Relizane', nameAr: 'غليزان', region: 'Ouest', taxCenter: 'CDI Relizane / CPI Oued Rhiou', mainSectorsFr: 'Méga-complexe Textile Tayal, Céréales, Agroalimentaire', mainSectorsAr: 'مركب النسيج طايال، الحبوب، الصناعات الغذائية', dossiersCount: 175 },
  { code: '49', nameFr: 'Timimoun', nameAr: 'تيميمون', region: 'Sud', taxCenter: 'CPI Timimoun (Rattaché CDI Adrar)', mainSectorsFr: 'Tourisme oasien rouge, Agriculture en pivot, Gaz', mainSectorsAr: 'السياحة الواحاتية، الزراعة المحورية، استكشاف الغاز', dossiersCount: 54 },
  { code: '50', nameFr: 'Bordj Badji Mokhtar', nameAr: 'برج باجي مختار', region: 'Sud', taxCenter: 'Inspection des Impôts BBM', mainSectorsFr: 'Échanges commerciaux transfrontaliers avec le Mali', mainSectorsAr: 'التبادل التجاري والمقايضة مع دولة مالي', dossiersCount: 38 },
  { code: '51', nameFr: 'Ouled Djellal', nameAr: 'أولاد جلال', region: 'Sud', taxCenter: 'CPI Ouled Djellal (Rattaché CDI Biskra)', mainSectorsFr: 'Élevage ovin d\'excellence (Race pure), Dattes', mainSectorsAr: 'السلالة النقية للكباش، إنتاج وتصدير التمور', dossiersCount: 88 },
  { code: '52', nameFr: 'Béni Abbès', nameAr: 'بني عباس', region: 'Sud', taxCenter: 'CPI Béni Abbès (Rattaché CDI Béchar)', mainSectorsFr: 'Tourisme Vallée de la Saoura, Oasis & Dattes', mainSectorsAr: 'سياحة وادي الساورة، الواحات والفلاحة', dossiersCount: 42 },
  { code: '53', nameFr: 'In Salah', nameAr: 'عين صالح', region: 'Sud', taxCenter: 'CPI In Salah (Rattaché CDI Tamanrasset)', mainSectorsFr: 'Pôle gazier saharien, Énergie thermique & solaire', mainSectorsAr: 'حقول الغاز الصحراوي، الطاقة الشمسية والحرارية', dossiersCount: 68 },
  { code: '54', nameFr: 'In Guezzam', nameAr: 'عين قزام', region: 'Sud', taxCenter: 'Inspection des Impôts In Guezzam', mainSectorsFr: 'Zone de libre-échange & commerce frontalier avec le Niger', mainSectorsAr: 'منطقة التبادل الحر والتجارة مع دولة النيجر', dossiersCount: 35 },
  { code: '55', nameFr: 'Touggourt', nameAr: 'تقرت', region: 'Sud', taxCenter: 'CDI Touggourt / CPI Temacine', mainSectorsFr: 'Pétrole & Forage, Dattes de renommée, Agroalimentaire', mainSectorsAr: 'استخراج البترول والحفر، التمور، الصناعات الغذائية', dossiersCount: 190 },
  { code: '56', nameFr: 'Djanet', nameAr: 'جانت', region: 'Sud', taxCenter: 'CPI Djanet (Rattaché CDI Illizi)', mainSectorsFr: 'Parc National du Tassili n\'Ajjer, Écotourisme mondial', mainSectorsAr: 'الحظيرة الوطنية طاسيلي ناجر، السياحة الصحراوية العالمية', dossiersCount: 45 },
  { code: '57', nameFr: 'El M\'Ghair', nameAr: 'المغير', region: 'Sud', taxCenter: 'CPI El M\'Ghair (Rattaché CDI Biskra)', mainSectorsFr: 'Cultures maraîchères sous serres, Dattes Deglet Nour', mainSectorsAr: 'البيوت البلاستيكية، زراعة وتوضيب التمور', dossiersCount: 80 },
  { code: '58', nameFr: 'El Meniaa', nameAr: 'المنيعة', region: 'Sud', taxCenter: 'CPI El Meniaa (Rattaché CDI Ghardaïa)', mainSectorsFr: 'Pôle agricole d\'excellence (Nappe albienne, Céréales)', mainSectorsAr: 'القطب الفلاحي الاستراتيجي، المياه العذبة، زراعة القمح والذرة', dossiersCount: 95 }
];


export const MarketingLanding = React.memo(function MarketingLanding({
  onGoToLogin,
  onGoToSignup,
  onStartDemo,
  isEmbeddedInApp = false,
  onSetTab
}: MarketingLandingProps) {
  const { lang, setLang } = useI18n();
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const { user } = useAuth();
  const isLoggedIn = Boolean(user || isEmbeddedInApp);

  const handleGoToDashboard = () => {
    if (onSetTab) {
      onSetTab('DASHBOARD');
    } else if (onGoToLogin) {
      onGoToLogin();
    }
  };

  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const langMenuRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setIsLangMenuOpen(false);
      }
    };
    if (isLangMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isLangMenuOpen]);

  // 3D Mockup State
  const [mockup3DMode, setMockup3DMode] = useState<Mockup3DMode>('ISOMETRIC_RIGHT');
  const [mockupViewTab, setMockupViewTab] = useState<MockupViewTab>('DASHBOARD');
  const [isHovering3D, setIsHovering3D] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Interactive Live Invoice Simulator State (Timbre Fiscal 1%)
  const [invoiceAmountHT, setInvoiceAmountHT] = useState<number>(240000);
  const [invoicePaymentMethod, setInvoicePaymentMethod] = useState<'CASH' | 'BANK'>('CASH');
  const [invoiceTvaRate, setInvoiceTvaRate] = useState<number>(19);

  // Calculated Invoice Values
  const invoiceTVA = (invoiceAmountHT * invoiceTvaRate) / 100;
  const invoiceBaseTimbre = invoiceAmountHT + invoiceTVA;
  const invoiceTimbre = invoicePaymentMethod === 'CASH'
    ? Math.min(10000, Math.max(100, Math.round(invoiceBaseTimbre * 0.01)))
    : 0;
  const invoiceTotalTTC = invoiceBaseTimbre + invoiceTimbre;

  // Interactive G50 Tax Simulator State
  const [g50Turnover, setG50Turnover] = useState<number>(1500000);
  const [g50Regime, setG50Regime] = useState<'REEL' | 'IFU'>('REEL');
  const g50Tva19 = (g50Turnover * 0.8 * 0.19);
  const g50Tva9 = (g50Turnover * 0.2 * 0.09);
  const g50TotalTva = g50Tva19 + g50Tva9;
  const g50DeductibleTva = g50TotalTva * 0.45;
  const g50NetTvaToPay = Math.max(0, g50TotalTva - g50DeductibleTva);
  const g50Ifu5 = (g50Turnover * 0.05);

  // ROI & Plans State
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('YEARLY');
  const [roiCompaniesCount, setRoiCompaniesCount] = useState<number>(3);
  const [roiInvoicesCount, setRoiInvoicesCount] = useState<number>(120);

  // Algerian 58 Wilayas Explorer State
  const [selectedWilayaCode, setSelectedWilayaCode] = useState<string>('16');
  const [wilayaSearchQuery, setWilayaSearchQuery] = useState<string>('');
  const [wilayaRegionFilter, setWilayaRegionFilter] = useState<'ALL' | 'Nord' | 'Est' | 'Ouest' | 'Sud' | 'Hauts Plateaux'>('ALL');

  // FAQ Accordion State
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  // Mouse move handler for realistic 3D tilt
  const handleMouseMove3D = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1 to 1
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2; // -1 to 1
    setMousePos({ x, y });
  };

  // Get dynamic transform based on mode and mouse tilt
  const get3DTransformStyle = () => {
    const tiltFactorX = isHovering3D ? -mousePos.y * 8 : 0;
    const tiltFactorY = isHovering3D ? mousePos.x * 8 : 0;

    switch (mockup3DMode) {
      case 'ISOMETRIC_RIGHT':
        return {
          transform: `perspective(1200px) rotateX(${16 + tiltFactorX}deg) rotateY(${-18 + tiltFactorY}deg) rotateZ(3deg) scale3d(0.95, 0.95, 0.95)`,
          transformStyle: 'preserve-3d' as const,
          transition: isHovering3D ? 'transform 0.1s ease-out' : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)'
        };
      case 'ISOMETRIC_LEFT':
        return {
          transform: `perspective(1200px) rotateX(${16 + tiltFactorX}deg) rotateY(${18 + tiltFactorY}deg) rotateZ(-3deg) scale3d(0.95, 0.95, 0.95)`,
          transformStyle: 'preserve-3d' as const,
          transition: isHovering3D ? 'transform 0.1s ease-out' : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)'
        };
      case 'FRONTAL_STUDIO':
        return {
          transform: `perspective(1200px) rotateX(${4 + tiltFactorX}deg) rotateY(${tiltFactorY}deg) scale3d(0.98, 0.98, 0.98)`,
          transformStyle: 'preserve-3d' as const,
          transition: isHovering3D ? 'transform 0.1s ease-out' : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)'
        };
      case 'EXPLODED_LAYERS':
        return {
          transform: `perspective(1200px) rotateX(${22 + tiltFactorX}deg) rotateY(${-26 + tiltFactorY}deg) rotateZ(6deg) scale3d(0.92, 0.92, 0.92)`,
          transformStyle: 'preserve-3d' as const,
          transition: isHovering3D ? 'transform 0.1s ease-out' : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)'
        };
    }
  };

  // Format currency in Algerian Dinars
  const formatDZD = (val: number) => {
    return new Intl.NumberFormat('fr-DZ', { maximumFractionDigits: 0 }).format(val) + ' DZD';
  };

  return (
    <div
      dir={dir}
      className="min-h-screen bg-slate-50 text-slate-900 selection:bg-emerald-600 selection:text-white font-sans antialiased overflow-x-hidden"
    >
      {/* Top Ambient Glow Gradient */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] bg-gradient-to-b from-emerald-500/10 via-emerald-500/5 to-transparent blur-3xl pointer-events-none -z-10" />

      {/* ─────────────────────────────────────────────────────────────
          1. HEADER / NAVIGATION BAR
      ───────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 border-b border-slate-200/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center p-1 overflow-hidden">
              <img src="/pwa-logo.svg" alt="Logo SCF" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight text-slate-900">ComptaSCF</span>
                <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Algérie 2026
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">Système Comptable Financier & Fiscalité DGI</p>
            </div>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-semibold text-slate-600">
            <a href="#mockup-3d" className="hover:text-emerald-700 transition">
              {lang === 'ar' ? 'العرض 3D' : 'Aperçu 3D'}
            </a>
            <a href="#empreinte-algerienne" className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 hover:bg-emerald-100 transition font-bold">
              <span className="text-sm">🇩🇿</span>
              <span>{lang === 'ar' ? 'الهوية الجزائرية (58 ولاية)' : 'Empreinte Algérienne (58 Wilayas)'}</span>
            </a>
            <a href="#features" className="hover:text-emerald-700 transition">
              {lang === 'ar' ? 'الميزات' : 'Fonctionnalités'}
            </a>
            <a href="#pricing" className="hover:text-emerald-700 transition">
              {lang === 'ar' ? 'الأسعار والخطط' : 'Tarifs & Abonnements'}
            </a>
            <a href="#compliance" className="hover:text-emerald-700 transition">
              {lang === 'ar' ? 'المطابقة الجبائية' : 'Conformité SCF'}
            </a>
            <a href="#faq" className="hover:text-emerald-700 transition">
              {lang === 'ar' ? 'الأسئلة الشائعة' : 'FAQ'}
            </a>
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-3">
            {/* Language Switch Dropdown */}
            <div className="relative" ref={langMenuRef}>
              <button
                type="button"
                onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                className={`p-2 rounded-xl border transition flex items-center justify-center cursor-pointer shadow-sm active:scale-95 ${
                  isLangMenuOpen
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-white text-slate-700 hover:text-emerald-700 hover:bg-slate-50'
                }`}
                title={lang === 'fr' ? 'Changer de langue (Français)' : 'تغيير اللغة (العربية)'}
                aria-label="Changer de langue / تغيير اللغة"
                aria-expanded={isLangMenuOpen}
              >
                <Globe className={`w-4 h-4 text-emerald-600 transition-transform duration-300 ${isLangMenuOpen ? 'rotate-45' : 'hover:rotate-12'}`} />
              </button>

              {isLangMenuOpen && (
                <div
                  className={`absolute top-full mt-2 z-50 w-56 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-2xl p-1.5 transition-all animate-in fade-in zoom-in-95 duration-150 ${
                    lang === 'ar' ? 'left-0' : 'right-0'
                  }`}
                >
                  <div className="px-3 py-1.5 border-b border-slate-100 mb-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      {lang === 'ar' ? 'اختر لغة الواجهة' : 'Sélectionner la langue'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setLang('fr');
                      setIsLangMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                      lang === 'fr'
                        ? 'bg-emerald-50 text-emerald-900 font-bold'
                        : 'text-slate-700 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl leading-none">🇫🇷</span>
                      <div>
                        <div className="text-xs leading-tight">Français</div>
                        <div className="text-[10px] text-slate-400 font-normal">Français (SCF Algérie)</div>
                      </div>
                    </div>
                    {lang === 'fr' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLang('ar');
                      setIsLangMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition cursor-pointer mt-0.5 ${
                      lang === 'ar'
                        ? 'bg-emerald-50 text-emerald-900 font-bold'
                        : 'text-slate-700 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl leading-none">🇩🇿</span>
                      <div>
                        <div className="text-xs leading-tight">العربية</div>
                        <div className="text-[10px] text-slate-400 font-normal">اللغة العربية (الجزائر)</div>
                      </div>
                    </div>
                    {lang === 'ar' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </button>
                </div>
              )}
            </div>

            {isLoggedIn ? (
              <button
                onClick={handleGoToDashboard}
                className="px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-600/20 hover:shadow-lg transition flex items-center gap-2 cursor-pointer active:scale-95 border border-emerald-500"
                title={lang === 'ar' ? 'الذهاب إلى لوحة التحكم' : 'Accéder au Tableau de Bord'}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>{lang === 'ar' ? 'الذهاب إلى لوحة التحكم' : 'Accéder au Tableau de Bord'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <>
                <button
                  onClick={onGoToLogin}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-bold text-slate-700 hover:text-emerald-700 hover:bg-slate-100 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{lang === 'ar' ? 'تسجيل الدخول' : 'Connexion'}</span>
                </button>

                <button
                  onClick={onStartDemo}
                  className="hidden sm:inline-flex px-3.5 py-2 text-sm font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition items-center gap-1.5 cursor-pointer"
                  title="Accès démo complet instantané sans inscription"
                >
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span>{lang === 'ar' ? 'تجربة فورية' : 'Démo 1-Clic'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────
          2. HERO SECTION WITH VALUE PROPOSITION
      ───────────────────────────────────────────────────────────── */}
      <section className="relative pt-12 pb-16 md:pt-20 md:pb-28 overflow-hidden bg-slate-50/50">
        {/* Animated Background with very clear green */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-100/40 via-teal-50/40 to-white/60 z-0 pointer-events-none" />
        
        {/* Floating Animated Orbs */}
        <div className="absolute top-[-10%] left-1/4 w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] bg-emerald-400/25 rounded-full blur-[100px] sm:blur-[120px] animate-pulse mix-blend-multiply pointer-events-none z-0" style={{ animationDuration: '4s' }} />
        <div className="absolute bottom-[-10%] right-1/4 w-[450px] sm:w-[700px] h-[450px] sm:h-[700px] bg-teal-300/25 rounded-full blur-[100px] sm:blur-[140px] animate-pulse mix-blend-multiply pointer-events-none z-0" style={{ animationDuration: '6s', animationDelay: '1s' }} />

        {/* Modern Fluid Makam Echahid Background Art */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <MakamEchahidFluidBackdrop className="opacity-100 scale-105 transform-gpu" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Glassmorphism Container */}
          <div className="relative backdrop-blur-xl bg-white/10 border border-white/40 shadow-[0_8px_32px_rgba(16,185,129,0.15)] rounded-[2.5rem] p-8 sm:p-12 md:p-16 text-center overflow-hidden mx-auto">
            {/* Inner Glass Highlights */}
            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-white/50 to-transparent" />
            <div className="absolute -inset-x-8 -inset-y-6 bg-gradient-to-b from-white/20 to-transparent blur-2xl pointer-events-none -z-10" />

            {/* Eyebrow Pill */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/20 border border-emerald-200/50 text-emerald-900 text-xs sm:text-sm font-bold mb-6 shadow-sm backdrop-blur-md"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>
                {lang === 'ar'
                  ? '🇩🇿 المنصة السحابية الأولى للمحاسبة والجبائية المتوافقة مع النظام المحاسبي المالي SCF'
                  : '🇩🇿 La Plateforme Cloud Dédiée à la Comptabilité SCF & Fiscalité Algérienne'}
              </span>
            </motion.div>

            {/* Main Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 max-w-4xl mx-auto leading-tight relative"
            >
              {lang === 'ar' ? (
                <span className="inline-block relative">
                  <span className="text-slate-900 drop-shadow-sm">المحاسبة والجبائية الجزائرية </span>
                  <span className="relative inline-flex items-center gap-2 px-3.5 py-1 sm:px-5 sm:py-1.5 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-emerald-50/40 via-white/40 to-teal-50/40 border border-emerald-300/50 shadow-[0_0_30px_rgba(16,185,129,0.2)] backdrop-blur-md align-baseline my-1">
                    <span className="absolute inset-0 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-emerald-400/10 via-teal-300/20 to-emerald-400/10 opacity-80 animate-pulse pointer-events-none" />
                    <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-500 sparkle-animated shrink-0" />
                    <span className="relative text-clear-green-gradient font-black">
                      بكل بساطة ودقة
                    </span>
                  </span>
                </span>
              ) : (
                <span className="inline-block relative">
                  <span className="text-slate-900 drop-shadow-sm">La Comptabilité & Fiscalité Algérienne </span>
                  <span className="relative inline-flex items-center gap-2 px-3.5 py-1 sm:px-5 sm:py-1.5 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-emerald-50/40 via-white/40 to-teal-50/40 border border-emerald-300/50 shadow-[0_0_35px_rgba(16,185,129,0.2)] backdrop-blur-md align-baseline my-1">
                    <span className="absolute inset-0 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-emerald-400/10 via-teal-300/20 to-emerald-400/10 opacity-80 animate-pulse pointer-events-none" />
                    
                    <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-500 sparkle-animated shrink-0" />
                    <span className="relative text-clear-green-gradient font-black tracking-tight drop-shadow-[0_0_16px_rgba(16,185,129,0.2)]">
                      réinventée pour le Cloud
                    </span>

                    <svg className="absolute -bottom-2 left-4 right-4 w-[calc(100%-2rem)] h-2 text-emerald-500 overflow-visible" viewBox="0 0 100 8" fill="none" preserveAspectRatio="none">
                      <path d="M0,4 Q50,9 100,4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="opacity-90" />
                    </svg>
                  </span>
                </span>
              )}
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-5 text-base sm:text-xl text-slate-700 font-medium max-w-3xl mx-auto leading-relaxed drop-shadow-sm"
            >
              {lang === 'ar'
                ? 'توليد تلقائي لتصريحات G50 و G12، فواتير إلكترونية مع حساب رسم الطابع الجبائي 1%، ميزانيات SCF، دفتر الأستاذ وتصدير FEC متوافق 100% مع إدارة الضرائب DGI.'
                : 'Générez vos déclarations G50 & IFU G12, automatisez vos factures avec droit de timbre fiscal (1%), produisez vos Bilans SCF, Grands Livres et exports FEC conformes à la DGI en quelques clics.'}
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto relative z-20"
            >
              {isLoggedIn ? (
                <>
                  <button
                    onClick={handleGoToDashboard}
                    className="w-full sm:w-auto px-7 py-4 text-base font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-2xl shadow-xl shadow-emerald-600/25 hover:shadow-2xl transition flex items-center justify-center gap-2.5 cursor-pointer active:scale-95 border border-emerald-500"
                  >
                    <LayoutDashboard className="w-5 h-5" />
                    <span>{lang === 'ar' ? 'الذهاب إلى لوحة التحكم' : 'Accéder au Tableau de Bord'}</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>

                  <a
                    href="#mockup-3d"
                    className="w-full sm:w-auto px-6 py-4 text-base font-bold text-emerald-900 bg-white/30 hover:bg-white/50 border border-white/40 hover:border-emerald-200/60 rounded-2xl shadow-sm hover:shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-95 backdrop-blur-lg"
                  >
                    <Play className="w-4 h-4 text-emerald-600 fill-emerald-600" />
                    <span>{lang === 'ar' ? 'استكشف الميزات 3D' : 'Aperçu 3D Interactif'}</span>
                  </a>
                </>
              ) : (
                <>
                  <button
                    onClick={() => onGoToSignup()}
                    className="w-full sm:w-auto px-7 py-4 text-base font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-2xl shadow-xl shadow-emerald-600/25 hover:shadow-2xl transition flex items-center justify-center gap-2.5 cursor-pointer active:scale-95 border border-emerald-500"
                  >
                    <span>{lang === 'ar' ? 'ابدأ تجربة مجانية (14 يوماً)' : 'Démarrer l\'Essai Gratuit 14 Jours'}</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>

                  <button
                    onClick={onStartDemo}
                    className="w-full sm:w-auto px-6 py-4 text-base font-bold text-emerald-900 bg-white/30 hover:bg-white/50 border border-white/40 hover:border-emerald-200/60 rounded-2xl shadow-sm hover:shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-95 backdrop-blur-lg"
                  >
                    <Play className="w-4 h-4 text-emerald-600 fill-emerald-600" />
                    <span>{lang === 'ar' ? 'استكشف النسخة التجريبية' : 'Tester la Démo Interactive'}</span>
                  </button>
                </>
              )}
            </motion.div>

            {/* Social Proof & Guarantees Badges */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs sm:text-sm font-bold text-slate-700">
              <div className="flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded-xl border border-white/30 shadow-sm backdrop-blur-md">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'ar' ? 'متوافق مع قانون SCF 07-11' : 'Conforme Loi SCF 07-11'}</span>
              </div>
              <div className="flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded-xl border border-white/30 shadow-sm backdrop-blur-md">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'ar' ? 'دفع عبر CIB و الذهبية (Chargily)' : 'Paiement CIB & Edahabia (Chargily)'}</span>
              </div>
              <div className="flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded-xl border border-white/30 shadow-sm backdrop-blur-md">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'ar' ? 'تحويل بريدي موب و CCP' : 'Virement BaridiMob & CCP'}</span>
              </div>
              <div className="flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded-xl border border-white/30 shadow-sm backdrop-blur-md">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'ar' ? 'تعدد الشركات والملفات' : 'Multi-Sociétés & Multi-Exercices'}</span>
              </div>
              <div className="flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded-xl border border-white/30 shadow-sm backdrop-blur-md">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'ar' ? 'نسخ احتياطي سحابي مشفر' : 'Sauvegarde Cloud Sécurisée'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. INTERACTIVE 3D APP MOCKUP SHOWCASE (LIGHT THEME)
      ───────────────────────────────────────────────────────────── */}
      <section id="mockup-3d" className="relative py-12 md:py-20 bg-gradient-to-b from-slate-50 via-emerald-50/30 to-slate-100/80 text-slate-900 overflow-hidden border-b border-slate-200/80">
        {/* Ambient 3D Spotlight */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto mb-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300/80 text-xs font-bold uppercase tracking-wider mb-3 shadow-xs">
              <BoxIcon className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'معاينة ثلاثية الأبعاد تفاعلية' : 'Espace de Travail 3D Interactif'}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              {lang === 'ar'
                ? 'جرب واجهة المحاسبة الجزائرية مباشرة'
                : 'Interagissez en Direct avec les Modules Métier'}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600">
              {lang === 'ar'
                ? 'غير زاوية الرؤية 3D، وبدل بين الوحدات (الفواتير، تصريح G50، لوحة القيادة والميزانية) لمشاهدة الحسابات الفورية.'
                : 'Changez l\'angle de vue 3D et basculez entre les modules (Facturation, G50, Tableau de bord, Bilan) pour tester les calculs automatiques.'}
            </p>
          </div>

          {/* 3D Perspective Controls & View Switcher Bar */}
          <div className="flex flex-col lg:flex-row items-center justify-between gap-4 mb-8 bg-white/95 p-3 rounded-2xl border border-slate-200 shadow-sm backdrop-blur-md">
            {/* View Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 w-full lg:w-auto">
              <button
                onClick={() => setMockupViewTab('DASHBOARD')}
                className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  mockupViewTab === 'DASHBOARD'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>{lang === 'ar' ? 'لوحة القيادة' : '1. Tableau de Bord'}</span>
              </button>

              <button
                onClick={() => setMockupViewTab('INVOICE_STAMP')}
                className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  mockupViewTab === 'INVOICE_STAMP'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Receipt className="w-4 h-4" />
                <span>{lang === 'ar' ? 'الفواتير ورسم الطابع (1%)' : '2. Facture & Timbre (1%)'}</span>
              </button>

              <button
                onClick={() => setMockupViewTab('G50_TAX')}
                className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  mockupViewTab === 'G50_TAX'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Scale className="w-4 h-4" />
                <span>{lang === 'ar' ? 'تصريح G50 / G12' : '3. Déclaration G50 / G12'}</span>
              </button>

              <button
                onClick={() => setMockupViewTab('BILAN_TCR')}
                className={`flex-1 sm:flex-initial px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  mockupViewTab === 'BILAN_TCR'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Award className="w-4 h-4" />
                <span>{lang === 'ar' ? 'الميزانية وحساب النتائج' : '4. Bilan & TCR'}</span>
              </button>

              <button
                onClick={() => setMockupViewTab('ALGERIAN_IDENTITY')}
                className={`flex-1 sm:flex-initial px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  mockupViewTab === 'ALGERIAN_IDENTITY'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                <span className="text-sm">🇩🇿</span>
                <span>{lang === 'ar' ? '5. الهوية والـ 58 ولاية' : '5. Empreinte Algérienne (58W)'}</span>
              </button>
            </div>

            {/* 3D Camera Modes */}
            <div className="flex items-center gap-1.5 w-full lg:w-auto justify-end">
              <span className="text-xs text-slate-500 font-semibold hidden sm:inline mr-2">
                {lang === 'ar' ? 'زاوية العرض :' : 'Perspective 3D :'}
              </span>
              <button
                onClick={() => setMockup3DMode('ISOMETRIC_RIGHT')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mockup3DMode === 'ISOMETRIC_RIGHT' ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
                title="Perspective isométrique droite"
              >
                Iso Droite
              </button>
              <button
                onClick={() => setMockup3DMode('ISOMETRIC_LEFT')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mockup3DMode === 'ISOMETRIC_LEFT' ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
                title="Perspective isométrique gauche"
              >
                Iso Gauche
              </button>
              <button
                onClick={() => setMockup3DMode('FRONTAL_STUDIO')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mockup3DMode === 'FRONTAL_STUDIO' ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
                title="Vue de face type studio"
              >
                Face Studio
              </button>
              <button
                onClick={() => setMockup3DMode('EXPLODED_LAYERS')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mockup3DMode === 'EXPLODED_LAYERS' ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
                title="Couches séparées dans l'espace 3D"
              >
                Couches 3D
              </button>
            </div>
          </div>

          {/* 3D Interactive Stage Canvas */}
          <div
            className="relative w-full py-8 sm:py-12 flex items-center justify-center"
            style={{ perspective: '1400px' }}
            onMouseMove={handleMouseMove3D}
            onMouseEnter={() => setIsHovering3D(true)}
            onMouseLeave={() => {
              setIsHovering3D(false);
              setMousePos({ x: 0, y: 0 });
            }}
          >
            {/* Floating 3D Holographic Badges */}
            <div
              className="absolute -top-4 left-4 sm:left-12 z-30 pointer-events-none hidden md:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-xl backdrop-blur-xl animate-bounce"
              style={{ animationDuration: '4s' }}
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Conforme SCF Loi 07-11</span>
            </div>

            <div
              className="absolute -bottom-4 right-4 sm:right-12 z-30 pointer-events-none hidden md:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 border border-slate-200 text-slate-800 text-xs font-bold shadow-xl backdrop-blur-xl animate-bounce"
              style={{ animationDuration: '5s' }}
            >
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Timbre 1% Min 100 / Max 10.000 DZD</span>
            </div>

            {/* 3D Browser / OS Chassis Container (LIGHT THEME) */}
            <div
              style={get3DTransformStyle()}
              className="w-full max-w-5xl rounded-3xl bg-white border border-slate-200/90 shadow-[0_30px_90px_-15px_rgba(15,23,42,0.18),0_0_40px_rgba(16,185,129,0.1)] overflow-hidden"
            >
              {/* Window Title Bar */}
              <div className="bg-slate-100/90 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-400" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-emerald-400" />
                </div>
                {/* Browser Address Bar */}
                <div className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-600 font-mono w-64 sm:w-96 justify-center shadow-xs">
                  <Lock className="w-3 h-3 text-emerald-600" />
                  <span className="truncate">https://app.comptascf.dz/{mockupViewTab.toLowerCase()}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold text-slate-600 px-2 py-0.5 rounded bg-slate-200/80 border border-slate-300/60">
                    Exercice 2026
                  </span>
                </div>
              </div>

              {/* Window Main App Body (LIGHT THEME) */}
              <div className="p-4 sm:p-6 bg-white text-slate-900 min-h-[480px]">
                {/* TAB 1: DASHBOARD VIEW */}
                {mockupViewTab === 'DASHBOARD' && (
                  <div className="space-y-6">
                    {/* Header info */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                      <div>
                        <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                          <span>SARL Boumerdes Distribution & Import</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold">
                            Régime Réel
                          </span>
                        </h3>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">
                          NIF : 001616098765432 • NIS : 198016010012345 • RC : 16/00-1234567B16
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {isLoggedIn ? (
                          <button
                            onClick={handleGoToDashboard}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                          >
                            <LayoutDashboard className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'الذهاب إلى لوحة التحكم' : 'Accéder au Tableau de Bord'}</span>
                          </button>
                        ) : (
                          <button
                            onClick={onStartDemo}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                          >
                            <Play className="w-3.5 h-3.5 fill-white" />
                            <span>Lancer la démo complète</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* KPI Stat Cards Grid */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-emerald-300 transition">
                        <p className="text-xs text-slate-500 font-semibold">Chiffre d'Affaires HT (Cl. 70)</p>
                        <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-1 font-mono">
                          {formatDZD(3840000)}
                        </p>
                        <p className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1 font-medium">
                          <TrendingUp className="w-3 h-3" /> +18.4% vs N-1
                        </p>
                      </div>

                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-rose-300 transition">
                        <p className="text-xs text-slate-500 font-semibold">Achats & Charges HT (Cl. 60)</p>
                        <p className="text-xl sm:text-2xl font-black text-rose-600 mt-1 font-mono">
                          {formatDZD(1920000)}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">42 factures fournisseurs</p>
                      </div>

                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition">
                        <p className="text-xs text-slate-500 font-semibold">Résultat Brut Estimé</p>
                        <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1 font-mono">
                          {formatDZD(1920000)}
                        </p>
                        <p className="text-[11px] text-emerald-700 mt-1 font-medium">Marge brute 50.0%</p>
                      </div>

                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-sky-300 transition">
                        <p className="text-xs text-slate-500 font-semibold">Trésorerie Banques (512)</p>
                        <p className="text-xl sm:text-2xl font-black text-sky-700 mt-1 font-mono">
                          {formatDZD(5412500)}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">Solde BEA + BNA + Caisse</p>
                      </div>
                    </div>

                    {/* Interactive Monthly Flow Bar */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-slate-700">Évolution Mensuelle Ventes vs Achats (Exercice en cours)</span>
                        <span className="text-xs text-emerald-700 font-mono font-bold">Équilibre SCF : 100% OK</span>
                      </div>
                      <div className="h-4 w-full bg-slate-200 rounded-full overflow-hidden flex">
                        <div style={{ width: '66%' }} className="bg-emerald-500 h-full" title="Ventes Cl. 70" />
                        <div style={{ width: '34%' }} className="bg-rose-400 h-full" title="Achats Cl. 60" />
                      </div>
                      <div className="flex items-center justify-between mt-2 text-[11px] text-slate-500 font-medium">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Ventes HT (66%)
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Achats & Charges HT (34%)
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: INVOICE & STAMP DUTY SIMULATOR */}
                {mockupViewTab === 'INVOICE_STAMP' && (
                  <div className="space-y-5">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                          <span>Simulateur Facture & Droit de Timbre Algérien</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold">
                            Art. 138 Code du Timbre
                          </span>
                        </h4>
                        <p className="text-xs text-slate-500">
                          Modifiez les valeurs ci-dessous pour tester le calcul automatique du droit de timbre fiscal (1% en espèces).
                        </p>
                      </div>
                    </div>

                    {/* Interactive Input Form in Mockup */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                      <div>
                        <label className="text-xs text-slate-600 font-bold block mb-1.5">Montant Vente HT (DZD)</label>
                        <input
                          type="number"
                          step="10000"
                          value={invoiceAmountHT}
                          onChange={(e) => setInvoiceAmountHT(Math.max(0, Number(e.target.value)))}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none shadow-xs"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-slate-600 font-bold block mb-1.5">Mode de Règlement</label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInvoicePaymentMethod('CASH')}
                            className={`py-2 text-xs font-bold rounded-lg border transition cursor-pointer ${
                              invoicePaymentMethod === 'CASH'
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            Espèces (1% Timbre)
                          </button>
                          <button
                            type="button"
                            onClick={() => setInvoicePaymentMethod('BANK')}
                            className={`py-2 text-xs font-bold rounded-lg border transition cursor-pointer ${
                              invoicePaymentMethod === 'BANK'
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            Virement / Chèque
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs text-slate-600 font-bold block mb-1.5">Taux TVA</label>
                        <select
                          value={invoiceTvaRate}
                          onChange={(e) => setInvoiceTvaRate(Number(e.target.value))}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none shadow-xs font-semibold"
                        >
                          <option value="19">19% (Taux Normal)</option>
                          <option value="9">9% (Taux Réduit)</option>
                          <option value="0">0% (Exonéré / Export)</option>
                        </select>
                      </div>
                    </div>

                    {/* Live Invoice Preview Box */}
                    <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/90 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="space-y-1 text-xs text-slate-700 w-full sm:w-auto">
                        <div className="flex justify-between sm:justify-start gap-6">
                          <span className="text-slate-500">Total HT :</span>
                          <span className="font-mono font-bold text-slate-900">{formatDZD(invoiceAmountHT)}</span>
                        </div>
                        <div className="flex justify-between sm:justify-start gap-6">
                          <span className="text-slate-500">TVA ({invoiceTvaRate}%) :</span>
                          <span className="font-mono font-bold text-amber-700">{formatDZD(invoiceTVA)}</span>
                        </div>
                        <div className="flex justify-between sm:justify-start gap-6">
                          <span className="text-slate-500">Droit de Timbre (1%) :</span>
                          <span className="font-mono font-bold text-emerald-700">
                            {formatDZD(invoiceTimbre)}{' '}
                            {invoicePaymentMethod === 'CASH' && (
                              <span className="text-[10px] text-slate-500 font-sans">(Min 100 / Max 10.000)</span>
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="text-right w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-emerald-200/60">
                        <p className="text-xs text-slate-600 uppercase font-bold">Total Net TTC à payer</p>
                        <p className="text-2xl sm:text-3xl font-black text-emerald-800 font-mono mt-1">
                          {formatDZD(invoiceTotalTTC)}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-1 font-medium">Génération immédiate écriture journal VENTE (411/700/4457/4458)</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 3: G50 TAX SIMULATOR */}
                {mockupViewTab === 'G50_TAX' && (
                  <div className="space-y-5">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                          <span>Simulateur Fiscal G50 & IFU G12 (DGI Algérie)</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold">
                            Bordereau Officiel DGI
                          </span>
                        </h4>
                        <p className="text-xs text-slate-500">
                          Prévisualisez le montant exact de TVA et taxes à régler à la recette des impôts.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setG50Regime('REEL')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                            g50Regime === 'REEL'
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          Régime Réel (G50)
                        </button>
                        <button
                          type="button"
                          onClick={() => setG50Regime('IFU')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                            g50Regime === 'IFU'
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          Régime IFU (G12)
                        </button>
                      </div>
                    </div>

                    {/* Interactive Turnover Slider */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-600 font-bold">Chiffre d'Affaires du Mois (HT)</span>
                        <span className="text-sm font-mono font-bold text-slate-900">{formatDZD(g50Turnover)}</span>
                      </div>
                      <input
                        type="range"
                        min="200000"
                        max="10000000"
                        step="100000"
                        value={g50Turnover}
                        onChange={(e) => setG50Turnover(Number(e.target.value))}
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                      />
                    </div>

                    {/* Breakdown table */}
                    {g50Regime === 'REEL' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                          <p className="text-xs text-slate-500 font-medium">TVA Collectée (19% & 9%)</p>
                          <p className="text-lg font-bold text-slate-900 font-mono mt-1">{formatDZD(g50TotalTva)}</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                          <p className="text-xs text-slate-500 font-medium">TVA Déductible sur Achats</p>
                          <p className="text-lg font-bold text-rose-600 font-mono mt-1">-{formatDZD(g50DeductibleTva)}</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-emerald-50 border-2 border-emerald-400">
                          <p className="text-xs text-emerald-800 font-bold">Net TVA à décaisser (G50)</p>
                          <p className="text-xl font-black text-emerald-700 font-mono mt-1">{formatDZD(g50NetTvaToPay)}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-emerald-50 border-2 border-emerald-400 flex items-center justify-between">
                        <div>
                          <p className="text-xs text-emerald-900 font-bold">Impôt Forfaitaire Unique (IFU 5% Ventes)</p>
                          <p className="text-xs text-slate-600 mt-0.5">Déclaration annuelle G12 avec acomptes</p>
                        </div>
                        <p className="text-2xl font-black text-emerald-700 font-mono">{formatDZD(g50Ifu5)}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 4: BILAN & TCR */}
                {mockupViewTab === 'BILAN_TCR' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div>
                        <h4 className="text-base font-bold text-slate-900">Bilan Comptable SCF (Actif / Passif)</h4>
                        <p className="text-xs text-slate-500">Structure normalisée conforme à l'arrêté ministériel du SCF</p>
                      </div>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
                        Écart : 0.00 DZD (Parfaitement Équilibré)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Actif */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                        <div className="font-bold text-slate-900 border-b border-slate-200 pb-1.5 flex justify-between">
                          <span>ACTIF (Emplois)</span>
                          <span className="font-mono text-emerald-800 font-bold">{formatDZD(12500000)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Actif non courant (Immobilisations Cl. 2)</span>
                          <span className="font-mono text-slate-900 font-semibold">{formatDZD(4200000)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Stocks et en-cours (Cl. 3)</span>
                          <span className="font-mono text-slate-900 font-semibold">{formatDZD(1850000)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Créances clients & comptes rattachés (Cl. 4)</span>
                          <span className="font-mono text-slate-900 font-semibold">{formatDZD(2150000)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Disponibilités & Trésorerie (Cl. 5)</span>
                          <span className="font-mono text-slate-900 font-semibold">{formatDZD(4300000)}</span>
                        </div>
                      </div>

                      {/* Passif */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                        <div className="font-bold text-slate-900 border-b border-slate-200 pb-1.5 flex justify-between">
                          <span>PASSIF (Ressources)</span>
                          <span className="font-mono text-emerald-800 font-bold">{formatDZD(12500000)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Capitaux propres (Capital social Cl. 101)</span>
                          <span className="font-mono text-slate-900 font-semibold">{formatDZD(5000000)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Résultat net de l'exercice (Bénéfice)</span>
                          <span className="font-mono text-emerald-700 font-bold">{formatDZD(3200000)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Dettes financières (Emprunts Cl. 16)</span>
                          <span className="font-mono text-slate-900 font-semibold">{formatDZD(1500000)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Fournisseurs et dettes fiscales (Cl. 40/44)</span>
                          <span className="font-mono text-slate-900 font-semibold">{formatDZD(2800000)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 5. ALGERIAN IDENTITY & 58 WILAYAS LIVE PREVIEW */}
                {mockupViewTab === 'ALGERIAN_IDENTITY' && (
                  <div className="space-y-4">
                    {/* Header Dossier Algérien */}
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50/60 to-slate-50 border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white border border-emerald-300 flex items-center justify-center text-xl shadow-xs">
                          🇩🇿
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-900">SARL EL-DJAZAIR TRADING & LOGISTICS</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                              Homologué SCF 2026
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            Wilaya : <span className="text-emerald-800 font-bold">{ALGERIAN_WILAYAS.find(w => w.code === selectedWilayaCode)?.code} - {ALGERIAN_WILAYAS.find(w => w.code === selectedWilayaCode)?.nameFr} ({ALGERIAN_WILAYAS.find(w => w.code === selectedWilayaCode)?.nameAr})</span>
                          </p>
                        </div>
                      </div>

                      {/* Quick Wilaya Selector in 3D */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {['16', '31', '25', '19', '30', '06'].map(wCode => (
                          <button
                            key={wCode}
                            onClick={() => setSelectedWilayaCode(wCode)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                              selectedWilayaCode === wCode
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
                            }`}
                          >
                            W.{wCode}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Identifiants Fiscaux Algériens */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">NIF (15 Chiffres)</span>
                        <span className="font-mono text-emerald-700 font-bold text-sm">001616019874523</span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">NIS (Statistique)</span>
                        <span className="font-mono text-slate-900 font-semibold text-sm">160100458921</span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">Registre Commerce (RC)</span>
                        <span className="font-mono text-slate-900 font-semibold text-sm">16/00-0897451B22</span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">Article d'Imposition (AI)</span>
                        <span className="font-mono text-slate-900 font-semibold text-sm">16012458963</span>
                      </div>
                    </div>

                    {/* Grille Détails Fiscaux & Bancaires */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      {/* Fiscalité DGI & Centre des Impôts */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                          <span className="font-bold text-slate-900 flex items-center gap-1.5">
                            <Landmark className="w-4 h-4 text-emerald-600" />
                            <span>Rattachement Fiscal DGI</span>
                          </span>
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                            Actif & Télé-déclaré
                          </span>
                        </div>
                        <div className="space-y-1.5 text-slate-600">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Centre d'Imposition :</span>
                            <span className="font-semibold text-slate-900">{ALGERIAN_WILAYAS.find(w => w.code === selectedWilayaCode)?.taxCenter}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Régime Fiscal :</span>
                            <span className="font-semibold text-emerald-700">Régime Réel (IBS 19% / TVA 19%-9%)</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Dernier G50 :</span>
                            <span className="font-mono text-slate-900 font-medium">G50-M02/2026 (Acquitté)</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Statut TAP :</span>
                            <span className="font-semibold text-slate-900">0% (Loi de Finances 2024-2026)</span>
                          </div>
                        </div>
                      </div>

                      {/* Écosystème Bancaire & BaridiMob */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                          <span className="font-bold text-slate-900 flex items-center gap-1.5">
                            <CreditCard className="w-4 h-4 text-emerald-600" />
                            <span>Paiements & Banques Connectées</span>
                          </span>
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                            SATIM / CIB / CCP
                          </span>
                        </div>
                        <div className="space-y-1.5 text-slate-600">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Banque Principale :</span>
                            <span className="font-semibold text-slate-900">BEA Agence 016 / BNA</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Compte BaridiMob / CCP :</span>
                            <span className="font-mono text-emerald-700 font-bold">007999990012345678 Clé 45</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Rapprochement Bancaire :</span>
                            <span className="font-semibold text-emerald-700">100% Équilibré (Classe 512/514)</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Droit de Timbre Espèces :</span>
                            <span className="font-semibold text-slate-900">1% Plafonné à 10 000 DZD (Art. 138)</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 58 Wilayas Coverage Banner in Mockup */}
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="text-slate-700">
                          Couverture nationale certifiée sur l'ensemble des <strong className="text-slate-900">58 Wilayas d'Algérie</strong> (Adrar à El Meniaa).
                        </span>
                      </div>
                      <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 bg-emerald-600 text-white rounded-lg shadow-xs">
                        100% Algérien
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Quick interactive call to action beneath 3D mockup */}
          <div className="mt-8 text-center">
            <button
              onClick={onStartDemo}
              className="inline-flex items-center gap-3 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-bold shadow-lg shadow-emerald-600/25 transition cursor-pointer text-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>{lang === 'ar' ? 'جرب الآن النسخة الكاملة مباشرة بضغطة زر' : 'Tester la version complète avec toutes les données en 1 clic'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3.5 DEDICATED SECTION: L'EMPREINTE ALGÉRIENNE & LES 58 WILAYAS
      ───────────────────────────────────────────────────────────── */}
      <section id="empreinte-algerienne" className="py-20 bg-slate-900 text-white relative overflow-hidden border-y border-slate-800">
        {/* Modern Fluid Makam Echahid Vector Art Backdrop */}
        <MakamEchahidFluidBackdrop variant="dark" className="opacity-40" />

        {/* Background Islamic / Modern Zellij subtle grid effect */}
        <div className="absolute inset-0 opacity-5 pointer-events-none bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px]" />
        
        {/* Ambient Glows */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-red-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-900/80 via-emerald-800/60 to-emerald-900/80 border border-emerald-500/40 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-4 shadow-lg">
              <span className="text-base">🇩🇿</span>
              <span>{lang === 'ar' ? 'الهوية والجبائية الوطنية الجزائريّة' : 'L\'Empreinte Algérienne & Conformité Nationale'}</span>
            </div>
            
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
              {lang === 'ar' ? (
                <>مصمم 100% وفق <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400">النظام المحاسبي والمالي الجزائري (SCF)</span></>
              ) : (
                <>Bâti sur mesure pour le <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400">Système Comptable Financier (SCF)</span> & les 58 Wilayas</>
              )}
            </h2>

            <p className="mt-4 text-base sm:text-lg text-slate-300">
              {lang === 'ar'
                ? 'لا حلول مستوردة غير متوافقة بعد اليوم. يوفر ComptaSCF دمجاً حقيقياً للقوانين الجبائية الجزائرية، رسم الطابع 1%، تصريح G50، اشتراكات CNAS/CASNOS، والتعامل مع كافة البنوك وبريدي موب عبر 58 ولاية.'
                : 'Fini les logiciels étrangers inadaptés. ComptaSCF intègre nativement la Loi 07-11 (SCF), les règles DGI (G50, IFU G12, TAP 0%, Timbre fiscal Art. 138), les bordereaux sociaux (CNAS, CASNOS, CACOBATPH) et l\'écosystème bancaire d\'Algérie.'}
            </p>
          </div>

          {/* 6 Piliers Réglementaires du Droit Comptable & Fiscal Algérien */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-20">
            {/* 1. SCF & Plan de Comptes */}
            <div className="p-6 rounded-3xl bg-slate-800/90 border border-slate-700 hover:border-emerald-500/60 transition shadow-xl relative group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition">
                <BookOpen className="w-6 h-6" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">Loi 07-11 / SCF</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {lang === 'ar' ? 'مخطط الحسابات الوطني (المرسوم 08-156)' : 'Plan Comptable National SCF (7 Classes)'}
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                {lang === 'ar'
                  ? 'شجرة حسابات مطابقة بدقة للـ SCF (الفئات 1 إلى 7)، مع دعم قيود التسوية، أعباء المعاينة مسبقاً (486/487)، واهتلاكات الأصول الثابتة.'
                  : 'Nomenclature officielle du Conseil National de la Comptabilité (CNC). Classes 1 à 7 préconfigurées, écritures d\'inventaire, amortissements et régularisations.'}
              </p>
            </div>

            {/* 2. Timbre Fiscal & Espèces */}
            <div className="p-6 rounded-3xl bg-slate-800/90 border border-slate-700 hover:border-emerald-500/60 transition shadow-xl relative group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition">
                <Receipt className="w-6 h-6" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">Art. 138 Code du Timbre</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {lang === 'ar' ? 'رسم الطابع الجبائي 1% (المدفوعات نقداً)' : 'Droit de Timbre 1% & Gestion du Numéraire'}
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                {lang === 'ar'
                  ? 'حساب آلي دقيق لرسم الطابع (1%) مع احترام الحدود (100 دج كحد أدنى و 10,000 دج كحد أقصى) مع الإعفاء التلقائي عند الدفع بالشيك أو التحويل.'
                  : 'Calcul automatique du droit de timbre fiscal de 1% sur règlements en espèces (min. 100 DZD, max. 10 000 DZD) et exonération instantanée pour chèques, virements et CIB.'}
              </p>
            </div>

            {/* 3. G50 & IFU G12 */}
            <div className="p-6 rounded-3xl bg-slate-800/90 border border-slate-700 hover:border-emerald-500/60 transition shadow-xl relative group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition">
                <Scale className="w-6 h-6" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">DGI / G50 & IFU</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {lang === 'ar' ? 'التصريح الجبائي الشهري G50 والتصريح السنوي G12' : 'Bordereaux G50 Mensuel & IFU G12'}
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                {lang === 'ar'
                  ? 'توليد فوري لجدول G50 جاهز للإيداع بالقباضة: الرسم على القيمة المضافة (19%/9%)، تسوية الرسم الملغى TAP (0%)، واقتطاعات المصدر للضريبة على الدخل IRG/IBS.'
                  : 'Génération en un clic du bordereau G50 pré-rempli : TVA déductible et collectée, TAP à 0% (Loi de Finances), acomptes provisionnels IBS et retenues IRG salaires.'}
              </p>
            </div>

            {/* 4. Organismes Sociaux */}
            <div className="p-6 rounded-3xl bg-slate-800/90 border border-slate-700 hover:border-emerald-500/60 transition shadow-xl relative group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition">
                <Users className="w-6 h-6" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">CNAS / CASNOS / CACOBATPH</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {lang === 'ar' ? 'الضمان الاجتماعي والأجور والـ BTPH' : 'Paie & Déclarations Sociales Algériennes'}
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                {lang === 'ar'
                  ? 'معالجة كشوف الرواتب وفق السلم الجزائري، اشتراكات CNAS (26% صاحب العمل، 9% الأجير)، تصاريح CASNOS لغير الأجراء، واشتراكات العطل والطقس CACOBATPH (12.21%).'
                  : 'Fiches de paie conformes au droit de travail algérien, grille IRG barème 2024-2026, cotisations CNAS 35% (26% + 9%), CASNOS pour gérants et CACOBATPH secteur BTPH.'}
              </p>
            </div>

            {/* 5. Banques & BaridiMob */}
            <div className="p-6 rounded-3xl bg-slate-800/90 border border-slate-700 hover:border-emerald-500/60 transition shadow-xl relative group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition">
                <CreditCard className="w-6 h-6" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">BaridiMob & Banques DZ</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {lang === 'ar' ? 'بريدي موب، CCP والشبكة البنكية الوطنية' : 'BaridiMob, Algérie Poste & Banques DZ'}
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                {lang === 'ar'
                  ? 'استيراد كشوف الحسابات والمطابقة مع حسابات البريد CCP، بريدي موب، والبنوك الوطنية (BEA, BNA, CPA, BDL, BADR, Al Baraka, SGA) مع أرقام الحسابات البنكية RIP ذات 20 رقماً.'
                  : 'Gestion fluide des relevés bancaires, rapprochement bancaire (comptes 512/514), compatibilité RIP Algérie Poste (BaridiMob) et banques publiques/privées.'}
              </p>
            </div>

            {/* 6. Audit & FEC Homologué */}
            <div className="p-6 rounded-3xl bg-slate-800/90 border border-slate-700 hover:border-emerald-500/60 transition shadow-xl relative group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">Homologation DGI / ONEC</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {lang === 'ar' ? 'ملف القيود المحاسبية FEC وتدقيق الحسابات' : 'Fichier FEC & Audit Liasse Fiscale'}
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                {lang === 'ar'
                  ? 'تصدير رقمي منظم لملف القيود المحاسبية (FEC) مطابق لدفتر الشروط الرسمي ومطلوب من طرف محافظي الحسابات ومفتشي الضرائب.'
                  : 'Export normalisé du Fichier des Écritures Comptables (FEC), journal centralisateur, balance générale et états financiers prêts pour les Commissaires aux Comptes et contrôles fiscaux.'}
              </p>
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────
              INTERACTIVE 58 WILAYAS EXPLORER & TAX CENTERS
          ───────────────────────────────────────────────────────────── */}
          <div className="mb-20 bg-slate-800/60 border border-slate-700/80 rounded-3xl p-6 sm:p-8 backdrop-blur-md">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8 border-b border-slate-700/80 pb-6">
              <div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-xl sm:text-2xl font-bold text-white">
                    {lang === 'ar' ? 'مستكشف الـ 58 ولاية والمراكز الجبائية (CDI / CPI / DGE)' : 'Explorateur National des 58 Wilayas & Centres des Impôts'}
                  </h3>
                </div>
                <p className="text-sm text-slate-400 mt-1">
                  {lang === 'ar'
                    ? 'اختر ولايتك واكتشف مركز الضرائب والقطاعات الاقتصادية الأكثر نشاطاً المدعومة في النظام.'
                    : 'Sélectionnez votre wilaya pour afficher les CDI/CPI correspondants, le tissu économique et les dossiers actifs.'}
                </p>
              </div>

              {/* Search Bar */}
              <div className="w-full md:w-72 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={wilayaSearchQuery}
                  onChange={(e) => setWilayaSearchQuery(e.target.value)}
                  placeholder={lang === 'ar' ? 'ابحث بالاسم أو الرقم (01-58)...' : 'Rechercher (Nom ou n° 01-58)...'}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900/90 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>

            {/* Region Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-thin">
              <span className="text-xs font-semibold text-slate-400 shrink-0">
                {lang === 'ar' ? 'المنطقة :' : 'Région :'}
              </span>
              {[
                { id: 'ALL', labelFr: 'Toutes les Wilayas (58)', labelAr: 'كافة الولايات (58)' },
                { id: 'Nord', labelFr: 'Nord & Littoral', labelAr: 'الشمال والساحل' },
                { id: 'Hauts Plateaux', labelFr: 'Hauts Plateaux', labelAr: 'الهضاب العليا' },
                { id: 'Est', labelFr: 'Est Algérien', labelAr: 'الشرق الجزائري' },
                { id: 'Ouest', labelFr: 'Ouest Algérien', labelAr: 'الغرب الجزائري' },
                { id: 'Sud', labelFr: 'Sud & Grand Sahara', labelAr: 'الجنوب والصحراء الكبرى' }
              ].map(reg => (
                <button
                  key={reg.id}
                  onClick={() => setWilayaRegionFilter(reg.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    wilayaRegionFilter === reg.id
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-700'
                  }`}
                >
                  {lang === 'ar' ? reg.labelAr : reg.labelFr}
                </button>
              ))}
            </div>

            {/* Selected Wilaya Active Spotlight Box */}
            {(() => {
              const activeWilaya = ALGERIAN_WILAYAS.find(w => w.code === selectedWilayaCode) || ALGERIAN_WILAYAS[15];
              return (
                <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 border border-emerald-500/40 mb-8 shadow-xl">
                  <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-600 text-white font-black text-2xl flex items-center justify-center shadow-lg shrink-0">
                        {activeWilaya.code}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xl sm:text-2xl font-black text-white">
                            {activeWilaya.nameFr} / {activeWilaya.nameAr}
                          </h4>
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            {activeWilaya.region}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1 flex items-center gap-1.5">
                          <Landmark className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Centre des Impôts : <strong className="text-slate-200">{activeWilaya.taxCenter}</strong></span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Entreprises actives sur ComptaSCF</span>
                        <span className="text-emerald-400 font-mono font-bold text-lg">{activeWilaya.dossiersCount}+ Dossiers</span>
                      </div>
                      <button
                        onClick={onStartDemo}
                        className="px-4 py-2 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'تجربة ملف في هذه الولاية' : 'Simuler un dossier W.' + activeWilaya.code}</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                      <span className="text-slate-500 block font-semibold mb-1">Pôle Économique & Secteurs Clés :</span>
                      <span className="text-slate-200 font-medium">{lang === 'ar' ? activeWilaya.mainSectorsAr : activeWilaya.mainSectorsFr}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                      <span className="text-slate-500 block font-semibold mb-1">Régimes Fiscaux Compatibles :</span>
                      <span className="text-emerald-400 font-medium">Régime Réel (IBS), IFU (5% & 12%), Auto-entrepreneur</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                      <span className="text-slate-500 block font-semibold mb-1">Conformité DGI & Organismes :</span>
                      <span className="text-slate-200 font-medium">G50, G12, CNAS, CASNOS, CACOBATPH, BaridiMob</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Quick 58 Wilayas Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-9 lg:grid-cols-12 gap-2 max-h-64 overflow-y-auto pr-1 scrollbar-thin">
              {ALGERIAN_WILAYAS
                .filter(w => {
                  const matchesRegion = wilayaRegionFilter === 'ALL' || w.region === wilayaRegionFilter;
                  const query = wilayaSearchQuery.trim().toLowerCase();
                  const matchesQuery = !query ||
                    w.code.includes(query) ||
                    w.nameFr.toLowerCase().includes(query) ||
                    w.nameAr.includes(query) ||
                    w.taxCenter.toLowerCase().includes(query);
                  return matchesRegion && matchesQuery;
                })
                .map(w => (
                  <button
                    key={w.code}
                    onClick={() => setSelectedWilayaCode(w.code)}
                    className={`p-2 rounded-xl text-center transition cursor-pointer flex flex-col items-center justify-center border ${
                      selectedWilayaCode === w.code
                        ? 'bg-emerald-600 text-white border-emerald-400 shadow-md scale-105 z-10'
                        : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <span className="font-mono font-black text-xs block">{w.code}</span>
                    <span className="text-[10px] font-semibold truncate max-w-[65px] block">{w.nameFr}</span>
                  </button>
                ))}
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────
              ALGERIAN BANKING & INSTITUTIONS ECOSYSTEM
          ───────────────────────────────────────────────────────────── */}
          <div className="mb-20">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider block mb-1">
                {lang === 'ar' ? 'الربط المالي والمصرفي' : 'Interopérabilité Financière'}
              </span>
              <h3 className="text-xl sm:text-3xl font-extrabold text-white">
                {lang === 'ar' ? 'متوافق مع شبكة البنوك والبريد في الجزائر' : 'Compatible avec l\'Écosystème Bancaire Algérien'}
              </h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {[
                { name: 'BaridiMob', desc: 'Algérie Poste CCP', tag: 'RIP 20 Chiffres' },
                { name: 'BEA', desc: 'Banque Extérieure d\'Algérie', tag: 'Grandes Entreprises' },
                { name: 'BNA', desc: 'Banque Nationale d\'Algérie', tag: 'Finance & PME' },
                { name: 'CPA', desc: 'Crédit Populaire d\'Algérie', tag: 'Commerce & BTPH' },
                { name: 'BDL', desc: 'Banque de Développement Local', tag: 'PME / PMI' },
                { name: 'BADR', desc: 'Banque de l\'Agriculture', tag: 'Agroalimentaire' },
                { name: 'Banque Al Baraka', desc: 'Finance Islamique', tag: 'Participatif' },
                { name: 'Société Générale DZ', desc: 'Banque Privée', tag: 'International' },
                { name: 'CNEP Banque', desc: 'Épargne & Crédit', tag: 'Immobilier' },
                { name: 'Al Salam Bank', desc: 'Banque Islamique', tag: 'Mourabaha' },
                { name: 'SATIM CIB', desc: 'Monétique Nationale', tag: 'Paiement en ligne' },
                { name: 'DGI Jibayatic', desc: 'Télé-déclaration', tag: 'Portail DGI' }
              ].map((bank, i) => (
                <div key={i} className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 text-center hover:border-emerald-500/40 transition">
                  <div className="w-8 h-8 mx-auto rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-2">
                    <Building className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-white text-xs">{bank.name}</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5 truncate">{bank.desc}</p>
                  <span className="inline-block mt-2 text-[9px] font-bold text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/80">
                    {bank.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────
              REGIONAL TESTIMONIALS FROM ALGERIAN ACCOUNTANTS & CPAS
          ───────────────────────────────────────────────────────────── */}
          <div>
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider block mb-1">
                {lang === 'ar' ? 'شهادات الخبراء في الميدان' : 'Ils Témoignent à Travers l\'Algérie'}
              </span>
              <h3 className="text-xl sm:text-3xl font-extrabold text-white">
                {lang === 'ar' ? 'ماذا يقول محافظو الحسابات والمحاسبون المعتمدون' : 'Adopté par les Professionnels du Chiffre'}
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Testimonial 1 - Alger */}
              <div className="p-6 rounded-3xl bg-slate-800/90 border border-slate-700 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-300 italic leading-relaxed">
                    "La gestion automatique du droit de timbre à 1% avec le plafonnement à 10 000 DZD nous a évité d'innombrables redressements lors de nos contrôles au Centre des Impôts d'Alger Mustapha."
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-700/80 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-sm">
                    KA
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">Karim A.</h4>
                    <p className="text-xs text-slate-400">Expert-Comptable agréé ONEC • <span className="text-emerald-400 font-semibold">Alger (16)</span></p>
                  </div>
                </div>
              </div>

              {/* Testimonial 2 - Sétif */}
              <div className="p-6 rounded-3xl bg-slate-800/90 border border-slate-700 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-300 italic leading-relaxed">
                    "Dans le pôle commercial d'El Eulma, le volume de facturation est colossal. ComptaSCF génère les G50 et exporte les liasses SCF sans le moindre bug. Un gain de 15 heures par mois."
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-700/80 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center text-sm">
                    FM
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">Farid M.</h4>
                    <p className="text-xs text-slate-400">DAF Groupe Agro-Industriel • <span className="text-emerald-400 font-semibold">Sétif (19)</span></p>
                  </div>
                </div>
              </div>

              {/* Testimonial 3 - Ouargla */}
              <div className="p-6 rounded-3xl bg-slate-800/90 border border-slate-700 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-300 italic leading-relaxed">
                    "Pour nos sociétés de services pétroliers à Hassi Messaoud avec retenues à la source et multi-devises, le format du Fichier des Écritures Comptables (FEC) est parfaitement accepté par les auditeurs."
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-700/80 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-sm">
                    YB
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">Yacine B.</h4>
                    <p className="text-xs text-slate-400">Commissaire aux Comptes • <span className="text-emerald-400 font-semibold">Ouargla / Hassi Messaoud (30)</span></p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. 6 CORE PILLARS & FEATURES
      ───────────────────────────────────────────────────────────── */}
      <section id="features" className="py-16 md:py-24 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              {lang === 'ar' ? 'الميزات الأساسية' : 'Fonctionnalités Clés'}
            </span>
            <h2 className="mt-3 text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {lang === 'ar'
                ? 'كل ما يحتاجه المحاسب والمسير الجزائري في مكان واحد'
                : 'L\'Écosystème Comptable & Fiscal Complet pour l\'Algérie'}
            </h2>
            <p className="mt-3 text-base text-slate-600">
              {lang === 'ar'
                ? 'تم تصميم كل جزء في التطبيق ليتوافق بدقة مع القوانين الجبائية والمحاسبية الوطنية.'
                : 'Conçu sur-mesure pour répondre aux exigences des PME, grands comptes et cabinets d\'expertise comptable.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {/* Feature 1 */}
            <div className="p-6 sm:p-8 rounded-3xl bg-slate-50 border border-slate-200 hover:border-emerald-500/50 hover:shadow-xl transition-all duration-300 group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5 group-hover:scale-110 transition">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                {lang === 'ar' ? 'المخطط المحاسبي الوطني SCF' : 'Plan Comptable SCF Complet'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'مخطط الحسابات الجزائري (الأصناف 1 إلى 7) مدمج ومفصل مع بحث فوري، تصنيف ذكي وإمكانية تخصيص الحسابات الفرعية.'
                  : 'Classes 1 à 7 pré-configurées avec recherche instantanée, arborescence dynamique et création illimitée de sous-comptes tiers.'}
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 sm:p-8 rounded-3xl bg-slate-50 border border-slate-200 hover:border-emerald-500/50 hover:shadow-xl transition-all duration-300 group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5 group-hover:scale-110 transition">
                <Receipt className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                {lang === 'ar' ? 'فواتير قانونية ورسم الطابع 1%' : 'Facturation & Droit de Timbre (1%)'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'إصدار الفواتير مع حساب تلقائي لـ TVA (19% و 9%) ورسم الطابع النقدي، مع إدراج المعرفات الرسمية NIF, NIS, RC, AI.'
                  : 'Calcul automatique du timbre fiscal (Art. 138 LF), TVA 19%/9%, mentions obligatoires NIF/NIS/RC/AI et comptabilisation en 1 clic.'}
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 sm:p-8 rounded-3xl bg-slate-50 border border-slate-200 hover:border-emerald-500/50 hover:shadow-xl transition-all duration-300 group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5 group-hover:scale-110 transition">
                <Scale className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                {lang === 'ar' ? 'التصريحات الجبائية G50 و G12' : 'Déclarations Fiscales G50 & IFU G12'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'تجهيز تلقائي لجدول التصريح الشهري G50 وجدول IFU السنوي مع حساب مبالغ الرسم على القيمة المضافة القابلة للخصم.'
                  : 'Pré-remplissage automatisé des bordereaux DGI mensuels G50 et annuels IFU G12 avec export PDF officiel et Excel.'}
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-6 sm:p-8 rounded-3xl bg-slate-50 border border-slate-200 hover:border-emerald-500/50 hover:shadow-xl transition-all duration-300 group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5 group-hover:scale-110 transition">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                {lang === 'ar' ? 'الميزانية وحساب النتائج TCR' : 'Bilan & Compte de Résultat (TCR)'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'إنشاء القوائم المالية السنوية، الميزانية الختامية (الأصول والخصوم) وجدول حساب النتائج وفق معايير SCF.'
                  : 'Génération instantanée du bilan actif/passif équilibré, TCR par nature/fonction, et tableaux annexes SCF.'}
              </p>
            </div>

            {/* Feature 5 */}
            <div className="p-6 sm:p-8 rounded-3xl bg-slate-50 border border-slate-200 hover:border-emerald-500/50 hover:shadow-xl transition-all duration-300 group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5 group-hover:scale-110 transition">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                {lang === 'ar' ? 'دفتر الأستاذ وتصدير FEC' : 'Grand Livre & Export FEC Certifié'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'متابعة حركة الحسابات، ميزان المراجعة وتصدير ملف القيود المحاسبية FEC المتوافق مع برامج التدقيق الضريبي.'
                  : 'Lettrage automatique, balance générale à 6 colonnes, et export officiel FEC pour les commissaires aux comptes et la DGI.'}
              </p>
            </div>

            {/* Feature 6 */}
            <div className="p-6 sm:p-8 rounded-3xl bg-slate-50 border border-slate-200 hover:border-emerald-500/50 hover:shadow-xl transition-all duration-300 group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5 group-hover:scale-110 transition">
                <Building className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                {lang === 'ar' ? 'تعدد الشركات والملفات' : 'Multi-Sociétés & Équipe Collaborative'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'إدارة عشرات الشركات من حساب واحد، مع صلاحيات مخصصة لكل مستخدم (محاسب، مسير، مراجع حسابات).'
                  : 'Gérez plusieurs dossiers d\'entreprises distinctes, avec contrôle d\'accès par rôles (Admin, Comptable, Observateur).'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          5. INTERACTIVE ROI & PLAN CALCULATOR / PRICING
      ───────────────────────────────────────────────────────────── */}
      <section id="pricing" className="py-16 md:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              {lang === 'ar' ? 'الاشتراكات والأسعار' : 'Tarifs Clairs & Sans Surprise'}
            </span>
            <h2 className="mt-3 text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {lang === 'ar'
                ? 'خطط تناسب جميع أحجام الشركات والمكاتب'
                : 'Des Formules Adaptées aux PME & Cabinets Comptables'}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600">
              {lang === 'ar'
                ? 'دفع بالدينار الجزائري (DZD) إلكترونياً عبر CIB والذهبية (Chargily) أو عبر بريدي موب / CCP.'
                : 'Tarifs en Dinars Algériens (DZD). Paiement en ligne via CIB & Edahabia (Chargily Pay), ou virement BaridiMob / CCP.'}
            </p>

            {/* Billing cycle switch (Monthly vs Yearly) */}
            <div className="mt-8 inline-flex items-center p-1.5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <button
                type="button"
                onClick={() => setBillingCycle('MONTHLY')}
                className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  billingCycle === 'MONTHLY'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'ar' ? 'فاتورة شهرية' : 'Paiement Mensuel'}
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('YEARLY')}
                className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  billingCycle === 'YEARLY'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{lang === 'ar' ? 'فاتورة سنوية' : 'Paiement Annuel'}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold">
                  {lang === 'ar' ? 'شهران مجاناً' : '2 mois offerts'}
                </span>
              </button>
            </div>
          </div>

          {/* Pricing Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {DEFAULT_SAAS_PLANS.map((plan) => {
              const price = billingCycle === 'YEARLY' ? plan.priceYearly : plan.priceMonthly;
              const isPopular = plan.isPopular;

              return (
                <div
                  key={plan.id}
                  className={`relative p-6 sm:p-8 rounded-3xl transition-all duration-300 flex flex-col justify-between ${
                    isPopular
                      ? 'bg-white border-2 border-emerald-600 shadow-xl shadow-emerald-600/10 scale-105 z-10'
                      : 'bg-white border border-slate-200 shadow-sm hover:shadow-md'
                  }`}
                >
                  {isPopular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold uppercase tracking-wider shadow-md">
                      {lang === 'ar' ? 'الأكثر طلباً' : 'Formule Recommandée'}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-slate-900">
                        {lang === 'ar' && plan.nameAr ? plan.nameAr : plan.name}
                      </h3>
                      {plan.badge && !isPopular && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-2 min-h-[36px]">{plan.description}</p>

                    <div className="mt-6 mb-6">
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl sm:text-4xl font-black text-slate-900 font-mono">
                          {price === 0 ? '0' : new Intl.NumberFormat('fr-DZ').format(price)}
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          {price === 0 ? 'DZD' : `DZD / ${billingCycle === 'YEARLY' ? 'an' : 'mois'}`}
                        </span>
                      </div>
                      {billingCycle === 'YEARLY' && price > 0 && (
                        <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                          Soit {new Intl.NumberFormat('fr-DZ').format(Math.round(price / 12))} DZD / mois
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 text-xs text-slate-700 pt-4 border-t border-slate-100">
                      <div className="flex items-center gap-2 font-semibold">
                        <Building2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>
                          {plan.maxCompanies === -1
                            ? (lang === 'ar' ? 'شركات غير محدودة' : 'Sociétés illimitées')
                            : `${plan.maxCompanies} ${plan.maxCompanies > 1 ? 'Sociétés' : 'Société'}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-semibold">
                        <Receipt className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>
                          {plan.maxFacturesPerMonth === -1
                            ? (lang === 'ar' ? 'فواتير غير محدودة' : 'Factures illimitées')
                            : `${plan.maxFacturesPerMonth} factures / mois`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-semibold">
                        <Users className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>
                          {plan.maxUsers === -1
                            ? (lang === 'ar' ? 'مستخدمون غير محدودين' : 'Collaborateurs illimités')
                            : `${plan.maxUsers} ${plan.maxUsers > 1 ? 'Utilisateurs' : 'Utilisateur'}`}
                        </span>
                      </div>

                      {plan.features.map((feat, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-slate-600">
                          <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8">
                    <button
                      onClick={() => onGoToSignup(plan.id)}
                      className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                        isPopular
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                      }`}
                    >
                      {price === 0
                        ? (lang === 'ar' ? 'ابدأ مجاناً' : 'Démarrer Gratuitement')
                        : (lang === 'ar' ? 'اختيار هذه الخطة' : 'Choisir ce Forfait')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive ROI / Time Saved Calculator */}
          <div className="mt-16 p-6 sm:p-10 rounded-3xl bg-white border border-slate-200 shadow-sm">
            <div className="max-w-3xl mx-auto text-center mb-8">
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                {lang === 'ar' ? 'حاسبة الوقت والعائد على الاستثمار' : 'Estimez votre Gain de Temps & Économies Réalisées'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Ajustez vos volumes d'activité pour calculer les heures de saisie économisées grâce à l'automatisation SCF.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-700 mb-2">
                    <span>Nombre de Sociétés / Dossiers :</span>
                    <span className="text-emerald-700 font-mono text-sm">{roiCompaniesCount}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="25"
                    value={roiCompaniesCount}
                    onChange={(e) => setRoiCompaniesCount(Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-700 mb-2">
                    <span>Factures traitées par mois :</span>
                    <span className="text-emerald-700 font-mono text-sm">{roiInvoicesCount}</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="1000"
                    step="20"
                    value={roiInvoicesCount}
                    onChange={(e) => setRoiInvoicesCount(Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                  />
                </div>
              </div>

              {/* Live Savings Calculation */}
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-4">
                <div>
                  <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Temps de Saisie & G50 Économisé</p>
                  <p className="text-3xl sm:text-4xl font-black text-emerald-900 font-mono mt-1">
                    ~ {Math.round((roiInvoicesCount * 0.15 + roiCompaniesCount * 4))} heures / mois
                  </p>
                </div>
                <div className="pt-3 border-t border-emerald-200 text-xs text-emerald-800">
                  <p className="font-semibold">
                    ✓ Déclarations G50 prêtes en 2 minutes au lieu de plusieurs jours.
                  </p>
                  <p className="font-semibold mt-1">
                    ✓ Zéro risque de calcul erroné de TVA ou de droit de timbre.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          6. COMPARISON TABLE: COMPTASCF VS TRADITIONAL SOFTWARE
      ───────────────────────────────────────────────────────────── */}
      <section id="compliance" className="py-16 md:py-24 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              {lang === 'ar' ? 'المقارنة' : 'Pourquoi Choisir ComptaSCF ?'}
            </span>
            <h2 className="mt-3 text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {lang === 'ar'
                ? 'مقارنة مع البرامج القديمة المثبتة وملفات إكسل'
                : 'La Supériorité d\'une Solution Cloud Conçue pour l\'Algérie'}
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-200">
                  <th className="py-4 px-4 font-bold text-slate-700 w-1/3">Critère / Fonctionnalité</th>
                  <th className="py-4 px-4 font-bold text-emerald-700 bg-emerald-50/70 rounded-t-xl w-1/3">
                    ComptaSCF Cloud (2026)
                  </th>
                  <th className="py-4 px-4 font-bold text-slate-500 w-1/3">Logiciels Traditionnels sur PC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">Accessibilité & Mobilité</td>
                  <td className="py-3.5 px-4 font-bold text-emerald-700 bg-emerald-50/40">
                    ✓ 100% Cloud (PC, Mac, Tablette, Mobile)
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">✗ Bloqué sur un seul poste fixe Windows</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">Droit de Timbre (1%) & TVA</td>
                  <td className="py-3.5 px-4 font-bold text-emerald-700 bg-emerald-50/40">
                    ✓ Calcul automatique selon Art. 138 LF
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">✗ Saisie manuelle sujette aux erreurs</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">Déclarations G50 & IFU G12</td>
                  <td className="py-3.5 px-4 font-bold text-emerald-700 bg-emerald-50/40">
                    ✓ Pré-remplissage en temps réel & export PDF
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">✗ Recalculs manuels et exports complexes</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">Sauvegardes & Sécurité</td>
                  <td className="py-3.5 px-4 font-bold text-emerald-700 bg-emerald-50/40">
                    ✓ Sauvegardes chiffrées automatiques
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">✗ Risque de perte de disque ou virus</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">Multi-Utilisateurs en simultané</td>
                  <td className="py-3.5 px-4 font-bold text-emerald-700 bg-emerald-50/40">
                    ✓ Travail collaboratif en temps réel
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">✗ Coûts de licence exorbitants par poste</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">Moyens de Paiement</td>
                  <td className="py-3.5 px-4 font-bold text-emerald-700 bg-emerald-50/40">
                    ✓ Chargily (CIB/Edahabia), BaridiMob, CCP
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">✗ Chèques physiques et déplacements</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          7. FAQ ACCORDION
      ───────────────────────────────────────────────────────────── */}
      <section id="faq" className="py-16 md:py-24 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              {lang === 'ar' ? 'الأسئلة الشائعة' : 'Foire Aux Questions'}
            </span>
            <h2 className="mt-3 text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {lang === 'ar' ? 'إجابات على أسئلتكم' : 'Questions Fréquentes sur la Plateforme'}
            </h2>
          </div>

          <div className="space-y-4">
            {[
              {
                qFr: "L'application est-elle 100% conforme au SCF et à la DGI algérienne ?",
                qAr: "هل التطبيق متوافق 100% مع النظام المحاسبي المالي SCF وإدارة الضرائب الجزائرية؟",
                aFr: "Oui, absolument. ComptaSCF intègre l'ensemble du Plan Comptable National (Classes 1 à 7), gère les règles du droit de timbre fiscal (1% pour les règlements en espèces selon l'article 138 de la loi de finances), et pré-remplit fidèlement les bordereaux officiels G50 (Régime Réel) et G12 (Régime IFU).",
                aAr: "نعم، بالتأكيد. يدمج التطبيق المخطط المحاسبي الوطني كاملاً، ويدير قواعد رسم الطابع الجبائي (1% للدفع نقداً وفق المادة 138)، ويقوم بملء التصريحات الرسمية G50 و G12 بشكل تلقائي ودقيق."
              },
              {
                qFr: "Comment régler mon abonnement ? Acceptez-vous les paiements en ligne ?",
                qAr: "كيف يمكنني دفع الاشتراك؟ هل تقبلون الدفع الإلكتروني؟",
                aFr: "Oui ! Vous pouvez payer en ligne de manière 100% sécurisée via Chargily Pay en utilisant votre carte Edahabia ou CIB, et votre compte est activé instantanément. Nous acceptons également les virements classiques par BaridiMob, CCP et virements bancaires avec activation rapide après l'envoi du reçu.",
                aAr: "نعم! يمكنك الدفع إلكترونياً وبأمان عبر Chargily Pay باستخدام البطاقة الذهبية أو بطاقة CIB، ليتم تفعيل حسابك فوراً. كما نقبل الدفع عبر تحويلات بريدي موب، الحساب البريدي CCP، والتحويلات البنكية العادية مع تفعيل سريع بعد إرسال الوصل."
              },
              {
                qFr: "Puis-je gérer plusieurs sociétés ou dossiers clients (Cabinet Comptable) ?",
                qAr: "هل يمكنني إدارة عدة شركات أو ملفات عملاء (لمكاتب المحاسبة)؟",
                aFr: "Oui ! Les formules Starter, Pro et Illimitée permettent de gérer de 3 à un nombre illimité de sociétés et filiales distinctes depuis un unique tableau de bord, avec basculement instantané entre les dossiers.",
                aAr: "نعم! تتيح الخطط Starter و Pro و Illimitée إدارة من 3 إلى عدد غير محدود من الشركات والملفات من لوحة تحكم واحدة، مع التنقل الفوري بين الملفات."
              },
              {
                qFr: "Mes données comptables sont-elles sauvegardées en sécurité ?",
                qAr: "هل بياناتي المحاسبية محفوظة بأمان؟",
                aFr: "Vos données bénéficient d'un chiffrement TLS de niveau bancaire et sont sauvegardées automatiquement sur nos serveurs haute disponibilité. Vous pouvez également exporter l'intégralité de vos écritures au format FEC ou Excel à tout moment.",
                aAr: "تتم حماية بياناتك بتشفير مصرفي متقدم مع نسخ احتياطي تلقائي، كما يمكنك تصدير كافة القيود بصيغة FEC أو إكسل في أي وقت."
              },
              {
                qFr: "Comment tester l'application avant de m'engager ?",
                qAr: "كيف يمكنني تجربة التطبيق قبل الاشتراك؟",
                aFr: "Vous pouvez cliquer sur 'Tester la Démo Interactive' pour accéder instantanément à un dossier de démonstration complet sans inscription, ou créer un compte gratuit pour bénéficier de 14 jours d'essai sans carte bancaire.",
                aAr: "يمكنك الضغط على 'استكشف النسخة التجريبية' للوصول الفوري إلى ملف تجريبي كامل دون تسجيل، أو إنشاء حساب مجاني للاستفادة من 14 يوماً من التجربة المجانية."
              }
            ].map((faq, idx) => {
              const isExpanded = expandedFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-white border border-slate-200 overflow-hidden transition-all duration-200 shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedFaq(isExpanded ? null : idx)}
                    className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 font-bold text-slate-900 hover:text-emerald-700 transition cursor-pointer"
                  >
                    <span className="text-sm sm:text-base">{lang === 'ar' ? faq.qAr : faq.qFr}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-400 flex-shrink-0" />
                    )}
                  </button>
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="px-5 pb-5 sm:px-6 sm:pb-6 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3"
                      >
                        {lang === 'ar' ? faq.aAr : faq.aFr}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          8. CONVERSION CALL TO ACTION BANNER
      ───────────────────────────────────────────────────────────── */}
      <section className="py-16 md:py-20 bg-gradient-to-br from-emerald-900 via-slate-900 to-emerald-950 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-500/20 via-transparent to-transparent pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-800/60 border border-emerald-600/60 text-emerald-200 text-xs font-bold mb-6">
            <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
            <span>{lang === 'ar' ? 'جاهز للبدء الآن؟' : 'Prêt à Simplifier votre Comptabilité ?'}</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            {lang === 'ar'
              ? 'انضم إلى مئات المحاسبين والشركات في الجزائر'
              : 'Rejoignez les Professionnels Comptables qui ont choisi ComptaSCF'}
          </h2>

          <p className="mt-4 text-sm sm:text-lg text-emerald-100/80 max-w-2xl mx-auto">
            {lang === 'ar'
              ? 'ابدأ مجاناً اليوم دون أي بطاقة بنكية واستفد من جميع الميزات فوراً.'
              : 'Démarrez votre essai gratuit de 14 jours dès maintenant et découvrez la puissance du SCF dans le Cloud.'}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            {isLoggedIn ? (
              <>
                <button
                  onClick={handleGoToDashboard}
                  className="w-full sm:w-auto px-8 py-4 text-base font-bold text-slate-900 bg-emerald-400 hover:bg-emerald-300 rounded-2xl shadow-xl transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  <LayoutDashboard className="w-5 h-5" />
                  <span>{lang === 'ar' ? 'الذهاب إلى لوحة التحكم' : 'Accéder au Tableau de Bord'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <a
                  href="#pricing"
                  className="w-full sm:w-auto px-6 py-4 text-base font-bold text-white bg-slate-800/80 hover:bg-slate-700 border border-slate-600 rounded-2xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{lang === 'ar' ? 'عرض الأسعار والخطط' : 'Voir les Tarifs & Abonnements'}</span>
                </a>
              </>
            ) : (
              <>
                <button
                  onClick={() => onGoToSignup()}
                  className="w-full sm:w-auto px-8 py-4 text-base font-bold text-slate-900 bg-emerald-400 hover:bg-emerald-300 rounded-2xl shadow-xl transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  <span>{lang === 'ar' ? 'إنشاء حساب وتجربة 14 يوماً' : 'Créer un Compte (14 Jours Offerts)'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={onStartDemo}
                  className="w-full sm:w-auto px-6 py-4 text-base font-bold text-white bg-slate-800/80 hover:bg-slate-700 border border-slate-600 rounded-2xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>{lang === 'ar' ? 'الوصول المباشر للنسخة التجريبية' : 'Accès Démo Immédiat 1-Clic'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          9. FOOTER
      ───────────────────────────────────────────────────────────── */}
      <footer className="bg-slate-950 text-slate-400 text-xs py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center">
                <img src="/pwa-logo.svg" alt="Logo" className="w-full h-full object-contain" />
              </div>
              <div>
                <p className="font-bold text-white text-sm">ComptaSCF Algérie</p>
                <p className="text-[11px] text-slate-500">Système Comptable Financier Cloud • Loi 07-11</p>
              </div>
            </div>

            <div className="flex items-center gap-6 text-slate-400">
              {isLoggedIn ? (
                <>
                  <button onClick={handleGoToDashboard} className="text-emerald-400 hover:text-emerald-300 font-bold transition cursor-pointer flex items-center gap-1.5">
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'لوحة التحكم' : 'Tableau de Bord'}</span>
                  </button>
                  <a href="#pricing" className="hover:text-white transition cursor-pointer">
                    {lang === 'ar' ? 'الاشتراكات' : 'Abonnements'}
                  </a>
                </>
              ) : (
                <>
                  <button onClick={onGoToLogin} className="hover:text-white transition cursor-pointer">
                    Connexion
                  </button>
                  <button onClick={() => onGoToSignup()} className="hover:text-white transition cursor-pointer">
                    Inscription
                  </button>
                  <button onClick={onStartDemo} className="hover:text-white transition cursor-pointer">
                    Démo 1-Clic
                  </button>
                </>
              )}
              <a href="mailto:contact@compta-algerie.dz" className="hover:text-white transition">
                Support : contact@compta-algerie.dz
              </a>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-600">
            <p>© 2026 ComptaSCF Algérie. Tous droits réservés.</p>
            <p>Conforme aux instructions DGI, Code du Timbre et Système Comptable Financier (SCF).</p>
          </div>
        </div>
      </footer>
    </div>
  );
});
