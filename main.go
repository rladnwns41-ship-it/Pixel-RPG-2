package main

// 이름 없는 Survival RPG — 실시간 서버 (Render)
//   /      게임 파일 (public 폴더)
//   /ws    실시간 접속 (WebSocket)
//   /healthz  Render 헬스 체크

import (
	_ "embed"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"github.com/gorilla/websocket"
)

//go:embed obsizes.json
var obsizesJSON []byte

type Client struct {
	h       *Hub
	conn    *websocket.Conn
	send    chan []byte
	closed  bool
	authed  bool
	authing bool

	uid, pid string
	user     *User

	pres           json.RawMessage
	presDirty      bool // 다음 묶음 전송 때 보낼 새 위치가 있음
	x, y, sx, sy   float64
	hasPos         bool
	pl             string
	subPeers       bool
	subs           map[string]bool
	seen           map[string]bool
	sentPB         map[string]string
	sentDrops      map[string]bool
	pbVer, dropVer int
	lastCK, lastPl string
	knownB         map[string]int // 건물을 보낸 청크 → 그때 버전 (멀어져도 기억해서 다시 안 보냄)
	areaD          map[string]int // 바닥 아이템을 보낸 주변 청크 → 버전
	ownSig         string
	pbForce        bool
	dropForce      bool
	cave           string
	lastOre        time.Time
	storeSub       string
	lastPres       time.Time
	joinAt, logAt  time.Time
	logN           int
	jumpAt         time.Time
	razeAt, warAt  time.Time
	wbAt           time.Time
	wbN            int
	lastChat       string
	chatAt         time.Time
	cleanC         any
	lv             int
	job            string
	down           bool
	fireAt         time.Time
}

func (c *Client) kill() {
	if !c.closed {
		c.closed = true
		close(c.send)
	}
}

var upgrader = websocket.Upgrader{
	ReadBufferSize: 4096, WriteBufferSize: 8192,
	EnableCompression: true,
	CheckOrigin: func(r *http.Request) bool {
		allow := os.Getenv("ALLOWED_ORIGINS") // 비우면 모두 허용 (같은 주소에서 게임을 주니까 보통 비워둬도 돼요)
		if allow == "" {
			return true
		}
		o := r.Header.Get("Origin")
		for _, a := range strings.Split(allow, ",") {
			if strings.TrimSpace(a) == o {
				return true
			}
		}
		return false
	},
}

func serveWS(h *Hub, w http.ResponseWriter, r *http.Request) {
	ip := clientIP(r)
	if !ipLim.acquire(ip) {
		http.Error(w, "too many connections", http.StatusTooManyRequests)
		return
	}
	up := upgrader
	if ua := r.UserAgent(); strings.Contains(ua, "iPhone") || strings.Contains(ua, "iPad") || (strings.Contains(ua, "Macintosh") && strings.Contains(ua, "Version/")) {
		up.EnableCompression = false // 사파리는 압축된 긴 메시지가 나뉘어 오면 끊기는 버전이 있어요
	}
	conn, err := up.Upgrade(w, r, nil)
	if err != nil {
		ipLim.release(ip)
		return
	}
	conn.SetReadLimit(1 << 20)
	c := &Client{h: h, conn: conn, send: make(chan []byte, 512), subs: map[string]bool{}, seen: map[string]bool{}, sentPB: map[string]string{}, sentDrops: map[string]bool{}, pbVer: -1, dropVer: -1, knownB: map[string]int{}, areaD: map[string]int{}}
	go writer(c)
	go func() {
		defer func() {
			h.post(func() { h.leave(c); c.kill() })
			conn.Close()
			ipLim.release(ip)
		}()
		// 10초 안에 로그인 못 하면 끊어요
		time.AfterFunc(10*time.Second, func() {
			h.post(func() {
				if !c.authed {
					c.kill()
				}
			})
		})
		var bk bucket
		conn.SetReadDeadline(time.Now().Add(75 * time.Second))
		conn.SetPongHandler(func(string) error { conn.SetReadDeadline(time.Now().Add(75 * time.Second)); return nil })
		for {
			_, data, err := conn.ReadMessage()
			if err != nil {
				return
			}
			now := time.Now()
			conn.SetReadDeadline(now.Add(75 * time.Second))
			if ok, kick := bk.take(now); !ok {
				if kick {
					return
				}
				continue
			}
			m := &In{}
			if json.Unmarshal(data, m) != nil {
				continue
			}
			prep(m) // 무거운 JSON 풀기는 여기(접속마다 따로 도는 곳)에서 → 허브는 가볍게, 위치 전달이 밀리지 않게
			h.post(func() { h.handle(c, m) })
		}
	}()
}

