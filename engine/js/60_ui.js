/* 판이 끝날 때 받는 돈: 주운 것 + 처치 · 막 · 완주 보너스, 난이도로 곱한다 */
function runEarned(cleared) {
  return Math.round(
    (G.coins + Math.floor(G.kills / 25) + G.stage * 15 + (cleared ? 150 : 0)) * DIFFS[G.diff].coin
  );
}

function mergeRun() {
  const rs = G.rs,
    st = meta.stats;
  for (const k of ['kills', 'elites', 'mids', 'pots', 'heals', 'calls', 'graze', 'variants', 'rageKills'])
    st[k] = (st[k] || 0) + (rs[k] || 0);
  st.comboMax = Math.max(st.comboMax || 0, rs.comboMax || 0);
  for (const k in rs) if (k.startsWith('boss_')) st[k] = (st[k] || 0) + rs[k];
  st.maxStage = Math.max(st.maxStage || 0, G.stage + 1);
  st.maxLevel = Math.max(st.maxLevel || 0, rs.maxLevel);
  st['tier_' + G.cid] = Math.max(st['tier_' + G.cid] || 0, G.P.tier);
  st['kills_' + G.cid] = (st['kills_' + G.cid] || 0) + rs.kills;
  if (G.P.tier && G.P.branch != null) {
    const bk = 'br' + G.P.branch + '_' + G.cid;
    st[bk] = Math.max(st[bk] || 0, G.P.tier);
  }
  st.evoList = [...new Set([...(st.evoList || []), ...rs.evo])];
  for (const id in rs.seen) {
    const m =
      meta.seen[id] ||
      (meta.seen[id] = {
        s: 1,
        k: 0
      });
    m.k += rs.seen[id].k;
  }
  G.merged = true;
}

/* ======================= level-up options ======================= */
const jobHas = (d, c) => d.job === c || !!(d.also && d.also.includes(c));

// also = 함께 쓰는 인물들
const jobOk = d => !d.job || jobHas(d, G.cid);

const wUnlocked = id => !WD[id].lock || unlocked('w:' + id);

const W_SLOTS = 4,
  // 무기(type w) 칸
  P_SLOTS = 4,
  // 보조 물건 칸
  STAGE_CHEST = 2;

// 막 끝 상자 강화 수(예전 3, 삼재 +1은 그대로)
/* 무기가 더 클 곳이 없는지: 진화·합공 무기는 진화 Lv 5, 직업 기술은 숙련 3, 진화 안 한 무기는 Lv 5 */
function wFull(w) {
  const d = WD[w.id];
  if (w.lv < d.max) return false;
  if (d.type === 'c') return (w.mas || 0) >= MAS_MAX;
  if (w.evo) return (w.ev2 || 0) >= EV2_MAX;
  return true;
}

/* 다 큰 뒤에도 키울 곳(진화 Lv·숙련) — 레벨업 카드와 상자가 같이 씀 */
function growOpts(B) {
  const o = [];
  for (const w of G.weapons) {
    if (B && B.has(w.id)) continue;
    const d = WD[w.id];
    if (w.evo && w.lv >= d.max && (w.ev2 || 0) < EV2_MAX)
      o.push({
        k: 'evup',
        id: w.id,
        wt: 1.2
      });
    else if (d.type === 'c' && w.lv >= d.max && (w.mas || 0) < MAS_MAX)
      o.push({
        k: 'mas',
        id: w.id,
        wt: 1.2
      });
  }
  return o;
}

function genOptions() {
  const pool = [],
    B = G.banned;
  for (const w of G.weapons) {
    if (w.lv < WD[w.id].max && !B.has(w.id))
      pool.push({
        k: 'wup',
        id: w.id,
        wt: WD[w.id].type === 'c' ? 1.5 : 1.3
      });
  }
  const wc = G.weapons.filter(w => WD[w.id].type === 'w').length;
  if (wc < W_SLOTS)
    for (const id in WD) {
      const d = WD[id];
      if (d.type === 'w' && jobOk(d) && wUnlocked(id) && !B.has(id) && !G.weapons.some(w => w.id === id))
        pool.push({
          k: 'wnew',
          id,
          wt: d.job ? 1.3 : 0.9
        });
    }
  const pc = Object.keys(G.passives).length;
  for (const id in PD) {
    const d = PD[id];
    if (!jobOk(d) || B.has(id)) continue;
    const l = G.passives[id] || 0;
    if (l > 0 && l < d.max)
      pool.push({
        k: 'pup',
        id,
        wt: 1
      });
    else if (!l && pc < P_SLOTS)
      pool.push({
        k: 'pnew',
        id,
        wt: d.job ? 1 : 0.7
      });
  }
  pool.push(...growOpts(B));
  if (G.P.lvl >= 50 || !pool.length)
    for (const w of G.weapons)
      if (wFull(w) && !B.has(w.id))
        pool.push({
          k: 'lb',
          id: w.id,
          wt: 0.8
        });
  const n = G.P.luck ? 4 : 3,
    picks = [];
  while (picks.length < n && pool.length) {
    const tot = pool.reduce((s, o) => s + o.wt, 0);
    let r = rand() * tot,
      i = 0;
    for (; i < pool.length - 1; i++) {
      r -= pool[i].wt;
      if (r <= 0) break;
    }
    picks.push(pool.splice(i, 1)[0]);
  }
  if (!picks.length)
    return [
      {
        k: 'heal'
      },
      {
        k: 'cash'
      }
    ].map(decorate);
  return picks.map(decorate);
}

