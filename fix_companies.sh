sed -i -e '/app.post('"'"'\/api\/companies'"'"', authenticateToken, (req: any, res) => {/a \  const fullDb = readFullDB();' server.ts
sed -i -e '/const fullDb = readFullDB();$/d' server.ts
