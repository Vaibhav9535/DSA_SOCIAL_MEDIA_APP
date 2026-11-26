#!/usr/bin/env python3
"""
run.py
======
One-click production launcher for ChanakyaLink full-stack platform.
Serves both the in-memory Python DSA REST API and the modern React SPA.
Binds to 0.0.0.0 so both laptop and phones on the same Wi-Fi/Hotspot can access it.
"""

import os
import socket
import subprocess
import uvicorn


def get_lan_ips():
    ips = []
    try:
        host = socket.gethostname()
        for ip in socket.gethostbyname_ex(host)[2]:
            if not ip.startswith("127."):
                ips.append(ip)
    except Exception:
        pass
    if not ips:
        try:
            out = subprocess.check_output(["ifconfig"], text=True)
            for line in out.splitlines():
                if "inet " in line and "127.0.0.1" not in line:
                    parts = line.strip().split()
                    if len(parts) >= 2:
                        ips.append(parts[1])
        except Exception:
            pass
    return list(dict.fromkeys(ips))


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    lan_ips = get_lan_ips()

    print("=" * 65)
    print("🚀 Launching ChanakyaLink Full-Stack Platform")
    print(f"👉 Laptop / Localhost:        http://127.0.0.1:{port}")
    if lan_ips:
        for ip in lan_ips:
            print(f"📱 Smartphone / LAN Devices:  http://{ip}:{port}")
    print(f"📖 Interactive API Docs:      http://127.0.0.1:{port}/docs")
    print("=" * 65)

    uvicorn.run("server:app", host="0.0.0.0", port=port, reload=False)
