<script setup lang="ts">
withDefaults(defineProps<{
  items: { key: string; label: string }[]
  active: string
}>(), {})
defineEmits<{ select: [key: string] }>()
</script>

<template>
  <nav class="sticky bottom-0 z-10 border-t border-line bg-paper/95 backdrop-blur">
    <ul class="mx-auto flex max-w-md">
      <li v-for="item in items" :key="item.key" class="flex-1">
        <button
          type="button"
          class="flex w-full flex-col items-center gap-1 py-3 text-[10px] tracking-wide transition"
          :class="item.key === active ? 'text-ink' : 'text-faint'"
          @click="$emit('select', item.key)"
        >
          <span
            class="h-1.5 w-1.5 rounded-full transition"
            :class="item.key === active ? 'bg-vermilion' : 'bg-transparent'"
          />
          {{ item.label }}
        </button>
      </li>
    </ul>
  </nav>
</template>
