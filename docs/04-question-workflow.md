# 問題生成の手順

作成日：2026-12-20 / 作成者：T.S / 対応Issue：#33

設計書の「問題生成の手順」を、実際に回すための手順書です。20問を1回分として、単語100問・文法50問に届くまで繰り返します。

## 全体の流れ

1回分（例：単語の1回目 `word-01`）は、次の6ステップで進めます。ファイルは `content/` の下に、段階ごとのフォルダに分けて残します。

| ステップ | 担当 | コマンド | できるファイル |
| --- | --- | --- | --- |
| 1. 生成 | Claude Code | （Claude Codeに依頼） | `content/raw/word-01.json` |
| 2. 自動チェック | スクリプト | `npm run questions:validate -- content/raw/word-01.json` | （なし。エラーがあれば直す） |
| 3. 書き出し | スクリプト | `npm run questions:export -- content/raw/word-01.json` | `content/crosscheck/word-01.prompt.txt` |
| 4. クロスチェック | 別会社のAI | （Web画面に貼って回答を保存） | `content/crosscheck/word-01.answers.txt` |
| 5. 突き合わせ | スクリプト | `npm run questions:import -- content/raw/word-01.json` | `content/checked/word-01.json`、`content/rejected/word-01.json` |
| 6. 抜き取り確認と採用 | PM・スクリプト | `npm run questions:sample -- content/checked/word-01.json` → 確認 → `npm run questions:adopt -- content/checked/word-01.json` | `content/review/word-01.md`、`src/data/questions/word.json` に追記 |

最後に、採用した分をPRにしてマージします。`content/` の中間ファイルも一緒にコミットし、品質チェックの記録として残します。

## 各ステップの詳細

### 1. 生成

Claude Codeに次のように依頼します。IDは採用済みの問題と重ならない番号から始めます。

> 単語問題を20問、`docs/03-design.md` のデータ形式で `content/raw/word-01.json` に作って。IDは w-0004 から。TOEIC 500点レベル、公式問題や市販教材の問題は使わない。

### 2. 自動チェック

形式のエラー（選択肢の数、正解の番号、重複など）があれば、その場で直してから次へ進みます。

### 3〜4. クロスチェック

1. `content/crosscheck/word-01.prompt.txt` の中身をすべてコピーし、別会社のAI（無料版）のチャットに貼ります。正解は含まれていません
2. 返ってきた回答（`1: B` のような行）を、`content/crosscheck/word-01.answers.txt` に保存します。説明の文が混ざっていても、回答の行だけを読み取ります

### 5. 突き合わせ

正解と回答が一致した問題だけが `content/checked/` に残り、`crossChecked` が `true` になります。一致しなかった問題は `content/rejected/` に、AIの回答と一緒に記録されます。除外した問題は、原則として作り直さずに捨てます（作り直す場合は、新しいIDで1. からやり直す）。

### 6. 抜き取り確認と採用

1. `questions:sample` で、残った問題の1割（最低1問）が `content/review/word-01.md` に書き出されます
2. 中身を、その回のタスクIssueのコメントに貼り、1問ずつ正解と解説を確認します。正しければ `- [x]` にチェックを付け、同じ内容を `content/review/word-01.md` にも反映します
3. 誤りが見つかったら、`content/checked/word-01.json` からその問題を直すか消します。誤りの数と比率をIssueに書きます（企画書の目標は誤り2%以下）
4. `questions:adopt` で採用済みの問題データに追記します。チェックを付けた問題は `humanReviewed` が `true` になります

## 記録すること

1回分ごとに、タスクIssueに次を残します。W10の振り返りで、AI生成問題の品質を数字で説明するためです。

- 生成した問題数、クロスチェックで除外した問題数（除外率）
- 抜き取りで確認した問題数、見つかった誤りの数（誤りの比率）
- かかった時間とAIへの指示回数（GitHub Projectの項目）

## 補足

- 今 `src/data/questions/` にあるサンプル問題（単語3問・文法2問）は、画面づくり用の仮データで、クロスチェックを通っていません。本番の問題がそろった段階で、手順を通した問題に置き換えるか、この手順にかけ直します
