const fs = require('fs');
let code = fs.readFileSync('src/components/G12.tsx', 'utf8');

const saveFunc = `
  const handleSaveDeclaration = async () => {
    if (!window.confirm('Voulez-vous enregistrer cette déclaration G12 ?')) return;
    setIsSaving(true);
    try {
      const payload = {
        year: fiscalYear,
        salesTurnover: salesTurnover,
        servicesTurnover: servicesTurnover,
        salesTax: salesTax,
        servicesTax: servicesTax,
        totalTax: totalIfuTax,
        status: 'FINAL'
      };
      const res = await fetch('/api/declarations-g12', {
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

code = code.replace("  const handleRefill = () => {", saveFunc + "\n  const handleRefill = () => {");
fs.writeFileSync('src/components/G12.tsx', code);
