package main

// Player trades run entirely on the hub goroutine. Offers reserve nothing: both
// bags are rechecked, cloned and exchanged together before either client is told
// to apply the exchange. In particular, countsOf includes house storage and must
// never be used to establish ownership of an offered item.

import (
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"time"
)

const (
	tradeInviteTTL   = 30 * time.Second
	tradeSessionTTL  = 5 * time.Minute
	tradeDistance    = 160.0
	tradeMaxOffers   = 20
	tradeMaxSlots    = 40
	tradeMaxGold     = 1000000000
	tradeMaxQuantity = 99999
	// The client reloads ordinary inventory stacks with a 9999-item cap and
	// uses signed 32-bit conversions for resource counts and trade receipts.
	tradeMaxStack      = 9999
	tradeMaxBalance    = 2147483647.0
	tradeTimeTolerance = 1500.0
	tradeMergeTime     = 180000.0
	tradeClockSkew     = 30000.0
)

type TradeItem struct {
	K string  `json:"k"`
	N int     `json:"n"`
	T float64 `json:"t"`
}

type TradeOffer struct {
	G  int         `json:"g"`
	It []TradeItem `json:"it"`
}

type TradeSess struct {
	ID    string
	A, B  *Client
	Offer [2]TradeOffer
	OK    [2]bool
	At    time.Time
}

type tradeInvite struct {
	From, To *Client
	Expires  time.Time
}

// Keep this exact allowlist and the lifetimes in step with public/game.js IT.
// Resources live in save.res, not inv; pack is deliberately not tradable.
var tradeResources = map[string]bool{
	"w": true, "s": true, "o_cu": true, "o_fe": true, "o_ag": true,
	"o_au": true, "o_mi": true, "cu": true, "fe": true, "ag": true,
	"au": true, "mi": true, "gem": true,
	"coal": true, "steel": true, "gear": true, "pipe": true, "part": true, "engine": true,
}

// Total lifetime (fresh + rotting), in minutes; zero means nonperishable.
var tradeItems = map[string]float64{
	"grain": 60, "seed": 90, "meal": 30, "water": 40, "herb": 25,
	"rawmeat": 15, "meat": 40, "milk": 25, "grass": 30, "rod": 0,
	"ration": 180, "fish": 20, "cfish": 40, "btea": 90, "htea": 90,
	"sikhye": 65, "rwater": 40, "ice": 10,
	"g_hoe": 0, "g_pick": 0, "g_sickle": 0, "g_hammer": 0,
	"g_crate": 0, "g_can": 0, "g_shovel": 0, "g_chest": 0,
	"g_yaki": 120, "g_bento": 110, "g_cup": 0, "g_jbox": 0,
	"band": 120, "arrow": 90, "bullet": 60,
	"c_sword": 90, "c_axe": 90, "c_katana": 90, "c_big": 90,
	"c_bow": 90, "c_pistol": 90, "c_rifle": 90, "c_smg": 90,
	"c_bow2": 90, "c_revolver": 90, "c_shotgun": 90,
	"c_sniper": 90, "c_auto": 90,
	// 바다·재해·보스 업데이트로 생긴 물건 (0 = 상해서 사라지지 않음으로 취급)
	"sherb": 0, "frost": 0, "sunst": 0, "vcrystal": 0, "honey": 0, "nut": 0,
	"dcore": 0, "scale": 0, "relic": 0, "lighter": 0, "boat": 0, "xgift": 0,
	"p_rage": 0, "p_swift": 0, "p_fish": 0, "p_warm": 0,
	"p_iron": 0, "p_vamp": 0, "p_hawk": 0, "p_wise": 0, "p_regen": 0, "p_giant": 0,
	"c_bm1": 90, "c_bm2": 90, "c_bm3": 90, "c_bm4": 90, "c_bm5": 90, "c_bm6": 90,
	"c_void": 90, "c_frost": 90, "c_flame": 90, "c_dragon": 90, "c_star": 90,
	"c_ninjaku": 90, "c_sai": 90, "c_sword2": 90, "c_fire": 90, "c_ice": 90, "c_thunder": 90, "c_shadow": 90, "c_mithril": 90, "c_rapier2": 90, "c_lance3": 90, "c_club2": 90, "c_axe2": 90, "c_r1": 90, "c_r2": 90, "c_r3": 90, "c_r4": 90, "c_r5": 90, "c_r6": 90, "c_r7": 90, "c_r8": 90, "c_r9": 90,
}

