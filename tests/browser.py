"""Optional local integration test using isolated, disposable browser profiles."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import argparse
import json
import os
import queue
import shutil
import socket
import subprocess
import tempfile
import threading
import time
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
results = queue.Queue()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / 'tests/fixtures'), **kwargs)

    def do_GET(self):
        if self.path.startswith('/must-not-load'):
            results.put('Unexpected linked document subrequest')
        if self.path.startswith('/result?'):
            results.put(unquote(self.path.split('?', 1)[1]))
            self.send_response(204)
            self.end_headers()
        else:
            if self.path in ['/membership.html','/policy.html']:
                if self.headers.get('Referer') or self.headers.get('Cookie'):
                    results.put('Unexpected linked document credential or referrer')
            super().do_GET()


def prepare(tmp, target, url):
    source = tmp / 'test-extension'
    shutil.copytree(ROOT / 'build' / target, source)
    manifest = json.loads((source / 'manifest.json').read_text())
    manifest['host_permissions'] = ['http://127.0.0.1/*']
    (source / 'manifest.json').write_text(json.dumps(manifest))
    # The production install listener has to open welcome.html for the test to start.
    with (source / 'welcome.html').open('a', encoding='utf8') as page:
        page.write('<script src="boot.js"></script>')
    # Test-only isolated-world handle. Keep the real shadow root closed to page JS.
    hints = source / 'hints.js'
    hints.write_text(hints.read_text(encoding='utf8').replace('root = host.attachShadow',
                      'root = globalThis.testCard = host.attachShadow'), encoding='utf8')
    query = '?screenshots' if target == 'chrome' else ''
    (source / 'boot.js').write_text(
        'if (window === window.top) location.replace("check.html' + query + '")')
    (source / 'fixture.js').write_text('const fixture = ' + json.dumps(url))
    (source / 'check.html').write_text('<!doctype html><meta charset="utf-8"><body><script src="fixture.js"></script><script src="check.js"></script>')
    shutil.copy(ROOT / 'tests/browser-check.js', source / 'check.js')
    return source


def chrome(tmp, source):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as engine:
        browser = engine.chromium.launch_persistent_context(
            tmp / 'profile', channel='chromium', headless=True,
            args=[f'--disable-extensions-except={source}', f'--load-extension={source}'],
            viewport={'width': 1160, 'height': 1300})
        print(browser.browser.version, flush=True)
        browser.on('page', lambda p: p.on('pageerror', lambda e: print(e, flush=True)))
        captured = False
        popup = False
        for _ in range(230):
            browser.pages[0].wait_for_timeout(200)
            if not results.empty():
                break
            for page in browser.pages:
                if page.url.startswith('chrome-extension:') and page.title() in ['Inline ready','Bundle ready']:
                    demo = next(p for p in browser.pages if p.url.endswith('/inline.html'))
                    first = page.title() == 'Inline ready'
                    demo.set_viewport_size({'width': 1240, 'height': 830})
                    demo.wait_for_timeout(200)
                    demo.screenshot(path=ROOT / ('build/inline.png' if first else 'build/linked.png'))
                    if first:
                        demo.set_viewport_size({'width': 375, 'height': 720})
                        demo.wait_for_timeout(150)
                        demo.screenshot(path=ROOT / 'build/narrow.png')
                        assert demo.evaluate("""() => {
                          const b=document.querySelector('.continue'), r=b.getBoundingClientRect()
                          return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b
                        }""")
                        demo.set_viewport_size({'width': 1240, 'height': 830})
                        demo.wait_for_timeout(400)
                    worker = browser.service_workers[0]
                    x, y = worker.evaluate("""async first => {
                      const tab = (await chrome.tabs.query({})).find(t=>t.url?.endsWith('inline.html'))
                      return (await chrome.scripting.executeScript({target:{tabId:tab.id},args:[first],func:first=>{
                        const el = first ? globalThis.testCard.querySelector('#review') :
                          [...globalThis.testCard.querySelectorAll('button')].at(-1)
                        el.scrollIntoView({block:'center'})
                        const r = el.getBoundingClientRect()
                        return [r.x+r.width/2,r.y+r.height/2]
                      }}))[0].result
                    }""", first)
                    demo.mouse.click(x,y)
                    if not first:
                        demo.wait_for_timeout(500)
                        reader = next(p for p in browser.pages if 'reader.html' in p.url)
                        reader.locator('#save-all').click(timeout=3500)
                        reader.wait_for_selector('#library .entry',timeout=3500)
                        reader.close()
                    page.evaluate("document.title = 'Inline clicked'" if first else "document.title = 'Bundle saved'")
                    break
                if not popup and page.url.startswith('chrome-extension:') and page.title() == 'Popup ready':
                    page.frame_locator('iframe').locator('body.popup').screenshot(path=ROOT / 'build/popup.png')
                    page.evaluate("document.title = 'Popup captured'")
                    popup = True
                if not captured and page.url.startswith('chrome-extension:') and page.title() == 'Comparison ready':
                    page.screenshot(path=ROOT / 'build/compare.png')
                    page.evaluate("document.title = 'Comparison captured'")
                    captured = True
                    break
        if results.empty():
            print('Pages at timeout', [p.url for p in browser.pages])
        browser.close()


def firefox(tmp, source):
    # Marionette's local temporary add-on installer, on an isolated profile only.
    exe = os.getenv('FIREFOX_BIN') or shutil.which('firefox') or r'C:\Program Files\Mozilla Firefox\firefox.exe'
    profile = tmp / 'profile'
    profile.mkdir()
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        port = s.getsockname()[1]
    (profile / 'user.js').write_text(f'user_pref("marionette.port", {port});\n')
    addon = shutil.make_archive(str(tmp / 'check'), 'zip', source)
    proc = subprocess.Popen([exe, '-headless', '-no-remote', '-profile', str(profile), '-marionette'],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(100):
            try:
                client = socket.create_connection(('127.0.0.1', port), timeout=.3)
                break
            except OSError:
                time.sleep(.15)
        else:
            raise RuntimeError('Marionette did not start')
        with client:
            client.settimeout(60)
            stream = client.makefile('rb')

            def read():
                size = b''
                while (char := stream.read(1)) != b':':
                    if not char:
                        raise EOFError()
                    size += char
                return json.loads(stream.read(int(size)))

            def command(idx, method, params):
                packet = json.dumps([0, idx, method, params]).encode()
                client.sendall(str(len(packet)).encode() + b':' + packet)
                reply = read()
                if reply[2]:
                    raise RuntimeError(reply[2])
                return reply[3]

            read()
            session = command(1, 'WebDriver:NewSession', {'capabilities': {}})
            print(session['capabilities']['browserVersion'], flush=True)
            print(command(2, 'Addon:Install', {'path': addon, 'temporary': True}), flush=True)
            for _ in range(260):
                if not results.empty():
                    break
                time.sleep(.2)
            command(3, 'Marionette:Quit', {'flags': ['eForceQuit']})
    finally:
        try:
            proc.wait(timeout=20)
        except subprocess.TimeoutExpired:
            proc.terminate()
            proc.wait(timeout=5)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('target', choices=['chrome', 'firefox'])
    target = parser.parse_args().target
    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, tempfile.TemporaryDirectory() as tmp:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        path = Path(tmp)
        extension = prepare(path, target, f'http://127.0.0.1:{server.server_port}/')
        try:
            (chrome if target == 'chrome' else firefox)(path, extension)
            result = results.get(timeout=1)
        finally:
            server.shutdown()
        print(target, result)
        if result != 'PASS':
            raise SystemExit(1)
