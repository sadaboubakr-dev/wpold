import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

const targetContent = `      {/* Welcome Banner - Ultra-Refined Executive Design */}
      <div className="relative rounded-2xl p-6 sm:p-8 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800/80 shadow-sm transition-all duration-300">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-8">
          {/* Left: Enterprise title & summary */}
          <div className="space-y-4 max-w-xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-lg text-[10px] font-black tracking-widest uppercase border border-emerald-200 dark:border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Système Comptable Financier (SCF) Algérien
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

const replacementContent = `      {/* Welcome Banner - Smooth Clear Glassmorphism Design */}
      <div className="relative rounded-2xl overflow-hidden p-6 sm:p-8 bg-white/40 dark:bg-zinc-900/40 backdrop-blur-xl border border-white/60 dark:border-zinc-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.1)] transition-all duration-300">
        
        {/* Subtle Ambient Gradients for Glass Effect */}
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/40 via-transparent to-white/10 dark:from-white/5 dark:via-transparent dark:to-transparent pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-emerald-400/10 dark:bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-blue-400/10 dark:bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-8">
          {/* Left: Enterprise title & summary */}
          <div className="space-y-4 max-w-xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50/80 dark:bg-emerald-500/10 backdrop-blur-md text-emerald-700 dark:text-emerald-400 rounded-lg text-[10px] font-black tracking-widest uppercase border border-emerald-200/50 dark:border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                SCF Algérien
              </span>
              
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/60 dark:bg-zinc-800/50 backdrop-blur-md text-zinc-700 dark:text-zinc-300 rounded-lg text-[10px] font-black tracking-widest uppercase border border-white/50 dark:border-zinc-700/50 shadow-sm">
                <Calendar className="w-3.5 h-3.5" />
                Exercice {enterprise.exercice}
              </span>
              
              <button 
                onClick={() => onSetTab('PRESENTATION')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900/90 dark:bg-white/90 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-900 backdrop-blur-md rounded-lg text-[10px] font-black tracking-widest uppercase shadow-sm transition-colors cursor-pointer border border-transparent dark:border-white/20"
                title="Découvrir la présentation complète et le guide SCF"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                Guide & Présentation
              </button>
            </div>
            
            <div className="flex items-start sm:items-center gap-4">
              <div className="hidden sm:flex p-3.5 bg-white/60 dark:bg-zinc-800/50 backdrop-blur-md rounded-xl border border-white/50 dark:border-zinc-700/50 shadow-sm text-zinc-900 dark:text-white shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-black font-sans tracking-tight text-zinc-900 dark:text-white leading-tight">
                  {enterprise.nom}
                </h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed font-medium">
                  {t('dashboard.welcome')}
                </p>
              </div>
            </div>
          </div>
          
          {/* Right: Glass Metric Badges Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full xl:w-auto shrink-0">
            {/* Metric 1: NIF */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/40 dark:bg-zinc-800/30 backdrop-blur-md border border-white/50 dark:border-zinc-700/50 shadow-sm min-w-[140px] hover:bg-white/60 dark:hover:bg-zinc-800/50 transition-colors">
              <div className="p-2 bg-white/80 dark:bg-zinc-700/50 backdrop-blur-md rounded-lg text-zinc-700 dark:text-zinc-300 shadow-sm border border-white/50 dark:border-zinc-600/50 shrink-0">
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
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/40 dark:bg-zinc-800/30 backdrop-blur-md border border-white/50 dark:border-zinc-700/50 shadow-sm min-w-[140px] hover:bg-white/60 dark:hover:bg-zinc-800/50 transition-colors">
              <div className="p-2 bg-white/80 dark:bg-zinc-700/50 backdrop-blur-md rounded-lg text-zinc-700 dark:text-zinc-300 shadow-sm border border-white/50 dark:border-zinc-600/50 shrink-0">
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
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/40 dark:bg-zinc-800/30 backdrop-blur-md border border-white/50 dark:border-zinc-700/50 shadow-sm min-w-[140px] hover:bg-white/60 dark:hover:bg-zinc-800/50 transition-colors">
              <div className="p-2 bg-white/80 dark:bg-zinc-700/50 backdrop-blur-md rounded-lg text-zinc-700 dark:text-zinc-300 shadow-sm border border-white/50 dark:border-zinc-600/50 shrink-0">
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
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/40 dark:bg-zinc-800/30 backdrop-blur-md border border-white/50 dark:border-zinc-700/50 shadow-sm min-w-[140px] hover:bg-white/60 dark:hover:bg-zinc-800/50 transition-colors">
              <div className="p-2 bg-white/80 dark:bg-zinc-700/50 backdrop-blur-md rounded-lg text-zinc-700 dark:text-zinc-300 shadow-sm border border-white/50 dark:border-zinc-600/50 shrink-0">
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
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/40 dark:bg-zinc-800/30 backdrop-blur-md border border-white/50 dark:border-zinc-700/50 shadow-sm min-w-[140px] hover:bg-white/60 dark:hover:bg-zinc-800/50 transition-colors">
              <div className="p-2 bg-white/80 dark:bg-zinc-700/50 backdrop-blur-md rounded-lg text-zinc-700 dark:text-zinc-300 shadow-sm border border-white/50 dark:border-zinc-600/50 shrink-0">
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
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/40 dark:bg-zinc-800/30 backdrop-blur-md border border-white/50 dark:border-zinc-700/50 shadow-sm min-w-[140px] hover:bg-white/60 dark:hover:bg-zinc-800/50 transition-colors">
              <div className="p-2 bg-emerald-50/80 dark:bg-emerald-500/20 backdrop-blur-md rounded-lg text-emerald-700 dark:text-emerald-400 shadow-sm border border-emerald-200/50 dark:border-emerald-500/30 shrink-0">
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
  console.log('TARGET NOT FOUND');
}
