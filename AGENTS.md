# AGENTS.md

このドキュメントは、本リポジトリ（**絶対成功する領地改革 / Absolute Success**）で作業する開発者および AI エージェント向けのプロジェクト全体ルールをまとめたものです。

---

## 1. プロジェクト概要

- **概要**: 「どんな選択をしてもバッドエンドなし、序盤の失敗さえ終盤の大逆転に繋がり必ず Good End に到達する」領地経営シミュレーションゲーム（クライアントサイド SPA）。
- **技術スタック**: TypeScript / Vite / Vitest（バックエンド・Workers・DB なしの静的サイト構成）
- **ホスティング / デプロイ**: **Cloudflare Pages**（プロジェクト名: `absolute-success-frontier`）

---

## 2. デプロイ・CLI 選定方針（Wrangler 継続採用）

- **採用ツール**: 本プロジェクトでは引き続き **`wrangler`** を採用します（Cloudflare CLI `cf` への移行は行いません）。
  - 理由: 本プロジェクトは純粋な静的フロントエンドであり、Cloudflare Pages（`wrangler pages deploy`）および `wrangler.toml`（`pages_build_output_dir = "dist"`）による最小構成で安定運用できているため。
- **設定ファイル**:
  - `wrangler.toml`: Pages の出力ディレクトリ（`dist`）および `compatibility_date` を管理。
  - `public/_headers`: Cloudflare Pages 配信時のセキュリティヘッダーおよび `/locales/*` のキャッシュ制御を管理。
- **デプロイに関する注意**:
  - `bun run deploy`（`bun run build && bunx wrangler pages deploy dist --project-name=absolute-success-frontier`）による本番デプロイは、**ユーザーから明示的な指示がある場合のみ**実行してください。
  - 将来的に Workers（Static Assets）や D1 / KV 等のバックエンド機能を追加する設計変更が発生した場合に限り、`cf` への移行を再検討してください。

---

## 3. ディレクトリ構成と責務

- `src/core/`: ゲームのコアロジック（状態管理、ターン進行、イベント、エンディング判定、i18n、音声、SNS シェア、ストレージ、型定義）。
  - **DOM や Canvas に依存させない**こと（Vitest で純粋に単体テストできる状態を維持する）。
- `src/scenes/`: Canvas によるドット絵領地レンダラー（`TerritoryCanvas.ts`）。
- `src/ui/`: SVG アイコン等の UI コンポーネント（`icons.ts`）。
- `src/main.ts` / `src/style.css` / `index.html`: エントリーポイント・画面描画・スタイル・OGP メタデータ。
- `public/`: 静的アセット（`locales/*.json`, `images/`, `favicon.svg`, `_headers`）。
- `tests/`: Vitest テストコード（`gameState.test.ts`）。
- `docs/`: ゲーム企画書（`proposal.md`）および各言語版 README（`README.<lang>.md`）。

---

## 4. 開発・コーディングルール

### TypeScript / ビルド規約
- パッケージマネージャーおよびスクリプト実行には **Bun**（`bun` / `bunx`）を使用します（`npm` / `npx` や `package-lock.json` は使用せず、`bun.lock` で依存関係を管理します）。
- `tsconfig.json` は `strict: true`、`noUnusedLocals: true`、`noUnusedParameters: true`、`noFallthroughCasesInSwitch: true` が有効です。型エラーや未使用変数・未使用引数を残さないでください。
- `vite.config.ts` で `base: './'` を設定しているため、アセット参照は相対パス基準で動作するようにしてください。
- `dist/`、`node_modules/`、`.wrangler/` などの生成物は手動編集やコミットを行わないでください。

### ゲーム設計上の不変条件
- **バッドエンドなし**: どの選択・乱数であっても必ず全16種類の Good End のいずれかに到達する設計を維持してください。
- **大逆転構造**: 序盤の失敗（災い）が終盤の逆転成長に繋がるコア体験および、テストで検証されているバランス要件（初期値範囲、ターン4・6の確定成功、軸の偏り、ランク/ティア整合性など）を壊さないでください。

### 多言語対応（i18n）ルール
- 本プロジェクトは以下の **9言語** に対応しています：
  `ja`, `en`, `es`, `zh-TW`, `zh-CN`, `ko`, `fr`, `it`, `ru`
- すべてのゲーム内テキストは `public/locales/<言語コード>.json` で管理します。ソースコード内に表示用テキストをハードコードしないでください。
- UI キー・イベント（32種）・エンディング（16種）を追加または変更する場合は、**全9言語の JSON ファイルのキー整合性を必ず維持**してください。

---

## 5. 必須コマンドと検証フロー

作業の前後・完了時には以下のコマンドを使用してください。

```bash
bun install     # 依存パッケージのインストール（bun.lock を更新）
bun run dev     # Vite 開発サーバーの起動
bun run test    # Vitest 実行（ゲームロジック + 全9言語の i18n JSON 整合性テスト）
bun run build   # TypeScript 型チェック (tsc --noEmit) + 本番ビルド (dist/)
```

> [!NOTE]
> `bun test` は Bun 組み込みのテストランナーを起動するため、Vitest を実行する場合は必ず `bun run test` を使用してください。

### 変更完了時のチェックリスト
1. `bun run test` がすべてパスすること。
2. `bun run build` がエラーなく完了すること。
3. 多言語 JSON を編集した場合、全9言語でキー欠落・構造不整合がないこと（`bun run test` で検証）。
