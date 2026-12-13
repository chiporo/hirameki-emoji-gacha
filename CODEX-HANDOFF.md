# Codexへの引き継ぎ

「ひらめき！絵文字ガチャ」はGitHub Pagesで公開中です。
構成は [README](README.md)、デプロイ方法は [更新・公開手順](docs/SETUP-JA.md) を参照してください。

## 公開環境

- 公開リポジトリは `chiporo/hirameki-emoji-gacha` です。
- [公開サイト](https://chiporo.github.io/hirameki-emoji-gacha/) はリポジトリ名のサブパスから配信されます。
- `dist/` の中身を配信する静的サイトです。ビルドや外部AI APIは不要です。
- `main` への反映で [Pagesワークフロー](.github/workflows/pages.yml) が実行されます。

## 維持するもの

ロボット型の筐体・レバーの回転とタップ操作・PCとスマホのレイアウト・抽選ロジック・絵文字分類・創作条件・
プロンプト文・除外設定・ロック・お気に入り・履歴・コピー・紙とカプセルの演出を維持してください。
localStorageの保存キー `hirameki-emoji-v1` とデータ構造は変えないでください。

## 更新時の確認

- 抽選やプロンプトに関わる変更では `node --test tests/engine.test.mjs` を実行します。
- 表示や操作に関わる変更ではPCとスマホ幅（360〜430px）で確認します。
  CSS、JSモジュール、ファビコンはリポジトリ名のサブパスでも解決できる相対参照を使います。
- 看板は Mochiy Pop One、見出し・ボタンは M PLUS Rounded 1c を使います。文字を追加する場合はサブセットの収録範囲も確認してください。
- 公開URLや共有画像を変更する場合は、`dist/index.html` の `og:url`、`og:image`、`twitter:image` を合わせます。
  `note:card` と `twitter:card` は `summary_large_image` を維持します。
- 公開を伴う変更では、GitHub Actionsのデプロイ結果を確認します。

## 旧サイトと保存データ

旧ChatGPT SitesのURLと移行時の確認結果は [移行記録](docs/EXPORT-INFO.md) にあります。
旧サイトの公開状態や転送設定を扱う場合は、先に利用者の意向を確認します。
旧サイトの履歴やお気に入りは各ブラウザの旧ドメインに保存されており、自動では移行されません。
