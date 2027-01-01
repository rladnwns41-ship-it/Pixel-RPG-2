package main

// 게임 허브: 고루틴 하나가 모든 상태를 처리 → 락 없음, 빠름.
// 네트워크/Firebase 는 다른 고루틴에서 하고 결과만 h.ev 로 넘겨요.

import (
	"crypto/subtle"
	"encoding/json"
	"fmt"
	"math"
	"os"
	"sort"
	"strconv"
	"strings"
	"time"
)

type Build struct {
	K    string
	X, Y int
	Raw  json.RawMessage
}

type PB struct {
	Tb string            `json:"tb"`
	C  int               `json:"c"`
	L  []json.RawMessage `json:"l"`
}

type Drop struct {
	K  string         `json:"k"`
	N  int            `json:"n"`
	T  float64        `json:"t"`
	X  float64        `json:"x"`
	Y  float64        `json:"y"`
	By string         `json:"by"`
	At float64        `json:"at"`
	C  map[string]int `json:"c,omitempty"` // 배낭(k="pack"): 죽을 때 가방에 있던 모든 물건
	pl string         // "" = 땅 위 (청크에 저장), 그 외 = 건물/갱도 안 (메모리만)
}

type Chunk struct {
	key       string
	B         map[string]*PB // 주인 pid → 이 청크 안의 건물들
	D         map[string]*Drop
	loaded    bool
	loading   bool
	waiters   []func()
	dirty     bool
	lastNeed  time.Time
	lastFlush time.Time
	vb, vd    int // 이 청크의 건물/바닥 아이템이 바뀔 때마다 +1 (바뀐 청크만 다시 보내요)
}

// 주변 몇 청크까지 불러올지: 반지름 2 → 5x5 = 25청크 (한 변 64칸)
const areaR = 2

// 한 번 불러온 청크는 아무도 안 와도 30분까지 메모리에 둬요 (Firebase 를 다시 읽지 않게)
const chunkKeep = 30 * time.Minute

type User struct {
	uid, pid  string
	mail      []MailIt // 관리자·보상 우편함: 받았다는 확인(agiveok)이 올 때까지 서버가 들고 있어요
	bad       bool     // 저장 기록이 있는데 읽지 못함 → 접속을 막아서 새 캐릭터로 덮어쓰지 않게
	lvOK      bool     // 관리자가 레벨을 낮췄을 때 한 번 허용
	flushing  int      // Firebase 에 쓰는 중인 횟수
	save      map[string]any
	saveRaw   string
	hasSave   bool
	pb        PB
	builds    []Build
	counts    map[string]float64
	allow     map[string]float64 // 가방에서 빠져나간 것 → 바닥에 버리기/창고 넣기 허용
	allowT    time.Time
	gain      map[string]float64 // 서버가 확인하고 준 것 (갱도 광석·주운 물건·창고에서 꺼낸 것)
	budRaw    float64
	budGem    float64
	budBar    float64
	budGold   float64
	budT      time.Time
	dirty     bool
	client    *Client
	lastFlush time.Time
	tradeRev  int  // 거래 전 전송된 저장이 거래 결과를 덮어쓰지 않게 구분
	admin     bool // 관리자 테스트 계정: 자원 검사 없음 · 다른 사람에게 안 보이고 남과 주고받기 막힘
	adminTry  int
}

type Floor struct {
	key        string
	tx, ty, dp int
	pub        bool
	tier       int
	seed       int32
	hp         map[int]int
	broken     map[int]time.Time
	verified   bool
	lastUse    time.Time
}

type TStore struct {
	id      string
	d       map[string]any
	loaded  bool
	loading bool
	waiters []func()
	dirty   bool
	lastUse time.Time
}

type Hub struct {
	st       Store
	rules    map[string]float64
	ev       chan func()
	presQ    []*Client
	clients  map[*Client]bool
	users    map[string]*User
	chunks   map[string]*Chunk
	placeD   map[string]map[string]*Drop
	tribes   map[string]json.RawMessage
	tribeDty map[string]bool
	stores   map[string]*TStore
	floors   map[string]*Floor
	obsz     map[string][3]int
	mk       *Market
	lock     LockState
	pbVer    int
	dropVer  int
	ruins    map[string]time.Time       // 전쟁으로 부서진 건물 "x,y" → 폭발 연출 시간
	razedB   map[string]map[string]bool // 전쟁으로 완전히 없어진 건물: 주인 pid → "k|x|y" (예전 저장으로 되살아나지 않게)
	razedDty bool
	wars     map[string]*War // 공격받는 부족 id → 전쟁
	wb       WorldBoss
	w        World
	trades   map[string]*TradeSess
	tradeOf  map[string]string
	tradeReq map[string]tradeInvite
	tradeSeq int
}

func NewHub(st Store, obsz map[string][3]int) *Hub {
	h := &Hub{st: st, ev: make(chan func(), 4096), clients: map[*Client]bool{}, users: map[string]*User{}, chunks: map[string]*Chunk{}, placeD: map[string]map[string]*Drop{},
		tribes: map[string]json.RawMessage{}, tribeDty: map[string]bool{}, stores: map[string]*TStore{}, floors: map[string]*Floor{}, obsz: obsz, ruins: map[string]time.Time{}, wars: map[string]*War{}, razedB: map[string]map[string]bool{},
		trades: map[string]*TradeSess{}, tradeOf: map[string]string{}, tradeReq: map[string]tradeInvite{}}
	if all, err := st.GetAll("tribes"); err == nil {
		for k, v := range all {
			if json.Valid([]byte(v)) {
				h.tribes[k] = json.RawMessage(v)
			}
		}
		logf("부족 %d개 불러옴", len(h.tribes))
	} else {
		logf("부족 불러오기 실패: %v", err)
	}
	h.loadMarket()
	if raw, ok, err := h.st.Get("razed"); err == nil && ok {
		_ = json.Unmarshal([]byte(raw), &h.razedB)
		if h.razedB == nil {
			h.razedB = map[string]map[string]bool{}
		}
	}
	h.lock = h.readLock()
	go h.pollLock()
	h.loadRules()
	h.w = newWorld(h)
	go h.pollCmd()
	return h
}

func (h *Hub) Run() {
	fast := time.NewTicker(250 * time.Millisecond)
	slow := time.NewTicker(5 * time.Second)
	pres := time.NewTicker(presTick)
	for {
		select {
		case f := <-h.ev:
			f()
		case <-pres.C:
			h.flushPres()
		case <-fast.C:
			h.tickVis()
			h.tickWorld()
		case <-slow.C:
			h.tickSlow()
			h.bcast(h.whoMsg()) // 홈 화면 접속자 목록
		}
	}
}

func (h *Hub) post(f func()) { h.ev <- f }

// ───────── 보내기 도우미 ─────────
func mj(v any) []byte { b, _ := json.Marshal(v); return b }

func (c *Client) out(b []byte) {
	if c.closed {
		return
	}
	select {
	case c.send <- b:
	default: // 너무 밀리면 끊어요 (렉 방지)
		c.closed = true
		close(c.send)
	}
}
func (c *Client) msg(v any) { c.out(mj(v)) }
func (c *Client) reply(rid any, ok bool, extra map[string]any) {
	m := map[string]any{"t": "re", "rid": rid, "ok": ok}
	for k, v := range extra {
		m[k] = v
	}
	c.msg(m)
}

// ───────── 로그인 ─────────
func (h *Hub) auth(c *Client, token string) {
	go func() {
		uid, err := h.st.Verify(token)
		if err != nil {
			h.post(func() {
				c.msg(map[string]any{"t": "err", "m": "로그인 정보가 만료됐어요. 다시 로그인해 주세요"})
				c.kill()
			})
			return
		}
		h.post(func() { h.loadUser(c, uid) })
	}()
}

func pidOf(uid string) string {
	p := strings.Map(func(r rune) rune {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') {
			return r
		}
		return -1
	}, uid)
	if len(p) > 16 {
		p = p[:16]
	}
	return p
}

func (h *Hub) loadUser(c *Client, uid string) {
	if c.closed {
		return
	}
	if u := h.users[uid]; u != nil {
		h.attach(c, u)
		return
	}
	go func() {
		raw, ok, err := h.st.Get("users/" + uid)
		if err == nil && !ok && !h.newUserAllowed(uid) { // 캡차 없이 몰래 만든 새 계정은 막기
			h.post(func() {
				c.msg(map[string]any{"t": "err", "m": "회원가입은 게임 화면에서 자동 확인(숫자 입력)을 거쳐야 해요. 새로고침 후 다시 가입해 주세요"})
				c.kill()
			})
			return
		}
		h.post(func() {
			if err != nil {
				c.msg(map[string]any{"t": "err", "m": "저장소에 연결하지 못했어요. 잠시 후 다시 시도해 주세요"})
				c.kill()
				return
			}
			if u := h.users[uid]; u != nil { // 그 사이 다른 탭이 먼저 불러왔으면
				h.attach(c, u)
				return
			}
			u := h.userFromRaw(uid, raw, ok)
			if u.bad {
				logf("기록을 읽지 못해 접속을 막았어요 %s", uid)
				c.msg(map[string]any{"t": "err", "m": "저장 기록을 읽지 못했어요. 기록이 지워지지 않게 접속을 막았어요 · 잠시 후 다시 시도하거나 운영자에게 알려 주세요"})
				c.kill()
				return
			}
			h.users[uid] = u
			h.attach(c, u)
		})
	}()
}

func (h *Hub) attach(c *Client, u *User) {
	if old := u.client; old != nil && old != c {
		old.msg(map[string]any{"t": "kick", "m": "다른 곳에서 같은 계정으로 접속했어요"})
		old.kill()
		delete(h.clients, old)
	}
	u.client = c
	c.user, c.uid, c.pid = u, u.uid, u.pid
	c.authed = true
	h.clients[c] = true
	save := ""
	if u.hasSave {
		save = u.saveRaw
	}
	c.joinAt = time.Now()
	h.logE(c, "join", fmt.Sprintf("접속 (지금 %d명)", len(h.clients)), nil)
	c.msg(h.lockMsg(c))
	if u.hasSave && u.save != nil {
		if v, _ := u.save["admin"].(bool); v {
			u.admin = true
		}
	}
	c.msg(map[string]any{"t": "hello", "pid": u.pid, "save": save, "on": len(h.clients), "trRev": u.tradeRev})
	if u.admin {
		c.msg(map[string]any{"t": "admin", "on": true})
	}
	c.msg(h.whoMsg())
	if rz := h.razedB[u.pid]; len(rz) > 0 { // 자리를 비운 사이 전쟁으로 부서진 내 건물 → 내 화면에서도 지우기
		l := make([][3]any, 0, len(rz))
		for k := range rz {
			var bk string
			var x, y int
			if p := strings.Split(k, "|"); len(p) == 3 {
				bk = p[0]
				fmt.Sscanf(p[1], "%d", &x)
				fmt.Sscanf(p[2], "%d", &y)
				l = append(l, [3]any{bk, x, y})
			}
		}
		c.msg(map[string]any{"t": "lostBs", "l": l})
	}
	h.sendRuins(c)
	c.msg(h.worldMsg())
	h.mkOnLogin(c)
}

