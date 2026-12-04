# Codexへの引き継ぎ文

このリポジトリは、ChatGPT Sitesで公開していた「ひらめき！絵文字ガチャ」の移行用ソースです。
`README.md`、`docs/EXPORT-INFO.md`、`.github/workflows/pages.yml` を読んで、GitHub Pagesへの移行を仕上げてください。

## 目標

- 想定リポジトリ：`chiporo/hirameki-emoji-gacha`。
- 想定公開URL：`https://chiporo.github.io/hirameki-emoji-gacha/`。
- 実際のリポジトリや公開URLが異なる場合は、実際の値に合わせてください。
- `dist/` の中身を配信する静的サイトです。ビルドや外部AI APIは不要です。
- `.github/workflows/pages.yml` を用意済みです。PagesのSourceはGitHub Actionsです。

## 維持するもの

既存のデザイン・PCとスマホのレイアウト・抽選ロジック・絵文字分類・創作条件・
プロンプト文・除外設定・ロック・お気に入り・履歴・コピー・紙とカプセルの演出を維持してください。
移行と関係のないリファクタリング、フレームワークへの作り直し、依存パッケージの追加は不要です。
localStorageの保存キー `hirameki-emoji-v1` とデータ構造は変えないでください。

## 作業

1. ファイル構成、相対パス、JSモジュール、CSS、画像、ファビコンがGitHub Pagesのサブディレクトリで動くか確認する。
2. `dist/index.html` の `og:url`、`og:image`、`twitter:image` が実際の公開URLを指すことを確認する。
   `note:card` と `twitter:card` の `summary_large_image` は維持する。
3. `node --test tests/engine.test.mjs` を実行する。既存23件が書き出し時に通過している。
4. 利用可能なブラウザでPCとスマホ幅（360〜430px）を確認する。
   1〜3個の抽選、条件3モード、絵文字ロック、個別ロック、スキップ、人物指定、除外、
   最新プロンプトのコピー、履歴とお気に入り、再読み込み後の保存復元を確認する。
5. GitHubへ変更を反映し、GitHub ActionsとPagesのデプロイ結果を確認する。
   権限や接続がなく自動操作できない部分は、利用者に必要な操作と画面を具体的に説明する。
6. 公開URLと確認結果を伝える。実行できなかった確認は明示する。

## 旧サイトと保存データ

旧公開URLは `https://hirameki-emoji-gacha.chiporo.chatgpt.site/` です。
旧サイトを削除・非公開化したり、転送ページへ変更したりしないでください。
新サイトの動作確認後に、利用者が切り替えを判断します。
旧ドメインの履歴・お気に入りは新ドメインに自動で移らず、ZIPにも含まれていません。
必要なら旧サイト終了前のデータ退避について案内してください。無断でデータを消去・上書きしないでください。

このソースには `prompt-catalog.html` は含まれていません。取得元のバージョン6に存在しなかったためです。
利用者から依頼がない限り、移行作業のために新しく作成する必要はありません。
