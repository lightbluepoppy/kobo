import { getDb } from '../utils/db'
import { decodeCsv, parseCsv } from '../utils/csv'

export default defineEventHandler(async (event) => {
  const form = await readMultipartFormData(event)
  const file = form?.find(f => f.name === 'file')
  if (!file) throw createError({ statusCode: 400, statusMessage: 'CSV がありません' })

  const text = decodeCsv(file.data.buffer.slice(file.data.byteOffset, file.data.byteOffset + file.data.byteLength) as ArrayBuffer)
  const { rows, skipped, columns } = parseCsv(text)

  const db = getDb()
  const insert = db.prepare(
    `insert into tx (id, date, title, amount, category, subcategory, method, memo, transfer)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?) on conflict(id) do nothing`,
  )
  let inserted = 0
  const tx = db.transaction(() => {
    for (const r of rows) {
      const res = insert.run(r.id, r.date, r.title, r.amount, r.category, r.subcategory, r.method, r.memo, r.transfer)
      inserted += res.changes
    }
  })
  tx()

  return {
    inserted,
    duplicates: rows.length - inserted,
    skipped,
    rows: rows.length,
    columns,
    preview: rows.slice(0, 5),
  }
})
