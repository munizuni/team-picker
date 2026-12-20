# 🎲 랜덤 조 짜기 (team-picker)

모임 멤버를 랜덤으로 섞어서 조를 짜주는 API + 웹사이트입니다. (Vercel 배포)

## API

| 요청 | 설명 |
|---|---|
| `GET /api/teams` | 기본 멤버로 2개 조 |
| `GET /api/teams?count=3` | 기본 멤버로 3개 조 |
| `GET /api/teams?count=2&members=민지,준호,서연,도윤` | 입력한 멤버로 2개 조 |
| `GET /api/teams?count=2&members=a,b,c,d&avoid=a,b\|c,d` | 지난번 조(`avoid`)에서 같은 조였던 사람끼리 최대한 안 묶이게 |
| `POST /api/teams` (body: `{"count":2,"members":[...],"avoid":[["민지","준호"]]}`) | POST로 요청 (웹사이트는 이 방식 사용) |

`repeatedPairs` : 인원상 피할 수 없어서 지난번에도 같은 조가 된 짝 (없으면 `[]`)

응답 예시

```json
{
  "teamCount": 2,
  "totalMembers": 4,
  "teams": [
    { "team": "1조", "members": ["서연", "민지"] },
    { "team": "2조", "members": ["도윤", "준호"] }
  ],
  "avoidPrevious": false,
  "repeatedPairs": [],
  "createdAt": "2026-12-20T04:26:22.610Z"
}
```
