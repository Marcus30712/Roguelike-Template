let stTab = 'w',
  stFrom = null;

function openStatus() {
  if (!G || G.over) return;
  if (modal && modal !== 'pause') return;
  stFrom = modal;
  renderStatus();
  show('status');
}

function closeStatus() {
  if (stFrom === 'pause') {
    $('#pauseStats').innerHTML = statHTML();
    $('#pauseBuild').innerHTML = buildHTML();
    show('pause');
  } else show(null);
}

const pct = v => Math.round(v * 100) + '%',
  sgn = v => (v >= 0 ? '+' : '') + v;

function stLook() {
  const t = curTier();
  return t ? t.look : CHARS[G.cid].look;
}

function stDmgBox(id) {
  const D = G.rs.dmg || {},
    tot = Object.values(D).reduce((a, b) => a + b, 0) || 1,
    v = D[id] || 0,
    min = Math.max(0.25, totalTime() / 60);
  return _t(
    '<div class="dm"><strong>{p}</strong>{p2}% · 분당 {p3}<div class="bar"><i style="width:{p4}%"></i></div></div>',
    {
      p: v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e4 ? Math.round(v / 1e3) + 'k' : Math.round(v),
      p2: Math.round((v / tot) * 100),
      p3: Math.round(v / min).toLocaleString(),
      p4: Math.round((v / tot) * 100)
    }
  );
}

function stWeaponRow(w) {
  const d = WD[w.id],
    cls = d.type === 'c',
    max = d.max || 5;
  const tags = [];
  if (cls) tags.push(_t('<span class="tg">직업 기술</span>'));
  else if (d.job)
    tags.push(
      _t('<span class="tg">{name} 전용</span>', {
        name: CHARS[d.job].name
      })
    );
  if (w.evo) tags.push(_t('<span class="tg ev">진화</span>'));
  if (w.evo && w.ev2)
    tags.push(
      _t('<span class="tg ev">진화 Lv {a}/{m}</span>', {
        a: w.ev2,
        m: EV2_MAX
      })
    );
  if (cls && w.lv >= max)
    tags.push(
      _t('<span class="tg">숙련 {a}/{m}</span>', {
        a: w.mas || 0,
        m: MAS_MAX
      })
    );
  if (w.lb)
    tags.push(
      _t('<span class="tg ev">한계 돌파 +{lb}</span>', {
        lb: w.lb
      })
    );
  const name = wName(w),
    desc = w.evo ? d.evoDesc : d.desc[0];
  const next =
    !w.evo && w.lv < max && d.desc[w.lv]
      ? _t('<p><small>다음 레벨: {p}</small></p>', {
          p: d.desc[w.lv]
        })
      : '';
  const evo =
    !cls && !w.evo && d.evo && PD[d.evo]
      ? _t('<p><small>진화: {name} {p} · 최대 레벨 {p2} · 보물 상자</small></p>', {
          name: PD[d.evo].name,
          p: G.passives[d.evo] ? '✓' : _t('필요'),
          p2: w.lv >= max ? '✓' : `${w.lv}/${max}`
        })
      : '';
  const ic = cls ? `<span class="seal" style="background:${d.col}">${d.g}</span>` : `<img src="${wIcon(w)}" alt="">`;
  return `<div class="strow"><span class="ic">${ic}</span><div><p><b>${name}</b> <small>Lv ${w.lv}${'/' + max}</small></p><p>${tags.join('')}</p><p>${desc}</p>${next}${evo}</div>${stDmgBox(w.id)}</div>`;
}

