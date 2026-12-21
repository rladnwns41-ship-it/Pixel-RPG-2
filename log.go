package main

// 관리자용 행동 기록: logs/<날짜(한국 시간)>/<시각_번호> = JSON
// 관리자 파일(give_pip.py)의 「로그 보기」에서 읽어요. 14일 지난 날짜는 지워요.

import (
	"encoding/json"
	"fmt"
	"math"
	"math/rand"
	"strings"
	"time"
)

type LogE struct {
	At int64              `json:"at"`
	U  string             `json:"u,omitempty"` // 계정 uid
	N  string             `json:"n,omitempty"` // 닉네임
	K  string             `json:"k"`           // 종류
	D  string             `json:"d,omitempty"` // 설명
	C  map[string]float64 `json:"c,omitempty"` // 아이템 변화 (키 → 개수)
}

var (
	logQ   = make(chan [2]string, 8000)
	logSeq int
	logDay string
)

func (h *Hub) startLogger() {
	go func() {
		for e := range logQ {
			if e[1] == "" {
				_ = h.st.Del(e[0])
			} else {
				_ = h.st.Set(e[0], e[1])
			}
		}
	}()
}

func nameOf(u *User) string {
	if u == nil || u.save == nil {
		return ""
	}
	if s, ok := u.save["name"].(string); ok {
		return s
	}
	return ""
}

func (h *Hub) nameByPid(pid string) string {
	if c := h.clientByPid(pid); c != nil {
		return nameOf(c.user)
	}
	for _, u := range h.users {
		if u.pid == pid {
			return nameOf(u)
		}
	}
	return pid
}

// 허브 고루틴 안에서만 불러요
func (h *Hub) logE(c *Client, k, d string, cm map[string]float64) {
	now := time.Now()
	day := now.In(kst).Format("2006-01-02")
	if day != logDay {
		if logDay != "" {
			old := now.In(kst).AddDate(0, 0, -14).Format("2006-01-02")
			select {
			case logQ <- [2]string{"logs/" + old, ""}:
			default:
			}
		}
		logDay = day
	}
	e := LogE{At: now.UnixMilli(), K: k, D: d, C: cm}
	if c != nil {
		e.U, e.N = c.uid, nameOf(c.user)
		if e.N == "" && len(c.uid) >= 6 {
			e.N = "(이름 없음 " + c.uid[:6] + ")"
		}
	}
	b, err := json.Marshal(e)
	if err != nil {
		return
	}
	logSeq = (logSeq + 1) % 1000
	select {
	case logQ <- [2]string{fmt.Sprintf("logs/%s/%d_%03d", day, e.At, logSeq), string(b)}:
	default: // 너무 밀리면 버려요 (게임이 먼저)
	}
}

// 저장할 때마다 가방·재료·골드가 어떻게 바뀌었는지
func (h *Hub) logDiff(c *Client, old, nw map[string]float64) {
	if old == nil {
		return
	}
	cm := map[string]float64{}
	for k, v := range nw {
		if d := v - old[k]; d != 0 {
			cm[k] = d
		}
	}
	for k, v := range old {
		if _, ok := nw[k]; !ok && v != 0 {
			cm[k] = -v
		}
	}
	if len(cm) > 0 {
		h.logE(c, "bag", "", cm)
	}
}

var clientLogK = map[string]string{"eat": "먹기", "use": "사용", "die": "죽음", "clog": "싸우다 나감", "job": "변신", "build": "건설", "enh": "강화", "kill": "처치",
	"lvup": "레벨업", "quest": "퀘스트", "tame": "길들이기", "chest": "보물상자", "fish": "낚시", "craft": "제작", "cave": "동굴", "tribe": "부족", "merchant": "암상인", "boat": "배"}

func (h *Hub) onClientLog(c *Client, k, s string) {
	if _, ok := clientLogK[k]; !ok {
		return
	}
	if time.Since(c.logAt) > time.Minute {
		c.logAt, c.logN = time.Now(), 0
	}
	c.logN++
	if c.logN > 60 {
		return
	}
	s = strings.TrimSpace(s)
	if len([]rune(s)) > 120 {
		s = string([]rune(s)[:120])
	}
	h.logE(c, k, s, nil)
}

func toF(m map[string]int) map[string]float64 {
	out := map[string]float64{}
	for k, v := range m {
		out[k] = float64(v)
	}
	return out
}

