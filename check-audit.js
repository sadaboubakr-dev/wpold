import { db, schema } from './src/db/index.ts';
async function run() {
  const logs = await db.select().from(schema.auditLogs);
  console.log(logs.map(l => l.entityType));
  process.exit(0);
}
run();
