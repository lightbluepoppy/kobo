/**
 * kobo — 作ったものを1つの端末から使う。
 *
 * ツールは2種類:
 *  - このアプリの中に実装があるもの（kurashi）
 *  - 別プロジェクトの CLI を呼ぶもの（wardrobe / seimei）
 *
 * 実行できるのはここに並べたコマンドだけ。シェルは介さない（spawn は配列引数）。
 */
import { spawnSync } from 'node:child_process'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
import { kurashiCommands, type Command } from './kurashi'

export type Tool = {
  id: string
  title: string
  subtitle: string
  /** 画面があるツールだけ */
  href?: string
  /** 1語目がコマンド名でないとき、これに渡す（例: seimei 佐藤 太郎 → judge） */
  defaultCommand?: string
  /** サンプル公開時には出さない（個人の予定など） */
  localOnly?: boolean
  commands: Command[]
}

const BUN = resolve(homedir(), '.bun/bin/bun')
// eslint-disable-next-line no-control-regex -- ANSI 色コードを落とすため
const stripAnsi = (s: string) => s.replace(/\u001B\[[0-9;]*m/g, '')

/** 外部 CLI を実行する（シェル経由なし・タイムアウト付き） */
function runProject(dir: string, args: string[]): string {
  const res = spawnSync(BUN, args, {
    cwd: dir,
    encoding: 'utf8',
    timeout: 30_000,
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
  })
  if (res.error) throw new Error(res.error.message)
  const out = `${res.stdout ?? ''}${res.status === 0 ? '' : res.stderr ?? ''}`.trim()
  return stripAnsi(out) || '（出力なし）'
}

/** サンプルDBで動いている＝見せる用。個人の予定は出さない */
export const isDemo = () => Boolean(process.env.KURASHI_DB)

export const visibleTools = () => (isDemo() ? tools.filter(t => !t.localOnly) : tools)

const TASKS_CLI = resolve(homedir(), '.hermes/scripts/tasks')
const TASK_SUB = ['list', 'show', 'add', 'set', 'todo', 'doing', 'done', 'cancel']

type TaskRow = {
  path: string
  line: number
  title: string
  status: string
  assignee: string | null
  due: string | null
}

/** 端末の幅に合わせて「やること」を先に、期限で3つに分けて出す */
function formatTaskList(json: string, includePrivate = false, limit = 5): string {
  const all = JSON.parse(json) as TaskRow[]
  // private/ は本人の手元メモなので、端末には既定で出さない
  const rows = all.filter(t => includePrivate || !t.path.startsWith('private/'))
  if (!rows.length) return '未完了のタスクはありません'

  const today = new Date().toISOString().slice(0, 10)
  const in30 = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)
  const overdue = rows.filter(t => t.due && t.due < today).sort((a, b) => (a.due ?? '').localeCompare(b.due ?? ''))
  const soon = rows.filter(t => t.due && t.due >= today && t.due <= in30).sort((a, b) => (a.due ?? '').localeCompare(b.due ?? ''))
  const later = rows.filter(t => !t.due || t.due > in30)

  const short = (path: string) => path.split('/').slice(-2).join('/')
  const line = (t: TaskRow, mark: string) => {
    const meta = [t.due ? t.due.slice(5).replace('-', '/') : '', t.assignee ?? '', `${short(t.path)}#L${t.line}`]
      .filter(Boolean).join(' · ')
    return `  ${mark} ${t.title}\n      ${meta}`
  }

  const out: string[] = [`${rows.length} 件（未完了 / 期限切れ ${overdue.length}）`]
  if (overdue.length) {
    out.push('', `期限切れ ${overdue.length} 件`)
    out.push(...overdue.slice(0, limit).map(t => line(t, '!')))
    if (overdue.length > limit) out.push(`  …ほか ${overdue.length - limit} 件`)
  }
  if (soon.length) {
    out.push('', `30日以内 ${soon.length} 件`)
    out.push(...soon.slice(0, limit).map(t => line(t, '·')))
    if (soon.length > limit) out.push(`  …ほか ${soon.length - limit} 件`)
  }
  if (later.length) out.push('', `期限なし・先 ${later.length} 件`)
  const hidden = all.length - rows.length
  if (hidden) out.push('', `private/ の ${hidden} 件は省略（--all で含める）`)
  return out.join('\n')
}

