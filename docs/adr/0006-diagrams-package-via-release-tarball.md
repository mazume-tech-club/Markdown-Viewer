# 図の描き方は npm ワークスペース packages/diagrams に切り出し、swiftnote へは GitHub Release の tgz で配る

新しいノートアプリ swiftnote（別のリポジトリ・非公開）でも、Markdown Preview と同じ図を描きたい。図の描き方（Mermaid・Graphviz・C4・WaveDrom・数式・erd・markmap・flow・screen・gantt・bob）を、このリポジトリの npm ワークスペース `packages/diagrams`（`@mazume-tech-club/diagrams`）にまとめた。本体はワークスペースとして src を直接読む。swiftnote へは `diagrams-vX.Y.Z` のタグで `npm pack` した tgz を GitHub Release に添付し、swiftnote の package.json に その URL を書いて取り込む。Markdown-Viewer は public なので、swiftnote の CI はトークンなしで `npm ci` できる。

## Considered Options

- **GitHub Packages の非公開 npm**: 普通の npm と同じく版の範囲で入れられる。ただし swiftnote の CI に `.npmrc` と packages を読む権限のトークンが要り、こちらにも publish の権限が要る
- **git サブモジュール**: 仕組みは簡単だが、swiftnote にアプリ本体のコードまで入り、版はコミットの SHA でしか固定できない。更新も手作業
- **別のリポジトリに分ける**: 依存の向きは一番きれいだが、本体も外から取り込むことになり、図の変更と本体の変更が別々の PR になる

## Consequences

- 部品はアプリの設定・テーマを読まない。テーマとオプション機能のオン・オフは引数で渡す。DOM に埋め込む処理（キャッシュ、失敗の表示、mermaid の C4 の余白詰め）と図のビルダーは本体に残す
- 重い図ライブラリは peerDependencies にして同梱しない。svgbob の WASM だけは JS に埋め込んで同梱する
- 部品の Release は「最新」にしない（アプリの自動更新は最新の Release の latest.json を見るため）
- 版は `packages/diagrams/package.json` の version とタグで付ける。swiftnote は URL の版を書き換えて上げる。版の範囲（`^0.1.0`）での自動の更新はできない
