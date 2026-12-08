<script setup lang="ts">
const props = withDefaults(defineProps<{
  /** 文字はスロットで渡せるので任意 */
  label?: string
  variant?: 'primary' | 'ghost' | 'quiet'
  size?: 'sm' | 'md'
  block?: boolean
  disabled?: boolean
}>(), { label: '', variant: 'primary', size: 'md', block: false, disabled: false })

const variantClass = {
  primary: 'bg-ink text-paper hover:bg-ink/90',
  ghost: 'border border-line text-ink hover:border-ink/40 bg-surface',
  quiet: 'text-muted hover:text-ink',
}[props.variant]

const sizeClass = { sm: 'h-9 px-4 text-[13px]', md: 'h-12 px-6 text-[15px]' }[props.size]
</script>

<template>
  <button
    type="button"
    :disabled="disabled"
    class="inline-flex items-center justify-center gap-2 rounded-full font-medium transition disabled:opacity-40 disabled:pointer-events-none"
    :class="[variantClass, sizeClass, block ? 'w-full' : '']"
  >
    <slot>{{ label }}</slot>
  </button>
</template>
