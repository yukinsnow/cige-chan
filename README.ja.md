<p align="center">
  <img src="src-tauri/icons/icon.png" width="120" alt="詞格醬アイコン">
</p>

<h1 align="center">詞格醬 · CigeChan</h1>

<p align="center">作曲者からもらった「詞格（格子）」どおりに空のマスを並べ、一文字ずつ埋めていく歌詞作成ツールです。</p>

<p align="center">
  <a href="README.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <b>日本語</b> ·
  <a href="README.ko.md">한국어</a>
</p>

**[v3.1.0 · ダウンロードと更新履歴](https://github.com/yukinsnow/cige-chan/releases/tag/v3.1.0)** · [ウェブ版](https://lyrics.response.run/) · [ソースコード](https://github.com/yukinsnow/cige-chan/tree/v3.1.0)

## 詞格醬 3.1.0 正式版

更新前に既存の歌詞を JSON プロジェクトとして保存してください。通常の編集や読み書きに API は不要です。

### 歌詞の自動割り当て

ツールバーの「AI 埋め込み」の右にある「歌詞の自動割り当て」を開きます。歌唱トラックを選び、現在の歌詞または貼り付けた歌詞で「AI 整列」を押します。例えば `等 風 來 - -` は最後の 2 音も「來」で歌います。音符を押して行内の連音を切り替え、矢印で行頭を調整します。「コピーを保存」で書き出し、元のエディターで試聴してください。

> 精度は選択した AI モデルによって変わります。フレーズの区切りや連音の判定には推論能力の高いモデルをおすすめします。

SVP、ACEP、VSQX 3/4、UST に対応（最大 1500 音）。一部の古い暗号化 ACE ファイルは対象外です。VSQX の音素変換は中国語のみで、UST は UTF-8 で出力します。

### AI 作詞と書き出し

「設定 → LLM API 設定」で互換 API の URL、API Key、モデル名を入力します。「空欄のみ埋める」で既存の文字を残したり、「この節を再生成」で元の歌詞を別案として保存したりできます。ストリーミング受信と無通信タイムアウト（既定 180 秒、60～600 秒）に対応。TXT はプレビューと同じ全文を書き出します。LRC 出力も可能です。

[ツールバー](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/toolbar.png) · [行ごとの割り当て](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/phrase-fit.png) · [節の再生成](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/ai-scope.png) · [全文プレビュー](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/full-text.png)

### ダウンロード

[Windows x64](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-windows-x86_64.exe) · [macOS Apple Silicon](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-macos-arm64.zip) · [macOS Intel](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-macos-intel.zip) · [Linux AppImage](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-linux-x86_64.AppImage) · [Android APK](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-android.apk) · [HarmonyOS（実験・未署名）](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-harmonyos-unsigned.hap) · [SHA-256](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/SHA256SUMS.txt)

> **この日本語版は AI による翻訳です。**
> アプリ内の日本語 UI も含め、母語話者のチェックは通っていません。
> おかしな言い回しや誤りを見つけたら、[GitHub の Issue](https://github.com/yukinsnow/cige-chan/issues) か
> [bilibili](https://space.bilibili.com/123372) で教えていただけると助かります。

名前は「詞格（＝歌詞の格子）」＋「醬（ちゃん）」から来ています。

## 何をするためのもの

中国語の歌詞を書くとき、作曲者はたいてい先に「詞格」を渡してきます。
一行が何文字で、どこで区切る（休符が入る）のか、という指定です。
たとえば `2/2/3` なら「2 文字・2 文字・3 文字」で一行。
CigeChan はその格子をそのまま画面に並べ、マスに沿って一文字ずつ書けるようにします。
IME でそのまま打ち込めて、自分で文字数を数える必要も、はみ出したり足りなくなったりする心配もありません。

## 機能

- 空きマスをクリックするとそこに入力でき、文字のあるマスでは文字の後ろにカーソルが移動します。
- **マスは固定されます**：入力すると今いるマスを上書きし、後ろの文字を押し出しません。削除してもその場が空きマスになるだけで、後ろの文字が前へ詰めることもありません。先に書いておいた行末は最後まで自分のマスに留まり、マスからあふれて失われることがありません
- 行末の数文字だけ先に決めて、前のほうは空けたまま後からゆっくり埋められます
- 行内のフレーズ区切り（`2/2/3` など）に対応。マスの増減はカーソルのあるフレーズだけに効きます
- 一行まるごと書く位置がずれたときは <kbd>Alt + ←/→</kbd> で 1 マスずつ左右に動かせます（格子はそのまま。文字があふれる場合は実行されません）
- 一行につき複数の別案を保存でき、いつでも切り替えて見比べられます。切り替える前に未保存の書き方は自動で保存されます
- 一行ごとに備考を書けます（マスは占有しません）
- 背景のカスタマイズ：画像／単色／2 種類のベースカラー。マスクの濃さとぼかしも調整できます
- TXT から詞格や歌詞を読み込み、別案や備考を含めて書き出せます。空きマスを残すには JSON プロジェクトを保存してください。
- **（実験）日本語の拗音**：日本語の歌詞を入力すると、`きゃ` `しゅ` `ちょ` などの拗音は自動的に直前の仮名と 1 マスにまとまり、親文字の右下に小書きで表示されます。独立したマスは取らないので、マス数が文字数ではなく拍数と一致します。促音 `っ／ッ` はこの対象外で、これまでどおり 1 マスを占めます
- **韓国語への対応**：ハングル（`한` など）はそれ自体が 1 つの完結した Unicode 文字なので、もともと 1 マス＝1 音節です。日本語の拗音のような特別な処理は不要で、そのまま入力できます
- **（実験）MIDI のインポート／エクスポート**：メロディの音符数から詞格を自動生成します。区切りの目印には 3 つの keyswitch（C0 フレーズ区切り／C#0 改行／D0 セクション切り替え）を使います。keyswitch の入っていない MIDI を読み込もうとすると、すべての音符が 1 行にまとまり、あとから自分でフレーズと行を分ける必要があることを先に確認します。エクスポートは 2 種類——keyswitch を取り除いたクリーンな MIDI と、行ごとの照合を通した歌詞付き MIDI（詞格と音符数が合わなければその場で止めるので、ずれた歌詞が書き出されることはありません。歌詞付きのほうは Synthesizer V など MIDI 歌詞に対応したソフトで読み込めます）
- 設定で簡体字中国語・繁体字中国語・日本語・韓国語を選べます。

## 設定とデータ

iPhone / iPad では[ウェブ版](https://lyrics.response.run/)をご利用ください。下書きは端末のアプリやブラウザに保存されます。端末やブラウザの変更、データ消去の前に JSON プロジェクトを書き出してください。

## AI 作詞機能に関する注意と免責事項

- この機能を使うには、**外部の LLM API（OpenAI 互換形式）をご自身で設定**し、それにより発生する費用とリスクをすべて負担していただく必要があります。API の可用性・安定性・内容の品質は、ご自身が選んだ提供元の責任であり、本ツールおよびその作者とは無関係です
- API 設定は端末に保存され、書き出したプロジェクトに API Key は含まれません。
- AI 作詞・チェックでは歌詞、詞格、指示を設定先に送ります。自動割り当てでは音高、音長、休符、連音の情報も送るため、提供元のプライバシーポリシーをご確認ください。
- AI が生成した内容は人工知能により自動生成されたもので、**創作の参考用**です。ご自身で判断・修正のうえご利用ください。著作権や内容のコンプライアンスに関する責任は利用者が負います
- 本機能は「現状のまま」提供され、明示または黙示のいかなる保証も行いません。**詞格醬制作組は「AI 作詞」機能の濫用によって生じたいかなる損害についても責任を負いません**

本機能を使用することで、上記の内容を読み理解したものとみなされます。

---

GitHub [@yukinsnow](https://github.com/yukinsnow) · bilibili [@純白](https://space.bilibili.com/123372)
