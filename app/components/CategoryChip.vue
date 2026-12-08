<script setup lang="ts">
withDefaults(defineProps<{ label: string; active?: boolean }>(), { active: false })
</script>

<template>
  <span
    class="inline-flex h-7 items-center rounded-full border px-3 text-[11px] whitespace-nowrap"
    :class="active ? 'border-ink bg-ink text-paper' : 'border-line bg-surface text-muted'"
  >
    {{ label }}
  </span>
</template>
