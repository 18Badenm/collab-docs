// npm run db:migrate: applies each migration once, in order, then the seed.
// Uses DATABASE_URL when set, otherwise the local PGlite folder. Stop the dev server first.
import { readdir, readFile } from 'node:fs/promises'
import { createDb, type Db } from '../src/backend/core/db.ts'

const migrations = new URL('../src/backend/core/migrations/', import.meta.url)
const seed = new URL('../src/backend/demo/seed.sql', import.meta.url)

export async function migrate(db: Db): Promise<void> {
  await db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)')
  for (const name of (await readdir(migrations)).sort()) {
    const sql = await readFile(new URL(name, migrations), 'utf8')
    await db.transaction(async (tx) => {
      const { rows } = await tx.query('SELECT 1 FROM schema_migrations WHERE name = $1', [name])
      if (rows.length) return
      await tx.exec(sql)
      await tx.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name])
    })
  }
  await db.exec(await readFile(seed, 'utf8'))
}

if (import.meta.main) {
  const db = await createDb(process.env)
  try {
    await migrate(db)
    console.log(`Migrated and seeded ${process.env.DATABASE_URL ? 'Postgres' : 'local PGlite'}.`)
  } finally {
    await db.close()
  }
}
