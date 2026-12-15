"""
이름 없는 Survival RPG — 관리자 잠금 단축키

  R          → 게임 바로 잠그기 (관리자 빼고 모두 「LOCK」 화면)
  Shift + R  → 잠금 풀기
  Ctrl + C   → 이 프로그램 끄기 (이 창에서)

처음 한 번만:
  1) pip install pynput
  2) Render 대시보드 → 서비스 → Environment 에 ADMIN_KEY 를 16자 이상 아무 비밀 문자열로 추가
  3) 이 파일을 실행하면 관리자 키를 물어봐요. 입력하면 같은 폴더 admin_key.txt 에 저장돼요.
     (환경 변수 NSRPG_ADMIN_KEY 로 줘도 돼요. admin_key.txt 는 절대 GitHub 에 올리지 마세요)

주의: R 은 어느 창에서 눌러도 먹혀요 (게임·카톡·메모장 포함).
      글을 쓸 때는 이 프로그램을 꺼 두거나, 실수로 잠그면 Shift+R 로 바로 풀면 돼요.
"""

import getpass
import json
import os
import sys
import threading
import time
import urllib.error
import urllib.request

SERVER = os.environ.get("NSRPG_SERVER", "https://no-name-survival-rpg.onrender.com")
LOCK_MSG = "점검 중이에요. 잠시 뒤에 다시 와 주세요!"
KEY_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "admin_key.txt")
R_VK = 0x52  # 키보드의 R 자리 (한글 입력 상태에서 ㄱ 이 나와도 R 로 인식)


def load_key() -> str:
    key = os.environ.get("NSRPG_ADMIN_KEY", "").strip()
    if key:
        return key
    if os.path.exists(KEY_FILE):
        with open(KEY_FILE, encoding="utf-8") as f:
            key = f.read().strip()
        if key:
            return key
    key = getpass.getpass("Render 에 넣은 ADMIN_KEY 를 입력하세요 (화면에 안 보여요): ").strip()
    if len(key) < 16:
        sys.exit("관리자 키는 16자 이상이어야 해요.")
    with open(KEY_FILE, "w", encoding="utf-8") as f:
        f.write(key)
    print(f"→ {KEY_FILE} 에 저장했어요. 다음부터는 안 물어봐요.")
    return key


def call(key: str, body=None) -> dict:
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(
        SERVER.rstrip("/") + "/admin/lock",
        data=data,
        method="POST" if body is not None else "GET",
        headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60) as r:  # Render 가 잠들어 있으면 깨어나는 데 시간이 걸려요
        return json.loads(r.read().decode() or "{}")


def show(st: dict) -> None:
    now = time.strftime("%H:%M:%S")
    if st.get("on"):
        print(f"[{now}] 🔒 잠김  — {st.get('msg') or ''}")
    else:
        print(f"[{now}] 🔓 열림")


def set_lock(key: str, on: bool) -> None:
    try:
        show(call(key, {"on": on, "msg": LOCK_MSG if on else ""}))
    except urllib.error.HTTPError as e:
        if e.code == 401:
            print("✗ 관리자 키가 틀려요. admin_key.txt 를 지우고 다시 실행하세요.")
        elif e.code == 404:
            print("✗ 서버에 ADMIN_KEY 가 없어요 (Render Environment 에 16자 이상으로 넣고 다시 배포).")
        else:
            print(f"✗ 서버 오류 {e.code}")
    except Exception as e:  # 네트워크 끊김 등
        print(f"✗ 연결 실패: {e}")


def main() -> None:
    try:
        from pynput import keyboard
    except ImportError:
        sys.exit("먼저 설치하세요:  pip install pynput")

    key = load_key()
    print(f"서버: {SERVER}")
    try:
        show(call(key))
    except urllib.error.HTTPError as e:
        sys.exit("관리자 키가 틀려요 (admin_key.txt 를 지우고 다시 실행)." if e.code == 401
                 else "서버에 ADMIN_KEY 가 설정되지 않았어요." if e.code == 404 else f"서버 오류 {e.code}")
    except Exception as e:
        print(f"(지금 상태를 못 읽었어요: {e})")
    print("R = 잠그기 · Shift+R = 풀기 · Ctrl+C = 끄기\n")

    shift = set()
    busy = threading.Lock()
    last = [0.0]

    def is_r(k) -> bool:
        vk = getattr(k, "vk", None)
        ch = getattr(k, "char", None)
        return vk == R_VK or (ch is not None and ch in "rRㄱㄲ")

    def on_press(k):
        if k in (keyboard.Key.shift, keyboard.Key.shift_l, keyboard.Key.shift_r):
            shift.add(k)
            return
        if not is_r(k):
            return
        if time.time() - last[0] < 1.0 or not busy.acquire(blocking=False):
            return  # 꾹 누르거나 연타해도 한 번만
        last[0] = time.time()
        want = not shift  # Shift 없이 R → 잠금, Shift+R → 풀기

        def run():
            try:
                set_lock(key, want)
            finally:
                busy.release()

        threading.Thread(target=run, daemon=True).start()

    def on_release(k):
        shift.discard(k)

    with keyboard.Listener(on_press=on_press, on_release=on_release) as listener:
        try:
            listener.join()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n끝!")
