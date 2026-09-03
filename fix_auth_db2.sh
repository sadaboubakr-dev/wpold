sed -i -e '/const dbUser = fullDb.users.find(u =>/i \    const fullDb = readFullDB();' server.ts
