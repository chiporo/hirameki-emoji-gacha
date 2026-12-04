# GitHub Pagesの更新・公開手順

[ひらめき！絵文字ガチャ](https://chiporo.github.io/hirameki-emoji-gacha/) はGitHub Pagesで公開中です。
GitHubの **Settings → Pages → Build and deployment → Source** は **GitHub Actions** です。

## サイトを更新する

1. このリポジトリを開き、画面や機能を変更する場合は `dist/` の該当ファイルを編集します。
2. [READMEのローカル起動・テスト手順](../README.md#ローカルで表示)で変更箇所を確認します。
3. 作業ブランチからPRをマージするなどして、変更を `main` に反映します。
4. [Actionsの公開ワークフロー](https://github.com/chiporo/hirameki-emoji-gacha/actions/workflows/pages.yml)で最新の実行が成功したことを確認します。

Codexで更新する場合は既存の `chiporo/hirameki-emoji-gacha` を選び、必要に応じてGitHub連携のリポジトリアクセスを確認します。
構成と更新時の確認項目は [Codexへの引き継ぎ](../CODEX-HANDOFF.md) にあります。

## 手動で再公開する

1. [Deploy Hirameki Emoji Gacha](https://github.com/chiporo/hirameki-emoji-gacha/actions/workflows/pages.yml) を開きます。
2. **Run workflow** でブランチ **main** を選び、実行します。
3. 緑のチェックが付いたら、実行結果の **github-pages** に表示される公開URLを開きます。

公開設定のステップで失敗した場合は、[Settings → Pages](https://github.com/chiporo/hirameki-emoji-gacha/settings/pages) で **Source** が **GitHub Actions** になっているか確認します。

## コミットに使うメールアドレス

コミットの作成者情報は、公開リポジトリの履歴から閲覧できます。
GitHubの [Settings → Emails](https://github.com/settings/emails) で **Keep my email addresses private** を有効にすると、GitHub上で行う変更に `noreply` アドレスが使われます。
ローカルからコミットする場合も、同じ画面に表示される GitHub の `noreply` アドレスを [Gitのコミット用メールアドレス](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address) に設定してください。

## 公開先を変更したとき

`dist/index.html` の `og:url`、`og:image`、`twitter:image` を新しい公開URLに合わせます。
公開後、X・noteの投稿プレビューで共有画像を確認します。
ドメインを変更すると、履歴・お気に入り・設定の保存先も変わります。必要なデータは旧サイト側で確認してください。
