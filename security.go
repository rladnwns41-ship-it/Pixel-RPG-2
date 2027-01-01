package main

// 보안: 메시지 속도 제한 · IP당 접속 수 · 로그인 제한 시간 · 순간이동 감지 · 서버 쪽 채팅/이름 필터

import (
	"net"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

// ───── 메시지 속도 제한 (토큰 버킷) ─────
type bucket struct {
	tok   float64
	last  time.Time
	drops int
	dropT time.Time
}

const (
	bucketRate = 40.0  // 초당 보충
	bucketCap  = 120.0 // 한 번에 몰아서 보낼 수 있는 양
)

// true = 처리, false = 버림. 10초 동안 1500개 넘게 버려지면 kick=true
func (b *bucket) take(now time.Time) (ok, kick bool) {
	if b.last.IsZero() {
		b.tok, b.last = bucketCap, now
	}
	b.tok += now.Sub(b.last).Seconds() * bucketRate
	if b.tok > bucketCap {
		b.tok = bucketCap
	}
	b.last = now
	if b.tok >= 1 {
		b.tok--
		return true, false
	}
	if now.Sub(b.dropT) > 10*time.Second {
		b.drops, b.dropT = 0, now
	}
	b.drops++
	return false, b.drops > 1500
}

// ───── IP당 동시 접속 ─────
type ipLimiter struct {
	mu sync.Mutex
	n  map[string]int
}

var ipLim = &ipLimiter{n: map[string]int{}}

const maxConnPerIP = 32 // 학교·PC방·휴대폰 데이터는 한 IP를 여럿이 같이 써요

func clientIP(r *http.Request) string {
	if f := r.Header.Get("X-Forwarded-For"); f != "" { // Render 프록시가 붙여줘요
		return strings.TrimSpace(strings.Split(f, ",")[0])
	}
	h, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return h
}

func (l *ipLimiter) acquire(ip string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.n[ip] >= maxConnPerIP {
		return false
	}
	l.n[ip]++
	return true
}

func (l *ipLimiter) release(ip string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.n[ip]--; l.n[ip] <= 0 {
		delete(l.n, ip)
	}
}

// ───── HTTP 보안 헤더 ─────
func secHeaders(w http.ResponseWriter) {
	h := w.Header()
	h.Set("X-Content-Type-Options", "nosniff")
	h.Set("X-Frame-Options", "DENY")
	h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
	h.Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
	h.Set("Content-Security-Policy", "default-src 'self'; "+
		"script-src 'self' https://www.gstatic.com https://ad47.onrender.com; "+ // ad47: 광고 스크립트
		"style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "+
		"font-src 'self' https://cdn.jsdelivr.net data:; "+
		"img-src 'self' data: blob: https:; media-src 'self' blob: https:; "+ // 광고 이미지·영상 (https 어디든)
		"connect-src 'self' wss: https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.gstatic.com https://firestore.googleapis.com; "+ // firestore: 광고 목록·노출 기록
		"frame-src https://*.firebaseapp.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")
}

// ───── 채팅·이름 필터 (게임 쪽 필터를 고친 클라이언트도 막기) ─────
var badWords = []string{"시발", "씨발", "씨바", "시바", "쒸발", "씹", "ㅅㅂ", "ㅆㅂ", "ㅅ1ㅂ", "병신", "븅신", "빙신", "ㅂㅅ", "ㅄ", "좆", "존나", "졸라", "ㅈㄴ", "개새", "개색", "개세", "새끼", "섀끼", "ㅅㄲ", "지랄", "ㅈㄹ", "닥쳐", "꺼져", "미친", "미쳤냐", "ㅁㅊ", "엠창", "느금", "니애미", "니미", "애미", "애비", "에미", "애자", "한남", "김치녀", "된장녀", "틀딱", "급식충", "찐따", "장애새", "등신", "호로", "후레", "fuck", "fck", "shit", "bitch", "asshole", "dick", "porn", "섹스", "sex", "보지", "자지", "야동", "창녀", "걸레", "죽어라", "자살"}

var infoRe = []*regexp.Regexp{
	regexp.MustCompile(`01[016789][\s.-]?\d{3,4}[\s.-]?\d{4}`),
	regexp.MustCompile(`\d{2,3}[\s.-]\d{3,4}[\s.-]\d{4}`),
	regexp.MustCompile(`(초|중|고)등?학교`),
	regexp.MustCompile(`\d+\s*학년\s*\d+\s*반`),
	regexp.MustCompile(`(?i)인스타|insta|ig\s*:|페북|facebook|카톡|kakao|오픈채팅|디스코드|discord|틱톡|tiktok|디엠`),
	regexp.MustCompile(`(?i)@[a-z0-9_.]{3,}`),
	regexp.MustCompile(`\d+\s*동\s*\d+\s*호`),
	regexp.MustCompile(`(실명|본명)\s*(은|는|이|:)`),
}

var normRe = regexp.MustCompile(`[\s\d!-/:-@\[-\x60{-~·…“”‘’]`)

func hasBadWord(s string) bool {
	n := normRe.ReplaceAllString(strings.ToLower(s), "")
	r := strings.ReplaceAll(strings.ToLower(s), " ", "")
	for _, w := range badWords {
		if strings.Contains(n, w) || strings.Contains(r, w) {
			return true
		}
	}
	return false
}

func hasInfo(s string) bool {
	for _, re := range infoRe {
		if re.MatchString(s) {
			return true
		}
	}
	return false
}

func clipRunes(s string, n int) string {
	if utf8.RuneCountInString(s) <= n {
		return s
	}
	return string([]rune(s)[:n])
}

// 채팅: 욕·개인정보는 통째로 가림
func cleanChat(s string) string {
	s = strings.TrimSpace(clipRunes(s, 80))
	if s == "" {
		return ""
	}
	if hasBadWord(s) || hasInfo(s) {
		return "♡♡♡ (필터된 말)"
	}
	return s
}

func cleanName(s string, max int, def string) string {
	s = strings.TrimSpace(clipRunes(s, max))
	if s == "" || hasBadWord(s) || hasInfo(s) {
		return def
	}
	return s
}
