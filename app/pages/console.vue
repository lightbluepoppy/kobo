<script setup lang="ts">
import { commandsFor, type Tx } from '~/utils/kurashi-core'

type Line = { kind: 'in' | 'out' | 'err'; text: string }
type ToolMeta = { id: string; title: string; subtitle: string; href: string | null; commands: { name: string; usage: string; summary: string }[] }

const { data: meta } = await useApiFetch<{ tools: ToolMeta[]; months: string[] }>('/api/commands')
const tools = computed(() => meta.value?.tools ?? [])
const months = computed(() => meta.value?.months ?? [])

const demo = useRuntimeConfig().public.demo
const demoCommands = ref<ReturnType<typeof commandsFor> | null>(null)

/** 静的デモでも同じ実装（app/utils/kurashi-core.ts）で計算する */
async function runDemo(text: string): Promise<string> {
  const base = useRuntimeConfig().app.baseURL || '/'
  if (!demoCommands.value) {
    const data = await $fetch<{ tx: Tx[] }>(`${base}demo/data.json`)
    demoCommands.value = commandsFor(() => data.tx)
  }
  const tokens = text.split(/\s+/).filter(Boolean)
  const tool = tokens[0] ?? ''
  const cmds = demoCommands.value

  if (tool === 'kurashi') {
    const name = tokens[1] ?? 'help'
    const cmd = cmds.find(c => c.name === name)
    if (!cmd) return `kurashi: 「${name}」というコマンドはありません。\n\n${cmds.find(c => c.name === 'help')?.run([]) ?? ''}`
    return cmd.run(tokens.slice(2))
  }
  if (tool === 'help' || tool === 'kobo') {
    return [
      'kobo — 作ったものを1つの端末から動かす',
      '',
      ...(tools.value.map(t => `\n${t.id}  — ${t.title}\n` + t.commands.map(c => `    ${padCmd(c.usage)} ${c.summary}`).join('\n'))),
      '',
      '静的デモのため、実行できるのは kurashi のコマンドだけです（同じ計算コードをブラウザで動かしています）。',
    ].join('\n')
  }
  return `${tool}: このツールは外部のCLIを呼ぶため、静的デモでは動きません。kurashi のコマンドは動きます。`
}

/** 日本語2文字ぶんの幅で揃える（端末の見た目を合わせる） */
function padCmd(s: string, n = 26) {
  const w = [...s].reduce((a, ch) => a + (/[^\x00-\x7F]/.test(ch) ? 2 : 1), 0)
  return w >= n ? s : s + ' '.repeat(n - w)
}

const lines = ref<Line[]>(
  demo
    ? [
        { kind: 'out', text: 'kobo — 作った道具を1つの端末から動かす\nhelp で一覧。tool 名だけ打つと、そのコマンドが出ます。' },
        { kind: 'out', text: '静的デモですが、kurashi のコマンドはブラウザで計算して動きます（サーバーなし）。`help`、`kurashi summary`、`kurashi top 5`、`kurashi trend 12`、`kurashi list 11`、`kurashi search Spotify` を試してください。' },
      ]
    : [
        { kind: 'out', text: 'kobo — 作った道具を1つの端末から動かす\nhelp で一覧。tool 名だけ打つと、そのコマンドが出ます。' },
      ],
)
const input = ref('')
const busy = ref(false)
const history = useLocalStorage<string[]>('kobo:history', [])
const logEl = ref<HTMLDivElement | null>(null)
const inputEl = ref<HTMLInputElement | null>(null)

const endsWithSpace = computed(() => /\s$/.test(input.value))
const tokens = computed(() => input.value.trim().split(/\s+/).filter(Boolean))
const currentTool = computed(() => tools.value.find(t => t.id === tokens.value[0]))

const candidates = computed<string[]>(() => {
  const t = tokens.value
  if (!t.length || (t.length === 1 && !endsWithSpace.value)) {
    const q = t[0] ?? ''
    return [...tools.value.map(x => x.id), 'help'].filter(n => n.startsWith(q))
  }
  const tool = currentTool.value
  if (!tool) return []
  if (t.length === 1) return tool.commands.map(c => c.name)
  const cmd = tool.commands.find(c => c.name === t[1])
  if (!cmd) return tool.commands.map(c => c.name).filter(n => n.startsWith(t[1] ?? ''))
  // 引数の候補
  if (tool.id === 'kurashi') {
    const argIndex = endsWithSpace.value ? t.length - 2 : t.length - 3
    if (cmd.name === 'top') return argIndex === 0 ? ['3', '5', '10'] : months.value
    if (cmd.name === 'trend') return ['6', '12']
    if (cmd.name === 'summary' || cmd.name === 'list') return months.value
  }
  return []
})

const recent = computed(() => history.value.slice(0, 3))
const quick = ['help', 'kurashi summary', 'wardrobe day', 'seimei 佐藤 太郎']