func (h *Hub) leave(c *Client) {
	if !h.clients[c] {
		return
	}
	delete(h.clients, c)
	if !c.joinAt.IsZero() {
		h.logE(c, "leave", fmt.Sprintf("나감 (%d분 접속)", int(time.Since(c.joinAt).Minutes())), nil)
	}
	h.onTradeLeave(c)
	for o := range h.clients {
		if o.seen[c.pid] {
			delete(o.seen, c.pid)
			o.msg(map[string]any{"t": "peers", "left": []string{c.pid}})
		}
	}
	if u := c.user; u != nil && u.client == c {
		u.client = nil
		h.flushUser(u, true)
	}
}

// ───────── 메시지 처리 ─────────
type In struct {
	T   string          `json:"t"`
	Tok string          `json:"tok"`
	P   json.RawMessage `json:"p"`
	C   string          `json:"c"`
	D   json.RawMessage `json:"d"`
	S   string          `json:"s"`
	ID  string          `json:"id"`
	K   string          `json:"k"`
	I   int             `json:"i"`
	Pw  int             `json:"pw"`
	Pub int             `json:"pub"`
	Rid any             `json:"rid"`
	N   int             `json:"n"`
	Pr  int             `json:"pr"`
	Tt  float64         `json:"tt"`
	Ok  bool            `json:"ok"`

	ph *presHead      // 미리 풀어 둔 위치 (prep)
	pf map[string]any // 미리 풀어 둔 위치 전체
	sv map[string]any // 미리 풀어 둔 저장
}

func (h *Hub) handle(c *Client, m *In) {
	if c.closed {
		return
	}
	if m.T == "auth" {
		if !c.authed && !c.authing {
			c.authing = true
			h.auth(c, m.Tok)
		}
		return
	}
	if !c.authed {
		return
	}
	if m.T == "hb" { // 연결 확인
		c.msg(map[string]any{"t": "hb"})
		return
	}
	if h.locked(c) && m.T != "ping" && m.T != "save" { // 잠겨 있으면 게임 진행 메시지는 무시 (저장만 받아요)
		return
	}
	if m.T == "admin" {
		h.onAdmin(c, m.S)
		return
	}
	if c.user.admin {
		switch m.T {
		case "chat", "drop", "tr_req", "raze", "war", "warq", "wbhit", "xgift", "wardie", "bclaim", "ign", "douse", "pdie":
			return // 테스트 계정은 다른 사람에게 영향을 주지 않아요
		}
	}
	switch m.T {
	case "pres":
		h.onPres(c, m.P, m.ph, m.pf)
	case "sub":
		h.onSub(c, m.C)
	case "save":
		if m.N == c.user.tradeRev {
			h.onSave(c, m.S, m.Rid, m.sv)
		} else {
			c.msg(map[string]any{"t": "saved", "rid": m.Rid, "stale": true})
		}
	case "pb":
		h.onPB(c, m.D)
	case "tribe":
		h.onTribe(c, m.ID, m.D)
	case "st_sub":
		h.onStoreSub(c, m.ID)
	case "st_get":
		h.withStore(m.ID, func(s *TStore) { c.reply(m.Rid, true, map[string]any{"d": s.d}) })
	case "st_set":
		h.onStoreSet(c, m.ID, m.D, m.Rid)
	case "drop":
		h.onDrop(c, m.ID, m.D, m.Rid)
	case "pick":
		h.onPick(c, m.ID, m.Rid)
	case "cave":
		h.onCave(c, m.K, m.Pub == 1)
	case "ore":
		h.onOre(c, m.K, m.I, m.Pw)
	case "mk_open", "mk_sell", "mk_list", "mk_buy", "mk_cancel", "mk_tsell", "mk_tbuy":
		h.onMarket(c, m)
	case "tr_req", "tr_ans", "tr_offer", "tr_ok", "tr_cancel":
		h.onTrade(c, m)
	case "raze":
		h.onRaze(c, m.ID, m.K, m.I, m.N)
	case "warq":
		c.msg(map[string]any{"t": "warq", "id": m.ID, "ok": h.canWarOn(m.ID)})
	case "war":
		h.onWar(c, m.ID)
	case "wbhit":
		h.onWBHit(c, m.N)
	case "wbsync":
		h.onWBSync(c, m.I, m.N)
	case "pdie":
		h.onBtyKill(c, h.clientByPid(m.ID))
	case "bclaim":
		if v := h.clientByPid(m.ID); v != nil && v.down {
			h.onBtyKill(v, c)
		}
	case "ign":
		h.onIgnite(c, m.I, m.N)
	case "douse":
		h.onDouse(c, m.I, m.N)
	case "xgift":
		h.onGift(c, m.N)
	case "chat":
		h.onChat(c, m.S)
	case "wardie":
		h.onWarDie(c, m.ID)
	case "log":
		h.onClientLog(c, m.K, m.S)
	case "mailreq":
		h.sendMail(c)
	case "agiveok":
		var ids []json.RawMessage
		if json.Unmarshal(m.D, &ids) == nil {
			h.mailAck(c, ids)
		}
	case "ping":
		c.msg(map[string]any{"t": "pong", "rid": m.Rid})
	}
}

// ───────── 위치 공유 (같은 장소 + 가까운 사람에게만) ─────────
type presHead struct {
	ID string   `json:"id"`
	X  *float64 `json:"x"`
	Y  *float64 `json:"y"`
	Pl string   `json:"pl"`
	L  int      `json:"l"`
	J  string   `json:"j"`
	Dd int      `json:"dd"`
}

func (h *Hub) onPres(c *Client, raw json.RawMessage, ph *presHead, full map[string]any) {
	if len(raw) > 6000 || ph == nil || full == nil {
		return
	}
	p := *ph
	if p.X == nil || p.Y == nil || p.ID != c.pid {
		return
	}
	if math.IsNaN(*p.X) || math.IsNaN(*p.Y) || math.Abs(*p.X) > 2e7 || math.Abs(*p.Y) > 2e7 || len(p.Pl) > 40 {
		return
	}
	now := time.Now()
	// 순간이동 감지: 같은 장소에서 말이 안 되게 멀리 움직이면 2초 동안 줍기·버리기·짓기 금지
	if c.pres != nil && c.pl == p.Pl {
		dt := now.Sub(c.lastPres).Seconds()
		if math.Hypot(*p.X-c.x, *p.Y-c.y) > 700*dt+96 {
			c.jumpAt = now
		}
	}
	c.lastPres = now
	// 채팅·부족 이름은 서버에서 한 번 더 걸러요 (새 말은 1.5초에 하나)
	if cs, ok := full["c"].(string); ok && cs != "" {
		if cs != c.lastChat {
			c.lastChat = cs
			if now.Sub(c.chatAt) < 1500*time.Millisecond {
				c.cleanC = nil
			} else {
				c.chatAt = now
				c.cleanC = cleanChat(cs)
			}
		}
		full["c"] = c.cleanC
	}
	if tb, ok := full["tb"].(string); ok {
		full["tb"] = cleanName(tb, 16, "이름없는 부족")
	}
	full["n"] = ""
	raw = json.RawMessage(mj(full))
	c.x, c.y, c.pl, c.pres = *p.X, *p.Y, p.Pl, raw
	c.lv, c.down = clampInt(p.L, 1, 200), p.Dd == 1
	if len(p.J) < 12 {
		c.job = p.J
	}
	if c.pl == "" {
		c.sx, c.sy, c.hasPos = c.x, c.y, true
	}
	if !c.presDirty {
		c.presDirty = true
		h.presQ = append(h.presQ, c)
	}
}

// 위치는 바로바로 따로 보내지 않고 presTick마다 받는 사람별로 한 묶음으로 보내요.
// (사람 수가 많아도 보내는 횟수가 N²이 아니라 N × 초당 30번으로 줄어서 서버가 밀리지 않아요. 보낸 쪽 시각 tm이 들어 있어 화면은 그대로 부드러워요)
const presTick = 33 * time.Millisecond

func (h *Hub) flushPres() {
	if len(h.presQ) == 0 {
		return
	}
	q := h.presQ
	h.presQ = nil
	type ent struct {
		pid string
		b   []byte
	}
	ents := make([]ent, 0, len(q))
	for _, c := range q {
		c.presDirty = false
		if c.closed || c.pres == nil || (c.user != nil && c.user.admin) {
			continue
		}
		e := []byte(`{"peer":`)
		e = append(e, mj(c.pid)...)
		e = append(e, `,"presence":`...)
		e = append(e, c.pres...)
		e = append(e, '}')
		ents = append(ents, ent{c.pid, e})
	}
	if len(ents) == 0 {
		return
	}
	for o := range h.clients {
		if o.closed || len(o.send) > 60 { // 전파가 막힌 폰: 위치는 건너뛰어요 (다음 위치가 또 와요)
			continue
		}
		var buf []byte
		for _, e := range ents {
			if e.pid == o.pid || !o.seen[e.pid] {
				continue
			}
			if buf == nil {
				buf = append(make([]byte, 0, 1024), `{"t":"peers","add":[`...)
			} else {
				buf = append(buf, ',')
			}
			buf = append(buf, e.b...)
		}
		if buf != nil {
			o.out(append(buf, ']', '}'))
		}
	}
}

