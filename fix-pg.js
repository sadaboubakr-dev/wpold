import { db, schema } from './src/db/index.ts';
import { like } from 'drizzle-orm';

async function fix() {
  const ecritures = await db.select().from(schema.ecritures).where(like(schema.ecritures.journal, '%font-semibold%'));
  console.log("Found:", ecritures.length);
  for (const e of ecritures) {
    const correct = e.journal.split(' ')[0];
    await db.update(schema.ecritures).set({ journal: correct }).where(like(schema.ecritures.id, e.id));
  }
  console.log("Fixed.");
  process.exit(0);
}
fix();
