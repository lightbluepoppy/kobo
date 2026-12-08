import DatabaseCtor from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'

let db: DatabaseCtor.Database | null = null

/** DB の場所は cwd に依存させない（dev / preview で同じファイルを見る）。 */
export function dbPath(): string {
  return process.env.KURASHI_DB || resolve(homedir(), '.kurashi', 'finance.db')
}

export function getDb(): DatabaseCtor.Database {
  if (db) return db
  const file = dbPath()
  mkdirSync(resolve(file, '..'), { recursive: true })
  db = new DatabaseCtor(file)
  db.exec(`
    create table if not exists tx (
      id text primary key,
      date text not null,
      title text not null,
      amount integer not null,
      category text,
      subcategory text,
      method text,
      memo text,
      transfer integer default 0
    );
    create index if not exists tx_date on tx(date);
  `)
  return db
}