/* 가진 무기·기술의 아이콘 칸: 단계 그림이 있는 무기(방패)만 단계 그림, 직업 기술·다른 무기는 예전 iconHTML(직업 기술은 도장) */
function wIconHTML(w) {
  const d = WD[w.id];
  return d && d.lvName ? `<img src="${wIcon(w)}" alt="">` : iconHTML(w.id);
}

function iconHTML(id) {
  if (!id) return '';
  const d = WD[id];
  if (d && d.type === 'c') return `<span class="seal" style="background:${d.col}">${d.g}</span>`;
  return `<img src="${ICON[id]}" alt="">`;
}

/* 진화 짝 강조: 무기 카드는 짝 물건을 가졌는지, 물건 카드는 그것과 짝인 무기를 가졌는지 보여 준다.
   evoState → {kind:'w'|'p', pair(강조할지), ready(상자를 열면 진화), rows:[{wid,pid,own,lv,evoName}]} · 진화했거나 짝이 없으면 null */
function evoState(o) {
  if (!G) return null;
  if (o.k === 'wnew' || o.k === 'wup') {
    const d = WD[o.id];
    if (!d || d.type !== 'w' || !d.evo) return null;
    const w = G.weapons.find(w => w.id === o.id);
    if (w && w.evo) return null;
    const lv = w ? w.lv : 0,
      has = (G.passives[d.evo] || 0) > 0,
      nl = o.k === 'wup' ? lv + 1 : 1;
    return {
      kind: 'w',
      pair: has,
      ready: has && nl >= d.max,
      rows: [
        {
          wid: o.id,
          pid: d.evo,
          own: has,
          lv,
          evoName: d.evoName
        }
      ]
    };
  }
  if (o.k === 'pnew' || o.k === 'pup') {
    const rows = [];
    for (const wid in WD) {
      const d = WD[wid];
      if (d.evo !== o.id || d.type !== 'w' || !jobOk(d)) continue;
      const w = G.weapons.find(w => w.id === wid);
      if (w) {
        if (!w.evo)
          rows.push({
            wid,
            pid: o.id,
            own: true,
            lv: w.lv,
            evoName: d.evoName
          });
      } else if (wUnlocked(wid))
        rows.push({
          wid,
          pid: o.id,
          own: false,
          lv: 0,
          evoName: d.evoName
        });
    }
    if (!rows.length) return null;
    rows.sort((a, b) => b.own - a.own);
    return {
      kind: 'p',
      pair: rows.some(r => r.own),
      ready: rows.some(r => r.own && r.lv >= WD[r.wid].max),
      rows
    };
  }
  return null;
}

const epH = (id, name, own, lv) =>
  `<span class="ep ${own ? 'own' : 'no'}"><img src="${
    lv
      ? wIcon({
          id,
          lv
        })
      : ICON[id]
  }" alt="">${name}</span>`;

function evoHTML(o) {
  const st = evoState(o);
  if (!st) return '';
  if (st.kind === 'w') {
    const r = st.rows[0];
    return _t(
      '<span class="evo"><span class="et">진화 짝</span> {p} <i class="{p2}">{p3}</i> → <b>{evoName}</b>{p4}</span>',
      {
        p: epH(r.pid, PD[r.pid].name, r.own),
        p2: r.own ? 'y' : 'n',
        p3: r.own ? _t('보유') : _t('아직 없음'),
        evoName: r.evoName,
        p4: st.ready
          ? _t('<em>{p}보물상자를 열면 진화</em>', {
              p: o.k === 'wup' ? _t('이번에 LV ') + WD[o.id].max + ' · ' : ''
            })
          : ''
      }
    );
  }
  const pn = PD[o.id].name;
  return _t('<span class="evo"><span class="et">진화 짝</span>{p}{p2}</span>', {
    p: st.rows
      .map(
        r =>
          `<span class="er">${epH(
            r.wid,
            r.own
              ? wName({
                  id: r.wid,
                  lv: r.lv
                })
              : WD[r.wid].name,
            r.own,
            r.own && r.lv
          )} <i class="${r.own ? 'y' : 'n'}">${r.own ? _t('보유 LV ') + r.lv : _t('없음')}</i> + ${pn} → <b>${r.evoName}</b></span>`
      )
      .join(''),
    p2: st.ready ? _t('<em>보물상자를 열면 진화</em>') : ''
  });
}

