package main

// 시장: 상인 시세(모든 플레이어 공통, 많이 팔리면 내려가고 시간이 지나면 회복) + 사람 장터(올리기·사기·내리기)
// Firebase 에는 "market" 값 하나(JSON 문자열)만 저장 → 읽기는 서버 켤 때 1번, 쓰기는 바뀌었을 때만 15초마다 묶어서.

import (
	"encoding/json"
	"fmt"
	"math"
	"sort"
	"time"
)

type Good struct {
	Base float64
	Spec string
}

// game.js GOODS 와 같은 목록 (기본값은 재료값보다 넉넉하게)
var goods = map[string]Good{
	"g_hoe": {70, "smith"}, "g_pick": {110, "smith"}, "g_sickle": {45, "smith"}, "g_hammer": {95, "smith"},
	"g_crate": {55, "wood"}, "g_can": {75, "wood"}, "g_shovel": {60, "wood"}, "g_chest": {140, "wood"},
	"g_yaki": {65, "cook"}, "g_bento": {80, "cook"},
	"g_cup": {320, "jewel"}, "g_jbox": {420, "jewel"},
}
var specOrder = []string{"smith", "wood", "cook", "jewel"}

// 무역소: 자원·주괴·음식·음료를 서버 공통 시세로 사고팔기 (사는 값은 파는 값의 1.8배 → 직접 캐고 만드는 게 이득)
var tradeBase = map[string]float64{
	"w": 3, "s": 3, "o_cu": 8, "o_fe": 12, "o_ag": 30, "o_au": 60, "o_mi": 160,
	"cu": 22, "fe": 32, "ag": 80, "au": 160, "mi": 420, "gem": 120,
	"grain": 5, "herb": 6, "water": 4, "meal": 14, "meat": 16, "cfish": 15, "ration": 45,
	"btea": 24, "htea": 36, "sikhye": 28,
	"coal": 6, "steel": 90, "gear": 24, "pipe": 18, "part": 110, "engine": 520,
	"ess": 14, "p_skin": 150, "p_giant": 75, "p_invis": 200, "p_heal2": 45,
	"bread": 12, "smeat": 26, "can": 30, "leather": 30, "sheet": 14, "antisep": 25,
}

// 마을 종류별 특산 (무역소에 팔면 +20%)
var tradeSpec = map[string][]string{
	"mine": {"s", "o_cu", "o_fe", "o_ag", "o_au", "o_mi", "gem"}, "wood": {"w"},
	"smith": {"cu", "fe", "ag", "au", "mi", "steel"}, "brew": {"btea", "htea", "sikhye", "p_skin", "p_giant", "p_invis", "p_heal2"},
	"cook": {"meal", "meat", "cfish", "ration"}, "farm": {"grain", "herb"},
}

const tradeSpread = 1.8

func isTradeSpec(vt, k string) bool {
	for _, x := range tradeSpec[vt] {
		if x == k {
			return true
		}
	}
	return false
}

func (h *Hub) tradeF(k string) float64 {
	f := h.mk.F["t:"+k]
	if f == 0 {
		f = 1
	}
	return f
}

func (h *Hub) tradePrices() map[string][2]float64 {
	out := map[string][2]float64{}
	for k, b := range tradeBase {
		f := h.tradeF(k)
		out[k] = [2]float64{math.Max(1, math.Round(b*f)), math.Max(1, math.Ceil(b*f*tradeSpread))}
	}
	return out
}

// n개 살 때 총액 (한 개 살 때마다 0.6% 오름)
func (h *Hub) tradeBuyCost(k string, n int) (float64, float64) {
	f := h.tradeF(k)
	total := 0.0
	for i := 0; i < n; i++ {
		total += math.Max(1, math.Ceil(tradeBase[k]*f*tradeSpread))
		f = math.Min(3, f*1.006)
	}
	return total, f
}

type Listing struct {
	ID string  `json:"id"`
	By string  `json:"by"`
	K  string  `json:"k"`
	N  int     `json:"n"`
	T  float64 `json:"t"`
	P  int     `json:"p"`
	At int64   `json:"at"`
}

