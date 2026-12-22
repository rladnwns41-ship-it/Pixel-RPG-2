package main

// 월드: 자연재해 · 암상인 · 현상범 · 밤 월드 보스 · 관리자 이벤트 · 불 지르기
// 시간표와 추첨은 전부 서버가 정하고, 손님(game.js)은 "world" 메시지를 받아서 그리기만 해요.

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"math/rand"
	"net/http"
	"sort"
	"strconv"
	"strings"
	"time"
)

type WEv struct {
	ID    int64  `json:"id"`
	K     string `json:"k"`
	Ti    string `json:"ti"`
	Msg   string `json:"msg"`
	Until int64  `json:"until"` // ms
}

type WDis struct {
	K     string `json:"k"`
	From  int64  `json:"from"`
	Until int64  `json:"until"`
	Seed  int32  `json:"seed"`
}

type WMer struct {
	X     int   `json:"x"`
	Y     int   `json:"y"`
	Until int64 `json:"until"`
	ID    int64 `json:"id"`
}

type WBty struct {
	Pid   string `json:"pid"`
	Tb    string `json:"tb"`
	Lv    int    `json:"lv"`
	J     string `json:"j"`
	From  int64  `json:"from"`
	Until int64  `json:"until"`
	X     int    `json:"x"`
	Y     int    `json:"y"`
	offAt time.Time
}

type World struct {
	ev       []WEv
	dis      *WDis
	mer      *WMer
	bty      *WBty
	disSlot  int64
	merSlot  int64
	btyDay   string
	btyHist  []string
	xg       int // 크리스마스 트리에 바친 선물 수
	xgDone   int
	fires    map[string]*WFire
	singed   map[string]time.Time
	lootN    map[string]int // "보스id|pid" → 주운 개수
	lastBty  time.Time
	savedSig string
}

type WFire struct {
	x, y  int
	until time.Time
	burnt bool
	by    string
}

// 실제로 사람이 설 수 있는 땅인지 game.js 지형 함수로 미리 확인해 둔 자리
var bossSpots = [][2]int{{160, 67}, {161, -50}, {70, -72}, {177, 24}, {200, 66}, {33, -38}, {174, 106}, {224, -5}, {24, 90}, {118, -48}}
var merSpots = [][2]int{{135, 67}, {123, 110}, {225, -20}, {74, 128}, {36, -36}, {249, 124}, {24, 95}, {19, 27}, {221, 37}, {77, -22}, {44, 70}, {159, -4}, {54, 25}, {25, -100}, {164, 103}, {25, 143}, {129, -54}, {200, 67}, {96, 1}, {169, -106}, {68, -86}, {214, 6}, {222, 131}, {143, -21}, {149, -116}, {191, -65}}

func nowMs() int64 { return time.Now().UnixMilli() }

func newWorld(h *Hub) World {
	w := World{fires: map[string]*WFire{}, singed: map[string]time.Time{}, lootN: map[string]int{}, disSlot: nowMs() / 1800000, merSlot: nowMs() / 600000}
	if raw, ok, err := h.st.Get("world"); err == nil && ok {
		var s struct {
			Ev   []WEv    `json:"ev"`
			Day  string   `json:"day"`
			Hist []string `json:"hist"`
			Xg   int      `json:"xg"`
			XgD  int      `json:"xgd"`
		}
		if json.Unmarshal([]byte(raw), &s) == nil {
			w.ev, w.btyDay, w.btyHist, w.xg, w.xgDone = s.Ev, s.Day, s.Hist, s.Xg, s.XgD
		}
	}
	return w
}

func (h *Hub) saveWorld() {
	w := &h.w
	v := string(mj(map[string]any{"ev": w.ev, "day": w.btyDay, "hist": w.btyHist, "xg": w.xg, "xgd": w.xgDone}))
	if v == w.savedSig {
		return
	}
	w.savedSig = v
	go func() { _ = h.st.Set("world", v) }()
}

func (h *Hub) worldMsg() map[string]any {
	w := &h.w
	m := map[string]any{"t": "world", "now": nowMs(), "ev": w.ev, "xg": w.xg, "xgoal": xgGoal(w.xgDone), "rules": h.rulesCopy()}
	if w.dis != nil {
		m["dis"] = w.dis
	}
	if w.mer != nil {
		m["mer"] = w.mer
	}
	if w.bty != nil {
		m["bty"] = w.bty
	}
	if h.wb.On {
		m["boss"] = h.wbMsg()
	}
	return m
}

func (h *Hub) toAuthed(v any) {
	b := mj(v)
	for c := range h.clients {
		if c.authed {
			c.out(b)
		}
	}
}

