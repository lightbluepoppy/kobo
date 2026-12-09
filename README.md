# Kobo（工房）

作った道具を、ひとつの端末から動かすハブアプリ。Nuxt 4 + Vue 3 + Tailwind + Storybook。

**デモ（静的版）: https://lightbluepoppy.github.io/kobo/**

> デモは**架空の明細**で動いています。画面上部に「サンプルデータ（架空の明細）」の帯が出ます。実在の取引は入っていません。

<p>
  <img src="docs/home.png" width="230" alt="ホーム画面">
  <img src="docs/kurashi.png" width="230" alt="今月の収支">
  <img src="docs/trend.png" width="230" alt="支出の推移">
</p>

## 画面

- `/` ホーム — ツールのカード一覧
- `/console` 端末 — 全ツールのコマンドを1か所から
- `/kurashi` 暮らしのお金 — 収支・推移・取り込み（Nuxt の中に実装）

家計の数字は、月を切り替えたときも画面に戻ったときも必ず取り直します。金額の計算は1か所の純関数にまとめ、テストで固定しています。

## ツールの種類

| 種類 | 例 | 呼び方 |
|---|---|---|
| 内蔵 | kurashi | `server/utils/kurashi.ts` のコマンドを直接実行 |
| 外部 CLI | wardrobe, seimei, tasks | 別プロジェクトの `bun src/cli/...` を spawn（シェル無し・配列引数） |

追加は `server/utils/tools.ts` の `tools` 配列に1件足すだけ。ホームとコンソールの候補は自動で追従する。

## コマンド

`tasks` だけは `localOnly`（サンプル公開時・デモDBでは一覧から消える）。`private/` のノートは既定で出さず、`--all` で含める。

```bash
kobo                       # ツール一覧
kobo kurashi summary 11    # 家計: 2026年11月の収支
kobo wardrobe day          # 服: 今日の天気でコーデ
kobo seimei 佐藤 太郎      # 姓名判断
```

同じものをブラウザの `/console` からも実行できる（`/api/exec`）。

## 使っているもの

- **Nuxt 4 / Vue 3**（`<script setup>`、Composition API、TypeScript）、**Tailwind CSS**
- **PWA**（`@vite-pwa/nuxt`）でスマホのホーム画面から起動
- **SQLite**（better-sqlite3）。APIは `server/api` に置き、明細は `~/.kurashi/finance.db` に保存
- **Vitest**（金額計算・CSV取り込み・コマンド解釈）、**Storybook**、**GitHub Actions** で lint → 型チェック → テスト → ビルド
- グラフは **d3** でSVGを描き、Vueの値と `nextTick` でタイミングを合わせる

## 画面まわりで気をつけたこと

- 集計は画面ごとに書かず `computed` とサーバー側の1か所に寄せる（画面によって数字がずれないように）
- 金額は円単位の整数で持ち、表示のときだけ整形する
- 空の状態を必ず用意する（明細が無いときは取り込みへ誘導する）
- スマホ前提の幅（最大 430px）で組み、PCでは中央に置く

## サンプルデータ（見せる用）

実データには触らず、別ファイルに架空の明細を作る。

```bash
bun scripts/gen-demo-data.ts      # 2022-01〜今年末（約3,500件）→ ~/.kurashi/demo.db
bun run build
KURASHI_DB=$HOME/.kurashi/demo.db NITRO_HOST=<tailscale-ip> PORT=3011 node .output/server/index.mjs
```

- 乱数はシード固定なので、同じ引数なら同じ結果（`--from --to --seed --out` で変更可）
- 今日より先の日付は作らない（進行中の月が未来の明細で埋まらない）
- `KURASHI_DB` が既定以外なら、画面上部に「サンプルデータ（架空の明細）」の帯が出る

## 静的デモの作り方（GitHub Pages）

GitHub Pages はサーバーを動かせないため、APIの応答をJSONに書き出し、画面の取得先だけを差し替えて静的サイトにしています。APIのロジックは書き写していません（実際のAPIを一度叩いて、その応答を保存）。

```bash
bun run build                     # サーバー入りのビルド
bun scripts/export-demo-json.ts   # 架空DBから public/demo/*.json を作る
NUXT_PUBLIC_DEMO=1 NUXT_APP_BASE_URL=/kobo/ bun run generate
# .output/public を公開する
```

- 画面の取得先の差し替えは `app/composables/useApiFetch.ts` の1ファイルだけ（画面のコードは分岐していません）
- `NUXT_PUBLIC_DEMO=1` のときだけ `public/demo/*.json` を読みます
- 端末画面は、明細JSON（`public/demo/data.json`）をブラウザで計算するので、**任意の月・検索もデモで動きます**

## 開発

```bash
bun run dev --host $(tailscale ip -4) --port 3010
bun run storybook
bun run check      # lint → typecheck → test
```

CI は `.github/workflows/ci.yml`（bun → lint → typecheck → test → build）。

## 制約

- **端末（console）画面は、kurashi のコマンドだけデモで動きます**。コマンドの実装（`app/utils/kurashi-core.ts`）はサーバーと共通で、デモでは書き出した明細JSONをブラウザ側で計算しています。外部CLIを呼ぶツール（wardrobe / seimei）はローカルでのみ動きます
- デモの明細は乱数で生成した架空のデータです

## ライセンス

個人で作っているものです。コードは参考目的で公開しています。
