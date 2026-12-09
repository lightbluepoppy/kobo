/**
 * 静的デモ用に、API の応答を JSON ファイルへ書き出す。
 *
 * GitHub Pages はサーバーを動かせないので、画面が見に行く先を
 * `public/demo/*.json` に差し替える（app/composables/useApiFetch.ts）。
 * ここでは実際の API をローカルで一度だけ叩いて、その応答をそのまま保存する。
 * （API のロジックを書き写さないので、画面と数字がずれない）
 *
 * 使い方:
 *   bun scripts/export-demo-json.ts
 */
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

const PORT = 3012
const OUT = join(import.meta.dir, '..', 'public', 'demo')
const DEMO_DB = process.env.KURASHI_DB || join(homedir(), '.kurashi', 'demo.db')

rmSync(OUT, { recursive: true, force: true })
mkdirSync(join(OUT, 'summary'), { recursive: true })

const server = Bun.spawn(['node', '.output/server/index.mjs'], {
  env: { ...process.env, KURASHI_DB: DEMO_DB, PORT: String(PORT), NITRO_HOST: '127.0.0.1' },
  stdout: 'pipe',
  stderr: 'pipe',
})

const base = `http://127.0.0.1:${PORT}`
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

async function getJson(path: string): Promise<unknown> {
  for (let i = 0; i < 20; i++) {
    try {
      const res = await fetch(base + path)
      if (res.ok) return await res.json()
    } catch {
      // サーバー起動待ち
    }
    await wait(500)
  }
  throw new Error(`failed: ${path}`)
}

function save(relPath: string, data: unknown) {
  const file = join(OUT, relPath)
  writeFileSync(file, `${JSON.stringify(data, null, 1)}\n`)
  console.log(`wrote ${relPath}`)
}

try {
  const commands = await getJson('/api/commands')
  save('commands.json', commands)

  const trend = await getJson('/api/trend')
  save('trend.json', trend)

  save('meta.json', await getJson('/api/meta'))

  const latest = (await getJson('/api/summary')) as { month: string; months: string[] }
  save('summary/index.json', latest)

  for (const month of latest.months ?? []) {
    save(`summary/${month}.json`, await getJson(`/api/summary?month=${month}`))
  }

  // 端末画面（console）のデモ用: 実際にコマンドを実行して、その出力をそのまま保存する
  const lines = [
    'help',
    'kurashi summary',
    ...(latest.months ?? []).slice(0, 3).map(m => `kurashi summary ${m}`),
    'kurashi top 5',
    `kurashi top 5 ${latest.months?.[0] ?? ''}`.trim(),
    'kurashi trend 12',
    `kurashi list ${latest.months?.[0] ?? ''}`.trim(),
  ]
  const exec: Record<string, string> = {}
  for (const line of lines) {
    const res = await fetch(`${base}/api/exec`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ line }),
    })
    const body = (await res.json()) as { ok: boolean; output: string }
    exec[line] = body.output ?? ''
  }
  save('exec.json', exec)
  console.log(`done: db=${DEMO_DB} months=${latest.months?.length ?? 0}`)
} finally {
  server.kill()
}
