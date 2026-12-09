import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  // GitHub Pages 用の静的デモでは true（public/demo/*.json を読む）
  runtimeConfig: { public: { demo: process.env.NUXT_PUBLIC_DEMO === '1' } },
  compatibilityDate: '2026-12-07',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  app: {
    head: {
      title: 'Kobo — 作った道具を1つの端末で',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#FBF8F3' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
      ],
      link: [
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' },
      ],
    },
  },
  modules: ['@vite-pwa/nuxt', '@vueuse/nuxt', '@nuxt/eslint'],
  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'Kobo — 作った道具を1つの端末で',
      short_name: 'Kobo',
      lang: 'ja',
      display: 'standalone',
      background_color: '#FBF8F3',
      theme_color: '#FBF8F3',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      navigateFallback: '/',
      globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
    },
    devOptions: { enabled: false },
  },
})