// ───── 관리자 아이템 주기 (give_pip.py → config/cmd k=give) ─────
type GiveIt struct {
	Kind string  `json:"kind"` // res · etc · inv · kit
	K    string  `json:"k"`
	N    float64 `json:"n"`
}

func giveOK(l []GiveIt) []GiveIt {
	var out []GiveIt
	for _, it := range l {
		if it.K == "" || len(it.K) > 32 || it.N == 0 || math.Abs(it.N) > 1e7 {
			continue
		}
		switch it.Kind {
		case "res", "etc", "inv", "kit":
			out = append(out, it)
		}
	}
	return out
}

func applyGive(s map[string]any, l []GiveIt) {
	mp := func(k string) map[string]any {
		m, ok := s[k].(map[string]any)
		if !ok {
			m = map[string]any{}
			s[k] = m
		}
		return m
	}
	now := float64(time.Now().UnixMilli())
	for _, it := range l {
		switch it.Kind {
		case "res":
			r := mp("res")
			r[it.K] = num(r[it.K]) + it.N
		case "kit":
			r := mp("kit")
			r[it.K] = num(r[it.K]) + it.N
		case "etc":
			switch it.K {
			case "gold":
				s["gold"] = num(s["gold"]) + it.N
			case "enh":
				s["enh"] = math.Max(0, math.Min(30, it.N))
			case "lv":
				s["lv"] = math.Max(1, math.Min(200, it.N))
				s["exp"] = 0.0
			case "exp":
				s["exp"] = math.Max(0, num(s["exp"])+it.N)
			default:
				r := mp("pots")
				r[it.K] = num(r[it.K]) + it.N
			}
		case "inv":
			inv, _ := s["inv"].([]any)
			if strings.HasPrefix(it.K, "c_") {
				for i := 0; i < int(it.N); i++ {
					inv = append(inv, []any{it.K, 1.0, now, float64(rand.Intn(990000) + 10000)})
				}
			} else {
				inv = append(inv, []any{it.K, it.N, now, 0.0})
			}
			s["inv"] = inv
		}
	}
}

func (h *Hub) adminGive(uid string, l []GiveIt) string {
	l = giveOK(l)
	u := h.users[uid]
	if len(l) == 0 {
		return "실패: 줄 것이 없어요"
	}
	b, _ := json.Marshal(l)
	if u == nil || !u.hasSave {
		return "offline"
	}
	if c := u.client; c != nil {
		for _, it := range l {
			if it.Kind == "res" {
				u.gain[it.K] += it.N
			} else if it.Kind == "etc" && it.K == "gold" {
				u.gain["g"] += it.N
			}
		}
		c.msg(map[string]any{"t": "agive", "l": l, "m": "관리자가 보냈어요"})
		h.logE(c, "admin", "관리자가 줌 "+string(b), nil)
		return "접속 중이라 게임 화면으로 바로 보냈어요"
	}
	applyGive(u.save, l)
	u.saveRaw = string(mj(u.save))
	u.counts = countsOf(u.save)
	u.dirty = true
	h.flushUser(u, true)
	h.logE(nil, "admin", nameOf(u)+"에게 줌 "+string(b), nil)
	return "서버가 들고 있던 기록에 넣고 저장했어요"
}

// 게임 보상: 접속 중이면 화면으로, 서버가 들고 있으면 기록에 (관리자 주기와 같은 길)
func (h *Hub) giveTo(pid string, l []GiveIt, m string) {
	l = giveOK(l)
	if len(l) == 0 {
		return
	}
	b, _ := json.Marshal(l)
	for c := range h.clients {
		if c.pid == pid && c.user != nil {
			for _, it := range l {
				if it.Kind == "res" {
					c.user.gain[it.K] += it.N
				} else if it.Kind == "etc" && it.K == "gold" {
					c.user.gain["g"] += it.N
				}
			}
			c.msg(map[string]any{"t": "agive", "l": l, "m": m})
			h.logE(c, "reward", m+" "+string(b), nil)
			return
		}
	}
	for _, u := range h.users {
		if u.pid == pid && u.hasSave {
			applyGive(u.save, l)
			u.saveRaw = string(mj(u.save))
			u.counts = countsOf(u.save)
			u.dirty = true
			h.flushUser(u, true)
			h.logE(nil, "reward", nameOf(u)+" (나가 있음) "+m+" "+string(b), nil)
			return
		}
	}
}
