import logging, os, time
import main
from reminders import tick

for name in ("VAPID_PRIVATE_KEY", "VAPID_SUBJECT"):
    if not os.getenv(name): raise SystemExit(f"Set {name} first.")
while True:
    try: tick()
    except Exception: logging.exception("Reminder check failed")
    time.sleep(20)
