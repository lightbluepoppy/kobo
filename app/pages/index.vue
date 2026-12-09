<script setup lang="ts">
type ToolMeta = { id: string; title: string; subtitle: string; href: string | null; commands: { name: string; usage: string; summary: string }[] }
const { data } = await useApiFetch<{ tools: ToolMeta[] }>('/api/commands')
const tools = computed(() => data.value?.tools ?? [])
</script>

<template>
  <section class="px-5 pb-24 pt-8">
    <header>
      <p class="text-[11px] tracking-[0.14em] text-faint uppercase">Kobo</p>
      <h1 class="mt-1 text-[26px] font-semibold tracking-tight text-ink">工房</h1>
      <p class="mt-1.5 text-[12px] leading-relaxed text-muted">
        作った道具を、ひとつの端末から動かす。
      </p>
    </header>

    <ul class="mt-6 space-y-3">
      <li v-for="t in tools" :key="t.id">
        <NuxtLink
          v-if="t.href"
          :to="t.href"
          class="block rounded-2xl border border-line bg-surface px-4 py-4 transition hover:border-ink/30"
        >
          <div class="flex items-baseline justify-between">
            <h2 class="text-[15px] font-medium text-ink">{{ t.title }}</h2>
            <span class="font-mono text-[11px] text-faint">{{ t.id }}</span>
          </div>
          <p class="mt-1 text-[12px] leading-relaxed text-muted">{{ t.subtitle }}</p>
          <p class="mt-3 font-mono text-[11px] text-brass">{{ t.commands[0]?.usage }} など</p>
        </NuxtLink>

        <div v-else class="rounded-2xl border border-line bg-surface px-4 py-4">
          <div class="flex items-baseline justify-between">
            <h2 class="text-[15px] font-medium text-ink">{{ t.title }}</h2>
            <span class="font-mono text-[11px] text-faint">{{ t.id }}</span>
          </div>
          <p class="mt-1 text-[12px] leading-relaxed text-muted">{{ t.subtitle }}</p>
          <div class="mt-3 flex flex-wrap gap-1.5">
            <span
              v-for="c in t.commands.slice(0, 3)"
              :key="c.name"
              class="rounded-full bg-paper px-2.5 py-1 font-mono text-[10.5px] text-muted ring-1 ring-line"
            >{{ c.usage }}</span>
          </div>
        </div>
      </li>
    </ul>

    <NuxtLink
      to="/console"
      class="mt-5 flex items-center justify-between rounded-2xl bg-ink px-4 py-4 text-paper"
    >
      <div>
        <p class="font-mono text-[12px]">端末をひらく</p>
        <p class="mt-1 font-mono text-[10.5px] text-paper/50">kurashi summary · wardrobe day · seimei 佐藤 太郎</p>
      </div>
      <span class="font-mono text-[16px] text-brass">›</span>
    </NuxtLink>
  </section>
</template>