func tradeWeapon(k string) bool {
	_, known := tradeItems[k]
	return known && len(k) > 2 && k[:2] == "c_"
}

func tradeNumber(v any) (float64, bool) {
	var n float64
	switch x := v.(type) {
	case float64:
		n = x
	case json.Number:
		var err error
		n, err = x.Float64()
		if err != nil {
			return 0, false
		}
	default:
		return 0, false
	}
	return n, !math.IsNaN(n) && !math.IsInf(n, 0)
}

func tradeWhole(v any, max float64) (float64, bool) {
	n, ok := tradeNumber(v)
	return n, ok && n >= 0 && n <= max && n == math.Floor(n)
}

func tradeTimestamp(k string, t, now float64, alive bool) bool {
	life, known := tradeItems[k]
	return known && !math.IsNaN(t) && !math.IsInf(t, 0) && t > 0 &&
		t == math.Floor(t) && t <= now+tradeClockSkew &&
		(!alive || life == 0 || now-t < life*60000)
}

func (h *Hub) tradeReady(c *Client) bool {
	return c != nil && !c.closed && h.clients[c] && c.pid != "" &&
		c.user != nil && c.user.client == c && c.user.hasSave &&
		c.user.save != nil && len(c.pres) != 0 && !h.locked(c)
}

func tradeDead(c *Client) bool {
	var p map[string]any
	if json.Unmarshal(c.pres, &p) != nil || p == nil {
		return true
	}
	if b, ok := p["dd"].(bool); ok && b {
		return true
	}
	if n, ok := tradeNumber(p["dd"]); ok && n != 0 {
		return true
	}
	if b, _ := c.user.save["dead"].(bool); b {
		return true
	}
	return false
}

func (h *Hub) tradePair(a, b *Client) string {
	if !h.tradeReady(a) || !h.tradeReady(b) {
		return "상대가 접속 중이 아니거나 아직 거래할 준비가 안 됐어요"
	}
	if a == b || a.pid == b.pid || a.user == b.user {
		return "자기 자신과는 거래할 수 없어요"
	}
	if tradeDead(a) || tradeDead(b) {
		return "쓰러진 상태에서는 거래할 수 없어요"
	}
	d := math.Hypot(a.x-b.x, a.y-b.y)
	if a.pl != b.pl || math.IsNaN(d) || math.IsInf(d, 0) || d > tradeDistance {
		return "같은 장소에서 가까이 있어야 거래할 수 있어요"
	}
	return ""
}

func tradeIdentity(c *Client) (string, int) {
	var p struct {
		Tb string  `json:"tb"`
		L  float64 `json:"l"`
	}
	_ = json.Unmarshal(c.pres, &p)
	tb := cleanName(p.Tb, 16, "모험가")
	lv := p.L
	if lv < 1 {
		lv = num(c.user.save["lv"])
	}
	if lv < 1 || lv > 1000000 || math.IsNaN(lv) || math.IsInf(lv, 0) {
		lv = 1
	}
	return tb, int(lv)
}

func (h *Hub) tradeClient(pid string) *Client {
	for c := range h.clients {
		if c.pid == pid && h.tradeReady(c) {
			return c
		}
	}
	return nil
}

func (h *Hub) tradePending(c *Client) bool {
	for _, r := range h.tradeReq {
		if r.From == c || r.To == c {
			return true
		}
	}
	return false
}

func tradeNotice(c *Client, message string, bad bool) {
	if c != nil && !c.closed {
		c.msg(map[string]any{"t": "tr_msg", "m": message, "bad": bad})
	}
}

func (h *Hub) tradeState(s *TradeSess) {
	at, al := tradeIdentity(s.A)
	bt, bl := tradeIdentity(s.B)
	a := map[string]any{"tb": at, "lv": al, "offer": s.Offer[0], "ok": s.OK[0]}
	b := map[string]any{"tb": bt, "lv": bl, "offer": s.Offer[1], "ok": s.OK[1]}
	s.A.msg(map[string]any{"t": "tr_state", "id": s.ID, "me": a, "you": b})
	s.B.msg(map[string]any{"t": "tr_state", "id": s.ID, "me": b, "you": a})
}

