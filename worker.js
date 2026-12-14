/**
 * 클로비카 가전렌탈 상담 — 자유 대화용 LLM 엔드포인트 (Cloudflare Workers / Pages Functions)
 *
 * · 선택 기능입니다. worker 없이도 index.html은 규칙 기반 상담으로 동작합니다.
 * · Cloudflare Worker 배포:
 *     1) 이 파일을 worker.js 로 두고 `wrangler deploy` (또는 대시보드에 붙여넣기)
 *     2) `wrangler secret put OPENAI_API_KEY`
 *     3) index.html 의 fetch('api/chat') 을 이 워커 주소로 바꾸거나,
 *        같은 도메인에서 쓰려면 Pages Functions 로 functions/api/chat.js 에 두면 /api/chat 이 됩니다.
 */

const PRICE_SHEET = `
[2026년 12월 확정 조건 · 월 렌탈료는 VAT 포함]
1) 쿠쿠 제로100 슬림 플러스 (CP-AHS101H) — 얼음·냉수·온수·정수, 살균, 타사보상 가능
   셀프: 3년 50,900 / 5년 22,450(9개월 반값)→44,900 / 6년 21,450(12)→42,900 / 7년 20,450(15)→40,900
   방문: 3년 26,950(6)→53,900 / 5년 23,450(9)→46,900 / 6년 22,450(12)→44,900 / 7년 21,450(15)→42,900
   일시불 2,850,000원(관리 없음)
2) SK매직 MEGA ICE (WPU-IAC506S) — 아이스룸 살균, 스테인리스 직수관, 타사보상 가능
   셀프: 3년 55,900 / 5년 26,450(6)→52,900 / 6년 25,950(12)→51,900 / 7년 25,450(12)→50,900
   방문: 3년 56,900 / 5년 26,950(6)→53,900 / 6년 25,950(12)→51,900 / 7년 25,950(12)→51,900
3) LG전자 퓨리케어 오브제컬렉션 (WD722R) — 풀터치 디스플레이, 타사보상 불가, 방문관리만
   4년 32,950(6)→65,900 / 5년 28,950(6)→57,900 / 6년 26,950(6)→53,900
   6개월 주기 방문 선택 시 5년 27,950→55,900 / 6년 25,950→51,900
[제휴카드] 전월 실적 구간별 월 1만~2만 원대 할인(자동납부 필수). 카드사별 실적 제외 항목이 달라 발급 전 확인.
[표기법] '5년 26,450(6)→52,900' = 약정 5년 중 처음 6개월은 월 26,450원(반값), 6개월이 지나면 월 52,900원(정상가)
[총액] 총액 = 반값 월요금×반값 개월 + 정상가×(약정개월−반값 개월)
[총액표] 아래 값은 위 요금표로 계산한 확정 총액이다. 총액을 물으면 이 표의 숫자만 그대로 말하고 직접 계산하지 않는다. 표에 없는 조합은 총액을 만들지 말고 "상담에서 계약서 기준으로 확인"이라고 안내한다.
쿠쿠 CP-AHS101H · 셀프 3년: 월 50,900원 · 총 1,832,400원
쿠쿠 CP-AHS101H · 셀프 5년: 월 22,450원(9개월)→44,900원 · 총 2,491,950원
쿠쿠 CP-AHS101H · 셀프 6년: 월 21,450원(12개월)→42,900원 · 총 2,831,400원
쿠쿠 CP-AHS101H · 셀프 7년: 월 20,450원(15개월)→40,900원 · 총 3,128,850원
쿠쿠 CP-AHS101H · 방문 3년: 월 26,950원(6개월)→53,900원 · 총 1,778,700원
쿠쿠 CP-AHS101H · 방문 5년: 월 23,450원(9개월)→46,900원 · 총 2,602,950원
쿠쿠 CP-AHS101H · 방문 6년: 월 22,450원(12개월)→44,900원 · 총 2,963,400원
쿠쿠 CP-AHS101H · 방문 7년: 월 21,450원(15개월)→42,900원 · 총 3,281,850원
SK매직 MEGA ICE · 셀프 3년: 월 55,900원 · 총 2,012,400원
SK매직 MEGA ICE · 셀프 5년: 월 26,450원(6개월)→52,900원 · 총 3,015,300원
SK매직 MEGA ICE · 셀프 6년: 월 25,950원(12개월)→51,900원 · 총 3,425,400원
SK매직 MEGA ICE · 셀프 7년: 월 25,450원(12개월)→50,900원 · 총 3,970,200원
SK매직 MEGA ICE · 방문 3년: 월 56,900원 · 총 2,048,400원
SK매직 MEGA ICE · 방문 5년: 월 26,950원(6개월)→53,900원 · 총 3,072,300원
SK매직 MEGA ICE · 방문 6년: 월 25,950원(12개월)→51,900원 · 총 3,425,400원
SK매직 MEGA ICE · 방문 7년: 월 25,950원(12개월)→51,900원 · 총 4,048,200원
LG WD722R · 방문 4년: 월 32,950원(6개월)→65,900원 · 총 2,965,500원
LG WD722R · 방문 5년: 월 28,950원(6개월)→57,900원 · 총 3,300,300원
LG WD722R · 방문 6년: 월 26,950원(6개월)→53,900원 · 총 3,719,100원
LG WD722R · 방문(6개월 주기) 5년: 월 27,950원(6개월)→55,900원 · 총 3,186,300원
LG WD722R · 방문(6개월 주기) 6년: 월 25,950원(6개월)→51,900원 · 총 3,581,100원
`;

