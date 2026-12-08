<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ fileName?: string; busy?: boolean }>()
const emit = defineEmits<{ file: [file: File] }>()

const over = ref(false)
const input = ref<HTMLInputElement | null>(null)

function pick(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (f) emit('file', f)
}
function drop(e: DragEvent) {
  over.value = false
  const f = e.dataTransfer?.files?.[0]
  if (f) emit('file', f)
}
</script>

<template>
  <div
    class="rounded-2xl border border-dashed px-5 py-6 text-center transition"
    :class="over ? 'border-vermilion bg-vermilion/5' : 'border-line bg-surface'"
    @dragover.prevent="over = true"
    @dragleave.prevent="over = false"
    @drop.prevent="drop"
  >
    <p class="text-[13px] text-ink">
      {{ fileName || 'CSV をここに落とす' }}
    </p>
    <p class="mt-1 text-[11px] text-faint">マネーフォワード ME などの書き出し</p>
    <input ref="input" type="file" accept=".csv,text/csv" class="hidden" @change="pick">
    <AppButton class="mt-4" size="sm" variant="ghost" :disabled="busy" @click="input?.click()">
      {{ busy ? '読み取り中…' : 'ファイルを選ぶ' }}
    </AppButton>
  </div>
</template>