func (h *Hub) tradeForget(s *TradeSess) {
	delete(h.trades, s.ID)
	for _, c := range []*Client{s.A, s.B} {
		if c != nil && h.tradeOf[c.pid] == s.ID {
			delete(h.tradeOf, c.pid)
		}
	}
}

func (h *Hub) tradeEnd(s *TradeSess, message string) {
	h.tradeForget(s)
	for _, c := range []*Client{s.A, s.B} {
		if c != nil && !c.closed {
			c.msg(map[string]any{"t": "tr_end", "id": s.ID, "m": message})
		}
	}
}

func (h *Hub) tradeDropInvites(c *Client, message string) {
	for id, r := range h.tradeReq {
		if r.From == c || r.To == c {
			delete(h.tradeReq, id)
			other := r.From
			if other == c {
				other = r.To
			}
			tradeNotice(other, message, true)
		}
	}
}

func (h *Hub) onTradeLeave(c *Client) {
	if c == nil {
		return
	}
	if s := h.trades[h.tradeOf[c.pid]]; s != nil && (s.A == c || s.B == c) {
		h.tradeEnd(s, "상대와 연결이 끊겨 거래가 취소됐어요")
	}
	h.tradeDropInvites(c, "상대와 연결이 끊겨 거래 신청이 취소됐어요")
}

func (h *Hub) tradeTick(now time.Time) {
	for id, r := range h.tradeReq {
		why := ""
		if !now.Before(r.Expires) {
			why = "거래 신청 시간이 지났어요"
		} else {
			why = h.tradePair(r.From, r.To)
		}
		if why != "" {
			delete(h.tradeReq, id)
			tradeNotice(r.From, why, true)
			tradeNotice(r.To, why, true)
		}
	}
	for _, s := range h.trades {
		why := ""
		if !now.Before(s.At.Add(tradeSessionTTL)) {
			why = "거래 시간이 지나 취소됐어요"
		} else {
			why = h.tradePair(s.A, s.B)
		}
		if why != "" {
			h.tradeEnd(s, why)
		}
	}
}

