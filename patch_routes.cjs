const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const ticketRoutes = `
// ==================== SUPPORT TICKETS ====================

// Get tickets (Super Admin sees all, Admin sees company tickets)
app.get('/api/tickets', authenticateToken, (req: any, res) => {
  const fullDb = readFullDB();
  const isSuperAdmin = isSuperAdminUser(req.user);
  
  if (!fullDb.supportTickets) fullDb.supportTickets = [];
  
  if (isSuperAdmin) {
    return res.json({ success: true, tickets: fullDb.supportTickets });
  } else {
    // Admin user: return tickets for their active company (from headers or context)
    // Actually we can just return tickets created by this user or users in their company
    const userTickets = fullDb.supportTickets.filter((t: any) => t.userId === req.user.id);
    return res.json({ success: true, tickets: userTickets });
  }
});

// Create a new ticket
app.post('/api/tickets', authenticateToken, (req: any, res) => {
  const fullDb = readFullDB();
  if (!fullDb.supportTickets) fullDb.supportTickets = [];
  
  const { subject, message, priority, companyId } = req.body;
  if (!subject || !message) {
    return res.status(400).json({ error: 'Sujet et message requis.' });
  }
  
  const newTicket = {
    id: 'TICK-' + Date.now(),
    companyId: companyId || fullDb.activeCompanyId,
    userId: req.user.id,
    userName: req.user.name || req.user.email,
    subject,
    status: 'OPEN',
    priority: priority || 'MEDIUM',
    messages: [
      {
        id: 'MSG-' + Date.now(),
        senderId: req.user.id,
        senderName: req.user.name || req.user.email,
        message,
        createdAt: new Date().toISOString(),
        isAdminResponse: isSuperAdminUser(req.user)
      }
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  fullDb.supportTickets.push(newTicket);
  writeFullDB(fullDb);
  res.json({ success: true, ticket: newTicket });
});

// Add message to a ticket
app.post('/api/tickets/:id/messages', authenticateToken, (req: any, res) => {
  const fullDb = readFullDB();
  if (!fullDb.supportTickets) fullDb.supportTickets = [];
  
  const ticketId = req.params.id;
  const { message } = req.body;
  
  const ticket = fullDb.supportTickets.find((t: any) => t.id === ticketId);
  if (!ticket) return res.status(404).json({ error: 'Ticket non trouvé.' });
  
  const isSuperAdmin = isSuperAdminUser(req.user);
  if (!isSuperAdmin && ticket.userId !== req.user.id) {
    return res.status(403).json({ error: 'Accès refusé.' });
  }
  
  const newMessage = {
    id: 'MSG-' + Date.now(),
    senderId: req.user.id,
    senderName: req.user.name || req.user.email,
    message,
    createdAt: new Date().toISOString(),
    isAdminResponse: isSuperAdmin
  };
  
  ticket.messages.push(newMessage);
  ticket.updatedAt = new Date().toISOString();
  
  if (isSuperAdmin) {
    ticket.status = 'IN_PROGRESS';
  }
  
  writeFullDB(fullDb);
  res.json({ success: true, ticket });
});

// Update ticket status
app.put('/api/tickets/:id/status', authenticateToken, (req: any, res) => {
  const fullDb = readFullDB();
  if (!fullDb.supportTickets) fullDb.supportTickets = [];
  
  const ticketId = req.params.id;
  const { status } = req.body;
  
  const ticket = fullDb.supportTickets.find((t: any) => t.id === ticketId);
  if (!ticket) return res.status(404).json({ error: 'Ticket non trouvé.' });
  
  const isSuperAdmin = isSuperAdminUser(req.user);
  if (!isSuperAdmin && ticket.userId !== req.user.id) {
    return res.status(403).json({ error: 'Accès refusé.' });
  }
  
  ticket.status = status;
  ticket.updatedAt = new Date().toISOString();
  
  writeFullDB(fullDb);
  res.json({ success: true, ticket });
});

// ========================================================
`;

code = code.replace(
  '// 404 for unhandled API routes',
  ticketRoutes + '\n// 404 for unhandled API routes'
);

fs.writeFileSync('server.ts', code);
console.log('Ticket routes added to server.ts');