function runTasks(args: string[]): string {
  const a = args.length ? args : ['list', '--status', 'todo']
  const sub = a[0]!
  if (!TASK_SUB.includes(sub)) return `tasks のあとに置けるのは ${TASK_SUB.join(' / ')} です`
  if (sub === 'add' && !a.includes('--title') && a.length < 2) return 'tasks add --title "やること" [--due 2026-12-20] [--note PATH]'
  const json = sub === 'list' && !a.includes('--json')
  const res = spawnSync(TASKS_CLI, json ? [...a, '--json'] : a, {
    encoding: 'utf8',
    timeout: 25_000,
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
  })
  if (res.error) throw new Error(res.error.message)
  if (json && res.status === 0) {
    try {
      return formatTaskList(res.stdout ?? '', a.includes('--all'))
    } catch {
      // 整形に失敗したら生の出力を出す
    }
  }
  const out = stripAnsi(`${res.stdout ?? ''}${res.status === 0 ? '' : res.stderr ?? ''}`).trim()
  return tidyTasks(out) || '（出力なし）'
}

/** 変更系のコマンドは JSON を返すので、端末では1行に畳む */
function tidyTasks(out: string): string {
  if (!out.startsWith('{') && !out.startsWith('[')) return out
  try {
    const j = JSON.parse(out) as Record<string, unknown>
    const changes = (j.changes ?? []) as { after?: string; before?: string }[]
    if (Array.isArray(changes) && changes.length) {
      return changes.map(c => `✓ ${c.after ?? c.before ?? ''}`).join('\n')
    }
    if (typeof j.line === 'string') {
      return `追加: ${j.line}${typeof j.address === 'string' ? `  (${j.address})` : ''}`
    }
    if (Array.isArray(j) && j.length) return `更新: ${j.length} 件`
  } catch {
    // JSON でなければそのまま返す
  }
  return out
}

const WARDROBE = resolve(homedir(), 'Code/apps/wardrobe-architect')
const SEIMEI = resolve(homedir(), 'Code/personal/seimei-handan')

const wardrobeCmd = (name: string, usage: string, summary: string, prefix: string[]): Command => ({
  name,
  usage,
  summary,
  run: (args) => runProject(WARDROBE, ['src/cli/index.ts', ...prefix, ...args]),
})

const seimeiName = /^[\u3040-\u30ff\u3400-\u9fff々]{1,6}$/

export const tools: Tool[] = [
  {
    id: 'kurashi',
    title: '暮らしのお金',
    subtitle: '明細を1年ぶん取り込み、月ごとの収支と推移を見る',
    href: '/kurashi',
    commands: kurashiCommands,
  },
  {
    id: 'wardrobe',
    title: '衣装の設計',
    subtitle: '手持ちの服の色と形から、天気に合うコーデを組む',
    commands: [
      wardrobeCmd('help', 'wardrobe help', 'コマンド一覧', ['--help']),
      wardrobeCmd('day', 'wardrobe day [--today]', '今日の天気でコーデを組む', ['day', '--today']),
      wardrobeCmd('suggest', 'wardrobe suggest [--temp 18]', '気温を指定して組み合わせる', ['suggest']),
      wardrobeCmd('items', 'wardrobe items', '手持ちの服の一覧', ['item', 'list', '--limit', '20']),
      wardrobeCmd('coverage', 'wardrobe coverage', '季節・色の偏りを見る', ['coverage']),
      wardrobeCmd('gaps', 'wardrobe gaps', '足りない服を指摘する', ['gaps']),
    ],
  },
  {
    id: 'tasks',
    title: 'タスク',
    subtitle: 'Obsidian のタスクを端末から追加・完了する（このMacのみ）',
    localOnly: true,
    commands: [
      {
        name: 'list',
        usage: 'tasks list [--status todo]',
        summary: 'タスク一覧（引数なしは未完了）',
        run: (args) => runTasks(args.length ? ['list', ...args] : ['list', '--status', 'todo']),
      },
      {
        name: 'add',
        usage: 'tasks add --title "..." [--due 2026-12-20]',
        summary: 'タスクを足す（Vault に書く）',
        run: (args) => runTasks(['add', ...args]),
      },
      {
        name: 'done',
        usage: 'tasks done <path#L行>',
        summary: 'タスクを完了にする',
        run: (args) => (args.length ? runTasks(['done', ...args]) : 'tasks done <path#L行>（一覧の左端の値）'),
      },
      {
        name: 'show',
        usage: 'tasks show <path#L行>',
        summary: 'タスク1件の詳細',
        run: (args) => (args.length ? runTasks(['show', ...args]) : 'tasks show <path#L行>'),
      },
    ],
  },
  {
    id: 'seimei',
    title: '姓名判断',
    subtitle: '画数と五行から、名前の運気を読む',
    defaultCommand: 'judge',
    commands: [
      {
        name: 'help',
        usage: 'seimei help',
        summary: '使い方',
        run: () => runProject(SEIMEI, ['src/cli.ts', '--help']),
      },
      {
        name: 'judge',
        usage: 'seimei <姓> <名>',
        summary: '名前を診断する（例: seimei 佐藤 太郎）',
        run: (args) => {
          const [last, first, ...rest] = args
          if (!last || !first) return '姓と名を入れてください（例: seimei 佐藤 太郎）'
          if (!seimeiName.test(last) || !seimeiName.test(first)) return '名前に使えるのは漢字・かな（6字まで）です'
          const flags = rest.filter(r => ['--female', '--reisu', '--brief'].includes(r))
          return runProject(SEIMEI, ['src/cli.ts', last, first, ...flags])
        },
      },
    ],
  },
]