func (h *Hub) onTrade(c *Client, m *In) {
	if c == nil || m == nil {
		return
	}
	fail := func(why string) { c.reply(m.Rid, false, map[string]any{"m": why}) }
	if h.trades == nil {
		h.trades = map[string]*TradeSess{}
	}
	if h.tradeOf == nil {
		h.tradeOf = map[string]string{}
	}
	if h.tradeReq == nil {
		h.tradeReq = map[string]tradeInvite{}
	}
	now := time.Now()
	h.tradeTick(now)

	if m.T == "tr_cancel" {
		if s := h.trades[h.tradeOf[c.pid]]; s != nil && (s.A == c || s.B == c) {
			h.tradeEnd(s, "거래가 취소됐어요")
		}
		h.tradeDropInvites(c, "거래 신청이 취소됐어요")
		c.reply(m.Rid, true, nil)
		return
	}
	if !h.tradeReady(c) {
		fail("아직 거래할 준비가 안 됐어요")
		return
	}

	switch m.T {
	case "tr_req":
		if m.ID == c.pid {
			fail("자기 자신과는 거래할 수 없어요")
			return
		}
		other := h.tradeClient(m.ID)
		if why := h.tradePair(c, other); why != "" {
			fail(why)
			return
		}
		if h.tradeOf[c.pid] != "" || h.tradeOf[other.pid] != "" || h.tradePending(c) || h.tradePending(other) {
			fail("이미 거래 중이거나 거래 신청에 응답하는 중이에요")
			return
		}
		h.tradeReq[other.pid] = tradeInvite{From: c, To: other, Expires: now.Add(tradeInviteTTL)}
		tb, lv := tradeIdentity(c)
		c.reply(m.Rid, true, nil)
		// The ask/answer ID is the requester's player ID, not a session ID.
		other.msg(map[string]any{"t": "tr_ask", "id": c.pid, "tb": tb, "lv": lv})
		return
	case "tr_ans":
		r, exists := h.tradeReq[c.pid]
		if !exists || r.To != c || r.From == nil || r.From.pid != m.ID {
			fail("거래 신청이 없거나 시간이 지났어요")
			return
		}
		delete(h.tradeReq, c.pid)
		if !m.Ok {
			tradeNotice(r.From, "상대가 거래 신청을 거절했어요", true)
			c.reply(m.Rid, true, nil)
			return
		}
		if why := h.tradePair(r.From, c); why != "" {
			fail(why)
			tradeNotice(r.From, why, true)
			return
		}
		if h.tradeOf[c.pid] != "" || h.tradeOf[r.From.pid] != "" {
			fail("이미 다른 거래를 진행 중이에요")
			return
		}
		h.tradeSeq++
		s := &TradeSess{ID: fmt.Sprintf("tr_%d_%d", now.UnixNano(), h.tradeSeq), A: r.From, B: c, At: now}
		s.Offer[0].It, s.Offer[1].It = []TradeItem{}, []TradeItem{}
		h.trades[s.ID] = s
		h.tradeOf[s.A.pid], h.tradeOf[s.B.pid] = s.ID, s.ID
		c.reply(m.Rid, true, nil)
		h.tradeState(s)
		return
	}

	s := h.trades[h.tradeOf[c.pid]]
	if s == nil || (s.A != c && s.B != c) {
		fail("진행 중인 거래가 없어요")
		return
	}
	i := 0
	if s.B == c {
		i = 1
	}
	switch m.T {
	case "tr_offer":
		if m.N < 0 || m.N > tradeMaxGold || len(m.D) > 8192 {
			fail("거래 금액이나 물건 수가 올바르지 않아요")
			return
		}
		var items []TradeItem
		if json.Unmarshal(m.D, &items) != nil || items == nil || len(items) > tradeMaxOffers {
			fail("물건은 한 번에 20칸까지만 올릴 수 있어요")
			return
		}
		offer := TradeOffer{G: m.N, It: items}
		bag, err := tradeClone(c.user, now)
		if err == nil {
			offer, err = tradeRemove(bag, offer, now, false)
		}
		if err != nil {
			fail(err.Error())
			return
		}
		s.Offer[i] = offer
		// Every successfully submitted change invalidates BOTH acceptances.
		s.OK = [2]bool{}
		c.reply(m.Rid, true, nil)
		h.tradeState(s)
	case "tr_ok":
		if !m.Ok {
			s.OK[i] = false
			c.reply(m.Rid, true, nil)
			h.tradeState(s)
			return
		}
		a, b, err := tradePrepare(s, now)
		if err != nil {
			s.OK = [2]bool{}
			fail(err.Error())
			h.tradeState(s)
			return
		}
		s.OK[i] = true
		if !s.OK[0] || !s.OK[1] {
			c.reply(m.Rid, true, nil)
			h.tradeState(s)
			return
		}
		// Marshal both before touching either user. No store/network callback or
		// goroutine can observe a half-applied in-memory exchange.
		ar, ae := json.Marshal(a)
		br, be := json.Marshal(b)
		if ae != nil || be != nil {
			s.OK = [2]bool{}
			fail("저장 내용을 확인할 수 없어요")
			h.tradeState(s)
			return
		}
		ac, bc := countsOf(a), countsOf(b)
		au, bu := s.A.user, s.B.user
		au.save, au.saveRaw, au.counts, au.hasSave, au.dirty = a, string(ar), ac, true, true
		bu.save, bu.saveRaw, bu.counts, bu.hasSave, bu.dirty = b, string(br), bc, true, true
		au.tradeRev++
		bu.tradeRev++
		// Do not add outgoing items to allow, or incoming items to gain. They
		// are already in these authoritative saves/counts; the client save
		// following tr_done must neither receive a second credit nor authorize
		// an outgoing drop/store deposit.
		h.tradeForget(s)
		at, _ := tradeIdentity(s.A)
		bt, _ := tradeIdentity(s.B)
		c.reply(m.Rid, true, nil)
		{
			ga, _ := json.Marshal(s.Offer[0])
			gb, _ := json.Marshal(s.Offer[1])
			h.logE(s.A, "trade", nameOf(bu)+"에게 줌 "+string(ga)+" · 받음 "+string(gb), nil)
			h.logE(s.B, "trade", nameOf(au)+"에게 줌 "+string(gb)+" · 받음 "+string(ga), nil)
		}
		s.A.msg(map[string]any{"t": "tr_done", "id": s.ID, "give": s.Offer[0], "take": s.Offer[1], "peer": bt, "rev": au.tradeRev})
		s.B.msg(map[string]any{"t": "tr_done", "id": s.ID, "give": s.Offer[1], "take": s.Offer[0], "peer": at, "rev": bu.tradeRev})
	default:
		fail("알 수 없는 거래 요청이에요")
	}
}

