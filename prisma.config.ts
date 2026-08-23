import { defineConfig } from "prisma/config";

const DEFAULT_POOLER_URL = (
  process.env.DATABASE_URL || 
  process.env.SUPABASE_POOLER_URL || 
  "postgres://postgres.vtebnrysnzasnsyoynqf:59430844%40Sadou@aws-0-eu-north-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
).replace('aws-0-eu-central-1', 'aws-0-eu-north-1');

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: DEFAULT_POOLER_URL,
  },
});

