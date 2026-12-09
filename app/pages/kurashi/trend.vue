<script setup lang="ts">
type MonthPoint = { month: string; label: string; amount: number }

const { data } = await useApiFetch<MonthPoint[]>('/api/trend')
const { data: summary } = await useApiFetch<{ month: string; last: string | null; count: number }>('/api/summary')

const series = computed(() => data.value ?? [])
const total = computed(() => series.value.reduce((s, d) => s + d.amount, 0))
const avg = computed(() => (series.value.length ? Math.round(total.value / series.value.length) : 0))
const latest = computed(() => series.value[series.value.length - 1])
const fmt = (m: string) => `${m.slice(0, 4)}年${Number(m.slice(5, 7))}月`
// 進行中の月は金額がまだ小さいので、その旨を書いておく（急落に見えるため）
const partialNote = computed(() => {
  const s = summary.value
  if (!s?.last || !latest.value) return ''
  if (s.month !== latest.value.month) return ''
  return `${fmt(s.month)}は ${Number(s.last.slice(5, 7))}/${Number(s.last.slice(8, 10))} 時点の途中経過`
})
</script>

<template>
  <section class="px-5 pb-24 pt-8">
    <header>
      <p class="text-[11px] tracking-[0.14em] text-faint uppercase">Trend</p>
      <h1 class="mt-1 text-[22px] font-semibold tracking-tight text-ink">支出の推移</h1>
      <p class="mt-1 text-[12px] text-muted">
        {{ series.length }}か月ぶん・振替を除く
      </p>
    </header>

    <div v-if="!series.length" class="mt-10 rounded-2xl border border-line bg-surface px-5 py-8 text-center">
      <p class="text-[14px] text-ink">データがありません</p>
      <p class="mt-1 text-[12px] text-muted">2か月ぶん取り込むと、推移が見えます。</p>
    </div>

    <template v-else>
      <div class="mt-6 rounded-2xl border border-line bg-surface px-2 py-3">
        <TrendChart :series="series" :height="176" :visible="6" />
      </div>
      <p v-if="partialNote" class="mt-2 px-1 text-[11px] text-faint">{{ partialNote }}</p>

      <div class="mt-4 grid grid-cols-2 gap-3">
        <StatTile :label="`${series.length}か月合計`"><MoneyText :value="total" size="md" /></StatTile>
        <StatTile label="月あたり平均"><MoneyText :value="avg" size="md" /></StatTile>
      </div>

      <div class="mt-6 rounded-2xl border border-line bg-surface px-4">
        <div
          v-for="m in [...series].reverse()"
          :key="m.month"
          class="flex items-center justify-between border-b border-line/70 py-3 last:border-b-0"
        >
          <span class="text-[14px] text-ink" :class="latest?.month === m.month ? 'font-medium' : ''">
            {{ fmt(m.month) }}
          </span>
          <MoneyText :value="m.amount" size="md" :tone="latest?.month === m.month ? 'ink' : 'muted'" />
        </div>
      </div>
    </template>
  </section>
</template>