type Payout struct {
	G  int     `json:"g"`
	It [][]any `json:"it"`
	M  string  `json:"m"`
}

type Market struct {
	F     map[string]float64 `json:"f"` // 시세 배율 (1 = 기본)
	L     []*Listing         `json:"l"`
	Pay   map[string]*Payout `json:"pay"`
	seq   int
	dirty bool
	lastW time.Time
}

func hotSpec() string {
	day := time.Now().UTC().Add(9*time.Hour).Unix() / 86400
	return specOrder[int(day)%len(specOrder)]
}

func (h *Hub) loadMarket() {
	h.mk = &Market{F: map[string]float64{}, Pay: map[string]*Payout{}}
	if raw, ok, err := h.st.Get("market"); err == nil && ok {
		_ = json.Unmarshal([]byte(raw), h.mk)
		if h.mk.F == nil {
			h.mk.F = map[string]float64{}
		}
		if h.mk.Pay == nil {
			h.mk.Pay = map[string]*Payout{}
		}
	}
	logf("시장 불러옴: 장터 %d개", len(h.mk.L))
}

func (h *Hub) mkPrices() map[string]float64 {
	hot := hotSpec()
	out := map[string]float64{}
	for k, g := range goods {
		f := h.mk.F[k]
		if f == 0 {
			f = 1
		}
		m := 1.0
		if g.Spec == hot {
			m = 1.5
		}
		out[k] = math.Round(g.Base * f * m)
		out["_"+k] = math.Round(g.Base * m)
	}
	return out
}

func (h *Hub) mkListCopy() []*Listing {
	out := make([]*Listing, len(h.mk.L))
	copy(out, h.mk.L)
	return out
}

func (h *Hub) payTo(pid string, g int, it []any, m string) {
	for c := range h.clients {
		if c.pid == pid {
			p := map[string]any{"t": "mk_paid", "g": g, "m": m}
			c.user.gain["g"] += float64(g)
			if it != nil {
				u := c.user
				k, _ := it[0].(string)
				u.gain[k] += num(it[1])
				p["it"] = [][]any{it}
			}
			c.msg(p)
			return
		}
	}
	p := h.mk.Pay[pid]
	if p == nil {
		p = &Payout{}
		h.mk.Pay[pid] = p
	}
	p.G += g
	if it != nil {
		p.It = append(p.It, it)
	}
	if m != "" {
		p.M = m
	}
	h.mk.dirty = true
}

// 접속하면 밀린 판매 대금·돌려받을 물건 지급
func (h *Hub) mkOnLogin(c *Client) {
	p := h.mk.Pay[c.pid]
	if p == nil {
		return
	}
	delete(h.mk.Pay, c.pid)
	h.mk.dirty = true
	c.user.gain["g"] += float64(p.G)
	for _, it := range p.It {
		if len(it) >= 2 {
			k, _ := it[0].(string)
			c.user.gain[k] += num(it[1])
		}
	}
	m := p.M
	if m == "" {
		m = "접속하지 않은 동안 장터 물건이 팔렸어요"
	}
	c.msg(map[string]any{"t": "mk_paid", "g": p.G, "it": p.It, "m": m})
}

