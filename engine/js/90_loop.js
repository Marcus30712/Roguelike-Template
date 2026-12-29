function hud() {
  const P = G.P;
  $('#xpfill').style.width = clamp(P.xp / P.next, 0, 1) * 100 + '%';
  $('#lvl').textContent = 'LV ' + P.lvl;
  const rem = G.bossDone ? 0 : Math.max(0, GAME.stageT - G.st);
  $('#clock').textContent = G.boss ? 'BOSS' : G.st >= GAME.stageT && G.mid ? 'MID' : fmtT(rem);
  {
    const cb = $('#callBtn');
    cb.style.setProperty('--p', Math.floor(G.call));
    cb.classList.toggle('ready', G.call >= 100);
    cb.title = _t('{call} (Space)');
  }
  $('#stats').innerHTML =
    _t('처치 {kills}<br><span class="c">{coin} {coins}</span>', {kills: G.kills, coins: G.coins}) +
    (G.cb.n >= 10 ? _t('<br><span style="color:{p}">연격 {n}</span>', {p: ['#efe6d2', '#ffd080', '#ffb060', '#ff8a6a', '#ff5a8a'][cbTier()], n: G.cb.n}) : '');
  ruleRun('hud');
  const bt = G.boss || G.mid,
    bb = $('#bossbar');
  if (bt) {
    bb.hidden = false;
    bb.classList.toggle('mid', !!bt.mid);
    const a = bt.act;
    bossTitle((hasPhase(bt) ? bossName(bt) : EN[bt.bossKind].n) + (a ? ` · ${BSK[a].label}` : ''));
    const morphs = phases(bt)
        .slice(bt.pn || 0)
        .map(q => q[0]),
      marks =
        bt.ults.map(u => `<s style="left:${u * 100}%"></s>`).join('') +
        morphs.map(u => `<s class="m" style="left:${u * 100}%"></s>`).join('');
    const box = $('#bossbb');
    if (box.dataset.m !== marks) {
      box.dataset.m = marks;
      box.innerHTML = '<i id="bossfill"></i>' + marks;
    }
    $('#bossfill').style.width = clamp(bt.hp / bt.maxHp, 0, 1) * 100 + '%';
  } else bb.hidden = true;
}

/* 체력 막대 위의 이름과 기술. 막대보다 길면 글자를 줄여 한 줄에 둔다 (v23.6). 글이나 창의 폭이 바뀔 때만 잰다 */
let titleFit = '';

function bossTitle(t) {
  const el = $('#bossname'),
    key = t + innerWidth;
  if (el.textContent === t && titleFit === key) return;
  el.textContent = t;
  el.style.fontSize = '';
  const w = el.getBoundingClientRect().width,
    max = $('#bossbar').getBoundingClientRect().width;
  if (!w) return;
  // 가려져 있어 못 잼. 다음에 다시
  titleFit = key;
  if (w > max) el.style.fontSize = Math.floor((150 * max) / w) / 10 + 'px';
}

/* v16.3 보상 창 순서: 전직이 대기 중이면 쌓인 레벨업 카드보다 먼저 연다.
   (늦게 열리면 「10레벨인데 전직 창이 안 뜬다」로 보이고, 5차 전직이 레벨 54를 넘기면 오의 각성이 일반 레벨업으로 바뀌어 사라졌다) */
function takeQueued() {
  const i = G.queue.indexOf('adv');
  return i >= 0 ? G.queue.splice(i, 1)[0] : G.queue.shift();
}

let last = performance.now(),
  hudT = 0;

let pm = {
    acc: 0,
    n: 0,
    slow: 0
  },
  fpsV = 60,
  errN = 0;

