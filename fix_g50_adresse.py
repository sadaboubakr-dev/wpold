import re
content = open('src/components/G50.tsx').read()
old_adresse = "{enterprise.adresse || 'Cité des 500 Logements, Alger'}"
new_adresse = "{[enterprise.adresse, enterprise.commune, enterprise.daira, enterprise.wilaya].filter(Boolean).join(', ') || 'Cité des 500 Logements, Alger'}"
content = content.replace(old_adresse, new_adresse)

old_adresse2 = "{enterprise.adresse || 'Algérie'}"
new_adresse2 = "{[enterprise.adresse, enterprise.commune, enterprise.daira, enterprise.wilaya].filter(Boolean).join(', ') || 'Algérie'}"
content = content.replace(old_adresse2, new_adresse2)

open('src/components/G50.tsx', 'w').write(content)
