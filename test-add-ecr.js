const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6ImFkbWluQGFjY291bnRpbmcubG9jYWwiLCJyb2xlIjoiQURNSU4iLCJuYW1lIjoiQWRtaW4gVXNlciIsImlhdCI6MTc4Mzg4NzM2OSwiZXhwIjoxNzgzOTczNzY5fQ.6M1Jt3a2U1t6d-9XDA306lB9yfNBWq6PgKfMOE0Oc3o";
async function run() {
  const req = await fetch('http://localhost:3000/api/ecritures', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
    body: JSON.stringify({
      date: '2026-07-12',
      pieceRef: 'TEST-123',
      libelle: 'Test Audit',
      journal: 'OD',
      lignes: [{ compteNumero: '411', debit: 100, credit: 0 }, { compteNumero: '700', debit: 0, credit: 100 }]
    })
  });
  console.log("Add response:", await req.json());
  
  const req2 = await fetch('http://localhost:3000/api/audit', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const auditRes = await req2.json();
  console.log("Audit res:", auditRes.auditLogs.map(l => l.entityType));
  process.exit(0);
}
run();
