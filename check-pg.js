import { db, schema } from './src/db/index.ts';
async function run() {
  const ecritures = await db.select().from(schema.ecritures);
  console.log(ecritures.map(e => e.journal));
  process.exit(0);
}
run();
