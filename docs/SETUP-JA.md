# GitHubとCodexの手動準備

この手順は、GitHubのブラウザ画面でファイルを登録し、そのリポジトリをCodexへ渡す方法です。
Gitのコマンド操作は不要です。すでにGitHub連携済みでも、新しいリポジトリへのアクセス許可を確認してください。

## 1. ZIPを展開する

`hirameki-emoji-gacha-migration.zip` をダウンロードして展開します。
`hirameki-emoji-gacha` フォルダ内に `dist`、`scripts`、`tests`、`docs`、`README.md`、
`CODEX-HANDOFF.md`、隠しフォルダ `.github`、隠しファイル `.gitignore` があります。

MacのFinderでは **Command + Shift + .（ピリオド）** で隠しファイルを表示できます。
GitHubへはZIPそのものではなく、展開した中身を登録します。

## 2. GitHubにリポジトリを作る

1. GitHubにログインし、右上の「＋」→ **New repository** を選ぶ。
2. Ownerは自分のアカウントを選ぶ。想定は `chiporo`。
3. Repository nameは **hirameki-emoji-gacha** にする。
4. Visibilityは **Public** を選ぶ。GitHub FreeでPagesを使うための構成です。
   ソースコードも公開されます。コードの利用許諾ライセンスはこのZIPで新しく設定していません。
5. **Add a README file** をONにして **Create repository** を押す。
   画面上の名称が異なる場合はREADMEを作成する設定を選ぶ。
6. もし同名リポジトリがすでにあったら、既存の内容を確認せずに上書きしない。
   別名を使う場合は、後でCodexにその名前を伝える。

## 3. 展開したファイルをアップロードする

1. リポジトリの **Code** タブを開く。
2. **Add file → Upload files** を選ぶ。
3. 展開した `hirameki-emoji-gacha` フォルダを開き、**その中身を全部**ドラッグ＆ドロップする。
   外側の `hirameki-emoji-gacha` フォルダごと入れない。
4. `.github` と `.gitignore` も含める。Macでは先にCommand + Shift + .で表示する。
5. 作成時のREADMEは、ZIPのREADMEで置き換えてよい。
6. コミットの説明に `Import Hirameki Emoji Gacha` などを入力して保存する。
   mainへ直接コミットできる場合は直接登録する。新しいブランチで提案された場合はPRを作成し、内容を確認してmainにマージする。

登録後、最上位に `dist/` と `.github/workflows/pages.yml` があることを確認します。
`hirameki-emoji-gacha/dist/` のように余分なフォルダが一段増えていたら、Codexに直してもらってください。

## 4. Codexへリポジトリを渡す

### ブラウザ版／Codex Cloud

1. 普段使っているCodexの画面を開く。
2. GitHubとの接続を確認する。
3. リポジトリ一覧に `chiporo/hirameki-emoji-gacha` を表示させる。
   出ない場合はGitHub連携のリポジトリアクセス設定で、新しいリポジトリを許可する。
4. 既存のクラウド環境にこのリポジトリを追加するか、このリポジトリを使う環境を作成して選ぶ。
   画面がリポジトリ未選択で作業開始できる構成なら、依頼文で対象リポジトリを明示して取得してもらう。
5. セットアップスクリプト・APIキー・環境変数は、このガチャの動作には不要。
   自動テストにはNode.jsが必要なので、CodexにNode.js 22以降が使えることを確認してもらう。
6. `CODEX-HANDOFF.md` の内容を最初の依頼として貼る。

最初は次の短い依頼でも大丈夫です。

> GitHubの自分の hirameki-emoji-gacha リポジトリを開いてください。README.md と CODEX-HANDOFF.md を読み、GitHub Pagesへの移行を仕上げてください。既存デザインと機能は維持してください。

CodexがPRを作る運用の場合は、確認後に **Merge pull request** でmainへ反映します。
作業ブランチに変更があるだけでは、main向けの自動公開には反映されません。

### MacのCodex／ChatGPTデスクトップアプリ

1. GitHub Desktopなどで、上で作ったリポジトリをMacへcloneする。
   GitHub Desktopでは **File → Clone repository** から選択できる。
2. Codexで **フォルダを開く／Open folder** 相当の操作を選び、そのclone先フォルダを開く。
3. `CODEX-HANDOFF.md` を読み、移行を仕上げるよう依頼する。
4. GitHubへのpushができない場合は、GitHub Desktopで変更をコミットして **Push origin** を押す。

Macでローカル作業をする場合、GitHubへのpush認証と、Codex CloudのGitHub連携は別の設定です。
Cloudだけを使う場合はGitHub Desktopの準備は不要です。

## 5. GitHub Pagesの公開を有効にする

Codexが確認できたら、対象リポジトリで次を操作します。

1. **Settings → Pages** を開く。
2. **Build and deployment → Source** を **GitHub Actions** にする。
3. 追加のテンプレートは作らない。同梱の `pages.yml` を使用する。
4. **Actions** タブで **Deploy Hirameki Emoji Gacha** を開く。
5. **Run workflow** からブランチ **main** を選び、実行する。
6. 緑のチェックになったら、Settings → Pagesやデプロイ結果に表示された公開URLを開く。

初回のファイル登録時はPagesがまだ有効でないため、自動実行が失敗する場合があります。
先にPagesのSourceをGitHub Actionsへ変更し、その後Run workflowで再実行してください。
そもそもワークフローが一覧にない場合は、`.github/workflows/pages.yml` のアップロードを確認します。

想定のOwnerとリポジトリ名を使った場合のURLは次です。

`https://chiporo.github.io/hirameki-emoji-gacha/`

## 6. 切り替える前に確認する

- PCとスマホで表示し、ガチャ・各設定・ロック・コピー・履歴・お気に入りを試す。
- ページを再読み込みし、新サイト内で設定やお気に入りが残ることを確認する。
- noteとXの共有サムネを確認する。古いカード情報が残る場合は、新しいURLで試す。
- 履歴・お気に入り・設定はブラウザ保存なので、旧ドメインから新ドメインへ自動では移らない。
- このZIPはコードのコピーで、各ユーザーの保存データを含まない。
- 新サイトの動作確認後、noteやプロフィールなどのリンクを新URLに更新する。
- 旧Sitesはこの作業では変更していない。公開停止や削除は、新サイトの確認と必要なデータ退避の後に別途判断する。

## 公式の参考資料

- GitHubのファイルアップロード： https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
- GitHub Pagesの公開設定： https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- Codex Cloud： https://learn.chatgpt.com/docs/cloud
- デスクトップアプリ： https://learn.chatgpt.com/docs/app
- GitHub Desktopでclone： https://docs.github.com/en/desktop/adding-and-cloning-repositories/cloning-and-forking-repositories-from-github-desktop