// tradeClone deep-copies the entire save, preserving stash, equipment IDs and
// unrelated progress. Invalid bags cannot be laundered through a trade.
func tradeClone(u *User, now time.Time) (map[string]any, error) {
	bad := errors.New("가방 저장 내용을 확인할 수 없어요. 다시 저장해 주세요")
	if u == nil || !u.hasSave || u.save == nil {
		return nil, bad
	}
	raw, err := json.Marshal(u.save)
	if err != nil {
		return nil, bad
	}
	var bag map[string]any
	if json.Unmarshal(raw, &bag) != nil || bag == nil {
		return nil, bad
	}
	if _, ok := tradeWhole(bag["gold"], tradeMaxBalance); !ok {
		return nil, bad
	}
	if bag["res"] == nil {
		bag["res"] = map[string]any{}
	}
	res, ok := bag["res"].(map[string]any)
	if !ok {
		return nil, bad
	}
	for k := range tradeResources {
		if v, exists := res[k]; exists {
			if _, ok := tradeWhole(v, tradeMaxBalance); !ok {
				return nil, bad
			}
		}
	}
	if bag["inv"] == nil {
		bag["inv"] = []any{}
	}
	inv, ok := bag["inv"].([]any)
	if !ok || len(inv) > tradeMaxSlots {
		return nil, bad
	}
	ids := map[float64]bool{}
	ms := float64(now.UnixMilli())
	for _, entry := range inv {
		e, ok := entry.([]any)
		if !ok || len(e) < 3 {
			return nil, bad
		}
		k, ok := e[0].(string)
		if !ok {
			return nil, bad
		}
		n, ok := tradeWhole(e[1], tradeMaxStack)
		t, tok := tradeNumber(e[2])
		if !ok || n < 1 || !tok || !tradeTimestamp(k, t, ms, false) {
			return nil, bad
		}
		if tradeWeapon(k) {
			if n != 1 || len(e) < 4 {
				return nil, bad
			}
			id, ok := tradeWhole(e[3], 9007199254740990)
			if !ok || id < 1 || ids[id] {
				return nil, bad
			}
			ids[id] = true
		}
	}
	return bag, nil
}

func tradeAppendItem(items []TradeItem, it TradeItem) []TradeItem {
	if !tradeWeapon(it.K) {
		for i := range items {
			if items[i].K == it.K && items[i].T == it.T {
				items[i].N += it.N
				return items
			}
		}
	}
	return append(items, it)
}

// Removes only from the bag clone, NEVER stash. On first submission a client
// timestamp may be rounded/merged within 1500ms; the published offer is split
// into actual source timestamps, so no item gets fresher by being traded. On
// confirmation exact timestamps are required: a changed stack needs a new offer.
func tradeRemove(bag map[string]any, offer TradeOffer, now time.Time, exact bool) (TradeOffer, error) {
	bad := errors.New("가방에 없는 물건이거나 수량·유통기한이 바뀌었어요. 제안을 다시 올려 주세요")
	out := TradeOffer{G: offer.G, It: []TradeItem{}}
	if offer.G < 0 || offer.G > tradeMaxGold || len(offer.It) > tradeMaxOffers {
		return out, bad
	}
	g, ok := tradeWhole(bag["gold"], tradeMaxBalance)
	if !ok || g < float64(offer.G) {
		return out, errors.New("금화가 모자라요")
	}
	bag["gold"] = g - float64(offer.G)
	res := bag["res"].(map[string]any)
	inv := bag["inv"].([]any)
	ms := float64(now.UnixMilli())
	totals := map[string]int{}
	for _, it := range offer.It {
		if it.N < 1 || it.N > tradeMaxQuantity {
			return out, bad
		}
		totals[it.K] += it.N
		if totals[it.K] > tradeMaxQuantity {
			return out, bad
		}
		if tradeResources[it.K] {
			if it.T != 0 {
				return out, bad
			}
			n, ok := tradeWhole(res[it.K], tradeMaxBalance)
			if !ok || n < float64(it.N) {
				return out, bad
			}
			res[it.K] = n - float64(it.N)
			out.It = tradeAppendItem(out.It, it)
			continue
		}
		if !tradeTimestamp(it.K, it.T, ms, true) {
			return out, bad
		}
		rem := it.N
		for _, entry := range inv {
			e := entry.([]any)
			if e[0] != it.K || num(e[1]) <= 0 {
				continue
			}
			t := num(e[2])
			if (exact && t != it.T) || (!exact && math.Abs(t-it.T) > tradeTimeTolerance) {
				continue
			}
			if !tradeTimestamp(it.K, t, ms, true) {
				continue
			}
			n := int(math.Min(float64(rem), num(e[1])))
			e[1] = num(e[1]) - float64(n)
			out.It = tradeAppendItem(out.It, TradeItem{K: it.K, N: n, T: t})
			rem -= n
			if rem == 0 {
				break
			}
		}
		if rem != 0 {
			return out, bad
		}
	}
	if len(out.It) > tradeMaxOffers {
		return out, errors.New("물건은 한 번에 20칸까지만 올릴 수 있어요")
	}
	left := make([]any, 0, len(inv))
	eq := num(bag["eq"])
	keepEq := eq == 0
	for _, entry := range inv {
		e := entry.([]any)
		if num(e[1]) <= 0 {
			continue
		}
		left = append(left, e)
		if len(e) > 3 && num(e[3]) == eq {
			keepEq = true
		}
	}
	bag["inv"] = left
	if !keepEq {
		bag["eq"] = float64(0)
	}
	return out, nil
}

