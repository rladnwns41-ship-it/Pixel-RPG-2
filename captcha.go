package main

// 회원가입 캡차 (qycapcha)
// - API 키는 환경변수 QYCAPTCHA_KEY 에만 둬요 (코드·브라우저에 절대 안 나감)
// - 가입은 서버가 캡차를 확인한 뒤 Firebase 계정을 직접 만들어요 (브라우저가 마음대로 계정을 못 만들게)
// - 키가 없으면 캡차 없이 예전처럼 브라우저에서 가입해요

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"os"
	"regexp"
	"strings"
	"sync"
	"time"

	"firebase.google.com/go/v4/auth"
)

const qyBase = "https://qycapcha.vercel.app"
const idDomain = "@no-name-survival.player" // net.js 의 ID_DOMAIN 과 같아야 해요

// 이 시각 전에 만들어진 계정은 캡차 없이 가입했어도 들어올 수 있어요 (도입 전 가입자 보호)
var capCutoff = time.Date(2026, 12, 26, 11, 0, 0, 0, time.UTC)

var reID = regexp.MustCompile(`^[a-z0-9_]{4,16}$`)

func qyKey() string   { return strings.TrimSpace(os.Getenv("QYCAPTCHA_KEY")) }
func qyMock() bool    { return os.Getenv("DEV") == "1" && os.Getenv("QYCAPTCHA_MOCK") == "1" }
func captchaOn() bool { return qyKey() != "" || qyMock() }

// 계정 만들기·생성 시각 확인 (Firebase 서비스 계정이 있을 때만)
type userAdmin interface {
	CreateUser(email, pw string) (string, error)
	CreatedAt(uid string) (time.Time, error)
}

var errExists = errors.New("exists")

func (f *FBStore) CreateUser(email, pw string) (string, error) {
	ctx, c := cctx()
	defer c()
	u, err := f.auth.CreateUser(ctx, (&auth.UserToCreate{}).Email(email).Password(pw))
	if err != nil {
		if auth.IsEmailAlreadyExists(err) {
			return "", errExists
		}
		return "", err
	}
	return u.UID, nil
}

func (f *FBStore) CreatedAt(uid string) (time.Time, error) {
	ctx, c := cctx()
	defer c()
	u, err := f.auth.GetUser(ctx, uid)
	if err != nil {
		return time.Time{}, err
	}
	return time.UnixMilli(u.UserMetadata.CreationTimestamp), nil
}

// 개발용 가짜 계정
func (s *MemStore) CreateUser(email, pw string) (string, error) {
	k := "devacct/" + strings.TrimSuffix(email, idDomain)
	if _, ok, _ := s.Get(k); ok {
		return "", errExists
	}
	s.Set(k, "1")
	return "devnew" + strings.TrimSuffix(email, idDomain), nil
}
func (s *MemStore) CreatedAt(uid string) (time.Time, error) { return time.Now(), nil }

// ───── 너무 자주 못 부르게 (IP 마다 1분에 몇 번) ─────
type rateLim struct {
	mu sync.Mutex
	m  map[string][]time.Time
}

func (r *rateLim) allow(key string, n int, per time.Duration) bool {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.m == nil {
		r.m = map[string][]time.Time{}
	}
	now := time.Now()
	v := r.m[key][:0]
	for _, t := range r.m[key] {
		if now.Sub(t) < per {
			v = append(v, t)
		}
	}
	if len(v) >= n {
		r.m[key] = v
		return false
	}
	r.m[key] = append(v, now)
	if len(r.m) > 5000 { // 메모리 정리
		for k, ts := range r.m {
			if len(ts) == 0 || now.Sub(ts[len(ts)-1]) > per {
				delete(r.m, k)
			}
		}
	}
	return true
}

var capRL, signRL rateLim

// 기기 구분용 쿠키 (같은 와이파이 친구끼리 구분)
func deviceID(w http.ResponseWriter, r *http.Request) string {
	if c, err := r.Cookie("device"); err == nil && len(c.Value) >= 16 && len(c.Value) <= 64 {
		return c.Value
	}
	b := make([]byte, 16)
	rand.Read(b)
	id := hex.EncodeToString(b)
	http.SetCookie(w, &http.Cookie{Name: "device", Value: id, Path: "/", MaxAge: 400 * 24 * 3600, HttpOnly: true, Secure: os.Getenv("RENDER") != "", SameSite: http.SameSiteLaxMode})
	return id
}

var qyHTTP = &http.Client{Timeout: 10 * time.Second}

func qyCall(path string, body map[string]any, out any) (int, error) {
	bs, _ := json.Marshal(body)
	req, _ := http.NewRequestWithContext(context.Background(), "POST", qyBase+path, bytes.NewReader(bs))
	req.Header.Set("Authorization", "Bearer "+qyKey())
	req.Header.Set("Content-Type", "application/json")
	res, err := qyHTTP.Do(req)
	if err != nil {
		return 0, err
	}
	defer res.Body.Close()
	rb, _ := io.ReadAll(io.LimitReader(res.Body, 1<<16))
	if out != nil {
		json.Unmarshal(rb, out)
	}
	if res.StatusCode >= 300 {
		return res.StatusCode, errors.New(strings.TrimSpace(string(rb)))
	}
	return res.StatusCode, nil
}

func jsonOut(w http.ResponseWriter, code int, v any) {
	secHeaders(w)
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(code)
	json.NewEncoder(w).Encode(v)
}

