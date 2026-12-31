# nhiro.org — サイト運用ガイド（AI向け）

このリポジトリ `nishio/entrypoint` は **西尾泰和の個人サイト nhiro.org の中身**。GitHub Pages で配信されている。
遠隔（claude.ai の remote-control 等）でこのサイトを編集する AI は、まずこれを読むこと。

## デプロイの仕組み

- **`main` に push すると GitHub Pages が自動でビルド・公開する。** 特別なデプロイ手順は不要。
- 反映確認: `gh api repos/nishio/entrypoint/pages/builds --jq '.[0]'`（`status` が `built`／`error.message`）。疎通: `curl -s -o /dev/null -w '%{http_code}' https://nhiro.org/<path>`。
- カスタムドメインは `CNAME` ファイル（`nhiro.org`）で指定。**このファイルを消さない・変えない。**

## 構成と、壊さないための注意

- **サイト本体は `docs/` 配下**（Pages のソースは `main` ブランチの `/docs`）。`index.html` / `ja.html` がプロフィール、`static/` が共有アセット、著書ページ（`langbook` `intellitech` `jybook`）、デモ（`learn_language` `idea-generation`）、講義（`kuds2013` `kuds2014` `from_if_to_ml` `titech_hcd` `tech_and_inov`）、小物（`yaruki` `pdf`）。`t/` は `pdf/` の旧名で、直リンク互換のためのコピーとリダイレクトのみ。
- **`index.html` の無いディレクトリはトップ URL が 404 になる**（これは仕様。中の個別ファイルは 200 で配信される）。一覧を見せたいディレクトリには `index.html` を置く。
- **シンボリックリンクを置かない。** GitHub Pages はサイト外を指す symlink でビルドが失敗する（過去に `mitou_timeline` で発生）。
- 100MB 超のファイルは GitHub に置けない。大きなアセットに注意。
- やることリストは `TODO.md`。

## `docs/llms.txt` などサイト root の共有ファイル

nhiro.org の `/llms.txt`（＝ `docs/llms.txt`）はサイト root の共有ファイルで、複数プロジェクトが書き換えうる。更新するときは `cp` 等で機械的に丸ごと上書きしない。まず現行 `docs/llms.txt` を読み、自分（Connecting Dots 等）のセクションだけ差し替え、他プロジェクトの記述を保全してから書く。root に置く `sitemap.xml` 等の共有ファイルも同様。

llms.txt は個別プロジェクトの持ち物ではなくサイト全体の AI 入口。build.py が全文生成→`cp` する手順は、他プロジェクトの追記を無言で消す（2026-08-01）。再配信時、`build/llms.txt` は参照用にとどめる。自動化は採らず手動ルールで運用する、と西尾が決着（2026-08-01）。

## インフラ（触る前に読む）

- ホスティング = GitHub Pages。ドメイン登録 = お名前.com。**DNS の権威 = バリュードメイン（NS は dnsv.jp）**。
- DNS には **このサイトと無関係の別サービス**が同居している: `mc`（Minecraft, AWS 委任）、`mem`（Vercel）。**DNS を触るときこれらのレコードを絶対に消さない。** `mail` と MX は 2026-12-31 に意図して消した（メールは受け取らない）ので、戻さない。

## 非公開情報はここを読め

認証情報・サーバ接続・契約・DNS レジストラ操作・旧 VPS の詳細など、**非公開の運用情報はこのリポジトリには置かない**。すべて private リポジトリ **nhiro.org のサーバ運用の記録（非公開）** の `RUNBOOK.md`（と `HANDOFF.md` / `README.md`）にある。DNS 変更手順・SSH の入り方・退役タスクもそこを参照。