func tradeAdd(bag map[string]any, take TradeOffer) error {
	full := errors.New("가방 빈 칸이나 한 묶음의 여유가 부족해요 (최대 40칸)")
	g := num(bag["gold"]) + float64(take.G)
	if g > tradeMaxBalance {
		return errors.New("보유 금화 한도를 넘어요")
	}
	bag["gold"] = g
	res := bag["res"].(map[string]any)
	inv := bag["inv"].([]any)
	id := 0.0
	for _, entry := range inv {
		e := entry.([]any)
		if len(e) > 3 && num(e[3]) > id {
			id = num(e[3])
		}
	}
	for _, it := range take.It {
		if tradeResources[it.K] {
			n := num(res[it.K]) + float64(it.N)
			if n > tradeMaxBalance {
				return errors.New("보유 재료 한도를 넘어요")
			}
			res[it.K] = n
			continue
		}
		if tradeWeapon(it.K) {
			if it.N > tradeMaxSlots-len(inv) {
				return full
			}
			for j := 0; j < it.N; j++ {
				id++
				if id > 9007199254740990 {
					return full
				}
				inv = append(inv, []any{it.K, float64(1), it.T, id})
			}
			continue
		}
		merged := false
		for _, entry := range inv {
			e := entry.([]any)
			if e[0] == it.K && math.Abs(num(e[2])-it.T) < tradeMergeTime {
				n := num(e[1]) + float64(it.N)
				if n > tradeMaxStack {
					return full
				}
				// Same positive-number rounding and weighted age as bagAdd.
				e[2] = math.Floor((num(e[2])*num(e[1])+it.T*float64(it.N))/n + 0.5)
				e[1] = n
				merged = true
				break
			}
		}
		if !merged {
			if len(inv) >= tradeMaxSlots || it.N > tradeMaxStack {
				return full
			}
			inv = append(inv, []any{it.K, float64(it.N), it.T, float64(0)})
		}
	}
	bag["inv"] = inv
	return nil
}

func tradePrepare(s *TradeSess, now time.Time) (map[string]any, map[string]any, error) {
	a, err := tradeClone(s.A.user, now)
	if err != nil {
		return nil, nil, err
	}
	b, err := tradeClone(s.B.user, now)
	if err != nil {
		return nil, nil, err
	}
	if _, err = tradeRemove(a, s.Offer[0], now, true); err != nil {
		return nil, nil, err
	}
	if _, err = tradeRemove(b, s.Offer[1], now, true); err != nil {
		return nil, nil, err
	}
	if err = tradeAdd(a, s.Offer[1]); err != nil {
		return nil, nil, err
	}
	if err = tradeAdd(b, s.Offer[0]); err != nil {
		return nil, nil, err
	}
	return a, b, nil
}
