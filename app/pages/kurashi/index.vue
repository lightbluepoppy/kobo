<script setup lang="ts">
type Summary = {
  month: string
  months: string[]
  income: number
  expense: number
  categories: { label: string; amount: number }[]
  recent: { date: string; title: string; amount: number; category: string; method: string }[]
  count: number
  first: string | null
  last: string | null
}

const month = ref<string>()
const { data, refresh } = await useApiFetch<Summary>('/api/summary', {
  query: { month },
  watch: [month],
})

const label = computed(() => {
  const m = data.value?.month ?? ''
  return m ? `${Number(m.slice(5, 7))}月 ${m.slice(0, 4)}` : ''
})
const balance = computed(() => (data.value?.income ?? 0) + (data.value?.expense ?? 0) * -1)
const empty = computed(() => (data.value?.income ?? 0) === 0 && (data.value?.expense ?? 0) === 0)

// 画面に戻ってきたら取り直す（取り込み後に数字が古いままにならない）
const focused = useWindowFocus()
watch(focused, (isFocused) => {
  if (isFocused) refresh()
})

const idx = computed(() => data.value?.months.indexOf(data.value.month) ?? -1)
function step(delta: number) {
  const months = data.value?.months ?? []
  const next = months[(idx.value ?? 0) + delta]
  if (next) month.value = next
}
</script>

<template>
  <section class="px-5 pb-24 pt-8">
    <header class="flex items-center justify-between">
      <div>
        <p class="text-[11px] tracking-[0.14em] text-faint uppercase">Kurashi</p>
        <h1 class="mt-1 text-[22px] font-semibold tracking-tight text-ink">{{ label || '今月' }}</h1>
      </div>
      <div class="flex gap-1">
        <button class="h-8 w-8 rounded-full border border-line text-muted disabled:opacity-30" :disabled="idx >= (data?.months.length ?? 0) - 1" @click="step(1)">‹</button>
        <button class="h-8 w-8 rounded-full border border-line text-muted disabled:opacity-30" :disabled="idx <= 0" @click="step(-1)">›</button>
      </div>
    </header>

    <div v-if="empty" class="mt-10 rounded-2xl border border-line bg-surface px-5 py-8 text-center">
      <p class="text-[14px] text-ink">まだ明細がありません</p>
      <p class="mt-1 text-[12px] text-muted">CSV を取り込むと、ここに今月の収支が出ます。</p>
      <AppButton class="mt-4" size="sm" @click="navigateTo('/import')">CSVを取り込む</AppButton>
    </div>

    <template v-else>
      <p class="mt-7 text-[11px] tracking-[0.12em] text-faint uppercase">支出</p>
      <MoneyText :value="data!.expense" size="xl" class="-mt-1 block" />
      <p class="mt-1 text-[11px] text-faint">
        {{ data!.count }}件<span v-if="data!.first && data!.last"> · {{ shortDate(data!.first) }}–{{ shortDate(data!.last) }}</span>
      </p>

      <div class="mt-5 grid grid-cols-2 gap-3">
        <StatTile label="収入"><MoneyText :value="data!.income" size="md" tone="moss" /></StatTile>
        <StatTile label="収支" :hint="balance >= 0 ? '黒字' : '赤字'">
          <MoneyText :value="balance" signed size="md" :tone="balance >= 0 ? 'ink' : 'vermilion'" />
        </StatTile>
      </div>

      <h2 class="mt-8 text-[11px] tracking-[0.12em] text-faint uppercase">カテゴリ別</h2>
      <div class="mt-3 rounded-2xl border border-line bg-surface px-4 py-3">
        <CategoryBar v-if="data!.categories.length" :items="data!.categories" :highlight="data!.categories[0]?.label" />
        <p v-else class="py-3 text-[12px] text-muted">支出がありません</p>
      </div>

      <h2 class="mt-8 text-[11px] tracking-[0.12em] text-faint uppercase">最近の取引</h2>
      <div class="mt-2 rounded-2xl border border-line bg-surface px-4">
        <TransactionRow
          v-for="t in data!.recent"
          :key="t.date + t.title + t.amount"
          :date="t.date"
          :title="t.title"
          :category="t.category"
          :method="t.method"
          :amount="t.amount"
        />
      </div>
    </template>
  </section>
</template>
