require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});
async function main() {
  try {
    const res = await pool.query('SELECT * FROM companies LIMIT 1;');
    console.log("Cols:", res.fields.map(f => f.name));
  } catch (e) {
    console.error(e.message);
  } finally {
    pool.end();
  }
}
main();
