// /api/teams : 모임 멤버를 랜덤으로 섞어서 조를 짜주는 API
//
// [GET]  /api/teams                         → 기본 멤버로 2개 조
// [GET]  /api/teams?count=3                 → 기본 멤버로 3개 조
// [GET]  /api/teams?count=2&members=민지,준호,서연,도윤
// [POST] /api/teams  body: { "count": 2, "members": ["민지", "준호", "서연"] }

// 👇 우리 모임 멤버로 바꿔주세요! (members 파라미터를 안 보내면 이 목록을 사용)
const DEFAULT_MEMBERS = [
  "민지", "준호", "서연", "도윤", "하은",
  "지호", "수아", "예준", "지우", "현우",
];

// 배열을 공평하게 섞는 방법 (피셔-예이츠 셔플)
function shuffle(array) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export default function handler(req, res) {
  // 매번 새로 섞이도록 캐시 끄기 + 다른 사이트에서도 불러올 수 있게 허용(CORS)
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");

  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "GET 또는 POST로만 요청할 수 있어요." });
  }

  // 1) 입력값 읽기 : GET은 주소의 파라미터에서, POST는 본문(body)에서
  const input = req.method === "POST" ? (req.body || {}) : req.query;

  let members = input.members;
  if (typeof members === "string") {
    members = members.split(","); // "민지,준호,서연" → ["민지", "준호", "서연"]
  }
  if (!Array.isArray(members) || members.length === 0) {
    members = DEFAULT_MEMBERS;
  }
  members = members.map((name) => String(name).trim()).filter(Boolean);

  const count = Number(input.count ?? 2);

  // 2) 잘못된 입력이면 400 에러를 JSON으로 알려주기
  if (!Number.isInteger(count) || count < 1) {
    return res.status(400).json({ error: "count는 1 이상의 정수여야 해요." });
  }
  if (count > members.length) {
    return res.status(400).json({
      error: `멤버가 ${members.length}명이라 ${count}개 조를 만들 수 없어요.`,
    });
  }

  // 3) 섞은 다음, 1조 → 2조 → 3조 → 1조 … 순서로 한 명씩 나눠주기 (인원이 고르게 나뉨)
  const shuffled = shuffle(members);
  const teams = Array.from({ length: count }, (_, i) => ({
    team: `${i + 1}조`,
    members: [],
  }));
  shuffled.forEach((name, i) => {
    teams[i % count].members.push(name);
  });

  // 4) 결과를 JSON으로 응답
  return res.status(200).json({
    teamCount: count,
    totalMembers: members.length,
    teams,
    createdAt: new Date().toISOString(),
  });
}
