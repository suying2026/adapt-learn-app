"""
Lumen Learn dev server · sends no-cache headers
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import sys, os

class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8768
os.chdir(os.path.dirname(os.path.abspath(__file__)))
print(f"Serving {os.getcwd()} at http://localhost:{port} (no-cache)")
ThreadingHTTPServer(('', port), NoCacheHandler).serve_forever()
