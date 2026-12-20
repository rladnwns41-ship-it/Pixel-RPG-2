# 이름 없는 Survival RPG — 서버 + 게임

```
public/        게임 (index.html · game.js · net.js · assets)
*.go           Render 에서 도는 실시간 Go 서버 (/ws, 게임 파일도 같이 서비스)
firebase/      Realtime Database 규칙 (클라이언트 접근 전부 차단)
Dockerfile, render.yaml   Render 배포 설정
```

## 구조 한 줄 요약
- **Firebase** = 로그인(Auth) + 장기 보관(계정·가방, 청크별 건물·바닥 아이템, 부족, 부족 창고). 브라우저는 DB에 직접 못 들어가고 **Go 서버만** 읽고 써요.
- **Go 서버(Render)** = 실시간 위치·채팅·맞짱 중계, 그리고 검사:
  - 광물: 갱도 광맥은 서버가 깨짐/HP/전리품을 정해요. 출처 모르는 원석·주괴·보석은 저장할 때 잘려요.
  - 아이템: 바닥에 버리기는 「가방에서 실제로 빠진 만큼」만, 줍기는 한 명만 (먼저 주운 사람).
  - 집: 다른 사람 건물과 겹치기·멀리서 짓기·1500개 초과 거부. 광산 갱도는 그 자리에 진짜 광산이 있어야 서버가 인정.
- **시장**: 상인 시세·사람 장터·오프라인 판매 대금은 서버가 관리하고 Firebase `market` 값 하나에 15초마다 묶어서 저장해요. 가방에 없는 물건은 팔거나 올릴 수 없어요.
- **보안**
  - 금화도 장부 검사: 서버가 아는 수입(시장 판매·창고) + 분당 400G 허용량(최대 2만)까지만 늘어나요
  - 메시지 속도 제한(초당 40, 몰아서 120) · 폭탄 보내면 강제 종료 · IP당 동시 접속 8개 · 10초 안에 로그인 안 하면 끊음
  - 채팅·부족 이름을 서버에서 다시 필터 (욕·전화번호·학교·SNS) · 새 채팅은 1.5초에 하나
  - 순간이동 감지: 말이 안 되게 멀리 움직이면 2초 동안 줍기·버리기·짓기 금지
  - 정지(비활성화)된 계정·비밀번호가 바뀐 토큰은 접속 거부 · HTTP 보안 헤더(CSP, 클릭재킹 방지)
  - Render 에서 DEV=1 로 켜면 서버가 아예 안 켜져요 (실수로 아무나 로그인하는 것 방지)
- **Firebase 아끼기**: 청크(64×64칸)는 근처에 사람이 올 때만 읽고, 아무도 없으면 60초 뒤 저장 후 메모리에서 내려요. 쓰기는 모아서(청크 20초, 계정 2분/접속 종료 시). 갱도 광맥 상태는 아예 Firebase에 안 씀.

## Firebase 콘솔에서 할 일 (한 번만)
1. **Authentication → 시작하기 → 로그인 방법 → 이메일/비밀번호 → 사용**
   (게임은 `아이디@no-name-survival.player` 형식의 가짜 이메일로 가입시켜요. 진짜 이메일 필요 없음)
2. **Authentication → 설정 → 승인된 도메인**에 Render 주소 추가 (예: `no-name-survival-rpg.onrender.com`)
3. **Realtime Database → 규칙**에 `firebase/database.rules.json` 내용 붙여넣고 게시
4. **프로젝트 설정 → 서비스 계정 → 새 비공개 키 생성** → 받은 JSON 파일 내용 전체를 복사 (깃허브에 올리지 마세요)

## 게임 잠그기 (개발자)
수업 시간 자동 잠금은 없어요. Firebase 콘솔 → Realtime Database → 데이터에서 직접 잠가요 (서버가 30초마다 확인):
```
config
 └ lock
    ├ on:    true                      ← 잠금 (false 로 바꾸면 열림)
    ├ msg:   "점검 중이에요 · 5시에 열려요"   ← 플레이어에게 보여줄 말
    └ allow
       └ <내 Firebase 사용자 UID>: true    ← 잠겨 있어도 들어갈 수 있는 사람
```
UID 는 Firebase 콘솔 → Authentication → 사용자 목록에서 볼 수 있어요. 잠그면 접속 중인 사람도 바로 나가지고, 서버도 게임 진행 메시지를 받지 않아요.

## Render 배포
1. 이 폴더를 GitHub 저장소로 올리기
2. Render → New → Blueprint → 저장소 선택 (render.yaml 자동 인식)
3. 환경 변수 `FIREBASE_SERVICE_ACCOUNT` 에 4번 JSON 내용 붙여넣기
4. 배포 끝나면 `https://<서비스이름>.onrender.com` 접속

무료 플랜은 15분 동안 아무도 없으면 잠들고, 다시 깨는 데 30초쯤 걸려요 (로그인 화면에 안내 문구 뜸). 종료 신호를 받으면 남은 데이터를 전부 Firebase 에 저장하고 꺼져요.

## 이벤트 · 재해 · 보스 (world.go)

- 시간이 걸린 일(이벤트·재해·보스·암상인·현상범)은 전부 서버가 정하고 `{"t":"world"}` 로 모두에게 보냅니다.
- 재해: 30분마다 20% 확률, 1분 경보 뒤 5분. 보스: 게임 속 밤마다 정해진 자리. 암상인: 10분마다. 현상범: 매일 저녁 7시(한국 시간) 이후 하루 한 번.
- 관리자 명령: Realtime Database `config/cmd` 에 `{id, k, min, msg, at}` 를 쓰면 4초 안에 실행하고 `config/cmdack` 에 `{id, res, on}` 로 대답합니다. 2분이 지난 명령은 무시합니다.
- `k`: exp2 gold2 drop2 fast hunt peace half xmas notice snow storm lava meteor disaster merchant bounty boss gift heal stop
- `DEV=1` 로 켰을 때만 `/devcmd?k=snow&min=5` 로 바로 시험할 수 있습니다.

## 로컬 테스트 (Firebase 없이)
```
DEV=1 PORT=8080 go run .
```
→ `http://localhost:8080/?dev=철수` , 다른 탭에서 `?dev=영희` 로 2인 테스트. (`?dev=` 는 DEV 서버에서만 통하고 실서버는 거부해요)

## 게임을 다른 곳(GitHub Pages 등)에 올릴 때
`public/index.html` 의 `<script src="net.js">` 위에 한 줄:
```html
<script>window.NSRPG_SERVER = 'wss://<서비스이름>.onrender.com/ws'</script>
```
그리고 Render 환경 변수 `ALLOWED_ORIGINS` 에 게임 주소를 넣으세요.