func (h *Hub) worldCast() { h.toAuthed(h.worldMsg()) }

func (h *Hub) hasEv(k string) bool {
	n := nowMs()
	for _, e := range h.w.ev {
		if e.K == k && e.Until > n {
			return true
		}
	}
	return false
}

// ───── 0.25초마다 ─────
func (h *Hub) tickWorld() {
	w := &h.w
	n := nowMs()
	ch := false
	// 이벤트 끝
	keep := w.ev[:0:0]
	for _, e := range w.ev {
		if e.Until > n {
			keep = append(keep, e)
		} else {
			ch = true
		}
	}
	w.ev = keep
	on := len(h.clients)
	// 자연재해: 30분마다 1/5 확률, 1분 전에 경보, 5분 동안
	if s := n / 1800000; s != w.disSlot {
		w.disSlot = s
		if on > 0 && w.dis == nil && h.ruleOn("dis") && rand.Intn(5) == 0 {
			h.startDis("", 5)
		}
	}
	if w.dis != nil && n > w.dis.Until {
		w.dis = nil
		ch = true
	}
	// 암상인: 10분마다 새 자리, 7분 동안
	if s := n / 600000; s != w.merSlot {
		w.merSlot = s
		if on > 0 && h.ruleOn("merchant") {
			h.startMer(7)
		}
	}
	if w.mer != nil && n > w.mer.Until {
		w.mer = nil
		ch = true
	}
	h.tickBounty()
	h.tickBoss()
	for k, f := range w.fires {
		if !f.burnt && time.Until(f.until) < 8*time.Second { // 12초 동안 안 끄면 그을려요
			f.burnt = true
			h.singe(f)
		}
		if time.Now().After(f.until) {
			delete(w.fires, k)
		}
	}
	if ch {
		h.worldCast()
		h.saveWorld()
	}
}

var disKinds = []string{"snow", "storm", "lava", "meteor"}

func (h *Hub) startDis(k string, min int) {
	ok := false
	for _, d := range disKinds {
		ok = ok || d == k
	}
	if !ok {
		k = disKinds[rand.Intn(len(disKinds))]
	}
	n := nowMs()
	h.w.dis = &WDis{K: k, From: n + 60000, Until: n + 60000 + int64(min)*60000, Seed: rand.Int31()}
	logf("자연재해 예고: %s", k)
	h.worldCast()
}

func (h *Hub) startMer(min int) {
	p := merSpots[rand.Intn(len(merSpots))]
	h.w.mer = &WMer{X: p[0], Y: p[1], Until: nowMs() + int64(min)*60000, ID: nowMs()}
	h.worldCast()
}

// ───── 현상범: 하루 한 번 (한국 시간 저녁 7시 이후, 2명 이상 접속했을 때) ─────
func (h *Hub) tickBounty() {
	w := &h.w
	if w.bty != nil {
		b := w.bty
		c := h.clientByPid(b.Pid)
		if c == nil {
			if b.offAt.IsZero() {
				b.offAt = time.Now()
			} else if time.Since(b.offAt) > 60*time.Second {
				w.bty = nil
				h.toAuthed(map[string]any{"t": "btyend", "why": "left", "tb": b.Tb})
				h.worldCast()
			}
			return
		}
		b.offAt = time.Time{}
		if nowMs() > b.Until {
			w.bty = nil
			h.payTo(b.Pid, 3000+b.Lv*60, []any{"gem", 5}, "현상범 생존 보상!")
			h.payTo(b.Pid, 0, []any{"dcore", 3, nowMs()}, "현상범 생존 보상 · 재해의 핵 3개")
			h.toAuthed(map[string]any{"t": "btyend", "why": "alive", "tb": b.Tb, "pid": b.Pid})
			h.worldCast()
			return
		}
		if time.Since(w.lastBty) > 20*time.Second { // 20초마다 대략적인 위치 공개
			w.lastBty = time.Now()
			b.X, b.Y = int(c.sx/TS)+rand.Intn(13)-6, int(c.sy/TS)+rand.Intn(13)-6
			h.worldCast()
		}
		return
	}
	k := time.Now().In(kst)
	if h.ruleOn("bounty") && k.Hour() >= 19 && k.Hour() < 23 && w.btyDay != k.Format("2006-01-02") && time.Since(w.lastBty) > 30*time.Second {
		w.lastBty = time.Now()
		if h.startBounty(15) {
			w.btyDay = k.Format("2006-01-02")
			h.saveWorld()
		}
	}
}

