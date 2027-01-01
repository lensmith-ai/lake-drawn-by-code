#!/usr/bin/env python3
"""python3 start.py: the lake in your browser, served to this computer only. Ctrl+C stops it."""
import http.server
import threading
import webbrowser
from pathlib import Path

HERE = Path(__file__).resolve().parent
# the three files of the page, each by name; nothing else is given out
FILES = {'/': ('index.html', 'text/html'), '/index.html': ('index.html', 'text/html'),
         '/lake.css': ('lake.css', 'text/css'), '/lake.js': ('lake.js', 'text/javascript')}


class Lake(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        found = FILES.get(self.path.split('?')[0])
        if not found:
            return self.send_error(404)
        data = (HERE / found[0]).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', found[1] + '; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


def open_browser(address):
    if not webbrowser.open(address):
        print('No browser opened by itself: copy the address above into one.', flush=True)


def main():
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Lake) as server:   # 0: any free port
        address = f'http://127.0.0.1:{server.server_port}/'
        print(f'Your lake is at {address}  (Ctrl+C stops it)', flush=True)
        threading.Thread(target=open_browser, args=(address,), daemon=True).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print('Stopped.')


if __name__ == '__main__':
    main()
