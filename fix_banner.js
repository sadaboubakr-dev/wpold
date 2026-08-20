import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

const targetContent = `      {/* Welcome Banner - Ultra-Refined Apple Glass & Executive Design */}
      <div 
        className="banner-white-force group relative overflow-hidden rounded-2xl p-4 sm:p-5 lg:p-6 text-white transition-all duration-300 border border-white/20 dark:border-white/15" 
        style={{ 
          backgroundColor: '#007A3D',
          backgroundImage: 'radial-gradient(140% 140% at 0% 0%, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.05) 45%, rgba(0, 0, 0, 0.15) 100%)',
          boxShadow: '0 16px 32px -10px rgba(0, 80, 40, 0.35), inset 0 1px 1px 0 rgba(255, 255, 255, 0.45), inset 0 -1px 1px 0 rgba(0, 0, 0, 0.12)',
          color: '#ffffff'
        }}
      >
        {/* Subtle Ambient Apple Sheen & Specular Reflections */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/[0.08] via-transparent to-black/[0.06] pointer-events-none" />
        <div className="absolute -top-32 -left-32 w-72 h-72 rounded-full bg-white/[0.12] blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-72 h-72 rounded-full bg-emerald-300/[0.12] blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 lg:gap-6">
          {/* Left: Enterprise title & summary */}
          <div className="space-y-2.5 max-w-xl text-white">
            <div className="flex flex-wrap items-center gap-2">
              <span 
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/15 backdrop-blur-xl rounded-full text-white text-[10px] font-bold tracking-wide border border-white/25 shadow-sm"
                style={{ color: '#ffffff' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse shadow-sm" />
                <span>Système Comptable Financier (SCF) Algérien</span>
              </span>
              
              {/* Static Exercice Year Badge */}
              <span 
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/15 backdrop-blur-xl rounded-full text-white text-[10px] font-bold border border-white/25 shadow-sm"
                style={{ color: '#ffffff' }}
              >
                <Calendar className="w-3 h-3 text-white" />
                <span>Exercice {enterprise.exercice}</span>
              </span>
              
              {/* Quick Guide & Presentation Button */}
              <button 
                onClick={() => onSetTab('PRESENTATION')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/20 hover:bg-white/30 backdrop-blur-xl rounded-full text-white text-[10px] font-black border border-white/30 shadow-sm transition-all cursor-pointer active:scale-95"
                style={{ color: '#ffffff' }}
                title="Découvrir la présentation complète et le guide SCF"
              >
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>Guide & Présentation</span>
              </button>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex p-2 bg-white/15 backdrop-blur-xl rounded-xl border border-white/25 text-white shrink-0 shadow-sm">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 
                  className="text-lg sm:text-xl lg:text-2xl font-black font-sans tracking-tight text-white leading-tight" 
                  style={{ color: '#ffffff' }}
                >
                  {enterprise.nom}
                </h2>
                <p 
                  className="text-xs text-white/95 mt-0.5 leading-normal font-medium max-w-lg" 
                  style={{ color: '#ffffff' }}
                >
                  {t('dashboard.welcome')}
                </p>
              </div>
            </div>
          </div>
          
          {/* Right: Apple Glass Metric Badges Grid (NIF, RC, NIS, AI, Exercice, Régime) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full xl:w-auto shrink-0 text-white">
            {/* Metric 1: NIF */}
            <div 
              className="group/card bg-white/[0.12] hover:bg-white/[0.20] backdrop-blur-xl px-2.5 py-2 rounded-xl border border-white/20 hover:border-white/40 transition-all duration-200 flex items-center gap-2.5 min-w-[115px] sm:min-w-[125px] shadow-sm"
              style={{ 
                boxShadow: '0 4px 12px -3px rgba(0, 0, 0, 0.15), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)',
                color: '#ffffff' 
              }}
            >
              <div className="p-1.5 bg-white/15 rounded-lg text-white shrink-0 border border-white/20 shadow-inner">
                <Fingerprint className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="min-w-0 text-white" style={{ color: '#ffffff' }}>
                <span className="block text-[9px] text-white font-bold uppercase tracking-wider" style={{ color: '#ffffff' }}>NIF</span>
                <span className="text-[11px] font-mono font-bold text-white block truncate tracking-wider" style={{ color: '#ffffff' }}>
                  {enterprise.nif || '—'}
                </span>
              </div>
            </div>

            {/* Metric 2: RC (Registre de Commerce) */}
            <div 
              className="group/card bg-white/[0.12] hover:bg-white/[0.20] backdrop-blur-xl px-2.5 py-2 rounded-xl border border-white/20 hover:border-white/40 transition-all duration-200 flex items-center gap-2.5 min-w-[115px] sm:min-w-[125px] shadow-sm"
              style={{ 
                boxShadow: '0 4px 12px -3px rgba(0, 0, 0, 0.15), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)',
                color: '#ffffff' 
              }}
            >
              <div className="p-1.5 bg-white/15 rounded-lg text-white shrink-0 border border-white/20 shadow-inner">
                <Building2 className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="min-w-0 text-white" style={{ color: '#ffffff' }}>
                <span className="block text-[9px] text-white font-bold uppercase tracking-wider" style={{ color: '#ffffff' }}>RC</span>
                <span className="text-[11px] font-mono font-bold text-white block truncate tracking-wider" style={{ color: '#ffffff' }}>
                  {enterprise.rc || '—'}
                </span>
              </div>
            </div>

            {/* Metric 3: NIS */}
            <div 
              className="group/card bg-white/[0.12] hover:bg-white/[0.20] backdrop-blur-xl px-2.5 py-2 rounded-xl border border-white/20 hover:border-white/40 transition-all duration-200 flex items-center gap-2.5 min-w-[115px] sm:min-w-[125px] shadow-sm"
              style={{ 
                boxShadow: '0 4px 12px -3px rgba(0, 0, 0, 0.15), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)',
                color: '#ffffff' 
              }}
            >
              <div className="p-1.5 bg-white/15 rounded-lg text-white shrink-0 border border-white/20 shadow-inner">
                <Hash className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="min-w-0 text-white" style={{ color: '#ffffff' }}>
                <span className="block text-[9px] text-white font-bold uppercase tracking-wider" style={{ color: '#ffffff' }}>NIS</span>
                <span className="text-[11px] font-mono font-bold text-white block truncate tracking-wider" style={{ color: '#ffffff' }}>
                  {enterprise.nis || '—'}
                </span>
              </div>
            </div>

            {/* Metric 4: AI (Article d'Imposition) */}
            <div 
              className="group/card bg-white/[0.12] hover:bg-white/[0.20] backdrop-blur-xl px-2.5 py-2 rounded-xl border border-white/20 hover:border-white/40 transition-all duration-200 flex items-center gap-2.5 min-w-[115px] sm:min-w-[125px] shadow-sm"
              style={{ 
                boxShadow: '0 4px 12px -3px rgba(0, 0, 0, 0.15), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)',
                color: '#ffffff' 
              }}
            >
              <div className="p-1.5 bg-white/15 rounded-lg text-white shrink-0 border border-white/20 shadow-inner">
                <Receipt className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="min-w-0 text-white" style={{ color: '#ffffff' }}>
                <span className="block text-[9px] text-white font-bold uppercase tracking-wider" style={{ color: '#ffffff' }}>Art. Imp. (AI)</span>
                <span className="text-[11px] font-mono font-bold text-white block truncate tracking-wider" style={{ color: '#ffffff' }}>
                  {enterprise.ai || '—'}
                </span>
              </div>
            </div>

            {/* Metric 5: Exercice */}
            <div 
              className="group/card bg-white/[0.12] hover:bg-white/[0.20] backdrop-blur-xl px-2.5 py-2 rounded-xl border border-white/20 hover:border-white/40 transition-all duration-200 flex items-center gap-2.5 min-w-[115px] sm:min-w-[125px] shadow-sm relative overflow-hidden"
              style={{ 
                boxShadow: '0 4px 12px -3px rgba(0, 0, 0, 0.15), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)',
                color: '#ffffff' 
              }}
            >
              <div className="p-1.5 bg-white/15 rounded-lg text-white shrink-0 border border-white/20 shadow-inner">
                <Calendar className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="min-w-0 text-white" style={{ color: '#ffffff' }}>
                <span className="block text-[9px] text-white font-bold uppercase tracking-wider" style={{ color: '#ffffff' }}>
                  Exercice
                </span>
                <span className="text-[11px] font-bold font-mono text-white block truncate tracking-tight" style={{ color: '#ffffff' }}>
                  {enterprise.exercice}
                </span>
              </div>
            </div>

            {/* Metric 6: Regime */}
            <div 
              className="group/card bg-white/[0.12] hover:bg-white/[0.20] backdrop-blur-xl px-2.5 py-2 rounded-xl border border-white/20 hover:border-white/40 transition-all duration-200 flex items-center gap-2.5 min-w-[115px] sm:min-w-[125px] shadow-sm"
              style={{ 
                boxShadow: '0 4px 12px -3px rgba(0, 0, 0, 0.15), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)',
                color: '#ffffff' 
              }}
            >
              <div className="p-1.5 bg-white/15 rounded-lg text-white shrink-0 border border-white/20 shadow-inner">
                <Award className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="min-w-0 text-white" style={{ color: '#ffffff' }}>
                <span className="block text-[9px] text-white font-bold uppercase tracking-wider" style={{ color: '#ffffff' }}>{t('dashboard.regime')}</span>
                <span className="text-[11px] font-bold text-white block truncate tracking-tight" style={{ color: '#ffffff' }}>
                  {enterprise.regime === 'REEL' ? 'Régime du Réel' : \`IFU (\${enterprise.ifuRate}%)\`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>`;

