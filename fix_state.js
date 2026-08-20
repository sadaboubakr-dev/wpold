import fs from 'fs';

let content = fs.readFileSync('src/App.tsx', 'utf8');

const missingCode = `
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);

  const [companyMenuAnchor, setCompanyMenuAnchor] = useState<null | HTMLElement>(null);
  const isCompanyMenuOpen = Boolean(companyMenuAnchor);
  const handleOpenCompanyMenu = (event: React.MouseEvent<HTMLElement>) => {
    setCompanyMenuAnchor(event.currentTarget);
  };
  const handleCloseCompanyMenu = () => {
    setCompanyMenuAnchor(null);
  };

  const [exerciceMenuAnchor, setExerciceMenuAnchor] = useState<null | HTMLElement>(null);
  const isExerciceMenuOpen = Boolean(exerciceMenuAnchor);
  const handleOpenExerciceMenu = (event: React.MouseEvent<HTMLElement>) => {
    setExerciceMenuAnchor(event.currentTarget);
  };
  const handleCloseExerciceMenu = () => {
    setExerciceMenuAnchor(null);
  };
`;

content = content.replace(/const \[db, setDb\] = useState<DatabaseState \| null>\(null\);/, `const [db, setDb] = useState<DatabaseState | null>(null);\n${missingCode}`);

fs.writeFileSync('src/App.tsx', content);
console.log('ADDED MISSING STATE');
