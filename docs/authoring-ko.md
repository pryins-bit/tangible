# 한국어로 배우고 만드는 Tangible

단위원 위에서 30°에 있는 점을 150°로 옮기면 어느 좌표가 같을까? 한국어 수업에서 기준점과 움직이는 점을 비교한다. 그다음 60°에서 출발해 y축에 비춘 점과 반 바퀴 돌린 점을 스스로 구별한다.

## 수업 하나를 열어 다섯 화면으로 공부하기

처음 받는다면 [설치 명령](../README.md#requirements-and-installation)으로 한국어 수업이 포함된 버전을 연다. 이후 저장소 루트에서 아래 명령을 실행하고 터미널이 알려 주는 주소를 연다.

```bash
pnpm lesson preview --silent --lesson lessons/circle-symmetry-ko
```

**학습 시작 → 자막 켜기**를 누른다. `--silent`는 한국어 자막과 시간표를 따라가는 무음 재생이다. 세 번의 탐구 지점에서는 다음 좌표를 말해 본 뒤 각도를 바꿔 확인한다. **학습 화면**에서 아래 보기를 전환해도 같은 레슨과 재생 위치가 유지된다.

| 학습 화면 | 단위원 수업에서 해 볼 일 |
|---|---|
| 장면 집중 | 30°의 점을 y축에 비췄을 때 높이를 예측한다. 각도를 150°로 바꾸고 기준점과 비교한다. |
| 챕터 지도 | 30°의 두 좌표 읽기, 150°로 비추기, 60°에서 대칭과 회전 구별하기 중 헷갈린 구간을 누른다. |
| 대본 읽기 | 가로 좌표만 음수가 되는 이유를 설명하는 문장을 눌러 그 장면으로 돌아간다. |
| 회상 카드 | 자막 문장에서 가려진 부분을 떠올린 뒤 **정답 확인**을 눌러 원문을 본다. 설명이 기억나지 않으면 그 문장 시각으로 돌아간다. |
| 복습 노트 | “120°와 240°는 x좌표가 같고 y좌표의 부호가 반대다”처럼 놓친 차이를 적고 **노트 저장**을 누른다. 노트의 시각을 누르면 입력을 시작한 위치로 돌아간다. |

세로 화면에서는 장면 아래로 내려가 판서, 자막, 재생 조작을 확인한다. **5초 뒤로**를 눌러 짧은 구간을 반복한다. 노트는 이 기기의 브라우저에 레슨별로 남는다. 브라우저가 저장을 차단하면 현재 수업을 열어 둔 동안만 읽을 수 있다. 로컬 서버는 터미널에서 `Ctrl+C`로 종료한다. [한국어 수업 대본](../lessons/circle-symmetry-ko/script.md)

아래 그림은 화면 설정이 추가되기 전, 기존 영어 예제에서 촬영한 다섯 보기다. `pnpm lesson preview --silent --lesson lessons/unit-circle`로 원과 코사인 그래프를 연결하는 수업을 열 수 있다. [영어 예제 대본](../lessons/unit-circle/script.md)

![단위원 수업을 세로 화면으로 열어 본 다섯 가지 학습 보기](./study-layouts.webp)

## 글자 크기·색·배치를 직접 고르기

**학습 시작 → 화면 설정**에서 한 항목씩 바꿔 바로 읽어 본다. 긴 문장을 읽을 때는 **대본 읽기**를 먼저 열고 **읽기 먼저**를 선택한다. 같은 문장을 다시 보고 점의 위치를 확인하려면 **장면 먼저**로 돌아온다.

| 원하는 변화 | 조작 |
|---|---|
| 자막이나 수식 키우기 | **글자 크기**에서 기본·크게·아주 크게 중 고른다. 장면의 작은 글씨는 해당 수업이 글자 크기 설정을 지원하는지도 확인한다. |
| 배경과 강조색 고르기 | **화면 색상**에서 기본·종이·야간을 비교하고 **강조색**을 바꾼다. |
| 장면과 읽기 패널의 순서 바꾸기 | **읽기 순서**에서 장면 먼저·읽기 먼저를 전환한다. 재생 위치가 유지된다. |
| 문장 하나씩 멈춰 보기 | **이동 단위 → 설명 단위**를 고르면 재생이 멈추고 자막이 켜진다. **이전 설명·다음 설명**이나 ←·→ 키로 문장을 옮긴다. 자막이 없으면 챕터를, 챕터도 없으면 중간 확인 지점을 사용한다. **재생**을 누르면 이어서 진행한다. |
| 원래 모습으로 돌리기 | **기본값 복원**을 누른다. 저장한 복습 노트는 계속 읽을 수 있다. |

화면 설정은 같은 사이트의 다른 수업에도 적용되며 현재 브라우저에 저장된다. 저장을 차단한 브라우저에서는 페이지를 닫기 전까지 적용된다. 노트는 수업별로 따로 저장된다.

## 전자책·위키·MDX로 이어 읽기

수업의 첫 화면에서 **글로 읽기**를 누르면 HTML 읽기 문서가 열린다. 플레이어의 **읽기 자료**에서도 용도에 맞는 형식을 고를 수 있다. EPUB에는 대본과 탐구 질문, 저자가 준비한 정지 그림이 들어간다. 점을 끌거나 재생 시점을 바꾸는 실험은 웹 수업에서 한다.

| 읽을 곳 | 가져갈 자료 | 열거나 옮기는 방법 |
|---|---|---|
| 흑백 전자책 단말 | EPUB 한 파일 | 단말의 파일 전송 기능이나 USB로 `.epub` 파일을 옮긴 뒤 EPUB 뷰어에서 연다. 목차에서 **150°로 비추기**를 고르고 글자를 키운다. 빈 원과 검은 점이 같은 수평선 위에 있는지 확인한다. 글자 크기와 여백은 단말 뷰어에서 고른다. |
| 오프라인 브라우저 | HTML 한 파일 | 내려받은 `.html`을 브라우저로 연다. 글과 그림이 한 파일에 들어 있다. |
| Markdown 위키·개인 노트 | 위키 원본 ZIP | 압축을 풀어 `.md` 파일과 그림 폴더를 함께 옮긴다. 상대 경로를 유지하고 첫 그림이 열리는지 확인한다. |
| MDX 문서 사이트 | MDX 원본 ZIP | 압축을 풀어 `.mdx` 파일과 그림 폴더를 MDX를 지원하는 프로젝트에 넣고 미리보기로 확인한다. |

로컬 소스에서 직접 변환하려면 저장소 루트에서 필요한 명령 하나를 실행한다. 별도 음성 합성이나 API 키가 필요하지 않다.

```bash
pnpm lesson export --lesson lessons/circle-symmetry-ko --format epub
pnpm lesson export --lesson lessons/circle-symmetry-ko --format html
pnpm lesson export --lesson lessons/circle-symmetry-ko --format wiki
pnpm lesson export --lesson lessons/circle-symmetry-ko --format mdx
```

결과는 `lessons/circle-symmetry-ko/build/reading/`에 생긴다. EPUB 파일 이름은 `circle-symmetry-ko.epub`이다. 직접 내보낸 Markdown과 MDX를 옮길 때는 같은 폴더의 `reading-assets/`도 가져간다. 원하는 파일 경로는 `--out`으로 정한다. 수업 파일로 생성한 읽기본은 브라우저에 저장한 노트, 재생 위치, 개인 화면 설정을 가져오지 않는다.

내 수업에 그림을 싣고 싶다면 단원별로 무엇을 구별해야 하는지 먼저 정한다. 한국어 예제는 60°의 기준점을 빈 원, 120°를 검은 원, 240°를 마름모로 표현한다. `reading.json`에 같은 철자의 챕터 제목과 그림 경로, 대체 텍스트를 넣으면 네 읽기 형식에서 같은 그림을 사용한다. [한국어 예제의 그림 목록](../lessons/circle-symmetry-ko/reading.json) · [그림 형식과 출력 참조](../DOCUMENTATION.md#export-a-reading-edition)

## 내 수업을 만드는 순서

처음에 두 가지를 정한다. 학습자가 무엇을 바꾸고, 그때 무엇이 유지되거나 달라져야 하는가? 기하 예제라면 “학습자가 포물선 위의 점을 옮길 때 초점까지의 거리와 준선까지의 수선 길이가 계속 같은지 비교한다”가 된다.

```mermaid
flowchart TD
    A["학습 질문과 조작할 값 선택"] --> B["lesson new로 파일 생성"]
    B --> C["scene.ts 작성 · lesson ref와 scene 실행"]
    C --> D{"직접 조작하면 관계가 보이는가?"}
    D -->|수정| C
    D -->|확인| E["script.md 작성 · 예측할 곳에 @pause"]
    E --> F{"lesson check 통과?"}
    F -->|오류 위치 확인| E
    F -->|통과| G["무음 번들 생성 · state와 preview 확인"]
    G --> H{"새 조건에서도 설명할 수 있는가?"}
    H -->|장면 보완| C
    H -->|설명 가능| I["개인 복습에 사용"]
```

다음 예시는 새 디렉터리 `lessons/my-parabola`를 만든다. 처음 나오는 장면은 슬라이더와 막대다. 포물선 장면은 이 시작 파일을 바꾸어 만든다.

```bash
pnpm --silent lesson new my-parabola --lesson lessons/my-parabola --json
pnpm --silent lesson ref --lesson lessons/my-parabola --json
pnpm lesson scene --lesson lessons/my-parabola
```

1. **장면과 정답을 정한다.** `lesson.yaml`에 제목과 학습 목표를 적는다. `scenes/scene.ts`의 `schema`에 조작값을 선언하고 현재 값에서 그림과 수치를 다시 계산한다. 예를 들어 포물선 $y^2=8x$에서 $P=(2,4)$와 초점 $(2,0)$ 사이의 거리는 4이고, 준선 $x=-2$까지의 거리도 4다. 이 점을 장면의 검산값으로 쓴다.
2. **대본을 붙인다.** 장면을 직접 조작해 본 뒤 `script.md`에 말할 문장을 적는다. `[[점을 옮길 때 두 선분 길이를 함께 보여 준다]]`는 제작 메모다. AI는 작성자의 문장을 보존하고 해당 장면의 `ref`에 나온 이름과 범위로 `@cue`를 작성한다. `@chapter`는 구간, `@scene`은 장면 전환, `@pause`는 멈춰서 예측하거나 조작할 자리다.
3. **새 조건으로 확인한다.** 같은 포물선에서 초점까지 거리가 5라면 점의 x좌표부터 예측한다. 준선까지 거리가 $x+2$이므로 정답은 3이다. 장면을 움직여도 두 길이가 같은지, 원하는 시점으로 돌아갔을 때 같은 값이 보이는지 확인한다.

## AI와 CLI로 오류 찾기

저장소 루트에서 `pnpm --silent lesson help --json`을 실행하면 자동화용 명령 정보를 읽을 수 있다. `new`, `ref`, `check`, `export`도 마지막에 `--json`을 받는다. 내보내기 결과의 `file`과 `assets`에 본문·그림의 절대 경로가 나온다. 앞의 `pnpm --silent`는 패키지 실행 배너를 숨겨 표준 출력에서 JSON 한 개를 읽게 한다. `lesson build --silent`의 뒤쪽 옵션은 무음 오디오를 뜻한다.

```bash
pnpm --silent lesson check --lesson lessons/my-parabola --json
pnpm lesson build --silent --bundle --lesson lessons/my-parabola
pnpm --silent lesson state --lesson lessons/my-parabola --at 0
pnpm lesson preview --silent --lesson lessons/my-parabola
```

**실패와 복구를 한 번 연습한다.** 시작 파일에서 `script.md`의 `@cue(amount -> 80, over: 2s)`를 `@cue(ammount -> 80, over: 2s)`로 바꾸고 `check`만 실행한다. 종료 코드 1과 `unknown parameter "ammount"` 진단이 나온다. `loc`가 가리키는 줄·열로 가서 `ref`의 스키마와 대조하고 `amount`로 고친다. 다시 검사하면 `ok: true`와 종료 코드 0이 된다. 시작 파일 그대로라면 무음 번들 생성 뒤 0초 상태에 `"amount": 30`이 보인다. 장면을 바꾼 뒤에는 자신의 매개변수와 기대값을 비교한다.

| 확인할 대상 | 실행 방법 | 확인할 수 있는 범위 |
|---|---|---|
| 장면과 대본의 연결 | `lesson ref`, `lesson check` | 이름·범위와 지시문, 장면 모듈, 설정 오류. 계산값은 알려진 예제와 별도로 대조한다. |
| 시간별 수치와 화면 | `build --silent --bundle`, `state --at 0`, `preview --silent` | 번들의 생성, 지정 시점의 값, 재생·탐색·조작. 세로 화면에서 자막과 학습 화면을 직접 열어 본다. |
| 코드 회귀 | `pnpm check`, `pnpm test:e2e` | 전자는 타입·린트·패키지 경계·단위 테스트, 후자는 Playwright의 브라우저 시나리오다. 브라우저 준비는 `pnpm exec playwright install --with-deps chromium webkit`로 한다. |
| 한국어 음성·학습 이해 | 선택한 한국어 지원 음성으로 들어 본 뒤 새 예제를 스스로 푼다. | 발음·자막 타이밍과 실제 이해. 기본 `--offline`의 Supertonic은 고정 영어 음성을 쓴다. |

에이전트 요청 예시

> 기하 수업에서 포물선 위의 점을 끌어 두 거리를 비교하게 해 줘. 먼저 장면을 만들고 검산점 $(2,4)$에서 두 거리의 실제 값을 보여 줘. 내가 쓴 대본과 제작 메모는 구분해서 유지하고, 검사에 실패하면 파일과 줄·열, 수정 후 종료 코드를 알려 줘. 결과는 로컬 미리보기에서 복습할 수 있게 해 줘.

## 더 볼 자료

| 작업 | 참고할 자료 |
|---|---|
| 수업 형식·용어·명령 찾기 | [제작 문서와 참조 부록](../DOCUMENTATION.md), [수업 작성 지침](../lessons/AGENTS.md) |
| 여러 장면·조수·문답 평가 | [단위원 예제](../lessons/unit-circle/), [조수 설정 및 평가](../DOCUMENTATION.md#add-a-lesson-assistant) |
| 음성 선택과 검토 | [내레이션 설정](../DOCUMENTATION.md#choose-and-configure-narration), [Qwen 음성 가이드](./qwen-voice-cloning.md) |
| 엔진 수정과 공개 배포 | [기여자 문서](../CONTRIBUTING.md), [배포 절차](../DOCUMENTATION.md#deploy-to-hugging-face-spaces) |
