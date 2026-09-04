import re

with open('src/components/G50.tsx', 'r') as f:
    content = f.read()

# I will find the exact start and end to replace the `subTab === 'form'` section layout.
start_str = """        {subTab === 'form' && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 print:hidden">
            {/* Left Sidebar Controls (BilanTCR Style) */}
            <div className="lg:col-span-1 space-y-4 print:hidden">
              <div className="bg-white/90 dark:bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-slate-200 dark:border-zinc-800/80 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-3">
                  <h3 className="font-black text-primary text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-primary" />
                    Ajustements & Paramètres G50
                  </h3>
                  <Sparkles className="w-4 h-4 text-primary" />
                </div>"""

end_str = """                </div>
              </div>
            </div>

            {/* Right Main Area (Document View matching BilanTCR) */}
            <div className="lg:col-span-3 bg-white/90 dark:bg-zinc-900/40 backdrop-blur-md border border-slate-200 dark:border-zinc-800/80 rounded-2xl p-6 sm:p-8 space-y-6 relative overflow-hidden shadow-xs print:bg-white print:text-black print:border-none print:shadow-none print:p-0">"""

new_content = """        {subTab === 'form' && (
          <div className="flex flex-col gap-6 print:hidden">
            {/* Top Parameters Area */}
            <div className="w-full space-y-4 print:hidden">
              <div className="bg-white/90 dark:bg-zinc-900/40 backdrop-blur-md p-5 rounded-2xl border border-slate-200 dark:border-zinc-800/80 shadow-xs space-y-4 transition-all">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-3">
                  <h3 className="font-black text-primary text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-primary" />
                    Ajustements & Paramètres G50
                  </h3>
                  <button
                    onClick={() => setIsSettingsExpanded(!isSettingsExpanded)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                  >
                    {isSettingsExpanded ? (
                      <>
                        Réduire <ChevronUp className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      <>
                        Afficher <ChevronDown className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>

                {isSettingsExpanded && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                    {/* Format Section */}
                    <div>
                      <label className="text-[10px] font-black text-slate-500 dark:text-zinc-400 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                        <LayoutDashboard className="w-3.5 h-3.5 text-primary" />
                        Format de Présentation
                      </label>
                      <div className="flex bg-slate-100 dark:bg-zinc-950 p-1 rounded-xl border border-slate-200 dark:border-zinc-850">
                        <button
                          onClick={() => setFormLayout('clean')}
                          className={`flex-1 text-xs font-bold py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            formLayout === 'clean' ? 'bg-primary text-white shadow-xs' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <LayoutDashboard className="w-3.5 h-3.5" />
                          Moderne
                        </button>
                        <button
                          onClick={() => setFormLayout('official')}
                          className={`flex-1 text-xs font-bold py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            formLayout === 'official' ? 'bg-primary text-white shadow-xs' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          Cerfa (10P)
                        </button>
                      </div>
                      
                      <div className="mt-4 text-[10px] text-slate-500 dark:text-zinc-500 leading-relaxed flex items-start gap-1.5">
                        <Info className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        <span><span className="font-bold text-slate-700 dark:text-zinc-400">Norme Réglementaire :</span> La déclaration série G n°50 doit être déposée et acquittée au plus tard le 20 du mois civil suivant.</span>
                      </div>
                    </div>

                    {/* Inputs Section */}
                    <div className="space-y-3">
                      <div>
                        <label className="text-[10px] font-black text-slate-500 dark:text-zinc-400 mb-1 uppercase tracking-wider flex items-center gap-1">
                          <Percent className="w-3 h-3 text-primary" />
                          Taux TAP (%) <span className="text-slate-400 dark:text-zinc-500 font-normal">(LF 2024: 0%)</span>
                        </label>
                        <input
                          type="number"
                          value={tapRate}
                          onChange={e => setTapRate(parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 focus:border-primary focus:ring-2 focus:ring-primary/10 focus:outline-none rounded-xl p-2.5 text-slate-900 dark:text-zinc-100 text-xs font-mono font-bold transition-all shadow-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-black text-slate-500 dark:text-zinc-400 mb-1 uppercase tracking-wider flex items-center gap-1">
                            <Receipt className="w-3 h-3 text-primary" />
                            Crédit TVA
                          </label>
                          <input
                            type="number"
                            value={previousTvaCredit}
                            onChange={e => setPreviousTvaCredit(parseFloat(e.target.value) || 0)}
                            className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 focus:border-primary focus:ring-2 focus:ring-primary/10 focus:outline-none rounded-xl p-2.5 text-slate-900 dark:text-zinc-100 text-xs font-mono font-bold transition-all shadow-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-slate-500 dark:text-zinc-400 mb-1 uppercase tracking-wider flex items-center gap-1">
                            <Users className="w-3 h-3 text-primary" />
                            IRG/Salaires
                          </label>
                          <input
                            type="number"
                            value={irgSalaires}
                            onChange={e => setIrgSalaires(parseFloat(e.target.value) || 0)}
                            className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 focus:border-primary focus:ring-2 focus:ring-primary/10 focus:outline-none rounded-xl p-2.5 text-slate-900 dark:text-zinc-100 text-xs font-mono font-bold transition-all shadow-xs"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Quick Calculation Summary */}
                    <div className="p-3.5 bg-slate-50 dark:bg-zinc-950/80 rounded-xl border border-slate-200 dark:border-zinc-850 space-y-2 text-xs font-mono shadow-xs h-full">
                      <div className="text-[10px] font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-2 font-sans flex items-center gap-1.5">
                        <Calculator className="w-3.5 h-3.5 text-primary" />
                        Synthèse Fiscale Calculée
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">TVA Collectée :</span>
                          <span className="text-slate-900 dark:text-zinc-200 font-bold">{tvaCollectee.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">TVA Déductible :</span>
                          <span className="text-slate-900 dark:text-zinc-200 font-bold">{tvaDeductible.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">TVA Nette Due :</span>
                          <span className="text-slate-900 dark:text-zinc-200 font-bold">{tvaDue.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">TAP Due :</span>
                          <span className="text-slate-900 dark:text-zinc-200 font-bold">{tapTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA</span>
                        </div>
                      </div>
                      <div className="pt-2 mt-2 border-t border-slate-200 dark:border-zinc-800 flex justify-between font-black text-primary items-center">
                        <span>TOTAL G50 :</span>
                        <span className="text-sm">{totalG50Payment.toLocaleString(undefined, { minimumFractionDigits: 2 })} DA</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Main Area (Document View matching BilanTCR) */}
            <div className="w-full bg-white/90 dark:bg-zinc-900/40 backdrop-blur-md border border-slate-200 dark:border-zinc-800/80 rounded-2xl p-6 sm:p-8 space-y-6 relative overflow-hidden shadow-xs print:bg-white print:text-black print:border-none print:shadow-none print:p-0">"""

if start_str in content and end_str in content:
    start_idx = content.find(start_str)
    end_idx = content.find(end_str) + len(end_str)
    
    modified_content = content[:start_idx] + new_content + content[end_idx:]
    with open('src/components/G50.tsx', 'w') as f:
        f.write(modified_content)
    print("Replaced successfully!")
else:
    print("Could not find start or end string")
