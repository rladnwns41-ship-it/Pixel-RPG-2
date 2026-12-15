package main

// 개발자 잠금: Firebase Realtime Database 의 config/lock 을 30초마다 읽어요.
//   config/lock/on    : true 면 잠금 (false 또는 없음 = 열림)
//   config/lock/msg   : 플레이어에게 보여줄 말 (예: "점검 중이에요 · 5시에 열려요")
//   config/lock/allow : { "<Firebase 사용자 UID>": true } → 잠겨 있어도 들어올 수 있는 사람 (개발자 본인 등)
// 서비스 계정 키가 없을 때는 환경 변수 LOCK=1, LOCK_MSG 로 대신 잠글 수 있어요.

import (
	"context"
	"os"
	"time"
)

type LockState struct {
	On    bool            `json:"on"`
	Msg   string          `json:"msg"`
	Allow map[string]bool `json:"allow"`
}

func (h *Hub) readLock() LockState {
	var l LockState
	if fb, ok := h.st.(*FBStore); ok {
		ctx, c := context.WithTimeout(context.Background(), 10*time.Second)
		defer c()
		if err := fb.db.NewRef("config/lock").Get(ctx, &l); err != nil {
			logf("잠금 설정 읽기 실패: %v", err)
			return h.lock // 못 읽으면 지난 상태 유지
		}
	} else {
		l.On = os.Getenv("LOCK") == "1"
		l.Msg = os.Getenv("LOCK_MSG")
	}
	l.Msg = clipRunes(l.Msg, 200)
	return l
}

func (h *Hub) pollLock() {
	for {
		time.Sleep(30 * time.Second)
		l := h.readLock()
		h.post(func() { h.setLock(l) })
	}
}

func (h *Hub) setLock(l LockState) {
	changed := l.On != h.lock.On || l.Msg != h.lock.Msg
	h.lock = l
	if !changed {
		return
	}
	logf("잠금 상태: on=%v msg=%q", l.On, l.Msg)
	for c := range h.clients {
		c.msg(h.lockMsg(c))
	}
}

func (h *Hub) locked(c *Client) bool { return h.lock.On && !h.lock.Allow[c.uid] }

func (h *Hub) lockMsg(c *Client) map[string]any {
	return map[string]any{"t": "lock", "on": h.locked(c), "msg": h.lock.Msg}
}
