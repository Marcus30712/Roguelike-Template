"""여섯 화면 크기 × 세 언어: 글이 넘치거나 잘리지 않고, 창이 화면 폭 안에 있다"""
from common import *
SIZES = [(320, 568), (390, 844), (568, 320), (844, 390), (1280, 640), (1918, 898)]
SCAN = """() => { const W = innerWidth, out = [];
  if (document.documentElement.scrollWidth > W + 1 || document.querySelector('#overlay').scrollWidth > W + 1) out.push('옆으로 넘침');
  for (const el of document.querySelectorAll('#overlay .screen:not([hidden]) *, #hud:not([hidden]) *, #hudbtns:not([hidden]) *')) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
    if (r.left < -1 || r.right > W + 1) out.push('화면 밖 ' + (el.id || el.className) + ' ' + el.textContent.slice(0, 20));
    if (/^(BUTTON|H1|H2|B|SPAN|P)$/.test(el.tagName) && el.scrollWidth > el.clientWidth + 2 && el.clientWidth && getComputedStyle(el).overflow !== 'visible') out.push('잘림 ' + el.textContent.slice(0, 24));
    if (el.tagName === 'BUTTON' && el.textContent.trim() && el.scrollWidth > el.clientWidth + 2) out.push('단추 글 넘침 ' + (el.id || el.textContent.slice(0, 16)));
  } return [...new Set(out)].slice(0, 4); }"""
bad = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    u = serve()
    for w, h in SIZES:
        p = page(b, w, h, mobile=w < 1000, dpr=1)
        p.goto(u); p.wait_for_timeout(250)
        for l in ('ko', 'en', 'zh'):
            ev(p, f"goHome(); setLang('{l}', false); renderTitle(); show('title')")
            def scan(name):
                p.wait_for_timeout(40)
                for x in p.evaluate(SCAN): bad.append(f'{w}×{h} {l} {name}: {x}')
            scan('시작')
            if ev(p, "document.querySelector('#overlay').scrollHeight > innerHeight + 1") and h >= 560: bad.append(f'{w}×{h} {l} 시작 화면이 한 장에 안 담김')
            ev(p, "newGame('keeper', {seed: 1}); G.P.lvl = 12; G.kills = 12345; G.coins = 678; addWeapon('flare'); addWeapon('arrow'); addWeapon('halo'); G.passives = {oil: 5, coal: 2, feather: 1, bread: 3}; refreshSlots(); G.cb.n = 50; spawnBoss(STAGES[1].boss, false); hud(); 0")
            scan('싸움')
            ev(p, 'openLevel()'); scan('레벨업')
            ev(p, 'openAdv()'); scan('전직')
            ev(p, 'grantTier(1); openAdv()'); scan('둘째 전직')
            ev(p, 'openChest(2)'); scan('상자')
            for t in 'wps': ev(p, f"show(null); openStatus(); stTab = '{t}'; renderStatus()"); scan('상태 ' + t)
            ev(p, 'closeStatus(); show(null); openPause()'); scan('정지')
            for t in ('base', 'view', 'save', 'app'): ev(p, f"openSettings('pause'); showSetTab('{t}')"); scan('설정 ' + t)
            for i in range(3): ev(p, f"openHelp('pause'); helpAt = {i}; renderHelp()"); scan(f'도움말 {i}')
            ev(p, 'show(null); endGame(false); show("over")'); scan('끝')
            ev(p, 'G.over = true')
        errs = [e for e in p.errs if 'Service Worker' not in e]
        if errs: bad.append(f'{w}×{h} 오류 {errs[0]}')
        p.context.close()
print(len(bad)); done('sizes', bad[:14])