// prep: 허브로 넘기기 전에 접속별 고루틴에서 무거운 JSON을 미리 풀어 둬요
func prep(m *In) {
	switch m.T {
	case "pres":
		if len(m.P) == 0 || len(m.P) > 6000 {
			return
		}
		var p presHead
		var full map[string]any
		if json.Unmarshal(m.P, &p) == nil && json.Unmarshal(m.P, &full) == nil {
			m.ph, m.pf = &p, full
		}
	case "save":
		if len(m.S) == 0 || len(m.S) > 600000 {
			return
		}
		var sv map[string]any
		if json.Unmarshal([]byte(m.S), &sv) == nil {
			m.sv = sv
		}
	}
}

func near(a, b *Client) bool {
	return a.pres != nil && b.pres != nil && a.pl == b.pl && math.Abs(a.x-b.x) < 1400 && math.Abs(a.y-b.y) < 1000
}

func (h *Hub) tickVis() {
	now := time.Now()
	for c := range h.clients {
		if c.closed || !c.hasPos {
			continue
		}
		// 1) 보이는 사람
		if c.subPeers {
			var add []map[string]any
			var left []string
			for o := range h.clients {
				if o == c || o.closed {
					continue
				}
				v := near(c, o) && (o.user == nil || !o.user.admin) // 관리자 테스트 계정은 남에게 안 보여요
				if v && !c.seen[o.pid] {
					c.seen[o.pid] = true
					add = append(add, map[string]any{"peer": o.pid, "presence": o.pres})
				} else if !v && c.seen[o.pid] {
					delete(c.seen, o.pid)
					left = append(left, o.pid)
				}
			}
			if add != nil || left != nil {
				c.msg(map[string]any{"t": "peers", "add": add, "left": left})
			}
		}
		// 2) 주변 청크 (5x5): 처음 한 번만 Firebase 에서 읽고, 바뀐 청크가 있을 때만 바뀐 것만 보내요
		cx, cy := chunkOf(int(math.Floor(c.sx/TS)), int(math.Floor(c.sy/TS)))
		ck := fmt.Sprintf("%d_%d", cx, cy)
		chB, chD := false, false
		area := make([]*Chunk, 0, (2*areaR+1)*(2*areaR+1))
		for dy := -areaR; dy <= areaR; dy++ {
			for dx := -areaR; dx <= areaR; dx++ {
				ch := h.chunk(cx+dx, cy+dy)
				ch.lastNeed = now
				h.ensureChunk(ch, nil)
				if !ch.loaded {
					continue
				}
				area = append(area, ch)
				if c.knownB[ch.key] != ch.vb {
					c.knownB[ch.key] = ch.vb
					chB = true
				}
				if c.areaD[ch.key] != ch.vd {
					chD = true
				}
			}
		}
		if c.lastCK != ck {
			chD = true
			// 너무 많이 쌓이면 먼 청크부터 잊어요 (그 청크 건물은 다시 오면 보내요)
			if len(c.knownB) > 121 {
				for k := range c.knownB {
					var kx, ky int
					fmt.Sscanf(k, "%d_%d", &kx, &ky)
					if abs(kx-cx) > 5 || abs(ky-cy) > 5 {
						delete(c.knownB, k)
						chB = true
					}
				}
			}
		}
		if c.pbVer != h.pbVer { // 내 건물·부족 이름이 바뀌었을 수도
			c.pbVer = h.pbVer
			if sig := string(mj(c.user.pb)); sig != c.ownSig {
				c.ownSig = sig
				chB = true
			}
		}
		if c.subs["pb"] && (chB || c.pbForce) {
			c.pbForce = false
			h.sendPB(c)
		}
		if c.pl != "" { // 건물·갱도 안은 메모리에만 있는 바닥 아이템
			chD = c.dropVer != h.dropVer || c.lastPl != c.pl
		} else if c.lastPl != "" {
			chD = true
		}
		if c.subs["drops"] && (chD || c.dropForce) {
			c.dropForce = false
			c.dropVer = h.dropVer
			c.areaD = map[string]int{}
			for _, ch := range area {
				c.areaD[ch.key] = ch.vd
			}
			h.sendDrops(c, area)
		}
		c.lastCK, c.lastPl = ck, c.pl
	}
}

// ───────── 구독 (game.js 의 DB.collection().onSnapshot) ─────────
func (h *Hub) onSub(c *Client, col string) {
	switch col {
	case "room":
		c.subPeers = true
	case "ptribes":
		c.subs[col] = true
		var ch []map[string]any
		for id, d := range h.tribes {
			ch = append(ch, map[string]any{"id": id, "type": "added", "d": d})
		}
		c.msg(map[string]any{"t": "docs", "c": "ptribes", "ch": ch})
	case "pb", "drops":
		c.subs[col] = true
		c.pbVer, c.dropVer = -1, -1
		if col == "pb" {
			c.pbForce = true
		} else {
			c.dropForce = true
		}
	}
}

// ───────── 건물 (pb) ─────────
// 유통기한 (public/game.js 의 ROT_MS, LEGACY_BORN 과 같게!)
const RotFor = 7 * 24 * time.Hour

var legacyBorn = time.Date(2026, 12, 18, 0, 0, 0, 0, time.UTC)

// 저장 형식: [k, x, y, dec, fu, 지은 시각(분)] · 부족 깃발은 안 썩어요
func rotted(k string, x, y int, a []json.RawMessage) bool {
	if isFlagK(k) {
		return false
	}
	// 예전 건물은 7일 안에서 랜덤으로 흩어요 (public/game.js 의 legacyOf 와 같게!)
	spread := uint32(int32(x)*73856093^int32(y)*19349663) % 10080
	born := legacyBorn.Add(time.Duration(spread) * time.Minute)
	var min int64
	if len(a) > 5 && json.Unmarshal(a[5], &min) == nil && min > 0 && min*60 != legacyBorn.Unix() {
		born = time.Unix(min*60, 0)
	}
	return time.Since(rotStart(born)) >= RotFor
}

// 금·토·일(한국 시간)에 지은 건물은 다음 월요일 0시부터 썩기 시작해요 (public/game.js 의 rotStart 와 같게!)
func rotStart(t time.Time) time.Time {
	k := t.In(kst)
	wd := int(k.Weekday()) // 일=0 … 토=6
	if wd == 5 || wd == 6 || wd == 0 {
		return time.Date(k.Year(), k.Month(), k.Day()+(8-wd)%7, 0, 0, 0, 0, kst)
	}
	return t
}

// 썩어 없어진 건물은 목록에서 빼요 (겹침·광산·전쟁 검사 모두)
func parseBuilds(l []json.RawMessage) []Build {
	out := make([]Build, 0, len(l))
	for _, r := range l {
		var a []json.RawMessage
		if json.Unmarshal(r, &a) != nil || len(a) < 3 {
			continue
		}
		var b Build
		if json.Unmarshal(a[0], &b.K) != nil || json.Unmarshal(a[1], &b.X) != nil || json.Unmarshal(a[2], &b.Y) != nil {
			continue
		}
		if rotted(b.K, b.X, b.Y, a) {
			continue
		}
		b.Raw = r
		out = append(out, b)
	}
	return out
}

func (h *Hub) size(k string) (int, int) {
	if s, ok := h.obsz[k]; ok {
		return s[0], s[1]
	}
	if strings.HasPrefix(k, "tb") {
		return 1, 2
	}
	return 1, 1
}

func (h *Hub) chunk(cx, cy int) *Chunk {
	k := fmt.Sprintf("%d_%d", cx, cy)
	ch := h.chunks[k]
	if ch == nil {
		ch = &Chunk{key: k, B: map[string]*PB{}, D: map[string]*Drop{}, lastNeed: time.Now()}
		h.chunks[k] = ch
	}
	return ch
}

func (h *Hub) ensureChunk(ch *Chunk, then func()) {
	if ch.loaded {
		if then != nil {
			then()
		}
		return
	}
	if then != nil {
		ch.waiters = append(ch.waiters, then)
	}
	if ch.loading {
		return
	}
	ch.loading = true
	go func() {
		raw, ok, err := h.st.Get("chunks/" + ch.key)
		h.post(func() {
			ch.loading = false
			if err != nil {
				logf("청크 %s 읽기 실패: %v", ch.key, err)
				ch.waiters = nil
				return
			}
			if ok {
				var rec struct {
					B map[string]*PB   `json:"b"`
					D map[string]*Drop `json:"d"`
				}
				if json.Unmarshal([]byte(raw), &rec) == nil {
					for k, v := range rec.B {
						if _, own := ch.B[k]; !own && v != nil {
							ch.B[k] = v
						}
					}
					for k, v := range rec.D {
						if v != nil {
							ch.D[k] = v
						}
					}
				}
			}
			// 접속 중인 주인의 최신 건물이 우선
			for _, u := range h.users {
				h.syncOwnerChunk(u, ch)
			}
			ch.loaded = true
			ch.vb++
			ch.vd++
			h.pbVer++
			h.dropVer++
			w := ch.waiters
			ch.waiters = nil
			for _, f := range w {
				f()
			}
		})
	}()
}

func (h *Hub) syncOwnerChunk(u *User, ch *Chunk) {
	var l []json.RawMessage
	for _, b := range u.builds {
		cx, cy := chunkOf(b.X, b.Y)
		if fmt.Sprintf("%d_%d", cx, cy) == ch.key {
			l = append(l, b.Raw)
		}
	}
	old := ch.B[u.pid]
	if len(l) == 0 {
		if old != nil {
			delete(ch.B, u.pid)
			ch.dirty = true
			ch.vb++
		}
		return
	}
	nb := &PB{Tb: u.pb.Tb, C: u.pb.C, L: l}
	if old == nil || string(mj(old)) != string(mj(nb)) {
		ch.B[u.pid] = nb
		ch.dirty = true
		ch.vb++
	}
}

func (h *Hub) sendPB(c *Client) {
	docs := map[string]*PB{}
	for key := range c.knownB {
		{
			ch := h.chunks[key]
			if ch == nil || !ch.loaded {
				continue
			}
			for pid, pb := range ch.B {
				if pid == c.pid {
					continue
				}
				d := docs[pid]
				if d == nil {
					d = &PB{Tb: pb.Tb, C: pb.C}
					docs[pid] = d
				}
				d.L = append(d.L, pb.L...)
			}
		}
	}
	u := c.user
	own := u.pb
	if own.L == nil {
		own.L = []json.RawMessage{}
	}
	if u.hasSave || len(own.L) > 0 {
		docs[c.pid] = &own
	}
	var ch []map[string]any
	for pid, d := range docs {
		if d.L == nil {
			d.L = []json.RawMessage{}
		}
		sig := string(mj(d))
		if c.sentPB[pid] != sig {
			typ := "modified"
			if c.sentPB[pid] == "" {
				typ = "added"
			}
			c.sentPB[pid] = sig
			ch = append(ch, map[string]any{"id": pid, "type": typ, "d": d})
		}
	}
	for pid := range c.sentPB {
		if docs[pid] == nil {
			delete(c.sentPB, pid)
			ch = append(ch, map[string]any{"id": pid, "type": "removed"})
		}
	}
	if ch != nil {
		c.msg(map[string]any{"t": "docs", "c": "pb", "ch": ch})
	}
}