function decorate(o) {
  if (o.k === 'heal')
    return {
      ...o,
      ic: iconHTML('heal'),
      name: _t('{heal}'),
      desc: _t('체력을 50 회복한다.'),
      badge: _t('보급'),
      bc: ''
    };
  if (o.k === 'cash')
    return {
      ...o,
      ic: iconHTML('coin'),
      name: _t('{coin} 꾸러미'),
      desc: _t('{coin} 25{coinU:을} 얻는다.'),
      badge: _t('보급'),
      bc: ''
    };
  if (o.k === 'evup' || o.k === 'mas') {
    const w = G.weapons.find(w => w.id === o.id),
      ev = o.k === 'evup',
      a = ev ? w.ev2 || 0 : w.mas || 0,
      b = a + 1,
      mx = ev ? EV2_MAX : MAS_MAX,
      cd = ev ? (b === 3 || b === 5 ? _t(' · 재사용 −5%') : '') : b === MAS_MAX ? _t(' · 재사용 −10%') : '';
    return {
      ...o,
      ic: wIconHTML(w),
      name: wName(w) + (ev ? _t(' 진화 성장') : _t(' 숙련')),
      desc: _t('피해 +{p}% · 최대 체력 +{h} · 초당 회복 +{r}{cd}.', {
        p: Math.round((ev ? EV2_STEP : MAS_STEP) * 100),
        h: TRAIN_HP,
        r: TRAIN_REGEN,
        cd
      }),
      badge: ev
        ? _t('진화 Lv {a} → {b}/{m}', {
            a,
            b,
            m: mx
          })
        : _t('숙련 {a} → {b}/{m}', {
            a,
            b,
            m: mx
          }),
      bc: ev ? 'lb' : 'cls'
    };
  }
  if (o.k === 'lb') {
    const w = G.weapons.find(w => w.id === o.id),
      l = w.lb || 0;
    return {
      ...o,
      ic: iconHTML(o.id),
      name: wName(w) + _t(' 한계 돌파'),
      desc: _t('피해 +5%{p}. 끝없이 쌓을 수 있다.', {
        p: (l + 1) % 5 === 0 ? _t(' · 범위 +10%') : ''
      }),
      badge: _t('돌파 {l} → {p}', {
        l: l,
        p: l + 1
      }),
      bc: 'lb'
    };
  }
  if (o.k === 'wnew' || o.k === 'wup') {
    const d = WD[o.id],
      w = G.weapons.find(w => w.id === o.id);
    if (o.k === 'wnew')
      return {
        ...o,
        ic: wIconHTML({
          id: o.id,
          lv: 1
        }),
        name: wName({
          id: o.id,
          lv: 1
        }),
        desc: d.desc[0] + evoHTML(o),
        badge: d.job ? _t('전용 무기') : _t('신규 무기'),
        bc: d.job ? 'job' : 'new',
        pair: !!(evoState(o) || {}).pair
      };
    return {
      ...o,
      ic: wIconHTML(w),
      name: !w.evo && d.lvName && wName(w) !== wName(w, w.lv + 1) ? `${wName(w)} → ${wName(w, w.lv + 1)}` : wName(w),
      desc: d.desc[w.lv] + evoHTML(o),
      badge: `LV ${w.lv} → ${w.lv + 1}`,
      bc: d.type === 'c' ? 'cls' : '',
      pair: !!(evoState(o) || {}).pair
    };
  }
  const d = PD[o.id],
    l = G.passives[o.id] || 0;
  return {
    ...o,
    ic: iconHTML(o.id),
    name: d.name,
    desc: d.desc + evoHTML(o),
    badge: l ? `LV ${l} → ${l + 1}` : d.job ? _t('전용 {relic}') : _t('신규 {relic}'),
    bc: l ? '' : d.job ? 'job' : 'new',
    pair: !!(evoState(o) || {}).pair
  };
}

/* 진화 Lv·숙련이 오를 때마다 몸도 조금 자란다 */
const TRAIN_HP = 6,
  TRAIN_REGEN = 0.075;
function growUp() {
  G.base.maxHp += TRAIN_HP;
  G.base.regen += TRAIN_REGEN;
  recompute();
}
function applyOpt(o) {
  if (o.k === 'heal') heal(50);
  else if (o.k === 'cash') G.coins += 25;
  else if (o.k === 'wnew') addWeapon(o.id);
  else if (o.k === 'wup') G.weapons.find(w => w.id === o.id).lv++;
  else if (o.k === 'evup') {
    const w = G.weapons.find(w => w.id === o.id);
    if ((w.ev2 || 0) < EV2_MAX) {
      w.ev2 = (w.ev2 || 0) + 1;
      growUp();
    }
  } else if (o.k === 'mas') {
    const w = G.weapons.find(w => w.id === o.id);
    if ((w.mas || 0) < MAS_MAX) {
      w.mas = (w.mas || 0) + 1;
      growUp();
    }
  } else if (o.k === 'lb') {
    const w = G.weapons.find(w => w.id === o.id);
    w.lb = (w.lb || 0) + 1;
  } else {
    G.passives[o.id] = (G.passives[o.id] || 0) + 1;
    recompute();
  }
  refreshSlots();
}

const wIcon = w => ICON[w.id];

/* ======================= screens ======================= */
const ARM_MS = 500;

