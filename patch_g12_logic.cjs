const fs = require('fs');
let code = fs.readFileSync('src/components/G12.tsx', 'utf8');

code = code.replace("import { Facture, EnterpriseInfo } from '../types';", "import { Facture, EnterpriseInfo, DeclarationG12 } from '../types';");
code = code.replace("import { Percent, Printer, Info, CheckCircle, FileText, RefreshCw } from 'lucide-react';", "import { Percent, Printer, Info, CheckCircle, FileText, RefreshCw, Save, History, List } from 'lucide-react';");

const insertState = `
  const [subTab, setSubTab] = useState<'form' | 'history'>('form');
  const [declarations, setDeclarations] = useState<DeclarationG12[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetch('/api/declarations-g12')
      .then(r => r.json())
      .then(data => setDeclarations(data || []))
      .catch(e => console.error('Failed to fetch declarations', e));
  }, []);
`;

code = code.replace("  const [servicesRate, setServicesRate] = useState(12);", "  const [servicesRate, setServicesRate] = useState(12);" + insertState);

const saveLogic = `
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
        totalTax: totalTax,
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

code = code.replace("  const handlePrint = () => {", saveLogic + "\n  const handlePrint = () => {");
fs.writeFileSync('src/components/G12.tsx', code);