// 건물 저장: 「집 유무」·겹침·개수·거리 검사
func (h *Hub) onPB(c *Client, raw json.RawMessage) {
	u := c.user
	if len(raw) > 400000 {
		return
	}
	var pb PB
	if json.Unmarshal(raw, &pb) != nil {
		return
	}
	if len(pb.Tb) > 24 {
		pb.Tb = pb.Tb[:24]
	}
	if pb.C < 0 || pb.C > 1000000 {
		pb.C = 0
	}
	nb := parseBuilds(pb.L)
	if rz := h.razedB[u.pid]; len(rz) > 0 { // 전쟁으로 없어진 건물이 예전 저장으로 되살아나지 않게
		seen := map[string]bool{}
		keep := nb[:0:0]
		for _, b := range nb {
			if k := razeKey(b.K, b.X, b.Y); rz[k] {
				seen[k] = true
				continue
			}
			keep = append(keep, b)
		}
		for k := range rz {
			if !seen[k] { // 손님 쪽에서도 지워졌으면 기록은 그만 들고 있어도 돼요
				delete(rz, k)
				h.razedDty = true
			}
		}
		if len(rz) == 0 {
			delete(h.razedB, u.pid)
		}
		nb = keep
		pb.L = make([]json.RawMessage, 0, len(nb))
		for _, b := range nb {
			pb.L = append(pb.L, b.Raw)
		}
	}
	reject := func(why string) {
		cur := u.pb
		if cur.L == nil {
			cur.L = []json.RawMessage{}
		}
		c.msg(map[string]any{"t": "pbfix", "d": cur, "m": why})
	}
	if len(nb) > MaxB {
		reject("건물 수 한도를 넘었어요")
		return
	}
	old := map[string]bool{}
	for _, b := range u.builds {
		old[fmt.Sprintf("%s@%d,%d", b.K, b.X, b.Y)] = true
	}
	var added []Build
	for _, b := range nb {
		if b.X < -30000 || b.X > 30000 || b.Y < -30000 || b.Y > 30000 || len(b.K) > 24 || b.K == "" {
			reject("이상한 건물 위치예요")
			return
		}
		if !old[fmt.Sprintf("%s@%d,%d", b.K, b.X, b.Y)] {
			added = append(added, b)
		}
	}
	// 새로 지은 건물은 내가 땅 위에서 가까이 있어야 해요
	for _, b := range added {
		if c.pl != "" && !strings.HasPrefix(b.K, "i_") {
			// 집 안 가구 꾸미기는 dec 로 들어오고 건물 자체는 그대로라 여기 안 걸려요
			reject("건물 안에서는 밖에 지을 수 없어요")
			return
		}
		if math.Hypot(float64(b.X*TS)-c.sx, float64(b.Y*TS)-c.sy) > 90*TS || time.Since(c.jumpAt) < 2*time.Second {
			reject("너무 먼 곳에는 지을 수 없어요")
			return
		}
	}
	// 필요한 청크를 다 불러온 뒤 겹침 검사
	need := map[*Chunk]bool{}
	for _, b := range append(append([]Build{}, nb...), u.builds...) {
		cx, cy := chunkOf(b.X, b.Y)
		need[h.chunk(cx, cy)] = true
	}
	for _, b := range added {
		w, hh := h.size(b.K)
		for _, p := range [][2]int{{b.X - 8, b.Y - 8}, {b.X + w, b.Y - 8}, {b.X - 8, b.Y + hh}, {b.X + w, b.Y + hh}} {
			cx, cy := chunkOf(p[0], p[1])
			need[h.chunk(cx, cy)] = true
		}
	}
	left := len(need)
	apply := func() {
		left--
		if left > 0 {
			return
		}
		for _, b := range added {
			if o := h.overlap(u.pid, b); o != "" {
				reject("다른 사람 건물과 겹쳐요")
				return
			}
		}
		u.pb = PB{Tb: pb.Tb, C: pb.C, L: make([]json.RawMessage, 0, len(nb))}
		for _, b := range nb {
			u.pb.L = append(u.pb.L, b.Raw)
		}
		u.builds = nb
		u.dirty = true
		for ch := range need {
			h.syncOwnerChunk(u, ch)
		}
		// 부족 이름/색이 바뀌었으면 내 건물이 있는 모든 청크에 반영 (위에서 이미 처리)
		h.pbVer++
	}
	for ch := range need {
		ch.lastNeed = time.Now()
		h.ensureChunk(ch, apply)
	}
}

func (h *Hub) overlap(pid string, b Build) string {
	w, hh := h.size(b.K)
	cx0, cy0 := chunkOf(b.X-8, b.Y-8)
	cx1, cy1 := chunkOf(b.X+w, b.Y+hh)
	for cy := cy0; cy <= cy1; cy++ {
		for cx := cx0; cx <= cx1; cx++ {
			ch := h.chunks[fmt.Sprintf("%d_%d", cx, cy)]
			if ch == nil {
				continue
			}
			for owner, pb := range ch.B {
				if owner == pid {
					continue
				}
				for _, o := range parseBuilds(pb.L) {
					ow, oh := h.size(o.K)
					if b.X < o.X+ow && o.X < b.X+w && b.Y < o.Y+oh && o.Y < b.Y+hh {
						return owner
					}
				}
			}
		}
	}
	return ""
}

// 광산이 진짜 있는지 (환장 폐광 또는 누군가 지은 광산 건물)
func (h *Hub) mineExists(tx, ty int, done func(bool)) {
	if tx*100000+ty == PubMine {
		done(true)
		return
	}
	cx, cy := chunkOf(tx, ty)
	ch := h.chunk(cx, cy)
	ch.lastNeed = time.Now()
	h.ensureChunk(ch, func() {
		for _, pb := range ch.B {
			for _, b := range parseBuilds(pb.L) {
				if b.K == "mine" && b.X == tx && b.Y == ty {
					done(true)
					return
				}
			}
		}
		done(false)
	})
}

// ───────── 부족 ─────────
func (h *Hub) onTribe(c *Client, id string, d json.RawMessage) {
	if id != "t"+c.pid || len(d) > 2000 || !json.Valid(d) {
		return
	}
	var t map[string]any
	if json.Unmarshal(d, &t) != nil {
		return
	}
	t["leader"] = c.pid
	delete(t, "lost")
	delete(t, "lostAt")
	var old map[string]any
	if raw, ok := h.tribes[id]; ok && json.Unmarshal(raw, &old) == nil {
		if v, ok := old["lost"]; ok && num(old["t"]) == num(t["t"]) { // 새로 세운 부족(t 가 다름)은 빼앗김 기록을 안 물려받아요
			t["lost"], t["lostAt"] = v, old["lostAt"]
		}
	}
	if n, ok := t["name"].(string); ok {
		t["name"] = cleanName(n, 16, "이름없는 부족")
	}
	if old != nil && num(old["t"]) != num(t["t"]) {
		delete(h.wars, id) // 예전 부족이 치르던 전쟁도 끝
	}
	nd := json.RawMessage(mj(t))
	typ := "modified"
	if h.tribes[id] == nil {
		typ = "added"
	}
	h.tribes[id] = nd
	h.tribeDty[id] = true
	b := mj(map[string]any{"t": "docs", "c": "ptribes", "ch": []map[string]any{{"id": id, "type": typ, "d": nd}}})
	for o := range h.clients {
		if o.subs["ptribes"] {
			o.out(b)
		}
	}
}

// ───────── 부족 창고 ─────────
var storeKeys = []string{"g", "w", "s", "cu", "fe", "ag", "au", "mi", "gem", "o_cu", "o_fe", "o_ag", "o_au", "o_mi"}

func num(v any) float64 {
	switch x := v.(type) {
	case float64:
		return x
	case json.Number:
		f, _ := x.Float64()
		return f
	}
	return 0
}

func (h *Hub) withStore(id string, f func(*TStore)) {
	if id == "" || len(id) > 24 {
		return
	}
	s := h.stores[id]
	if s == nil {
		s = &TStore{id: id, d: map[string]any{}}
		h.stores[id] = s
	}
	s.lastUse = time.Now()
	if s.loaded {
		f(s)
		return
	}
	s.waiters = append(s.waiters, func() { f(s) })
	if s.loading {
		return
	}
	s.loading = true
	go func() {
		raw, ok, err := h.st.Get("stores/" + id)
		h.post(func() {
			s.loading = false
			if err != nil {
				s.waiters = nil
				return
			}
			if ok {
				_ = json.Unmarshal([]byte(raw), &s.d)
			}
			if s.d == nil {
				s.d = map[string]any{}
			}
			s.loaded = true
			w := s.waiters
			s.waiters = nil
			for _, f := range w {
				f()
			}
		})
	}()
}

func (h *Hub) onStoreSub(c *Client, id string) {
	c.storeSub = id
	if id == "" {
		return
	}
	h.withStore(id, func(s *TStore) {
		if c.storeSub == id {
			c.msg(map[string]any{"t": "st", "id": id, "d": s.d})
		}
	})
}