// 입력 보호: 고르기 창이 열린 뒤 0.5초 동안 누름 무시(프로젝트 규칙 0.3~0.6초, 에서 0.18초 → 0.5초로 되돌림)
const PICK_SCREENS = new Set(['levelup', 'adv', 'chest']);

let armUntil = 0;

/* 빠르게 두 번 누르면 둘째 누름이 새로 열린 창의 같은 자리에 떨어진다(「수련 도장」을 두 번 누르니 수련을 사 버림).
   누름 하나로 창이 바뀐 지 0.4초 안에 같은 자리에 온 누름은 버린다. 저절로 열린 창의 첫 누름은 버리지 않는다. 거는 곳은 아래의 #overlay click
   판의 단추(소리 · 상태 · 정지)에도 건다: 「판」이 화면 아래의 같은 자리에 와서, 두 번 누르면 막 시작한 판의 소리가 꺼지거나 멈췄다 */
const GHOST_MS = 400;

let tapOn = false,
  // 누름 하나를 처리하는 동안
  tapX = 0,
  tapY = 0,
  turnAt = -1e9;

// 그 누름으로 창이 바뀐 때
const tapHere = (x, y) => {
    tapX = x;
    tapY = y;
    tapOn = true;
    setTimeout(() => (tapOn = false), 0);
  },
  ghostTap = (x, y) => performance.now() - turnAt < GHOST_MS && Math.hypot(x - tapX, y - tapY) < 30;

function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  $('#overlay').hidden = !id;
  if (tapOn && modal !== id) turnAt = performance.now();
  modal = id;
  {
    const hb = $('#hudbtns');
    if (hb) hb.style.visibility = id ? 'hidden' : '';
  }
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const ov = $('#overlay');
  if (PICK_SCREENS.has(id)) {
    const ms = ARM_MS;
    armUntil = performance.now() + ms;
    ov.classList.add('arming');
    clearTimeout(show._t);
    show._t = setTimeout(() => ov.classList.remove('arming'), ms);
  } else ov.classList.remove('arming');
  if (id === 'title') {
    fitTitle();
    updSoon();
  } else {
    titleView = UPD.say = null;
    if (UPD.st === 'lost') UPD.st = '';
  }
}

const armed = () => performance.now() >= armUntil;

