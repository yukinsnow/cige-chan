<p align="center">
  <img src="src-tauri/icons/icon.png" width="120" alt="詞格醬圖示">
</p>

<h1 align="center">詞格醬 · CigeChan</h1>

<p align="center">按作曲提供的詞格擺出空格子，逐字填詞的中文歌詞寫作工具。</p>

<p align="center">
  <a href="README.md">简体中文</a> ·
  <b>繁體中文</b> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a>
</p>

**[v3.1.0 · 下載與更新公告](https://github.com/yukinsnow/cige-chan/releases/tag/v3.1.0)** · [網頁版](https://lyrics.response.run/) · [原始碼](https://github.com/yukinsnow/cige-chan/tree/v3.1.0)

## 詞格醬 3.1.0 正式版

升級前請先將舊稿另存為 JSON 專案。一般編輯、匯入與匯出不需要 API。

### 自動灌詞

點選主工具列「AI 填詞」右側的「自動灌詞」，選擇人聲音軌，讀取目前的歌詞或貼上新稿，按「AI 對齊」。例如「等風來」唱五個音時，`等 風 來 - -` 表示最後兩個音延續「來」。點音符可切換本句轉音，左右箭頭可調整句首。核對後按「另存工程副本」，再回原編輯器試聽。

> 自動灌詞的效果取決於所選 AI 模型。建議使用推理能力更強的模型，以便更準確地判斷分句和轉音。

支援 SVP、ACEP、VSQX 3/4 和 UST，每次最多 1500 個音符。部分舊版加密 ACE 專案不支援。VSQX 僅轉換中文音素，UST 以 UTF-8 輸出。

### AI 填詞與匯出

在「設定 → LLM API 設定」填寫相容介面網址、API Key 和模型名稱。「僅填空格」會保留已有的字，也可以選擇「重新生成本段」，原稿會存為備選。支援串流接收，無資料逾時預設 180 秒，可設為 60–600 秒。TXT 預覽與下載都包含全篇，並支援匯出 LRC。

[主工具列](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/toolbar.png) · [逐句對齊](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/phrase-fit.png) · [按段重寫](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/ai-scope.png) · [全篇預覽](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/full-text.png)

### 下載

[Windows x64](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-windows-x86_64.exe) · [macOS Apple Silicon](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-macos-arm64.zip) · [macOS Intel](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-macos-intel.zip) · [Linux AppImage](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-linux-x86_64.AppImage) · [Android APK](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-android.apk) · [HarmonyOS（實驗，未簽名）](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-harmonyos-unsigned.hap) · [SHA-256](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/SHA256SUMS.txt)

名字是「詞格」+「醬」——後者取日語 ちゃん 的親暱後綴。

## 這是做什麼用的

寫中文歌詞的時候，作曲常常會先給一份「詞格」——每句幾個字、哪裡停頓分組，
比如 `2/2/3` 就是「兩個字、兩個字、三個字」這樣一句。詞格醬就是把這種格子
擺出來，讓你對著格子逐字填詞，輸入法直接連打，不用自己數字數、避免超格或漏格。

## 功能

- 點選空格即可填字，點選已填文字時游標停在字後。
- **格子是釘死的**：打字覆蓋目前這一格，不會把後面的字往後頂；刪字原地留成空格，後面的字也不會往前挪。先寫好的句尾始終待在自己的格子裡，不會被擠出詞格弄丟
- 可以先落句尾那幾個字、前面留空慢慢填
- 句內停頓分組（如 `2/2/3`），加減格只作用於游標所在的分句
- 整句寫偏了可以用 `Alt + ←/→` 左右挪一格，詞格不動；會把字擠出詞格時會攔住
- 每句可以存多個備選寫法，隨時切換比較，切換前會自動保住還沒存的版本
- 每句可以加備註，不佔格子
- 自訂背景：圖片 / 純色 / 兩套底色，遮罩與模糊都能調
- 匯入詞格 TXT 或從歌詞提取詞格。TXT 可附上備選與備註；要保留空格請儲存 JSON 專案。
- **（實驗）日語拗音**：打日語歌詞時，`きゃ` `しゅ` `ちょ` 這類拗音會自動跟前一個假名拼成一格，顯示為主字右下角的小字，不單獨佔格，數格子時按音拍算而不是按字元數；促音 `っ／ッ` 不算在內，仍然獨立佔一格
- **韓語相容**：諺文（如 `한`）本身就是一個完整的 Unicode 字元，天然一格一個音節，不需要像日語拗音那樣額外處理，直接填字即可
- **（實驗）MIDI 匯入／匯出**：按旋律的音符數量自動生成詞格，用三個 keyswitch（C0 分句／C#0 換句／D0 換段）當分段標記。匯入一份沒放 keyswitch 的 MIDI 時會先提示——所有音符會擠進一句，匯入後得自己動手分句分段——確認了才匯入。配套兩種匯出：去掉 keyswitch 的純淨 MIDI，以及帶逐句校驗的歌詞版 MIDI（詞格跟音符數量對不上會直接攔住，不會匯出錯位的歌詞；歌詞版能被 Synthesizer V 等支援 MIDI 歌詞的軟體讀取）
- 在設定中切換簡體中文、繁體中文、日本語或 한국어。

## 設定與資料

iPhone / iPad 可使用[網頁版](https://lyrics.response.run/)。草稿保存在目前的裝置與瀏覽器中。更換裝置、瀏覽器或清除資料前，請先匯出 JSON 專案。

## AI 填詞功能須知與免責聲明

- 該功能需要你**自行設定第三方 LLM 介面**（OpenAI 相容格式），並承擔由此產生的一切費用與風險；介面服務的可用性、穩定性與內容品質由你所選的介面提供方負責，與本工具及其作者無關
- API 設定儲存在本機，匯出的歌詞專案不含 API Key。
- AI 填詞和檢查會將歌詞、詞格與提示詞傳送給指定服務；自動灌詞還會傳送音高、時值、休止與連音標記。請確認服務商的隱私政策。
- AI 生成內容由人工智慧自動產生，**僅供創作參考**，請自行判斷與修改後再使用；由此產生的著作權、內容合規等責任由使用者自行承擔
- 該功能按「現狀」提供，不作出任何明示或默示的保證。**詞格醬製作組不對濫用「AI 填詞」功能導致的任何損失承擔責任**

使用本功能即表示你已閱讀並理解上述內容。

---

GitHub [@yukinsnow](https://github.com/yukinsnow) · 嗶哩嗶哩 [@純白](https://space.bilibili.com/123372)
