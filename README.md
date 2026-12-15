<p align="center">
  <img src="src-tauri/icons/icon.png" width="120" alt="词格酱图标">
</p>

<h1 align="center">词格酱 · CigeChan</h1>

<p align="center">按作曲提供的词格摆出空格子，逐字填词的中文歌词写作工具。</p>

<p align="center">
  <b>简体中文</b> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a>
</p>

**[v3.1.0 · 下载与更新公告](https://github.com/yukinsnow/cige-chan/releases/tag/v3.1.0)** · [网页版](https://lyrics.response.run/) · [对应源码](https://github.com/yukinsnow/cige-chan/tree/v3.1.0)

## 词格酱 3.1.0 正式版

这次把写词和虚拟歌手调教接到了一起。已经写好歌词？导入旋律，看看哪些字该一字多音。只想改副歌？选中那一段就能重写，主歌留在原处。

**升级前建议先把旧稿另存为 JSON 工程。** 普通编辑、导入和导出无需配置 AI。

### 自动灌词

![主工具栏：AI 填词与自动灌词并排](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/toolbar.png)

> 自动灌词的效果取决于所选 AI 模型。建议使用推理能力更强的模型，以便更准确地判断分句和转音。

自动灌词现已成为正式功能。点击主工具栏 **AI 填词** 右侧的 **自动灌词**，选择人声音轨，读取当前全篇或粘贴歌词，再点 **AI 对齐**。程序结合原稿分组、音高、音长、休止与原有连音，按句安排歌词。重复副歌可以有不同的收尾。

下图中「等风来」占 5 个音符，最后两个 `-` 表示继续唱「来」。点击音符可切换本句转音，左右箭头调整句首。核对后点 **另存工程副本**，再回原编辑器试听。

![自动灌词：18 个字格对齐 22 个音符，逐句校对 4 个转音](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/phrase-fit.png)

- 支持 SVP、ACEP、VSQX 3/4 和 UST。暂不支持部分旧加密 ACE 工程；VSQX 音素转换面向中文，UST 输出 UTF-8。单次最多 1500 个音符。
- 需要在 **设置 → LLM API 设置** 填写兼容接口地址、API Key 和模型名。对齐时会向所选服务发送歌词与旋律数据，可能产生费用。请保留原工程，尤其注意多音字、延音及音源兼容性。

### AI 填词：只补空格，或者单独重写某段

- **仅填空格** 保留已有文字。选择整首或指定段落后，可重新生成全部或本段；改写前的歌词存入备选。
- 支持流式接收和 60–600 秒无数据超时。默认 180 秒，持续收到数据时重新计时。接口不支持流式时可以关闭。
- Tauri 客户端改用原生网络请求。连接测试结果留在设置页，点击遮罩不会退出。

![选中副歌后，可单独重新生成或检查本段](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/ai-scope.png)

### 编辑与导出

- 点击已填词格，光标停在字后；点击空格，仍从当前格开始输入。
- TXT 预览与下载共用完整歌词，并显示总段数和总句数。纯数字歌词可选「导入歌词 TXT」。
- 修复多轨 MIDI 歌词顺序、切换工程残留时间轴、LRC 分钟进位和日文拗音重排。歌词溢出时，LRC 和带词 MIDI 会提示具体位置。

![歌词 TXT 全篇预览，包含主歌与副歌](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/full-text.png)

*截图来自 3.1.0 实际界面，使用原创示例《等风来》和模拟模型回复。*

### 下载

| 平台 | 选择 |
| --- | --- |
| Windows x64 | [免安装 EXE](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-windows-x86_64.exe)，需要 WebView2 |
| macOS | [Apple 芯片](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-macos-arm64.zip) · [Intel 芯片](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-macos-intel.zip) |
| Linux x86_64 | [AppImage](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-linux-x86_64.AppImage)，赋予执行权限后运行 |
| Android | [APK](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-android.apk) |
| HarmonyOS（实验） | [未签名 HAP](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-harmonyos-unsigned.hap)，需自行签名 |

[下载 SHA-256 校验清单](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/SHA256SUMS.txt) · [反馈问题](https://github.com/yukinsnow/cige-chan/issues) · [查看相对 3.0 Beta 的改动](https://github.com/yukinsnow/cige-chan/compare/v3.0.0-beta.1...v3.1.0)

名字是「词格」+「酱」——后者取日语 ちゃん 的亲昵后缀。

## 这是做什么用的

写中文歌词的时候，作曲经常会先给一个"词格"——每句几个字、哪里停顿分组，
比如 `2/2/3` 就是"两个字、两个字、三个字"这样一句。词格酱就是把这种格子
摆出来，让你对着格子逐字填词，输入法直接连打，不用自己数字数、防止超格或者漏格。

## 功能

- 点击空格即可填字；点击已有文字，光标停在字后。
- **格子是钉死的**：打字覆盖当前格，不会把后面的字往后顶；删字原地留成空格，后面的字也不会往前挪。先写好的句尾始终待在自己的格子里，不会被推出词格丢掉
- 可以先落句尾几个字、前面留空慢慢填
- 句内停顿分组（如 `2/2/3`），加减格只作用于光标所在的分句
- 整句写偏了可以用 `Alt + ←/→` 左右挪一格，词格不动；会把字挤出词格时会拦住
- 每句可以存多个备选写法，随时切换对比，切换前自动保住没保存的版本
- 每句可以加备注，不占格子
- 自定义背景：图片 / 纯色 / 两套底色，蒙版与模糊都能调
- 导入词格 TXT，或从已有歌词提取词格。导出 TXT 时可附带备选和备注；要保留未填满的格子，请保存 JSON 工程。
- **（实验）日语拗音**：打日语歌词时，`きゃ` `しゅ` `ちょ` 这类拗音会自动跟前一个假名拼成一格，显示为主字右下角的小字，不单占格子，数格子时按音拍算而不是按字符数；促音 `っ／ッ` 不算在内，仍然独立占一格
- **韩语兼容**：谚文（如 `한`）本身就是一个完整的 Unicode 字符，天然一格一个音节，不需要像日语拗音那样额外处理，直接填字就行
- **（实验）MIDI 导入/导出**：按旋律的音符数量自动生成词格，用三个 keyswitch（C0 分句／C#0 换句／D0 换段）当分段标记。导入一份没放 keyswitch 的 MIDI 时会先提示——所有音符会挤进一句，导入后得自己动手分句分段——确认了才导。配套两种导出：去掉 keyswitch 的纯净 MIDI，以及带逐句校验的歌词版 MIDI（词格跟音符数量对不上会直接拦住，不会导出错位的歌词；歌词版能被 Synthesizer V 等支持 MIDI 歌词的软件读取）
- 在「设置 → 界面语言」切换简体中文、繁體中文、日本語或 한국어。

## 设置与数据

- **手机和平板**：iPhone / iPad 可使用[网页版](https://lyrics.response.run/)。网页功能以线上部署版本为准。
- **本地备份**：草稿保存在当前设备的浏览器或应用内。换设备、换浏览器或清除数据前，请导出 JSON 工程。
- **AI 配置**：在「设置 → LLM API 设置」填写 OpenAI 兼容的接口地址、API Key 和模型名，再点「测试连接」。支持基础地址、`/v1` 或完整的 `/v1/chat/completions` 地址。网页版需要接口允许跨域访问。

## AI 填词功能须知与免责声明

- 该功能需要你**自行配置第三方 LLM 接口**（OpenAI 兼容格式），并承担由此产生的一切费用与风险；接口服务的可用性、稳定性与内容质量由你所选的接口提供方负责，与本工具及其作者无关
- 应用在本机保存 API 配置，导出的歌词工程不包含 API Key。
- AI 填词和检查会将歌词、词格与提示词发给你配置的服务；自动灌词还会发送音高、时值、休止和连音标记。请先确认服务商的隐私政策和计费方式。
- AI 生成内容由人工智能自动产生，**仅供创作参考**，请自行判断与修改后再使用；由此产生的版权、内容合规等责任由使用者自行承担
- 该功能按「现状」提供，不作出任何明示或默示的保证。**词格酱制作组不对滥用「AI 填词」功能导致的任何损失承担责任**

使用本功能即表示你已阅读并理解上述内容。

---

GitHub [@yukinsnow](https://github.com/yukinsnow) · 哔哩哔哩 [@純白](https://space.bilibili.com/123372)