/* 고르기 창 터치: 다른 손가락이 화면에 닿아 있으면(이동 중) 휴대폰 브라우저가 탭을 클릭으로 보내지 않는다.
   고르기 창에서는 같은 버튼 위에서 손가락을 떼면 바로 누른 것으로 처리하고, 뒤따르는 클릭은 한 번 걸러 두 번 처리되지 않게 한다. */
{
  const ov = $('#overlay'),
    down = new Map();
  let tapAt = -1e9;
  const btnOf = e => (e.target && e.target.closest ? e.target.closest('button') : null);
  ov.addEventListener(
    'pointerdown',
    e => {
      if (e.pointerType === 'mouse') return;
      const bt = btnOf(e);
      if (bt && ov.contains(bt))
        down.set(e.pointerId, {
          bt,
          x: e.clientX,
          y: e.clientY
        });
    },
    true
  );
  ov.addEventListener(
    'pointerup',
    e => {
      const d = down.get(e.pointerId);
      down.delete(e.pointerId);
      if (!d) return;
      if (btnOf(e) !== d.bt || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) return;
      if (d.bt.disabled || !PICK_SCREENS.has(modal) || !armed() || !document.body.contains(d.bt)) return;
      tapAt = performance.now();
      tapHere(e.clientX, e.clientY);
      d.bt.click();
    },
    true
  );
  ov.addEventListener('pointercancel', e => down.delete(e.pointerId), true);
  ov.addEventListener(
    'click',
    e => {
      if (e.isTrusted && performance.now() - tapAt < 700) {
        tapAt = -1e9;
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true
  );
  for (const box of [ov, $('#hudbtns')])
    box.addEventListener(
      'click',
      e => {
        if (!e.isTrusted || !e.detail) return;
        // 글쇠나 코드로 누른 것은 자리가 없다
        if (!ghostTap(e.clientX, e.clientY)) return tapHere(e.clientX, e.clientY);
        e.stopPropagation();
        e.preventDefault();
      },
      true
    );
}

let curOpts = [],
  banMode = false;

function openLevel(regen = true) {
  if (regen) curOpts = genOptions();
  banMode = false;
  renderLevel();
  show('levelup');
  if (regen) {
    snd(660, 0.15, 'triangle', 0.05);
    setTimeout(() => snd(990, 0.2, 'triangle', 0.05), 90);
  }
}

function renderLevel() {
  const box = $('#luCards');
  box.innerHTML = '';
  box.classList.toggle('banmode', banMode);
  $('#luEye').textContent = `LEVEL UP · LV ${G.P.lvl}`;
  $('#luTitle').textContent = banMode
    ? _t('봉인할 것을 고르세요')
    : [_t('한 걸음 더'), _t('깨달음이 오다'), _t('기운이 차오른다'), _t('한 고비를 넘다')][G.P.lvl % 4];
  curOpts.forEach((o, i) => {
    const bt = document.createElement('button');
    bt.className = 'card' + (o.pair ? ' pair' : '');
    bt.id = 'opt' + i;
    bt.innerHTML = `<span class="ic">${o.ic}</span><div class="cm"><span class="bdgs"><span class="badge ${o.bc}">${o.badge}</span>${o.pair ? _t('<span class="badge pairb">진화 짝</span>') : ''}</span><b>${o.name}</b><p>${o.desc}</p></div><kbd>${i + 1}</kbd>`;
    bt.onclick = () => pickOpt(i);
    box.appendChild(bt);
  });
  $('#rrN').textContent = '×' + G.rr;
  $('#skN').textContent = '×' + G.sk;
  $('#bnN').textContent = '×' + G.bn;
  $('#rrBtn').disabled = G.rr <= 0;
  $('#skBtn').disabled = G.sk <= 0;
  $('#bnBtn').disabled = G.bn <= 0;
  $('#bnBtn').setAttribute('aria-pressed', banMode);
}

function pickOpt(i) {
  const o = curOpts[i];
  if (!o) return;
  if (banMode) {
    if (!o.id || G.bn <= 0) return;
    G.bn--;
    G.banned.add(o.id);
    snd(200, 0.2, 'sawtooth', 0.04);
    const fresh = genOptions().filter(x => !curOpts.some(c => c.id === x.id && c.k === x.k));
    curOpts[i] = fresh[0] || decorate({k: 'cash'});
    banMode = false;
    renderLevel();
    return;
  }
  applyOpt(o);
  show(null);
}

function reroll() {
  if (G.rr <= 0) return;
  G.rr--;
  curOpts = genOptions();
  banMode = false;
  renderLevel();
  snd(500, 0.15, 'square', 0.03);
}

function skipLevel() {
  if (G.sk <= 0) return;
  G.sk--;
  G.coins += 5;
  show(null);
}

let advPick = [];

function grantTier(bi, bonus) {
  const P = G.P,
    C = CHARS[G.cid];
  P.branch = bi;
  const t = C.branches[bi].tiers[P.tier];
  P.tier++;
  t.apply(G.base);
  if (bonus) bonus.f(G.base);
  if (t.skill) addWeapon(t.skill);
  recompute();
  refreshSlots();
  show(null);
  toast(
    _t('{p} 전직 · {name}', {
      p: TIER_NAME[P.tier],
      name: t.name
    }),
    'big'
  );
  flash('255,230,160', 0.3);
  particle(P.x, P.y - 6, '#e0b048', 24, 70, 0.7);
}

/* 기술이 없는 단계: 카드에서 기술 줄을 뺀다 */
const noSkill = h => h.replace(/<div class="sk">[\s\S]*?<\/div>/, '');
function openAdv() {
  const P = G.P,
    C = CHARS[G.cid],
    box = $('#advCards');
  if (P.tier >= tierMax(G.cid, P.branch)) return openLevel(); // 고른 갈래가 더 짧다
  box.innerHTML = '';
  advPick = [];
  $('#advEye').textContent = _t('CLASS ADVANCE · {p}차 · LV {p2}', {
    p: P.tier + 1,
    p2: P.lvl
  });
  if (P.tier === 0) {
    $('#advTitle').textContent = _t('전직의 갈림길');
    $('#advLede').textContent = _t(
      '한 길을 고르면 되돌릴 수 없다. 단계가 오를 때마다 새 기술과 새 차림을 얻는다.'
    );
    C.branches.forEach((br, i) => {
      const t = br.tiers[0];
      if (!t) return; // 빈 갈래
      const sk = WD[t.skill] || {name: '', desc: ['']};
      const bt = document.createElement('button');
      bt.className = 'adv';
      bt.id = 'adv' + i;
      bt.innerHTML = _t(
        '<span class="badge cls">{name}</span><div class="top"><img src="{p}" alt=""><b>{name2}</b></div><div class="sk">{p2}고유 기술 · {name3}</div><p>{p3}</p><div class="bn">전직 보너스 · {bonus}</div><div class="tree">{name4} → <span>{name5}</span> → {p4}</div>',
        {
          name: br.name,
          p: big(charSpr(t.look).n, 5),
          name2: t.name,
          p2: iconHTML(t.skill),
          name3: sk.name,
          p3: sk.desc[0],
          bonus: t.bonus,
          name4: C.name,
          name5: t.name,
          p4: br.tiers
            .slice(1)
            .map(x => x.name + (WD[x.skill] ? `(${WD[x.skill].name})` : ''))
            .join(' → ')
        }
      );
      if (!t.skill) bt.innerHTML = noSkill(bt.innerHTML);
      bt.onclick = () => grantTier(i);
      box.appendChild(bt);
      advPick.push(() => grantTier(i));
    });
  } else {
    const br = C.branches[P.branch],
      t = br.tiers[P.tier],
      sk = WD[t.skill] || {name: '', desc: ['']};
    $('#advTitle').textContent = _t('{name}에서 {name2:로}', {
      name: br.tiers[P.tier - 1].name,
      name2: t.name
    });
    $('#advLede').textContent = _t('새 직업과 기술, 새 차림이 주어진다. 함께 받을 수련 하나를 고르면 전직이 끝난다.');
    const card = document.createElement('div');
    card.className = 'adv advinfo';
    const bonus = TIER_BONUS.slice()
      .sort(() => rand() - 0.5)
      .slice(0, 3);
    card.innerHTML = _t(
      '<span class="badge cls">{name} · {p}차</span><div class="top"><img src="{p2}" alt=""><b>{name2}</b></div><div class="sk">{p3}고유 기술 · {name3}</div><p>{p4}</p><div class="bn">전직 보너스 · {bonus}</div><div class="tree">{p5}</div>',
      {
        name: br.name,
        p: P.tier + 1,
        p2: big(charSpr(t.look).n, 5),
        name2: t.name,
        p3: iconHTML(t.skill),
        name3: sk.name,
        p4: sk.desc[0] + (t.who ? `<br><small class="who">${t.who}</small>` : ''),
        bonus: t.bonus,
        p5: br.tiers.map((x, i) => (i === P.tier ? `<span>${x.name}</span>` : x.name)).join(' → ')
      }
    );
    if (!t.skill) card.innerHTML = noSkill(card.innerHTML);
    box.appendChild(card);
    const picks = document.createElement('div');
    picks.className = 'cards advpicks';
    bonus.forEach((bn, i) => {
      const bb = document.createElement('button');
      bb.className = 'card advpick';
      bb.id = 'adv' + i;
      bb.innerHTML = _t(
        '<span class="ic"><span class="seal" style="background:#2f6b5a">修</span></span><div class="cm"><span class="badge cls">함께 받을 수련</span><b>{n}</b><p>고르면 {name:로} 전직한다.</p></div><kbd>{p}</kbd>',
        {
          n: bn.n,
          name: t.name,
          p: i + 1
        }
      );
      bb.onclick = () => grantTier(P.branch, bn);
      picks.appendChild(bb);
      advPick.push(() => grantTier(P.branch, bn));
    });
    box.appendChild(picks);
    card.onclick = () => {
      picks.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth'
      });
      picks.classList.remove('nudge');
      void picks.offsetWidth; // 다시 눌러도 흔들리게
      picks.classList.add('nudge');
    };
  }
  show('adv');
  snd(440, 0.4, 'triangle', 0.06);
}

