"""Helper invoked by PhoneBox shortcut to toggle a RetroDesk todo item."""

import sys
import urllib.request

if __name__ == "__main__" and len(sys.argv) > 1:
    idx = sys.argv[1].strip()
    try:
        urllib.request.urlopen(f"http://127.0.0.1:8799/toggle?index={idx}", timeout=2).read()
    except Exception:
        pass
