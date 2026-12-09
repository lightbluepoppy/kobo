/**
 * デモ（静的サイト）でも同じ画面を動かすための小さなラッパー。
 *
 * - 通常: これまでどおり `/api/*` を叩く（SQLite を読むサーバーが動いている）
 * - デモ: `NUXT_PUBLIC_DEMO=1` でビルドしたときだけ、`public/demo/*.json` を読む。
 *   GitHub Pages は静的ファイルしか置けないため、API の応答を JSON に書き出して同梱する。
 *   画面のコードは1行も分岐させない（呼び先だけ差し替える）。
 */
type ApiOpts = {
  query?: Record<string, unknown>
  watch?: unknown[]
}

export function useApiFetch<T>(path: string, opts: ApiOpts = {}) {
  const demo = useRuntimeConfig().public.demo

  if (!demo) {
    return useFetch<T>(path, opts as never)
  }

  // デモ: 月ごとの summary はファイルを分けてある
  const url = computed(() => {
    if (path === '/api/summary') {
      const month = opts.query?.month as { value?: string } | string | undefined
      const m = typeof month === 'string' ? month : month?.value
      return m ? `/demo/summary/${m}.json` : '/demo/summary/index.json'
    }
    if (path === '/api/trend') return '/demo/trend.json'
    if (path === '/api/commands') return '/demo/commands.json'
    if (path === '/api/meta') return '/demo/meta.json'
    return '/demo/index.json'
  })

  // 静的ホストでは prerender 時に相対URLを解決できないので、クライアントで取りに行く
  return useFetch<T>(url, { watch: [url], server: false })
}