let chestCb = null;

function openChest(n, cb) {
  chestCb = cb || null;
  const list = $('#lootList');
  list.innerHTML = '';
  const ev = G.weapons.find(
    w => !w.evo && WD[w.id].type === 'w' && w.lv >= WD[w.id].max && (G.passives[WD[w.id].evo] || 0) > 0
  );
  if (ev) {
    ev.evo = true;
    if (!(ev.ev2 > 0)) {
      ev.ev2 = 1;
      growUp();
    }
    G.rs.evo.add(ev.id);
    const d = WD[ev.id];
    list.innerHTML += `<div><img src="${ICON[ev.id]}" alt=""><div><span class="ev">${d.name} → ${d.evoName}</span><br>${d.evoDesc}</div></div>`;
    n--;
  }
  for (let i = 0; i < n; i++) {
    const c = [];
    for (const w of G.weapons)
      if (w.lv < WD[w.id].max)
        c.push({
          k: 'wup',
          id: w.id
        });
    for (const id in G.passives)
      if (G.passives[id] < PD[id].max)
        c.push({
          k: 'pup',
          id
        });
    c.push(...growOpts());
    const full = G.weapons.filter(wFull);
    if (!c.length && full.length) {
      const w = full[(rand() * full.length) | 0];
      const o = decorate({
        k: 'lb',
        id: w.id
      });
      applyOpt(o);
      list.innerHTML += `<div><span class="ic">${o.ic}</span><b>${o.name}</b>&nbsp;${o.badge}</div>`;
      continue;
    }
    if (!c.length) {
      G.coins += 25;
      list.innerHTML += _t('<div><img src="{ic}" alt="">{coin} 25{coinU}</div>', {
        ic: ICON.coin
      });
      continue;
    }
    const o = decorate(c[(rand() * c.length) | 0]);
    applyOpt(o);
    list.innerHTML += `<div><span class="ic">${o.ic}</span><b>${o.name}</b>&nbsp;${o.badge}</div>`;
  }
  refreshSlots();
  show('chest');
  snd(520, 0.3, 'triangle', 0.05);
  setTimeout(() => snd(780, 0.3, 'triangle', 0.05), 120);
}

function statHTML() {
  const P = G.P;
  return [
    [_t('{stage}'), curStg().sub],
    [_t('버틴 시간'), fmtT(totalTime())],
    [_t('레벨'), P.lvl],
    [_t('처치'), G.kills],
    [_t('{coin}'), G.coins],
    [_t('직업'), className(), 1],
    [_t('난이도'), DIFFS[G.diff].n, 1],
    [_t('공격력'), Math.round(P.might * 100) + '%'],
    [_t('치명타'), Math.round(P.crit * 100) + '%']
  ]
    .map(([a, v, k]) => `<div><span>${a}</span><strong${k ? ' class="k"' : ''}>${v}</strong></div>`)
    .join('');
}

