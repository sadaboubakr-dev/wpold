const fs = require('fs');
let code = fs.readFileSync('src/components/G50.tsx', 'utf8');

const fetchCode = `
  const [declarations, setDeclarations] = useState<DeclarationG50[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetch('/api/declarations-g50')
      .then(r => r.json())
      .then(data => setDeclarations(data || []))
      .catch(e => console.error('Failed to fetch declarations', e));
  }, []);

  const handleSaveDeclaration = async () => {
    if (!window.confirm('Voulez-vous enregistrer cette déclaration G50 ?')) return;
    setIsSaving(true);
    try {
      const payload = {
        month: selectedMonth,
        chiffreAffaire: stats.chiffreAffaireNet,
        tap: stats.tapTotal,
        tvaCollectee: stats.tvaCollectee,
        tvaDeductible: stats.tvaDeductible,
        tvaAPayer: tvaPaiement,
        irgSalaires: irgSalaires,
        totalAPayer: tvaPaiement + irgSalaires + stats.tapTotal,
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

  const handleExportPDF = async () => {
`;

code = code.replace('  const handleExportPDF = async () => {', fetchCode);
fs.writeFileSync('src/components/G50.tsx', code);
