import { db, schema } from './src/db/index.ts';
async function run() {
  const users = await db.select().from(schema.users);
  console.log(users);
  process.exit(0);
}
run();
