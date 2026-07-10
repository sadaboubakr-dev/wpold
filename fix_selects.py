import re

def update_file(filename):
    content = open(filename).read()
    
    # 1. Add import
    import_stmt = "import { getWilayas, getDairasByWilayaId, getCommunesByWilayaId, getCommunesByDairaId } from 'algeria-locations';\n"
    if 'algeria-locations' not in content:
        content = content.replace("import React,", import_stmt + "import React,")
        if import_stmt not in content:
            content = import_stmt + content

    # 2. Add helper states or just compute them directly in the component.
    # Actually, we can just compute them on the fly based on the current string values.
    helpers = """
  // Algeria Locations Helpers
  const wilayasList = getWilayas();
  const selectedWilayaObj = wilayasList.find(w => w.name === wilaya || w.code + ' - ' + w.name === wilaya);
  const dairasList = selectedWilayaObj ? getDairasByWilayaId(selectedWilayaObj.id) : [];
  const selectedDairaObj = dairasList.find(d => d.name === daira);
  const communesList = selectedDairaObj ? getCommunesByDairaId(selectedDairaObj.id) : (selectedWilayaObj ? getCommunesByWilayaId(selectedWilayaObj.id) : []);
"""
    # Let's place helpers right before the return statement of the component.
    # We'll search for 'return (' and insert it before the first one. Wait, in Companies it's 'return (' but there are multiple.
    
    # We can just replace the inputs with selects.
    wilaya_input = """<input
                  type="text"
                  placeholder="Ex. 16 - Alger"
                  value={wilaya}
                  onChange={(e) => setWilaya(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                />"""
    wilaya_select = """<select
                  value={wilaya}
                  onChange={(e) => {
                    setWilaya(e.target.value);
                    setDaira('');
                    setCommune('');
                  }}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                >
                  <option value="">Sélectionner une wilaya</option>
                  {wilayasList.map(w => (
                    <option key={w.id} value={w.name}>{w.code} - {w.name}</option>
                  ))}
                </select>"""
                
    daira_input = """<input
                  type="text"
                  placeholder="Ex. Sidi M'Hamed"
                  value={daira}
                  onChange={(e) => setDaira(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                />"""
    daira_select = """<select
                  value={daira}
                  onChange={(e) => {
                    setDaira(e.target.value);
                    setCommune('');
                  }}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  disabled={!wilaya}
                >
                  <option value="">Sélectionner une daïra</option>
                  {dairasList.map(d => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>"""
                
    commune_input = """<input
                  type="text"
                  placeholder="Ex. Alger Centre"
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                />"""
    commune_select = """<select
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  disabled={!wilaya}
                >
                  <option value="">Sélectionner une commune</option>
                  {communesList.map(c => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>"""

    if 'wilayasList.map' not in content:
        # insert helpers
        # We need to insert helpers inside the component. 
        # Both components have a lot of states. Let's just put it near the inputs.
        # Actually, it's safer to put it right before `<div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:col-span-2">`
        # Because we can put an IIFE or just insert it inside the render block.
        
        helpers_div = f"""
        {{(() => {{
          const wilayasList = getWilayas();
          const selectedWilayaObj = wilayasList.find(w => w.name === wilaya || w.code + ' - ' + w.name === wilaya);
          const dairasList = selectedWilayaObj ? getDairasByWilayaId(selectedWilayaObj.id) : [];
          const selectedDairaObj = dairasList.find(d => d.name === daira);
          const communesList = selectedDairaObj ? getCommunesByDairaId(selectedDairaObj.id) : (selectedWilayaObj ? getCommunesByWilayaId(selectedWilayaObj.id) : []);
          return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:col-span-2">
              <div>
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Wilaya</label>
                {wilaya_select}
              </div>
              <div>
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Daïra</label>
                {daira_select}
              </div>
              <div>
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Commune</label>
                {commune_select}
              </div>
            </div>
          );
        }})()}}
"""
        old_div = """<div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:col-span-2">
                <div>
                  <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Wilaya</label>
                  <input
                    type="text"
                    placeholder="Ex. 16 - Alger"
                    value={wilaya}
                    onChange={(e) => setWilaya(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Daïra</label>
                  <input
                    type="text"
                    placeholder="Ex. Sidi M'Hamed"
                    value={daira}
                    onChange={(e) => setDaira(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Commune</label>
                  <input
                    type="text"
                    placeholder="Ex. Alger Centre"
                    value={commune}
                    onChange={(e) => setCommune(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                  />
                </div>
              </div>"""

        if old_div in content:
            content = content.replace(old_div, helpers_div)
        else:
            # Maybe Settings has a slightly different indentation
            old_div_settings = """<div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:col-span-2">
              <div>
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Wilaya</label>
                <input
                  type="text"
                  placeholder="Ex. 16 - Alger"
                  value={wilaya}
                  onChange={(e) => setWilaya(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Daïra</label>
                <input
                  type="text"
                  placeholder="Ex. Sidi M'Hamed"
                  value={daira}
                  onChange={(e) => setDaira(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-zinc-400 mb-1.5 uppercase tracking-wider">Commune</label>
                <input
                  type="text"
                  placeholder="Ex. Alger Centre"
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-zinc-100 text-xs focus:outline-none focus:border-primary font-bold transition-all"
                />
              </div>
            </div>"""
            content = content.replace(old_div_settings, helpers_div)

    open(filename, 'w').write(content)

update_file('src/components/Companies.tsx')
update_file('src/components/Settings.tsx')