func (h *Hub) startBounty(min int) bool {
	w := &h.w
	if w.bty != nil {
		return false
	}
	var cs []*Client
	for c := range h.clients {
		if c.authed && c.hasPos && c.lv >= 5 {
			cs = append(cs, c)
		}
	}
	if len(cs) < 2 {
		return false
	}
	sort.Slice(cs, func(i, j int) bool { return cs[i].pid < cs[j].pid })
	wt := make([]float64, len(cs))
	sum := 0.0
	for i, c := range cs { // 레벨이 높을수록 잘 걸리지만, 최근에 걸린 사람은 거의 안 걸려요
		wt[i] = math.Pow(float64(c.lv), 1.4)
		for _, p := range w.btyHist {
			if p == c.pid {
				wt[i] *= .12
				break
			}
		}
		sum += wt[i]
	}
	r := rand.Float64() * sum
	win := len(cs) - 1
	for i := range cs {
		if r -= wt[i]; r < 0 {
			win = i
			break
		}
	}
	c := cs[win]
	name := func(c *Client) string {
		if n := h.tribeNameOf(c.user.pb.Tb); n != "" {
			return n
		}
		return "떠돌이"
	}
	var cand []map[string]any
	for _, x := range cs {
		cand = append(cand, map[string]any{"tb": name(x), "lv": x.lv, "j": x.job})
	}
	w.btyHist = append(w.btyHist, c.pid)
	if len(w.btyHist) > 5 {
		w.btyHist = w.btyHist[len(w.btyHist)-5:]
	}
	n := nowMs()
	w.bty = &WBty{Pid: c.pid, Tb: name(c), Lv: c.lv, J: c.job, From: n + 9000, Until: n + 9000 + int64(min)*60000, X: int(c.sx / TS), Y: int(c.sy / TS)}
	w.lastBty = time.Now()
	h.toAuthed(map[string]any{"t": "btyroll", "cand": cand, "win": win, "pid": c.pid, "min": min})
	h.worldCast()
	h.saveWorld()
	return true
}

// 현상범이 쓰러졌다: 쓰러진 본인 신고, 또는 잡은 사람 신고(서버가 아는 「쓰러짐」 상태와 거리로 확인)
func (h *Hub) onBtyKill(victim, killer *Client) {
	b := h.w.bty
	if b == nil || victim == nil || killer == nil || victim == killer || victim.pid != b.Pid || nowMs() < b.From {
		return
	}
	if math.Hypot(victim.x-killer.x, victim.y-killer.y) > 1400 || victim.pl != killer.pl {
		return
	}
	h.logE(killer, "bounty", "현상범 "+nameOf(victim.user)+" 처치", nil)
	h.w.bty = nil
	h.payTo(killer.pid, 2500+b.Lv*50, []any{"gem", 4}, "현상범을 잡았다! 현상금")
	wp := []string{"c_void", "c_frost", "c_star", "c_flame"}[rand.Intn(4)]
	h.payTo(killer.pid, 0, []any{wp, 1, nowMs()}, "현상범 전리품: 암흑 무기를 얻었어요!")
	kn := h.tribeNameOf(killer.user.pb.Tb)
	if kn == "" {
		kn = "떠돌이"
	}
	h.toAuthed(map[string]any{"t": "btyend", "why": "killed", "tb": b.Tb, "by": kn, "pid": b.Pid, "kp": killer.pid})
	h.worldCast()
}

// ───── 월드 보스: 밤(게임 시간)에만, 정해진 자리에, 아침까지 ─────
type WorldBoss struct {
	On       bool
	Kind     int
	X, Y     int
	Seed     int32
	Hp, Max  float64
	T0, End  int64 // ms
	Night    int64
	Contrib  map[string]float64
	dirty    bool
	lastSend time.Time
	cyc      int // 지금 몇 번째 패턴인지
	part     int
	need     int
	ended    bool
	sync     [4]map[string]bool
	stun     int64
}

const wbCycle = 12000 // 패턴 하나 12초 (game.js WBCYC 와 같게!)

var kst = time.FixedZone("KST", 9*3600)

func gameDay() (int64, float64) { // 하루 20분 (game.js dayT 와 같게!)
	s := nowMs()
	return s / 1200000, float64(s%1200000) / 1200000
}

// 패턴 종류: 짝수 = 피하기(0 강타, 3 고리) · 홀수 = 협동(1 박자 맞추기, 2 기둥 지키기)
func wbKind(seed int32, i int) int {
	r := ih(seed, int32(i), 7)
	if i%2 == 0 {
		if r < .5 {
			return 0
		}
		return 3
	}
	if r < .5 {
		return 1
	}
	return 2
}

