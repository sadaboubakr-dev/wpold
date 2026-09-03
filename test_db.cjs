const { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.VITE_SUPABASE_URL 
    ? process.env.VITE_SUPABASE_URL.replace('https://', 'postgres://postgres:').replace('.supabase.co', '.supabase.co:6543/postgres')
    : process.env.DATABASE_URL
});
async function main() {
  try {
    const res = await pool.query('SELECT * FROM companies LIMIT 1;');
    console.log("Cols:", res.fields.map(f => f.name));
  } catch (e) {
    console.error(e);
  } finally {
    pool.end();
  }
}
main();
