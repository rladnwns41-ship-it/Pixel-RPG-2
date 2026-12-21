package main

// 관리자가 바꾸는 게임 규칙 (config/cmd k=rule msg="키=값", k=rules, k=rulereset)
// 서버에 "rules" 로 저장되고, world 메시지로 모든 플레이어에게 보내요.

import (
	"encoding/json"
	"fmt"
	"strconv"
	"strings"
)

type RuleDef struct {
	K        string
	N        string
	Def      float64
	Min, Max float64
	OnOff    bool
}

var ruleDefs = []RuleDef{
	{"dropinv", "죽으면 가방 아이템 떨어뜨리기", 1, 0, 1, true},
	{"dropeq", "죽으면 들고 있는 무기도 떨어뜨리기", 1, 0, 1, true},
	{"dropres", "죽으면 재료(나무·돌 등) 떨어뜨리기", 1, 0, 1, true},
	{"deathgold", "죽을 때 치료비 (가진 골드의 %)", 10, 0, 100, false},
	{"respawn", "부활까지 기다리는 시간 (초)", 3, 1, 60, false},
	{"pvp", "사람끼리 공격", 1, 0, 1, true},
	{"exp", "경험치 배율", 1, 0.1, 10, false},
	{"gold", "골드 배율", 1, 0.1, 10, false},
	{"mobdmg", "몬스터가 주는 피해 배율", 1, 0.1, 10, false},
	{"hunger", "배고픔·목마름 줄어들기", 1, 0, 1, true},
	{"night", "밤 오기", 1, 0, 1, true},
	{"rot", "건물 썩기", 1, 0, 1, true},
	{"safe", "안전 지대 5분 제한", 1, 0, 1, true},
	{"clog", "싸우다 나가면 쓰러진 걸로 처리", 1, 0, 1, true},
	{"dis", "자연재해 자동", 1, 0, 1, true},
	{"boss", "밤 월드 보스 자동", 1, 0, 1, true},
	{"merchant", "암상인 자동", 1, 0, 1, true},
	{"bounty", "현상범 자동", 1, 0, 1, true},
}

func ruleDef(k string) *RuleDef {
	for i := range ruleDefs {
		if ruleDefs[i].K == k {
			return &ruleDefs[i]
		}
	}
	return nil
}

func (h *Hub) loadRules() {
	h.rules = map[string]float64{}
	if raw, ok, err := h.st.Get("rules"); err == nil && ok {
		var m map[string]float64
		if json.Unmarshal([]byte(raw), &m) == nil {
			for k, v := range m {
				if d := ruleDef(k); d != nil && v >= d.Min && v <= d.Max {
					h.rules[k] = v
				}
			}
		}
	}
}

// 규칙 값 (안 정했으면 기본값)
func (h *Hub) rule(k string) float64 {
	if v, ok := h.rules[k]; ok {
		return v
	}
	if d := ruleDef(k); d != nil {
		return d.Def
	}
	return 0
}

func (h *Hub) rulesCopy() map[string]float64 {
	m := make(map[string]float64, len(h.rules))
	for k, v := range h.rules {
		m[k] = v
	}
	return m
}

func (h *Hub) ruleOn(k string) bool { return h.rule(k) != 0 }

func ruleVal(d *RuleDef, v float64) string {
	if d.OnOff {
		if v != 0 {
			return "켜짐"
		}
		return "꺼짐"
	}
	return strconv.FormatFloat(v, 'f', -1, 64)
}

func (h *Hub) rulesText() string {
	var b strings.Builder
	for _, d := range ruleDefs {
		v := h.rule(d.K)
		mark := ""
		if v != d.Def {
			mark = " *"
		}
		fmt.Fprintf(&b, "%s|%s|%s|%s%s\n", d.K, d.N, ruleVal(&d, v), ruleVal(&d, d.Def), mark)
	}
	return strings.TrimRight(b.String(), "\n")
}

func (h *Hub) saveRules() {
	v := string(mj(h.rules))
	go func() { _ = h.st.Set("rules", v) }()
}

// msg: "키=값" (값: 켜기/끄기/on/off/1/0/숫자). 여러 개는 쉼표로.
func (h *Hub) adminRule(k, msg string) string {
	switch k {
	case "rules":
		return h.rulesText()
	case "rulereset":
		h.rules = map[string]float64{}
		h.saveRules()
		h.worldCast()
		h.logE(nil, "admin", "관리자 게임 규칙 모두 기본값으로", nil)
		return "게임 규칙을 모두 기본값으로 되돌렸어요"
	}
	var done []string
	for _, part := range strings.Split(msg, ",") {
		kv := strings.SplitN(strings.TrimSpace(part), "=", 2)
		if len(kv) != 2 {
			return "실패: '키=값' 모양으로 보내 주세요"
		}
		key, sv := strings.ToLower(strings.TrimSpace(kv[0])), strings.ToLower(strings.TrimSpace(kv[1]))
		d := ruleDef(key)
		if d == nil {
			return "실패: 없는 규칙이에요 · " + key
		}
		var v float64
		switch sv {
		case "on", "켜기", "켬", "true", "yes", "y":
			v = 1
		case "off", "끄기", "끔", "false", "no", "n":
			v = 0
		case "def", "기본", "default":
			v = d.Def
		default:
			f, err := strconv.ParseFloat(sv, 64)
			if err != nil {
				return "실패: 값이 숫자가 아니에요 · " + sv
			}
			v = f
		}
		if d.OnOff && v != 0 {
			v = 1
		}
		if v < d.Min || v > d.Max {
			return fmt.Sprintf("실패: %s 는 %s ~ %s 사이로 정해 주세요", d.N, ruleVal(d, d.Min), ruleVal(d, d.Max))
		}
		if v == d.Def {
			delete(h.rules, key)
		} else {
			h.rules[key] = v
		}
		done = append(done, d.N+" → "+ruleVal(d, v))
	}
	h.saveRules()
	h.worldCast()
	r := strings.Join(done, ", ")
	h.logE(nil, "admin", "관리자 게임 규칙: "+r, nil)
	return "바꿨어요: " + r
}
