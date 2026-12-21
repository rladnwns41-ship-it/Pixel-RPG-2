package main

// 개발자 잠금: Firebase Realtime Database 의 config/lock 을 30초마다 읽어요.
//   config/lock/on    : true 면 잠금 (false 또는 없음 = 열림)
//   config/lock/msg   : 플레이어에게 보여줄 말 (예: "점검 중이에요 · 5시에 열려요")
//   config/lock/allow : { "<Firebase 사용자 UID>": true } → 잠겨 있어도 들어올 수 있는 사람 (개발자 본인 등)
// 서비스 계정 키가 없을 때는 환경 변수 LOCK=1, LOCK_MSG 로 대신 잠글 수 있어요.

import (
	"context"
	"crypto/subtle"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"sync/atomic"
	"time"
)

type LockState struct {
	On    bool              `json:"on"`
	Msg   string            `json:"msg"`
	Allow map[string]bool   `json:"allow"`
	Ban   map[string]string `json:"ban"` // 정지된 계정(브라우저) uid → 화면에 띄울 글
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
	} else if m := manualLock.Load(); m != nil { // 관리자가 직접 잠그거나 푼 뒤에는 그 값을 따라요
		l = *m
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
	changed := l.On != h.lock.On || l.Msg != h.lock.Msg || fmt.Sprint(l.Ban) != fmt.Sprint(h.lock.Ban)
	h.lock = l
	if !changed {
		return
	}
	logf("잠금 상태: on=%v msg=%q", l.On, l.Msg)
	for c := range h.clients {
		c.msg(h.lockMsg(c))
	}
}

func (h *Hub) banned(c *Client) bool { return c.uid != "" && h.lock.Ban[c.uid] != "" }

func (h *Hub) locked(c *Client) bool { return h.banned(c) || (h.lock.On && !h.lock.Allow[c.uid]) }

func (h *Hub) lockMsg(c *Client) map[string]any {
	if h.banned(c) {
		return map[string]any{"t": "lock", "on": true, "msg": h.lock.Ban[c.uid], "ban": true}
	}
	return map[string]any{"t": "lock", "on": h.locked(c), "msg": h.lock.Msg}
}

// 관리자 파일(config/cmd)에서: 잠금 글 바꾸기 · 잠그기/풀기 · 정지/정지 풀기
func (h *Hub) adminLock(k, uid, msg string) string {
	l := h.lock
	ban := map[string]string{}
	for u, m := range l.Ban {
		ban[u] = m
	}
	l.Ban = ban
	msg = clipRunes(strings.TrimSpace(msg), 200)
	switch k {
	case "lock":
		l.On = true
		if msg != "" {
			l.Msg = msg
		}
	case "unlock":
		l.On = false
	case "lockmsg":
		l.Msg = msg
	case "ban":
		if uid == "" || len(uid) > 128 {
			return "실패: uid가 비었어요"
		}
		if msg == "" {
			msg = "정지된 계정이에요"
		}
		ban[uid] = msg
	case "unban":
		if ban[uid] == "" {
			return "실패: 정지된 uid가 아니에요"
		}
		delete(ban, uid)
	}
	h.setLock(l)
	cp := l
	manualLock.Store(&cp)
	if fb, ok := h.st.(*FBStore); ok {
		go func() {
			ctx, c := context.WithTimeout(context.Background(), 10*time.Second)
			defer c()
			if err := fb.db.NewRef("config/lock").Update(ctx, map[string]any{"on": l.On, "msg": l.Msg, "ban": l.Ban}); err != nil {
				logf("잠금 저장 실패: %v", err)
			}
		}()
	}
	h.logE(nil, "admin", fmt.Sprintf("관리자 %s %s %s", k, uid, msg), nil)
	switch k {
	case "lock":
		return "서버를 잠갔어요 · 화면 글: " + l.Msg
	case "unlock":
		return "잠금을 풀었어요"
	case "lockmsg":
		return "잠금 화면 글을 바꿨어요: " + l.Msg
	case "ban":
		n := 0
		for c := range h.clients {
			if c.uid == uid {
				n++
			}
		}
		return fmt.Sprintf("정지했어요 (지금 접속 중 %d개 창)", n)
	}
	return "정지를 풀었어요"
}

// ───────── 관리자 즉시 잠금 (/admin/lock) ─────────
// Render 환경 변수 ADMIN_KEY 가 있어야 켜져요. 관리자 PC 의 lock_hotkey.py 가 이 주소를 불러요.
//   GET  /admin/lock                    → 지금 상태
//   POST /admin/lock {"on":true,"msg":""} → 바로 잠금/풀기 (Firebase config/lock 에도 저장)

var manualLock atomic.Pointer[LockState] // 서비스 계정이 없을 때(LOCK 환경 변수 모드) 수동 잠금 기억

func adminLockHandler(h *Hub) http.HandlerFunc {
	key := os.Getenv("ADMIN_KEY")
	return func(w http.ResponseWriter, r *http.Request) {
		secHeaders(w)
		w.Header().Set("Cache-Control", "no-store")
		if len(key) < 16 {
			http.NotFound(w, r)
			return
		}
		got := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
		if subtle.ConstantTimeCompare([]byte(got), []byte(key)) != 1 {
			time.Sleep(time.Second) // 마구 맞혀보기 늦추기
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			return
		}
		cur := make(chan LockState, 1)
		if r.Method == http.MethodPost {
			var in struct {
				On  bool   `json:"on"`
				Msg string `json:"msg"`
			}
			if json.NewDecoder(io.LimitReader(r.Body, 4096)).Decode(&in) != nil {
				http.Error(w, "bad json", http.StatusBadRequest)
				return
			}
			msg := clipRunes(strings.TrimSpace(in.Msg), 200)
			h.post(func() {
				l := LockState{On: in.On, Msg: msg, Allow: h.lock.Allow, Ban: h.lock.Ban}
				h.setLock(l)
				cp := l
				manualLock.Store(&cp)
				if fb, ok := h.st.(*FBStore); ok { // 30초마다 읽는 값도 같게 맞춰 둬요
					go func() {
						ctx, c := context.WithTimeout(context.Background(), 10*time.Second)
						defer c()
						if err := fb.db.NewRef("config/lock").Update(ctx, map[string]any{"on": in.On, "msg": msg}); err != nil {
							logf("잠금 저장 실패: %v", err)
						}
					}()
				}
				cur <- l
			})
		} else if r.Method == http.MethodGet {
			h.post(func() { cur <- h.lock })
		} else {
			http.Error(w, "method", http.StatusMethodNotAllowed)
			return
		}
		select {
		case l := <-cur:
			json.NewEncoder(w).Encode(map[string]any{"on": l.On, "msg": l.Msg})
		case <-time.After(5 * time.Second):
			http.Error(w, "timeout", http.StatusGatewayTimeout)
		}
	}
}
