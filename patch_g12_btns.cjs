const fs = require('fs');
let code = fs.readFileSync('src/components/G12.tsx', 'utf8');

const tabBtns = `
      <div className="flex justify-between items-center bg-white p-4 border border-gray-200 rounded-xl shadow-sm mb-6 print:hidden">
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab('form')}
            className={\`px-4 py-2 text-sm font-semibold rounded-lg \${subTab === 'form' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}\`}
          >
            Formulaire G12
          </button>
          <button
            onClick={() => setSubTab('history')}
            className={\`px-4 py-2 text-sm font-semibold rounded-lg flex items-center gap-2 \${subTab === 'history' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}\`}
          >
            <History className="w-4 h-4" /> Liste des G12
          </button>
        </div>
        <button
          onClick={handleSaveDeclaration}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50"
        >
          {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Enregistrer G12
        </button>
      </div>

      {subTab === 'history' ? (
        <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-8">
          <h2 className="text-xl font-black text-gray-900 mb-6">Historique des déclarations G12</h2>
          {declarations.length === 0 ? (
            <div className="text-center text-gray-500 py-10">Aucune déclaration G12 enregistrée.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {declarations.map((dec, i) => (
                <div key={dec.id || i} className="border border-gray-200 p-5 rounded-xl">
                  <div className="flex justify-between items-center mb-4">
                    <span className="bg-primary/10 text-primary font-bold px-3 py-1 rounded-full text-sm">Année {dec.year}</span>
                    <span className="text-sm text-gray-500">{new Date(dec.dateDeclaration).toLocaleDateString()}</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-gray-600"><span>Chiffre d'Affaire Total:</span> <span className="font-semibold text-gray-900">{(dec.salesTurnover + dec.servicesTurnover).toLocaleString('fr-DZ')} DA</span></div>
                    <div className="flex justify-between text-gray-600 border-t pt-2 mt-2 font-bold text-primary"><span>Impôt Total (IFU):</span> <span>{dec.totalTax.toLocaleString('fr-DZ')} DA</span></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
`;

code = code.replace('<div className="max-w-5xl mx-auto space-y-6">', '<div className="max-w-5xl mx-auto space-y-6">\n' + tabBtns);
code = code.replace("      </div>\n    </div>\n  );\n}", "      </div>\n      )}\n    </div>\n  );\n}");

fs.writeFileSync('src/components/G12.tsx', code);
