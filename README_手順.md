# 営収分析 iOSアプリ化（Mac無し・Codemagicでビルド）手順

このフォルダは、営収分析（HTML）を **iPhoneアプリ**にして、
**別アプリを開いても・画面ロック中でもGPSで走行ルートを記録**できるようにするための一式です。
Macが無くても、クラウドビルド（Codemagic）→ TestFlight でiPhoneに入れられます。

アプリの中身（営収分析）は `www/index.html` に同梱。
ネイティブの背景GPSは `www/native-bridge.js` が自動でつなぎます（Webで開いたときは従来どおり）。

---

## 用意するもの
- Apple Developer（登録済み ✅）
- GitHubアカウント（持ってる ✅）
- Codemagicアカウント（無料。GitHubでログインできる）
- iPhoneに「TestFlight」アプリ

---

## STEP 1. このフォルダをGitHubに新しいリポジトリとして上げる
- 例：`eishu-app` という名前で新規リポジトリを作り、このフォルダの中身を全部アップロード。
- （営収分析の公開サイトとは別リポジトリにするのがおすすめ）

## STEP 2. App Store Connect で準備（Appleのサイト）
1. **Bundle ID を登録**：Certificates, Identifiers & Profiles → Identifiers → ＋ →
   App IDs → App。Bundle ID を `com.daiki040404.eishu` で登録
   （別の名前にしたいなら、`capacitor.config.json` と `codemagic.yaml` の2か所も同じに直す）。
   - Capabilities で「Background Modes」「Location」は特に必須チェックは無いが、権限はInfo.plistで入れています。
2. **アプリを新規作成**：App Store Connect → マイApp → ＋ → 新規App →
   プラットフォーム iOS、名前「営収分析」、Bundle ID は上で作ったもの、SKUは適当（eishu など）。
3. **App Store Connect API キーを発行**：ユーザとアクセス → 統合（Integrations）→ App Store Connect API →
   ＋ でキーを作成（アクセス権は「App Manager」）。
   - 「Issuer ID」「Key ID」と、ダウンロードした「.p8ファイル」を控える（.p8は一度しか落とせない）。

## STEP 3. Codemagic に接続
1. codemagic.io に GitHub でログイン → STEP1 のリポジトリを追加。
2. 左上の Teamの設定 → **Integrations → App Store Connect** → 上の API キー
   （Issuer ID / Key ID / .p8）を登録。登録時につけた名前を控える。
3. `codemagic.yaml` の `app_store_connect: eishu_asc` の **`eishu_asc` を、2でつけた名前に書き換える**。
   - `bundle_identifier` と `BUNDLE_ID` も、STEP2で登録したBundle IDに合っているか確認。

## STEP 4. ビルドする
- Codemagicでリポジトリを開き、`codemagic.yaml` のワークフロー「営収分析 iOS (TestFlight)」で **Start new build**。
- 成功すると自動で **TestFlight に上がる**（10〜20分くらい）。
- 初回は署名やバージョンの細かいエラーが出やすい。ログを見て一緒に直すので、エラーが出たらそのログを貼って。

## STEP 5. iPhoneに入れる
- iPhoneで **TestFlight** アプリ → 「営収分析」が出てきたらインストール。
- 初回起動で位置情報を聞かれたら **「常に許可」** を選ぶ（＝バックグラウンド記録に必要）。
  - 後からでも 設定 → 営収分析 → 位置情報 →「常に」＋「正確な位置情報オン」。

---

## 使い方（アプリ版）
- これまでと同じ。地図タブの「乗務開始」で記録スタート。
- **アプリを閉じて別アプリを使っても・画面を消しても、裏でルートを記録し続ける**（通知バーに「記録中」が出る）。
- 「乗務終了」で保存。あとは今までどおり営業ルートの色分けなどに使える。

## 注意・メモ
- データ（日報・イベント等）はGoogleログインの同期で、Web版↔アプリ版で共有できます（録跡GPSは端末ローカル）。
- HTMLを直したら、このアプリにも反映させるには `www/index.html` を差し替えて再ビルドが必要（＝B方式のため）。
  - ※将来「Web最新を自動反映」したくなったらA方式（ライブURL表示）に切り替え可能。
- プラグインのバージョン（package.json）はビルド時に合わない場合があります。その時はログを見て調整します。
