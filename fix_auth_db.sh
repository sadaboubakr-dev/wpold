sed -i -e '/let dbUser = fullDb.users.find(u =>/i \          const fullDb = readFullDB();' server.ts
