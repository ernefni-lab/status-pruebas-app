"""
Servidor ligero local para Status Pruebas (sin dependencias externas).
Corre en tu laptop siempre prendida para abrir la app desde tu celular
y guardar respaldos automáticos en la carpeta ./backups/
"""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from datetime import datetime
import json
import socket
import sys

ROOT_DIR = Path(__file__).resolve().parent
DATA_DIR = ROOT_DIR / "backups"
STATE_FILE = DATA_DIR / "latest_state.json"
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765


def get_lan_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


class StatusAppHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def _send_json(self, payload: dict, status: int = 200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/health":
            self._send_json({"ok": True, "time": datetime.now().isoformat()})
            return
        if self.path == "/api/state":
            if STATE_FILE.exists():
                data = json.loads(STATE_FILE.read_text(encoding="utf-8"))
                self._send_json(data)
            else:
                self._send_json({}, status=404)
            return
        super().do_GET()

    def do_POST(self):
        if self.path == "/api/state":
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length)
            try:
                data = json.loads(raw.decode("utf-8"))
            except json.JSONDecodeError:
                self._send_json({"error": "JSON inválido"}, status=400)
                return

            DATA_DIR.mkdir(parents=True, exist_ok=True)
            STATE_FILE.write_text(
                json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8"
            )
            shift = str(data.get("shift", "T2"))
            date_str = str(data.get("date", datetime.now().strftime("%Y-%m-%d")))
            daily_file = DATA_DIR / f"turno_{date_str}_{shift}.json"
            daily_file.write_text(
                json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8"
            )
            self._send_json({"ok": True, "saved": daily_file.name})
            return
        self._send_json({"error": "Not found"}, status=404)

    def log_message(self, format, *args):
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {format % args}")


if __name__ == "__main__":
    lan_ip = get_lan_ip()
    server = ThreadingHTTPServer(("0.0.0.0", PORT), StatusAppHandler)
    print("=" * 60, flush=True)
    print("  Status Pruebas App activa en tu laptop", flush=True)
    print(f"  En esta laptop : http://localhost:{PORT}", flush=True)
    print(f"  En tu celular  : http://{lan_ip}:{PORT}  (misma red Wi-Fi)", flush=True)
    print(f"  Respaldos      : {DATA_DIR}", flush=True)
    print("=" * 60, flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido.")
