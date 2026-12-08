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
  return tools.find(t => t.id === id)
}

export function helpText(): string {
  const lines: string[] = ['kobo — 作ったものを1つの端末から動かす', '']
  for (const t of tools) {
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