func (h *Hub) wbMsg() map[string]any {
	w := &h.wb
	return map[string]any{"t": "wb", "on": w.On, "k": w.Kind, "x": w.X, "y": w.Y, "seed": w.Seed, "t0": w.T0, "end": w.End, "now": nowMs(), "hp": math.Round(w.Hp), "max": math.Round(w.Max), "stun": w.stun, "cyc": w.cyc, "part": w.part, "need": w.need}
}

func (h *Hub) startBoss(end int64) {
	hp := 50000.0 // 고정 체력 5만
	night, _ := gameDay()
	p := bossSpots[rand.Intn(len(bossSpots))]
	h.wb = WorldBoss{On: true, Kind: rand.Intn(6), X: p[0], Y: p[1], Seed: rand.Int31(), Hp: hp, Max: hp, T0: nowMs() + 10000, End: end, Night: night, Contrib: map[string]float64{}, cyc: -1}
	h.w.lootN = map[string]int{}
	logf("월드 보스 등장 (%d,%d) 체력 %.0f", p[0], p[1], hp)
	h.worldCast()
}

func (h *Hub) wbNear() []*Client {
	var l []*Client
	for c := range h.clients {
		if c.authed && c.pl == "" && !c.down && math.Hypot(c.x-float64(h.wb.X*TS), c.y-float64(h.wb.Y*TS)) < 420 {
			l = append(l, c)
		}
	}
	return l
}

func (h *Hub) tickBoss() {
	w := &h.wb
	night, t := gameDay()
	if !w.On {
		if t >= .63 && t < .70 && w.Night != night && len(h.clients) > 0 && h.ruleOn("boss") {
			h.startBoss((night*1200 + 1170) * 1000) // 아침 되기 직전까지
		}
		return
	}
	n := nowMs()
	if n > w.End {
		w.On = false
		h.worldCast()
		h.toAuthed(map[string]any{"t": "wbend", "win": false})
		return
	}
	if n >= w.T0 {
		cyc, ph := int((n-w.T0)/wbCycle), (n-w.T0)%wbCycle
		if cyc != w.cyc {
			w.cyc, w.ended = cyc, false
			w.part = len(h.wbNear())
			w.need = 1 // 적게 있으면 혼자서도 박자 성공 가능
			if w.part >= 3 {
				w.need = 2
			}
			if w.part >= 7 {
				w.need = int(math.Ceil(float64(w.part) * .3))
			}
			for i := range w.sync {
				w.sync[i] = map[string]bool{}
			}
			w.dirty = true
		}
		k := wbKind(w.Seed, cyc)
		if !w.ended && k == 2 && ph >= 7000 {
			w.ended = true
			h.wbResult(h.pillarsHeld())
		}
		if !w.ended && k == 1 && ph >= 8300 {
			w.ended = true
			good := 0
			for _, s := range w.sync {
				if len(s) >= w.need {
					good++
				}
			}
			h.wbResult(good >= 2)
		}
	}
	if w.dirty && time.Since(w.lastSend) > 200*time.Millisecond {
		w.dirty, w.lastSend = false, time.Now()
		h.toAuthed(h.wbMsg())
	}
}

// 기둥 자리 (game.js wbPillars 와 같게!)
func wbPillars(seed int32, cyc, part int) [][2]float64 {
	n := part
	if n < 1 {
		n = 1
	}
	if n > 3 {
		n = 3
	}
	a0 := ih(seed, int32(cyc), 9) * 2 * math.Pi
	var out [][2]float64
	for i := 0; i < n; i++ {
		a := a0 + float64(i)/float64(n)*2*math.Pi
		out = append(out, [2]float64{math.Cos(a) * 120, math.Sin(a)*80 + 20})
	}
	return out
}

func (h *Hub) pillarsHeld() bool {
	w := &h.wb
	used := map[string]bool{}
	for _, p := range wbPillars(w.Seed, w.cyc, w.part) {
		ok := false
		for _, c := range h.wbNear() {
			if !used[c.pid] && math.Hypot(c.x-float64(w.X*TS)-p[0], c.y-float64(w.Y*TS)-p[1]) < 46 {
				used[c.pid], ok = true, true
				break
			}
		}
		if !ok {
			return false
		}
	}
	return true
}

func (h *Hub) wbResult(ok bool) {
	w := &h.wb
	if ok {
		w.stun = nowMs() + 9000
	}
	h.toAuthed(map[string]any{"t": "wbres", "ok": ok, "cyc": w.cyc, "stun": w.stun})
	w.dirty = true
}

