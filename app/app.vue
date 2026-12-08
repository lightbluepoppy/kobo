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
</script>

<template>
  <div class="mx-auto flex min-h-dvh max-w-md flex-col bg-paper">
    <NuxtRouteAnnouncer />
    <main class="flex-1">
      <NuxtPage />
    </main>
    <AppTabBar :items="tabs" :active="active" @select="p => navigateTo(p)" />
  </div>
</template>
