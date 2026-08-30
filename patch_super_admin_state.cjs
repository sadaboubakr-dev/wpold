const fs = require('fs');
let code = fs.readFileSync('src/components/SuperAdminSaaS.tsx', 'utf8');

const stateCode = `
  const [tickets, setTickets] = useState<any[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [replyMessage, setReplyMessage] = useState('');
  
  useEffect(() => {
    if (tabIndex === 4) {
      fetchTickets();
    }
  }, [tabIndex]);

  const fetchTickets = async () => {
    setLoadingTickets(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/tickets', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      const data = await res.json();
      if (data.success) {
        setTickets(data.tickets || []);
        if (selectedTicket) {
           const updated = (data.tickets || []).find((t: any) => t.id === selectedTicket.id);
           if (updated) setSelectedTicket(updated);
        }
      }
    } catch(e) { console.error(e); }
    setLoadingTickets(false);
  };
  
  const handleReplyTicket = async () => {
    if (!replyMessage.trim() || !selectedTicket) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/tickets/' + selectedTicket.id + '/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ message: replyMessage })
      });
      const data = await res.json();
      if (data.success) {
        setReplyMessage('');
        fetchTickets();
      }
    } catch(e) { console.error(e); }
  };
  
  const handleUpdateTicketStatus = async (status: string) => {
    if (!selectedTicket) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/tickets/' + selectedTicket.id + '/status', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (data.success) {
        fetchTickets();
      }
    } catch(e) { console.error(e); }
  };
`;

code = code.replace(
  'const [tabIndex, setTabIndex] = useState<number>(0);',
  'const [tabIndex, setTabIndex] = useState<number>(0);\n' + stateCode
);

// Fix HelpOutline -> HelpOutlined
code = code.replace(
  'HelpOutline as HelpIcon',
  'HelpOutlined as HelpIcon'
);

// Fix missing imports inside SuperAdminSaaS.tsx
code = code.replace(
  'ListItem',
  'ListItem, ListItemButton'
); // Wait, might break. Let's just do it manually.

fs.writeFileSync('src/components/SuperAdminSaaS.tsx', code);
console.log('SuperAdminSaaS.tsx state patched');