function renderStatus() {
  const P = G.P,
    C = CHARS[G.cid],
    t = curTier();
  for (const [k, id] of [
    ['w', 'tabStW'],
    ['p', 'tabStP'],
    ['s', 'tabStS']
  ])
    $('#' + id).setAttribute('aria-selected', stTab === k);
  const path = P.tier
    ? C.branches[P.branch].tiers
        .slice(0, P.tier)
        .map(x => x.name)
        .join(' → ')
    : _t('전직 전');
  $('#stHead').innerHTML = _t(
    '<div class="pic"><img src="{p}" alt=""></div><div class="cm"><h2>{p2}</h2><p>{name}{p3} · Lv {lvl}</p><p>{path}</p>\n  <div class="bars"><span>체력 {p4}/{p5}</span><div class="bar"><i style="width:{p6}%"></i></div><span>경험 {p7}/{next}</span><div class="bar xp"><i style="width:{p8}%"></i></div></div></div>',
    {
      p: big(charSpr(stLook()).n, 6),
      p2: className(),
      name: C.name,
      p3: P.tier
        ? _t(' · {name} · {p} 전직', {
            name: C.branches[P.branch].name,
            p: TIER_NAME[P.tier]
          })
        : '',
      lvl: P.lvl,
      path: path,
      p4: Math.ceil(P.hp),
      p5: Math.round(P.maxHp),
      p6: Math.max(0, Math.min(100, (P.hp / P.maxHp) * 100)),
      p7: Math.floor(P.xp),
      next: P.next,
      p8: Math.min(100, (P.xp / P.next) * 100)
    }
  );
  const body = $('#stBody');
  let h = '';
  if (stTab === 'w') {
    const ws = G.weapons.filter(w => WD[w.id].type === 'w'),
      cs = G.weapons.filter(w => WD[w.id].type === 'c');
    h += hcard(
      _t('무기 <small>{length}/{m}</small>', {
        length: ws.length,
        m: W_SLOTS
      }),
      ws.length ? ws.map(stWeaponRow).join('') : _t('<p>무기가 없다.</p>')
    );
    h += hcard(
      _t('직업 기술 <small>{length}</small>', {
        length: cs.length
      }),
      cs.length ? cs.map(stWeaponRow).join('') : _t('<p>전직하면 새 기술을 얻는다.</p>')
    );
    const ex = [];
    const ul = G.ult;
    if (ul) {
      const u = ULT[G.cid];
      ex.push(
        _t(
          '<div class="strow"><span class="ic"><span class="seal" style="background:#7a2018">{g}</span></span><div><p><b>{n}</b> <small>필살기</small></p><p>{d}</p><p><small>다음 펼침까지 {p}초</small></p></div>{p2}</div>',
          {
            g: u.g,
            n: u.n,
            d: u.d,
            p: Math.max(0, Math.ceil(ul.t)),
            p2: stDmgBox('ult')
          }
        )
      );
    }
    if (ex.length) h += hcard(_t('필살기'), ex.join(''));
  } else if (stTab === 'p') {
    const pk = Object.keys(G.passives);
    h += hcard(
      _t('{relic} <small>{length}/{m}</small>', {
        length: pk.length,
        m: P_SLOTS
      }),
      pk.length
        ? pk
            .map(id => {
              const d = PD[id],
                l = G.passives[id],
                ev = Object.keys(WD)
                  .filter(k => WD[k].evo === id)
                  .map(k => WD[k].name);
              return _t(
                '<div class="strow"><span class="ic"><img src="{p}" alt=""></span><div><p><b>{name}</b> <small>Lv {l}/{max}</small></p><p>{p2}{p3}</p><p>{desc} <small>(레벨마다)</small></p></div><div class="dm"><strong>{l2}</strong>단계</div></div>',
                {
                  p: ICON[id],
                  name: d.name,
                  l: l,
                  max: d.max,
                  p2: d.job
                    ? _t('<span class="tg">{name} 전용</span>', {
                        name: CHARS[d.job].name
                      })
                    : '',
                  p3: ev.length
                    ? _t('<span class="tg ev">진화 짝 · {p}</span>', {
                        p: ev.join(', ')
                      })
                    : '',
                  desc: d.desc,
                  l2: l
                }
              );
            })
            .join('')
        : _t('<p>아직 {relic:이} 없다.</p>')
    );
    const ot = [];
    ot.push(
      _t(
        '<div class="strow"><span class="ic"><span class="seal" style="background:#9a6a10">連</span></span><div><p><b>연격 {n}</b> <small>최대 {p}</small></p><p>{p2}</p></div><div></div></div>',
        {
          n: G.cb.n,
          p: G.rs.comboMax || 0,
          p2: cbTier()
            ? _t('이동 +{p}% · 경험치 +{p2}%', {
                p: cbTier() * 5,
                p2: cbTier() * 10
              })
            : _t('{p}연격부터 이동·경험치가 오른다.', {
                p: CB_TIERS[0]
              })
        }
      )
    );
    h += hcard(_t('연격'), ot.join(''));
  } else {
    const D = DIFFS[G.diff];
    const st = [
      [_t('최대 체력'), Math.round(P.maxHp)],
      [_t('공격력'), pct(P.might)],
      [_t('치명타'), pct(P.crit)],
      [_t('치명 피해'), pct(P.critDmg)],
      [_t('범위'), pct(P.area)],
      [_t('재사용 대기'), pct(P.cd)],
      [_t('투사체 수'), sgn(P.amount)],
      [_t('지속시간'), pct(P.dur)],
      [_t('투사체 속도'), pct(P.pspd)],
      [_t('이동 속도'), pct(P.spd)],
      [_t('줍는 범위'), Math.round(P.magnet)],
      [_t('방어'), P.armor],
      [_t('초당 회복'), +P.regen.toFixed(2)],
      [_t('회복량'), pct(P.healM)],
      [_t('경험치'), pct(P.xpGain)],
      [_t('받는 피해 감소'), pct(P.dmgRed)],
      [_t('{heal} 회복'), pct(P.foodM)],
      [_t('드롭'), pct(P.drop)],
      [_t('부활'), P.revive]
    ];
    h += hcard(
      _t('능력치'),
      `<div class="stgrid">${st.map(([a, v]) => `<div><span>${a}</span><strong>${v}</strong></div>`).join('')}</div>`
    );
    h += hcard(
      _t('이번 {run}'),
      `<div class="stgrid">${[
        [_t('{stage}'), curStg().sub],
        [_t('버틴 시간'), fmtT(totalTime())],
        [_t('처치'), G.kills.toLocaleString()],
        [_t('{coin}'), G.coins],
        [_t('난이도'), D.n],
        [_t('다시 뽑기·넘기기·봉인'), `${G.rr} · ${G.sk} · ${G.bn}`],
        [_t('스침'), G.rs.graze || 0]
      ]
        .map(([a, v]) => `<div><span>${a}</span><strong>${v}</strong></div>`)
        .join('')}</div>`
    );
  }
  body.innerHTML = h;
}

const hcard = (h, body) => `<div class="hcard"><h3>${h}</h3>${body}</div>`;
