# デモのファイル

`learn_language` の記事が読み込むデモのファイル。各 repo の下の commit から、記事が使う分だけを写した。

| ディレクトリ | 出どころ | commit | ライセンス（元の repo の README の記載） |
|---|---|---|---|
| `EDSAC-on-browser` | https://github.com/nishio/EDSAC-on-browser | `b1a1c06` | GPLv3 |
| `FORTH-on-browser` | https://github.com/nishio/FORTH-on-browser | `99b2711` | GPLv3 |
| `LISP-on-browser` | https://github.com/nishio/LISP-on-browser | `d21121b` | GPLv3 |
| `Parser-on-browser` | https://github.com/nishio/Parser-on-browser | `c794168` | GPLv3 |

中に含まれるライブラリ（ファイルの先頭の記載）:

| ファイル | ライセンス |
|---|---|
| `jquery-1.7.2.min.js` | https://jquery.org/license （MIT） |
| `jquery-ui.min.js` | MIT、GPL |
| `jquery.terminal-0.4.15.js` | LGPLv3（中の plugin は各自の記載） |

元から変えたのは、`EDSAC-on-browser/index.html` の jQuery UI の CSS の URL を http から https にした 1 か所だけ。

`AST-Visualization-on-browser` と `Brainfxck-on-browser` は、元の作者の repo にライセンスの記載が無いので入れていない。
