import { runLine } from '../utils/tools'

/** 端末からの1行を受け取る。実行できるのは server/utils/tools.ts の一覧だけ。 */
export default defineEventHandler(async (event) => {
  const body = await readBody<{ line?: string }>(event)
  const line = (body?.line ?? '').toString().slice(0, 500)
  if (!line.trim()) return { ok: true, output: '' }
  return runLine(line)
})
