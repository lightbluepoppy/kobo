/**
 * kurashi のコマンドを DB の明細に接続して公開する薄い層。
 * 実装は app/utils/kurashi-core.ts に1つだけ置いてある（静的デモと同じコードを通す）。
 */
import { commandsFor, type Command, type Tx } from '../../app/utils/kurashi-core'

export type { Command } from '../../app/utils/kurashi-core'
import { getDb } from './db'

function allTx(): Tx[] {
  return getDb()
    .prepare(`select date, title, amount, category, memo, transfer from tx`)
    .all() as Tx[]
}

export const kurashiCommands: Command[] = commandsFor(allTx)

export function commandNames(): { name: string; usage: string; summary: string }[] {
  return kurashiCommands.map(c => ({ name: c.name, usage: c.usage, summary: c.summary }))
}

export function completeFor(name: string, index: number): string[] {
  return kurashiCommands.find(c => c.name === name)?.complete?.(index) ?? []
}