func (h *Hub) onStoreSet(c *Client, id string, raw json.RawMessage, rid any) {
	var nd map[string]any
	if json.Unmarshal(raw, &nd) != nil || len(raw) > 20000 {
		c.reply(rid, false, nil)
		return
	}
	u := c.user
	h.withStore(id, func(s *TStore) {
		mine := u.pb.Tb == id
		now := float64(time.Now().UnixMilli())
		gains := map[string]float64{}
		for _, k := range storeKeys {
			d := math.Floor(num(nd[k])) - math.Floor(num(s.d[k]))
			if d > 0 {
				if !mine {
					c.reply(rid, false, map[string]any{"d": s.d, "m": "다른 부족 창고에는 넣을 수 없어요"})
					return
				}
				if u.allow[k] < d {
					c.reply(rid, false, map[string]any{"d": s.d, "m": "가방에 없는 걸 넣을 수는 없어요"})
					return
				}
			} else if d < 0 {
				gains[k] = -d
			}
		}
		if !mine {
			if num(s.d["shield"]) > now {
				c.reply(rid, false, map[string]any{"d": s.d, "m": "약탈 보호막 중이에요"})
				return
			}
			nd["shield"] = now + 4*60000 // 약탈당한 뒤 보호막 4분
		} else {
			nd["shield"] = math.Max(num(s.d["shield"]), 0) // 부족원은 보호막을 늘릴 수 없어요
		}
		for _, k := range storeKeys {
			v := math.Floor(num(nd[k]))
			if v < 0 {
				v = 0
			}
			d := v - math.Floor(num(s.d[k]))
			if d > 0 {
				u.allow[k] -= d
			}
			s.d[k] = v
		}
		s.d["shield"] = nd["shield"]
		if lg, ok := nd["log"].([]any); ok {
			if len(lg) > 12 {
				lg = lg[len(lg)-12:]
			}
			s.d["log"] = lg
		}
		for k, v := range gains {
			u.gain[k] += v
		}
		s.dirty = true
		c.reply(rid, true, nil)
		b := mj(map[string]any{"t": "st", "id": id, "d": s.d})
		for o := range h.clients {
			if o.storeSub == id {
				o.out(b)
			}
		}
	})
}

// ───────── 바닥 아이템 ─────────
func (h *Hub) dropFind(id string) (*Drop, map[string]*Drop) {
	for _, pd := range h.placeD {
		if d := pd[id]; d != nil {
			return d, pd
		}
	}
	for _, ch := range h.chunks {
		if d := ch.D[id]; d != nil {
			ch.dirty = true
			ch.vd++
			return d, ch.D
		}
	}
	return nil, nil
}

func (h *Hub) onDrop(c *Client, id string, raw json.RawMessage, rid any) {
	u := c.user
	var d Drop
	if json.Unmarshal(raw, &d) != nil || !strings.HasPrefix(id, c.pid+"_") || len(id) > 48 || d.K == "" || len(d.K) > 24 || d.N < 1 || d.N > 99999 {
		c.reply(rid, false, nil)
		return
	}
	if d.K == "pack" { // 죽어서 떨어진 배낭: 담긴 물건이 실제로 가방에서 빠졌는지 하나하나 확인
		if len(d.C) < 1 || len(d.C) > 150 {
			c.reply(rid, false, map[string]any{"m": "배낭이 비었어요"})
			return
		}
		for k, n := range d.C {
			if k == "" || len(k) > 24 || k == "pack" || n < 1 || n > 99999 || u.allow[k] < float64(n) {
				c.reply(rid, false, map[string]any{"m": "가방에 없는 물건이 있어요"})
				return
			}
		}
		for k, n := range d.C {
			u.allow[k] -= float64(n)
		}
		d.N = 1
	} else {
		d.C = nil
	}
	if d.K != "pack" && time.Since(c.jumpAt) < 2*time.Second {
		c.reply(rid, false, map[string]any{"m": "잠시 뒤에 다시 해 주세요"})
		return
	}
	if d.K != "pack" && u.allow[d.K] < float64(d.N) {
		c.reply(rid, false, map[string]any{"m": "가방에 없는 물건이에요"})
		return
	}
	if math.Hypot(d.X-c.x, d.Y-c.y) > 80 {
		d.X, d.Y = c.x, c.y+4
	}
	if d.K != "pack" {
		u.allow[d.K] -= float64(d.N)
	}
	d.By, d.At, d.pl = c.pid, float64(time.Now().UnixMilli()), c.pl
	if c.pl != "" {
		if h.placeD[c.pl] == nil {
			h.placeD[c.pl] = map[string]*Drop{}
		}
		h.placeD[c.pl][id] = &d
	} else {
		cx, cy := chunkOf(int(math.Floor(d.X/TS)), int(math.Floor(d.Y/TS)))
		ch := h.chunk(cx, cy)
		ch.D[id] = &d
		ch.dirty = true
		ch.vd++
	}
	h.dropVer++
	if d.K == "pack" {
		h.logE(c, "drop", fmt.Sprintf("배낭 떨어뜨림 (%.0f,%.0f)", d.X/TS, d.Y/TS), toF(d.C))
	} else {
		h.logE(c, "drop", fmt.Sprintf("바닥에 버림 (%.0f,%.0f)", d.X/TS, d.Y/TS), map[string]float64{d.K: float64(d.N)})
	}
	c.reply(rid, true, nil)
}

func (h *Hub) onPick(c *Client, id string, rid any) {
	d, m := h.dropFind(id)
	if d == nil || !c.sentDrops[id] {
		c.reply(rid, false, map[string]any{"m": "누가 먼저 주워갔어요!"})
		return
	}
	if d.pl != c.pl || math.Hypot(d.X-c.x, d.Y-c.y) > 70 || time.Since(c.jumpAt) < 2*time.Second {
		c.reply(rid, false, map[string]any{"m": "너무 멀어요"})
		return
	}
	if why := h.lootLimit(c, id); why != "" {
		c.reply(rid, false, map[string]any{"m": why, "keep": true})
		return
	}
	delete(m, id)
	if d.K == "pack" { // 배낭 통째로 줍기 (주인이든 남이든)
		for k, n := range d.C {
			c.user.gain[k] += float64(n)
		}
		h.dropVer++
		h.logE(c, "pick", "배낭 주움 · 주인 "+h.nameByPid(d.By), toF(d.C))
		c.reply(rid, true, map[string]any{"c": d.C, "by": d.By})
		return
	}
	c.user.gain[d.K] += float64(d.N)
	h.dropVer++
	if d.By != c.pid {
		h.logE(c, "pick", "주움 · 버린 사람 "+h.nameByPid(d.By), map[string]float64{d.K: float64(d.N)})
	} else {
		h.logE(c, "pick", "내가 버린 것 다시 주움", map[string]float64{d.K: float64(d.N)})
	}
	c.reply(rid, true, nil)
}

func (h *Hub) sendDrops(c *Client, area []*Chunk) {
	vis := map[string]*Drop{}
	if c.pl != "" {
		for id, d := range h.placeD[c.pl] {
			vis[id] = d
		}
	} else {
		for _, ch := range area {
			for id, d := range ch.D {
				vis[id] = d
			}
		}
	}
	var ch []map[string]any
	for id, d := range vis {
		if !c.sentDrops[id] {
			c.sentDrops[id] = true
			ch = append(ch, map[string]any{"id": id, "type": "added", "d": d})
		}
	}
	for id := range c.sentDrops {
		if vis[id] == nil {
			delete(c.sentDrops, id)
			ch = append(ch, map[string]any{"id": id, "type": "removed"})
		}
	}
	if ch != nil {
		c.msg(map[string]any{"t": "docs", "c": "drops", "ch": ch})
	}
}

// ───────── 무한 갱도 ─────────
func parseCaveKey(k string) (int, int, int, bool) {
	p := strings.Split(k, ",")
	if len(p) != 3 {
		return 0, 0, 0, false
	}
	a, e1 := strconv.Atoi(p[0])
	b, e2 := strconv.Atoi(p[1])
	d, e3 := strconv.Atoi(p[2])
	if e1 != nil || e2 != nil || e3 != nil || d < 1 || d > 100000 {
		return 0, 0, 0, false
	}
	return a, b, d, true
}

func (h *Hub) onCave(c *Client, key string, pub bool) {
	c.cave = ""
	if key == "" {
		return
	}
	tx, ty, dp, ok := parseCaveKey(key)
	if !ok {
		return
	}
	f := h.floors[key]
	if f == nil {
		f = &Floor{key: key, tx: tx, ty: ty, dp: dp, pub: pub && tx*100000+ty == PubMine, seed: caveSeed(int32(tx), int32(ty), int32(dp)), hp: map[int]int{}, broken: map[int]time.Time{}}
		f.tier = caveTier(tx, ty, dp, f.pub)
		h.floors[key] = f
	}
	f.lastUse = time.Now()
	send := func() {
		if !f.verified {
			c.msg(map[string]any{"t": "caveNo", "k": key})
			return
		}
		c.cave = key
		var b []int
		now := time.Now()
		for i, t := range f.broken {
			if now.Before(t) {
				b = append(b, i)
			}
		}
		sort.Ints(b)
		c.msg(map[string]any{"t": "caveSt", "k": key, "b": b})
	}
	if f.verified {
		send()
		return
	}
	h.mineExists(tx, ty, func(ok bool) { f.verified = ok; send() })
}

func (h *Hub) onOre(c *Client, key string, i, pw int) {
	f := h.floors[key]
	if f == nil || c.cave != key {
		return
	}
	now := time.Now()
	if now.Sub(c.lastOre) < 150*time.Millisecond { // 연타 매크로 방지
		return
	}
	c.lastOre = now
	f.lastUse = now
	if i < 0 || i >= caveNodes(f.dp) {
		return
	}
	if t, ok := f.broken[i]; ok && now.Before(t) {
		c.msg(map[string]any{"t": "oreB", "k": key, "i": i, "mine": 0})
		return
	}
	kd := oreKind(f.seed, i, f.tier, f.dp)
	hp, ok := f.hp[i]
	if !ok {
		hp = kd.HP
	}
	if pw < 1 {
		pw = 1
	}
	if pw > 3 { // 칼·도끼 2 + 강철 곡괭이 1
		pw = 3
	}
	hp -= pw
	if hp > 0 {
		f.hp[i] = hp
		return
	}
	delete(f.hp, i)
	f.broken[i] = now.Add(10 * time.Minute)
	loot := oreLoot(kd, f.dp)
	u := c.user
	for _, l := range loot {
		u.gain[l[0].(string)] += float64(l[1].(int))
	}
	c.msg(map[string]any{"t": "oreB", "k": key, "i": i, "mine": 1, "loot": loot})
	b := mj(map[string]any{"t": "oreB", "k": key, "i": i, "mine": 0})
	for o := range h.clients {
		if o != c && o.cave == key {
			o.out(b)
		}
	}
}

