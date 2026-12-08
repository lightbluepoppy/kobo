import { displayUsage, visibleTools } from '../utils/tools'
import { getDb } from '../utils/db'

/** コンソール画面の候補づくりに使う一覧。 */
export default defineEventHandler(() => {
  const db = getDb()
  const months = (db.prepare(`select distinct substr(date,1,7) as m from tx order by m`).all() as { m: string }[])
    .map(r => r.m)

  return {
    tools: visibleTools().map(t => ({
      id: t.id,
      title: t.title,
      subtitle: t.subtitle,
      href: t.href ?? null,
      commands: t.commands
        .filter(c => c.name !== 'help')
        .map(c => ({ name: c.name, usage: displayUsage(t, c.usage), summary: c.summary })),
    })),
    months: months.slice(-12).reverse(),
  }
})
