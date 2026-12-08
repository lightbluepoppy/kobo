# Kobo（工房）

作った道具を、ひとつの端末から動かすハブアプリ。Nuxt 4 + Tailwind + Storybook。

- `/` ホーム — ツールのカード一覧
- `/console` 端末 — 全ツールのコマンドを1か所から
- `/kurashi` 暮らしのお金 — 収支・推移・取り込み（Nuxt の中に実装）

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

## 開発

```bash
bun run dev --host $(/Applications/Tailscale.app/Contents/MacOS/Tailscale ip -4) --port 3010
bun run storybook
bun run check      # lint → typecheck → test
```

CI は `.github/workflows/ci.yml`（bun → lint → typecheck → test → build）。