func writer(c *Client) {
	ping := time.NewTicker(25 * time.Second)
	defer func() { ping.Stop(); c.conn.Close() }()
	for {
		select {
		case b, ok := <-c.send:
			if !ok {
				c.conn.WriteControl(websocket.CloseMessage, websocket.FormatCloseMessage(1000, ""), time.Now().Add(time.Second))
				return
			}
			c.conn.SetWriteDeadline(time.Now().Add(20 * time.Second))
			if err := c.conn.WriteMessage(websocket.TextMessage, b); err != nil {
				return
			}
		case <-ping.C:
			c.conn.SetWriteDeadline(time.Now().Add(20 * time.Second))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

func main() {
	var raw map[string][]int
	_ = json.Unmarshal(obsizesJSON, &raw)
	obsz := map[string][3]int{}
	for k, v := range raw {
		if len(v) >= 2 {
			obsz[k] = [3]int{v[0], v[1], 0}
		}
	}

	var st Store
	if os.Getenv("DEV") == "1" && os.Getenv("RENDER") != "" {
		log.Fatal("Render 에서는 DEV=1 을 쓸 수 없어요 (아무나 로그인할 수 있게 돼요)")
	}
	if os.Getenv("DEV") == "1" {
		log.Println("DEV 모드: Firebase 대신 메모리 저장소 (토큰 dev:아이디)")
		st = NewMemStore()
	} else {
		if os.Getenv("FIREBASE_SERVICE_ACCOUNT") == "" {
			log.Println("⚠ FIREBASE_SERVICE_ACCOUNT 가 없어요: 로그인은 되지만 저장은 메모리에만 (서버가 재시작하면 사라져요)")
			ao, err := NewAuthOnlyStore()
			if err != nil {
				log.Fatalf("Firebase 로그인 확인 준비 실패: %v", err)
			}
			st = ao
		} else {
			fb, err := NewFBStore()
			if err != nil {
				log.Fatalf("Firebase 연결 실패: %v", err)
			}
			st = fb
		}
	}
	h := NewHub(st, obsz)
	h.startLogger()
	go h.Run()

	pub := os.Getenv("PUBLIC_DIR")
	if pub == "" {
		pub = "./public"
	}
	mux := http.NewServeMux()
	mux.HandleFunc("/ws", func(w http.ResponseWriter, r *http.Request) { serveWS(h, w, r) })
	mux.HandleFunc("/admin/lock", adminLockHandler(h))
	mux.HandleFunc("/api/captcha", captchaHandler)
	mux.HandleFunc("/api/signup", signupHandler(h))
	mux.HandleFunc("/healthz", func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("ok")) })
	if ms, ok := st.(*MemStore); ok {
		mux.HandleFunc("/devcmd", devCmdHandler(h))
		mux.HandleFunc("/devstats", func(w http.ResponseWriter, r *http.Request) {
			ms.mu.Lock()
			defer ms.mu.Unlock()
			json.NewEncoder(w).Encode(map[string]int{"reads": ms.Reads, "writes": ms.Writes, "keys": len(ms.m)})
		})
	}
	files := http.FileServer(http.Dir(pub))
	mux.Handle("/", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		secHeaders(w)
		if strings.HasPrefix(r.URL.Path, "/assets/") {
			w.Header().Set("Cache-Control", "public, max-age=604800")
		} else {
			w.Header().Set("Cache-Control", "no-cache")
		}
		if r.URL.Path == "/" || r.URL.Path == "/index.html" {
			w.Header().Set("Vary", "Accept-Language, Cookie")
			if pickLang(w, r) == "en" {
				http.ServeFile(w, r, filepath.Join(pub, "index.en.html"))
				return
			}
		}
		files.ServeHTTP(w, r)
	}))

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	srv := &http.Server{Addr: ":" + port, Handler: mux}
	go func() {
		sig := make(chan os.Signal, 1)
		signal.Notify(sig, syscall.SIGTERM, os.Interrupt)
		<-sig
		log.Println("종료 중… 남은 데이터를 Firebase 에 저장해요")
		done := make(chan struct{})
		h.FlushAll(done)
		select {
		case <-done:
		case <-time.After(20 * time.Second):
		}
		os.Exit(0)
	}()
	log.Printf("서버 시작 :%s", port)
	log.Fatal(srv.ListenAndServe())
}
