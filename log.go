package main

// 관리자용 행동 기록: logs/<날짜(한국 시간)>/<시각_번호> = JSON
// 관리자 파일(give_pip.py)의 「로그 보기」에서 읽어요. 14일 지난 날짜는 지워요.

import (
	"encoding/json"
	"fmt"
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

var clientLogK = map[string]string{"eat": "먹기", "use": "사용", "die": "죽음", "clog": "싸우다 나감", "job": "변신", "build": "건설", "enh": "강화", "kill": "처치"}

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
