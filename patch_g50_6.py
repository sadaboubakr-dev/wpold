with open("src/components/G50.tsx", "r") as f:
    content = f.read()

# Fix 1
content = content.replace("enterprise.activite || 'Services du Numérique / Conseil'", "'Services du Numérique / Conseil'")

# Fix 2 (E2M95_amt missing)
content = content.replace("{renderOfficialRow('E2M95', '- Plus-values de cession d’actions ou de parts sociales réalisées par des personnes physiques non résidentes (pays conventionnés)', 'E2M95_base', '...%', E2M95_amt)}", "{renderOfficialRow('E2M95', '- Plus-values de cession d’actions ou de parts sociales réalisées par des personnes physiques non résidentes (pays conventionnés)', 'E2M95_base', '...%', 0, true)}")

with open("src/components/G50.tsx", "w") as f:
    f.write(content)