func (h *Hub) onWBSync(c *Client, cyc, beat int) {
	w := &h.wb
	if !w.On || cyc != w.cyc || beat < 0 || beat > 3 || w.sync[beat] == nil || wbKind(w.Seed, cyc) != 1 {
		return
	}
	ph := (nowMs() - w.T0) % wbCycle
	if math.Abs(float64(ph)-float64(4000+beat*1000)) > 1200 || math.Hypot(c.x-float64(w.X*TS), c.y-float64(w.Y*TS)) > 420 {
		return
	}
	w.sync[beat][c.pid] = true
	h.toAuthed(map[string]any{"t": "wbs", "b": beat, "n": len(w.sync[beat]), "need": w.need})
}

func (h *Hub) onWBHit(c *Client, d int) {
	w := &h.wb
	if !w.On || d <= 0 || c.pl != "" || c.down || math.Hypot(c.x-float64(w.X*TS), c.y-float64(w.Y*TS)) > 500 {
		return
	}
	if time.Since(c.wbAt) > time.Second { // 1초에 12번까지만 (부정 방지)
		c.wbAt, c.wbN = time.Now(), 0
	}
	c.wbN++
	lim := int((8+float64(c.lv)*3.2)*22) + 60 // 레벨에 맞는 최대 피해
	if c.wbN > 12 {
		return
	}
	if d > lim {
		d = lim
	}
	dd := float64(d) * .6
	if nowMs() < w.stun {
		dd = float64(d) * 3
	}
	w.Hp -= dd
	w.Contrib[c.pid] += dd
	w.dirty = true
	if w.Hp <= 0 {
		h.bossDead()
	}
}

func (h *Hub) bossDead() {
	w := &h.wb
	w.On, w.Hp = false, 0
	type kv struct {
		pid string
		d   float64
	}
	var top []kv
	for p, d := range w.Contrib {
		top = append(top, kv{p, d})
	}
	sort.Slice(top, func(i, j int) bool { return top[i].d > top[j].d })
	// 전리품은 바닥에 떨어뜨리지 않고 기여도(준 피해) 순서대로 바로 가방에 넣어줘요
	var all, tot float64
	for _, t := range top {
		all += t.d
	}
	var who []kv
	for _, t := range top {
		if all > 0 && t.d/all >= .01 { // 전체 피해의 1% 넘게 준 사람만
			who = append(who, t)
			tot += t.d
		}
	}
	pool := []GiveIt{{"res", "gem", 3}, {"res", "mi", 2}, {"res", "au", 4}, {"inv", "scale", 2}, {"inv", "dcore", 2}, {"res", "pl", 25}, {"inv", "scale", 1}, {"res", "gem", 2}}
	n := min(16, 4+len(who)*2)
	share := make([][]GiveIt, len(who))
	if len(who) > 0 {
		// 1등에게 보스 무기 (기여도가 클수록 확률↑: 1등 고정)
		share[0] = append(share[0], GiveIt{"inv", []string{"c_dragon", "c_void", "c_frost", "c_star", "c_flame"}[rand.Intn(5)], 1})
		// 나머지 꾸러미는 기여도 비율만큼 (최대 나머지 비율이 큰 사람부터)
		left := n - 1
		cnt := make([]int, len(who))
		rem := make([]float64, len(who))
		given := 0
		for i, t := range who {
			f := t.d / tot * float64(left)
			cnt[i] = int(f)
			rem[i] = f - float64(cnt[i])
			given += cnt[i]
		}
		for given < left {
			bi := 0
			for i := range rem {
				if rem[i] > rem[bi] {
					bi = i
				}
			}
			cnt[bi]++
			rem[bi] = -1
			given++
		}
		pi := 0
		for i := range who {
			for k := 0; k < cnt[i]; k++ {
				share[i] = append(share[i], pool[pi%len(pool)])
				pi++
			}
		}
	}
	for i, t := range who {
		g := 500 + int(math.Min(2500, t.d/w.Max*4000))
		l := append([]GiveIt{{"etc", "gold", float64(g)}, {"inv", "scale", 1}}, share[i]...)
		h.giveTo(t.pid, l, fmt.Sprintf("월드 보스 보상 · 기여도 %d위 (%.0f%%)", i+1, t.d/tot*100))
	}
	h.logE(nil, "boss", fmt.Sprintf("월드 보스 처치 · %d명 보상", len(who)), nil)
	logf("월드 보스 처치! 참여 %d명", len(top))
	h.toAuthed(map[string]any{"t": "wbend", "win": true, "x": w.X, "y": w.Y})
	h.worldCast()
}

