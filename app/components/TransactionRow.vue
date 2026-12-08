<script setup lang="ts">
defineProps<{
  date: string
  title: string
  category?: string
  method?: string
  amount: number
}>()
</script>

<template>
  <div class="flex items-center gap-3 border-b border-line/70 py-3 last:border-b-0">
    <div class="w-12 shrink-0 text-center">
      <p class="num text-[13px] font-semibold leading-none text-ink">{{ shortDate(date) }}</p>
    </div>
    <div class="min-w-0 flex-1">
      <p class="truncate text-[14px] text-ink">{{ title }}</p>
      <p class="mt-0.5 truncate text-[11px] text-faint">
        <span v-if="category">{{ category }}</span>
        <span v-if="category && method"> · </span>
        <span v-if="method">{{ method }}</span>
      </p>
    </div>
    <MoneyText :value="amount" :signed="amount > 0" size="md" :tone="amount > 0 ? 'moss' : 'ink'" />
  </div>
</template>
