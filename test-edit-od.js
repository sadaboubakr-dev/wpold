import { db, schema } from './src/db/index.ts';
import { eq } from 'drizzle-orm';
async function run() {
  try {
    await db.update(schema.ecritures).set({ journal: "OD font-semibold" }).where(eq(schema.ecritures.id, 'test'));
  } catch(e) {
    console.error(e.message);
  }
  process.exit(0);
}
run();