// GET/POST /api/captcha → { off } 또는 { token, image, answer(미끼), expiresIn }
func captchaHandler(w http.ResponseWriter, r *http.Request) {
	if !captchaOn() {
		jsonOut(w, 200, map[string]any{"off": true})
		return
	}
	ip := clientIP(r)
	dev := deviceID(w, r)
	if !capRL.allow(ip, 8, time.Minute) {
		jsonOut(w, 429, map[string]any{"err": "limited"})
		return
	}
	if qyMock() {
		jsonOut(w, 200, map[string]any{"token": "mock", "image": "/assets/ui/wood/button_normal.png", "answer": "0000", "expiresIn": 180})
		return
	}
	var o struct {
		Token     string `json:"token"`
		Image     string `json:"image"`
		Decoy     any    `json:"decoy"`
		ExpiresIn int    `json:"expiresIn"`
		Error     string `json:"error"`
	}
	code, err := qyCall("/api/captcha", map[string]any{"clientIp": ip, "clientId": dev, "style": 0}, &o)
	if err != nil {
		log.Printf("captcha 발급 실패 %d: %v", code, err)
		if code == 429 {
			jsonOut(w, 429, map[string]any{"err": "limited"})
		} else {
			jsonOut(w, 502, map[string]any{"err": "fail"})
		}
		return
	}
	if !strings.HasPrefix(o.Image, qyBase+"/") { // 이미지 주소는 qycapcha 것만
		log.Printf("captcha 이미지 주소 이상: %q", o.Image)
		jsonOut(w, 502, map[string]any{"err": "fail"})
		return
	}
	jsonOut(w, 200, map[string]any{"token": o.Token, "image": o.Image, "answer": o.Decoy, "expiresIn": o.ExpiresIn})
}

// POST /api/signup { id, pw, token, captcha, confirm } → { ok } / { captcha: wrong|expired|required } / { err }
func signupHandler(h *Hub) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "POST" {
			jsonOut(w, 405, map[string]any{"err": "method"})
			return
		}
		ua, ok := h.st.(userAdmin)
		if !captchaOn() || !ok {
			jsonOut(w, 200, map[string]any{"off": true})
			return
		}
		ip := clientIP(r)
		dev := deviceID(w, r)
		if !signRL.allow(ip, 10, time.Minute) {
			jsonOut(w, 429, map[string]any{"err": "limited"})
			return
		}
		var in struct {
			ID      string `json:"id"`
			Pw      string `json:"pw"`
			Token   string `json:"token"`
			Captcha string `json:"captcha"`
			Confirm string `json:"confirm"`
		}
		if err := json.NewDecoder(io.LimitReader(r.Body, 4096)).Decode(&in); err != nil {
			jsonOut(w, 400, map[string]any{"err": "bad"})
			return
		}
		in.ID = strings.ToLower(strings.TrimSpace(in.ID))
		if !reID.MatchString(in.ID) || len(in.Pw) < 6 || len(in.Pw) > 64 {
			jsonOut(w, 400, map[string]any{"err": "bad"})
			return
		}
		ans := strings.TrimSpace(in.Captcha)
		if ans == "" {
			jsonOut(w, 400, map[string]any{"captcha": "required"})
			return
		}
		// 캡차 확인
		if qyMock() {
			if in.Token != "mock" || ans != "1234" {
				jsonOut(w, 400, map[string]any{"captcha": "wrong"})
				return
			}
		} else {
			var v struct {
				OK     bool   `json:"ok"`
				Result string `json:"result"`
				Reason string `json:"reason"`
			}
			code, err := qyCall("/api/verify", map[string]any{"token": in.Token, "answer": ans, "confirm": in.Confirm, "clientIp": ip, "clientId": dev}, &v)
			if v.Result == "" && err != nil {
				log.Printf("captcha 확인 실패 %d: %v", code, err)
				if code == 429 {
					jsonOut(w, 429, map[string]any{"err": "limited"})
				} else {
					jsonOut(w, 502, map[string]any{"err": "fail"})
				}
				return
			}
			if !v.OK || v.Result != "ok" {
				if v.Reason != "" {
					log.Printf("captcha 불통과 %s: %s (%s)", v.Result, v.Reason, ip)
				}
				res := v.Result
				if res != "wrong" && res != "expired" && res != "required" {
					res = "wrong"
				}
				jsonOut(w, 400, map[string]any{"captcha": res})
				return
			}
		}
		// 계정 만들기
		uid, err := ua.CreateUser(in.ID+idDomain, in.Pw)
		if err == errExists {
			jsonOut(w, 409, map[string]any{"err": "exists"})
			return
		}
		if err != nil {
			log.Printf("가입 실패: %v", err)
			jsonOut(w, 500, map[string]any{"err": "fail"})
			return
		}
		if err := h.st.Set("capok/"+uid, "1"); err != nil {
			log.Printf("capok 기록 실패 %s: %v", uid, err)
		}
		jsonOut(w, 200, map[string]any{"ok": true})
	}
}

// 새 계정(게임 기록 없음)이 캡차 가입을 거쳤는지 (도입 전 계정은 통과)
func (h *Hub) newUserAllowed(uid string) bool {
	if !captchaOn() || (os.Getenv("DEV") == "1" && strings.HasPrefix(uid, "dev")) {
		return true
	}
	ua, ok := h.st.(userAdmin)
	if !ok {
		return true
	}
	if _, ok, err := h.st.Get("capok/" + uid); err != nil || ok {
		return true // 저장소 오류면 막지 않아요
	}
	t, err := ua.CreatedAt(uid)
	if err != nil {
		return true
	}
	return t.Before(capCutoff)
}
