"""화면 시험의 공용 부품: 게임을 조립해 작은 서버로 띄우고 실제 브라우저로 연다"""
import functools, http.server, pathlib, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
BOT = (ROOT / 'tests/lib/bot.js').read_text(encoding='utf8').replace("process.env.BOTSEED || 1", '1').replace('process.env.BR && G.P.tier === 0 ? +process.env.BR : ', '')


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(theme='_starter', out=None):
    out = out or tempfile.mkdtemp()
    subprocess.run([sys.executable, ROOT / 'tools/build.py', theme, '--out', out], check=True, stdout=subprocess.DEVNULL)
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=out))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://localhost:{s.server_port}/'


def page(b, w, h, lang='ko-KR', mobile=True, dpr=2):
    c = b.new_context(viewport={'width': w, 'height': h}, locale=lang, has_touch=mobile, is_mobile=mobile, device_scale_factor=dpr, service_workers='block')
    c.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
    p = c.new_page()
    p.errs = []
    p.on('pageerror', lambda e: p.errs.append(str(e)))
    p.on('console', lambda m: p.errs.append(m.text) if m.type in ('error', 'warning') and 'ERR_FAILED' not in m.text else None)
    return p


def ev(p, js):
    """게임의 이름을 그대로 쓰는 식을 돌린다"""
    return p.evaluate('s => (0, eval)(s)', js)


def bot(p):
    ev(p, BOT)


def done(name, bad):
    print('FAIL ' + name + ' | ' + ' | '.join(bad) if bad else 'PASS ' + name)
    sys.exit(1 if bad else 0)
