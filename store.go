package main

// Firebase = 오래 보관하는 창고 (계정·가방·청크·부족·창고). 실시간 공유는 전부 이 Go 서버 메모리에서 해요.
// 모든 값은 JSON 문자열 하나로 저장 → 청크 1개 = 읽기 1번 / 쓰기 1번.

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"os"
	"strings"
	"sync"
	"time"

	firebase "firebase.google.com/go/v4"
	"firebase.google.com/go/v4/auth"
	"firebase.google.com/go/v4/db"
	"google.golang.org/api/option"
)

type Store interface {
	Get(path string) (string, bool, error)
	Set(path, val string) error
	Del(path string) error
	GetAll(path string) (map[string]string, error)
	Verify(token string) (uid string, err error)
}

// ───── Firebase ─────
type FBStore struct {
	db   *db.Client
	auth *auth.Client
}

func NewFBStore() (*FBStore, error) {
	ctx := context.Background()
	url := os.Getenv("FIREBASE_DB_URL")
	if url == "" {
		url = "https://gugu-gta-default-rtdb.firebaseio.com"
	}
	sa := os.Getenv("FIREBASE_SERVICE_ACCOUNT") // 서비스 계정 JSON 전체 (Render 환경 변수)
	if sa == "" {
		return nil, errors.New("FIREBASE_SERVICE_ACCOUNT 환경 변수가 없어요")
	}
	var meta struct {
		ProjectID string `json:"project_id"`
	}
	_ = json.Unmarshal([]byte(sa), &meta)
	app, err := firebase.NewApp(ctx, &firebase.Config{DatabaseURL: url, ProjectID: meta.ProjectID}, option.WithCredentialsJSON([]byte(sa)))
	if err != nil {
		return nil, err
	}
	d, err := app.Database(ctx)
	if err != nil {
		return nil, err
	}
	a, err := app.Auth(ctx)
	if err != nil {
		return nil, err
	}
	return &FBStore{db: d, auth: a}, nil
}

func cctx() (context.Context, context.CancelFunc) {
	return context.WithTimeout(context.Background(), 15*time.Second)
}

func (f *FBStore) Get(path string) (string, bool, error) {
	ctx, c := cctx()
	defer c()
	var v any
	if err := f.db.NewRef(path).Get(ctx, &v); err != nil {
		return "", false, err
	}
	s, ok := v.(string)
	return s, ok && s != "", nil
}

func (f *FBStore) Set(path, val string) error {
	ctx, c := cctx()
	defer c()
	return f.db.NewRef(path).Set(ctx, val)
}

func (f *FBStore) Del(path string) error {
	ctx, c := cctx()
	defer c()
	return f.db.NewRef(path).Delete(ctx)
}

func (f *FBStore) GetAll(path string) (map[string]string, error) {
	ctx, c := cctx()
	defer c()
	var v map[string]any
	if err := f.db.NewRef(path).Get(ctx, &v); err != nil {
		return nil, err
	}
	out := map[string]string{}
	for k, x := range v {
		if s, ok := x.(string); ok {
			out[k] = s
		}
	}
	return out, nil
}

func (f *FBStore) Verify(token string) (string, error) {
	ctx, c := cctx()
	defer c()
	t, err := f.auth.VerifyIDTokenAndCheckRevoked(ctx, token) // 정지(비활성화)·비번 변경된 계정은 거부
	if err != nil {
		return "", err
	}
	return t.UID, nil
}

// ───── 서비스 계정 키를 아직 안 넣었을 때: 로그인 확인은 진짜 Firebase 로, 저장은 메모리에 (서버 재시작하면 사라짐) ─────
type AuthOnlyStore struct {
	*MemStore
	auth *auth.Client
}

func NewAuthOnlyStore() (*AuthOnlyStore, error) {
	pid := os.Getenv("FIREBASE_PROJECT_ID")
	if pid == "" {
		pid = "gugu-gta"
	}
	app, err := firebase.NewApp(context.Background(), &firebase.Config{ProjectID: pid}, option.WithoutAuthentication())
	if err != nil {
		return nil, err
	}
	a, err := app.Auth(context.Background())
	if err != nil {
		return nil, err
	}
	return &AuthOnlyStore{MemStore: NewMemStore(), auth: a}, nil
}

func (s *AuthOnlyStore) Verify(token string) (string, error) {
	ctx, c := cctx()
	defer c()
	t, err := s.auth.VerifyIDToken(ctx, token)
	if err != nil {
		return "", err
	}
	return t.UID, nil
}

// ───── 개발용 (DEV=1): 메모리에만 저장, 토큰 "dev:아이디" 허용 ─────
type MemStore struct {
	mu sync.Mutex
	m  map[string]string
	// 통계 (Firebase 를 얼마나 아끼는지 확인용)
	Reads, Writes int
}

func NewMemStore() *MemStore { return &MemStore{m: map[string]string{}} }

func (s *MemStore) Get(p string) (string, bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.Reads++
	v, ok := s.m[p]
	return v, ok, nil
}
func (s *MemStore) Set(p, v string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.Writes++
	s.m[p] = v
	return nil
}
func (s *MemStore) Del(p string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.m, p)
	return nil
}
func (s *MemStore) GetAll(p string) (map[string]string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.Reads++
	out := map[string]string{}
	for k, v := range s.m {
		if strings.HasPrefix(k, p+"/") {
			out[strings.TrimPrefix(k, p+"/")] = v
		}
	}
	return out, nil
}
func (s *MemStore) Verify(tok string) (string, error) {
	if !strings.HasPrefix(tok, "dev:") || len(tok) < 6 {
		return "", errors.New("bad dev token")
	}
	id := strings.Map(func(r rune) rune {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			return r
		}
		return -1
	}, strings.ToLower(tok[4:]))
	if id == "" {
		return "", errors.New("bad dev token")
	}
	return "dev" + id + strings.Repeat("x", 20), nil
}

func logf(f string, a ...any) { log.Printf(f, a...) }
