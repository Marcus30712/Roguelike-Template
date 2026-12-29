"""한 장면에 걸리는 시간: 졸개 150 · 탄 · 장판 · 경고를 두고 재어 한도(밀리초) 아래인가.
다른 게임과 견주기: python3 tests/browser/perf.py /다른/게임/index.html (같은 엔진의 게임이면 번갈아 잰다)"""
from common import *
SETUP = """()=>{ if(window.claude)delete window.claude; window.requestAnimationFrame=()=>0; const c=Object.keys(CHARS)[0];
 newGame.length>3||/curse/.test(newGame.toString().slice(0,80))?newGame(c,[],0,'normal','normal',4):newGame(c,{seed:4}); try{meta.set.story='off'}catch(e){} show(null);
 const L=STAGES[0].early.concat(STAGES[0].late); for(let i=0;i<150;i++){const a=i*2.4,d=30+i*1.1;const e=spawnEnemy(L[i%L.length],Math.cos(a)*d,Math.sin(a)*d*.8);e.hp=e.maxHp=1e9;e.vr=null}
 G.weapons.length=0; G.spawnT=G.eliteT=G.potT=1e9; }"""
MEASURE = """()=>{ const A=[];let u=0,r=0; for(let k=0;k<240;k++){ G.queue.length=0; if(modal)show(null); G.P.hp=G.P.maxHp; G.st=5;
  if(k%20===0){ for(let i=0;i<6;i++)zone({x:G.P.x+i*20-50,y:G.P.y+20,r:20,life:.5,dmg:1,col:'#ff9a3a'}); for(let i=0;i<5;i++)warn({x:G.P.x+i*30-60,y:G.P.y-40,r:18,t:.5,dmg:0.1,col:'#ff3a2a'}); for(let i=0;i<24;i++)ebul(G.P.x+200,G.P.y,i/24*6.28,60,{dmg:0.1}) }
  const t0=performance.now(); update(1/60); const t1=performance.now(); render(); b.getImageData(0,0,1,1); const t2=performance.now(); if(k>40){A.push(t2-t0);u+=t1-t0;r+=t2-t1} }
  A.sort((x,y)=>x-y); return {upd:+(u/199).toFixed(2),draw:+(r/199).toFixed(2),mid:+A[A.length>>1].toFixed(2),p95:+A[Math.floor(A.length*.95)].toFixed(2),n:G.enemies.length} }"""
bad = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    G = [('이 게임', serve())] + ([('견줄 게임', 'file://' + sys.argv[1])] if len(sys.argv) > 1 else [])
    R = {n: [] for n, _ in G}
    for _ in range(6 if len(G) > 1 else 2):
        for n, u in G:
            p = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
            p.goto(u); p.wait_for_timeout(900)
            p.evaluate(SETUP); R[n].append(p.evaluate(MEASURE)); p.close()
    for n in R:
        for x in R[n]: print(n, x)
    mid = min(x['mid'] for x in R['이 게임'])
    if mid > 24: bad.append(f'한 장면 {mid}ms (한도 24ms)')
    if len(G) > 1:
        k = mid / min(x['mid'] for x in R['견줄 게임'])
        print('비율', round(k, 2))
        if k > 1.1: bad.append(f'견줄 게임의 {k:.2f}배')
done('perf', bad)