func (h *Hub) onMarket(c *Client, m *In) {
	u := c.user
	switch m.T {
	case "mk_open":
		c.reply(m.Rid, true, map[string]any{"pr": h.mkPrices(), "hot": hotSpec(), "list": h.mkListCopy(), "tp": h.tradePrices()})

	case "mk_sell": // 상인에게 팔기: 가방에서 실제로 빠진 만큼만
		g, ok := goods[m.K]
		if !ok || m.N < 1 || m.N > 999 {
			c.reply(m.Rid, false, map[string]any{"m": "상인이 사지 않는 물건이에요"})
			return
		}
		if u.allow[m.K] < float64(m.N) {
			c.reply(m.Rid, false, map[string]any{"m": "가방에 없는 물건이에요"})
			return
		}
		u.allow[m.K] -= float64(m.N)
		mult := 1.0
		if g.Spec == hotSpec() {
			mult = 1.5
		}
		f := h.mk.F[m.K]
		if f == 0 {
			f = 1
		}
		total := 0.0
		for i := 0; i < m.N; i++ {
			total += g.Base * f * mult
			f = math.Max(.3, f*.97) // 한 개 팔 때마다 3% 하락
		}
		h.mk.F[m.K] = f
		h.mk.dirty = true
		u.gain["g"] += math.Round(total)
		h.logE(c, "sell", fmt.Sprintf("상인에게 팖 → %.0fG", total), map[string]float64{m.K: float64(m.N)})
		c.reply(m.Rid, true, map[string]any{"g": int(math.Round(total)), "pr": h.mkPrices()})

	case "mk_tsell": // 무역소에 팔기
		b, ok := tradeBase[m.K]
		if !ok || m.N < 1 || m.N > 999 {
			c.reply(m.Rid, false, map[string]any{"m": "무역소가 사지 않는 물건이에요"})
			return
		}
		if u.allow[m.K] < float64(m.N) {
			c.reply(m.Rid, false, map[string]any{"m": "가방에 없는 물건이에요"})
			return
		}
		u.allow[m.K] -= float64(m.N)
		mult := 1.0
		if isTradeSpec(m.S, m.K) {
			mult = 1.2
		}
		f := h.tradeF(m.K)
		total := 0.0
		for i := 0; i < m.N; i++ {
			total += math.Max(1, math.Round(b*f)) * mult
			f = math.Max(.4, f*.995) // 한 개 팔 때마다 0.5% 하락
		}
		h.mk.F["t:"+m.K] = f
		h.mk.dirty = true
		g := math.Round(total)
		u.gain["g"] += g
		c.reply(m.Rid, true, map[string]any{"g": int(g), "tp": h.tradePrices()})

	case "mk_tbuy": // 무역소에서 사기: 가방에서 금화가 실제로 빠진 만큼(pr)만
		if _, ok := tradeBase[m.K]; !ok || m.N < 1 || m.N > 200 || m.Pr < 1 {
			c.reply(m.Rid, false, map[string]any{"m": "무역소가 팔지 않는 물건이에요"})
			return
		}
		paid := float64(m.Pr)
		if u.allow["g"] < paid {
			c.reply(m.Rid, false, map[string]any{"m": "금화가 모자라요"})
			return
		}
		u.allow["g"] -= paid
		total, nf := h.tradeBuyCost(m.K, m.N)
		if total > paid+.5 { // 그새 값이 올랐음 → 낸 돈은 그대로 돌려줌
			u.gain["g"] += paid
			c.reply(m.Rid, false, map[string]any{"m": "그새 값이 올랐어요. 다시 확인해 주세요", "back": int(paid), "tp": h.tradePrices()})
			return
		}
		back := paid - total
		if back > 0 {
			u.gain["g"] += back
		}
		h.mk.F["t:"+m.K] = nf
		h.mk.dirty = true
		u.gain[m.K] += float64(m.N)
		c.reply(m.Rid, true, map[string]any{"back": int(back), "tp": h.tradePrices()})

	case "mk_list":
		if m.K == "" || len(m.K) > 24 || m.N < 1 || m.N > 9999 || m.Pr < 1 || m.Pr > 9999999 {
			c.reply(m.Rid, false, map[string]any{"m": "값을 확인해 주세요"})
			return
		}
		mine := 0
		for _, l := range h.mk.L {
			if l.By == c.pid {
				mine++
			}
		}
		if mine >= 8 || len(h.mk.L) >= 400 {
			c.reply(m.Rid, false, map[string]any{"m": "장터에 올릴 수 있는 수를 넘었어요 (1인 8개)"})
			return
		}
		if u.allow[m.K] < float64(m.N) {
			c.reply(m.Rid, false, map[string]any{"m": "가방에 없는 물건이에요"})
			return
		}
		u.allow[m.K] -= float64(m.N)
		h.mk.seq++
		l := &Listing{ID: fmt.Sprintf("%s_%d_%d", c.pid, time.Now().UnixMilli()%1e9, h.mk.seq), By: c.pid, K: m.K, N: m.N, T: m.Tt, P: m.Pr, At: time.Now().UnixMilli()}
		h.mk.L = append(h.mk.L, l)
		h.mk.dirty = true
		h.logE(c, "list", fmt.Sprintf("장터에 올림 %dG", m.Pr), map[string]float64{m.K: float64(m.N)})
		c.reply(m.Rid, true, map[string]any{"list": h.mkListCopy()})

	case "mk_buy":
		var price float64
		for _, l := range h.mk.L {
			if l.ID == m.ID {
				price = float64(l.P)
			}
		}
		if price > 0 && u.allow["g"] < price { // 가방에서 금화가 실제로 빠졌는지
			c.reply(m.Rid, false, map[string]any{"m": "금화가 모자라요"})
			return
		}
		for i, l := range h.mk.L {
			if l.ID != m.ID {
				continue
			}
			if l.By == c.pid {
				c.reply(m.Rid, false, map[string]any{"m": "내 물건은 「내리기」로 돌려받아요"})
				return
			}
			h.mk.L = append(h.mk.L[:i], h.mk.L[i+1:]...)
			h.mk.dirty = true
			u.allow["g"] -= price
			u.gain[l.K] += float64(l.N)
			h.payTo(l.By, l.P, nil, "장터에 올린 물건이 팔렸어요!")
			h.logE(c, "buy", fmt.Sprintf("장터에서 삼 %dG · 판 사람 %s", l.P, h.nameByPid(l.By)), map[string]float64{l.K: float64(l.N)})
			c.reply(m.Rid, true, map[string]any{"list": h.mkListCopy()})
			return
		}
		if u.allow["g"] > 0 { // 이미 팔림 → 돌려받는 금화는 정상 수입
			back := math.Min(u.allow["g"], price)
			u.allow["g"] -= back
			u.gain["g"] += back
		}
		c.reply(m.Rid, false, map[string]any{"m": "이미 팔렸어요"})

	case "mk_cancel":
		for i, l := range h.mk.L {
			if l.ID == m.ID && l.By == c.pid {
				h.mk.L = append(h.mk.L[:i], h.mk.L[i+1:]...)
				h.mk.dirty = true
				u.gain[l.K] += float64(l.N)
				c.reply(m.Rid, true, map[string]any{"list": h.mkListCopy()})
				return
			}
		}
		c.reply(m.Rid, false, map[string]any{"m": "이미 팔렸어요"})
	}
}

