import 'dotenv/config'
import { defineConfig } from 'prisma/config'

const cliDatabaseUrl =
  process.env.DIRECT_URL?.trim() ||
  process.env.DATABASE_URL_UNPOOLED?.trim() ||
  process.env.POSTGRES_URL_NON_POOLING?.trim() ||
  process.env.DATABASE_URL?.trim() ||
  process.env.POSTGRES_PRISMA_URL?.trim() ||
  process.env.POSTGRES_URL?.trim() ||
  'file:./prisma/dev.db'

const isPostgres =
  cliDatabaseUrl.startsWith('postgres://') || cliDatabaseUrl.startsWith('postgresql://')

export default defineConfig({
  schema: isPostgres ? 'prisma/schema.postgresql.prisma' : 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: cliDatabaseUrl,
  },
})
