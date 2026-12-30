// La Suite: Django ORM. Also used by scripts/migrate.ts, so only erasable TypeScript here.
import { Pool } from 'pg'

export interface Queryable {
  query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>
  /** Runs one or more statements without parameters. */
  exec(sql: string): Promise<void>
}

export interface Db extends Queryable {
  transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T>
  close(): Promise<void>
}

function pgDb(connectionString: string): Db {
  const pool = new Pool({ connectionString, max: 5 })
  // An idle client can be dropped by the server; without a listener that would crash the process.
  pool.on('error', (error) => console.error('Idle database connection failed', error))

  const wrap = (runner: Pick<Pool, 'query'>): Queryable => ({
    query: async <T>(sql: string, params?: unknown[]) => ({
      rows: (await runner.query(sql, params)).rows as T[],
    }),
    exec: async (sql) => {
      await runner.query(sql)
    },
  })

  return {
    ...wrap(pool),
    async transaction(fn) {
      const client = await pool.connect()
      let broken = false
      try {
        await client.query('BEGIN')
        const result = await fn(wrap(client))
        await client.query('COMMIT')
        return result
      } catch (error) {
        await client.query('ROLLBACK').catch((rollbackError) => {
          broken = true
          console.error('Rollback failed', rollbackError)
        })
        throw error
      } finally {
        client.release(broken)
      }
    },
    close: () => pool.end(),
  }
}

async function pgliteDb(dataDir: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite')
  const lite = await PGlite.create(dataDir)

  const wrap = (runner: Pick<typeof lite, 'query' | 'exec'>): Queryable => ({
    query: <T>(sql: string, params?: unknown[]) => runner.query<T>(sql, params),
    exec: async (sql) => {
      await runner.exec(sql)
    },
  })

  return {
    ...wrap(lite),
    transaction: (fn) => lite.transaction((tx) => fn(wrap(tx))),
    close: () => lite.close(),
  }
}

export async function createDb(env: Record<string, string | undefined>): Promise<Db> {
  if (env.DATABASE_URL) return pgDb(env.DATABASE_URL)
  if (env.NODE_ENV === 'production') {
    throw new Error('DATABASE_URL is required in production')
  }
  return pgliteDb(env.PGLITE_DIR ?? '.pgdata')
}

// Kept on globalThis because Next bundles each route separately.
const shared = globalThis as { __db?: Promise<Db> }

export function getDb(): Promise<Db> {
  shared.__db ??= createDb(process.env).catch((error) => {
    shared.__db = undefined
    throw error
  })
  return shared.__db
}