function buildHTML() {
  return (
    G.weapons
      .map(w => {
        const d = WD[w.id];
        return d.type === 'c'
          ? `<div class="slot cls" title="${d.name}"><span class="si" style="background:${d.col}">${d.g}</span><b>${w.lv}${w.mas ? '·' + w.mas : ''}${w.lb ? '+' + w.lb : ''}</b></div>`
          : `<div class="slot ${w.evo ? 'evo' : ''}" title="${wName(w)}"><img src="${wIcon(w)}" alt="${wName(w)}"><b>${w.evo ? '★' + (w.ev2 || '') : w.lv}${w.lb ? '+' + w.lb : ''}</b></div>`;
      })
      .join('') +
    Object.keys(G.passives)
      .map(
        id =>
          `<div class="slot" title="${PD[id].name}"><img src="${ICON[id]}" alt="${PD[id].name}"><b>${G.passives[id]}</b></div>`
      )
      .join('') +
    (G.ult
      ? `<div class="slot ult" title="${ULT[G.cid].n}"><span class="si" style="background:#7a2018">${ULT[G.cid].g}</span></div>`
      : '')
  );
}

function totalTime() {
  return G.stage * GAME.stageT + Math.min(G.st, GAME.stageT);
}

function endGame(win) {
  if (G.over) return;
  G.over = true;
  G.P.iframe = 0;
  ruleRun('end', win);
  mergeRun();
  const earned = runEarned(win);
  meta.coins += earned;
  const rec = {
    stage: G.stage,
    kills: G.kills,
    win
  };
  if (!meta.best || G.stage > meta.best.stage || (G.stage === meta.best.stage && G.kills > meta.best.kills))
    meta.best = rec;
  saveMeta();
  $('#overEye').textContent = win ? 'VICTORY' : 'GAME OVER';
  $('#overTitle').textContent = win
    ? GAME.winText || _t('끝까지 해냈다')
    : _t('{name}에서 쓰러졌다', {
        name: curStg().name
      });
  $('#overStats').innerHTML = statHTML() + overExtra(earned);
  $('#overBuild').innerHTML = buildHTML();
  setTimeout(() => show('over'), win ? 200 : 700);
}

function overExtra(earned) {
  return _t(
    '<div><span>가져가는 {coin}</span><strong>+{earned}</strong></div><div><span>최대 연격</span><strong>{combo}</strong></div>',
    {earned, combo: G.rs.comboMax || 0}
  );
}

function openPause() {
  if (!G || G.over || modal) return;
  $('#pauseStats').innerHTML = statHTML();
  $('#pauseBuild').innerHTML = buildHTML();
  show('pause');
}

function refreshSlots() {
  if (G) {
    $('#slots').innerHTML = buildHTML();
    $('#clsName').textContent = className();
  }
}

function fmtT(t) {
  const m = Math.floor(t / 60),
    s = Math.floor(t % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

// 
$('#chestOk').onclick = () => {
  const cb = chestCb;
  chestCb = null;
  show(null);
  if (cb) cb();
};

$('#resumeBtn').onclick = () => show(null);

$('#quitBtn').onclick = () => {
  show(null);
  endGame(false);
};

$('#againBtn').onclick = () => {
  newGame(G.cid, {diff: G.diff});
};

$('#homeBtn').onclick = () => {
  $('#toast').innerHTML = '';
  goHome();
};

$('#pauseBtn').onclick = openPause;

$('#statBtn').onclick = e => {
  e.stopPropagation();
  openStatus();
};

$('#pauseStat').onclick = openStatus;

$('#statClose').onclick = closeStatus;

$('#tabStW').onclick = () => {
  stTab = 'w';
  renderStatus();
};

$('#tabStP').onclick = () => {
  stTab = 'p';
  renderStatus();
};

$('#tabStS').onclick = () => {
  stTab = 's';
  renderStatus();
};

$('#callBtn').onclick = e => {
  e.stopPropagation();
  castCall();
};

$('#muteBtn').onclick = () => {
  muted = !muted;
  if (muted && FE.out) FE.out.gain.value = 0;
  $('#muteBtn').textContent = muted ? _t('소리 끔') : _t('소리');
};

$('#rrBtn').onclick = reroll;

$('#skBtn').onclick = skipLevel;

$('#bnBtn').onclick = () => {
  if (G.bn > 0) {
    banMode = !banMode;
    renderLevel();
  }
};

let shutAt = -1e9;

addEventListener('keydown', e => {
  if (e.target && e.target.className === 'codein') return;
  keys[e.code] = true;
  if (modal && PICK_SCREENS.has(modal) && (e.repeat || !armed())) {
    if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Enter') e.preventDefault();
    return;
  }
  if (e.code === 'KeyC' || e.code === 'Tab') {
    if (e.code === 'Tab') e.preventDefault();
    if (modal === 'status') closeStatus();
    else if (G && !G.over && (!modal || modal === 'pause')) openStatus();
    return;
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (modal === 'status') {
      closeStatus();
      return;
    }
    if (modal === 'pause') show(null);
    else if (!modal) openPause();
  }
  const n = parseInt(e.key, 10);
  if (modal === 'levelup') {
    if (n >= 1 && n <= curOpts.length) pickOpt(n - 1);
    else if (e.code === 'KeyR') reroll();
    else if (e.code === 'KeyX') skipLevel();
    else if (e.code === 'KeyB') $('#bnBtn').click();
  } else if (modal === 'adv' && n >= 1 && n <= advPick.length) advPick[n - 1]();
  if (!modal && e.code === 'Space' && !e.repeat && performance.now() - shutAt > GHOST_MS) {
    castCall();
  }
  if (modal === 'chest' && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    $('#chestOk').click();
  }
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});

addEventListener('keydown', e => {
  if (e.code === 'KeyM' && !e.repeat && G && !/^(TEXTAREA|INPUT)$/.test((e.target || {}).tagName)) $('#muteBtn').click();
});
addEventListener('keyup', e => {
  keys[e.code] = false;
});

addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  if (G && !G.over && !modal) openPause();
});

