<script setup lang="ts">
type Result = {
  inserted: number
  duplicates: number
  skipped: number
  rows: number
  columns: string[]
  preview: { date: string; title: string; amount: number; category: string }[]
}

const fileName = ref('')
const busy = ref(false)
const result = ref<Result | null>(null)
const error = ref('')

const demo = useRuntimeConfig().public.demo

async function upload(file: File) {
  fileName.value = file.name
  if (demo) {
    error.value = '静的デモでは取り込めません（取り込みはサーバー側で処理します）。ローカルで動かすと使えます。'
    return
  }
  busy.value = true
  error.value = ''
  result.value = null
  try {
    const body = new FormData()
    body.append('file', file)
    result.value = await $fetch<Result>('/api/import', { method: 'POST', body })
  } catch (e) {
    const msg = (e as { data?: { message?: string } })?.data?.message
    error.value = msg || '読み取りに失敗しました'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="px-5 pb-24 pt-8">
    <header>
      <p class="text-[11px] tracking-[0.14em] text-faint uppercase">Import</p>
      <h1 class="mt-1 text-[22px] font-semibold tracking-tight text-ink">明細を取り込む</h1>
      <p class="mt-1 text-[12px] text-muted">同じ明細を2回取り込んでも二重計上しません。</p>
    </header>

    <div class="mt-6">
      <ImportDropzone :file-name="fileName" :busy="busy" @file="upload" />
    </div>

    <div v-if="error" class="mt-4 rounded-xl border border-vermilion/30 bg-vermilion/5 px-4 py-3 text-[12px] text-vermilion">
      {{ error }}
    </div>

    <div v-if="result" class="mt-4 rounded-2xl border border-line bg-surface px-4 py-4">
      <div class="flex items-baseline justify-between">
        <p class="text-[13px] text-ink">取り込み完了</p>
        <p class="num text-[13px] text-moss">+{{ result.inserted }} 件</p>
      </div>
      <p class="mt-1 text-[11px] text-muted">
        重複 {{ result.duplicates }} 件 · 読み飛ばし {{ result.skipped }} 件 · 合計 {{ result.rows }} 行
      </p>

      <div v-if="result.preview.length" class="mt-3 border-t border-line/70 pt-2">
        <TransactionRow
          v-for="p in result.preview"
          :key="p.date + p.title + p.amount"
          :date="p.date"
          :title="p.title"
          :category="p.category"
          :amount="p.amount"
        />
      </div>
      <AppButton class="mt-4" size="sm" block @click="navigateTo('/kurashi')">今月の収支を見る</AppButton>
    </div>

    <details v-if="result?.columns.length" class="mt-5 text-[11px] text-muted">
      <summary class="cursor-pointer">読み取った列</summary>
      <p class="mt-2 leading-relaxed">{{ result.columns.join(' / ') }}</p>
    </details>
  </section>
</template>