/** 一覧に出すときは「tool + コマンド」の形にそろえる */
export function displayUsage(tool: Tool, usage: string): string {
  return usage.startsWith(tool.id) ? usage : `${tool.id} ${usage}`
}

export function findTool(id: string): Tool | undefined {
  return visibleTools().find(t => t.id === id)
}

export function helpText(): string {
  const lines: string[] = ['kobo — 作ったものを1つの端末から動かす', '']
  for (const t of visibleTools()) {
    lines.push(`${t.id}  — ${t.title}`)
    lines.push(`  ${t.subtitle}`)
    for (const c of t.commands.filter(c => c.name !== 'help')) {
      lines.push(`    ${displayUsage(t, c.usage).padEnd(30)} ${c.summary}`)
    }
    lines.push('')
  }
  lines.push('  help でこの一覧。ツール名だけ打つと、そのツールのコマンドが出ます。')
  return lines.join('\n')
}

/** 引用符つきの引数も扱う簡易トークナイザ */
export function tokenize(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let quote: '"' | "'" | null = null
  for (const ch of line.trim()) {
    if (quote) {
      if (ch === quote) quote = null
      else cur += ch
    } else if (ch === '"' || ch === "'") {
      quote = ch
    } else if (/\s/.test(ch)) {
      if (cur) { out.push(cur); cur = '' }
    } else {
      cur += ch
    }
  }
  if (cur) out.push(cur)
  return out
}

export function runLine(line: string): { ok: boolean; output: string } {
  const parts = tokenize(line)
  if (!parts.length) return { ok: true, output: '' }
  const [first, ...rest] = parts as [string, ...string[]]

  if (first === 'help' || first === '?') return { ok: true, output: helpText() }

  const tool = findTool(first)
  if (!tool) {
    return { ok: false, output: `「${first}」というツールはありません。help を見てください。` }
  }

  if (!rest.length) {
    const list = tool.commands.filter(c => c.name !== 'help')
    return {
      ok: true,
      output: [`${tool.id} — ${tool.title}`, ...list.map(c => `  ${displayUsage(tool, c.usage).padEnd(30)} ${c.summary}`)].join('\n'),
    }
  }

  const [name, ...args] = rest as [string, ...string[]]
  const cmd = tool.commands.find(c => c.name === name)
    ?? (tool.defaultCommand ? tool.commands.find(c => c.name === tool.defaultCommand) : undefined)
  if (!cmd) {
    return { ok: false, output: `${tool.id} に「${name}」はありません。${tool.id} と打つと一覧が出ます。` }
  }
  // 既定コマンドに流したときは、打たれた語をそのまま引数にする
  const passArgs = tool.commands.some(c => c.name === name) ? args : rest
  try {
    return { ok: true, output: cmd.run(passArgs) }
  } catch (e) {
    return { ok: false, output: `失敗しました: ${(e as Error).message}` }
  }
}
