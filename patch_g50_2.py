import re

with open("src/components/G50.tsx", "r") as f:
    content = f.read()

# Add header back to case 2
content = content.replace('      case 2:\n        return (\n          <div className="space-y-6 print:space-y-0.5">\n            {/* Traitements et salaires */}', '      case 2:\n        return (\n          <div className="space-y-6 print:space-y-0.5">\n            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-800 print:border-[#164e8c]">\n              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[7.5px]">Série G N° 50 (2025) - PAGE 2</span>\n              <h3 className="text-xs font-black uppercase text-[#007A3D] dark:text-[#007A3D] tracking-wider print:text-zinc-900 print:text-[7.5px]">\n                TRAITEMENTS ET SALAIRES & SOLDE DE LIQUIDATION IRG / PROFESSIONNEL\n              </h3>\n            </div>\n            {/* Traitements et salaires */}')

# Add header back to case 3
content = content.replace('      case 3:\n        return (\n          <div className="space-y-6 print:space-y-0.5">\n            <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">', '      case 3:\n        return (\n          <div className="space-y-6 print:space-y-0.5">\n            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-800 print:border-[#164e8c]">\n              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest print:text-zinc-800 print:text-[7.5px]">Série G N° 50 (2025) - PAGE 3</span>\n              <h3 className="text-xs font-black uppercase text-[#007A3D] dark:text-[#007A3D] tracking-wider print:text-zinc-900 print:text-[7.5px]">\n                IMPOT SUR LES BENEFICES DES SOCIETES (IBS)\n              </h3>\n            </div>\n            <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">')

with open("src/components/G50.tsx", "w") as f:
    f.write(content)
