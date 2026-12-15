<p align="center">
  <img src="src-tauri/icons/icon.png" width="120" alt="CigeChan 아이콘">
</p>

<h1 align="center">詞格醬 · CigeChan</h1>

<p align="center">작곡가가 준 「격자」대로 빈 칸을 배열해 두고, 한 글자씩 채워 넣는 가사 작성 도구입니다.</p>

<p align="center">
  <a href="README.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <b>한국어</b>
</p>

**[v3.1.0 · 다운로드 및 업데이트](https://github.com/yukinsnow/cige-chan/releases/tag/v3.1.0)** · [웹 버전](https://lyrics.response.run/) · [소스 코드](https://github.com/yukinsnow/cige-chan/tree/v3.1.0)

## 詞格醬 3.1.0 정식 버전

업데이트 전에 작업 중인 가사를 JSON 프로젝트로 백업하세요. 일반 편집과 파일 가져오기·내보내기는 API 없이 사용할 수 있습니다.

### 자동 가사 배치

도구 모음에서 ‘AI 채우기’ 오른쪽의 ‘자동 가사 배치’를 누르세요. 보컬 트랙을 선택하고 현재 가사를 불러오거나 붙여 넣은 뒤 ‘AI 정렬’을 누릅니다. 예를 들어 `등 불 빛 - -`에서 마지막 두 음은 ‘빛’을 이어 부릅니다. 음표를 눌러 해당 행의 연음을 바꾸고 화살표로 행의 시작을 조정하세요. ‘사본 저장’ 후 원래 편집기에서 들어 보세요.

> 자동 배치 결과는 선택한 AI 모델에 따라 달라집니다. 구절과 연음을 더 정확하게 판단하려면 추론 성능이 뛰어난 모델을 권장합니다.

SVP, ACEP, VSQX 3/4, UST를 지원하며 한 번에 최대 1500개 음표를 처리합니다. 일부 구형 암호화 ACE 파일은 지원하지 않습니다. VSQX 음소 변환은 중국어 전용이며 UST는 UTF-8로 저장됩니다.

### AI 작사와 내보내기

‘설정 → LLM API 설정’에서 호환 API 주소, API Key, 모델 이름을 입력하세요. ‘빈칸만 채우기’는 기존 글자를 유지합니다. ‘이 구간 다시 생성’을 선택하면 기존 가사는 대안으로 남습니다. 스트리밍과 무응답 제한 시간(기본 180초, 60~600초)을 지원합니다. TXT는 미리보기와 같은 전체 가사를 내보내며 LRC도 지원합니다.

[도구 모음](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/toolbar.png) · [행별 정렬](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/phrase-fit.png) · [구간 다시 생성](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/ai-scope.png) · [전체 미리보기](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/full-text.png)

### 다운로드

[Windows x64](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-windows-x86_64.exe) · [macOS Apple Silicon](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-macos-arm64.zip) · [macOS Intel](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-macos-intel.zip) · [Linux AppImage](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-linux-x86_64.AppImage) · [Android APK](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-android.apk) · [HarmonyOS (실험, 미서명)](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/cige-chan-harmonyos-unsigned.hap) · [SHA-256](https://github.com/yukinsnow/cige-chan/releases/download/v3.1.0/SHA256SUMS.txt)

> **이 한국어판은 AI가 번역한 것입니다.**
> 앱 안의 한국어 UI를 포함해 원어민의 검수를 거치지 않았습니다.
> 어색한 표현이나 잘못된 부분을 발견하시면 [GitHub Issue](https://github.com/yukinsnow/cige-chan/issues) 또는
> [bilibili](https://space.bilibili.com/123372)로 알려 주시면 감사하겠습니다.

이름은 「詞格(가사의 격자)」＋「醬」——뒤쪽은 일본어 ちゃん에서 온 친근한 호칭입니다.

## 무엇을 위한 도구인가

중국어 가사를 쓸 때 작곡가는 보통 먼저 「격자」를 건네줍니다.
한 줄이 몇 글자이고 어디서 끊어지는지에 대한 지정이죠.
예를 들어 `2/2/3`은 「두 글자, 두 글자, 세 글자」로 된 한 줄이라는 뜻입니다.
CigeChan은 그 격자를 그대로 화면에 펼쳐 놓고, 칸을 따라 한 글자씩 쓸 수 있게 해 줍니다.
입력기로 그대로 이어 치면 되고, 직접 글자 수를 셀 필요도, 넘치거나 모자랄 걱정도 없습니다.

## 기능

- 빈칸을 누르면 그 자리에 입력하고, 채워진 칸을 누르면 글자 뒤에 커서가 놓입니다.
- **칸은 고정됩니다**: 글자를 쓰면 커서가 있는 칸을 덮어쓸 뿐 뒤의 글자를 밀어내지 않고, 지워도 그 자리가 빈 칸이 될 뿐 뒤의 글자가 앞으로 당겨지지 않습니다. 먼저 써 둔 줄 끝은 끝까지 제자리를 지키며, 격자 밖으로 밀려나 사라지는 일이 없습니다
- 줄 끝의 몇 글자만 먼저 정해 두고, 앞부분은 비워 둔 채 천천히 채울 수 있습니다
- 줄 안의 소절 구분(`2/2/3` 등)을 지원하며, 칸을 늘리거나 줄이는 조작은 커서가 있는 소절에만 적용됩니다
- 한 줄 전체가 한 칸씩 어긋났을 때는 <kbd>Alt + ←/→</kbd>로 좌우로 옮길 수 있습니다(격자는 그대로. 글자가 밀려나는 경우에는 실행되지 않습니다)
- 한 줄에 여러 대안을 저장해 두고 언제든 전환해서 비교할 수 있습니다. 전환하기 전에 저장하지 않은 표현은 자동으로 저장됩니다
- 줄마다 메모를 남길 수 있습니다(칸을 차지하지 않습니다)
- 배경 사용자 지정: 이미지 / 단색 / 두 가지 바탕색, 마스크 농도와 블러도 조절할 수 있습니다
- TXT에서 격자나 가사를 가져오고 대안과 메모를 함께 내보낼 수 있습니다. 빈칸을 보존하려면 JSON 프로젝트를 저장하세요.
- **(실험적) 일본어 요음**: 일본어 가사를 입력하면 `きゃ` `しゅ` `ちょ` 같은 요음이 자동으로 앞 가나와 한 칸으로 합쳐지고, 본래 글자의 오른쪽 아래에 작게 표시됩니다. 별도의 칸을 차지하지 않으므로 칸 수가 글자 수가 아니라 음박 수와 맞아떨어집니다. 촉음 `っ／ッ`은 여기 포함되지 않고 여전히 한 칸을 차지합니다
- **한국어 호환**: 한글(`한` 등)은 그 자체로 완결된 하나의 유니코드 문자라 처음부터 한 칸에 한 음절이 대응됩니다. 일본어 요음처럼 별도의 처리가 필요 없고 그냥 입력하면 됩니다
- **(실험적) MIDI 가져오기/내보내기**: 멜로디의 음표 개수로 격자를 자동 생성합니다. 구간 표시에는 keyswitch 세 개(C0 소절 구분／C#0 줄 바꿈／D0 섹션 전환)를 씁니다. keyswitch가 들어 있지 않은 MIDI를 가져오려 하면, 모든 음표가 한 줄에 들어가서 가져온 뒤 직접 소절과 줄을 나누어야 한다는 점을 먼저 확인합니다. 내보내기는 두 가지 — keyswitch를 제거한 클린 MIDI, 그리고 줄 단위 검증을 거친 가사 포함 MIDI(격자와 음표 수가 맞지 않으면 그 자리에서 막아 주므로 어긋난 가사가 나가지 않습니다. 가사 포함 쪽은 Synthesizer V 등 MIDI 가사를 지원하는 프로그램에서 읽을 수 있습니다)
- 설정에서 중국어 간체·번체, 일본어, 한국어를 선택할 수 있습니다.

## 설정 및 데이터

iPhone / iPad에서는 [웹 버전](https://lyrics.response.run/)을 사용하세요. 초안은 기기의 앱 또는 브라우저에 저장됩니다. 기기나 브라우저를 바꾸거나 데이터를 삭제하기 전에 JSON 프로젝트를 내보내세요.

## AI 작사 기능 안내 및 면책 조항

- 이 기능을 사용하려면 **서드파티 LLM API(OpenAI 호환 형식)를 직접 설정**하고 그로 인해 발생하는 모든 비용과 위험을 부담해야 합니다. API의 가용성·안정성·콘텐츠 품질은 사용자가 선택한 제공자의 책임이며 본 도구 및 작성자와 무관합니다
- API 설정은 기기에 저장되며 내보낸 프로젝트에는 API Key가 포함되지 않습니다.
- AI 작사 및 검사는 설정한 서비스로 가사, 격자, 지시문을 전송합니다. 자동 가사 배치 시 음높이, 길이, 쉼표 및 연음 정보도 전송하므로 제공자의 개인정보 처리방침을 확인하세요.
- AI가 생성한 내용은 인공지능이 자동으로 만든 것으로 **창작 참고용**입니다. 직접 판단하고 수정한 뒤 사용하십시오. 저작권 및 콘텐츠 준수에 관한 책임은 사용자에게 있습니다
- 본 기능은 「현재 상태 그대로」 제공되며 명시적이든 묵시적이든 어떠한 보증도 하지 않습니다. **词格酱 제작팀은 「AI 작사」 기능의 오용으로 인한 어떠한 손실에도 책임을 지지 않습니다**

본 기능을 사용하면 위 내용을 읽고 이해한 것으로 간주됩니다.

---

GitHub [@yukinsnow](https://github.com/yukinsnow) · bilibili [@純白](https://space.bilibili.com/123372)