function perfWatch(raw) {
  fpsV += ((raw > 0 ? 1000 / raw : 60) - fpsV) * 0.05;
  if (meta.set.perf !== 'auto' || autoLow || !G || G.over || modal || document.hidden || raw > 250) return;
  pm.acc += raw;
  pm.n++;
  if (pm.acc >= 1000) {
    const avg = pm.acc / pm.n;
    pm.acc = 0;
    pm.n = 0;
    pm.slow = avg > 24 ? pm.slow + 1 : 0;
    if (pm.slow >= 3 && hdOn()) {
      entOff = true;
      pm.slow = 0;
      resize();
      toast(_t('느려져서 크기 2배를 껐다 (설정 → 「화면」)'));
      return;
    }
    if (pm.slow >= 3) {
      autoLow = true;
      applyPerf();
      resize();
      while (G.fx.length > CAP.p) G.fx.shift();
      toast(_t('느려져서 절약 모드를 켰다 (설정 → 「화면」)'));
    }
  }
}

function drawFps() {
  if (!meta.set.fps) return;
  ctx.save();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.font = '12px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(4, innerHeight - 22, 96, 18);
  ctx.fillStyle = fpsV < 40 ? '#ff8a6a' : '#9af0b0';
  ctx.fillText(`${Math.round(fpsV)} FPS${LOW ? _t(' · 절약') : ''}`, 8, innerHeight - 9);
  ctx.restore();
}

/* v20.2 시간 나누기: 한 장면이 1/30초보다 길면(느린 기기) 1/30초 이하 조각으로 나눠 update를 여러 번 부른다.
   예전에는 한 장면을 0.05초로 잘라 20fps 아래에서 게임이 느리게 흘렀다. 멈췄다 돌아온 장면은 0.25초까지만 따라잡는다 */
// v20.3 고정 진행: 게임은 늘 1/60초씩 진행(STEP)하고, 장면 길이는 모아 두었다가(stepAcc) 1/60초가 찰 때마다 진행한다.
// 그러면 같은 씨앗·같은 조작이면 장면 빠르기(fps)와 상관없이 같은 판. 한 장면은 FRAME_MAX(0.25초)까지만 따라잡는다.
const STEP = 1 / 60,
  FRAME_MAX = 0.25;

let stepAcc = 0;

function frame(now) {
  const raw = now - last;
  const dt = Math.min(FRAME_MAX, raw / 1000);
  last = now;
  if (gfxLost()) {
    requestAnimationFrame(frame);
    return;
  }
  try {
    stepAcc += dt * feClock(dt);
    for (let k = 0; k < 16 && stepAcc + 1e-9 >= STEP && G && !G.over && !modal; k++) {
      stepAcc -= STEP;
      update(STEP);
      if (!modal && G.queue.length && !G.over && G.clearT === undefined) {
        const q = takeQueued();
        if (q === 'adv') openAdv();
      else openLevel();
      }
    }
    if (!G || G.over || modal) stepAcc = 0;
    // 창이 열리거나 판이 끝나면 남은 시간은 버린다(창이 닫히면 새로 셈)
    if (stepAcc < 0) stepAcc = 0;
    if (!document.hidden) {
      render();
      drawFps();
    }
    if (G) {
      hudT -= dt;
      if (hudT <= 0) {
        hudT = 0.1;
        hud();
      }
    }
    perfWatch(raw);
    bgmTick(now / 1000);
  } catch (e) {
    diagErr(_t('오류'), e);
    if (errN++ < 5) console.warn('frame error', e);
  }
  try {
    diagWatch(raw);
  } catch (_) {
  } finally {
    requestAnimationFrame(frame);
  }
}

function onVisibility() {
  last = performance.now();
  stepAcc = 0;
  if (document.hidden && DIAG.hb) {
    DIAG.hb.hidden = true;
    diagSave();
  }
  pm.acc = 0;
  pm.n = 0;
  pm.slow = 0;
  if (document.hidden && G && !G.over && !modal) openPause();
  if (!document.hidden) resumeAudio();
  else if (AC && AC.state === 'running' && AC.suspend) AC.suspend().catch(() => {});
}

document.addEventListener('visibilitychange', onVisibility);
addEventListener('focus', () => {
  last = performance.now();
  stepAcc = 0;
});