/* 이동 손가락이 「눌린 채」 남지 않게: 손을 뗀 알림을 놓치면(휴대폰 제어 센터·알림·창 전환 등) 예전에는 이동이 끝없이 남고 새 터치도 막혔다.
   ① 새로 누를 때 남은 이동의 손가락이 이미 화면에 없으면(붙잡기 풀림 · 켜진 손가락 목록에 없음) 버리고 새 손가락이 맡는다
   ② 화면의 손가락이 하나도 없다는 터치 알림(touches 0)이 오면 이동을 푼다 ③ 창이 초점을 잃거나 가려지면 푼다 ④ 어느 요소에서 떼든 같은 손가락이면 푼다 */
const PTR = new Set();

addEventListener('pointerdown', e => PTR.add(e.pointerId), true);

const ptrEnd = e => {
  PTR.delete(e.pointerId);
  if (joy && joy.id === e.pointerId) {
    try {
      cvs.releasePointerCapture(e.pointerId);
    } catch (_) {}
    joy = null;
  }
};

addEventListener('pointerup', ptrEnd, true);

addEventListener('pointercancel', ptrEnd, true);

const dropJoy = () => {
  if (joy) {
    try {
      cvs.releasePointerCapture(joy.id);
    } catch (_) {}
    joy = null;
  }
  PTR.clear();
};

addEventListener(
  'touchend',
  e => {
    if (!e.touches || e.touches.length === 0) dropJoy();
  },
  true
);

addEventListener(
  'touchcancel',
  e => {
    if (!e.touches || e.touches.length === 0) dropJoy();
  },
  true
);

addEventListener('blur', dropJoy);

addEventListener('pagehide', dropJoy);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') dropJoy();
});

const joyStale = () => {
  if (!joy) return false;
  let cap = true;
  try {
    cap = cvs.hasPointerCapture(joy.id);
  } catch (_) {}
  return !cap || !PTR.has(joy.id);
};

cvs.addEventListener('pointerdown', e => {
  if (joy && joy.id !== e.pointerId && joyStale()) dropJoy(), PTR.add(e.pointerId);
  if (modal || joy) return;
  initAudio();
  joy = {
    id: e.pointerId,
    ox: e.clientX,
    oy: e.clientY,
    x: e.clientX,
    y: e.clientY,
    active: true
  };
  try {
    cvs.setPointerCapture(e.pointerId);
  } catch (_) {}
});

cvs.addEventListener('pointermove', e => {
  if (joy && joy.id === e.pointerId) {
    joy.x = e.clientX;
    joy.y = e.clientY;
  }
});

const endJoy = e => {
  if (joy && joy.id === e.pointerId) {
    try {
      cvs.releasePointerCapture(e.pointerId);
    } catch (_) {}
    joy = null;
  }
};

cvs.addEventListener('pointerup', endJoy);

cvs.addEventListener('pointercancel', endJoy);

cvs.addEventListener('lostpointercapture', endJoy);

function begin() {
  if (!selChar) return;
  initAudio();
  newGame(selChar, {diff: diffSel});
}
function goHome() {
  G = null;
  $('#hud').hidden = true;
  $('#hudbtns').hidden = true;
  renderTitle();
  show('title');
}
$('#startBtn').onclick = begin;

function toast(t, cls = '') {
  const d = document.createElement('div');
  d.textContent = t;
  d.className = cls;
  const box = $('#toast');
  box.innerHTML = '';
  box.appendChild(d);
}
/* hint = 피하는 법 한 줄 */
function toastUlt(who, name, hint) {
  const d = document.createElement('div');
  d.className = 'ult';
  d.innerHTML =
    _t('<small>{who}의 필살기</small>{name}', {
      who: who,
      name: name
    }) + (hint ? `<em>${hint}</em>` : '');
  const box = $('#toast');
  box.innerHTML = '';
  box.appendChild(d);
}
