# MoodLog - 気分・生活ログ × AI分析アプリ

気分・睡眠・食事・天気などを毎日記録し、AIが傾向を分析してくれるPWAアプリです。

---

## デプロイ手順（Vercel）

### 1. 準備するもの
- [GitHub アカウント](https://github.com)（無料）
- [Vercel アカウント](https://vercel.com)（無料・GitHubでサインイン可）
- Anthropic APIキー（[console.anthropic.com](https://console.anthropic.com) で取得）

---

### 2. GitHubにアップロード

**A. GitHub Desktop を使う場合（おすすめ）**
1. [GitHub Desktop](https://desktop.github.com) をインストール
2. 「File → Add Local Repository」でこのフォルダを選択
3. 「Publish repository」でGitHubに公開

**B. コマンドラインの場合**
```bash
cd moodlog
git init
git add .
git commit -m "first commit"
gh repo create moodlog --public --push --source=.
```

---

### 3. Vercel にデプロイ

1. [vercel.com](https://vercel.com) にアクセスしてGitHubでログイン
2. 「Add New → Project」をクリック
3. 先ほどのGitHubリポジトリを選択して「Import」
4. **Environment Variables（環境変数）を設定する**
   - `REACT_APP_ANTHROPIC_API_KEY` = `sk-ant-...`（あなたのAPIキー）
5. 「Deploy」をクリック → 1〜2分で完了！

---

### 4. スマホのホーム画面に追加

デプロイ完了後、Vercelが発行したURL（例：`https://moodlog-xxx.vercel.app`）を開いて：

**iPhone (Safari)**
1. 下部の共有ボタン（□↑）をタップ
2. 「ホーム画面に追加」を選択
3. 「追加」をタップ → アイコンが作成されます

**Android (Chrome)**
1. 右上のメニュー（⋮）をタップ
2. 「ホーム画面に追加」を選択

---

## アイコンについて

`public/` に `icon-192.png` と `icon-512.png` を用意してください。
なければ、シンプルな画像を用意するか、以下のようなツールで生成できます：
- [favicon.io](https://favicon.io)（テキストからアイコン生成）
- [PWABuilder](https://www.pwabuilder.com)

---

## データについて

- 記録データは**スマホ本体のlocalStorage**に保存されます（サーバーには送信されません）
- AI分析のときだけ、記録テキストがAnthropicのAPIに送信されます
- ブラウザのデータをクリアすると記録が消えます。大切なデータはメモ帳などにバックアップを

---

## ローカルで動かす場合

```bash
cd moodlog
echo "REACT_APP_ANTHROPIC_API_KEY=sk-ant-..." > .env
npm install
npm start
```

ブラウザで http://localhost:3000 が開きます。