// ───────── 가방·계정 저장 (광물 검증) ─────────
func countsOf(m map[string]any) map[string]float64 {
	out := map[string]float64{}
	if r, ok := m["res"].(map[string]any); ok {
		for k, v := range r {
			out[k] += num(v)
		}
	}
	if inv, ok := m["inv"].([]any); ok {
		for _, e := range inv {
			if a, ok := e.([]any); ok && len(a) >= 2 {
				if k, ok := a[0].(string); ok {
					out[k] += num(a[1])
				}
			}
		}
	}
	// 작업대(숯가마·용광로·요리 솥 등) 칸에 올려 둔 재료와 완성품도 「가진 것」으로 셈 → 올려 두었다가 나중에 받아도 깎이지 않게
	if stn, ok := m["stn"].(map[string]any); ok {
		add := func(e any) {
			if a, ok := e.([]any); ok && len(a) >= 2 {
				if k, ok := a[0].(string); ok {
					out[k] += num(a[1])
				}
			}
		}
		for _, sv := range stn {
			if s, ok := sv.(map[string]any); ok {
				if sl, ok := s["s"].([]any); ok {
					for _, e := range sl {
						add(e)
					}
				}
				add(s["o"])
			}
		}
	}
	// 공장(벨트 위·수집 상자·출하 상자·드릴·보일러)에 있는 물건도 「가진 것」으로 셈
	if ex, ok := m["ext"].(map[string]any); ok {
		if it, ok := ex["it"].([]any); ok {
			for i, e := range it {
				if i >= 200 {
					break
				}
				if a, ok := e.([]any); ok && len(a) >= 2 {
					if k, ok := a[0].(string); ok {
						out[k] += math.Min(math.Max(num(a[1]), 0), 100000)
					}
				}
			}
		}
	}
	// 집 저장고 속 물건도 「가진 것」으로 셈 → 가방↔저장고 옮기기로 버리기 허용량이 생기지 않게
	if stash, ok := m["stash"].(map[string]any); ok {
		for _, sv := range stash {
			if s, ok := sv.(map[string]any); ok {
				if it, ok := s["it"].([]any); ok {
					for _, e := range it {
						if a, ok := e.([]any); ok && len(a) >= 2 {
							if k, ok := a[0].(string); ok {
								out[k] += num(a[1])
							}
						}
					}
				}
			}
		}
	}
	out["g"] = num(m["gold"])
	return out
}

