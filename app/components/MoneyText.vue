<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  value: number
  signed?: boolean
  tone?: 'auto' | 'ink' | 'moss' | 'vermilion' | 'muted'
  size?: 'sm' | 'md' | 'lg' | 'xl'
}>(), { signed: false, tone: 'auto', size: 'md' })

const sizeClass = computed(() => ({
  sm: 'text-[13px] font-semibold',
  md: 'text-[17px] font-semibold',
  lg: 'text-[24px] font-semibold',
  xl: 'text-[40px] leading-[1.05] font-semibold',
}[props.size]))

const toneClass = computed(() => {
  const t = props.tone === 'auto' ? (props.value < 0 ? 'vermilion' : 'ink') : props.tone
  return {
    ink: 'text-ink',
    moss: 'text-moss',
    vermilion: 'text-vermilion',
    muted: 'text-muted',
  }[t]
})
</script>

<template>
  <span class="num" :class="[sizeClass, toneClass]">{{ formatYen(value, { signed }) }}</span>
</template>
