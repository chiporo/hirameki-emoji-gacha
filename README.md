# ひらめき！絵文字ガチャ

絵文字を1〜3個引き、創作条件と組み合わせた画像生成プロンプトを作る静的サイトです。
GitHub Pagesへの移行用に、公開中のバージョン6から書き出しました。

## 最初に読むもの

- [手動準備の手順](docs/SETUP-JA.md) — GitHubへのアップロードからCodexへの引き継ぎまで。
- [Codexへの引き継ぎ文](CODEX-HANDOFF.md) — 内容を最初の依頼として送ってください。
- [書き出し元と確認結果](docs/EXPORT-INFO.md) — 元の版、変更点、確認範囲。

## 公開設定

想定リポジトリは `chiporo/hirameki-emoji-gacha`、想定公開URLは
`https://chiporo.github.io/hirameki-emoji-gacha/` です。
これは移行先の想定値であり、このZIPを作成した時点ではGitHubへの登録・公開はしていません。
別のユーザー名・リポジトリ名を使う場合は、Codexに実際の公開URLを伝え、
`dist/index.html` の `og:url`、`og:image`、`twitter:image` を合わせて変更してください。

GitHubの **Settings → Pages → Source** は **GitHub Actions** を選びます。
同梱の `.github/workflows/pages.yml` が `dist/` の中身だけを公開します。
`main` への更新と手動実行に対応しています。ビルドやパッケージのインストールは不要です。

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

書き出し時は既存の23件が成功しています。

## ファイル

| パス | 内容 |
| --- | --- |
| `dist/index.html` / `dist/style.css` | 画面・デザイン |
| `dist/app.mjs` | 操作、演出、コピー、ブラウザ保存 |
| `dist/engine.mjs` | 抽選とプロンプト生成 |
| `dist/options.mjs` | 創作条件と除外設定 |
| `dist/emoji.mjs` | 絵文字データ |
| `dist/favicon.svg` | 実際のファビコン |
| `dist/share-card-final.png` | 設定中の共有サムネイル |
| `dist/THIRD-PARTY.md` | Unicodeデータの利用条件 |
| `scripts/` | 絵文字データ更新用のスクリプトと国旗設定 |
| `tests/` | 既存の自動テスト |

## 保存データ

履歴・お気に入り・設定は、各ユーザーのブラウザのlocalStorageに保存されます。
保存キーは `hirameki-emoji-v1` です。ユーザーデータはこのZIPには含まれません。
URLのドメインが変わるため、旧サイトの保存データは新サイトへ自動では移りません。
必要なデータがある場合は、旧サイトを終了する前に取り出す方法をCodexと用意してください。

## 参考資料

- https://docs.github.com/en/repositories/creating-and-managing-repositories/quickstart-for-repositories
- https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://github.com/actions/starter-workflows/blob/main/pages/static.yml
- https://learn.chatgpt.com/docs/cloud
- https://learn.chatgpt.com/docs/app
