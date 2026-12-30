# 英語と魔法の物語

TOEIC 500〜800点レベルの単語・文法を、RPG風のバトルで学ぶブラウザゲームです。

**公開URL：** https://toeic-magic.vercel.app/ （mainへのマージで自動更新。PRごとにプレビュー環境が作られる）

AI駆動開発（Claude Code）の実践として、企画から振り返りまでを工程ごとに進めます。

## ドキュメント

| 工程 | ファイル |
| --- | --- |
| 企画 | [docs/01-project-plan.md](docs/01-project-plan.md) |
| 運用ルール | [docs/00-dev-rules.md](docs/00-dev-rules.md) |
| 要件定義 | [docs/02-requirements.md](docs/02-requirements.md) |
| 設計 | [docs/03-design.md](docs/03-design.md) |
| 問題生成の手順 | [docs/04-question-workflow.md](docs/04-question-workflow.md) |

## 開発

Node.js 26（LTS）が必要です。

```
npm install       # 依存パッケージを入れる
npm run dev       # 開発サーバーを起動する
npm run lint      # Lint（oxlint）
npm run typecheck # 型チェック
npm test          # 単体テスト（Vitest）
npm run test:e2e  # E2Eテスト（Playwright。ローカルではMicrosoft Edgeを使う）
npm run build     # 本番用にビルドする
npm run format    # コードを整形する（Prettier）
npm run questions:validate  # 問題データを検証する
npm run questions:crosscheck -- <ファイル>  # Gemini APIでクロスチェックする（.env にキーが必要）
npm run art:generate -- <絵の名前> [枚数]  # 敵・タイトル（title）・背景（bg-<敵>）・装備とペット（item-<ID>）の絵を生成する（有料、上限2ドル）
npm run art:optimize -- <絵の名前> <番号>  # 選んだ絵をアプリ用のWebPにする
```
