import re
content = open('src/components/G50.tsx').read()

# Replace NIN with NIS
content = content.replace("NIN (N° d'identification Nationale)", "NIS (N° d'identification Statistique)")
content = content.replace("enterprise.nin", "enterprise.nis") # if there was any
# In the NIF/NIS grid
content = content.replace('<div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print:gap-0.5">', '<div className="grid grid-cols-2 gap-2 print:gap-0.5">')
# For the AI/Forme Juridique grid, let's also make it print:grid-cols-3
content = content.replace('<div className="grid grid-cols-1 md:grid-cols-3 gap-4 print:gap-0.5">', '<div className="grid grid-cols-3 gap-2 print:gap-0.5">')
# For the Nom/Activité grid
content = content.replace('<div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:gap-0.5 pt-1 print:pt-0">', '<div className="grid grid-cols-2 gap-2 print:gap-0.5 pt-1 print:pt-0">')

open('src/components/G50.tsx', 'w').write(content)
