# -*- coding: utf-8 -*-
"""Turn the "👀 visit" Telegram notifications on/off, or show their state.

    python tools/visits.py            -> status
    python tools/visits.py off        -> turn off
    python tools/visits.py on         -> turn on

Signs the request with the bot token the site already uses (read from
assets/js/config.js, never printed). Worker address: env VISIT_URL or default.
"""
import base64, hashlib, hmac, json, os, re, sys, time, urllib.error, urllib.request
from pathlib import Path

VISIT_URL = os.environ.get("VISIT_URL", "https://egolab-pay.gogoqwerty2812.workers.dev").rstrip("/")
ROOT = Path(__file__).resolve().parent.parent


def token():
    s = (ROOT / "assets/js/config.js").read_text(encoding="utf-8")
    m = re.search(r'tokenParts:\s*\[\s*"([^"]+)",\s*"([^"]+)"', s)
    return base64.b64decode((m.group(1) + m.group(2))[::-1]).decode()


def main():
    action = (sys.argv[1] if len(sys.argv) > 1 else "status").lower()
    if action not in ("status", "on", "off"):
        sys.exit("usage: visits.py [status|on|off]")
    if action == "off" and input("Точно выключить уведомления о заходах? (да/нет): ").strip().lower() not in ("да", "y", "yes", "д"):
        print("Отменено."); return
    ts = int(time.time())
    sig = hmac.new(token().encode(), f"{action}:{ts}".encode(), hashlib.sha256).hexdigest()
    req = urllib.request.Request(f"{VISIT_URL}/visit-admin", method="POST",
                                 data=json.dumps({"action": action, "ts": ts, "sig": sig}).encode(),
                                 headers={"Content-Type": "application/json", "User-Agent": "egolab-visits/1.0"})
    try:
        r = json.load(urllib.request.urlopen(req, timeout=15))
    except (urllib.error.URLError, ValueError) as e:
        sys.exit(f"Не удалось связаться с сервисом уведомлений: {e}")
    print("Уведомления о заходах:", "✅ включены" if r.get("enabled") else "🔕 выключены")


if __name__ == "__main__":
    main()