// 5초마다: 시세 회복 · 24시간 지난 물건 돌려주기 · Firebase 쓰기
func (h *Hub) mkTick(now time.Time) {
	for k, f := range h.mk.F {
		if f < 1 {
			nf := math.Min(1, f+.01/12) // 1분에 1%씩 회복
			if math.Abs(nf-f) > 1e-9 {
				h.mk.F[k] = nf
			}
		}
		if f > 1 { // 많이 사서 오른 값도 1분에 1%씩 내려옴
			h.mk.F[k] = math.Max(1, f-.01/12)
		}
	}
	keep := h.mk.L[:0]
	for _, l := range h.mk.L {
		if now.UnixMilli()-l.At > 24*3600*1000 {
			h.payTo(l.By, 0, []any{l.K, l.N, l.T}, "24시간 동안 안 팔린 장터 물건을 돌려받았어요")
			h.mk.dirty = true
			continue
		}
		keep = append(keep, l)
	}
	h.mk.L = keep
	sort.SliceStable(h.mk.L, func(i, j int) bool { return h.mk.L[i].At < h.mk.L[j].At })
	if h.mk.dirty && now.Sub(h.mk.lastW) > 15*time.Second {
		h.mk.dirty = false
		h.mk.lastW = now
		v := string(mj(h.mk))
		go func() {
			if err := h.st.Set("market", v); err != nil {
				h.post(func() { h.mk.dirty = true })
			}
		}()
	}
}
