# テスト

Node 標準のテストだけを使う。追加のパッケージは要らない。

```bash
node --test tests/*.test.cjs
```

- `learn-language-search.test.cjs`: `docs/learn_language` の検索と URL の読み取り
- `yaruki.test.cjs`: `docs/yaruki` の記録と「他の案を見る」
- `pages.test.cjs`: ページが読み込むファイルとリンク

`docs/learn_language/static/searchtools.js` と `doctools.js` は Sphinx が作ったファイルを直接直してある。Sphinx で作り直すと直しが消えるので、このテストで気付けるようにしている。
