"""실제 브라우저에서 시작 → 레벨업 → 전직 → 진화 → 보스 변신 → 끝 → 다시. 오류 0"""
from common import *
bad = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    p = page(b, 390, 844)
    p.goto(serve())
    p.wait_for_timeout(500)
    if p.is_hidden('#title'): bad.append('시작 화면이 없음')
    p.click('#startBtn')
    p.wait_for_timeout(400)
    if ev(p, '!G || modal'): bad.append('판이 시작되지 않음')
    # 진짜로 끌어서 움직인다
    x0 = ev(p, 'G.P.x')
    p.mouse.move(180, 500); p.mouse.down(); p.mouse.move(260, 500, steps=4); p.wait_for_timeout(500); p.mouse.up()
    if ev(p, 'G.P.x') - x0 < 10: bad.append('끌어도 움직이지 않음')
    # 레벨업 카드를 손으로 고른다
    ev(p, 'gainXp(G.P.next)')
    p.wait_for_selector('#levelup:not([hidden])', timeout=8000)
    p.wait_for_timeout(700)
    n = ev(p, "JSON.stringify([G.weapons.map(w => w.id + w.lv), G.passives])")
    p.click('#opt0')
    p.wait_for_timeout(200)
    if ev(p, "JSON.stringify([G.weapons.map(w => w.id + w.lv), G.passives])") == n or ev(p, 'modal'): bad.append('카드를 눌러도 그대로')
    bot(p)
    ev(p, 'window.requestAnimationFrame = () => 0')
    seen = ev(p, """(() => { const S = new Set(); let morph = 0, tries = 0; const go = newGame, r = {};
      for (; tries < 8; tries++) { BOTDONE = 0; newGame(G.cid, {seed: tries + 1, diff: 'easy'});
        for (let i = 0; i < 60 * 60 * 12 && !G.over; i++) { if (modal) S.add(modal); if (G.morph) morph = 1; botStep(); if (i % 90 === 0) render(), hud(); }
        r.evo = G.rs.evo.size; r.tier = G.P.tier; r.stage = G.stage; r.win = G.P.hp > 0; if (r.win) break; }
      return {...r, morph, seen: [...S]}; })()""".replace('BOTDONE = 0; ', ''))
    if not seen['win']: bad.append('여덟 판에 끝까지 못 감')
    for k, v in (('evo', 1), ('tier', 1), ('morph', 1)):
        if seen[k] < v: bad.append(f'{k} 없음 {seen}')
    for s in ('levelup', 'adv', 'chest'):
        if s not in seen['seen']: bad.append(f'{s} 창이 안 뜸')
    p.wait_for_selector('#over:not([hidden])', timeout=5000)
    p.click('#againBtn'); p.wait_for_timeout(200)
    if ev(p, 'G.over || G.stage || G.kills'): bad.append('다시 하기')
    ev(p, 'openPause()'); p.click('#quitBtn'); p.wait_for_selector('#over:not([hidden])', timeout=5000); p.click('#homeBtn'); p.wait_for_timeout(200)
    if p.is_hidden('#title') or not p.inner_text('#titleCoins'): bad.append('처음 화면의 최고 기록')
    p.reload(); p.wait_for_timeout(400)
    if not p.inner_text('#titleCoins'): bad.append('다시 열면 기록이 사라짐')
    errs = [e for e in p.errs if 'Service Worker' not in e]
    if errs: bad.append('오류 ' + ' / '.join(errs[:3]))
done('flow', bad)
