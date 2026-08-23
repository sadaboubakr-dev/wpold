import { defineConfig } from "prisma/config";

const DEFAULT_DIRECT_URL = 
  process.env.DIRECT_URL || 
  process.env.POSTGRES_URL_NON_POOLING || 
  process.env.DATABASE_URL ||
  "postgres://postgres:59430844%40Sadou@db.vtebnrysnzasnsyoynqf.supabase.co:5432/postgres";

export default defineConfig({
  earlyAccess: true,
  schema: "prisma/schema.prisma",
  datasource: {
    url: DEFAULT_DIRECT_URL,
    directUrl: DEFAULT_DIRECT_URL,
  },
});
