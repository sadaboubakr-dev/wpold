import re

# 1. Update server.ts
server = open('server.ts').read()
server = server.replace('adresse, wilaya, daira, commune, nis', 'adresse, wilaya, daira, commune, codesActivite, nis')
server = server.replace('commune: commune || "",', 'commune: commune || "",\n    codesActivite: codesActivite || "",')
open('server.ts', 'w').write(server)

# 2. Update Companies.tsx
companies = open('src/components/Companies.tsx').read()
companies = companies.replace('const [commune, setCommune] = useState(\'\');', 'const [commune, setCommune] = useState(\'\');\n  const [codesActivite, setCodesActivite] = useState(\'\');')
companies = companies.replace('commune,\n      nis', 'commune,\n      codesActivite,\n      nis')
companies = companies.replace('setCommune(\'\');\n      setNis', 'setCommune(\'\');\n      setCodesActivite(\'\');\n      setNis')
# Insert codes activite input after commune
new_input = """
              <div>
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Code(s) d'Activité</label>
                <input
                  type="text"
                  placeholder="Ex. 602231, 602232"
                  value={codesActivite}
                  onChange={(e) => setCodesActivite(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold font-mono transition-all"
                />
              </div>"""
# find NIF input and insert before it
companies = companies.replace("""              <div>
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">NIF (15 chiffres)</label>""", new_input + """\n              <div>
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">NIF (15 chiffres)</label>""")
open('src/components/Companies.tsx', 'w').write(companies)

# 3. Update Settings.tsx
settings = open('src/components/Settings.tsx').read()
settings = settings.replace('const [commune, setCommune] = useState(enterprise.commune || \'\');', 'const [commune, setCommune] = useState(enterprise.commune || \'\');\n  const [codesActivite, setCodesActivite] = useState(enterprise.codesActivite || \'\');')
settings = settings.replace('commune,\n      nif', 'commune,\n      codesActivite,\n      nif')
settings = settings.replace("""            <div>
              <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">NIF (Code fiscal - 15 chiffres)</label>""", new_input + """\n            <div>
              <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">NIF (Code fiscal - 15 chiffres)</label>""")
open('src/components/Settings.tsx', 'w').write(settings)

