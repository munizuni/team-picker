# 🎲 랜덤 조 짜기 (team-picker)

모임 멤버를 랜덤으로 섞어서 조를 짜주는 API + 웹사이트입니다. (Vercel 배포)

## API

| 요청 | 설명 |
|---|---|
| `GET /api/teams` | 기본 멤버로 2개 조 |
| `GET /api/teams?count=3` | 기본 멤버로 3개 조 |
| `GET /api/teams?count=2&members=민지,준호,서연,도윤` | 입력한 멤버로 2개 조 |
| `POST /api/teams` (body: `{"count":2,"members":["민지","준호"]}`) | POST로 요청 |

응답 예시

```json
{
  "teamCount": 2,
  "totalMembers": 4,
  "teams": [
    { "team": "1조", "members": ["서연", "민지"] },
    { "team": "2조", "members": ["도윤", "준호"] }
  ],
  "createdAt": "2026-12-20T04:26:22.610Z"
}
```
