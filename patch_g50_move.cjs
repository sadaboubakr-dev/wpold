const fs = require('fs');
let code = fs.readFileSync('src/components/G50.tsx', 'utf8');

const regex = /const handleSaveDeclaration = async \(\) => \{[\s\S]*?setIsSaving\(false\);\n    \}\n  \};\n/g;

code = code.replace(regex, '');

const insertStr = `
  const totalG50Payment = tapTax + tvaDue + irgSalaires;

  const handleSaveDeclaration = async () => {
    if (!window.confirm('Voulez-vous enregistrer cette déclaration G50 ?')) return;
    setIsSaving(true);
    try {
      const payload = {
        month: selectedMonth,
        chiffreAffaire: salesHT_19 + salesHT_9,
        tap: tapTax,
        tvaCollectee: tvaCollectee,
        tvaDeductible: tvaDeductible,
        tvaAPayer: tvaDue,
        irgSalaires: irgSalaires,
        totalAPayer: totalG50Payment,
        status: 'FINAL'
      };
      const res = await fetch('/api/declarations-g50', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success && data.declaration) {
        setDeclarations(prev => [...prev, data.declaration]);
        alert('Déclaration enregistrée avec succès !');
        setSubTab('history');
      }
    } catch (e) {
      console.error(e);
      alert('Erreur lors de l\\'enregistrement.');
    } finally {
      setIsSaving(false);
    }
  };
`;

code = code.replace("  const totalG50Payment = tapTax + tvaDue + irgSalaires;", insertStr.trim());
fs.writeFileSync('src/components/G50.tsx', code);
