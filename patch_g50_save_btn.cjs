const fs = require('fs');
let code = fs.readFileSync('src/components/G50.tsx', 'utf8');

const saveBtn = `
          <button
            onClick={handleSaveDeclaration}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-green-600/10 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
          >
            {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Enregistrer G50
          </button>
          <button
`;

code = code.replace('          <button\n            onClick={handleExportPDF}', saveBtn + '            onClick={handleExportPDF}');
fs.writeFileSync('src/components/G50.tsx', code);