// 보스 전리품은 한 사람이 3개까지만. "" = 주워도 됨
func (h *Hub) lootLimit(c *Client, id string) string {
	if !strings.HasPrefix(id, "wb") {
		return ""
	}
	k := strings.SplitN(id, "_", 2)[0] + "|" + c.pid
	if h.w.lootN[k] >= 3 {
		return "보스 전리품은 한 사람이 3개까지만 가질 수 있어요"
	}
	h.w.lootN[k]++
	return ""
}

// ───── 라이터: 잠깐 타다 꺼지는 불. 안 끄면 그 자리 건물 수명이 1시간 줄어요 ─────
func (h *Hub) castNear(x, y int, v any) {
	b := mj(v)
	for c := range h.clients {
		if c.authed && math.Hypot(c.sx-float64(x*TS), c.sy-float64(y*TS)) < 1200 {
			c.out(b)
		}
	}
}

func (h *Hub) onIgnite(c *Client, x, y int) {
	if c.pl != "" || time.Since(c.fireAt) < 3*time.Second || math.Hypot(c.x-float64(x*TS), c.y-float64(y*TS)) > 7*TS || math.Hypot(float64(x-VX), float64(y-VY)) < 24 || len(h.w.fires) > 200 {
		return
	}
	c.fireAt = time.Now()
	h.logE(c, "fire", fmt.Sprintf("라이터로 불 붙임 (%d,%d)", x, y), nil)
	h.w.fires[fmt.Sprintf("%d,%d", x, y)] = &WFire{x: x, y: y, until: time.Now().Add(20 * time.Second), by: c.pid}
	h.castNear(x, y, map[string]any{"t": "fire", "x": x, "y": y, "ms": 20000})
}

func (h *Hub) onDouse(c *Client, x, y int) {
	k := fmt.Sprintf("%d,%d", x, y)
	if h.w.fires[k] == nil || math.Hypot(c.x-float64(x*TS), c.y-float64(y*TS)) > 6*TS {
		return
	}
	delete(h.w.fires, k)
	h.castNear(x, y, map[string]any{"t": "fire", "x": x, "y": y, "ms": 0})
}

func (h *Hub) singe(f *WFire) {
	cx, cy := chunkOf(f.x, f.y)
	for dy := -1; dy <= 0; dy++ {
		for dx := -1; dx <= 0; dx++ {
			ch := h.chunks[fmt.Sprintf("%d_%d", cx+dx, cy+dy)]
			if ch == nil {
				continue
			}
			for pid, pb := range ch.B {
				own := h.clientByPid(pid)
				if own == nil { // 주인이 접속 중일 때만 피해 (자는 사람 집은 안전)
					continue
				}
				for _, b := range parseBuilds(pb.L) {
					bw, bh := h.size(b.K)
					if isFlagK(b.K) || f.x < b.X || f.y < b.Y || f.x >= b.X+bw || f.y >= b.Y+bh {
						continue
					}
					key := pid + razeKey(b.K, b.X, b.Y)
					if time.Since(h.w.singed[key]) < 10*time.Minute {
						continue
					}
					h.w.singed[key] = time.Now()
					own.msg(map[string]any{"t": "singe", "k": b.K, "x": b.X, "y": b.Y, "min": 60})
				}
			}
		}
	}
}

// ───── 크리스마스 트리: 다 같이 선물 모으기 ─────
func xgGoal(done int) int { return 50 * (done + 1) * (done + 2) / 2 } // 50 · 150 · 300 …

func (h *Hub) onGift(c *Client, n int) {
	if !h.hasEv("xmas") || n < 1 || n > 200 || c.user.allow["xgift"] < float64(n) {
		return
	}
	c.user.allow["xgift"] -= float64(n)
	h.logE(c, "xmas", fmt.Sprintf("트리에 선물 %d개", n), nil)
	h.w.xg += n
	if h.w.xg >= xgGoal(h.w.xgDone) {
		h.w.xgDone++
		for o := range h.clients {
			if o.authed {
				h.payTo(o.pid, 1000*h.w.xgDone, []any{"gem", 1 + h.w.xgDone}, fmt.Sprintf("🎄 크리스마스 트리 %d단계 달성 선물!", h.w.xgDone))
			}
		}
		h.toAuthed(map[string]any{"t": "xgoal", "n": h.w.xgDone})
	}
	h.worldCast()
	h.saveWorld()
}

