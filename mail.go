package main

// 우편함: 관리자 지급·게임 보상을 서버가 들고 있다가, 게임 화면이 「받았어요(agiveok)」라고
// 확인해 줄 때까지 지우지 않아요. 접속이 끊기거나 가방이 꽉 차도 다음에 꼭 다시 보내요.

import (
	"encoding/json"
	"fmt"
)

type MailIt struct {
	ID string `json:"id"`
	GiveIt
	M    string  `json:"m,omitempty"`
	Done float64 `json:"done,omitempty"` // 일부만 받았을 때 받은 개수 (가방이 꽉 찬 경우)
}

var mailSeq int64

// 저장 기록(JSON 문자열)에서 유저를 만들어요. 기록이 있는데 못 읽으면 bad=true (새 캐릭터로 덮어쓰지 않게)
func (h *Hub) userFromRaw(uid, raw string, ok bool) *User {
	u := &User{uid: uid, pid: pidOf(uid), counts: map[string]float64{}, allow: map[string]float64{}, gain: map[string]float64{}, budT: timeNow(), budRaw: 60, budGem: 3, budBar: 10, budGold: 3000}
	if !ok || raw == "" || raw == "null" {
		return u
	}
	var rec map[string]json.RawMessage
	if json.Unmarshal([]byte(raw), &rec) != nil {
		u.bad = true
		return u
	}
	var tr float64
	if json.Unmarshal(rec["tradeRev"], &tr) == nil {
		u.tradeRev = int(tr)
	}
	if b, has := rec["save"]; has && string(b) != `""` && string(b) != "null" {
		var ss string
		var m map[string]any
		if json.Unmarshal(b, &ss) == nil && ss != "" && json.Unmarshal([]byte(ss), &m) == nil {
			u.save, u.saveRaw, u.hasSave = m, ss, true
			u.counts = countsOf(m)
		} else {
			u.bad = true
		}
	}
	var pbs string
	if json.Unmarshal(rec["pb"], &pbs) == nil && pbs != "" {
		var pb PB
		if json.Unmarshal([]byte(pbs), &pb) == nil {
			u.pb = pb
			u.builds = parseBuilds(pb.L)
			h.dropRazed(u)
		}
	}
	var gain map[string]any
	if json.Unmarshal(rec["gain"], &gain) == nil {
		for k, v := range gain {
			u.gain[k] = num(v)
		}
	}
	var mail []MailIt
	if json.Unmarshal(rec["mail"], &mail) == nil {
		for _, it := range mail {
			if it.ID != "" && len(giveOK([]GiveIt{it.GiveIt})) == 1 {
				u.mail = append(u.mail, it)
			}
		}
	}
	return u
}

func (h *Hub) mailAdd(u *User, l []GiveIt, m string) {
	for _, it := range l {
		mailSeq++
		u.mail = append(u.mail, MailIt{ID: fmt.Sprintf("%d_%d", nowMs(), mailSeq), GiveIt: it, M: m})
		switch {
		case it.Kind == "res" || (it.Kind == "inv" && it.K == "gem"):
			u.gain[it.K] += it.N
		case it.Kind == "etc" && it.K == "gold":
			u.gain["g"] += it.N
		case it.Kind == "etc" && it.K == "lv":
			u.lvOK = true
		}
	}
	if len(u.mail) > 300 {
		u.mail = u.mail[len(u.mail)-300:]
	}
	u.dirty = true
	if u.client != nil {
		h.sendMail(u.client)
	}
}

func (h *Hub) sendMail(c *Client) {
	u := c.user
	if u == nil || len(u.mail) == 0 {
		return
	}
	c.msg(map[string]any{"t": "agive", "l": u.mail, "m": u.mail[len(u.mail)-1].M})
}

// ids: "id" = 다 받음, ["id", 받은 개수] = 일부만 받음 (나머지는 우편함에 남아요)
func (h *Hub) mailAck(c *Client, ids []json.RawMessage) {
	u := c.user
	if u == nil || len(ids) == 0 {
		return
	}
	done, part := map[string]bool{}, map[string]float64{}
	for _, raw := range ids {
		var id string
		if json.Unmarshal(raw, &id) == nil {
			done[id] = true
			continue
		}
		var pr []any
		if json.Unmarshal(raw, &pr) == nil && len(pr) == 2 {
			if id, ok := pr[0].(string); ok {
				part[id] = num(pr[1])
			}
		}
	}
	keep := u.mail[:0]
	n := 0
	for _, it := range u.mail {
		if done[it.ID] {
			n++
			continue
		}
		if d, ok := part[it.ID]; ok && d > it.Done {
			it.Done = d
			u.dirty = true
			if it.Done >= it.N {
				n++
				continue
			}
		}
		keep = append(keep, it)
	}
	u.mail = keep
	if n > 0 {
		u.dirty = true
		h.logE(c, "admin", fmt.Sprintf("우편함 %d개 받음", n), nil)
	}
}

func (h *Hub) adminGive(uid string, l []GiveIt) string {
	l = giveOK(l)
	if len(l) == 0 {
		return "실패: 줄 것이 없어요"
	}
	b, _ := json.Marshal(l)
	if u := h.users[uid]; u != nil {
		h.mailAdd(u, l, "관리자가 보냈어요")
		if u.client != nil {
			h.logE(u.client, "admin", "관리자가 줌 "+string(b), nil)
			return "접속 중이라 바로 보냈어요 (게임 화면이 받으면 확인 기록이 남아요)"
		}
		h.logE(nil, "admin", nameOf(u)+"에게 줌 (우편함) "+string(b), nil)
		if u.hasSave {
			h.flushUser(u, true)
		}
		return "우편함에 넣었어요 · 다음에 접속하면 바로 받아요"
	}
	go func() {
		raw, ok, err := h.st.Get("users/" + uid)
		h.post(func() {
			if err != nil || !ok {
				logf("관리자 지급: %s 기록을 못 읽었어요 (없거나 오류): %v", uid, err)
				return
			}
			u := h.users[uid]
			if u == nil {
				u = h.userFromRaw(uid, raw, ok)
				if u.bad {
					logf("관리자 지급: %s 기록이 깨져 있어 우편함에 못 넣었어요", uid)
					return
				}
				h.users[uid] = u
			}
			h.mailAdd(u, l, "관리자가 보냈어요")
			h.logE(nil, "admin", nameOf(u)+"에게 줌 (우편함) "+string(b), nil)
			if u.hasSave && u.client == nil {
				h.flushUser(u, true)
			}
		})
	}()
	return "우편함에 넣었어요 · 다음에 접속하면 바로 받아요"
}

// 게임 보상: 같은 우편함 길로 (접속 중이면 바로, 아니면 다음 접속 때)
func (h *Hub) giveTo(pid string, l []GiveIt, m string) {
	l = giveOK(l)
	if len(l) == 0 {
		return
	}
	b, _ := json.Marshal(l)
	for _, u := range h.users {
		if u.pid == pid {
			h.mailAdd(u, l, m)
			h.logE(u.client, "reward", nameOf(u)+" "+m+" "+string(b), nil)
			if u.client == nil && u.hasSave {
				h.flushUser(u, true)
			}
			return
		}
	}
}
