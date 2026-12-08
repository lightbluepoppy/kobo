<script setup lang="ts">
withDefaults(defineProps<{
  label: string
  hint?: string
  tone?: 'paper' | 'ink'
}>(), { hint: '', tone: 'paper' })
</script>

<template>
  <div
    class="rounded-2xl px-4 py-4"
    :class="tone === 'ink' ? 'bg-ink text-paper' : 'bg-surface border border-line text-ink'"
  >
    <p class="text-[11px] tracking-[0.12em] uppercase" :class="tone === 'ink' ? 'text-paper/60' : 'text-faint'">
      {{ label }}
    </p>
    <div class="mt-2 min-w-0 overflow-hidden">
      <slot />
    </div>
    <p v-if="hint" class="mt-1.5 text-[11px]" :class="tone === 'ink' ? 'text-paper/70' : 'text-muted'">
      {{ hint }}
    </p>
  </div>
</template>