// ───── 관리자 이벤트 ─────
var evText = map[string][2]string{
	"exp2":  {"경험치 2배", "몬스터·퀘스트 경험치가 모두 2배예요!"},
	"gold2": {"골드 2배", "몬스터가 떨어뜨리는 골드가 2배예요!"},
	"drop2": {"채집 2배", "나무·돌·지역 재료가 2배로 나와요!"},
	"fast":  {"질풍 이벤트", "모두의 이동 속도가 30% 빨라져요!"},
	"hunt":  {"몬스터 대침공", "정예 몬스터가 잔뜩 나와요. 대신 경험치·골드도 많이 줘요!"},
	"peace": {"평화의 시간", "사람끼리 공격할 수 없어요. 마음껏 놀러 다니세요!"},
	"half":  {"강화 대박", "무기 강화 성공 확률이 1.5배예요!"},
	"xmas":  {"🎄 눈 내리는 크리스마스", "몬스터가 선물 상자를 떨어뜨려요! 열어서 가지거나, 환장리 트리에 걸어서 다 같이 큰 보상을 받아요."},
	// 크리스마스
	"santa":    {"🎅 산타 도둑단", "선물 자루를 든 산타 도둑이 밖에서 나타나요. 잡으면 선물 상자 2개와 골드!"},
	"giftrain": {"🎁 선물 비", "하늘에서 선물 상자와 간식이 떨어져요. 밖을 돌아다녀 보세요!"},
	"whitex":   {"❄ 화이트 크리스마스", "함박눈이 펑펑! 경험치 +30%"},
	"rudolph":  {"🦌 루돌프 썰매", "탈것을 타면 1.6배 빨라져요. 썰매처럼 달려 보세요!"},
	// 소소하게 재미있는 것
	"giant":   {"🗿 거인의 날", "모두가 1.6배 커졌어요! (보이는 것만)"},
	"tiny":    {"🐜 꼬마의 날", "모두가 작아졌어요! (보이는 것만)"},
	"lucky":   {"🍀 행운의 시간", "치명타 확률 +20%, 보물상자 골드 2배!"},
	"fishing": {"🎣 낚시 대회", "물고기가 2배로 잡히고 낚을 때마다 40G!"},
	"chicken": {"🐔 닭 대소동", "밖에 닭이 우르르 몰려와요. 잡으면 가끔 밥과 꿀!"},
}

func (h *Hub) adminCmd(k string, min int, msg string) string {
	h.logE(nil, "admin", fmt.Sprintf("관리자 명령 %s %d분 %s", k, min, msg), nil)
	if min < 1 {
		min = 30
	}
	if min > 7*1440 {
		min = 7 * 1440
	}
	n := nowMs()
	add := func(ti, m string) {
		keep := h.w.ev[:0:0]
		for _, e := range h.w.ev {
			if e.K != k {
				keep = append(keep, e)
			}
		}
		h.w.ev = append(keep, WEv{ID: n, K: k, Ti: ti, Msg: m, Until: n + int64(min)*60000})
		h.worldCast()
		h.saveWorld()
	}
	if t, ok := evText[k]; ok {
		m := t[1]
		if msg != "" {
			m = msg
		}
		if k == "xmas" && !h.hasEv("xmas") {
			h.w.xg, h.w.xgDone = 0, 0
		}
		add(t[0], m)
		return fmt.Sprintf("「%s」 %d분 시작", t[0], min)
	}
	switch k {
	case "notice":
		if msg == "" {
			return "공지 내용이 비었어요"
		}
		add("공지", msg)
		return "공지를 띄웠어요"
	case "snow", "storm", "lava", "meteor", "disaster":
		h.startDis(k, clampInt(min, 1, 15))
		return "재해 경보 시작 (1분 뒤)"
	case "merchant":
		h.startMer(clampInt(min, 1, 60))
		return "암상인 등장"
	case "bounty":
		if h.startBounty(clampInt(min, 1, 60)) {
			return "현상범 추첨 시작"
		}
		return "실패: Lv.5 이상 2명이 접속해 있어야 하고, 이미 진행 중이면 안 돼요"
	case "boss":
		if h.wb.On {
			return "이미 월드 보스가 나와 있어요"
		}
		h.startBoss(n + int64(clampInt(min, 3, 30))*60000)
		return "월드 보스 소환"
	case "gift":
		c := 0
		for o := range h.clients {
			if o.authed {
				h.payTo(o.pid, 1000, []any{"gem", 3}, "운영자의 선물이 도착했어요!")
				c++
			}
		}
		h.toAuthed(map[string]any{"t": "pop", "ti": "선물 도착!", "m": "접속 중인 모두에게 1000G와 보석 3개를 드렸어요."})
		return fmt.Sprintf("%d명에게 선물", c)
	case "heal":
		h.toAuthed(map[string]any{"t": "healall"})
		return "모두 회복"
	case "stop":
		h.w.ev, h.w.dis, h.w.mer, h.w.bty = nil, nil, nil, nil
		h.wb.On = false
		h.worldCast()
		h.saveWorld()
		return "모든 이벤트·재해·보스를 끝냈어요"
	}
	return "모르는 명령: " + k
}

