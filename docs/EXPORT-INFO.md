# ChatGPT Sitesからの移行記録

## 書き出し元

- 元のサイト：ひらめき！絵文字ガチャ
- 元の公開URL：https://hirameki-emoji-gacha.chiporo.chatgpt.site/
- 公開バージョン：6
- 元ソースのコミット：`fc1e68c8aaf62f3e847c1ea28f22c9bc0a4d7cd8`
- 書き出し日：2026年11月29日

Sitesのソースリポジトリから書き出しました。公開ページの画面コピーではありません。

## GitHub Pagesへの移行

1. `dist/index.html` の `og:url`、`og:image`、`twitter:image` の3つを、
   [GitHub Pagesの公開URL](https://chiporo.github.io/hirameki-emoji-gacha/) に合わせました。
2. `dist/.nojekyll` と `.github/workflows/pages.yml` を追加。
3. 2026年12月4日にGitHub Actionsで初回公開。以後の手順は [更新・公開手順](SETUP-JA.md) に記載。
4. [旧README](ORIGINAL-README.md) は書き出し元の記録として収録。
5. ChatGPT Sites専用の `.openai/hosting.json`、元リポジトリのGit内部データ・認証情報は移行用コピーの対象外です。

抽選・設定・プロンプト生成・保存・コピーのJavaScript、CSS、絵文字データ、
画風候補、画像、ファビコンは元ソースと同じです。
元のSitesプロジェクトへの編集、push、再公開は実施していません。

## 移行時の確認

- 既存の自動テスト：23件成功。
- 公開パスを再現したローカル環境でPC幅1440pxとスマホ幅360・390・430pxの表示・操作を確認。
- 共有画像、SVGファビコン、CSS、JSモジュールの読み込みをローカルで確認。
- GitHub Actionsでの初回デプロイ成功を確認。

X・noteでの共有カードの表示は各サービスの投稿プレビューで確認できます。

`prompt-catalog.html` は取得元の保存ソースにないため、収録していません。

## 保存データ

保存先はブラウザのlocalStorageで、キーは `hirameki-emoji-v1`。
コードの保存方式は変更していませんが、ドメインが変わるため旧サイトのデータは自動では移りません。
利用者の実際の履歴・お気に入り・設定は各ブラウザに保存されます。
