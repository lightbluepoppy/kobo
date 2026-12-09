<script setup lang="ts">
const route = useRoute()
const kurashiTabs = [
  { key: '/kurashi', label: '今月' },
  { key: '/kurashi/trend', label: '推移' },
  { key: '/kurashi/import', label: '取り込み' },
]
const rootTabs = [{ key: '/', label: 'ホーム' }]
const tabs = computed(() => [
  ...(route.path.startsWith('/kurashi') ? kurashiTabs : rootTabs),
  { key: '/console', label: '端末' },
])
const active = computed(() => route.path)

// サンプルDBで動いているときは必ず分かるように出す
const { data: meta } = await useApiFetch<{ demo: boolean }>('/api/meta', { watch: [] })
</script>

<template>
  <div class="mx-auto flex min-h-dvh max-w-md flex-col bg-paper">
    <div
      v-if="meta?.demo"
      class="sticky top-0 z-20 bg-brass/90 px-4 py-1.5 text-center font-mono text-[10.5px] tracking-wide text-ink"
    >サンプルデータ（架空の明細）</div>
    <NuxtRouteAnnouncer />
    <main class="flex-1">
      <NuxtPage />
    </main>
    <AppTabBar :items="tabs" :active="active" @select="p => navigateTo(p)" />
  </div>
</template>
