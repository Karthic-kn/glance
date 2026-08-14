#!/usr/bin/env python3
"""Static server for the Glance prototype.

Plain `python3 -m http.server` caches ES modules aggressively, so edits to
files under src/ don't show up on reload. This disables caching.

    python3 serve.py [port]     # default 4321
"""

import http.server
import socketserver
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 4321


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, max-age=0')
        super().end_headers()

    def log_message(self, fmt, *args):
        pass  # keep the console quiet


socketserver.TCPServer.allow_reuse_address = True

with socketserver.TCPServer(('', PORT), NoCacheHandler) as httpd:
    print(f'Glance prototype → http://localhost:{PORT}  (ctrl-c to stop)')
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
