import { dbPath } from '../utils/db'

/** 画面の出自。KURASHI_DB を差し替えて動かしているときは「サンプル」と出す。 */
export default defineEventHandler(() => ({
  demo: Boolean(process.env.KURASHI_DB),
  db: dbPath().replace(process.env.HOME ?? '', '~'),
}))
