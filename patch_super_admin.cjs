const fs = require('fs');
let code = fs.readFileSync('src/components/SuperAdminSaaS.tsx', 'utf8');

// 1. Add Icons
code = code.replace(
  'Check as SingleCheckIcon',
  'Check as SingleCheckIcon,\n  HelpOutline as HelpIcon,\n  Send as SendIcon'
);

// 2. Add Tab
code = code.replace(
  '<Tab icon={<SettingsIcon fontSize="small" />} iconPosition="start" label="4. Paramètres Plateforme" />',
  '<Tab icon={<SettingsIcon fontSize="small" />} iconPosition="start" label="4. Paramètres Plateforme" />\n          <Tab icon={<HelpIcon fontSize="small" />} iconPosition="start" label="5. Support & Tickets" />'
);

// 3. Add Ticket states and fetching logic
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
  'const [tabIndex, setTabIndex] = useState(0);',
  'const [tabIndex, setTabIndex] = useState(0);\n' + stateCode
);

// 4. Add Tab 4 UI (at the end before return statement ends... wait, the return statement ends at the bottom of the component)
const tab4UI = `
      {/* TAB 4: SUPPORT TICKETS */}
      {tabIndex === 4 && (
        <Box sx={{ display: 'flex', gap: 2, height: '600px' }}>
          {/* List of Tickets */}
          <Paper sx={{ width: '350px', display: 'flex', flexDirection: 'column', borderRadius: 4, overflow: 'hidden' }}>
            <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider', bgcolor: '#f8fafc' }}>
               <Typography variant="subtitle1" fontWeight="bold">Tickets de Support</Typography>
               <Button size="small" onClick={fetchTickets} sx={{ mt: 1 }}>Rafraîchir</Button>
            </Box>
            <List sx={{ flex: 1, overflowY: 'auto', p: 0 }}>
              {tickets.slice().reverse().map((ticket: any) => (
                <React.Fragment key={ticket.id}>
                  <ListItem 
                    button 
                    selected={selectedTicket?.id === ticket.id}
                    onClick={() => setSelectedTicket(ticket)}
                    sx={{ flexDirection: 'column', alignItems: 'flex-start', p: 2 }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', mb: 0.5 }}>
                      <Typography variant="subtitle2" fontWeight="bold" noWrap sx={{ maxWidth: '70%' }}>
                        {ticket.subject}
                      </Typography>
                      <Chip 
                        label={ticket.status} 
                        size="small" 
                        color={ticket.status === 'OPEN' ? 'error' : ticket.status === 'IN_PROGRESS' ? 'warning' : 'success'} 
                        sx={{ height: 20, fontSize: '0.65rem' }}
                      />
                    </Box>
                    <Typography variant="caption" color="text.secondary">{ticket.userName} • {ticket.priority}</Typography>
                  </ListItem>
                  <Divider />
                </React.Fragment>
              ))}
            </List>
          </Paper>

          {/* Ticket Detail */}
          <Paper sx={{ flex: 1, display: 'flex', flexDirection: 'column', borderRadius: 4, overflow: 'hidden' }}>
            {selectedTicket ? (
              <>
                <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#f8fafc' }}>
                  <Box>
                    <Typography variant="h6" fontWeight="bold">{selectedTicket.subject}</Typography>
                    <Typography variant="body2" color="text.secondary">De: {selectedTicket.userName} | Entreprise: {selectedTicket.companyId}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button variant="outlined" size="small" onClick={() => handleUpdateTicketStatus('IN_PROGRESS')} disabled={selectedTicket.status === 'IN_PROGRESS'}>En Cours</Button>
                    <Button variant="contained" size="small" color="success" onClick={() => handleUpdateTicketStatus('RESOLVED')} disabled={selectedTicket.status === 'RESOLVED'}>Résoudre</Button>
                    <Button variant="contained" size="small" color="inherit" onClick={() => handleUpdateTicketStatus('CLOSED')} disabled={selectedTicket.status === 'CLOSED'}>Fermer</Button>
                  </Box>
                </Box>
                
                <Box sx={{ flex: 1, overflowY: 'auto', p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {selectedTicket.messages.map((msg: any) => (
                    <Box key={msg.id} sx={{ display: 'flex', flexDirection: 'column', alignItems: msg.isAdminResponse ? 'flex-end' : 'flex-start' }}>
                      <Box sx={{ 
                        maxWidth: '75%', 
                        p: 2, 
                        borderRadius: 3, 
                        bgcolor: msg.isAdminResponse ? '#00964b' : '#f1f5f9',
                        color: msg.isAdminResponse ? 'white' : 'text.primary'
                      }}>
                        <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block', mb: 1, opacity: 0.8 }}>
                          {msg.senderName} {msg.isAdminResponse ? '(Vous)' : ''}
                        </Typography>
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{msg.message}</Typography>
                      </Box>
                      <Typography variant="caption" sx={{ mt: 0.5, color: 'text.secondary' }}>
                        {new Date(msg.createdAt).toLocaleString('fr-DZ')}
                      </Typography>
                    </Box>
                  ))}
                </Box>

                <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider', display: 'flex', gap: 2, bgcolor: '#f8fafc' }}>
                  <TextField 
                    fullWidth 
                    placeholder="Répondre au ticket..." 
                    multiline 
                    maxRows={4} 
                    value={replyMessage}
                    onChange={e => setReplyMessage(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleReplyTicket())}
                  />
                  <Button 
                    variant="contained" 
                    endIcon={<SendIcon />} 
                    disabled={!replyMessage.trim()}
                    onClick={handleReplyTicket}
                    sx={{ borderRadius: 2 }}
                  >
                    Envoyer
                  </Button>
                </Box>
              </>
            ) : (
              <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'text.disabled' }}>
                <Typography>Sélectionnez un ticket pour voir les détails</Typography>
              </Box>
            )}
          </Paper>
        </Box>
      )}
`;

code = code.replace(
  '    </Box>\n  );\n}\n',
  tab4UI + '\n    </Box>\n  );\n}\n'
);

fs.writeFileSync('src/components/SuperAdminSaaS.tsx', code);
console.log('SuperAdminSaaS.tsx patched with Support Tickets');
