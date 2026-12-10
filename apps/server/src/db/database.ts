import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { schema } from './schema'

export type AppDatabase = BetterSQLite3Database<typeof schema> & { $client: Database.Database }

export function createDatabase(filename: string): AppDatabase {
  if (filename !== ':memory:') mkdirSync(resolve(filename, '..'), { recursive: true })
  const client = new Database(filename)
  client.pragma('foreign_keys = ON')
  const database = drizzle(client, { schema }) as AppDatabase
  migrate(database, { migrationsFolder: resolve(import.meta.dirname, '../../drizzle') })
  return database
}
