# 클로비카 가전렌탈 상담 — 실시간 AI 상담 웹앱

인천 서해구·청라 지역 가전렌탈 상담용 **정적 웹앱**입니다.
서버 없이 GitHub Pages 같은 정적 호스팅에 올리면 바로 동작하고, 상담 신청은 구글 폼으로 저장됩니다.

- 운영: 주식회사 클로비카 (172-88-01296)
- 상담 대상: 얼음정수기 3종 (쿠쿠 CP-AHS101H · SK매직 WPU-IAC506S · LG전자 WD722R)
- 기준 시점: **2026년 12월 조건**, 월 렌탈료는 VAT 포함

---

## 1. 무엇을 해 주는 앱인가

| 기능 | 설명 |
|---|---|
| AI 음성 안내 | 37초 한국어 여성 음성(`voice-guide.mp3`)으로 12월 3종 핵심 비교 + 제휴카드 절약 포인트를 페이지 상단에서 바로 재생 |
| 조건 대화 | 물 기능 → 관심 브랜드 → 사용 장소 · 인원 · 기존 제품(쓰던 브랜드) · 관리 방식(셀프/방문) · 약정 기간 · 예산을 빠른 선택 버튼으로 확인 |
| 실시간 계산 | 고른 조건으로 세 제품의 **월 렌탈료·약정 총액**을 즉시 계산해 1순위 추천 + 2순위 대안 제시 |
| 자유 질문 | 설치비·위약금·제휴카드·약정 비교·타사보상·크기·A/S 등 키워드에 즉시 답변 (규칙 엔진) |
| 무료 해피콜 신청 | 이름·연락처·설치지역·통화 가능 시간 + 개인정보 동의를 받아 **구글 폼으로 즉시 저장** |
| LLM 확장 | `api/chat.js`(Vercel) / `worker.js`(Cloudflare) — API 키만 넣으면 자유 대화가 켜지고, 없으면 규칙 엔진으로 동작 |

---

## 2. 파일 구성

```
index.html          앱 전체 (HTML+CSS+JS 단일 파일, 외부 라이브러리 0)
voice-guide.mp3     AI 음성 안내 (36.8초)
assets/logo-192.png 브랜드 아이콘 (헤더·채팅 아바타·파비콘)
assets/logo-512.png OG 이미지
api/chat.js         (선택) LLM 자유 대화 — Vercel/Netlify 함수용
worker.js           (선택) LLM 자유 대화 — Cloudflare Workers용
```

`scripts/`(테스트 하네스)와 `preview/`(로컬 렌더링 스크린샷)는 저장소에 올리지 않습니다.

---

## 3. 배포
### 3-1. Cloudflare Pages (현재 운영 중)

- 주소: **https://klovica-rental.pages.dev**
- 프로젝트명: `klovica-rental` (Cloudflare 계정 `4c93aa463fd34dc2aad3909502864fcb`)
- 배포 방식: Direct Upload API 3단계
  1. `GET /accounts/{acc}/pages/projects/klovica-rental/upload-token` → 짧은 수명의 JWT
  2. `POST /pages/assets/upload` (JWT) — 각 파일을 `{key: blake3(내용+확장자)[:32], value: base64, metadata:{contentType}, base64:true}` 로 등록
  3. `POST /accounts/{acc}/pages/projects/klovica-rental/deployments` — `manifest`(`{"/index.html": "<key>", ...}`)만 multipart로 전송
  - ⚠️ manifest만 보내고 파일 내용을 먼저 등록하지 않으면 "success"를 반환하면서 모든 경로가 404/500이 됩니다(이번에 실제로 겪음).
  - 이 3단계를 실행하는 헬퍼 스크립트는 작업 환경의 `scripts/deploy_pages.py`에 있습니다(토큰은 `CLOUDFLARE_API_TOKEN` 환경변수, 저장소에는 포함하지 않음).

### 3-2. GitHub Pages

- 저장소: https://github.com/finnishway0108-afk/Klovica-rental
- Settings → Pages → Source `Deploy from a branch` → `main` / `/ (root)` 를 켜면 `https://finnishway0108-afk.github.io/Klovica-rental/` 로도 서비스됩니다. (계정 권한 문제로 현재는 꺼져 있어 Cloudflare Pages를 씁니다.)

### 3-3. Vercel / Netlify

- **Vercel**: 저장소 Import → Framework `Other` → Output `.` → Deploy. `api/chat.js`가 `/api/chat`이 됩니다.
- **Netlify**: `api/chat.js`를 `netlify/functions/chat.js`로 옮기고 `index.html`의 `LLM_ENDPOINT`를 `/.netlify/functions/chat`으로 바꿉니다.

---

## 4. 상담 신청 → 구글 폼 연동

브라우저에서 폼 응답 URL로 직접 POST합니다. 별도 서버·API 키가 필요 없습니다.

- 응답 주소: `https://docs.google.com/forms/d/e/1FAIpQLScZ9lXgxN4Diwx5zLyhidmYD4_B1utGEcj1tyyLNqpdkaAAUQ/formResponse`
- 신청서 보기: `https://docs.google.com/forms/d/e/1FAIpQLScZ9lXgxN4Diwx5zLyhidmYD4_B1utGEcj1tyyLNqpdkaAAUQ/viewform`
- 요청 본문: `fvv=1`, `pageHistory=0,1,2`, `fbzx=<폼 토큰>` + 아래 `entry.*` 값
- **`fbzx`는 게시본 페이지를 요청할 때마다 새 값이 발급됩니다(폼 버전 토큰이 아닙니다 — 2026-12-15 07:50 같은 시각 3회 조회에서도 값이 서로 달랐습니다).** 2026-12-15 07:52 조회값 `814756890987286322`. 제출이 '양식이 업데이트되었습니다' 같은 오류로 막히면 게시본 HTML의 `<input name="fbzx" value="...">`에서 새 값을 받아 갱신하세요.

