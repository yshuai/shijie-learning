import json
import secrets
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ORIGIN = "https://yshuai.github.io"


def server(current, dispatch, port=39464):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def setup(self):
            super().setup()
            self.connection.settimeout(10)

        def send(self, status, payload=None):
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            if self.headers.get("Origin") == ORIGIN:
                self.send_header("Access-Control-Allow-Origin", ORIGIN)
                self.send_header(
                    "Access-Control-Allow-Headers", "Authorization,Content-Type"
                )
                self.send_header("Access-Control-Allow-Methods", "POST")
                self.send_header("Access-Control-Allow-Private-Network", "true")
            self.end_headers()
            if payload is not None:
                self.wfile.write(json.dumps(payload, ensure_ascii=False).encode())

        def allowed(self):
            return (
                self.path == "/recall"
                and self.headers.get("Origin") in (None, ORIGIN)
                and self.headers.get("Host") == f"127.0.0.1:{self.server.server_port}"
            )

        def do_OPTIONS(self):
            self.send(204 if self.allowed() else 403)

        def do_POST(self):
            token = current()
            if (
                not self.allowed()
                or not token
                or not secrets.compare_digest(
                    self.headers.get("Authorization", "").encode(),
                    ("Bearer " + token).encode(),
                )
            ):
                return self.send(403)
            try:
                size = int(self.headers.get("Content-Length", "0"))
                if not 0 < size <= 100000:
                    return self.send(413)
                q = json.loads(self.rfile.read(size))
                if not isinstance(q, dict) or set(q) - {"batch"}:
                    return self.send(400)
                reply = dispatch(q, token)
            except Exception:  # noqa: BLE001 - never return collection errors to clients
                return self.send(409)
            self.send(200, reply)

    return ThreadingHTTPServer(("127.0.0.1", port), Handler)