func clampInt(v, a, b int) int { return max(a, min(b, v)) }

// give_pip.py 가 config/cmd 에 쓴 명령을 4초마다 확인해요 (바뀐 게 없으면 데이터를 안 받아요)
func (h *Hub) pollCmd() {
	fb, ok := h.st.(*FBStore)
	if !ok {
		return
	}
	last, etag := "", ""
	var alive time.Time
	for {
		time.Sleep(4 * time.Second)
		func() {
			ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
			defer cancel()
			if time.Since(alive) > 30*time.Second { // give_pip.py 가 「서버가 깨어 있는지」 보는 표시
				alive = time.Now()
				_ = fb.db.NewRef("config/alive").Set(ctx, nowMs())
			}
			var c struct {
				ID  string   `json:"id"`
				K   string   `json:"k"`
				Min int      `json:"min"`
				Msg string   `json:"msg"`
				At  int64    `json:"at"`
				Uid string   `json:"uid"`
				L   []GiveIt `json:"l"`
			}
			ref := fb.db.NewRef("config/cmd")
			var changed bool
			var err error
			if etag == "" {
				etag, err = ref.GetWithETag(ctx, &c)
				changed = true
			} else {
				var ne string
				changed, ne, err = ref.GetIfChanged(ctx, etag, &c)
				if err == nil && ne != "" {
					etag = ne
				}
			}
			if err != nil || !changed || c.ID == "" || c.ID == last {
				return
			}
			last = c.ID
			if d := nowMs() - c.At; d > 120000 || d < -120000 { // 서버가 자는 동안 쌓인 옛날 명령은 무시
				return
			}
			res := make(chan map[string]any, 1)
			h.post(func() {
				var r string
				if c.K == "give" {
					r = h.adminGive(c.Uid, c.L)
				} else if c.K == "rule" || c.K == "rules" || c.K == "rulereset" {
					r = h.adminRule(c.K, c.Msg)
				} else if c.K == "lock" || c.K == "unlock" || c.K == "lockmsg" || c.K == "ban" || c.K == "unban" {
					r = h.adminLock(c.K, c.Uid, c.Msg)
				} else {
					r = h.adminCmd(c.K, c.Min, clipRunes(strings.TrimSpace(c.Msg), 200))
				}
				logf("관리자 명령 %s: %s", c.K, r)
				res <- map[string]any{"id": c.ID, "res": r, "on": len(h.clients)}
			})
			_ = fb.db.NewRef("config/cmdack").Set(ctx, <-res)
		}()
	}
}

// DEV=1 일 때만: /devcmd?k=boss&min=5
func devCmdHandler(h *Hub) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		q := r.URL.Query()
		m, _ := strconv.Atoi(q.Get("min"))
		res := make(chan string, 1)
		h.post(func() {
			if q.Get("k") == "give" { // 개발용: 아이템 주기
				var l []GiveIt
				_ = json.Unmarshal([]byte(q.Get("msg")), &l)
				res <- h.adminGive(q.Get("v"), l)
				return
			}
			if k := q.Get("k"); k == "lock" || k == "unlock" || k == "lockmsg" || k == "ban" || k == "unban" {
				res <- h.adminLock(k, q.Get("v"), q.Get("msg"))
				return
			}
			if k := q.Get("k"); k == "rule" || k == "rules" || k == "rulereset" {
				res <- h.adminRule(k, q.Get("msg"))
				return
			}
			if q.Get("k") == "logs" { // 개발용: 기록 보기
				go func() {
					m, _ := h.st.GetAll("logs/" + q.Get("v"))
					b, _ := json.Marshal(m)
					res <- string(b)
				}()
				return
			}
			if q.Get("k") == "bosshp" {
				h.wb.Hp, _ = strconv.ParseFloat(q.Get("v"), 64)
				res <- "ok"
				return
			}
			if q.Get("k") == "disnow" && h.w.dis != nil {
				d := h.w.dis
				sk, _ := strconv.ParseInt(q.Get("v"), 10, 64) // 몇 초 지난 걸로 칠지
				d.Until -= d.From - nowMs() + sk*1000
				d.From = nowMs() - sk*1000
				h.worldCast()
				res <- "ok"
				return
			}
			res <- h.adminCmd(q.Get("k"), m, q.Get("msg"))
		})
		w.Write([]byte(<-res))
	}
}
func timeNow() time.Time { return time.Now() }
