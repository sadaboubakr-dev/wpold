const { db, schema } = require('./src/db/index.js');
const { eq } = require('drizzle-orm');

async function fix() {
  try {
    await db.update(schema.users).set({ role: 'ADMIN' }).where(eq(schema.users.role, 'VIEWER'));
    console.log("Upgraded viewers to admin.");
  } catch(e) {
    console.error(e);
  }
}
fix();
