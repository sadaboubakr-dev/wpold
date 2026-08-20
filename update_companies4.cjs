const fs = require('fs');
let code = fs.readFileSync('src/components/Companies.tsx', 'utf8');

const handlers = `
  const handleOpenUsersModal = (company: CompanyListItem) => {
    setSelectedCompanyForUsers(company);
    setAuthorizedUserIds(company.authorizedUsers || []);
    setIsUsersModalOpen(true);
  };

  const handleSaveUsers = async () => {
    if (!selectedCompanyForUsers) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(\`/api/companies/\${selectedCompanyForUsers.id}/users\`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: \`Bearer \${token}\`
        },
        body: JSON.stringify({ authorizedUsers: authorizedUserIds })
      });
      if (res.ok) {
        setIsUsersModalOpen(false);
        window.location.reload();
      } else {
        alert('Erreur lors de la mise à jour des utilisateurs');
      }
    } catch (e) {
      alert('Erreur lors de la mise à jour des utilisateurs');
    }
  };
`;

code = code.replace(/const handleOpenNewExerciceModal =/, handlers + '\n  const handleOpenNewExerciceModal =');

fs.writeFileSync('src/components/Companies.tsx', code);
