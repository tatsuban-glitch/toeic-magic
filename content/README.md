# content/

採用前の問題データと、品質チェックの記録を置くフォルダです。手順は [docs/04-question-workflow.md](../docs/04-question-workflow.md) を見てください。

| フォルダ | 中身 |
| --- | --- |
| `raw/` | 生成した直後の問題 |
| `crosscheck/` | 別会社のAIに貼る問題文（`.prompt.txt`）と、その回答（`.answers.txt`） |
| `checked/` | クロスチェックで正解が一致した問題 |
| `rejected/` | クロスチェックで除外した問題（AIの回答付き） |
| `review/` | 抜き取り確認のチェックリスト |
