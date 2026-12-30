# 問題生成の手順

作成日：2026-12-20 / 作成者：T.S / 対応Issue：#33、#37

設計書の「問題生成の手順」を、実際に回すための手順書です。20問を1回分として、単語100問・文法50問に届くまで繰り返します。

## 全体の流れ

1回分（例：単語の1回目 `word-01`）は、次の6ステップで進めます。ファイルは `content/` の下に、段階ごとのフォルダに分けて残します。

| ステップ | 担当 | コマンド | できるファイル |
| --- | --- | --- | --- |
| 1. 生成 | Claude Code | （Claude Codeに依頼） | `content/raw/word-01.json` |
| 2. 自動チェック | スクリプト | `npm run questions:validate -- content/raw/word-01.json` | （なし。エラーがあれば直す） |
| 3〜5. クロスチェック | スクリプト＋Gemini API | `npm run questions:crosscheck -- content/raw/word-01.json` | `content/crosscheck/word-01.prompt.txt`、`word-01.answers.txt`、`content/checked/word-01.json`、`content/rejected/word-01.json` |
| 6. 抜き取り確認と採用 | PM・スクリプト | `npm run questions:sample -- content/checked/word-01.json` → 確認 → `npm run questions:adopt -- content/checked/word-01.json` | `content/review/word-01.md`、`src/data/questions/word.json` に追記 |

最後に、採用した分をPRにしてマージします。`content/` の中間ファイルも一緒にコミットし、品質チェックの記録として残します。

## 各ステップの詳細

### 1. 生成

Claude Codeに次のように依頼します。IDは採用済みの問題と重ならない番号から始めます。

> 単語問題を20問、`docs/03-design.md` のデータ形式で `content/raw/word-01.json` に作って。IDは w-0004 から。TOEIC 500点レベル、公式問題や市販教材の問題は使わない。

### 2. 自動チェック

形式のエラー（選択肢の数、正解の番号、重複など）があれば、その場で直してから次へ進みます。

### 3〜5. クロスチェック

`questions:crosscheck` が、正解を伏せた問題文の書き出し、Gemini APIでの解答、正解との突き合わせを1回で行います。問題文とGeminiの回答は `content/crosscheck/` にそのまま残ります。

**最初に1回だけの準備：**

1. Google AI Studio でGemini APIのキーを作ります
2. `.env.example` をコピーして `.env` を作り、`GEMINI_API_KEY=` の後ろにキーを書き込みます。`.env` はGitに入りません。キーをチャットやIssueに貼らないでください
3. モデルを変えたいときは `GEMINI_MODEL=` に書きます。空なら `scripts/lib/gemini.ts` の既定のモデルを使います

このコマンドは自分のPCでだけ動かします。CIやVercelにはキーを置きません。

**APIが使えないとき（手作業）：** `npm run questions:export -- content/raw/word-01.json` で `content/crosscheck/word-01.prompt.txt` を作り、中身を別会社のAIのチャットに貼ります。返ってきた回答（`1: B` のような行）を `content/crosscheck/word-01.answers.txt` に保存し、`npm run questions:import -- content/raw/word-01.json` で突き合わせます。説明の文が混ざっていても、回答の行だけを読み取ります。

**突き合わせの結果：** 正解と回答が一致した問題だけが `content/checked/` に残り、`crossChecked` が `true` になります。一致しなかった問題は `content/rejected/` に、AIの回答と一緒に記録されます。除外した問題は、原則として作り直さずに捨てます（作り直す場合は、新しいIDで1. からやり直す）。

### 6. 抜き取り確認と採用

**抜き取り確認は任意です**（2026-12-30、PMの決定）。語学の問題はAIでも誤りが起きにくく、これまでの抜き取りでも誤りは0件だったためです。自動チェックとクロスチェックは、これまでどおり必ず通します。

1. `questions:sample` で、残った問題の1割（最低1問）が `content/review/word-01.md` に書き出されます。記録として残します
2. PMが確認したときだけ、正しい問題に `- [x]` を付けます。誤りが見つかったら、`content/checked/word-01.json` からその問題を直すか消し、誤りの数と比率をIssueに書きます
3. `questions:adopt` で採用済みの問題データに追記します。チェックを付けた問題は `humanReviewed` が `true` になり、付けていない問題は `false` のままです

## 記録すること

1回分ごとに、タスクIssueに次を残します。W10の振り返りで、AI生成問題の品質を数字で説明するためです。

- 生成した問題数、クロスチェックで除外した問題数（除外率）
- 抜き取りで確認した問題数、見つかった誤りの数（誤りの比率）
- かかった時間とAIへの指示回数（GitHub Projectの項目）

## 補足

- 画面づくり用に先に入れたサンプル問題（w-0001〜0003、g-0001〜0002）も、#50でクロスチェックにかけた（`content/*/sample-01.*`）。採用済みの問題は、すべてクロスチェックを通っている
- 900点の問題（`content/*/word-12・13`、`grammar-07`）はクロスチェックと抜き取りまで通したが、#70で難易度の上限を800点にしたため採用データから外した。上限を上げるときは `questions:adopt` で戻せる

## 自動で増やす（#74）

PMの依頼「週次のトークンが余ってそうなら自動で問題を増やす」に応じて、Claudeアプリの定期タスク（週1回、木曜18時。週の使用量のリセットは金曜1時）で回します。手順は上と同じで、人の確認を待たずに最後まで進めます。PMの決定で、**余裕があるだけ20問ずつ追加し、週の使用量が60%に達したら止めます**。**採用済みの問題（単語＋文法）が全体で2000問に達したら、定期タスクそのものを終了します**（PMの決定）。

1. **始めるか決める**：Claude Codeの使用量を見て、次のどれかに当てはまれば何もせずに終わる
   - 週の使用量が60%以上
   - 5時間の使用量が50%以上
   - 開いたままの「問題の自動追加」PRがある
   - 採用済みの問題が2000問以上ある（このときは定期タスクを止める）
2. **20問ずつ繰り返す**：次の a〜c を1回分として繰り返す
   - a. **レベルと種類を選ぶ**：出題中のレベル（`src/domain/stages.ts` の `levels`）のうち、採用済みの問題が最も少ないレベル。種類は、そのレベルで単語が文法の2倍未満なら単語、そうでなければ文法（単語：文法＝2：1を保つ）
   - b. **生成**：20問を `content/raw/` に作る。IDとファイル番号は既存の最大の次から。既存の問題（`content/raw/` の全ファイル）と同じ単語・同じ文型は作らない
   - c. **チェックと採用**：`questions:validate` → `questions:crosscheck` → `questions:sample` → `questions:adopt`。除外された問題は捨てる（作り直さない）。整形してコミットする
   - 採用済みが2000問に達したら繰り返しをやめる（最後の1回分は、2000問を超えない数だけ作る）
   - 1回分ごとに使用量を見て、**週の使用量が60%以上**、または5時間の使用量が80%以上になったら繰り返しをやめる。安全のため、1回の実行で15回分（300問）を上限にする
3. **PRとマージ**：`npx prettier --write content src` で整形し、`npm run lint`・`typecheck`・`test` を通す。PRを1つ作り、CIが通ればマージする（開発ルールのとおり）
4. **記録**：Issueを1件作り、回数・レベルごとの採用数・除外数・止めた理由（使用量・上限）をPRとIssueに書く

止める条件：Gemini APIのエラー、検証の失敗、CIの失敗のときは、マージせずにPRを開いたまま終わる（それまでに採用した分はブランチに残る）。次の週は、開いたPRがあるので何もしない。PMが直すかPRを閉じると再開する。
