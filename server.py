"""Web API for the planner, standard library only.

    python server.py            # http://localhost:8000

GET  /api/state   last saved result (or {"empty": true})
GET  /api/sample  the demo message pack
POST /api/run     {"text": "...", "mode": "auto|new|update", "provider": "gemini|claude|gpt|perplexity|groq"}
                  -> result (with "answered_by"), or {"error", "trace_text"}
POST /api/edit    {"id": 3, "text": "...", "provider": ...}  re-read one edited message and re-plan
POST /api/reset   forget the current operation
GET  /api/partners  NGO / welfare / hospital directory + outreach log
POST /api/partners/add | /remove | /reset,  /api/outreach {partner_id, channel, subject, body},  /api/outreach/status
GET  /api/download/report.html | trace.txt | plan.json   saved outputs, as attachments
Anything else serves the built React app from web/dist.
"""
import json, mimetypes, os, shutil, sys, threading
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import llm, partners, relief

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ROOT, "web", "dist")
SAMPLE = os.path.join(ROOT, "samples", "demo-pack.txt")
MAX_BODY = 1_000_000
RUN_LOCK = threading.Lock()
mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("text/javascript", ".js")  # one run at a time: runs read and write the same state files


PARTNER_ROUTES = {
    "/api/partners/add": lambda d: partners.add_partner(d),
    "/api/partners/remove": lambda d: partners.remove_partner(str(d.get("id", ""))),
    "/api/partners/reset": lambda d: partners.reset_demo(),
    "/api/outreach": lambda d: partners.log_outreach(str(d.get("partner_id", "")), d.get("channel"), d.get("subject", ""), d.get("body", "")),
    "/api/outreach/status": lambda d: partners.set_status(str(d.get("id", "")), d.get("status")),
}


class Handler(BaseHTTPRequestHandler):
    def send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length > MAX_BODY:
            raise ValueError("Request is too large.")
        raw = self.rfile.read(length) if length else b"{}"
        data = json.loads(raw.decode("utf-8-sig") or "{}")
        if not isinstance(data, dict):
            raise ValueError("Expected a JSON object.")
        return data

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/state":
            llm.load_env()
            result = relief.load_result()
            info = {"model": os.environ.get("LLM_MODEL"), "busy": RUN_LOCK.locked(), "providers": llm.provider_list()}
            return self.send_json(200, {**(result or {"empty": True}), "info": info})
        if path == "/api/sample":
            if not os.path.exists(SAMPLE):
                return self.send_json(404, {"error": "No sample pack."})
            with open(SAMPLE, encoding="utf-8") as f:
                return self.send_json(200, {"text": f.read()})
        if path == "/api/partners":
            return self.send_json(200, partners.get_all())
        if path.startswith("/api/download/"):
            return self.send_download(path.rsplit("/", 1)[-1])
        if path.startswith("/api/"):
            return self.send_json(404, {"error": "Unknown endpoint."})
        self.serve_static(path)

    def locked_call(self, fn):
        """Run one planner job at a time; map its errors to HTTP responses."""
        if not RUN_LOCK.acquire(blocking=False):
            return self.send_json(409, {"error": "A run is already in progress. Try again when it finishes."})
        try:
            return self.send_json(200, fn())
        except relief.RunError as e:
            return self.send_json(422, {"error": str(e), "trace_text": e.trace_text})
        except Exception as e:
            return self.send_json(500, {"error": f"{type(e).__name__}: {e}"})
        finally:
            RUN_LOCK.release()

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        if path in ("/api/run", "/api/edit"):
            try:
                data = self.read_json()
            except ValueError as e:
                return self.send_json(400, {"error": str(e)})
            provider = data.get("provider") or "groq"
            if provider not in llm.PROVIDERS:
                return self.send_json(400, {"error": f"provider must be one of {', '.join(llm.PROVIDERS)}."})
            if path == "/api/edit":
                try:
                    msg_id = int(data.get("id"))
                except (TypeError, ValueError):
                    return self.send_json(400, {"error": "id must be a message number."})
                return self.locked_call(lambda: relief.edit_message(msg_id, str(data.get("text", "")), provider=provider))
            text, mode = str(data.get("text", "")), data.get("mode", "auto")
            if mode not in ("auto", "new", "update"):
                return self.send_json(400, {"error": "mode must be auto, new or update."})
            return self.locked_call(lambda: relief.run(text, mode, provider=provider))
        if path in PARTNER_ROUTES:
            try:
                data = self.read_json()
                return self.send_json(200, PARTNER_ROUTES[path](data))
            except (ValueError, partners.PartnerError) as e:
                return self.send_json(400, {"error": str(e)})
        if path == "/api/reset":
            if not RUN_LOCK.acquire(blocking=False):
                return self.send_json(409, {"error": "A run is in progress."})
            try:
                shutil.rmtree(os.path.join(ROOT, relief.OUT), ignore_errors=True)
                return self.send_json(200, {"empty": True})
            finally:
                RUN_LOCK.release()
        self.send_json(404, {"error": "Unknown endpoint."})

    def send_download(self, name):
        """Hand over one of the files the planner writes to out/, as an attachment."""
        types = {"report.html": "text/html; charset=utf-8", "trace.txt": "text/plain; charset=utf-8",
                 "plan.json": "application/json; charset=utf-8"}
        file = os.path.join(ROOT, relief.OUT, name)
        if name not in types or not os.path.isfile(file):
            return self.send_json(404, {"error": "Nothing to download yet. Build a plan first."})
        with open(file, "rb") as f:
            body = f.read()
        self.send_response(200)
        self.send_header("Content-Type", types[name])
        self.send_header("Content-Disposition", f'attachment; filename="relief-{name}"')
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def serve_static(self, path):
        if not os.path.isdir(DIST):
            return self.send_json(404, {"error": "Web app not built. Run `npm run build` in web/, or use `npm run dev`."})
        file = os.path.normpath(os.path.join(DIST, path.lstrip("/")))
        if not file.startswith(DIST) or not os.path.isfile(file):
            file = os.path.join(DIST, "index.html")  # single-page app fallback
        with open(file, "rb") as f:
            body = f.read()
        self.send_response(200)
        self.send_header("Content-Type", mimetypes.guess_type(file)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(len(body)))
        if os.path.basename(file) in ("sw.js", "index.html", "manifest.webmanifest"):
            self.send_header("Cache-Control", "no-cache")  # installed apps pick up new versions
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        sys.stderr.write(f"{self.address_string()} {fmt % args}\n")


def main():
    os.chdir(ROOT)  # the planner reads .env and writes out/ relative to the project
    port = int(os.environ.get("PORT") or (sys.argv[1] if len(sys.argv) > 1 else 8000))
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Relief planner API on http://localhost:{port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
