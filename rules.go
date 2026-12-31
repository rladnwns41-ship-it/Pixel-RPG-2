package main

// 게임 규칙 중 서버가 똑같이 계산해야 하는 것들 (game.js 와 숫자 하나까지 같아야 해요)

import (
	"math"
	"math/rand"
)

const (
	TS      = 16
	VX      = 90 // 환장리 광장 (game.js: VX = 60 + OX)
	VY      = 67
	PubMine = 72*100000 + 53 // 환장 폐광 위치 (72,53)
	MaxB    = 1500
	ChunkT  = 64 // 청크 한 변 (타일)
	IOX     = -60000
)

// game.js ih()
func ih(a, b, c int32) float64 {
	h := uint32(a)*0x27d4eb2d ^ uint32(b)*0x165667b1 ^ uint32(c)*0x9e3779b1
	h = (h ^ (h >> 15)) * 0x85ebca6b
	h = (h ^ (h >> 13)) * 0xc2b2ae35
	h ^= h >> 16
	return float64(h) / 4294967296.0
}

func caveSeed(tx, ty, dp int32) int32 {
	return int32(uint32(tx)*73856093 ^ uint32(ty)*19349663 ^ uint32(dp)*83492791)
}

func oreTop(tx, ty int) int {
	d := math.Hypot(float64(tx-VX), float64(ty-VY))
	need := []float64{0, 60, 150, 280, 450}
	top := 0
	for i := 0; i < 5; i++ {
		if d >= need[i] {
			top = i
		}
	}
	return top
}

func caveTier(tx, ty, dp int, pub bool) int {
	t := oreTop(tx, ty)
	if pub && t < 1 {
		t = 1
	}
	t += (dp - 1) / 3
	if t > 4 {
		t = 4
	}
	return t
}

func caveNodes(dp int) int {
	n := 34 + dp*3
	if n > 80 {
		n = 80
	}
	return n
}

var oreIDs = []string{"cu", "fe", "ag", "au", "mi"}

type OreKind struct {
	Ore string
	HP  int
	Big bool
}

func oreKind(seed int32, i, tier, dp int) OreKind {
	r := ih(seed, int32(i), 1)
	hb := dp / 4
	if r < .22 {
		return OreKind{"s", 3 + hb, ih(seed, int32(i), 2) < .5}
	}
	if tier >= 2 && r < .29 {
		o := "o_mi"
		if ih(seed, int32(i), 3) < .6 {
			o = "gem"
		}
		return OreKind{o, 5 + hb, false}
	}
	ti := tier
	if !(ih(seed, int32(i), 4) < .55) {
		ti = int(math.Floor(ih(seed, int32(i), 5) * float64(tier+1)))
	}
	if ti > 4 {
		ti = 4
	}
	big := ih(seed, int32(i), 6) < .28+math.Min(.3, float64(dp)*.01)
	hp := 3
	if big {
		hp = 6
	}
	return OreKind{"o_" + oreIDs[ti], hp + hb, big}
}

// game.js oreLoot()
func oreLoot(o OreKind, dp int) [][2]any {
	if o.Ore == "s" {
		out := [][2]any{{"s", 2 + rand.Intn(3)}}
		if dp >= 2 && rand.Float64() < .3 { // 차가운 갱도 돌덩이 속 얼음 (game.js oreLoot 와 같은 공식)
			out = append(out, [2]any{"ice", 1 + dp/10})
		}
		return out
	}
	n := 1
	if o.Big {
		n = 2
	}
	n += rand.Intn(2) + dp/6
	if dp >= 3 {
		n++
	}
	if n > 12 {
		n = 12
	}
	out := [][2]any{{o.Ore, n}}
	if rand.Float64() < .5 {
		out = append(out, [2]any{"s", 1})
	}
	if rand.Float64() < math.Min(.25, .04+float64(dp)*.006) {
		out = append(out, [2]any{"gem", 1})
	}
	return out
}

// 광물 장부: 서버가 「어디서 왔는지」 아는 것만 늘어날 수 있어요
var rawKeys = map[string]bool{"o_cu": true, "o_fe": true, "o_ag": true, "o_au": true, "o_mi": true,
	"d_cu": true, "d_fe": true, "d_ag": true, "d_au": true, "d_mi": true} // 가루도 2개 → 주괴 1개
var barKeys = map[string]bool{"cu": true, "fe": true, "ag": true, "au": true, "mi": true}

const (
	rawPerMin  = 60.0 // 바위·광산 건물·상자·장사 등 서버 밖에서 생기는 원석 허용량
	rawCap     = 300.0
	gemPerMin  = 3.0
	gemCap     = 15.0
	barPerMin  = 10.0
	barCap     = 40.0
	goldPerMin = 400.0 // 사냥·퀘스트·도전 과제 등 서버 밖 금화 수입 허용량
	goldCap    = 20000.0
)

func chunkOf(tx, ty int) (int, int) {
	return floorDiv(tx, ChunkT), floorDiv(ty, ChunkT)
}

func floorDiv(a, b int) int {
	q := a / b
	if (a%b != 0) && ((a < 0) != (b < 0)) {
		q--
	}
	return q
}
