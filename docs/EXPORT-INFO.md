# 書き出し元と確認結果

## 書き出し元

- 元のサイト：ひらめき！絵文字ガチャ
- 元の公開URL：https://hirameki-emoji-gacha.chiporo.chatgpt.site/
- 公開バージョン：6
- 元ソースのコミット：`fc1e68c8aaf62f3e847c1ea28f22c9bc0a4d7cd8`
- 書き出し日：2026年11月29日

Sitesのソースリポジトリから書き出しました。公開ページの画面コピーではありません。

## 移行用コピーに加えた変更

1. `dist/index.html` の `og:url`、`og:image`、`twitter:image` の3つを、
   想定移転先 `https://chiporo.github.io/hirameki-emoji-gacha/` に変更。
2. `dist/.nojekyll` と `.github/workflows/pages.yml` を追加。
3. README、手動準備手順、Codexへの引き継ぎ文、`.gitignore` を追加。
4. 旧READMEは `docs/ORIGINAL-README.md` に参考資料として収録。
   旧READMEの「自動テスト8件」などは当時の記録で、今回の確認結果は23件成功です。
5. ChatGPT Sites専用の `.openai/hosting.json`、Git内部データ・認証情報は移行用コピーに含めていません。

抽選・設定・プロンプト生成・保存・コピーのJavaScript、CSS、絵文字データ、
画風候補、画像、ファビコンは元ソースと同じです。
元のSitesプロジェクトへの編集、push、再公開は実施していません。

## 確認

- 既存の自動テスト：23件成功。
- JSモジュールの構文確認。
- 相対参照されるモジュール、CSS、ファビコン、画像のファイル存在確認。
- 配布するZIPの整合性・展開構造確認。
- 原本とのファイル照合。

今回、GitHubアカウント側のリポジトリ作成・Pages有効化・実デプロイは実施していません。
GitHub Pages上での表示・操作や、X/noteが新URLから取得する共有カードの確認は、
Codexへの引き継ぎ後に行ってください。

`prompt-catalog.html` は取得元の保存ソースにないため、収録していません。

## 保存データ

保存先はブラウザのlocalStorageで、キーは `hirameki-emoji-v1`。
コードの保存方式は変更していませんが、ドメインが変わるため旧サイトのデータは自動では移りません。
このZIPに履歴・お気に入り・人物指定などの実際の保存状態は含まれていません。
