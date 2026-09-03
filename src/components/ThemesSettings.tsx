import React, { useState, useRef } from 'react';
import { EnterpriseInfo } from '../types';
import { DEFAULT_ENTERPRISE } from '../defaultData';
import { Palette, Upload, Image as ImageIcon, Trash2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { normalizeLogoScale, getCleanLogoUrl } from '../utils/logoUtils';

interface ThemesSettingsProps {
  enterprise?: EnterpriseInfo;
  onUpdateEnterprise: (info: EnterpriseInfo) => Promise<boolean>;
}

export default function ThemesSettings({ enterprise, onUpdateEnterprise }: ThemesSettingsProps) {
  const ent = enterprise || DEFAULT_ENTERPRISE;
  const [logo, setLogo] = useState<string | undefined>(ent.logo);
  const [logoScaleLogin, setLogoScaleLogin] = useState<number>(normalizeLogoScale(ent.logoScaleLogin, 100));
  const [logoScaleSidebar, setLogoScaleSidebar] = useState<number>(normalizeLogoScale(ent.logoScaleSidebar, 100));
  const [themeColor, setThemeColor] = useState<string>(ent.themeColor || 'GREEN');

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg("Le fichier doit être une image (PNG, JPG, SVG).");
      return;
    }

    // Limit to 2MB to avoid huge base64 strings
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg("La taille de l'image ne doit pas dépasser 2 Mo.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setLogo(event.target.result as string);
        setErrorMsg('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    setErrorMsg('');

    try {
      const updatedInfo = { ...enterprise, logo, logoScaleLogin, logoScaleSidebar, themeColor: themeColor as any };
      const success = await onUpdateEnterprise(updatedInfo);
      
      if (success) {
        try {
          if (logo) {
            localStorage.setItem('app_logo', logo);
          } else {
            localStorage.removeItem('app_logo');
          }
          localStorage.setItem('app_logo_scale_login', String(logoScaleLogin));
        } catch (_) {}
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      } else {
        setErrorMsg("Erreur lors de la sauvegarde.");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Une erreur inattendue est survenue.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveLogo = () => {
    setLogo(undefined);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-1">
        <h1 className="text-2xl font-black text-black dark:text-white tracking-tight flex items-center gap-2">
          <Palette className="w-7 h-7 text-primary" />
          Thèmes et Apparence
        </h1>
        <p className="text-sm text-zinc-400 font-medium">
          Personnalisez l'apparence visuelle de l'application et les éléments de marque.
        </p>
      </div>

      {saveSuccess && (
        <div className="p-4 bg-success/10 text-success rounded-2xl text-xs font-bold border border-success/20 flex items-center gap-3 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>Le thème a été mis à jour avec succès !</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-danger/10 text-danger rounded-2xl text-xs font-bold border border-danger/20 flex items-center gap-3 animate-fade-in">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-lg overflow-hidden p-6 space-y-6">
        <h3 className="text-[10px] font-black uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D] pb-2 border-b border-zinc-800/60">
          Logo de l'application
        </h3>
        
        <div className="flex flex-col sm:flex-row items-start gap-6">
          {/* Logo preview */}
          <div className="w-32 h-32 shrink-0 bg-white dark:bg-zinc-950 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex items-center justify-center overflow-hidden shadow-sm relative group">
            {logo ? (
              <img src={logo} alt="Logo de l'application" className="w-full h-full object-contain p-2" />
            ) : (
              <div className="text-zinc-400 flex flex-col items-center gap-2">
                <ImageIcon className="w-8 h-8 opacity-50" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Aucun logo</span>
              </div>
            )}
            
            {logo && (
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button 
                  onClick={handleRemoveLogo}
                  className="p-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors shadow-lg"
                  title="Supprimer le logo"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 space-y-4">
            <p className="text-sm text-zinc-400 font-medium">
              Téléchargez un logo personnalisé pour votre application. Ce logo remplacera le logo par défaut dans la barre de navigation et sur l'écran de connexion.
            </p>
            <p className="text-xs text-zinc-500 font-medium">
              Formats recommandés : SVG, PNG ou JPG transparent. Taille maximale : 2 Mo. Format carré ou paysage court.
            </p>

            <div className="flex items-center gap-3">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/png, image/jpeg, image/svg+xml" 
                className="hidden" 
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 rounded-xl text-sm font-bold transition-colors flex items-center gap-2 shadow-sm"
              >
                <Upload className="w-4 h-4" />
                Choisir une image...
              </button>
            </div>
          </div>
        </div>
      </div>

      {logo && (
        <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 shadow-lg overflow-hidden p-6 space-y-6 animate-fade-in">
          <h3 className="text-[10px] font-black uppercase tracking-wider text-[#007A3D] dark:text-[#007A3D] pb-2 border-b border-zinc-800/60 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            Démonstration en direct (Live Preview)
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Login Preview */}
            <div className="bg-zinc-100 dark:bg-zinc-900/50 rounded-xl p-6 border border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center gap-6">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Page de connexion</span>
              
              {/* Exact replica of the login logo container */}
              <div className="relative group flex items-center justify-center min-h-[6rem]">
                <img 
                  src={getCleanLogoUrl(logo)} 
                  alt="Logo" 
                  className="object-contain drop-shadow-sm max-w-full max-h-full" 
                  onError={(e) => { e.currentTarget.src = '/pwa-logo.svg'; }}
                  style={{ 
                    width: `${(normalizeLogoScale(logoScaleLogin, 100) / 100) * 5}rem`, 
                    height: `${(normalizeLogoScale(logoScaleLogin, 100) / 100) * 5}rem`,
                    maxHeight: '120px',
                    maxWidth: '120px'
                  }} 
                />
              </div>
              
              <div className="w-full pt-4 mt-2 border-t border-zinc-200 dark:border-zinc-800">
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-2 uppercase tracking-wider text-center">
                  Taille sur cette page ({logoScaleLogin}%)
                </label>
                <input 
                  type="range" 
                  min="50" 
                  max="200" 
                  step="5"
                  value={logoScaleLogin}
                  onChange={(e) => setLogoScaleLogin(parseInt(e.target.value))}
                  className="w-full accent-primary h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            {/* Sidebar Preview */}
            <div className="bg-zinc-100 dark:bg-zinc-900/50 rounded-xl p-6 border border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center gap-6">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Barre de navigation</span>
              
              {/* Replica of the sidebar top area */}
              <div className="flex items-center justify-start gap-4 w-full max-w-[240px] bg-white dark:bg-zinc-950 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <div style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <img 
                    src={getCleanLogoUrl(logo)} 
                    alt="Logo" 
                    className="object-contain" 
                    onError={(e) => { e.currentTarget.src = '/pwa-logo.svg'; }}
                    style={{ width: `${(normalizeLogoScale(logoScaleSidebar, 100) / 100) * 2.5}rem`, height: `${(normalizeLogoScale(logoScaleSidebar, 100) / 100) * 2.5}rem`, maxHeight: '44px' }} 
                  />
                </div>
                <div>
                  <div className="font-black text-sm uppercase tracking-widest text-zinc-900 dark:text-white">
                    Compta
                  </div>
                  <div className="font-bold text-[10px] text-zinc-500 uppercase tracking-wider">
                    Algérie
                  </div>
                </div>
              </div>
              
              <div className="w-full pt-4 mt-2 border-t border-zinc-200 dark:border-zinc-800">
                <label className="block text-xs font-black text-[#686A6C] dark:text-[#686A6C] mb-2 uppercase tracking-wider text-center">
                  Taille sur cette page ({logoScaleSidebar}%)
                </label>
                <input 
                  type="range" 
                  min="50" 
                  max="200" 
                  step="5"
                  value={logoScaleSidebar}
                  onChange={(e) => setLogoScaleSidebar(parseInt(e.target.value))}
                  className="w-full accent-primary h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-zinc-800/80 overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-zinc-800/60 bg-zinc-950/30">
          <h3 className="font-bold text-sm text-[#007A3D] dark:text-[#007A3D] flex items-center gap-2">
            <Palette className="w-4 h-4 text-primary" />
            Couleur Principale du Thème
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            Personnalisez la couleur dominante de l'interface utilisateur.
          </p>
        </div>
        <div className="p-6">
          <div className="w-full max-w-sm">
            <label className="block text-xs font-black text-zinc-400 mb-2 uppercase tracking-wider">Sélectionner une couleur</label>
            <select
              value={themeColor}
              onChange={(e) => setThemeColor(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-semibold"
            >
              <option value="GREEN">Vert (Défaut)</option>
              <option value="BLUE">Bleu</option>
              <option value="RED">Rouge</option>
              <option value="ORANGE">Orange</option>
              <option value="VIOLET">Violet</option>
              <option value="NARDO">Gris Nardo</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-4">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="bg-primary hover:bg-primary-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-[0_0_15px_color-mix(in srgb, var(--color-primary) 30%, transparent)] hover:shadow-[0_0_25px_color-mix(in srgb, var(--color-primary) 50%, transparent)] active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
        >
          {isSaving ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Enregistrement...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Enregistrer les Thèmes</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