function applyCandidate(word: string) {
  const t = tokens.value
  if (!t.length || (t.length === 1 && !endsWithSpace.value)) {
    input.value = `${word} `
  } else {
    const base = endsWithSpace.value ? t : t.slice(0, -1)
    input.value = `${base.join(' ')} ${word}`
  }
  inputEl.value?.focus()
}

async function scrollDown() {
  await nextTick()
  const el = logEl.value
  if (el) el.scrollTop = el.scrollHeight
}

async function submit(line = input.value) {
  const text = line.trim()
  if (!text || busy.value) return
  lines.value.push({ kind: 'in', text })
  input.value = ''
  if (demo) {
    try {
      const out = await runDemo(text)
      if (out) lines.value.push({ kind: 'out', text: out })
      history.value = [text, ...history.value.filter(h => h !== text)].slice(0, 20)
    } catch {
      lines.value.push({ kind: 'err', text: 'デモ用のデータを読み込めませんでした' })
    }
    await scrollDown()
    return
  }
  busy.value = true
  await scrollDown()
  try {
    const res = await $fetch<{ ok: boolean; output: string }>('/api/exec', { method: 'POST', body: { line: text } })
    if (res.output) lines.value.push({ kind: res.ok ? 'out' : 'err', text: res.output })
    history.value = [text, ...history.value.filter(h => h !== text)].slice(0, 20)
  } catch {
    lines.value.push({ kind: 'err', text: 'サーバーに繋がりませんでした' })
  } finally {
    busy.value = false
    await scrollDown()
  }
}

function tap(word: string) {
  const noArg = ['help'].includes(word) || ['kurashi summary', 'wardrobe day'].includes(word)
  if (noArg) submit(word)
  else {
    input.value = `${word} `
    inputEl.value?.focus()
  }
}

onMounted(scrollDown)
</script>

<template>
  <section class="flex min-h-[calc(100dvh-56px)] flex-col bg-ink text-paper">
    <header class="flex items-center justify-between px-5 pt-6 pb-3">
      <div>
        <p class="font-mono text-[10px] tracking-[0.18em] text-paper/40 uppercase">console</p>
        <h1 class="mt-0.5 font-mono text-[15px] text-paper">kobo</h1>
      </div>
      <span class="font-mono text-[10px] text-paper/35">{{ busy ? '実行中…' : 'ready' }}</span>
    </header>

    <div ref="logEl" class="flex-1 overflow-y-auto px-5 pb-4 font-mono text-[12px] leading-[1.75]">
      <div v-for="(l, i) in lines" :key="i" class="mb-2">
        <template v-if="l.kind === 'in'">
          <span class="text-brass">›</span>
          <span class="ml-2 whitespace-pre-wrap break-words text-paper">{{ l.text }}</span>
        </template>
        <p
          v-else
          class="whitespace-pre-wrap break-words"
          :class="l.kind === 'err' ? 'text-vermilion' : 'text-paper/70'"
        >{{ l.text }}</p>
      </div>
    </div>

    <div class="border-t border-paper/10 px-4 pt-3 pb-4">
      <div v-if="recent.length && !input" class="mb-2 flex flex-wrap gap-1.5">
        <button
          v-for="h in recent"
          :key="h"
          type="button"
          class="rounded-full border border-paper/15 px-2.5 py-1 font-mono text-[11px] text-paper/50"
          @click="submit(h)"
        >{{ h }}</button>
      </div>

      <div v-if="candidates.length" class="mb-2 flex flex-wrap gap-1.5">
        <button
          v-for="c in candidates.slice(0, 8)"
          :key="c"
          type="button"
          class="rounded-full bg-paper/10 px-2.5 py-1 font-mono text-[11px] text-paper/80"
          @click="applyCandidate(c)"
        >{{ c }}</button>
      </div>

      <div v-else class="mb-2 flex flex-wrap gap-1.5">
        <button
          v-for="q in quick"
          :key="q"
          type="button"
          class="rounded-full bg-paper/10 px-2.5 py-1 font-mono text-[11px] text-paper/80"
          @click="tap(q)"
        >{{ q }}</button>
      </div>

      <form class="flex items-center gap-2" @submit.prevent="submit()">
        <span class="font-mono text-[13px] text-brass">›</span>
        <input
          ref="inputEl"
          v-model="input"
          type="text"
          inputmode="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          enterkeyhint="send"
          placeholder="kurashi summary 11 ..."
          class="min-w-0 flex-1 bg-transparent font-mono text-[16px] text-paper placeholder:text-paper/25 focus:outline-none"
        >
        <button
          type="submit"
          class="shrink-0 rounded-full bg-paper/10 px-3 py-1.5 font-mono text-[11px] text-paper/80 disabled:opacity-30"
          :disabled="busy || !input.trim()"
        >送信</button>
      </form>
    </div>
  </section>
</template>
