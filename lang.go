package main

import (
	"net/http"
	"strings"
)

// pickLang: ?lang= > 쿠키 > 브라우저 언어(Accept-Language). 한국어를 안 쓰는 사람은 영어판.
func pickLang(w http.ResponseWriter, r *http.Request) string {
	if q := r.URL.Query().Get("lang"); q == "en" || q == "ko" {
		http.SetCookie(w, &http.Cookie{Name: "lang", Value: q, Path: "/", MaxAge: 365 * 86400, SameSite: http.SameSiteLaxMode})
		return q
	}
	if c, err := r.Cookie("lang"); err == nil && (c.Value == "en" || c.Value == "ko") {
		return c.Value
	}
	al := strings.ToLower(r.Header.Get("Accept-Language"))
	if al == "" {
		return "ko"
	}
	for _, part := range strings.Split(al, ",") {
		tag := strings.TrimSpace(strings.SplitN(part, ";", 2)[0])
		if tag == "ko" || strings.HasPrefix(tag, "ko-") {
			return "ko"
		}
	}
	return "en"
}
