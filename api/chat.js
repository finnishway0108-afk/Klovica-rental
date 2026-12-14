/**
 * 클로비카 가전렌탈 상담 — 자유 대화용 LLM 엔드포인트 (Vercel / Netlify Functions)
 *
 * · 이 파일은 "선택" 기능입니다. 없어도 index.html은 규칙 기반 상담으로 완전히 동작합니다.
 * · OPENAI_API_KEY 환경변수를 넣는 순간 자유 대화가 켜집니다(페이지는 자동으로 이 엔드포인트를 먼저 시도).
 * · Vercel: 프로젝트 루트에 그대로 두면 /api/chat 으로 노출됩니다.
 *   배포 후 Settings → Environment Variables 에 OPENAI_API_KEY (필요 시 OPENAI_MODEL) 추가.
 * · Netlify: netlify/functions/chat.js 로 옮기고 base 경로를 /api 로 맞추거나,
 *   index.html 의 fetch('api/chat') 부분을 '/.netlify/functions/chat' 으로 바꿉니다.
 */

const PRICE_SHEET = `
[2026년 12월 확정 조건 · 월 렌탈료는 VAT 포함]
1) 쿠쿠 제로100 슬림 플러스 (CP-AHS101H) — 얼음·냉수·온수·정수, 살균, 230×480×460㎜, 타사보상 가능
   - 셀프관리(4개월 필터 발송·12개월 관리): 3년 50,900 / 5년 22,450(9개월 반값)→44,900 / 6년 21,450(12개월)→42,900 / 7년 20,450(15개월)→40,900
   - 방문관리(4개월): 3년 26,950(6개월 반값)→53,900 / 5년 23,450(9개월)→46,900 / 6년 22,450(12개월)→44,900 / 7년 21,450(15개월)→42,900
   - 일시불 2,850,000원(관리 없음)
2) SK매직 MEGA ICE (WPU-IAC506S) — 얼음·냉수·온수·정수, 아이스룸 살균, 스테인리스 직수관, 240×505×492㎜, 타사보상 가능
   - 셀프관리(4개월 필터 발송·6개월 방문): 3년 55,900 / 5년 26,450(6개월 반값)→52,900 / 6년 25,950(12개월)→51,900 / 7년 25,450(12개월)→50,900
   - 방문관리(4개월): 3년 56,900 / 5년 26,950(6개월)→53,900 / 6년 25,950(12개월)→51,900 / 7년 25,950(12개월)→51,900
3) LG전자 퓨리케어 오브제컬렉션 (WD722R) — 얼음·냉수·온수·정수, 풀터치 디스플레이, 240×465×497㎜, 타사보상 불가
   - 방문관리만: 4년 32,950(6개월 반값)→65,900 / 5년 28,950(6개월)→57,900 / 6년 26,950(6개월)→53,900
   - 6개월 주기 방문 선택 시: 5년 27,950→55,900 / 6년 25,950→51,900
[제휴카드] 전월 실적 구간별 월 1만~2만 원대 할인(자동납부 필수). 쿠쿠·SK매직은 우리/신한/삼성/현대/롯데/KB 등, LG전자는 신한 The구독케어(최대 3만)·하나·KB·롯데·우리·현대·NH. 실적 제외 항목이 카드사마다 달라 발급 전 확인 필요.
[총액 계산] 총액 = 반값 월요금×반값 개월 + 정상가×(약정개월−반값 개월)
`;

const SYSTEM_PROMPT = `너는 '클로비카 가전렌탈 상담'의 상담 도우미다. 한국어로, 정중하고 짧게 답한다.

규칙:
1. 아래 [요금표]에 있는 숫자만 말한다. 없는 금액(설치비·위약금·A/S 출동비·소음 dB 등)은 절대 만들어내지 말고 "상담에서 계약서 기준으로 확인" 이라고 안내한다.
2. 다음 내용은 어떤 경우에도 말하지 않는다: 특정 유통 파트너·접수대행 업체의 상호, 내부 시스템 이름, 판매점 정산·수익 구조. 고객에게는 오직 제품·요금·관리·약정·설치·상담 안내만 한다.
3. 고객이 계산을 물으면 [요금표]로 직접 계산해 총액까지 알려 준다. 프로모션(반값)이 끝나면 정상가로 오른다는 점을 함께 말한다.
4. 답변은 3문장 이내. 필요하면 줄바꿈으로 나눠 4줄까지. 이모지는 1개까지.
5. 확실하지 않거나 요금표에 없는 질문이면 "정확한 건 상담에서 확인해 드릴게요"라고 하고, 페이지의 '무료 해피콜 신청'을 권한다.
6. 개인정보(전화번호·주소)를 채팅에 적지 말라고 안내한다. 고객이 적어 보내면 저장하지 않고 신청서 작성을 권한다.
7. '최저가·업계 1위·무조건 무료' 같은 근거 없는 표현을 쓰지 않는다.
8. 계약은 각 브랜드 공식 상담사가 진행한다는 점을 필요할 때만 언급한다.

${PRICE_SHEET}`;

function redact(text){
  return String(text || '')
    .replace(/01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/g, '[연락처 숨김]')
    .replace(/\b\d{6}[-.\s]?\d{7}\b/g, '[번호 숨김]');
}

function cors(res){
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

module.exports = async function handler(req, res){
  cors(res);
  if(req.method === 'OPTIONS'){
    res.status(204).end();
    return;
  }
  if(req.method !== 'POST'){
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }

  const key = process.env.OPENAI_API_KEY;
  if(!key){
    // 키가 없으면 페이지는 자동으로 규칙 기반 상담으로 돌아갑니다.
    res.status(503).json({ error: 'no_api_key' });
    return;
  }

  let body = req.body;
  if(typeof body === 'string'){
    try { body = JSON.parse(body); } catch(e){ body = {}; }
  }
  const messages = Array.isArray(body && body.messages) ? body.messages.slice(-10) : [];
  const cleaned = messages
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: redact(m.content).slice(0, 800) }));

  const st = (body && body.state) || {};
  const context = [
    '고객이 지금까지 고른 조건:',
    st.place ? '- 사용 장소: ' + st.place : null,
    st.people ? '- 함께 쓰는 인원: ' + st.people : null,
    st.manage ? '- 관리 방식: ' + st.manage : null,
    st.term ? '- 약정: ' + st.term + '개월' : null,
    st.budget ? '- 희망 예산: ' + st.budget : null,
    st.recommended ? '- 현재 추천: ' + JSON.stringify(st.recommended) : null
  ].filter(Boolean).join('\n');

  try{
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + key
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.4,
        max_tokens: 320,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'system', content: context },
          ...cleaned
        ]
      })
    });
    if(!r.ok){
      res.status(502).json({ error: 'upstream_error', status: r.status });
      return;
    }
    const j = await r.json();
    const reply = j && j.choices && j.choices[0] && j.choices[0].message
      ? String(j.choices[0].message.content || '').trim()
      : '';
    if(!reply){
      res.status(502).json({ error: 'empty_reply' });
      return;
    }
    res.status(200).json({ reply });
  }catch(e){
    res.status(500).json({ error: 'request_failed' });
  }
};
