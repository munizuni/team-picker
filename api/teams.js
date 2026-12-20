// /api/teams : 모임 멤버를 랜덤으로 섞어서 조를 짜주는 API
//
// [GET]  /api/teams                         → 기본 멤버로 2개 조
// [GET]  /api/teams?count=3                 → 기본 멤버로 3개 조
// [GET]  /api/teams?count=2&members=민지,준호,서연,도윤
// [GET]  /api/teams?count=2&members=민지,준호,서연,도윤&avoid=민지,준호|서연,도윤
//        → avoid(지난번 조)에서 같은 조였던 사람끼리는 최대한 다시 안 묶이게!
// [POST] /api/teams  body: { "count": 2, "members": [...], "avoid": [["민지","준호"], ["서연","도윤"]] }

// 👇 우리 모임 멤버로 바꿔주세요! (members 파라미터를 안 보내면 이 목록을 사용)
const DEFAULT_MEMBERS = [
  "민지", "준호", "서연", "도윤", "하은",
  "지호", "수아", "예준", "지우", "현우",
];

const TRIES = 3000; // 조 편성을 몇 번 시도해 보고 그중 가장 좋은 걸 고를지

// 배열을 공평하게 섞는 방법 (피셔-예이츠 셔플)
function shuffle(array) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// 섞은 다음 1조 → 2조 → 3조 → 1조 … 순서로 한 명씩 나눠주기 (인원이 고르게 나뉨)
function makeTeams(members, count) {
  const teams = Array.from({ length: count }, () => []);
  shuffle(members).forEach((name, i) => teams[i % count].push(name));
  return teams;
}

// 두 사람을 순서 상관없이 하나의 "짝"으로 표현 (민지|준호 = 준호|민지)
function pairKey(a, b) {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

// 지난번 조에서 같은 조였던 모든 짝을 모아두기
function collectPairs(previousTeams) {
  const pairs = new Set();
  for (const team of previousTeams) {
    for (let i = 0; i < team.length; i++) {
      for (let j = i + 1; j < team.length; j++) {
        pairs.add(pairKey(team[i], team[j]));
      }
    }
  }
  return pairs;
}

// 이번 조 편성에서 "지난번에도 같은 조였던 짝" 찾기
function findRepeatedPairs(teams, previousPairs) {
  const repeated = [];
  for (const team of teams) {
    for (let i = 0; i < team.length; i++) {
      for (let j = i + 1; j < team.length; j++) {
        if (previousPairs.has(pairKey(team[i], team[j]))) {
          repeated.push([team[i], team[j]]);
        }
      }
    }
  }
  return repeated;
}

// avoid 값을 [["민지","준호"], ["서연","도윤"]] 모양으로 맞추기
function parseAvoid(avoid) {
  if (!avoid) return [];
  if (typeof avoid === "string") {
    // "민지,준호|서연,도윤" → [["민지","준호"], ["서연","도윤"]]
    avoid = avoid.split("|").map((team) => team.split(","));
  }
  if (!Array.isArray(avoid)) return [];
  return avoid
    .filter(Array.isArray)
    .map((team) => team.map((name) => String(name).trim()).filter(Boolean));
}

export default function handler(req, res) {
  // 매번 새로 섞이도록 캐시 끄기 + 다른 사이트에서도 불러올 수 있게 허용(CORS)
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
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
  members = [...new Set(members.map((name) => String(name).trim()).filter(Boolean))];

  const count = Number(input.count ?? 2);
  const previousTeams = parseAvoid(input.avoid);

  // 2) 잘못된 입력이면 400 에러를 JSON으로 알려주기
  if (!Number.isInteger(count) || count < 1) {
    return res.status(400).json({ error: "count는 1 이상의 정수여야 해요." });
  }
  if (count > members.length) {
    return res.status(400).json({
      error: `멤버가 ${members.length}명이라 ${count}개 조를 만들 수 없어요.`,
    });
  }

  // 3) 조 짜기
  //    - 지난번 조(avoid)가 없으면 → 한 번만 섞어서 끝
  //    - 있으면 → 여러 번 짜보고 "지난번에도 같은 조였던 짝"이 가장 적은 편성을 고르기
  const previousPairs = collectPairs(previousTeams);
  let best = makeTeams(members, count);
  let bestRepeated = findRepeatedPairs(best, previousPairs);

  if (previousPairs.size > 0) {
    for (let t = 0; t < TRIES && bestRepeated.length > 0; t++) {
      const candidate = makeTeams(members, count);
      const repeated = findRepeatedPairs(candidate, previousPairs);
      if (repeated.length < bestRepeated.length) {
        best = candidate;
        bestRepeated = repeated;
      }
    }
  }

  // 4) 결과를 JSON으로 응답
  return res.status(200).json({
    teamCount: count,
    totalMembers: members.length,
    teams: best.map((names, i) => ({ team: `${i + 1}조`, members: names })),
    avoidPrevious: previousPairs.size > 0,
    repeatedPairs: bestRepeated, // 지난번에도 같은 조였던 짝 (없으면 빈 배열)
    createdAt: new Date().toISOString(),
  });
}