| 항목 | entry ID | 필수 |
|---|---|---|
| 사용 장소 | `entry.49033266` | ✅ |
| 함께 쓰는 인원 | `entry.557075107` | |
| 관심 제품 | `entry.1095956488` | ✅ |
| 관심 브랜드 | `entry.1411712416` | ✅ |
| 원하시는 물 기능 (냉온정/얼음냉온정/냉정/정수전용/모름) | `entry.2012175761` | |
| 희망 월 렌탈료 | `entry.1630453352` | ✅ |
| 희망 약정 기간 | `entry.809090464` | |
| 관리 방식 | `entry.1950819142` | |
| 기존 렌탈 여부 | `entry.86438865` | |
| 이름 | `entry.776853886` | ✅ |
| 휴대폰 번호 | `entry.1848758168` | ✅ |
| 설치 지역 | `entry.1334501138` | ✅ |
| 연락 편한 시간 | `entry.690954891` | ✅ |
| 궁금한 점 | `entry.908454331` | |
| 유입 경로 | `entry.228779820` | |
| [필수] 수집·이용 동의 | `entry.689944425` | ✅ |
| [선택] 제3자 제공 동의 | `entry.1132258762` | |
| [선택] 광고성 정보 동의 | `entry.1836105722` | |
| 광고 수신 방법 | `entry.1429775630` | |

**주의**

- 선택형(라디오·체크박스) 항목은 **폼에 있는 선택지 문구와 정확히 일치**해야 저장됩니다. 예: 약정은 `60개월 (5년)` 형식, 관리 방식은 `셀프 관리 (필터를 받아 직접 교체, 보통 월 렌탈료가 더 낮아요)` 전문.
- 폼을 수정하면 `entry.*` ID가 바뀔 수 있습니다. 그때는 폼 HTML의 `FB_PUBLIC_LOAD_DATA_`에서 다시 뽑아 `index.html`의 `ENTRY` 객체를 갱신하세요.
- `fbzx` 토큰은 폼 페이지 HTML의 숨은 input 값입니다. 제출이 갑자기 막히면 이 값부터 확인하세요.
- 브라우저는 `no-cors`로 보내기 때문에 성공 여부를 읽을 수 없습니다. 그래서 신청 완료 화면에 **프리필된 폼 링크**를 함께 제공합니다(응답이 안 보일 때 직접 제출용).

---

## 5. 요금 데이터·추천 규칙 고치기

`index.html`의 `MODELS` 배열이 유일한 데이터 원본입니다.

```js
plans: {
  self:  { label:'셀프관리 …', terms: { '60': { reg: 44900, promo: 22450, pm: 9 } } },
  visit: { label:'방문관리 …', terms: { '60': { reg: 46900, promo: 23450, pm: 9 } } }
}
```

- `reg`: 정상가(월), `promo`: 프로모션가(월), `pm`: 프로모션 적용 개월 수
- 총액 = `promo × pm + reg × (약정개월 − pm)` (프로모션이 없으면 `reg × 개월`)
- 추천 = 조건(관리 방식·약정·예산)에 맞는 후보 중 **총액 최저**. 동률이면 현재 월 요금이 낮은 쪽.
- 프로모션이 바뀌면 `term`의 `promo`/`pm`만 고치면 화면·비교표·음성 안내 문구가 함께 반영됩니다.

> 음성 안내는 별도 파일이라 자동 갱신되지 않습니다. 금액이 바뀌면 `voice-guide.mp3`도 다시 만들어야 합니다.

---

## 6. 자유 대화(LLM) 켜기

1. 현재 프론트엔드는 `WORKER_URL`(=`https://rental-ai-concierge.finnishway0108.workers.dev/`)로 자유 대화를 요청합니다. 이 Worker에 `OPENAI_API_KEY`가 들어가면 자동으로 켜집니다.
2. Worker가 없거나 키가 없으면 `503`이 떨어지고 **자동으로 규칙 엔진 답변**으로 돌아갑니다. 방문자에게 오류가 보이지 않습니다.
3. 프롬프트에는 이 앱의 요금표가 들어 있고, 표에 없는 값(설치비·위약금·소음 등)은 만들지 않도록 지시해 두었습니다. 금액을 바꾸면 `api/chat.js`·`worker.js`의 `PRICE_SHEET`도 함께 고치세요.

---

## 7. 개인정보

- 수집 항목: 이름, 휴대폰 번호, 설치 지역, 관심 제품·브랜드, 연락 희망 시간(선택: 문의 내용·약정·관리 방식)
- 보유 기간: 상담 종료 후 6개월 뒤 파기
- 필수 동의(수집·이용)만으로 접수되고, **제3자 제공·광고성 정보는 선택**입니다.
- 주민등록번호는 받지 않습니다. 채팅창에는 연락처를 적지 않도록 화면에 안내합니다.

---

## 8. 확인한 동작 (테스트)

- 모바일 390×844 뷰포트에서 대화 전 구간(장소→인원→기존 제품→관리→약정→예산→추천→비교→신청) 콘솔 오류 0건
- 요금 계산 검산: 쿠쿠 셀프 5년 `22,450×9 + 44,900×51 = 2,491,950원`, SK매직 셀프 5년 `26,450×6 + 52,900×54 = 3,015,300원`, LG 방문 5년 `28,950×6 + 57,900×54 = 3,300,300원` — 화면 표시와 일치
- 구글 폼 제출: 실제 응답 저장 확인(익명 제출 허용, 필수 12개 항목 검증)
- 음성 파일: 브라우저에서 `duration 36.78s` 로드 확인
