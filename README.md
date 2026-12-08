# Kurashi — 暮らしのお金

CSV で明細を取り込み、毎月の収支と推移をスマホで見るための個人アプリ。
Nuxt 4 + Tailwind CSS v4 + D3 + Storybook + PWA。

## なぜ Nuxt か

- **取り込みをサーバで行う**: CSV の解釈・重複排除・保存を Nitro の API に置くと、ブラウザ側は投げるだけになる。
- **PWA**: ホーム画面から開けて、圏外でも直近の画面が出る。
- **Storybook**: 部品を状態ごとに確認してからページに組み込む（`bun run storybook`）。

## 画面

| path | 中身 |
|---|---|
| `/` | 今月の支出・収入・残り、カテゴリ別の横棒、最近の取引 |
| `/trend` | 直近6か月の支出推移（D3 エリア）、合計と平均 |
| `/import` | CSV の取り込みと結果（新規 / 重複 / 読み飛ばし） |

## 部品（Storybook）

`MoneyText` `AppButton` `CategoryChip` `StatTile` `TransactionRow` `AppTabBar` `CategoryBar` `TrendChart` `ImportDropzone`

## 端末（CLI とブラウザのコンソール）

同じコマンド定義（`server/utils/commands.ts`）を2つの入口から使う。

- **`kurashi`** — Mac の端末から。DB を直接読むのでサーバーが止まっていても動く
- **`/console`** — スマホのブラウザ。`/api/exec` 経由で同じコマンドを実行

```bash
kurashi                 # 一覧
kurashi summary 11      # 2026年11月の収支
kurashi top 5           # 支出の多いカテゴリ
kurashi trend 12        # 月ごとの支出（棒グラフ）
kurashi list 11         # 明細（新しい20件）
kurashi search 楽天     # 内容を検索
```

シェルは介さない。実行できるのは定義済みのコマンドだけで、任意のOSコマンドは走らない。

## 開発

```bash
bun run check        # lint → typecheck → test をまとめて
bun run lint         # ESLint（@nuxt/eslint）
bun run typecheck    # nuxt typecheck（vue-tsc）
bun run test         # Vitest（test/*.test.ts）
```

CI は `.github/workflows/ci.yml`（bun → lint → typecheck → test → build）。
push と PR のたびに同じ4つが回る。

## 構成

- **@vueuse/nuxt** — 画面に戻ったら取り直す（`useWindowFocus`）など、定型処理の集まり
- **zod** — 取込データの検証を型とセットで書く
- **Vitest** — 金額の整形と CSV パースを単体テスト（10件）
- **@nuxt/eslint** — コードの揺れを止める

```bash
bun install
bun run dev                    # このMac: http://localhost:3010
bun run dev --host 0.0.0.0     # LAN / Tailscale から開く
bun run storybook              # http://localhost:6006
```

### スマホから開く（Tailscale）

開発サーバは Tailscale の IP にだけ bind して起動する。同じ Wi-Fi の他端末からは見えない。

```bash
bun run dev --host $(/Applications/Tailscale.app/Contents/MacOS/Tailscale ip -4) --port 3010
# → http://100.86.230.26:3010
```

localhost では開けなくなるので、Mac からも Tailscale の IP を使う。
LAN に開きたい事情があるときだけ `--host 0.0.0.0` にし、`.env` に `KURASHI_USER` / `KURASHI_PASS` を置く
（`server/middleware/auth.ts` が localhost 以外に Basic 認証を要求する）。`.env` は git 管理外。

## CSV の読み方

`server/utils/csv.ts` が列名から位置を推定する。マネーフォワード ME の書き出しを主対象に、
`日付` `金額` `内容` があれば最低限読める。`振替=1` と `計算対象=0` の行は集計から外す。
文字コードは UTF-8 を優先し、文字化けが多いときは Shift_JIS として読み直す。

重複排除は `日付 + 金額 + 内容 + 金融機関` のハッシュを主キーにして行う（同じ CSV を2回入れても増えない）。

## 保存

`.data/finance.db`（SQLite / better-sqlite3）。**vault には置かない**（同期されるため）。
CSV 原本は手元のディスクに残す前提で、DB は再取り込みできる。