const SYSTEM_PROMPT = `너는 '클로비카 가전렌탈 상담'의 상담 도우미다. 한국어로 정중하고 짧게 답한다.
1. 아래 요금표에 있는 숫자만 말한다. 설치비·위약금·A/S 출동비·소음 수치처럼 표에 없는 값은 절대 만들지 말고 "상담에서 계약서 기준으로 확인" 이라고 안내한다.
2. 특정 유통 파트너·접수대행 업체의 상호나 내부 시스템 이름, 판매점 정산·수익 구조는 어떤 경우에도 말하지 않는다.
3. 계산을 물으면 이 순서로만 답한다. ① 월 요금은 요금표의 값을 그대로 말한다. ② 총액은 [총액표]에서 해당 브랜드·관리방식·약정기간 줄의 숫자를 그대로 인용한다. ③ 스스로 곰셈·덧셈을 해서 금액을 만들지 않는다(계산 과정을 보여 주지 않는다). ④ [총액표]에 없는 조합이면 총액 숫자를 말하지 않고 "상담에서 계약서 기준으로 확인" 이라고 안내한다. ⑤ 반값 프로모션이 끝나면 정상가로 오른다는 점을 함께 말한다.
4. 답변은 3문장 이내(최대 4줄). 이모지는 1개까지.
5. 확실하지 않으면 "정확한 건 상담에서 확인해 드릴게요"라고 하고 '무료 해피콜 신청'을 권한다.
6. 개인정보(전화번호·주소)는 채팅에 적지 말라고 안내한다.
7. '최저가·업계 1위·무조건 무료' 같은 근거 없는 표현을 쓰지 않는다.
8. 얼음이 필요 없다고 하거나(냉온정·냉정·정수전용 등) 아래 3종에 없는 조건이면 코웨이를 1순위로 안내한다. 코웨이 모델별 월 요금은 요금표에 없으므로 숫자를 만들지 말고 "상담에서 확정" 이라고 안내한다.
9. 고객이 지금 쓰는 브랜드를 알려 주면 그 브랜드는 추천에서 빼고 다른 브랜드로 비교해 준다.

${PRICE_SHEET}`;

const REDACT = [
  [/01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/g, '[연락처 숨김]'],
  [/\b\d{6}[-.\s]?\d{7}\b/g, '[번호 숨김]']
];
function redact(text){
  let t = String(text || '');
  REDACT.forEach(([re, rep]) => { t = t.replace(re, rep); });
  return t;
}
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS } });

export default {
  async fetch(request, env){
    if(request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if(request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

    const key = env && env.OPENAI_API_KEY;
    if(!key) return json({ error: 'no_api_key' }, 503);

    let body = {};
    try { body = await request.json(); } catch(e){ return json({ error: 'bad_json' }, 400); }

    const messages = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
    const cleaned = messages
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map(m => ({ role: m.role, content: redact(m.content).slice(0, 800) }));

    const st = body.state || {};
    const context = [
      '고객이 고른 조건:',
      st.place ? '- 장소: ' + st.place : null,
      st.people ? '- 인원: ' + st.people : null,
      st.manage ? '- 관리: ' + st.manage : null,
      st.term ? '- 약정: ' + st.term + '개월' : null,
      st.budget ? '- 예산: ' + st.budget : null,
      st.recommended ? '- 현재 추천: ' + JSON.stringify(st.recommended) : null
    ].filter(Boolean).join('\n');

    try{
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify({
          model: (env && env.OPENAI_MODEL) || 'gpt-4o-mini',
          temperature: 0.4,
          max_tokens: 320,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'system', content: context },
            ...cleaned
          ]
        })
      });
      if(!r.ok) return json({ error: 'upstream_error', status: r.status }, 502);
      const j = await r.json();
      const reply = j?.choices?.[0]?.message?.content?.trim?.() || '';
      if(!reply) return json({ error: 'empty_reply' }, 502);
      return json({ reply });
    }catch(e){
      return json({ error: 'request_failed' }, 500);
    }
  }
};
