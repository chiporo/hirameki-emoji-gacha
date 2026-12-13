# ひらめき！絵文字ガチャ

絵文字を1〜3個引き、創作条件と組み合わせた画像生成プロンプトを作る静的サイトです。

個数を選び、赤いレバーを回すかタップすると絵文字が出ます。レバーにフォーカスして Enter キーやスペースキーでも引けます。

[ひらめき！絵文字ガチャを開く](https://chiporo.github.io/hirameki-emoji-gacha/)

## 公開と更新

GitHub Pagesでは、GitHub Actionsが `dist/` の中身を配信します。
`main` に変更を反映すると [公開ワークフロー](.github/workflows/pages.yml) が自動で実行されます。
ビルドや依存パッケージのインストール、外部AI APIは不要です。

このGitHubリポジトリは公開されており、配信ファイルに加えてドキュメントやコミット履歴も閲覧できます。
手動で再公開する方法は [更新・公開手順](docs/SETUP-JA.md) を参照してください。

## ローカルで表示

Python 3が使える場合は、このフォルダで次を実行します。

```sh
python3 -m http.server 8000 --directory dist
```

ブラウザで `http://localhost:8000/` を開きます。
HTMLのダブルクリック（file://）ではなくHTTPサーバー経由で確認してください。
コピー機能はlocalhostまたはHTTPSで確認します。

## 自動テスト

Node.js 22以降を推奨します。依存パッケージはありません。

```sh
node --test tests/engine.test.mjs
```

## ファイル

| パス | 内容 |
| --- | --- |
| `dist/index.html` / `dist/style.css` | 画面・デザイン |
| `dist/app.mjs` | 操作、演出、コピー、ブラウザ保存 |
| `dist/engine.mjs` | 抽選とプロンプト生成 |
| `dist/options.mjs` | 創作条件と除外設定 |
| `dist/emoji.mjs` | 絵文字データ |
| `dist/capsule-pile.svg` | 筐体の背景カプセル |
| `dist/*.woff` | 看板・見出し・ボタン用の日本語フォント（必要な文字のみ収録） |
| `dist/favicon.svg` | 実際のファビコン |
| `dist/share-card-robot.jpg` | X・noteなどで使う共有サムネイル |
| `dist/THIRD-PARTY.md` | Unicodeデータと使用フォントの利用条件 |
| `scripts/` | 絵文字データ更新用のスクリプトと国旗設定 |
| `tests/` | 既存の自動テスト |

## 保存データ

履歴・お気に入り・設定は、使っているブラウザの `localStorage` に保存されます。
保存キーは `hirameki-emoji-v1` です。サイトからサーバーへの送信はありません。
旧ChatGPT SitesとGitHub Pagesは別のドメインのため、旧サイトの保存データは自動では引き継がれません。

## 関連ドキュメント

- [Codexへの引き継ぎ](CODEX-HANDOFF.md)
- [ChatGPT Sitesからの移行記録](docs/EXPORT-INFO.md)
