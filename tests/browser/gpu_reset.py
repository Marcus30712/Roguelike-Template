"""그래픽 장치(GPU 프로세스)를 죽여도 그림이 남고, 만들어 둔 사본이 지금 그림과 같은가"""
from common import *
ARGS = ['--use-angle=swiftshader', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-unsafe-swiftshader', '--use-gl=angle', '--disable-gpu-process-crash-limit']
COUNT = """()=>{const dots=c=>{const o=document.createElement('canvas');o.width=c.width;o.height=c.height;const x=o.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0);const d=x.getImageData(0,0,o.width,o.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>8)n++;return n};
 const g=[...VFXS.chunks.values()],d=b.getImageData(0,0,buf.width,buf.height).data;let z=0;for(let i=3;i<d.length;i+=40)if(d[i]<255)z++;
 return {hero:dots(charSpr(playerLook()).n),boss:dots(bossPic(STAGES[0].boss,0,0).n),mob:dots(mobPic(STAGES[0].early[0],0).n),vig:dots(vig),chunks:g.length,blank:g.filter(c=>!dots(c)).length,clear:z}}"""
STALE = """()=>{const ch=new Set(VFXS.chunks.values()),out=[];let n=0;for(const c of ALL){if(!c.keepOn||!c.width||ch.has(c)||c.todo)continue;n++;if(!c.kept){out.push('없음 '+c.width+'x'+c.height);continue}const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,k=c.kept.data;if(d.length!==k.length||d.some((v,i)=>v!==k[i]))out.push(c.width+'x'+c.height)}return {n,out}}"""
bad = []
ok = lambda c, m: c or bad.append(m)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=ARGS)
    p = b.new_page(viewport={'width': 1280, 'height': 640})
    errs = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    cdp = b.new_browser_cdp_session()
    p.add_init_script("window.ALL=new Set();const oc=document.createElement.bind(document);document.createElement=(t,...a)=>{const e=oc(t,...a);if(t==='canvas')ALL.add(e);return e}")
    p.goto(serve() + '?seed=4')
    p.wait_for_timeout(1200)
    p.evaluate("()=>{newGame(Object.keys(CHARS)[0],{seed:4});window.keep=setInterval(()=>{if(G){G.P.hp=G.P.maxHp;G.queue.length=0;if(modal)show(null)}},50)}")
    for s in range(ev(p, 'STAGES.length')):
        p.evaluate("s=>{for(const c of VFXS.chunks.values())ALL.delete(c);newGame(Object.keys(CHARS)[0],{seed:4});G.stage=s;for(const id in WD)if(G.weapons.length<8)addWeapon(id);spawnBoss(STAGES[s].mid,true);spawnBoss(STAGES[s].boss,false)}", s)
        p.wait_for_timeout(4000)
        r = p.evaluate(STALE)
        ok(r['n'] > 60 and not r['out'], f'사본이 낡음 막 {s + 1}: {r}')
    a = p.evaluate(COUNT)
    p.evaluate("()=>{window.lost=0;buf.addEventListener('contextlost',()=>lost++)}")
    for _ in range(2):
        cdp.send('Browser.crashGpuProcess')
        p.wait_for_timeout(3500)
    z = p.evaluate(COUNT)
    ok(p.evaluate('lost') > 0, '장치가 정말로 죽지 않음(시험이 헛돎)')
    for k in ('hero', 'boss', 'mob', 'vig'): ok(z[k] == a[k] > 0, f'{k} {a[k]} → {z[k]}')
    ok(z['chunks'] and not z['blank'] and not z['clear'], f'땅 {z}')
    p.evaluate("()=>{clearInterval(keep);goHome()}")
    p.wait_for_timeout(600)
    cdp.send('Browser.crashGpuProcess')
    p.wait_for_timeout(3500)
    n = p.evaluate("()=>{const d=ctx.getImageData(0,0,cvs.width,cvs.height).data,s=new Set();for(let i=0;i<d.length;i+=16)s.add(d[i]<<16|d[i+1]<<8|d[i+2]);return s.size}")
    ok(n > 20, f'시작 화면 {n}')
    ok(not errs, f'오류 {errs[:2]}')
done('gpu_reset', bad)