func (h *Hub) onSave(c *Client, s string, rid any, pre map[string]any) {
	u := c.user
	if len(s) > 600000 {
		logf("저장이 너무 커요 %s (%d)", u.uid, len(s))
		c.msg(map[string]any{"t": "savefail", "rid": rid, "m": "저장 기록이 너무 커서 서버에 못 올렸어요. 운영자에게 알려 주세요"})
		return
	}
	m := pre
	if m == nil && json.Unmarshal([]byte(s), &m) != nil {
		c.msg(map[string]any{"t": "savefail", "rid": rid, "m": "저장 기록이 깨져서 서버에 못 올렸어요"})
		return
	}
	// 기록 보호: 레벨이 내려간 저장(새 캐릭터로 덮어쓰기 등)은 받지 않아요. 관리자가 레벨을 낮춘 경우만 한 번 허용
	if u.hasSave {
		if olv, nlv := num(u.save["lv"]), num(m["lv"]); olv >= 2 && nlv < olv {
			if !u.lvOK {
				logf("기록 보호: %s 레벨 %v → %v 저장을 막았어요", u.uid, olv, nlv)
				h.logE(c, "admin", fmt.Sprintf("기록 보호: 레벨 %v → %v 저장 막음", olv, nlv), nil)
				c.msg(map[string]any{"t": "kick", "m": "기록 보호: 원래보다 레벨이 낮은 기록으로 덮어쓰려 해서 막았어요. 새로고침하면 원래 기록으로 이어져요."})
				c.kill()
				return
			}
			u.lvOK = false
		}
	}
	now := time.Now()
	nc := countsOf(m)
	fix := map[string]float64{}
	fixG := false
	res, _ := m["res"].(map[string]any)
	if res == nil {
		res = map[string]any{}
		m["res"] = res
	}
	clampTo := func(k string, v float64) {
		res[k] = v
		nc[k] = v
		fix[k] = v
	}
	// 넘친 만큼 가방(res)에서만 깎아요 — 작업대·저장고·공장에 든 몫까지 res로 옮겨 적으면 복사가 돼요
	clampDown := func(k string, inc float64) {
		r := num(res[k])
		nr := math.Max(0, r-inc)
		res[k] = nr
		nc[k] -= r - nr
		fix[k] = nr
	}
	_, hadAdm := m["admin"]
	delete(m, "admin") // 관리자 표시는 서버만 붙여요
	if u.admin {
		m["admin"] = true // 관리자: 자원 검사 없이 그대로 저장
	} else if !u.hasSave {
		// 첫 저장 (예전 로컬 기록 가져오기): 광물은 적당한 선까지만
		for k := range rawKeys {
			if nc[k] > 400 {
				clampTo(k, 400)
			}
		}
		if nc["gem"] > 40 {
			clampTo("gem", 40)
		}
		if nc["g"] > 50000 {
			m["gold"] = 50000.0
			nc["g"] = 50000
			fixG = true
		}
		for k := range barKeys {
			if nc[k] > 200 {
				clampTo(k, 200)
			}
		}
	} else {
		mins := now.Sub(u.budT).Minutes()
		u.budT = now
		u.budRaw = math.Min(rawCap, u.budRaw+mins*rawPerMin)
		u.budGem = math.Min(gemCap, u.budGem+mins*gemPerMin)
		u.budBar = math.Min(barCap, u.budBar+mins*barPerMin)
		gm := goldPerMin
		if h.hasEv("gold2") || h.hasEv("hunt") || h.hasEv("exp2") {
			gm *= 2
		}
		u.budGold = math.Min(goldCap, u.budGold+mins*gm)
		if now.Sub(u.allowT) > 2*time.Minute {
			u.allow = map[string]float64{}
		}
		u.allowT = now
		rawDown := 0.0
		for k, pv := range u.counts {
			if d := pv - nc[k]; d > 0 {
				u.allow[k] += d
				if rawKeys[k] {
					rawDown += d
				}
			}
		}
		conv := math.Floor(rawDown / 2) // 원석 2개 → 주괴 1개
		keys := make([]string, 0, len(nc))
		for k := range nc {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		for _, k := range keys {
			inc := nc[k] - u.counts[k]
			if inc <= 0 || !(rawKeys[k] || barKeys[k] || k == "gem") {
				continue
			}
			take := math.Min(inc, u.gain[k])
			u.gain[k] -= take
			inc -= take
			if inc <= 0 {
				continue
			}
			var bud *float64
			switch {
			case rawKeys[k]:
				bud = &u.budRaw
			case k == "gem":
				bud = &u.budGem
			default:
				t := math.Min(inc, conv)
				conv -= t
				inc -= t
				bud = &u.budBar
			}
			t := math.Floor(math.Min(inc, *bud))
			*bud -= t
			inc -= t
			if inc > 0 {
				clampDown(k, inc)
			}
		}
		// 금화: 서버가 아는 수입(시장 판매·창고에서 꺼냄) + 사냥·퀘스트·도전 과제용 허용량까지만
		if inc := nc["g"] - u.counts["g"]; inc > 0 {
			take := math.Min(inc, u.gain["g"])
			u.gain["g"] -= take
			inc -= take
			t := math.Floor(math.Min(inc, u.budGold))
			u.budGold -= t
			inc -= t
			if inc > 0 {
				nc["g"] -= inc
				m["gold"] = nc["g"]
				fixG = true
			}
		}
		for k, v := range u.gain { // 오래된 장부 정리
			if v <= 0 {
				delete(u.gain, k)
			}
		}
	}
	raw := s
	if len(fix) > 0 || fixG || u.admin || hadAdm {
		raw = string(mj(m))
	}
	if len(fix) > 0 || fixG {
		out := map[string]any{"t": "fixres", "res": fix}
		if fixG {
			out["gold"] = nc["g"]
		}
		c.msg(out)
	}
	if u.hasSave {
		h.logDiff(c, u.counts, nc)
	}
	u.save, u.saveRaw, u.hasSave, u.counts, u.dirty = m, raw, true, nc, true
	c.msg(map[string]any{"t": "saved", "rid": rid})
}

// ───────── 느린 틱: Firebase 쓰기 묶음 · 메모리 비우기 ─────────
// 유저 기록 한 덩어리 (Firebase users/<uid>)
func recOf(u *User) string {
	pb := u.pb
	if pb.L == nil {
		pb.L = []json.RawMessage{}
	}
	return string(mj(map[string]any{"save": u.saveRaw, "pb": string(mj(pb)), "gain": u.gain, "tradeRev": u.tradeRev, "mail": u.mail, "at": time.Now().UnixMilli()}))
}

// Firebase 에 저장. 쓰기가 끝나기 전에는 메모리에서 지우지 않아요 → 바로 다시 들어와도 옛 기록을 읽지 않게.
// 실패하면 다시 메모리에 두고 다음 번에 또 저장해요.
func (h *Hub) flushUser(u *User, drop bool) {
	uid := u.uid
	if u.dirty {
		u.dirty = false
		u.flushing++
		rec := recOf(u)
		go func() {
			err := h.st.Set("users/"+uid, rec)
			h.post(func() {
				u.flushing--
				if err != nil {
					logf("유저 저장 실패 %s: %v (다시 시도해요)", uid, err)
					u.dirty = true
					if h.users[uid] == nil {
						h.users[uid] = u
					}
					return
				}
				u.lastFlush = time.Now()
				if drop && u.client == nil && !u.dirty && u.flushing == 0 && h.users[uid] == u {
					delete(h.users, uid)
				}
			})
		}()
		return
	}
	if drop && u.client == nil && u.flushing == 0 {
		delete(h.users, uid)
	}
}

func (h *Hub) tickSlow() {
	now := time.Now()
	nowMs := float64(now.UnixMilli())
	for _, u := range h.users {
		if u.dirty && (u.client == nil || now.Sub(u.lastFlush) > 30*time.Second) {
			u.lastFlush = now
			h.flushUser(u, u.client == nil)
		} else if u.client == nil && !u.dirty {
			delete(h.users, u.uid)
		}
	}
	for k, ch := range h.chunks {
		if !ch.loaded {
			if !ch.loading && now.Sub(ch.lastNeed) > time.Minute {
				delete(h.chunks, k)
			}
			continue
		}
		for id, d := range ch.D { // 40분 지난 바닥 아이템은 사라져요 (배낭은 60분)
			ttl := 40.0
			if d.K == "pack" {
				ttl = 60
			}
			if nowMs-d.At > ttl*60000 {
				delete(ch.D, id)
				ch.dirty = true
				ch.vd++
				h.dropVer++
			}
		}
		idle := now.Sub(ch.lastNeed) > 60*time.Second
		if ch.dirty && (idle || now.Sub(ch.lastFlush) > 20*time.Second) {
			ch.dirty = false
			ch.lastFlush = now
			h.saveChunk(ch) // 바뀐 청크만 Firebase 에 써요
		}
		if !ch.dirty && now.Sub(ch.lastNeed) > chunkKeep {
			delete(h.chunks, k) // 30분 동안 아무도 없으면 메모리에서 내려요
		}
	}
	if h.razedDty {
		h.razedDty = false
		v := string(mj(h.razedB))
		go func() { _ = h.st.Set("razed", v) }()
	}
	for pl, m := range h.placeD {
		for id, d := range m {
			if nowMs-d.At > 40*60000 {
				delete(m, id)
				h.dropVer++
			}
		}
		if len(m) == 0 {
			delete(h.placeD, pl)
		}
	}
	for id := range h.tribeDty {
		delete(h.tribeDty, id)
		v := string(h.tribes[id])
		go func(id string) { _ = h.st.Set("tribes/"+id, v) }(id)
	}
	for id, s := range h.stores {
		if s.dirty {
			s.dirty = false
			v := string(mj(s.d))
			go func(id string) { _ = h.st.Set("stores/"+id, v) }(id)
		} else if s.loaded && now.Sub(s.lastUse) > 5*time.Minute {
			used := false
			for c := range h.clients {
				if c.storeSub == id {
					used = true
				}
			}
			if !used {
				delete(h.stores, id)
			} else {
				s.lastUse = now
			}
		}
	}
	h.mkTick(now)
	h.tradeTick(now)
	for k, f := range h.floors {
		used := false
		for c := range h.clients {
			if c.cave == k {
				used = true
				break
			}
		}
		if used {
			f.lastUse = now
		} else if now.Sub(f.lastUse) > 10*time.Minute {
			delete(h.floors, k) // 갱도 광맥은 Firebase 에 안 남겨요 (다시 오면 새로 자라 있음)
		}
	}
}

func (h *Hub) saveChunk(ch *Chunk) {
	key := "chunks/" + ch.key
	if len(ch.B) == 0 && len(ch.D) == 0 {
		go func() { _ = h.st.Del(key) }()
		return
	}
	v := string(mj(map[string]any{"b": ch.B, "d": ch.D}))
	go func() {
		if err := h.st.Set(key, v); err != nil {
			logf("청크 저장 실패 %s: %v", key, err)
			h.post(func() { ch.dirty = true })
		}
	}()
}

// 서버 종료 직전: 남은 것 전부 저장
func (h *Hub) FlushAll(done chan struct{}) {
	h.post(func() {
		for _, u := range h.users {
			if u.dirty || u.flushing > 0 {
				if err := h.st.Set("users/"+u.uid, recOf(u)); err != nil {
					logf("종료 저장 실패 %s: %v", u.uid, err)
				}
			}
		}
		for _, ch := range h.chunks {
			if ch.loaded && ch.dirty {
				_ = h.st.Set("chunks/"+ch.key, string(mj(map[string]any{"b": ch.B, "d": ch.D})))
			}
		}
		for id := range h.tribeDty {
			_ = h.st.Set("tribes/"+id, string(h.tribes[id]))
		}
		for id, s := range h.stores {
			if s.dirty {
				_ = h.st.Set("stores/"+id, string(mj(s.d)))
			}
		}
		if h.mk.dirty {
			_ = h.st.Set("market", string(mj(h.mk)))
		}
		if h.razedDty {
			_ = h.st.Set("razed", string(mj(h.razedB)))
		}
		close(done)
	})
}

// ───────── 전쟁: 건물 부수기 · 전쟁 선포 ─────────
const RuinFor = 10 * time.Minute

func (h *Hub) sendRuins(c *Client) {
	now := time.Now()
	l := map[string]int64{}
	for k, t := range h.ruins {
		if t.After(now) {
			l[k] = t.Sub(now).Milliseconds()
		} else {
			delete(h.ruins, k)
		}
	}
	c.msg(map[string]any{"t": "ruins", "l": l})
}

// tb 부족의 k 건물이 (x,y)에 정말 있고, 때린 사람이 그 부족이 아니고 가까이 있을 때만 부서져요
func (h *Hub) onRaze(c *Client, tb, k string, x, y int) {
	if time.Since(c.razeAt) < 250*time.Millisecond || tb == "" || len(tb) > 24 || len(k) > 24 {
		return
	}
	c.razeAt = time.Now()
	if c.user.pb.Tb == tb || c.pl != "" || !h.canWarOn(tb) {
		return
	}
	if math.Hypot(float64(x*TS)-c.sx, float64(y*TS)-c.sy) > 14*TS || time.Since(c.jumpAt) < 2*time.Second {
		return
	}
	cx, cy := chunkOf(x, y)
	ch := h.chunks[fmt.Sprintf("%d_%d", cx, cy)]
	if ch == nil {
		return
	}
	owner := ""
	for pid, pb := range ch.B {
		if pb.Tb != tb {
			continue
		}
		for _, b := range parseBuilds(pb.L) {
			if b.K == k && b.X == x && b.Y == y {
				owner = pid
			}
		}
	}
	if owner == "" {
		return
	}
	key := fmt.Sprintf("%d,%d", x, y)
	if t, ok := h.ruins[key]; ok && t.After(time.Now()) {
		return
	}
	h.ruins[key] = time.Now().Add(RuinFor)
	out := mj(map[string]any{"t": "ruin", "k": key, "ms": RuinFor.Milliseconds(), "by": c.user.pid})
	for o := range h.clients {
		if o.authed {
			o.out(out)
		}
	}
	h.removeBuild(owner, k, x, y) // 전쟁으로 부서진 건물은 다시 안 세워지고 완전히 없어져요
	if isFlagK(k) {               // 부족 깃발이 부서지면 그 부족이 바로 져요
		for _, w := range h.wars {
			if time.Now().After(w.until) {
				continue
			}
			if w.B == tb {
				h.endWar(w, w.A, w.Ap, tb, "flag")
				return
			}
			if w.A == tb {
				h.endWar(w, w.B, "", tb, "flag")
				return
			}
		}
	}
	if w := h.wars[tb]; w != nil && time.Now().Before(w.until) && h.allRazed(tb) {
		h.endWar(w, w.A, w.Ap, tb, "razed")
	}
}

func (h *Hub) tribeNameOf(id string) string {
	var t map[string]any
	if raw, ok := h.tribes[id]; ok && json.Unmarshal(raw, &t) == nil {
		if n, ok := t["name"].(string); ok {
			return cleanName(n, 16, "이름없는 부족")
		}
	}
	return ""
}

// 전쟁 선포: 서버 전체에 알려요 (1분에 한 번)
// 그 부족 사람이 한 명이라도 접속해 있나
func (h *Hub) tribeOnline(tb string) bool {
	if tb == "" {
		return false
	}
	for o := range h.clients {
		if o.authed && !o.closed && o.user != nil && o.user.pb.Tb == tb {
			return true
		}
	}
	return false
}

// 이미 전쟁 중인 부족인가 (전쟁하다가 나간 사람은 접속 확인에서 빼요 → 접속을 끊어도 전쟁은 계속)
func (h *Hub) warActive(tb string) bool {
	now := time.Now()
	for _, w := range h.wars {
		if now.Before(w.until) && (w.A == tb || w.B == tb) {
			return true
		}
	}
	return false
}

// 전쟁을 걸 수 있나: 그 부족 사람이 접속해 있거나, 이미 전쟁이 시작된 상태
func (h *Hub) canWarOn(tb string) bool { return h.tribeOnline(tb) || h.warActive(tb) }

func (h *Hub) onWar(c *Client, tb string) {
	if time.Since(c.warAt) < time.Minute || tb == c.user.pb.Tb {
		return
	}
	if !h.canWarOn(tb) {
		c.msg(map[string]any{"t": "warq", "id": tb, "ok": false})
		return
	}
	tn := h.tribeNameOf(tb)
	if tn == "" {
		return
	}
	c.warAt = time.Now()
	if w := h.wars[tb]; w == nil || time.Now().After(w.until) {
		h.wars[tb] = &War{A: c.user.pb.Tb, Ap: c.pid, B: tb, until: time.Now().Add(WarFor), dieAt: map[string]time.Time{}}
		h.loadTribeArea(tb)
	}
	an := h.tribeNameOf(c.user.pb.Tb)
	if an == "" {
		an = "떠돌이 무리"
	}
	out := mj(map[string]any{"t": "war", "a": an, "ab": c.user.pb.Tb, "b": tn, "bb": tb, "x": int(c.sx), "y": int(c.sy)})
	for o := range h.clients {
		if o.authed {
			o.out(out)
		}
	}
}

// ───────── 전쟁 승패 ─────────
// 전쟁 중 상대에게 5번 쓰러지거나, 공격받은 부족의 건물이 전부 부서지면 져요.
// 이긴 부족이 진 부족 땅을 전부 가져가요 (진 부족 문서에 lost = 이긴 부족).
const WarFor = 2 * time.Hour // 오래 가는 전쟁 (참호 파고 식량 모으며)
const WarDeaths = 5

type War struct {
	A, Ap, B string // 공격 부족(없으면 ""), 공격한 사람 pid, 공격받은 부족
	dA, dB   int    // 공격 쪽·방어 쪽이 상대에게 쓰러진 횟수
	until    time.Time
	dieAt    map[string]time.Time
}

func (h *Hub) tribeDoc(id string) map[string]any {
	var t map[string]any
	if raw, ok := h.tribes[id]; ok && json.Unmarshal(raw, &t) == nil {
		return t
	}
	return nil
}

func (h *Hub) loadTribeArea(tb string) {
	t := h.tribeDoc(tb)
	if t == nil {
		return
	}
	cx, cy := chunkOf(int(num(t["cx"])), int(num(t["cy"])))
	for y := cy - 2; y <= cy+2; y++ {
		for x := cx - 2; x <= cx+2; x++ {
			ch := h.chunk(x, y)
			ch.lastNeed = time.Now()
			h.ensureChunk(ch, nil)
		}
	}
}

func isFlatK(k string) bool { return k == "road" || k == "plot" }

// 불러온 청크에 있는 그 부족 건물(바닥 장식 빼고)이 하나 이상 있고, 전부 부서졌나?
func (h *Hub) allRazed(tb string) bool {
	now := time.Now()
	n := 0
	for _, ch := range h.chunks {
		for _, pb := range ch.B {
			if pb.Tb != tb {
				continue
			}
			for _, b := range parseBuilds(pb.L) {
				if isFlatK(b.K) || strings.HasPrefix(b.K, "i_") {
					continue
				}
				n++
				if t, ok := h.ruins[fmt.Sprintf("%d,%d", b.X, b.Y)]; !ok || !t.After(now) {
					return false
				}
			}
		}
	}
	return true // 남은 건물이 없거나 남은 게 전부 막 무너지는 중
}

func (h *Hub) clientByPid(pid string) *Client {
	for o := range h.clients {
		if o.authed && o.pid == pid {
			return o
		}
	}
	return nil
}

// 쓰러진 사람이 「누구에게 쓰러졌다」고 알려요 (자기 손해만 되는 신고라 믿어도 돼요)
func (h *Hub) onWarDie(c *Client, killer string) {
	if killer == "" || killer == c.pid || time.Since(c.razeAt) < 0 {
		return
	}
	k := h.clientByPid(killer)
	if k == nil {
		return
	}
	h.logE(c, "pvp", nameOf(k.user)+"에게 쓰러짐", nil)
	vt, kt := c.user.pb.Tb, k.user.pb.Tb
	for _, w := range h.wars {
		if time.Now().After(w.until) {
			continue
		}
		side := 0
		if vt != "" && vt == w.B && ((w.A != "" && kt == w.A) || killer == w.Ap) {
			side = 2 // 방어 쪽이 쓰러짐
		} else if (vt != "" && vt == w.A || c.pid == w.Ap) && kt == w.B {
			side = 1 // 공격 쪽이 쓰러짐
		}
		if side == 0 || time.Since(w.dieAt[c.pid]) < 3*time.Second {
			continue
		}
		w.dieAt[c.pid] = time.Now()
		if side == 2 {
			w.dB++
		} else {
			w.dA++
		}
		st := mj(map[string]any{"t": "warst", "a": h.tribeNameOf(w.A), "b": h.tribeNameOf(w.B), "ab": w.A, "bb": w.B, "da": w.dA, "db": w.dB, "need": WarDeaths})
		for o := range h.clients {
			if o.authed {
				o.out(st)
			}
		}
		if w.dB >= WarDeaths {
			h.endWar(w, w.A, w.Ap, w.B, "kills")
		} else if w.dA >= WarDeaths {
			h.endWar(w, w.B, "", w.A, "defend")
		}
		return
	}
}

func (h *Hub) setTribeField(id string, f func(t map[string]any)) {
	t := h.tribeDoc(id)
	if t == nil {
		return
	}
	f(t)
	nd := json.RawMessage(mj(t))
	h.tribes[id] = nd
	h.tribeDty[id] = true
	b := mj(map[string]any{"t": "docs", "c": "ptribes", "ch": []map[string]any{{"id": id, "type": "modified", "d": nd}}})
	for o := range h.clients {
		if o.subs["ptribes"] {
			o.out(b)
		}
	}
}

func (h *Hub) endWar(w *War, win, winPid, lose, why string) {
	delete(h.wars, w.B)
	wn, ln := h.tribeNameOf(win), h.tribeNameOf(lose)
	if wn == "" {
		wn = "떠돌이 무리"
	}
	if win != "" && lose != "" {
		h.setTribeField(lose, func(t map[string]any) { t["lost"] = win; t["lostAt"] = time.Now().UnixMilli() })
		if t := h.tribeDoc(win); t != nil && t["lost"] == lose { // 빼앗겼던 땅을 되찾음
			h.setTribeField(win, func(t map[string]any) { delete(t, "lost"); delete(t, "lostAt") })
		}
	}
	logf("전쟁 끝: %s 승리, %s 패배 (%s)", wn, ln, why)
	out := mj(map[string]any{"t": "warend", "w": wn, "wb": win, "wp": winPid, "l": ln, "lb": lose, "why": why})
	for o := range h.clients {
		if o.authed {
			o.out(out)
		}
	}
}

// ───────── 전체 채팅 (멀리 있어도 다 보여요) ─────────
func (h *Hub) onChat(c *Client, s string) {
	if s == "" || len(s) > 400 {
		return
	}
	if time.Since(c.chatAt) < time.Second {
		c.msg(map[string]any{"t": "chatno"})
		return
	}
	c.chatAt = time.Now()
	cs := cleanChat(s)
	if cs == "" {
		return
	}
	h.logE(c, "chat", cs, nil)
	tb := h.tribeNameOf(c.user.pb.Tb)
	room := c.pl != "" && strings.HasPrefix(c.pl, "b:") // 건물 안 방이면 그 방 사람끼리만
	out := mj(map[string]any{"t": "chat", "id": c.pid, "tb": tb, "s": cs, "room": room})
	for o := range h.clients {
		if o.authed && (!room || o.pl == c.pl) {
			o.out(out)
		}
	}
}

// 모두에게 보내기 (한 번만 직렬화)
func (h *Hub) bcast(m map[string]any) {
	b := mj(m)
	for c := range h.clients {
		c.out(b)
	}
}

// 접속자 목록: 닉네임은 비공개라 채팅과 똑같이 「부족 이름」만 (부족 없으면 떠돌이)
func (h *Hub) whoMsg() map[string]any {
	cnt := map[string]int{}
	names := map[string][]string{}
	n := 0
	for c := range h.clients {
		if !c.authed || c.user == nil || c.user.admin {
			continue
		}
		n++
		tb := h.tribeNameOf(c.user.pb.Tb)
		if tb == "" {
			tb = "떠돌이"
		}
		cnt[tb]++
		if nm := nameOf(c.user); nm != "" && len(names[tb]) < 20 {
			names[tb] = append(names[tb], nm)
		}
	}
	who := make([][3]any, 0, len(cnt))
	for k, v := range cnt {
		l := names[k]
		sort.Strings(l)
		who = append(who, [3]any{k, v, l})
	}
	sort.Slice(who, func(i, j int) bool {
		if who[i][1].(int) != who[j][1].(int) {
			return who[i][1].(int) > who[j][1].(int)
		}
		return who[i][0].(string) < who[j][0].(string)
	})
	if len(who) > 40 {
		who = who[:40]
	}
	return map[string]any{"t": "cnt", "n": n, "who": who}
}

func abs(a int) int {
	if a < 0 {
		return -a
	}
	return a
}

func razeKey(k string, x, y int) string { return fmt.Sprintf("%s|%d|%d", k, x, y) }

// 전쟁으로 부서진 건물을 주인 건물 목록·청크에서 완전히 지워요 (주인이 접속 중이 아니어도)
func (h *Hub) removeBuild(pid, k string, x, y int) {
	cut := func(l []json.RawMessage) ([]json.RawMessage, bool) {
		out := make([]json.RawMessage, 0, len(l))
		hit := false
		for _, r := range l {
			if bs := parseBuilds([]json.RawMessage{r}); len(bs) == 1 && bs[0].K == k && bs[0].X == x && bs[0].Y == y && !hit {
				hit = true
				continue
			}
			out = append(out, r)
		}
		return out, hit
	}
	cx, cy := chunkOf(x, y)
	if ch := h.chunks[fmt.Sprintf("%d_%d", cx, cy)]; ch != nil {
		if pb := ch.B[pid]; pb != nil {
			if l, hit := cut(pb.L); hit {
				if len(l) == 0 {
					delete(ch.B, pid)
				} else {
					ch.B[pid] = &PB{Tb: pb.Tb, C: pb.C, L: l}
				}
				ch.dirty = true
				ch.vb++
			}
		}
	}
	if h.razedB[pid] == nil {
		h.razedB[pid] = map[string]bool{}
	}
	h.razedB[pid][razeKey(k, x, y)] = true
	h.razedDty = true
	for _, u := range h.users {
		if u.pid != pid {
			continue
		}
		if l, hit := cut(u.pb.L); hit {
			u.pb.L = l
			u.builds = parseBuilds(l)
			u.dirty = true
			h.pbVer++
		}
		if u.client != nil {
			u.client.msg(map[string]any{"t": "lostB", "k": k, "x": x, "y": y})
		}
	}
}

// 접속할 때: 자리를 비운 사이 부서진 건물은 빼고 불러와요
func (h *Hub) dropRazed(u *User) {
	rz := h.razedB[u.pid]
	if len(rz) == 0 {
		return
	}
	l := make([]json.RawMessage, 0, len(u.pb.L))
	for _, r := range u.pb.L {
		if bs := parseBuilds([]json.RawMessage{r}); len(bs) == 1 && rz[razeKey(bs[0].K, bs[0].X, bs[0].Y)] {
			continue
		}
		l = append(l, r)
	}
	if len(l) != len(u.pb.L) {
		u.pb.L = l
		u.builds = parseBuilds(l)
		u.dirty = true
	}
}

// 부족 깃발: tb0~tb6 (부족을 세울 때 하나 꽂혀요)
func isFlagK(k string) bool {
	return len(k) == 3 && strings.HasPrefix(k, "tb") && k[2] >= '0' && k[2] <= '9'
}

// 관리자 테스트 계정 켜기: 채팅창에 「/admin 관리자키」 (Render 의 ADMIN_KEY 와 같아야 해요)
func (h *Hub) onAdmin(c *Client, key string) {
	u := c.user
	if key == "off" {
		u.admin = false
		c.msg(map[string]any{"t": "admin", "on": false})
		return
	}
	want := os.Getenv("ADMIN_KEY")
	if want == "" || u.adminTry >= 5 || subtle.ConstantTimeCompare([]byte(key), []byte(want)) != 1 {
		u.adminTry++
		logf("관리자 키 틀림 %s (%d번째)", u.uid, u.adminTry)
		c.msg(map[string]any{"t": "admin", "on": false, "err": "관리자 키가 맞지 않아요"})
		return
	}
	u.admin = true
	logf("관리자 테스트 계정 켜짐 %s", u.uid)
	c.msg(map[string]any{"t": "admin", "on": true})
}
