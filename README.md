# 絶対成功する領地改革 (Absolute Success)

**Language / 言語:**
日本語 | [English](docs/README.en.md) | [Español](docs/README.es.md) | [繁體中文](docs/README.zh-TW.md) | [简体中文](docs/README.zh-CN.md) | [한국어](docs/README.ko.md) | [Français](docs/README.fr.md) | [Italiano](docs/README.it.md) | [Русский](docs/README.ru.md)

---

## ゲーム概要

**「どんな選択をしてもバッドエンドなし！序盤のピンチや失敗さえも終盤の大逆転へと繋がり、必ず大成功（Good End）にたどり着く爽快・領地経営シミュレーション」**

- **ストレスフリーな領地改革**：バッドエンド・ゲームオーバーは一切ありません。
- **災い転じて大逆転**：序盤に失敗（災い）が重なるほど、終盤で予想外の大逆転が起き、富・人口・食糧・治安・名声が爆発的に成長します。
- **全16種類のGood End & 図鑑**：成長した軸と逆転規模に応じた15種類のエンディングに加え、約3%の確率で到達する16個目の「奇跡」ルートを収録。
- **SNSシェア & リザルト画像生成**：X・Bluesky・Facebook連携、クリップボードコピー、ドット絵付きリザルトカード（PNG）の保存に対応。
- **多言語対応（9言語）**：日本語・英語・スペイン語・中国語（繁体字/簡体字）・韓国語・フランス語・イタリア語・ロシア語に対応。

---

## 多言語翻訳へのご協力（Contributions Welcome!）

本プロジェクトでは、**より自然な表現への翻訳改善や、新しい言語の追加（Pull Request）を随時受け付けています！**

1. すべてのゲーム内テキストは `public/locales/<言語コード>.json` に保存されています。
2. 既存の翻訳（例：`public/locales/en.json` など）を修正するか、`public/locales/ja.json` をベースに新しい `<lang>.json` を作成してください。
3. 以下のコマンドで全言語のキー整合性テストが実行できます：
   ```bash
   bun run test
   ```

---

## 開発コマンド

```bash
bun install     # 依存パッケージのインストール
bun run dev     # 開発サーバーの起動
bun run test    # ユニットテスト・多言語JSON整合性テストの実行
bun run build   # TypeScript型チェック + 本番ビルド (dist/)
```

---

## ディレクトリ構成

```text
.
├── docs/                  # 企画書・各言語版 README
│   ├── proposal.md        # ゲーム企画書
│   └── README.<lang>.md   # 多言語版 README
├── public/                # 静的ファイル
│   ├── images/            # タイトル画像など
│   └── locales/           # 多言語翻訳 JSON（ja, en, es, zh-TW, zh-CN, ko, fr, it, ru）
├── src/                   # ソースコード
│   ├── core/              # ゲームループ・状態管理・多言語・音声・シェア処理
│   ├── scenes/            # Canvas ドット絵領地レンダラー
│   ├── ui/                # SVG アイコン等の UI コンポーネント
│   └── main.ts            # エントリーポイント・画面描画
└── tests/                 # テストコード
```

---

## ライセンス

MIT License — © 2026 Kindness / ArcCosine
