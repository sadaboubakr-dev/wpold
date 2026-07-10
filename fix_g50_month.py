import re
content = open('src/components/G50.tsx').read()
old_month = '<div className="text-left text-[9px] mt-2">Mois/trimestre ..........................</div>'
new_month = '<div className="text-left text-[9px] mt-2">Mois/trimestre <span className="font-black font-mono ml-1">{monthsFr[parseInt(monthStr) - 1].toUpperCase()}</span></div>'
content = content.replace(old_month, new_month)

old_year = '<div className="text-left text-[9px]">Année .....................................</div>'
new_year = '<div className="text-left text-[9px]">Année <span className="font-black font-mono ml-1">{yearStr}</span></div>'
content = content.replace(old_year, new_year)

open('src/components/G50.tsx', 'w').write(content)