const replacementContent = `      {/* Welcome Banner - Ultra-Refined Executive Design */}
      <div className="relative rounded-2xl p-6 sm:p-8 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800/80 shadow-sm transition-all duration-300">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-8">
          {/* Left: Enterprise title & summary */}
          <div className="space-y-4 max-w-xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-lg text-[10px] font-black tracking-widest uppercase border border-emerald-200 dark:border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                SCF Algérien
              </span>
              
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 rounded-lg text-[10px] font-black tracking-widest uppercase border border-zinc-200 dark:border-zinc-800">
                <Calendar className="w-3.5 h-3.5" />
                Exercice {enterprise.exercice}
              </span>
              
              <button 
                onClick={() => onSetTab('PRESENTATION')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-100 text-white dark:text-zinc-900 rounded-lg text-[10px] font-black tracking-widest uppercase shadow-sm transition-colors cursor-pointer"
                title="Découvrir la présentation complète et le guide SCF"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                Guide & Présentation
              </button>
            </div>
            
            <div className="flex items-start sm:items-center gap-4">
              <div className="hidden sm:flex p-3.5 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-black font-sans tracking-tight text-zinc-900 dark:text-white leading-tight">
                  {enterprise.nom}
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed font-medium">
                  {t('dashboard.welcome')}
                </p>
              </div>
            </div>
          </div>
          
          {/* Right: Clean Metric Badges Grid (NIF, RC, NIS, AI, Exercice, Régime) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full xl:w-auto shrink-0">
            {/* Metric 1: NIF */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 min-w-[140px]">
              <div className="p-2 bg-white dark:bg-zinc-800 rounded-lg text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 shadow-sm shrink-0">
                <Fingerprint className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-[9px] text-zinc-500 dark:text-zinc-400 font-black uppercase tracking-widest">NIF</span>
                <span className="text-xs font-mono font-bold text-zinc-900 dark:text-white block truncate">
                  {enterprise.nif || '—'}
                </span>
              </div>
            </div>
            
            {/* Metric 2: RC */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 min-w-[140px]">
              <div className="p-2 bg-white dark:bg-zinc-800 rounded-lg text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 shadow-sm shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-[9px] text-zinc-500 dark:text-zinc-400 font-black uppercase tracking-widest">RC</span>
                <span className="text-xs font-mono font-bold text-zinc-900 dark:text-white block truncate">
                  {enterprise.rc || '—'}
                </span>
              </div>
            </div>
            
            {/* Metric 3: NIS */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 min-w-[140px]">
              <div className="p-2 bg-white dark:bg-zinc-800 rounded-lg text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 shadow-sm shrink-0">
                <Hash className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-[9px] text-zinc-500 dark:text-zinc-400 font-black uppercase tracking-widest">NIS</span>
                <span className="text-xs font-mono font-bold text-zinc-900 dark:text-white block truncate">
                  {enterprise.nis || '—'}
                </span>
              </div>
            </div>
            
            {/* Metric 4: AI */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 min-w-[140px]">
              <div className="p-2 bg-white dark:bg-zinc-800 rounded-lg text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 shadow-sm shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-[9px] text-zinc-500 dark:text-zinc-400 font-black uppercase tracking-widest">AI</span>
                <span className="text-xs font-mono font-bold text-zinc-900 dark:text-white block truncate">
                  {enterprise.ai || '—'}
                </span>
              </div>
            </div>
            
            {/* Metric 5: Exercice */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 min-w-[140px]">
              <div className="p-2 bg-white dark:bg-zinc-800 rounded-lg text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 shadow-sm shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-[9px] text-zinc-500 dark:text-zinc-400 font-black uppercase tracking-widest">Exercice</span>
                <span className="text-xs font-mono font-bold text-zinc-900 dark:text-white block truncate">
                  {enterprise.exercice}
                </span>
              </div>
            </div>
            
            {/* Metric 6: Regime */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 min-w-[140px]">
              <div className="p-2 bg-emerald-100 dark:bg-emerald-500/20 rounded-lg text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 shadow-sm shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-[9px] text-zinc-500 dark:text-zinc-400 font-black uppercase tracking-widest">{t('dashboard.regime')}</span>
                <span className="text-xs font-bold text-zinc-900 dark:text-white block truncate">
                  {enterprise.regime === 'REEL' ? 'Réel' : \`IFU (\${enterprise.ifuRate}%)\`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>`;

if (content.includes(targetContent)) {
  content = content.replace(targetContent, replacementContent);
  fs.writeFileSync('src/components/Dashboard.tsx', content);
  console.log('REPLACEMENT SUCCESS');
} else {
  console.log('TARGET NOT FOUND. FALLBACK TO SPLIT REPLACEMENT.');
}
