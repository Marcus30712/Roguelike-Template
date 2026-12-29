"""앱 저장본: 인터넷이 끊겨도 열리고, 같은 주소의 다른 게임 저장본을 지우지 않는다"""
from common import *
import re
bad = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    c = b.new_context(viewport={'width': 390, 'height': 844})
    p = c.new_page()
    u = serve()
    p.goto(u)
    p.evaluate("caches.open('other@v1').then(c => c.put('/x', new Response('1')))")
    p.evaluate('navigator.serviceWorker.ready')
    p.wait_for_timeout(900)
    p.reload(); p.wait_for_timeout(500)
    ks = p.evaluate('caches.keys()')
    if 'other@v1' not in ks or not any(re.match(r'starter@v', k) for k in ks): bad.append(f'저장본 {ks}')
    c.set_offline(True)
    p.reload(); p.wait_for_timeout(500)
    if p.locator('#startBtn').count() != 1 or p.is_hidden('#title'): bad.append('인터넷 없이 안 열림')
    p.click('#startBtn'); p.wait_for_timeout(300)
    if not p.evaluate('!!G'): bad.append('인터넷 없이 시작 못 함')
    if not p.evaluate('meta.set && GAME.saveKey in localStorage || Object.keys(localStorage).every(k => k.startsWith(GAME.saveKey))'): bad.append('저장 칸')
done('pwa', bad)
